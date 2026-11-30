import * as THREE from 'three';
import type { CampusType } from '../../types';
import {
  HUMANITIES_MARU_ROAD_LOOP,
  NATURAL_MARU_ROAD_LOOP,
} from './campusLayout';

export type MaruReactionSymbol = '!' | '?' | null;

export interface MaruMascotController {
  rootGroup: THREE.Group;
  hitMesh: THREE.Mesh;
  labelSprite: THREE.Sprite;
  labelCanvas: HTMLCanvasElement;
  labelTexture: THREE.CanvasTexture;
  update: (dt: number, elapsedSec: number) => void;
  getPosition: (target: THREE.Vector3) => THREE.Vector3;
  setTheme: (isDark: boolean) => void;
  setLabelState: (isDark: boolean, isFollowing: boolean) => void;
  triggerFall: () => void;
}

interface RoadSegmentPiece {
  kind: 'line' | 'quad';
  ax: number;
  az: number;
  bx: number;
  bz: number;
  cx: number;
  cz: number;
  len: number;
  startDist: number;
  endDist: number;
}

function createStrictRoadLoopSampler(
  points: Array<[number, number]>,
  roadY = 0.1,
  cornerRadius = 0.85
) {
  const n = points.length;
  const pieces: RoadSegmentPiece[] = [];
  const trimIn: Array<[number, number]> = [];
  const trimOut: Array<[number, number]> = [];

  for (let i = 0; i < n; i += 1) {
    const prev = points[(i - 1 + n) % n];
    const curr = points[i];
    const next = points[(i + 1) % n];

    const dxIn = curr[0] - prev[0];
    const dzIn = curr[1] - prev[1];
    const lenIn = Math.hypot(dxIn, dzIn) || 1;

    const dxOut = next[0] - curr[0];
    const dzOut = next[1] - curr[1];
    const lenOut = Math.hypot(dxOut, dzOut) || 1;

    const cut = Math.min(cornerRadius, lenIn * 0.28, lenOut * 0.28);
    trimIn.push([
      curr[0] - (dxIn / lenIn) * cut,
      curr[1] - (dzIn / lenIn) * cut,
    ]);
    trimOut.push([
      curr[0] + (dxOut / lenOut) * cut,
      curr[1] + (dzOut / lenOut) * cut,
    ]);
  }

  let totalLength = 0;
  for (let i = 0; i < n; i += 1) {
    const nextIdx = (i + 1) % n;
    // Straight road segment from trimOut[i] -> trimIn[nextIdx]
    const sx = trimOut[i][0];
    const sz = trimOut[i][1];
    const ex = trimIn[nextIdx][0];
    const ez = trimIn[nextIdx][1];
    const lineLen = Math.hypot(ex - sx, ez - sz);
    if (lineLen > 0.001) {
      pieces.push({
        kind: 'line',
        ax: sx,
        az: sz,
        bx: ex,
        bz: ez,
        cx: 0,
        cz: 0,
        len: lineLen,
        startDist: totalLength,
        endDist: totalLength + lineLen,
      });
      totalLength += lineLen;
    }

    // Tight corner fillet curve inside road width around vertex nextIdx
    const qax = trimIn[nextIdx][0];
    const qaz = trimIn[nextIdx][1];
    const qbx = points[nextIdx][0];
    const qbz = points[nextIdx][1];
    const qcx = trimOut[nextIdx][0];
    const qcz = trimOut[nextIdx][1];
    const approxLen =
      (Math.hypot(qbx - qax, qbz - qaz) + Math.hypot(qcx - qbx, qcz - qbz)) * 0.85;
    if (approxLen > 0.001) {
      pieces.push({
        kind: 'quad',
        ax: qax,
        az: qaz,
        bx: qbx,
        bz: qbz,
        cx: qcx,
        cz: qcz,
        len: approxLen,
        startDist: totalLength,
        endDist: totalLength + approxLen,
      });
      totalLength += approxLen;
    }
  }

  const sampleAt = (
    progress: number,
    outPos: THREE.Vector3,
    outTan: THREE.Vector3
  ) => {
    const wrapped = ((progress % 1) + 1) % 1;
    const dist = wrapped * totalLength;

    let piece = pieces[pieces.length - 1];
    for (let i = 0; i < pieces.length; i += 1) {
      if (dist <= pieces[i].endDist) {
        piece = pieces[i];
        break;
      }
    }

    const u = Math.min(1, Math.max(0, (dist - piece.startDist) / piece.len));
    if (piece.kind === 'line') {
      const px = piece.ax + (piece.bx - piece.ax) * u;
      const pz = piece.az + (piece.bz - piece.az) * u;
      outPos.set(px, roadY, pz);
      outTan.set(piece.bx - piece.ax, 0, piece.bz - piece.az).normalize();
    } else {
      const inv = 1 - u;
      const px = inv * inv * piece.ax + 2 * inv * u * piece.bx + u * u * piece.cx;
      const pz = inv * inv * piece.az + 2 * inv * u * piece.bz + u * u * piece.cz;
      const tx = 2 * inv * (piece.bx - piece.ax) + 2 * u * (piece.cx - piece.bx);
      const tz = 2 * inv * (piece.bz - piece.az) + 2 * u * (piece.cz - piece.bz);
      outPos.set(px, roadY, pz);
      outTan.set(tx, 0, tz).normalize();
    }
  };

  return { sampleAt };
}

function createGroundShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.42)');
    grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.18)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function drawMaruLabelCanvas(
  canvas: HTMLCanvasElement,
  isDark: boolean,
  isFollowing: boolean,
  reactionSymbol: MaruReactionSymbol = null
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  if (reactionSymbol) {
    const isBang = reactionSymbol === '!';
    const pillW = 62;
    const pillH = 54;
    const rx = (w - pillW) / 2;
    const ry = (h - pillH) / 2;

    ctx.save();
    ctx.shadowColor = isDark ? 'rgba(0,0,0,0.65)' : 'rgba(15,23,42,0.22)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;

    ctx.fillStyle = isBang ? '#fff7ed' : '#eef2ff';
    ctx.beginPath();
    ctx.roundRect(rx, ry, pillW, pillH, 27);
    ctx.fill();
    ctx.restore();

    ctx.lineWidth = 3;
    ctx.strokeStyle = isBang ? '#f97316' : '#3b82f6';
    ctx.beginPath();
    ctx.roundRect(rx, ry, pillW, pillH, 27);
    ctx.stroke();

    ctx.font = '900 32px "Pretendard Variable", "Pretendard", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = isBang ? '#ea580c' : '#2563eb';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(reactionSymbol, w / 2, h / 2 + 2);
    return;
  }

  const label = isFollowing ? '마루 따라가는 중' : '마루';
  ctx.font = '800 28px "Pretendard Variable", "Pretendard", "Plus Jakarta Sans", sans-serif';
  const textW = ctx.measureText(label).width;
  const pillW = Math.min(w - 16, textW + 46);
  const pillH = 52;
  const rx = (w - pillW) / 2;
  const ry = (h - pillH) / 2;

  ctx.save();
  ctx.shadowColor = isDark ? 'rgba(0,0,0,0.65)' : 'rgba(0,56,118,0.22)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;

  ctx.fillStyle = isFollowing
    ? '#003876'
    : isDark
      ? '#0f172a'
      : '#ffffff';
  ctx.beginPath();
  ctx.roundRect(rx, ry, pillW, pillH, 26);
  ctx.fill();
  ctx.restore();

  ctx.lineWidth = 2.5;
  ctx.strokeStyle = isFollowing
    ? '#38bdf8'
    : isDark
      ? '#38bdf8'
      : '#003876';
  ctx.beginPath();
  ctx.roundRect(rx, ry, pillW, pillH, 26);
  ctx.stroke();

  // Small crest dot
  ctx.fillStyle = isFollowing ? '#38bdf8' : '#0284c7';
  ctx.beginPath();
  ctx.arc(rx + 20, ry + pillH / 2, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isFollowing
    ? '#ffffff'
    : isDark
      ? '#f8fafc'
      : '#003876';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(label, rx + 34, ry + pillH / 2 + 1);
}

function createTeardropPetalGeometry(width: number, height: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, height * 0.65);
  shape.quadraticCurveTo(width * 0.8, height * 0.1, 0, -height * 0.45);
  shape.quadraticCurveTo(-width * 0.8, height * 0.1, 0, height * 0.65);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.35,
    bevelSize: width * 0.14,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.center();
  return geo;
}

