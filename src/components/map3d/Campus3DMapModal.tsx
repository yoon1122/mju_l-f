import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  X,
  Compass,
  ChevronDown,
  ChevronUp,
  Plus,
  Filter,
  MapPin,
  RotateCcw,
  Eye,
  Trees,
  Landmark,
} from 'lucide-react';
import type { CampusType, ItemType, LostFoundItem } from '../../types';
import {
  getCampus3DConfig,
  type CameraPreset,
} from './campusLayout';
import {
  buildCampusWorld,
  drawLabelCanvas,
  type CampusWorldThemeAssets,
} from './buildingModels';
import {
  createMaruMascot,
  type MaruMascotController,
} from './maruMascot';

interface Campus3DMapModalProps {
  isOpen: boolean;
  isDark: boolean;
  items: LostFoundItem[];
  initialCampus?: 'all' | CampusType;
  initialSelectedBuilding: string;
  onClose: () => void;
  onSelectItem: (item: LostFoundItem) => void;
  onApplyBuildingFilter: (building: string, campus: CampusType) => void;
  onCreateAtBuilding: (building: string, campus: CampusType) => void;
}

interface BuildingStats {
  lostActive: number;
  foundActive: number;
  resolved: number;
  items: LostFoundItem[];
}

export const Campus3DMapModal: React.FC<Campus3DMapModalProps> = ({
  isOpen,
  isDark,
  items,
  initialCampus = '자연캠퍼스',
  initialSelectedBuilding,
  onClose,
  onSelectItem,
  onApplyBuildingFilter,
  onCreateAtBuilding,
}) => {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [dockExpanded, setDockExpanded] = useState(true);
  const [activeCampus, setActiveCampus] = useState<CampusType>(
    initialCampus === '인문캠퍼스' ? '인문캠퍼스' : '자연캠퍼스'
  );
  const [mapFilterType, setMapFilterType] = useState<'all' | ItemType>('all');
  const [activePresetId, setActivePresetId] = useState<CameraPreset['id']>('overview');
  const [selectedBuildingKey, setSelectedBuildingKey] = useState<string | null>(
    initialSelectedBuilding !== 'all' ? initialSelectedBuilding : null
  );
  const [isFollowingMaru, setIsFollowingMaru] = useState(false);

  const campusConfig = useMemo(() => getCampus3DConfig(activeCampus), [activeCampus]);

  // Refs synced into the Three.js runtime without recreating WebGL context
  const worldRef = useRef<CampusWorldThemeAssets | null>(null);
  const maruRef = useRef<MaruMascotController | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});
  const flyToRef = useRef<(pos: [number, number, number], target: [number, number, number]) => void>(() => {});
  const onSelectBuildingCallbackRef = useRef<(key: string | null) => void>(() => {});
  const onSelectMaruCallbackRef = useRef<() => void>(() => {});
  const isFollowingMaruRef = useRef<boolean>(false);
  const hasActiveBeaconsRef = useRef<boolean>(false);

  // Sync initial campus and selected building when opened
  useEffect(() => {
    if (!isOpen) return;
    const targetCampus: CampusType =
      initialCampus === '인문캠퍼스' ? '인문캠퍼스' : '자연캠퍼스';
    setActiveCampus(targetCampus);
    const targetSpecs = getCampus3DConfig(targetCampus).specs;
    const validBuilding =
      initialSelectedBuilding !== 'all' &&
      targetSpecs.some((b) => b.key === initialSelectedBuilding)
        ? initialSelectedBuilding
        : null;
    setSelectedBuildingKey(validBuilding);
    setActivePresetId('overview');
    setIsFollowingMaru(false);
    isFollowingMaruRef.current = false;
    setWebglError(null);
  }, [isOpen, initialCampus, initialSelectedBuilding]);

  // Esc key closes 3D map
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (item.campus !== activeCampus) return false;
      if (mapFilterType !== 'all' && item.type !== mapFilterType) return false;
      return true;
    });
  }, [items, activeCampus, mapFilterType]);

  const statsByBuilding = useMemo(() => {
    const map = new Map<string, BuildingStats>();
    for (const item of filteredItems) {
      const current = map.get(item.building) ?? {
        lostActive: 0,
        foundActive: 0,
        resolved: 0,
        items: [],
      };
      if (item.status === 'resolved') {
        current.resolved += 1;
      } else if (item.type === 'lost') {
        current.lostActive += 1;
      } else {
        current.foundActive += 1;
      }
      current.items.push(item);
      map.set(item.building, current);
    }
    return map;
  }, [filteredItems]);

  const totalActiveCount = useMemo(() => {
    let count = 0;
    for (const st of statsByBuilding.values()) {
      count += st.lostActive + st.foundActive;
    }
    return count;
  }, [statsByBuilding]);

  const selectedSpec = useMemo(
    () => campusConfig.specs.find((b) => b.key === selectedBuildingKey) ?? null,
    [campusConfig.specs, selectedBuildingKey]
  );

  const selectedStats = selectedBuildingKey
    ? statsByBuilding.get(selectedBuildingKey) ?? null
    : null;

  // Helper to fly camera to a building
  const focusBuilding = (key: string | null) => {
    setIsFollowingMaru(false);
    isFollowingMaruRef.current = false;
    setSelectedBuildingKey(key);
    if (!key) return;
    const spec = campusConfig.specs.find((b) => b.key === key);
    if (!spec) return;
    setDockExpanded(true);
    flyToRef.current(
      [spec.x + 10, Math.max(15, spec.height + 9), spec.z + 17],
      [spec.x, spec.height * 0.45, spec.z]
    );
  };

  const focusMaru = () => {
    const maru = maruRef.current;
    if (!maru) return;
    setSelectedBuildingKey(null);
    setIsFollowingMaru(true);
    isFollowingMaruRef.current = true;
    const pos = maru.getPosition(new THREE.Vector3());
    flyToRef.current(
      [pos.x + 6.5, pos.y + 6.0, pos.z + 9.5],
      [pos.x, pos.y + 1.35, pos.z]
    );
  };

  onSelectBuildingCallbackRef.current = (key: string | null) => {
    focusBuilding(key);
  };

  onSelectMaruCallbackRef.current = () => {
    maruRef.current?.triggerFall();
    requestRenderRef.current();
  };

  // Main Three.js setup lifecycle (only while modal is open)
  useEffect(() => {
    if (!isOpen) return;
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    let renderer: THREE.WebGLRenderer;
    try {
      // Probe WebGL software vs hardware renderer
      const probeCanvas = document.createElement('canvas');
      const probeGl =
        probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (!probeGl) {
        setWebglError('현재 브라우저에서 3D WebGL 그래픽을 사용할 수 없습니다.');
        return;
      }

      const debugExt = probeGl.getExtension('WEBGL_debug_renderer_info');
      const gpuRenderer = debugExt
        ? String(probeGl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) || '')
        : String(probeGl.getParameter(probeGl.RENDERER) || '');
      const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(
        gpuRenderer
      );

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
      );
      const initW = Math.max(mountEl.clientWidth, 320);
      const initH = Math.max(mountEl.clientHeight, 240);
      renderer.setSize(initW, initH);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';

      mountEl.innerHTML = '';
      mountEl.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const skyHex = isDark ? 0x090b10 : 0xeef0f4;
      scene.background = new THREE.Color(skyHex);
      scene.fog = new THREE.FogExp2(skyHex, isDark ? 0.0068 : 0.0052);
      sceneRef.current = scene;

      // Studio/outdoor PMREM environment map for crisp PBR reflections
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envRT.texture;
      roomEnv.dispose();

      // Camera & OrbitControls
      const setupConfig = getCampus3DConfig(activeCampus);
      const camera = new THREE.PerspectiveCamera(42, initW / initH, 0.5, 280);
      const defaultPreset = setupConfig.presets[0];
      camera.position.set(...defaultPreset.position);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(...defaultPreset.target);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.06;
      controls.minDistance = 16;
      controls.maxDistance = 96;
      controls.minPolarAngle = 0.16;
      controls.maxPolarAngle = Math.PI * 0.44;
      controls.panSpeed = 0.85;
      controls.rotateSpeed = 0.75;
      controls.update();

      // Lighting: neutral monochrome architectural studio lighting
      const hemiLight = new THREE.HemisphereLight(
        isDark ? 0xd4d4d8 : 0xffffff,
        isDark ? 0x18181b : 0xb4b8c2,
        isDark ? 0.65 : 0.95
      );
      hemiLight.position.set(0, 50, 0);
      scene.add(hemiLight);
      hemiLightRef.current = hemiLight;

      const keyLight = new THREE.DirectionalLight(
        isDark ? 0xe4e4e7 : 0xffffff,
        isDark ? 1.25 : 1.85
      );
      keyLight.position.set(36, 54, 34);
      keyLight.castShadow = !isSoftwareGl;
      if (!isSoftwareGl) {
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 8;
        keyLight.shadow.camera.far = 140;
        const d = 46;
        keyLight.shadow.camera.left = -d;
        keyLight.shadow.camera.right = d;
        keyLight.shadow.camera.top = d;
        keyLight.shadow.camera.bottom = -d;
        keyLight.shadow.bias = -0.0005;
        keyLight.shadow.normalBias = 0.02;
      }
      scene.add(keyLight);
      keyLightRef.current = keyLight;

      // Build procedural campus world & animated Maru mascot
      const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      const world = buildCampusWorld(
        scene,
        setupConfig.specs,
        isDark,
        maxAnisotropy,
        activeCampus
      );
      worldRef.current = world;

      const maru = createMaruMascot(maxAnisotropy, isDark, activeCampus);
      scene.add(maru.rootGroup);
      maruRef.current = maru;

      // Collect raycast targets (building hitboxes, beacon hitboxes, label sprites, Maru mascot)
      const pickTargets: THREE.Object3D[] = [maru.hitMesh, maru.labelSprite];
      world.entries.forEach((entry) => {
        pickTargets.push(entry.hitMesh);
        pickTargets.push(entry.labelSprite);
        entry.beaconGroup.traverse((child) => {
          if (child.userData.buildingKey) pickTargets.push(child);
        });
      });

      // Camera transition state & pre-allocated scratch vectors (zero GC in loop)
      let isTransitioning = false;
      const desiredCamPos = new THREE.Vector3(...defaultPreset.position);
      const desiredTarget = new THREE.Vector3(...defaultPreset.target);
      const maruPrevPos = new THREE.Vector3();
      const maruNextPos = new THREE.Vector3();
      const maruDelta = new THREE.Vector3();

      // If an initial building is already selected, frame it right away
      if (initialSelectedBuilding !== 'all') {
        const initSpec = setupConfig.specs.find(
          (b) => b.key === initialSelectedBuilding
        );
        if (initSpec) {
          camera.position.set(
            initSpec.x + 10,
            Math.max(15, initSpec.height + 9),
            initSpec.z + 17
          );
          controls.target.set(initSpec.x, initSpec.height * 0.45, initSpec.z);
          controls.update();
        }
      }

      // Frame loop & coalesced rendering
      let rafId = 0;
      let timerId: number | null = null;
      let renderScheduled = false;
      let lastTime = performance.now();
      let disposed = false;

      const cancelScheduled = () => {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        if (timerId !== null) {
          window.clearTimeout(timerId);
          timerId = null;
        }
      };

      const stepAndRender = (now: number) => {
        if (disposed) return;
        renderScheduled = false;
        const dt = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;

        // Update Maru campus patrol walk & optional smooth follow camera
        maru.getPosition(maruPrevPos);
        maru.update(dt, now * 0.001);
        if (isFollowingMaruRef.current) {
          maru.getPosition(maruNextPos);
          maruDelta.subVectors(maruNextPos, maruPrevPos);
          if (isTransitioning) {
            desiredTarget.set(maruNextPos.x, maruNextPos.y + 1.35, maruNextPos.z);
            desiredCamPos.add(maruDelta);
          } else {
            camera.position.add(maruDelta);
            controls.target.add(maruDelta);
          }
        }

        // Smooth preset camera glide
        if (isTransitioning) {
          const factor = isSoftwareGl ? 14 : 6.8;
          camera.position.x = THREE.MathUtils.damp(
            camera.position.x,
            desiredCamPos.x,
            factor,
            dt
          );
          camera.position.y = THREE.MathUtils.damp(
            camera.position.y,
            desiredCamPos.y,
            factor,
            dt
          );
          camera.position.z = THREE.MathUtils.damp(
            camera.position.z,
            desiredCamPos.z,
            factor,
            dt
          );
          controls.target.x = THREE.MathUtils.damp(
            controls.target.x,
            desiredTarget.x,
            factor,
            dt
          );
          controls.target.y = THREE.MathUtils.damp(
            controls.target.y,
            desiredTarget.y,
            factor,
            dt
          );
          controls.target.z = THREE.MathUtils.damp(
            controls.target.z,
            desiredTarget.z,
            factor,
            dt
          );

          if (
            camera.position.distanceToSquared(desiredCamPos) < 0.04 &&
            controls.target.distanceToSquared(desiredTarget) < 0.02
          ) {
            camera.position.copy(desiredCamPos);
            controls.target.copy(desiredTarget);
            isTransitioning = false;
          }
        }

        // Gentle floating motion on active 3D beacons (paused on software WebGL to save frames)
        if (hasActiveBeaconsRef.current && !isSoftwareGl) {
          const t = now * 0.0024;
          for (let i = 0; i < world.entries.length; i += 1) {
            const entry = world.entries[i];
            if (entry.beaconGroup.visible) {
              entry.beaconGroup.position.y =
                entry.baseY + Math.sin(t + i * 0.7) * 0.32;
              entry.beaconGroup.rotation.y = t * 0.65 + i * 0.4;
            }
          }
        }

        const dampingActive = controls.update();
        renderer.render(scene, camera);

        // Keep loop alive so Maru continuously patrols campus walkways (throttled cleanly on software WebGL)
        const keepLooping = true;

        if (keepLooping) {
          scheduleFrame();
        }
      };

      const scheduleFrame = () => {
        if (disposed || renderScheduled) return;
        renderScheduled = true;
        if (isSoftwareGl) {
          const gl = renderer.getContext();
          const fence =
            gl && typeof (gl as WebGL2RenderingContext).fenceSync === 'function'
              ? (gl as WebGL2RenderingContext).fenceSync(
                  (gl as WebGL2RenderingContext).SYNC_GPU_COMMANDS_COMPLETE,
                  0
                )
              : null;
          if (fence) {
            (gl as WebGL2RenderingContext).flush();
            (gl as WebGL2RenderingContext).deleteSync(fence);
          }
          timerId = window.setTimeout(() => {
            rafId = requestAnimationFrame(stepAndRender);
          }, 80);
        } else {
          rafId = requestAnimationFrame(stepAndRender);
        }
      };

      requestRenderRef.current = scheduleFrame;

      flyToRef.current = (pos, target) => {
        desiredCamPos.set(...pos);
        desiredTarget.set(...target);
        isTransitioning = true;
        scheduleFrame();
      };

      const onControlsStart = () => {
        isTransitioning = false;
      };
      const onControlsChange = () => {
        scheduleFrame();
      };
      controls.addEventListener('start', onControlsStart);
      controls.addEventListener('change', onControlsChange);

      // Raycasting: click vs drag detection + throttled hover cursor
      const raycaster = new THREE.Raycaster();
      const pointerNdc = new THREE.Vector2();
      let downX = 0;
      let downY = 0;
      let lastHoverCheck = 0;

      const updatePointer = (ev: PointerEvent) => {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      };

      const onPointerDown = (ev: PointerEvent) => {
        downX = ev.clientX;
        downY = ev.clientY;
      };

      const onPointerUp = (ev: PointerEvent) => {
        const moved = Math.hypot(ev.clientX - downX, ev.clientY - downY);
        const maxTapMove = ev.pointerType === 'touch' ? 12 : 6;
        if (moved > maxTapMove) return; // User was orbiting/panning

        updatePointer(ev);
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(pickTargets, false);
        if (hits.length > 0) {
          if (hits[0].object.userData.isMaru) {
            onSelectMaruCallbackRef.current();
            return;
          }
          const hitKey = hits[0].object.userData.buildingKey as string | undefined;
          if (hitKey) {
            onSelectBuildingCallbackRef.current(hitKey);
            return;
          }
        }
      };

      const onPointerMove = (ev: PointerEvent) => {
        const now = performance.now();
        if (now - lastHoverCheck < 55) return;
        lastHoverCheck = now;

        updatePointer(ev);
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(pickTargets, false);
        renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointerup', onPointerUp);
      renderer.domElement.addEventListener('pointermove', onPointerMove);

      // Resize observer
      const resizeObserver = new ResizeObserver(() => {
        if (disposed) return;
        const w = Math.max(mountEl.clientWidth, 320);
        const h = Math.max(mountEl.clientHeight, 240);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        scheduleFrame();
      });
      resizeObserver.observe(mountEl);

      // Context loss handling
      const onContextLost = (e: Event) => {
        e.preventDefault();
        cancelScheduled();
        setWebglError('3D 그래픽 컨텍스트가 일시 중단되었습니다. 지도를 다시 열어 주세요.');
      };
      const onContextRestored = () => {
        setWebglError(null);
        scheduleFrame();
      };
      renderer.domElement.addEventListener('webglcontextlost', onContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

      // Initial render
      scheduleFrame();

      return () => {
        disposed = true;
        cancelScheduled();
        resizeObserver.disconnect();
        controls.removeEventListener('start', onControlsStart);
        controls.removeEventListener('change', onControlsChange);
        controls.dispose();

        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

        scene.traverse((obj) => {
          if (
            obj instanceof THREE.Mesh ||
            obj instanceof THREE.Sprite ||
            obj instanceof THREE.LineSegments
          ) {
            obj.geometry?.dispose();
            const mats = Array.isArray(obj.material)
              ? obj.material
              : [obj.material];
            mats.forEach((m) => {
              if (!m) return;
              const std = m as THREE.MeshStandardMaterial;
              std.map?.dispose();
              std.dispose();
            });
          }
        });

        envRT.dispose();
        pmremGenerator.dispose();
        renderer.dispose();
        worldRef.current = null;
        maruRef.current = null;
        sceneRef.current = null;
        keyLightRef.current = null;
        hemiLightRef.current = null;
        if (renderer.domElement.parentNode === mountEl) {
          mountEl.removeChild(renderer.domElement);
        }
      };
    } catch {
      setWebglError('3D 지도를 초기화하는 중 문제가 발생했습니다.');
    }
  }, [isOpen, activeCampus]);

  // Sync light/dark monochrome atmosphere without destroying WebGLRenderer
  useEffect(() => {
    const scene = sceneRef.current;
    const world = worldRef.current;
    const keyLight = keyLightRef.current;
    const hemiLight = hemiLightRef.current;
    if (!isOpen || !scene || !world || !keyLight || !hemiLight) return;

    const skyHex = isDark ? 0x090b10 : 0xeef0f4;
    scene.background = new THREE.Color(skyHex);
    scene.fog = new THREE.FogExp2(skyHex, isDark ? 0.0068 : 0.0052);

    hemiLight.color.setHex(isDark ? 0xd4d4d8 : 0xffffff);
    hemiLight.groundColor.setHex(isDark ? 0x18181b : 0xb4b8c2);
    hemiLight.intensity = isDark ? 0.65 : 0.95;

    keyLight.color.setHex(isDark ? 0xe4e4e7 : 0xffffff);
    keyLight.intensity = isDark ? 1.25 : 1.85;

    world.groundMat.color.setHex(isDark ? 0x111317 : 0xe4e6eb);
    world.roadMat.color.setHex(isDark ? 0x20242c : 0xcbd0d8);
    world.plazaMat.color.setHex(isDark ? 0x272b33 : 0xf4f5f7);
    world.lawnMat.color.setHex(isDark ? 0x1c1f26 : 0xd4d7dd);
    world.treeCrownMat.color.setHex(isDark ? 0x3f3f46 : 0xb4bac4);
    world.trunkMat.color.setHex(isDark ? 0x27272a : 0x52525b);
    world.lampBulbMat.emissiveIntensity = isDark ? 1.2 : 0.1;

    world.plinthMat.color.setHex(isDark ? 0x2e323b : 0xbec4ce);
    world.bodyLightMat.color.setHex(isDark ? 0x3b404c : 0xf8f9fa);
    world.bodyMidMat.color.setHex(isDark ? 0x2d313b : 0xdde1e7);
    world.bodyDarkMat.color.setHex(isDark ? 0x16181d : 0x27272a);
    world.metalFrameMat.color.setHex(isDark ? 0x52525b : 0x3f3f46);
    world.edgeLineMat.color.setHex(isDark ? 0x71717a : 0x52525b);
    world.edgeLineMat.opacity = isDark ? 0.55 : 0.42;

    // Subtle cool-white architectural window glow in dark mode
    world.entries.forEach((entry) => {
      entry.windowMaterials.forEach((wMat) => {
        wMat.color.setHex(isDark ? 0x27272a : 0x3f3f46);
        wMat.emissive.setHex(isDark ? 0xe4e4e7 : 0x000000);
        wMat.emissiveIntensity = isDark ? 0.16 : 0;
      });
    });

    if (maruRef.current) {
      maruRef.current.setTheme(isDark);
      maruRef.current.setLabelState(isDark, isFollowingMaru);
    }

    requestRenderRef.current();
  }, [isOpen, isDark, isFollowingMaru, activeCampus]);

  // Sync item markers, labels, and selected building ring
  useEffect(() => {
    const world = worldRef.current;
    if (!isOpen || !world) return;

    let anyActive = false;

    world.entries.forEach((entry) => {
      const stats = statsByBuilding.get(entry.spec.key);
      const lostCount = stats?.lostActive ?? 0;
      const foundCount = stats?.foundActive ?? 0;
      const resolvedCount = stats?.resolved ?? 0;
      const activeCount = lostCount + foundCount;
      const isSelected = selectedBuildingKey === entry.spec.key;

      if (activeCount > 0) anyActive = true;

      // Update monochrome selection ring
      entry.selectionRing.visible = isSelected;
      (entry.selectionRing.material as THREE.MeshBasicMaterial).color.setHex(
        isDark ? 0xfafafa : 0x18181b
      );

      // Update 3D beacon pin visibility & color
      const showBeacon = activeCount > 0 || resolvedCount > 0;
      entry.beaconGroup.visible = showBeacon;
      if (showBeacon) {
        const pinColorHex =
          activeCount > 0
            ? lostCount > 0 && foundCount === 0
              ? 0xef4444
              : foundCount > 0 && lostCount === 0
                ? 0x2563eb
                : 0x003876
            : 0x10b981;
        entry.beaconPinMat.color.setHex(pinColorHex);
        entry.beaconPinMat.emissive.setHex(pinColorHex);
        entry.beaconPinMat.emissiveIntensity = isSelected ? 0.65 : 0.35;
        entry.beaconHaloMat.color.setHex(pinColorHex);

        // Raise label above beacon so they never overlap
        entry.labelSprite.position.y = entry.spec.height + 5.7;
      } else {
        entry.labelSprite.position.y = entry.spec.height + 2.4;
      }

      // Redraw Korean CanvasTexture label pill
      drawLabelCanvas(
        entry.labelCanvas,
        entry.spec.shortName,
        lostCount,
        foundCount,
        resolvedCount,
        isSelected,
        isDark
      );
      entry.labelTexture.needsUpdate = true;
    });

    hasActiveBeaconsRef.current = anyActive;
    requestRenderRef.current();
  }, [isOpen, statsByBuilding, selectedBuildingKey, isDark, activeCampus]);

  if (!isOpen) return null;

  const handleSelectPreset = (preset: CameraPreset) => {
    setIsFollowingMaru(false);
    isFollowingMaruRef.current = false;
    setActivePresetId(preset.id);
    if (preset.id === 'overview') {
      setSelectedBuildingKey(null);
    }
    flyToRef.current(preset.position, preset.target);
  };

  const handleSwitchCampus = (nextCampus: CampusType) => {
    if (nextCampus === activeCampus) return;
    setSelectedBuildingKey(null);
    setIsFollowingMaru(false);
    isFollowingMaruRef.current = false;
    setActivePresetId('overview');
    setActiveCampus(nextCampus);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#dbeafe] dark:bg-[#0b0f19]"
      role="dialog"
      aria-modal="true"
      aria-label={`명지대학교 ${activeCampus} 3D 분실물 지도`}
    >
      {/* Solid Minimal Top Header (zero backdrop-blur over WebGL) */}
      <header className="min-h-[56px] px-3 sm:px-6 py-2 bg-white dark:bg-[#0b0f19] border-b border-[#e2e8f0] dark:border-[#334155] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#e8f0fe] dark:bg-[#1e293b] text-[#003876] dark:text-[#60a5fa] flex items-center justify-center shrink-0">
            <Compass className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-[#0f172a] dark:text-[#f8fafc] truncate">
              명지대 {activeCampus} 3D 지도
            </h2>
            <p className="text-[11px] text-[#64748b] dark:text-[#94a3b8] truncate tabular-nums">
              진행중인 위치 마커 {totalActiveCount}건 · 드래그 회전 / 스크롤 확대
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Campus Switcher (Dual-Campus Capsule Switch) */}
          <div
            role="tablist"
            aria-label="3D 지도 캠퍼스 선택"
            className="inline-flex p-1 rounded-full bg-[#eef2f7] dark:bg-[#131b2e] border border-[#dce4f0] dark:border-[#334155]"
          >
            {(
              [
                {
                  id: '자연캠퍼스',
                  label: '자연',
                  region: '용인',
                  icon: Trees,
                  activeClass:
                    'bg-white dark:bg-[#1e293b] text-[#0f766e] dark:text-[#34d399] shadow-sm border border-emerald-500/25 dark:border-emerald-400/30',
                },
                {
                  id: '인문캠퍼스',
                  label: '인문',
                  region: '서울',
                  icon: Landmark,
                  activeClass:
                    'bg-white dark:bg-[#1e293b] text-[#4338ca] dark:text-[#818cf8] shadow-sm border border-indigo-500/25 dark:border-indigo-400/30',
                },
              ] as const
            ).map((c) => {
              const active = activeCampus === c.id;
              const Icon = c.icon;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSwitchCampus(c.id)}
                  className={`inline-flex items-center gap-1 min-h-[32px] px-3 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                    active
                      ? c.activeClass
                      : 'text-[#64748b] dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-white border border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{c.label}</span>
                  <span className="hidden sm:inline text-[10px] font-semibold opacity-75">
                    · {c.region}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="hidden md:flex items-center gap-3 text-xs font-semibold text-[#64748b] dark:text-[#94a3b8]">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#ef4444]" aria-hidden="true" />
              분실
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2563eb]" aria-hidden="true" />
              습득
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#10b981]" aria-hidden="true" />
              완료
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="3D 지도 닫기"
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl bg-[#f1f4f9] dark:bg-[#1e293b] hover:bg-[#e2e8f0] dark:hover:bg-[#334155] text-xs sm:text-sm font-bold text-[#0f172a] dark:text-[#f8fafc] transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            <span>닫기</span>
          </button>
        </div>
      </header>

      {/* Main 3D Viewport */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        {webglError ? (
          <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
            <div className="max-w-sm rounded-2xl bg-white dark:bg-[#131b2e] border border-[#e2e8f0] dark:border-[#334155] p-6 space-y-4 shadow-lg">
              <p className="text-sm font-bold text-[#0f172a] dark:text-[#f8fafc]">
                {webglError}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-5 rounded-xl bg-[#003876] dark:bg-[#2563eb] text-white text-sm font-bold"
              >
                피드로 돌아가기
              </button>
            </div>
          </div>
        ) : (
          <div ref={canvasMountRef} className="w-full h-full touch-none" />
        )}

        {/* Single Collapsible Bottom Control Dock (Zero backdrop-blur over WebGL) */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3 sm:p-4 flex justify-center">
          <div className="pointer-events-auto w-full max-w-3xl rounded-2xl bg-white/95 dark:bg-[#131b2e]/95 border border-[#e2e8f0] dark:border-[#334155] shadow-2xl overflow-hidden">
            {/* Dock Header Bar */}
            <div className="px-3.5 sm:px-4 py-2.5 border-b border-[#e2e8f0] dark:border-[#334155]/80 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <MapPin
                  className="w-4 h-4 text-[#003876] dark:text-[#60a5fa] shrink-0"
                  aria-hidden="true"
                />
                {selectedSpec ? (
                  <p className="text-xs sm:text-sm font-bold text-[#0f172a] dark:text-[#f8fafc] truncate tabular-nums">
                    {selectedSpec.key}
                    <span className="ml-2 font-semibold text-[#64748b] dark:text-[#94a3b8]">
                      분실 {selectedStats?.lostActive ?? 0} · 습득 {selectedStats?.foundActive ?? 0} · 완료 {selectedStats?.resolved ?? 0}
                    </span>
                  </p>
                ) : (
                  <p className="text-xs sm:text-sm font-semibold text-[#0f172a] dark:text-[#f8fafc] truncate">
                    건물이나 핀을 누르면 상세 위치와 물품을 확인할 수 있어요
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {selectedSpec && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBuildingKey(null);
                      const overview = campusConfig.presets[0];
                      setActivePresetId('overview');
                      flyToRef.current(overview.position, overview.target);
                    }}
                    className="inline-flex items-center gap-1 min-h-[34px] px-2.5 rounded-lg text-xs font-semibold text-[#2563eb] dark:text-[#60a5fa] hover:bg-[#e8f0fe] dark:hover:bg-[#1e293b] whitespace-nowrap transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    전체보기
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDockExpanded((prev) => !prev)}
                  aria-expanded={dockExpanded}
                  className="inline-flex items-center gap-1 min-h-[34px] px-2.5 rounded-lg bg-[#f1f4f9] dark:bg-[#1e293b] text-xs font-semibold text-[#0f172a] dark:text-[#f8fafc] whitespace-nowrap"
                >
                  <span>{dockExpanded ? '접기' : '메뉴 열기'}</span>
                  {dockExpanded ? (
                    <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {dockExpanded && (
              <div className="p-3 sm:p-4 space-y-3">
                {/* Camera Presets + Type Filter */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                    <button
                      type="button"
                      onClick={() => {
                        if (isFollowingMaru) {
                          setIsFollowingMaru(false);
                          isFollowingMaruRef.current = false;
                        } else {
                          focusMaru();
                        }
                      }}
                      className={`inline-flex items-center gap-1.5 min-h-[34px] px-2.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                        isFollowingMaru
                          ? 'bg-[#0284c7] text-white'
                          : 'bg-[#e0f2fe] dark:bg-[#0c4a6e]/50 text-[#003876] dark:text-[#7dd3fc] hover:bg-[#bae6fd] dark:hover:bg-[#075985]/60'
                      }`}
                    >
                      <img
                        src="/assets/aistudio/image_34bdc9aa.png"
                        alt="마루"
                        className="w-4 h-4 object-contain shrink-0"
                      />
                      <span>{isFollowingMaru ? '마루 따라가는 중' : '마루 따라가기'}</span>
                    </button>

                    {campusConfig.presets.map((preset) => {
                      const active =
                        activePresetId === preset.id &&
                        !selectedBuildingKey &&
                        !isFollowingMaru;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleSelectPreset(preset)}
                          className={`min-h-[34px] px-3 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                            active
                              ? 'bg-[#003876] dark:bg-[#2563eb] text-white'
                              : 'bg-[#f1f4f9] dark:bg-[#1e293b] text-[#434750] dark:text-[#cbd5e1] hover:bg-[#e2e8f0] dark:hover:bg-[#334155]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1 bg-[#f1f4f9] dark:bg-[#0b111e] p-0.5 rounded-lg">
                    {(
                      [
                        { id: 'all', label: '전체' },
                        { id: 'lost', label: '분실' },
                        { id: 'found', label: '습득' },
                      ] as const
                    ).map((f) => {
                      const active = mapFilterType === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setMapFilterType(f.id)}
                          className={`min-h-[30px] px-2.5 rounded-md text-xs font-bold whitespace-nowrap transition-colors ${
                            active
                              ? 'bg-white dark:bg-[#2563eb] text-[#003876] dark:text-white shadow-xs'
                              : 'text-[#64748b] dark:text-[#94a3b8]'
                          }`}
                        >
                          {f.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quick Building Strip */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {campusConfig.specs.map((b) => {
                    const st = statsByBuilding.get(b.key);
                    const activeCnt = (st?.lostActive ?? 0) + (st?.foundActive ?? 0);
                    const isSel = selectedBuildingKey === b.key;
                    return (
                      <button
                        key={b.key}
                        type="button"
                        onClick={() => focusBuilding(isSel ? null : b.key)}
                        className={`inline-flex items-center gap-1.5 min-h-[34px] px-2.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                          isSel
                            ? 'bg-[#003876] dark:bg-[#2563eb] text-white border-transparent'
                            : activeCnt > 0
                              ? 'bg-white dark:bg-[#0f172a] text-[#0f172a] dark:text-[#f8fafc] border-[#2563eb]'
                              : 'bg-white dark:bg-[#0f172a] text-[#64748b] dark:text-[#94a3b8] border-[#e2e8f0] dark:border-[#334155]'
                        }`}
                      >
                        <span>{b.shortName}</span>
                        {activeCnt > 0 && (
                          <span
                            className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold tabular-nums ${
                              isSel
                                ? 'bg-white text-[#003876]'
                                : 'bg-[#ef4444] text-white'
                            }`}
                          >
                            {activeCnt}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Selected Building Inspector */}
                {selectedSpec && (
                  <div className="pt-2 border-t border-[#e2e8f0] dark:border-[#334155]/80 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold text-[#2563eb] dark:text-[#60a5fa]">
                          {selectedSpec.zoneLabel}
                        </span>
                        <p className="text-xs text-[#64748b] dark:text-[#94a3b8]">
                          {selectedSpec.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onApplyBuildingFilter(selectedSpec.key, activeCampus);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-xl border border-[#e2e8f0] dark:border-[#334155] text-xs font-semibold text-[#0f172a] dark:text-[#f8fafc] hover:bg-[#f1f4f9] dark:hover:bg-[#1e293b] whitespace-nowrap"
                        >
                          <Filter className="w-3.5 h-3.5" aria-hidden="true" />
                          피드에서 보기
                        </button>
                        <button
                          type="button"
                          onClick={() => onCreateAtBuilding(selectedSpec.key, activeCampus)}
                          className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-xl bg-[#003876] dark:bg-[#2563eb] text-white text-xs font-bold whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          이 건물에 등록
                        </button>
                      </div>
                    </div>

                    {selectedStats && selectedStats.items.length > 0 ? (
                      <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pr-0.5">
                        {selectedStats.items.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => onSelectItem(item)}
                            className="text-left p-2.5 rounded-xl bg-[#f8f9ff] dark:bg-[#0b111e] border border-[#e2e8f0] dark:border-[#334155] hover:border-[#2563eb] flex items-center justify-between gap-2 transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                    item.status === 'resolved'
                                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                      : item.type === 'lost'
                                        ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                                        : 'bg-blue-100 text-[#003876] dark:bg-blue-950 dark:text-blue-300'
                                  }`}
                                >
                                  {item.status === 'resolved'
                                    ? '해결완료'
                                    : item.type === 'lost'
                                      ? '분실'
                                      : '습득'}
                                </span>
                                <span className="text-xs font-bold text-[#0f172a] dark:text-[#f8fafc] truncate">
                                  {item.title}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#64748b] dark:text-[#94a3b8] truncate mt-0.5">
                                {item.detailLocation}
                              </p>
                            </div>
                            <div className="flex flex-col items-end gap-0.5 shrink-0">
                              <span className="text-[11px] font-semibold text-[#2563eb] dark:text-[#60a5fa]">
                                상세
                              </span>
                              <span className="inline-flex items-center gap-0.5 text-[10px] text-[#64748b] dark:text-[#94a3b8] tabular-nums">
                                <Eye className="w-3 h-3" aria-hidden="true" />
                                {(item.viewCount ?? 0).toLocaleString()}
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[#64748b] dark:text-[#94a3b8] py-1">
                        현재 이 건물에 해당하는 등록된 게시글이 없습니다.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
