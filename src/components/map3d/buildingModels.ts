import * as THREE from 'three';
import type { CampusType } from '../../types';
import {
  CAMPUS_ROADS,
  HUMANITIES_ROADS,
  type CampusBuildingSpec,
} from './campusLayout';

export interface BuildingSceneEntry {
  spec: CampusBuildingSpec;
  rootGroup: THREE.Group;
  hitMesh: THREE.Mesh;
  beaconGroup: THREE.Group;
  beaconPinMat: THREE.MeshStandardMaterial;
  beaconHaloMat: THREE.MeshBasicMaterial;
  selectionRing: THREE.Mesh;
  labelSprite: THREE.Sprite;
  labelCanvas: HTMLCanvasElement;
  labelTexture: THREE.CanvasTexture;
  windowMaterials: THREE.MeshStandardMaterial[];
  baseY: number;
}

export interface CampusWorldThemeAssets {
  groundMat: THREE.MeshStandardMaterial;
  roadMat: THREE.MeshStandardMaterial;
  plazaMat: THREE.MeshStandardMaterial;
  lawnMat: THREE.MeshStandardMaterial;
  treeCrownMat: THREE.MeshStandardMaterial;
  trunkMat: THREE.MeshStandardMaterial;
  lampBulbMat: THREE.MeshStandardMaterial;
  plinthMat: THREE.MeshStandardMaterial;
  bodyLightMat: THREE.MeshStandardMaterial;
  bodyMidMat: THREE.MeshStandardMaterial;
  bodyDarkMat: THREE.MeshStandardMaterial;
  metalFrameMat: THREE.MeshStandardMaterial;
  edgeLineMat: THREE.LineBasicMaterial;
  entries: BuildingSceneEntry[];
}

function createMonochromeGroundTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#eceff3';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1200; i += 1) {
      const x = (i * 73) % 256;
      const y = (i * 137) % 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.035)';
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.06)';
    ctx.lineWidth = 1;
    for (let p = 0; p <= 256; p += 32) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(256, p);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 24);
  return tex;
}

function createMonochromeFacadeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f4f4f5';
    ctx.fillRect(0, 0, 256, 256);

    // Architectural floor slab lines & window bay grid
    const rows = 8;
    const cols = 12;
    const rowH = 256 / rows;
    const colW = 256 / cols;

    for (let r = 0; r < rows; r += 1) {
      const y = r * rowH;
      // Floor slab band
      ctx.fillStyle = '#e4e4e7';
      ctx.fillRect(0, y, 256, rowH * 0.28);

      // Recessed monochrome glazing bays
      for (let c = 0; c < cols; c += 1) {
        const x = c * colW;
        ctx.fillStyle = '#3f3f46';
        ctx.fillRect(x + 2, y + rowH * 0.34, colW - 4, rowH * 0.56);
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        ctx.fillRect(x + 3, y + rowH * 0.36, (colW - 6) * 0.45, rowH * 0.22);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

function createMonochromeFieldTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Monochrome track ring
    ctx.fillStyle = '#71717a';
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    for (let inset = 8; inset <= 22; inset += 7) {
      ctx.beginPath();
      ctx.roundRect(inset, inset, 512 - inset * 2, 256 - inset * 2, 68 - inset * 0.6);
      ctx.stroke();
    }

    // Monochrome inner field
    ctx.fillStyle = '#a1a1aa';
    ctx.beginPath();
    ctx.roundRect(30, 28, 452, 200, 48);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let x = 56; x < 456; x += 40) {
      ctx.fillRect(x, 38, 20, 180);
    }

    // Crisp white pitch lines
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.strokeRect(52, 42, 408, 172);
    ctx.beginPath();
    ctx.moveTo(256, 42);
    ctx.lineTo(256, 214);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(256, 128, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeRect(52, 86, 44, 84);
    ctx.strokeRect(416, 86, 44, 84);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function drawLabelCanvas(
  canvas: HTMLCanvasElement,
  shortName: string,
  lostCount: number,
  foundCount: number,
  resolvedCount: number,
  isSelected: boolean,
  isDark: boolean
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const activeCount = lostCount + foundCount;
  const hasBadge = activeCount > 0 || resolvedCount > 0;

  ctx.font = '700 32px "Pretendard Variable", "Pretendard", "Plus Jakarta Sans", sans-serif';
  const textWidth = ctx.measureText(shortName).width;
  const badgeText = activeCount > 0 ? `${activeCount}` : resolvedCount > 0 ? '✓' : '';
  const badgeWidth = hasBadge ? Math.max(40, ctx.measureText(badgeText).width + 24) : 0;

  const padX = 24;
  const gap = hasBadge ? 12 : 0;
  const pillW = Math.min(w - 16, textWidth + padX * 2 + badgeWidth + gap);
  const pillH = 66;
  const rx = (w - pillW) / 2;
  const ry = (h - pillH) / 2 - 4;

  // Drop shadow
  ctx.save();
  ctx.shadowColor = isDark ? 'rgba(0,0,0,0.72)' : 'rgba(0,0,0,0.22)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;

  // Monochrome pill background
  ctx.fillStyle = isSelected
    ? isDark
      ? '#fafafa'
      : '#18181b'
    : isDark
      ? '#18181b'
      : '#ffffff';
  ctx.beginPath();
  ctx.roundRect(rx, ry, pillW, pillH, 16);
  ctx.fill();
  ctx.restore();

  // Pill border
  ctx.lineWidth = isSelected ? 3 : 2.5;
  ctx.strokeStyle = isSelected
    ? isDark
      ? '#d4d4d8'
      : '#09090b'
    : activeCount > 0
      ? lostCount > 0 && foundCount === 0
        ? '#ef4444'
        : '#2563eb'
      : isDark
        ? '#52525b'
        : '#a1a1aa';
  ctx.beginPath();
  ctx.roundRect(rx, ry, pillW, pillH, 16);
  ctx.stroke();

  // Building title
  ctx.fillStyle = isSelected
    ? isDark
      ? '#09090b'
      : '#ffffff'
    : isDark
      ? '#fafafa'
      : '#18181b';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = '700 32px "Pretendard Variable", "Pretendard", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(shortName, rx + padX, ry + pillH / 2 + 1);

  // Vivid semantic count badge (pops cleanly against monochrome architecture)
  if (hasBadge) {
    const bx = rx + padX + textWidth + gap;
    const by = ry + (pillH - 38) / 2;
    ctx.fillStyle =
      activeCount > 0
        ? lostCount > 0 && foundCount === 0
          ? '#ef4444'
          : foundCount > 0 && lostCount === 0
            ? '#2563eb'
            : '#003876'
        : '#10b981';
    ctx.beginPath();
    ctx.roundRect(bx, by, badgeWidth, 38, 19);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 26px "Plus Jakarta Sans", "Pretendard", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(badgeText, bx + badgeWidth / 2, by + 20);
  }
}

function buildCompositeBuildingGroup(
  spec: CampusBuildingSpec,
  shared: {
    plinthMat: THREE.MeshStandardMaterial;
    bodyLightMat: THREE.MeshStandardMaterial;
    bodyMidMat: THREE.MeshStandardMaterial;
    bodyDarkMat: THREE.MeshStandardMaterial;
    metalFrameMat: THREE.MeshStandardMaterial;
    edgeLineMat: THREE.LineBasicMaterial;
    contactShadowMat: THREE.MeshBasicMaterial;
    isDark: boolean;
  }
): {
  modelGroup: THREE.Group;
  hitMesh: THREE.Mesh;
  windowMaterials: THREE.MeshStandardMaterial[];
} {
  const modelGroup = new THREE.Group();
  const windowMaterials: THREE.MeshStandardMaterial[] = [];

  const createGlassMat = () => {
    const mat = new THREE.MeshStandardMaterial({
      color: shared.isDark ? 0x27272a : 0x3f3f46,
      roughness: 0.16,
      metalness: 0.3,
      emissive: new THREE.Color(shared.isDark ? 0xe4e4e7 : 0x000000),
      emissiveIntensity: shared.isDark ? 0.16 : 0,
    });
    windowMaterials.push(mat);
    return mat;
  };

  const addPart = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    px: number,
    py: number,
    pz: number,
    ry = 0,
    castShadow = true,
    withEdges = true
  ) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(px, py, pz);
    if (ry !== 0) mesh.rotation.y = ry;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    modelGroup.add(mesh);

    if (withEdges) {
      const edges = new THREE.EdgesGeometry(geo, 18);
      const line = new THREE.LineSegments(edges, shared.edgeLineMat);
      line.position.set(px, py, pz);
      if (ry !== 0) line.rotation.y = ry;
      modelGroup.add(line);
    }
    return mesh;
  };

  const w = spec.width;
  const d = spec.depth;
  const h = spec.height;

  // Grounding contact shadow disc
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(w + 2.2, d + 2.2),
    shared.contactShadowMat
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.02;
  modelGroup.add(shadowPlane);

  if (spec.style === 'library') {
    const glassMat = createGlassMat();
    addPart(new THREE.BoxGeometry(w + 1.4, 0.5, d + 1.4), shared.plinthMat, 0, 0.25, 0);
    addPart(new THREE.BoxGeometry(w * 0.94, h * 0.56, d * 0.88), shared.bodyLightMat, 0, 0.5 + h * 0.28, 0);
    addPart(new THREE.BoxGeometry(w * 0.96, h * 0.36, d * 0.82), glassMat, 0, 0.5 + h * 0.44, 0.15, 0, true, false);
    addPart(new THREE.BoxGeometry(w * 0.72, h * 0.38, d * 0.68), shared.bodyMidMat, 0, 0.5 + h * 0.74, -0.2);
    addPart(new THREE.BoxGeometry(w * 0.74, h * 0.2, d * 0.7), glassMat, 0, 0.5 + h * 0.78, -0.2, 0, true, false);
    addPart(new THREE.BoxGeometry(w * 0.99, 0.3, d * 0.92), shared.bodyDarkMat, 0, 0.5 + h * 0.58, 0);
    addPart(new THREE.BoxGeometry(w * 0.78, 0.3, d * 0.74), shared.bodyDarkMat, 0, 0.5 + h * 0.95, -0.2);
    // Entrance portico canopy
    addPart(new THREE.BoxGeometry(w * 0.48, 0.24, 1.8), shared.metalFrameMat, 0, 2.3, d * 0.46 + 0.7);
    addPart(new THREE.CylinderGeometry(0.16, 0.18, 2.1, 10), shared.metalFrameMat, -w * 0.18, 1.25, d * 0.46 + 1.3, 0, true, false);
    addPart(new THREE.CylinderGeometry(0.16, 0.18, 2.1, 10), shared.metalFrameMat, w * 0.18, 1.25, d * 0.46 + 1.3, 0, true, false);
  } else if (spec.style === 'dormitory') {
    const glassMat = createGlassMat();
    addPart(new THREE.BoxGeometry(w + 1.0, 0.65, d + 1.0), shared.plinthMat, 0, 0.325, 0);
    addPart(new THREE.BoxGeometry(w * 0.94, 1.6, d * 0.78), shared.bodyMidMat, 0, 1.45, 0);

    const offsets = [-w * 0.31, 0, w * 0.31];
    offsets.forEach((ox, idx) => {
      const th = h * (idx === 1 ? 0.95 : 0.82);
      addPart(new THREE.BoxGeometry(w * 0.27, th, d * 0.62), shared.bodyLightMat, ox, 0.65 + th / 2, 0);
      addPart(new THREE.BoxGeometry(w * 0.28, th * 0.62, d * 0.48), glassMat, ox, 0.65 + th * 0.52, 0.12, 0, true, false);
      addPart(new THREE.BoxGeometry(w * 0.29, 0.36, d * 0.66), shared.bodyDarkMat, ox, 0.65 + th + 0.18, 0);
      addPart(new THREE.BoxGeometry(w * 0.16, 0.55, d * 0.24), shared.bodyMidMat, ox, 0.65 + th + 0.6, -0.2);
    });
  } else if (spec.style === 'gymStadium') {
    const pitchMat = new THREE.MeshStandardMaterial({
      map: createMonochromeFieldTexture(),
      roughness: 0.88,
      metalness: 0.0,
    });
    const fieldGroup = new THREE.Group();
    const fieldMesh = new THREE.Mesh(
      new THREE.BoxGeometry(d * 0.96, 0.18, w * 0.56),
      pitchMat
    );
    fieldMesh.rotation.y = Math.PI / 2;
    fieldMesh.receiveShadow = true;
    fieldGroup.position.set(w * 0.22, 0.09, 0);
    fieldGroup.add(fieldMesh);

    const fieldEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(w * 0.56, 0.18, d * 0.96), 18);
    const fieldLine = new THREE.LineSegments(fieldEdges, shared.edgeLineMat);
    fieldLine.position.set(w * 0.22, 0.09, 0);
    modelGroup.add(fieldGroup);
    modelGroup.add(fieldLine);

    const glassMat = createGlassMat();
    const gx = -w * 0.28;
    addPart(new THREE.BoxGeometry(w * 0.36, 0.5, d * 0.78), shared.plinthMat, gx, 0.25, 0);
    addPart(new THREE.BoxGeometry(w * 0.33, h * 0.62, d * 0.7), shared.bodyLightMat, gx, 0.5 + h * 0.31, 0);
    addPart(new THREE.BoxGeometry(w * 0.34, h * 0.22, d * 0.54), glassMat, gx, 0.5 + h * 0.45, 0, 0, true, false);

    const archGeo = new THREE.CylinderGeometry(
      d * 0.38,
      d * 0.38,
      w * 0.35,
      18,
      1,
      false,
      0,
      Math.PI
    );
    archGeo.rotateZ(Math.PI / 2);
    archGeo.rotateY(Math.PI / 2);
    const arch = new THREE.Mesh(archGeo, shared.bodyDarkMat);
    arch.scale.set(1, 0.45, 1);
    arch.position.set(gx, 0.5 + h * 0.62, 0);
    arch.castShadow = true;
    arch.receiveShadow = true;
    modelGroup.add(arch);

    const archEdges = new THREE.EdgesGeometry(archGeo, 22);
    const archLine = new THREE.LineSegments(archEdges, shared.edgeLineMat);
    archLine.scale.set(1, 0.45, 1);
    archLine.position.set(gx, 0.5 + h * 0.62, 0);
    modelGroup.add(archLine);
  } else if (spec.style === 'mainGate') {
    const glassMat = createGlassMat();
    addPart(new THREE.BoxGeometry(w, 0.18, d), shared.plinthMat, 0, 0.09, 0, 0, false);
    addPart(new THREE.BoxGeometry(1.1, h * 0.92, 1.2), shared.bodyLightMat, -2.8, h * 0.46, 0);
    addPart(new THREE.BoxGeometry(1.1, h * 0.92, 1.2), shared.bodyLightMat, 2.8, h * 0.46, 0);
    addPart(new THREE.BoxGeometry(7.2, 0.85, 1.45), shared.bodyDarkMat, 0, h * 0.92, 0);
    addPart(new THREE.BoxGeometry(7.5, 0.25, 1.6), shared.metalFrameMat, 0, h * 1.03, 0);
    addPart(new THREE.BoxGeometry(1.6, 2.2, 1.6), shared.bodyMidMat, -4.1, 1.1, -0.5);
    addPart(new THREE.BoxGeometry(1.65, 0.8, 1.65), glassMat, -4.1, 1.4, -0.5, 0, true, false);
    addPart(new THREE.BoxGeometry(3.2, 0.2, 1.6), shared.metalFrameMat, 4.4, 2.4, 0.9);
    addPart(new THREE.BoxGeometry(3.0, 1.8, 0.14), glassMat, 4.4, 1.2, 0.25, 0, true, false);
    addPart(new THREE.CylinderGeometry(0.1, 0.1, 2.3, 8), shared.metalFrameMat, 3.1, 1.15, 1.4, 0, true, false);
    addPart(new THREE.CylinderGeometry(0.1, 0.1, 2.3, 8), shared.metalFrameMat, 5.7, 1.15, 1.4, 0, true, false);
  } else if (spec.style === 'chapel') {
    // 60주년 채플관: grand stepped plinth + glass atrium lobby + iconic sloped/peaked auditorium crown
    const glassMat = createGlassMat();
    addPart(new THREE.BoxGeometry(w + 1.2, 0.55, d + 1.2), shared.plinthMat, 0, 0.275, 0);
    addPart(new THREE.BoxGeometry(w * 0.94, h * 0.52, d * 0.86), shared.bodyLightMat, 0, 0.55 + h * 0.26, 0);
    addPart(new THREE.BoxGeometry(w * 0.54, h * 0.48, d * 0.9), glassMat, 0, 0.55 + h * 0.26, 0.1, 0, true, false);
    addPart(new THREE.BoxGeometry(w * 0.78, h * 0.28, d * 0.72), shared.bodyMidMat, 0, 0.55 + h * 0.64, -0.1);
    addPart(new THREE.ConeGeometry(Math.min(w, d) * 0.56, h * 0.36, 4), shared.bodyDarkMat, 0, 0.55 + h * 0.95, -0.1, Math.PI / 4);
    addPart(new THREE.BoxGeometry(0.18, 1.2, 0.18), shared.metalFrameMat, 0, 0.55 + h * 1.15, -0.1);
    addPart(new THREE.BoxGeometry(0.65, 0.16, 0.16), shared.metalFrameMat, 0, 0.55 + h * 1.19, -0.1);
  } else if (spec.style === 'mainHall') {
    // 인문캠퍼스 종합관 (구 본관): wide symmetrical heritage hall with central clock crown & portico
    const glassMat = createGlassMat();
    addPart(new THREE.BoxGeometry(w + 1.4, 0.6, d + 1.2), shared.plinthMat, 0, 0.3, 0);
    addPart(new THREE.BoxGeometry(w * 0.96, h * 0.68, d * 0.84), shared.bodyLightMat, 0, 0.6 + h * 0.34, 0);
    addPart(new THREE.BoxGeometry(w * 0.98, h * 0.22, d * 0.86), glassMat, 0, 0.6 + h * 0.25, 0, 0, true, false);
    addPart(new THREE.BoxGeometry(w * 0.98, h * 0.22, d * 0.86), glassMat, 0, 0.6 + h * 0.52, 0, 0, true, false);
    // Central grand pediment & upper clock tower volume
    addPart(new THREE.BoxGeometry(w * 0.36, h * 0.86, d * 0.92), shared.bodyMidMat, 0, 0.6 + h * 0.43, 0.12);
    addPart(new THREE.BoxGeometry(w * 0.28, h * 0.3, d * 0.68), shared.bodyLightMat, 0, 0.6 + h * 0.9, 0.05);
    addPart(new THREE.BoxGeometry(w * 0.99, 0.32, d * 0.9), shared.bodyDarkMat, 0, 0.6 + h * 0.7, 0);
    addPart(new THREE.BoxGeometry(w * 0.32, 0.34, d * 0.74), shared.bodyDarkMat, 0, 0.6 + h * 1.07, 0.05);
    // Front entrance colonnade canopy
    addPart(new THREE.BoxGeometry(w * 0.32, 0.26, 1.8), shared.metalFrameMat, 0, 2.35, d * 0.46 + 0.7);
    addPart(new THREE.CylinderGeometry(0.16, 0.18, 2.1, 10), shared.metalFrameMat, -w * 0.12, 1.3, d * 0.46 + 1.25, 0, true, false);
    addPart(new THREE.CylinderGeometry(0.16, 0.18, 2.1, 10), shared.metalFrameMat, w * 0.12, 1.3, d * 0.46 + 1.25, 0, true, false);
  } else if (spec.style === 'bangmokLibrary') {
    // 방목학술정보관: distinctive curved modern library wing + panoramic atrium glazing
    const glassMat = createGlassMat();
    addPart(new THREE.BoxGeometry(w + 1.2, 0.55, d + 1.2), shared.plinthMat, 0, 0.275, 0);
    addPart(new THREE.CylinderGeometry(w * 0.48, w * 0.5, h * 0.78, 24, 1, false, -Math.PI * 0.38, Math.PI * 0.76), shared.bodyLightMat, 0, 0.55 + h * 0.39, -0.4);
    addPart(new THREE.BoxGeometry(w * 0.88, h * 0.74, d * 0.68), shared.bodyMidMat, 0, 0.55 + h * 0.37, -0.35);
    addPart(new THREE.BoxGeometry(w * 0.82, h * 0.46, d * 0.76), glassMat, 0, 0.55 + h * 0.42, 0.18, 0, true, false);
    addPart(new THREE.BoxGeometry(w * 0.92, 0.32, d * 0.78), shared.bodyDarkMat, 0, 0.55 + h * 0.77, -0.2);
    addPart(new THREE.BoxGeometry(w * 0.52, h * 0.18, d * 0.44), shared.bodyLightMat, 0, 0.55 + h * 0.89, -0.25);
    addPart(new THREE.BoxGeometry(w * 0.44, 0.24, 1.6), shared.metalFrameMat, 0, 2.25, d * 0.4 + 0.75);
  } else if (spec.style === 'mccComplex') {
    // MCC관 (Myongji Campus Complex): modern stepped terraced educational complex
    const glassMat = createGlassMat();
    addPart(new THREE.BoxGeometry(w + 1.2, 0.6, d + 1.2), shared.plinthMat, 0, 0.3, 0);
    addPart(new THREE.BoxGeometry(w * 0.94, h * 0.48, d * 0.88), shared.bodyMidMat, 0, 0.6 + h * 0.24, 0);
    addPart(new THREE.BoxGeometry(w * 0.96, h * 0.28, d * 0.84), glassMat, 0, 0.6 + h * 0.28, 0.14, 0, true, false);
    addPart(new THREE.BoxGeometry(w * 0.68, h * 0.44, d * 0.74), shared.bodyLightMat, -w * 0.11, 0.6 + h * 0.68, -0.1);
    addPart(new THREE.BoxGeometry(w * 0.7, h * 0.24, d * 0.76), glassMat, -w * 0.11, 0.6 + h * 0.7, -0.1, 0, true, false);
    addPart(new THREE.BoxGeometry(w * 0.72, 0.32, d * 0.78), shared.bodyDarkMat, -w * 0.11, 0.6 + h * 0.92, -0.1);
    addPart(new THREE.BoxGeometry(w * 0.26, 0.32, d * 0.82), shared.bodyDarkMat, w * 0.33, 0.6 + h * 0.49, 0);
  } else if (spec.style === 'plazaPavilion') {
    // 본관 앞 광장: low open stone terrace & landmark campus obelisk
    addPart(new THREE.BoxGeometry(w, 0.24, d), shared.plinthMat, 0, 0.12, 0, 0, false);
    addPart(new THREE.BoxGeometry(w * 0.74, 0.18, d * 0.72), shared.bodyLightMat, 0, 0.33, 0, 0, false);
    addPart(new THREE.CylinderGeometry(0.45, 0.65, 1.3, 12), shared.bodyDarkMat, 0, 1.05, 0);
    addPart(new THREE.OctahedronGeometry(0.48, 0), shared.metalFrameMat, 0, 1.95, 0);
  } else if (spec.style === 'studentUnion') {
    const glassMat = createGlassMat();
    addPart(new THREE.BoxGeometry(w + 1.2, 0.5, d + 1.2), shared.plinthMat, 0, 0.25, 0);
    addPart(new THREE.BoxGeometry(w * 0.92, h * 0.48, d * 0.84), shared.bodyMidMat, 0, 0.5 + h * 0.24, 0);
    addPart(new THREE.BoxGeometry(w * 0.95, h * 0.26, d * 0.72), glassMat, 0, 0.5 + h * 0.34, 0.35, 0, true, false);
    addPart(new THREE.BoxGeometry(w * 0.82, h * 0.42, d * 0.74), shared.bodyLightMat, -0.3, 0.5 + h * 0.68, -0.15);
    addPart(new THREE.BoxGeometry(w * 0.84, h * 0.18, d * 0.62), glassMat, -0.3, 0.5 + h * 0.72, -0.15, 0, true, false);
    addPart(new THREE.BoxGeometry(w * 0.88, 0.28, d * 0.8), shared.bodyDarkMat, -0.3, 0.5 + h * 0.9, -0.15);
    addPart(new THREE.BoxGeometry(w * 0.44, 0.24, 1.5), shared.metalFrameMat, 0.8, 2.1, d * 0.42 + 0.6);
  } else if (spec.style === 'science' || spec.style === 'arts') {
    const glassMat = createGlassMat();
    addPart(new THREE.BoxGeometry(w + 0.8, 0.45, d + 0.8), shared.plinthMat, 0, 0.225, 0);
    addPart(new THREE.BoxGeometry(w * 0.92, h * 0.68, d * 0.84), shared.bodyLightMat, 0, 0.45 + h * 0.34, 0);
    addPart(new THREE.BoxGeometry(w * 0.94, h * 0.42, d * 0.66), glassMat, 0, 0.45 + h * 0.44, 0.15, 0, true, false);
    addPart(
      new THREE.BoxGeometry(w * 0.56, h * 0.34, d * 0.7),
      shared.bodyMidMat,
      spec.style === 'arts' ? -w * 0.14 : w * 0.14,
      0.45 + h * 0.82,
      -0.1
    );
    addPart(new THREE.BoxGeometry(w * 0.96, 0.26, d * 0.88), shared.bodyDarkMat, 0, 0.45 + h * 0.68, 0);
    addPart(new THREE.BoxGeometry(w * 0.32, 0.55, d * 0.36), shared.bodyDarkMat, 0, 0.45 + h * 1.02, -0.1);
  } else if (spec.style === 'engModern') {
    const glassMat = createGlassMat();
    addPart(new THREE.BoxGeometry(w + 0.8, 0.45, d + 0.8), shared.plinthMat, 0, 0.225, 0);
    addPart(new THREE.BoxGeometry(w * 0.92, h * 0.82, d * 0.84), shared.bodyLightMat, 0, 0.45 + h * 0.41, 0);
    addPart(new THREE.BoxGeometry(w * 0.94, h * 0.22, d * 0.86), glassMat, 0, 0.45 + h * 0.28, 0, 0, true, false);
    addPart(new THREE.BoxGeometry(w * 0.94, h * 0.22, d * 0.86), glassMat, 0, 0.45 + h * 0.6, 0, 0, true, false);
    addPart(new THREE.BoxGeometry(w * 0.96, 0.3, d * 0.9), shared.bodyDarkMat, 0, 0.45 + h * 0.84, 0);
    addPart(new THREE.BoxGeometry(w * 0.36, 0.7, d * 0.44), shared.bodyMidMat, -w * 0.18, 0.45 + h * 0.92, 0);
    addPart(new THREE.BoxGeometry(w * 0.34, 0.22, 1.3), shared.metalFrameMat, 0, 2.0, d * 0.42 + 0.5);
  } else {
    const glassMat = createGlassMat();
    addPart(new THREE.BoxGeometry(w + 0.8, 0.45, d + 0.8), shared.plinthMat, 0, 0.225, 0);
    addPart(new THREE.BoxGeometry(w * 0.94, h * 0.78, d * 0.74), shared.bodyMidMat, 0, 0.45 + h * 0.39, -d * 0.06);
    addPart(new THREE.BoxGeometry(w * 0.36, h * 0.86, d * 0.32), shared.bodyLightMat, w * 0.2, 0.45 + h * 0.43, d * 0.3);
    addPart(new THREE.BoxGeometry(w * 0.96, h * 0.18, d * 0.56), glassMat, 0, 0.45 + h * 0.26, -d * 0.05, 0, true, false);
    addPart(new THREE.BoxGeometry(w * 0.96, h * 0.18, d * 0.56), glassMat, 0, 0.45 + h * 0.56, -d * 0.05, 0, true, false);
    addPart(new THREE.BoxGeometry(w * 0.98, 0.32, d * 0.8), shared.bodyDarkMat, 0, 0.45 + h * 0.8, -d * 0.06);
    addPart(new THREE.BoxGeometry(w * 0.26, 0.65, d * 0.32), shared.bodyMidMat, -w * 0.22, 0.45 + h * 0.9, -d * 0.06);
    addPart(new THREE.BoxGeometry(w * 0.32, 0.22, 1.25), shared.metalFrameMat, w * 0.2, 2.0, d * 0.46 + 0.35);
  }

  // Invisible clean box collider so raycasting hits the entire building footprint comfortably
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(w + 1.4, h + 3.2, d + 1.4),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.set(0, (h + 3.2) / 2, 0);
  hitMesh.userData.buildingKey = spec.key;
  modelGroup.add(hitMesh);

  return { modelGroup, hitMesh, windowMaterials };
}