function createSpikyManeGeometry(): THREE.ExtrudeGeometry {
  // Side profile in XY plane (X = forward/back along Z after rotation, Y = up/down), centered cleanly
  const shape = new THREE.Shape();
  // Start at top-front tuft above forehead
  shape.moveTo(0.24, 0.54);
  shape.lineTo(0.36, 0.82);
  shape.lineTo(0.16, 0.72);
  shape.lineTo(0.18, 0.96);
  shape.lineTo(0.0, 0.83);
  shape.lineTo(-0.08, 1.04);
  // Sweep backwards with jagged pony mane spikes down the neck & upper back
  shape.quadraticCurveTo(-0.34, 1.08, -0.48, 0.84);
  shape.lineTo(-0.32, 0.78);
  shape.lineTo(-0.56, 0.56);
  shape.lineTo(-0.36, 0.46);
  shape.lineTo(-0.58, 0.22);
  shape.lineTo(-0.38, 0.12);
  shape.lineTo(-0.48, -0.18);
  shape.lineTo(-0.3, -0.34);
  // Inner curve hugging back of head and neck
  shape.quadraticCurveTo(-0.18, 0.1, -0.14, 0.44);
  shape.quadraticCurveTo(-0.02, 0.58, 0.24, 0.54);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 10,
  });
  // Center Z thickness so mane sits symmetrically on head/neck centerline
  geo.translate(0, 0, -0.08);
  // Rotate so profile X(+front, -back) aligns with character +Z forward
  geo.rotateY(-Math.PI / 2);
  return geo;
}

function createSpikyTailGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  // Origin at hip root (0, 0), curving backward (-X before rotate) and upward (+Y)
  shape.moveTo(0.0, 0.02);
  shape.quadraticCurveTo(-0.32, 0.08, -0.44, 0.38);
  shape.quadraticCurveTo(-0.5, 0.62, -0.42, 0.84);
  // Tip and serrated inner/back notches matching Maru artwork
  shape.quadraticCurveTo(-0.28, 0.66, -0.26, 0.52);
  shape.lineTo(-0.32, 0.56);
  shape.quadraticCurveTo(-0.2, 0.36, -0.22, 0.26);
  shape.lineTo(-0.28, 0.3);
  shape.quadraticCurveTo(-0.14, 0.14, 0.02, 0.12);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -0.06);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

function shortestAngleDiff(current: number, target: number): number {
  let diff = (target - current + Math.PI) % (Math.PI * 2);
  if (diff < 0) diff += Math.PI * 2;
  return diff - Math.PI;
}