export function buildCampusWorld(
  scene: THREE.Scene,
  specs: CampusBuildingSpec[],
  isDark: boolean,
  maxAnisotropy: number,
  campus: CampusType = '자연캠퍼스'
): CampusWorldThemeAssets {
  const isHumanities = campus === '인문캠퍼스';

  // 1. Continuous monochrome architectural base terrain extending to horizon fog
  const groundTex = createMonochromeGroundTexture();
  groundTex.anisotropy = maxAnisotropy;

  const groundMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x111317 : 0xe4e6eb,
    map: groundTex,
    roughness: 0.92,
    metalness: 0.0,
  });
  const groundMesh = new THREE.Mesh(new THREE.CircleGeometry(180, 64), groundMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.y = 0;
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);

  // 2. Monochrome landscape contours & surrounding hills (Hambaksan for Natural, Baegnyeonsan for Humanities)
  const lawnMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x1c1f26 : 0xd4d7dd,
    roughness: 0.9,
    metalness: 0.0,
  });
  const centralLawn = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.2, 0.14, 36), lawnMat);
  if (isHumanities) {
    centralLawn.position.set(2, 0.07, -10);
    centralLawn.scale.set(1.15, 1, 0.65);
  } else {
    centralLawn.position.set(-10, 0.07, -10);
    centralLawn.scale.set(1.25, 1, 0.85);
  }
  centralLawn.receiveShadow = true;
  scene.add(centralLawn);

  const hillOffsets: Array<[number, number, number, number]> = isHumanities
    ? [
        [-28, -36, 17, 5.4],
        [6, -42, 18, 6.2],
        [32, -32, 14, 4.4],
        [-38, -8, 13, 3.6],
      ]
    : [
        [28, 28, 16, 4.5],
        [4, 28, 13, 3.6],
        [-42, 34, 15, 4.2],
        [-46, 4, 14, 3.8],
      ];
  hillOffsets.forEach(([hx, hz, hr, hh]) => {
    const hillGeo = new THREE.SphereGeometry(hr, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const hill = new THREE.Mesh(hillGeo, lawnMat);
    hill.scale.set(1.2, hh / hr, 1.0);
    hill.position.set(hx, 0, hz);
    hill.receiveShadow = true;
    scene.add(hill);
  });

  const plazaMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x272b33 : 0xf4f5f7,
    roughness: 0.82,
    metalness: 0.04,
  });
  const centralPlaza = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.6, 0.18, 32), plazaMat);
  centralPlaza.position.set(isHumanities ? 2 : 10.5, 0.09, isHumanities ? 11.5 : -2.5);
  centralPlaza.receiveShadow = true;
  scene.add(centralPlaza);

  // 3. Monochrome paved roads
  const roadMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x20242c : 0xcbd0d8,
    roughness: 0.85,
    metalness: 0.05,
  });

  const activeRoads = isHumanities ? HUMANITIES_ROADS : CAMPUS_ROADS;
  activeRoads.forEach((road) => {
    for (let i = 0; i < road.points.length - 1; i += 1) {
      const [x1, z1] = road.points[i];
      const [x2, z2] = road.points[i + 1];
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      const angle = Math.atan2(dx, dz);

      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(road.width, 0.1, len + road.width * 0.5),
        roadMat
      );
      seg.position.set((x1 + x2) / 2, 0.05, (z1 + z2) / 2);
      seg.rotation.y = angle;
      seg.receiveShadow = true;
      scene.add(seg);
    }
  });

  // 4. Monochrome architectural maquette materials + crisp edge linework
  const facadeTex = createMonochromeFacadeTexture();
  facadeTex.anisotropy = maxAnisotropy;

  const shared = {
    plinthMat: new THREE.MeshStandardMaterial({
      color: isDark ? 0x2e323b : 0xbec4ce,
      roughness: 0.85,
      metalness: 0.04,
    }),
    bodyLightMat: new THREE.MeshStandardMaterial({
      color: isDark ? 0x3b404c : 0xf8f9fa,
      map: facadeTex,
      roughness: 0.65,
      metalness: 0.04,
    }),
    bodyMidMat: new THREE.MeshStandardMaterial({
      color: isDark ? 0x2d313b : 0xdde1e7,
      map: facadeTex,
      roughness: 0.72,
      metalness: 0.05,
    }),
    bodyDarkMat: new THREE.MeshStandardMaterial({
      color: isDark ? 0x16181d : 0x27272a,
      roughness: 0.45,
      metalness: 0.18,
    }),
    metalFrameMat: new THREE.MeshStandardMaterial({
      color: isDark ? 0x52525b : 0x3f3f46,
      roughness: 0.3,
      metalness: 0.68,
    }),
    edgeLineMat: new THREE.LineBasicMaterial({
      color: isDark ? 0x71717a : 0x52525b,
      transparent: true,
      opacity: isDark ? 0.55 : 0.42,
    }),
    contactShadowMat: new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    }),
    isDark,
  };

  // 5. Build all 13 composite campus buildings + 3D pin beacons + 3D crisp label sprites
  const entries: BuildingSceneEntry[] = specs.map((spec) => {
    const rootGroup = new THREE.Group();
    rootGroup.position.set(spec.x, 0, spec.z);

    const { modelGroup, hitMesh, windowMaterials } = buildCompositeBuildingGroup(spec, shared);
    modelGroup.rotation.y = spec.rotY;
    rootGroup.add(modelGroup);

    // Monochrome selection ring
    const ringRadius = Math.max(spec.width, spec.depth) * 0.66;
    const selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(ringRadius - 0.55, ringRadius, 40),
      new THREE.MeshBasicMaterial({
        color: isDark ? 0xfafafa : 0x18181b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
      })
    );
    selectionRing.rotation.x = -Math.PI / 2;
    selectionRing.position.y = 0.14;
    selectionRing.visible = false;
    rootGroup.add(selectionRing);

    // 3D Location Pin Beacon above roof (vivid semantic colors pop against monochrome architecture)
    const beaconBaseY = spec.height + 2.1;
    const beaconGroup = new THREE.Group();
    beaconGroup.position.set(0, beaconBaseY, 0);
    beaconGroup.visible = false;

    const beaconPinMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.2,
    });
    const pinHead = new THREE.Mesh(new THREE.SphereGeometry(0.95, 20, 16), beaconPinMat);
    pinHead.position.y = 1.45;
    pinHead.castShadow = true;
    beaconGroup.add(pinHead);

    const pinCone = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.55, 16), beaconPinMat);
    pinCone.rotation.x = Math.PI;
    pinCone.position.y = 0.45;
    beaconGroup.add(pinCone);

    const pinCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 14, 12),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    pinCore.position.set(0, 1.45, 0.68);
    beaconGroup.add(pinCore);

    const beaconHaloMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
    });
    const beaconHalo = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.55, 28), beaconHaloMat);
    beaconHalo.rotation.x = -Math.PI / 2;
    beaconHalo.position.y = -0.35;
    beaconGroup.add(beaconHalo);

    const beaconHit = new THREE.Mesh(
      new THREE.SphereGeometry(1.6, 12, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    beaconHit.position.y = 1.0;
    beaconHit.userData.buildingKey = spec.key;
    beaconGroup.add(beaconHit);

    rootGroup.add(beaconGroup);

    // Crisp Korean CanvasTexture Sprite Label
    const labelCanvas = document.createElement('canvas');
    labelCanvas.width = 440;
    labelCanvas.height = 104;
    drawLabelCanvas(labelCanvas, spec.shortName, 0, 0, 0, false, isDark);
    const labelTexture = new THREE.CanvasTexture(labelCanvas);
    labelTexture.colorSpace = THREE.SRGBColorSpace;
    labelTexture.anisotropy = maxAnisotropy;

    const labelMat = new THREE.SpriteMaterial({
      map: labelTexture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const labelSprite = new THREE.Sprite(labelMat);
    labelSprite.scale.set(9.4, 2.22, 1);
    labelSprite.position.set(0, spec.height + 2.4, 0);
    labelSprite.renderOrder = 10;
    labelSprite.userData.buildingKey = spec.key;
    rootGroup.add(labelSprite);

    scene.add(rootGroup);

    return {
      spec,
      rootGroup,
      hitMesh,
      beaconGroup,
      beaconPinMat,
      beaconHaloMat,
      selectionRing,
      labelSprite,
      labelCanvas,
      labelTexture,
      windowMaterials,
      baseY: beaconBaseY,
    };
  });

  // 5b. Campus landmark features (백마상 on Natural Campus, 종합관-학생회관 2층 구름다리 on Humanities Campus)
  if (isHumanities) {
    const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.85, 1.6), shared.bodyMidMat);
    bridgeDeck.position.set(-6.5, 3.25, -2);
    bridgeDeck.castShadow = true;
    bridgeDeck.receiveShadow = true;
    scene.add(bridgeDeck);
    const bridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.55, 1.66), shared.metalFrameMat);
    bridgeGlass.position.set(-6.5, 3.28, -2);
    scene.add(bridgeGlass);
  } else {
    const baekmaPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 1.1, 16), shared.plinthMat);
    baekmaPedestal.position.set(10.5, 0.65, -2.5);
    baekmaPedestal.castShadow = true;
    scene.add(baekmaPedestal);
    const baekmaStatue = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.2, 1.3), shared.bodyLightMat);
    baekmaStatue.position.set(10.5, 1.75, -2.5);
    baekmaStatue.castShadow = true;
    scene.add(baekmaStatue);
  }

  // 6. Monochrome Architectural Model Trees (InstancedMesh)
  const treePositions: Array<[number, number, number]> = isHumanities
    ? [
        [-29, 24, 1.1], [-26, 8, 1.05], [-26, -6, 1.15], [-24, -24, 1.1],
        [-14, -30, 1.15], [9, -31, 1.1], [27, -23, 1.1], [29, -8, 1.0],
        [28, 8, 1.05], [27, 23, 1.15], [13, 27, 1.0], [-9, 27, 1.0],
        [-4.8, 9.5, 0.9], [9.5, 9.5, 0.9], [-4, -11, 0.95], [8, -11, 0.95],
      ]
    : [
        [-39, -24, 1.15], [-24, -27, 1.0], [-14, -29, 1.15], [1, -30, 1.05],
        [18, -28, 1.1], [29, -22, 1.1], [35, -15, 0.95], [42, -10, 1.15],
        [43, 6, 1.1], [36, 14, 1.05], [27, 18, 1.2], [17, 19, 1.0],
        [4, 19, 1.1], [-7, 17, 0.95], [-16, 17, 1.0], [-25, 14, 1.05],
        [-39, 16, 1.15], [-41, 29, 1.2], [-28, 35, 1.05], [-12, 33, 1.1],
        [-16, -9, 0.95], [-10, -3.8, 0.9], [-18, 2, 1.0], [15.5, -11.5, 0.95],
        [1, -24, 0.9], [-26, -8, 1.0], [-36, -6, 1.05], [16, -23, 0.92],
      ];

  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.22, 1.4, 8);
  trunkGeo.translate(0, 0.7, 0);
  const trunkMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x27272a : 0x52525b,
    roughness: 0.9,
  });
  const trunkInstances = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
  trunkInstances.castShadow = true;
  trunkInstances.receiveShadow = true;

  const crownGeo = new THREE.DodecahedronGeometry(1.12, 1);
  crownGeo.translate(0, 2.25, 0);
  const treeCrownMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x3f3f46 : 0xb4bac4,
    roughness: 0.84,
    metalness: 0.0,
  });
  const crownInstances = new THREE.InstancedMesh(crownGeo, treeCrownMat, treePositions.length);
  crownInstances.castShadow = true;
  crownInstances.receiveShadow = true;

  const dummy = new THREE.Object3D();
  treePositions.forEach(([tx, tz, sc], idx) => {
    dummy.position.set(tx, 0, tz);
    dummy.rotation.set(0, idx * 0.7, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunkInstances.setMatrixAt(idx, dummy.matrix);
    crownInstances.setMatrixAt(idx, dummy.matrix);
  });
  trunkInstances.instanceMatrix.needsUpdate = true;
  crownInstances.instanceMatrix.needsUpdate = true;
  trunkInstances.computeBoundingSphere();
  crownInstances.computeBoundingSphere();
  scene.add(trunkInstances);
  scene.add(crownInstances);

  // 7. Monochrome Campus Street Lamps (InstancedMesh, placed cleanly along road curbs)
  const lampPositions: Array<[number, number]> = isHumanities
    ? [
        [-0.2, 23.4], [4.2, 23.4], [10.4, 18.5], [-9.4, 19.5], [-5.2, 7.0],
        [9.8, 7.0], [14.0, 3.2], [14.0, -10.5], [-19.6, -7.0], [-10.0, -20.0],
        [6.0, -20.0],
      ]
    : [
        [8.4, -27.5], [13.2, -26.5], [12.0, -14.5], [15.6, -10.0], [8.0, -3.5],
        [12.0, 2.5], [22.8, 5.8], [18.5, -19.5], [26.2, -6.5], [-4.0, -25.8],
        [-20.8, -19.5], [-1.5, 1.8], [-14.8, 11.5], [-25.5, 17.5], [-28.0, 23.5],
      ];
  const poleGeo = new THREE.CylinderGeometry(0.06, 0.09, 2.6, 8);
  poleGeo.translate(0, 1.3, 0);
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x3f3f46,
    roughness: 0.35,
    metalness: 0.7,
  });
  const poleInstances = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);

  const bulbGeo = new THREE.SphereGeometry(0.2, 10, 8);
  bulbGeo.translate(0, 2.7, 0);
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xf4f4f5,
    emissive: 0xffffff,
    emissiveIntensity: isDark ? 1.2 : 0.1,
    roughness: 0.25,
  });
  const bulbInstances = new THREE.InstancedMesh(bulbGeo, lampBulbMat, lampPositions.length);

  lampPositions.forEach(([lx, lz], idx) => {
    dummy.position.set(lx, 0, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poleInstances.setMatrixAt(idx, dummy.matrix);
    bulbInstances.setMatrixAt(idx, dummy.matrix);
  });
  poleInstances.instanceMatrix.needsUpdate = true;
  bulbInstances.instanceMatrix.needsUpdate = true;
  poleInstances.computeBoundingSphere();
  bulbInstances.computeBoundingSphere();
  scene.add(poleInstances);
  scene.add(bulbInstances);

  return {
    groundMat,
    roadMat,
    plazaMat,
    lawnMat,
    treeCrownMat,
    trunkMat,
    lampBulbMat,
    plinthMat: shared.plinthMat,
    bodyLightMat: shared.bodyLightMat,
    bodyMidMat: shared.bodyMidMat,
    bodyDarkMat: shared.bodyDarkMat,
    metalFrameMat: shared.metalFrameMat,
    edgeLineMat: shared.edgeLineMat,
    entries,
  };
}