export function createMaruMascot(
  maxAnisotropy: number,
  isDarkInitial: boolean,
  campus: CampusType = '자연캠퍼스'
): MaruMascotController {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'MaruMascot';

  // Articulated rig root (yaw orientation) + local tumbleGroup (for cute falls)
  const rigGroup = new THREE.Group();
  rigGroup.scale.setScalar(1.08);
  rootGroup.add(rigGroup);

  const tumbleGroup = new THREE.Group();
  rigGroup.add(tumbleGroup);

  // Materials matching Maru artwork (#ffffff body, #002d5e mane/tail/hooves, #0ea5e9 crest, #bae6fd blush)
  const whiteCoatMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.52,
    metalness: 0.02,
    emissive: new THREE.Color(0xe0f2fe),
    emissiveIntensity: isDarkInitial ? 0.18 : 0.08,
  });
  const skyTintMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.58,
    metalness: 0.02,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: isDarkInitial ? 0.14 : 0.04,
  });
  const navyMat = new THREE.MeshStandardMaterial({
    color: 0x002d5e,
    roughness: 0.42,
    metalness: 0.08,
    emissive: new THREE.Color(0x001d3d),
    emissiveIntensity: isDarkInitial ? 0.22 : 0.05,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x09090b,
    roughness: 0.18,
    metalness: 0.1,
  });
  const eyeHighlightMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
  });
  const blushMat = new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.72,
  });
  const crestCenterMat = new THREE.MeshStandardMaterial({
    color: 0x003876,
    roughness: 0.26,
    metalness: 0.18,
    emissive: new THREE.Color(0x1d4ed8),
    emissiveIntensity: 0.22,
  });
  const crestSideMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    roughness: 0.26,
    metalness: 0.15,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.24,
  });

  // 1. Torso & Belly (upright cute bipedal pony torso)
  const torsoMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.32, 0.46, 8, 18),
    whiteCoatMat
  );
  torsoMesh.position.set(0, 0.96, 0);
  torsoMesh.scale.set(0.95, 1.0, 1.05);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  tumbleGroup.add(torsoMesh);

  // Subtle sky-blue back/side shadow contour accent
  const chestPatch = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 16, 12),
    whiteCoatMat
  );
  chestPatch.position.set(0, 0.78, 0.08);
  chestPatch.scale.set(1.02, 1.05, 0.95);
  chestPatch.castShadow = true;
  tumbleGroup.add(chestPatch);

  // Neck bridge
  const neckMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.26, 0.26, 16),
    whiteCoatMat
  );
  neckMesh.position.set(0, 1.38, 0.01);
  neckMesh.castShadow = true;
  tumbleGroup.add(neckMesh);

  // 2. Head Group (rotates gently to look around while walking)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.48, 0.02);
  tumbleGroup.add(headGroup);

  // Cranium
  const cranium = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 20, 16),
    whiteCoatMat
  );
  cranium.position.set(0, 0.31, -0.02);
  cranium.scale.set(0.92, 1.12, 0.96);
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Forward Snout / Muzzle (+Z)
  const snout = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 18, 14),
    whiteCoatMat
  );
  snout.position.set(0, 0.16, 0.26);
  snout.scale.set(0.96, 0.84, 1.18);
  snout.castShadow = true;
  headGroup.add(snout);

  // Tiny nostrils on tip of snout
  [-0.045, 0.045].forEach((nx) => {
    const nostril = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 8, 8),
      navyMat
    );
    nostril.position.set(nx, 0.18, 0.52);
    nostril.scale.set(0.8, 1.1, 0.6);
    headGroup.add(nostril);
  });

  // Cheerful 3D smile curve hugging the snout surface
  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.11, 0.145, 0.465),
    new THREE.Vector3(-0.055, 0.095, 0.518),
    new THREE.Vector3(0, 0.082, 0.532),
    new THREE.Vector3(0.055, 0.095, 0.518),
    new THREE.Vector3(0.11, 0.145, 0.465),
  ]);
  const smileMesh = new THREE.Mesh(
    new THREE.TubeGeometry(smileCurve, 16, 0.013, 8, false),
    navyMat
  );
  headGroup.add(smileMesh);

  // Glossy black oval eyes + tiny white highlights + sky-blue cheek blushes
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.048, 12, 10),
      eyeMat
    );
    eye.position.set(side * 0.12, 0.33, 0.285);
    eye.scale.set(0.82, 1.25, 0.65);
    headGroup.add(eye);

    const catchlight = new THREE.Mesh(
      new THREE.SphereGeometry(0.015, 8, 8),
      eyeHighlightMat
    );
    catchlight.position.set(side * 0.12 - 0.012, 0.355, 0.314);
    headGroup.add(catchlight);

    const blush = new THREE.Mesh(
      new THREE.CircleGeometry(0.062, 14),
      blushMat
    );
    blush.position.set(side * 0.18, 0.23, 0.25);
    blush.rotation.y = side * 0.48;
    blush.scale.set(1.25, 0.72, 1);
    headGroup.add(blush);
  });

  // Pointed Pony Ears (outer white + inner sky-blue)
  [-1, 1].forEach((side) => {
    const earOuter = new THREE.Mesh(
      new THREE.ConeGeometry(0.075, 0.22, 10),
      whiteCoatMat
    );
    earOuter.position.set(side * 0.2, 0.67, -0.02);
    earOuter.rotation.z = -side * 0.22;
    earOuter.rotation.x = 0.08;
    earOuter.scale.set(0.95, 1, 0.55);
    earOuter.castShadow = true;
    headGroup.add(earOuter);

    const earInner = new THREE.Mesh(
      new THREE.ConeGeometry(0.042, 0.14, 8),
      skyTintMat
    );
    earInner.position.set(side * 0.2, 0.65, 0.012);
    earInner.rotation.z = -side * 0.22;
    earInner.rotation.x = 0.08;
    earInner.scale.set(0.9, 1, 0.45);
    headGroup.add(earInner);
  });

  // Signature 3-Petal Forehead Jewel Crest
  const crestGroup = new THREE.Group();
  crestGroup.position.set(0, 0.47, 0.285);
  crestGroup.rotation.x = -0.28;
  headGroup.add(crestGroup);

  const centerPetal = new THREE.Mesh(
    createTeardropPetalGeometry(0.055, 0.11, 0.024),
    crestCenterMat
  );
  centerPetal.position.set(0, 0.035, 0.01);
  crestGroup.add(centerPetal);

  [-1, 1].forEach((side) => {
    const sidePetal = new THREE.Mesh(
      createTeardropPetalGeometry(0.042, 0.08, 0.02),
      crestSideMat
    );
    sidePetal.position.set(side * 0.068, -0.01, -0.005);
    sidePetal.rotation.z = -side * 0.68;
    crestGroup.add(sidePetal);
  });

  // Spiky Dark-Navy Mane along top crown & back of head/neck
  const maneMesh = new THREE.Mesh(createSpikyManeGeometry(), navyMat);
  maneMesh.position.set(0, -0.1, -0.02);
  maneMesh.castShadow = true;
  headGroup.add(maneMesh);

  // 3. Articulated Left & Right Arms (white forearm + dark-navy hoof cuff)
  const createArmPivot = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.31, 1.15, 0.02);

    const shoulder = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 12, 10),
      whiteCoatMat
    );
    pivot.add(shoulder);

    const armShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.072, 0.46, 12),
      whiteCoatMat
    );
    armShaft.position.set(side * 0.04, -0.23, 0);
    armShaft.rotation.z = side * 0.16;
    armShaft.castShadow = true;
    pivot.add(armShaft);

    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.082, 0.14, 12),
      navyMat
    );
    cuff.position.set(side * 0.085, -0.5, 0);
    cuff.rotation.z = side * 0.16;
    cuff.castShadow = true;
    pivot.add(cuff);

    const handTip = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 12, 8),
      navyMat
    );
    handTip.position.set(side * 0.096, -0.56, 0);
    handTip.scale.set(1, 0.55, 1);
    pivot.add(handTip);

    tumbleGroup.add(pivot);
    return pivot;
  };

  const leftArmPivot = createArmPivot(-1);
  const rightArmPivot = createArmPivot(1);

  // 4. Articulated Left & Right Legs (white leg + dark-navy hoof boot flush at y=0)
  const createLegPivot = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.155, 0.62, 0);

    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.09, 0.45, 14),
      whiteCoatMat
    );
    thigh.position.set(0, -0.235, 0);
    thigh.castShadow = true;
    pivot.add(thigh);

    const hoof = new THREE.Mesh(
      new THREE.CylinderGeometry(0.092, 0.104, 0.15, 14),
      navyMat
    );
    hoof.position.set(0, -0.535, 0.01);
    hoof.castShadow = true;
    pivot.add(hoof);

    const sole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.104, 0.104, 0.02, 14),
      navyMat
    );
    sole.position.set(0, -0.61, 0.01);
    pivot.add(sole);

    tumbleGroup.add(pivot);
    return pivot;
  };

  const leftLegPivot = createLegPivot(-1);
  const rightLegPivot = createLegPivot(1);

  // 5. Curved Spiky Dark-Navy Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.68, -0.26);
  const tailMesh = new THREE.Mesh(createSpikyTailGeometry(), navyMat);
  tailMesh.castShadow = true;
  tailPivot.add(tailMesh);
  tumbleGroup.add(tailPivot);

  // 6. Soft Ground Contact Shadow Disc
  const shadowTex = createGroundShadowTexture();
  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.15),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    })
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.02;
  rootGroup.add(shadowMesh);

  // 7. Invisible Raycast Collider for clicking/tapping Maru directly
  const hitMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.95, 1.6, 6, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.set(0, 1.25, 0);
  hitMesh.userData.isMaru = true;
  rootGroup.add(hitMesh);

  // 8. Crisp "마루" Badge Sprite above head
  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 320;
  labelCanvas.height = 84;
  drawMaruLabelCanvas(labelCanvas, isDarkInitial, false);
  const labelTexture = new THREE.CanvasTexture(labelCanvas);
  labelTexture.colorSpace = THREE.SRGBColorSpace;
  labelTexture.anisotropy = maxAnisotropy;

  const labelSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: labelTexture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    })
  );
  labelSprite.scale.set(4.8, 1.26, 1);
  labelSprite.position.set(0, 3.08, 0);
  labelSprite.renderOrder = 12;
  labelSprite.userData.isMaru = true;
  rootGroup.add(labelSprite);

  // Strict Road-Centerline Patrol Path (follows paved roads cleanly, never cuts into buildings)
  const roadPoints =
    campus === '인문캠퍼스' ? HUMANITIES_MARU_ROAD_LOOP : NATURAL_MARU_ROAD_LOOP;
  const roadSampler = createStrictRoadLoopSampler(roadPoints, 0.1, 0.85);

  // Pre-allocated scratch vectors for zero GC pressure in animation loop
  const _pos = new THREE.Vector3();
  const _tan = new THREE.Vector3();

  let curveProgress = 0.04; // Start walking on main entrance avenue so user spots him immediately
  let walkPhase = 0;
  let currentYaw = 0;
  let initialized = false;

  // Cute fall-over animation state
  const FALL_DURATION = 2.85;
  let isFalling = false;
  let fallElapsed = 0;
  let fallSideSign = 1;
  let labelIsDark = isDarkInitial;
  let labelIsFollowing = false;
  let lastDrawnSymbol: MaruReactionSymbol = null;

  // Set initial pose immediately
  roadSampler.sampleAt(curveProgress, _pos, _tan);
  rootGroup.position.copy(_pos);
  currentYaw = Math.atan2(_tan.x, _tan.z);
  rigGroup.rotation.y = currentYaw;
  initialized = true;

  const getActiveReactionSymbol = (): MaruReactionSymbol => {
    if (!isFalling || fallElapsed >= 2.35) return null;
    return fallElapsed < 0.78 ? '!' : '?';
  };

  const refreshLabel = () => {
    const nextSymbol = getActiveReactionSymbol();
    if (nextSymbol !== lastDrawnSymbol) {
      lastDrawnSymbol = nextSymbol;
      drawMaruLabelCanvas(labelCanvas, labelIsDark, labelIsFollowing, nextSymbol);
      labelTexture.needsUpdate = true;
    }
  };

  const triggerFall = () => {
    fallSideSign = fallSideSign * -1; // Alternate cute left/right flop
    isFalling = true;
    fallElapsed = 0;
    refreshLabel();
  };

  const setLabelState = (isDark: boolean, isFollowing: boolean) => {
    labelIsDark = isDark;
    labelIsFollowing = isFollowing;
    const nextSymbol = getActiveReactionSymbol();
    lastDrawnSymbol = nextSymbol;
    drawMaruLabelCanvas(labelCanvas, labelIsDark, labelIsFollowing, nextSymbol);
    labelTexture.needsUpdate = true;
  };

  const update = (dt: number, elapsedSec: number) => {
    const safeDt = Math.min(Math.max(dt, 0), 0.1);

    if (isFalling) {
      fallElapsed += safeDt;
      refreshLabel();

      if (fallElapsed >= FALL_DURATION) {
        isFalling = false;
        fallElapsed = 0;
        tumbleGroup.position.set(0, 0, 0);
        tumbleGroup.rotation.set(0, 0, 0);
        leftArmPivot.rotation.set(0, 0, 0);
        rightArmPivot.rotation.set(0, 0, 0);
        leftLegPivot.rotation.set(0, 0, 0);
        rightLegPivot.rotation.set(0, 0, 0);
        shadowMesh.scale.set(1, 1, 1);
        labelSprite.position.y = 3.08;
        blushMat.opacity = 0.72;
        refreshLabel();
      } else {
        const t = fallElapsed;
        // Phase 1: 0..0.28s startled little hop
        // Phase 2: 0.28..0.75s cute plop onto tummy/side with soft bounce
        // Phase 3: 0.75..1.85s dizzy wiggle kicking legs & tail
        // Phase 4: 1.85..2.85s push-up & cute shake-off recovery
        let pitch = 0;
        let roll = 0;
        let hopY = 0;
        let legKick = 0;
        let armFlail = 0;
        let headWobble = 0;
        let shadowScale = 1;

        if (t < 0.28) {
          const p = t / 0.28;
          const easeOut = 1 - (1 - p) * (1 - p);
          hopY = Math.sin(p * Math.PI) * 0.34;
          pitch = -0.18 * Math.sin(p * Math.PI) + easeOut * 0.25;
          roll = fallSideSign * easeOut * 0.16;
          armFlail = easeOut * 1.15;
          legKick = Math.sin(p * Math.PI * 2) * 0.45;
          headWobble = -0.22 * Math.sin(p * Math.PI);
          shadowScale = 1 - Math.sin(p * Math.PI) * 0.18;
        } else if (t < 0.78) {
          const p = (t - 0.28) / 0.5;
          const easeInOut = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
          const bounce = p > 0.55 ? Math.abs(Math.sin((p - 0.55) * Math.PI * 3.2)) * 0.12 * (1 - p) * 2.2 : 0;
          pitch = THREE.MathUtils.lerp(0.25, 1.38, easeInOut);
          roll = fallSideSign * THREE.MathUtils.lerp(0.16, 0.44, easeInOut);
          hopY = THREE.MathUtils.lerp(0.06, 0.36, easeInOut) + bounce;
          armFlail = THREE.MathUtils.lerp(1.15, 0.72, easeInOut);
          legKick = Math.sin(t * 16) * 0.34;
          headWobble = Math.sin(t * 14) * 0.22;
          shadowScale = THREE.MathUtils.lerp(1.0, 1.48, easeInOut);
        } else if (t < 1.88) {
          const wiggle = t - 0.78;
          pitch = 1.38 + Math.sin(wiggle * 7) * 0.04;
          roll = fallSideSign * (0.44 + Math.sin(wiggle * 6) * 0.06);
          hopY = 0.36 + Math.abs(Math.sin(wiggle * 5)) * 0.03;
          armFlail = 0.72 + Math.sin(wiggle * 11) * 0.28;
          legKick = Math.sin(wiggle * 15) * 0.32;
          headWobble = Math.sin(wiggle * 8) * 0.32;
          shadowScale = 1.48;
        } else {
          const p = (t - 1.88) / (FALL_DURATION - 1.88);
          const ease = 1 - Math.pow(1 - Math.min(p / 0.75, 1), 3);
          pitch = THREE.MathUtils.lerp(1.38, 0, ease);
          roll = fallSideSign * THREE.MathUtils.lerp(0.44, 0, ease);
          // Cute push-up hop + shake-off at the end
          const shake = p > 0.72 ? Math.sin((p - 0.72) * Math.PI * 10) * 0.14 * (1 - p) * 3.5 : 0;
          roll += shake;
          hopY = THREE.MathUtils.lerp(0.36, 0, ease) + (p > 0.72 ? Math.abs(shake) * 0.18 : 0);
          armFlail = THREE.MathUtils.lerp(0.72, 0, ease);
          legKick = THREE.MathUtils.lerp(0.2, 0, ease);
          headWobble = shake * 1.4;
          shadowScale = THREE.MathUtils.lerp(1.48, 1.0, ease);
        }

        tumbleGroup.position.set(0, hopY, 0);
        tumbleGroup.rotation.set(pitch, 0, roll);
        rigGroup.position.y = 0;
        rigGroup.rotation.z = 0;

        leftArmPivot.rotation.set(-armFlail * 0.85, 0, -armFlail * 0.65);
        rightArmPivot.rotation.set(-armFlail * 0.85, 0, armFlail * 0.65);
        leftLegPivot.rotation.set(legKick, 0, -0.08 * Math.min(1, pitch));
        rightLegPivot.rotation.set(-legKick, 0, 0.08 * Math.min(1, pitch));
        headGroup.rotation.set(-pitch * 0.22, headWobble, roll * 0.25);
        tailPivot.rotation.set(0.25, Math.sin(t * 14) * 0.45, 0);

        shadowMesh.scale.set(shadowScale, shadowScale, 1);
        labelSprite.position.y = THREE.MathUtils.lerp(3.08, 2.05, Math.min(1, pitch / 1.38));
        blushMat.opacity = 0.94;
        return;
      }
    }

    // Normal calm campus stroll (10% patrol speed)
    curveProgress = (curveProgress + safeDt * 0.00185) % 1;
    walkPhase += safeDt * 2.4;

    roadSampler.sampleAt(curveProgress, _pos, _tan);

    rootGroup.position.copy(_pos);

    const targetYaw = Math.atan2(_tan.x, _tan.z);
    if (!initialized) {
      currentYaw = targetYaw;
      initialized = true;
    } else {
      const diff = shortestAngleDiff(currentYaw, targetYaw);
      currentYaw += diff * Math.min(1, safeDt * 4.0);
    }
    rigGroup.rotation.y = currentYaw;

    // Articulated relaxed walking stride animation
    const stride = Math.sin(walkPhase);
    leftLegPivot.rotation.set(stride * 0.38, 0, 0);
    rightLegPivot.rotation.set(-stride * 0.38, 0, 0);
    leftArmPivot.rotation.set(-stride * 0.3, 0, 0);
    rightArmPivot.rotation.set(stride * 0.3, 0, 0);

    // Subtle upward bounce + gentle waddle sway
    rigGroup.position.y = Math.abs(stride) * 0.045;
    rigGroup.rotation.z = Math.cos(walkPhase) * 0.022;

    // Relaxed head look-around & gentle tail wag
    headGroup.rotation.set(
      Math.sin(walkPhase * 2) * 0.025,
      Math.sin(elapsedSec * 0.65) * 0.14,
      0
    );
    tailPivot.rotation.set(
      Math.sin(walkPhase * 2) * 0.04,
      Math.sin(elapsedSec * 2.4) * 0.24,
      0
    );
  };

  const getPosition = (target: THREE.Vector3) => target.copy(rootGroup.position);

  const setTheme = (isDark: boolean) => {
    whiteCoatMat.emissiveIntensity = isDark ? 0.18 : 0.08;
    skyTintMat.emissiveIntensity = isDark ? 0.14 : 0.04;
    navyMat.emissiveIntensity = isDark ? 0.22 : 0.05;
  };

  return {
    rootGroup,
    hitMesh,
    labelSprite,
    labelCanvas,
    labelTexture,
    update,
    getPosition,
    setTheme,
    setLabelState,
    triggerFall,
  };
}
