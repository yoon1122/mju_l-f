import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { MapPin, ChevronUp, ChevronDown, RotateCcw, Compass, Box, Trees, Landmark } from 'lucide-react';
import type { CampusType, LostFoundItem } from '../types';

interface CampusMapSectionProps {
  items: LostFoundItem[];
  selectedCampus: 'all' | CampusType;
  selectedBuilding: string;
  onSelectBuilding: (building: string, campus?: CampusType) => void;
  onOpen3DMap?: (campus: CampusType) => void;
}

interface BuildingStats {
  lostActive: number;
  foundActive: number;
  resolved: number;
  total: number;
}

interface MapNode {
  key: string;
  shortName: string;
  leftPct: number;
  topPct: number;
}

export interface PedestrianWaypoint {
  /** 0..100 horizontal percentage on the campus map canvas (SVG X = xPct * 8) */
  xPct: number;
  /** 0..100 vertical percentage on the campus map canvas (SVG Y = yPct * 4) */
  yPct: number;
  /** Optional corridor label describing this pedestrian section */
  corridor?: string;
}

export interface PedestrianConnectorSegment {
  id: string;
  waypoints: PedestrianWaypoint[];
}

export interface CampusPedestrianPathData {
  campus: CampusType;
  /**
   * Closed pedestrian-only patrol loop for Maru.
   * Every straight corridor and rounded corner fillet stays strictly outside all building footprints.
   */
  maruPatrolLoop: PedestrianWaypoint[];
  /** Auxiliary pedestrian walkways linking outer buildings to the main promenade */
  auxiliaryWalkways: PedestrianConnectorSegment[];
  /** Optional elevated skybridge overlay */
  skybridgeSegment?: PedestrianConnectorSegment;
}

const NATURAL_DESKTOP_NODES: MapNode[] = [
  { key: '야외 · 정문/셔틀정류장', shortName: '정문 · 셔틀정류장', leftPct: 58, topPct: 11 },
  { key: '생활관 (기숙사)', shortName: '생활관', leftPct: 14, topPct: 24 },
  { key: '60주년 채플관', shortName: '60주년 채플관', leftPct: 35, topPct: 22 },
  { key: '학생회관', shortName: '학생회관', leftPct: 54, topPct: 29 },
  { key: '창조예술관', shortName: '창조예술관', leftPct: 75, topPct: 28 },
  { key: '실내체육관 · 운동장', shortName: '체육관 · 운동장', leftPct: 86, topPct: 48 },
  { key: '제1공학관', shortName: '제1공학관', leftPct: 43, topPct: 43 },
  { key: '명진당 (도서관)', shortName: '명진당', leftPct: 65, topPct: 48 },
  { key: '제5공학관', shortName: '제5공학관', leftPct: 47, topPct: 57 },
  { key: '제2공학관', shortName: '제2공학관', leftPct: 33, topPct: 63 },
  { key: '차세대과학관', shortName: '차세대과학관', leftPct: 77, topPct: 67 },
  { key: '함박관', shortName: '함박관', leftPct: 62, topPct: 74 },
  { key: '제3공학관', shortName: '제3공학관', leftPct: 13, topPct: 81 },
  { key: '제4공학관', shortName: '제4공학관', leftPct: 29, topPct: 86 },
];

const HUMANITIES_DESKTOP_NODES: MapNode[] = [
  // North Hill (Dormitory & Upper Halls)
  { key: '인문생활관 (기숙사)', shortName: '인문생활관', leftPct: 48, topPct: 16 },
  { key: '행정동', shortName: '행정동', leftPct: 25, topPct: 27 },
  { key: '국제관 (경상관)', shortName: '국제관', leftPct: 76, topPct: 26 },

  // Central Academic Core (학생회관 <-> 구름다리 <-> 종합관 <-> 미래관)
  { key: '학생회관', shortName: '학생회관', leftPct: 23, topPct: 48 },
  { key: '종합관 (본관)', shortName: '종합관 (본관)', leftPct: 50, topPct: 45 },
  { key: '미래관', shortName: '미래관', leftPct: 77, topPct: 49 },

  // Front Plaza & Gate Entrance (거북골로 남측 정문)
  { key: '야외 · 본관 앞 광장', shortName: '본관 앞 광장', leftPct: 50, topPct: 66 },
  { key: 'MCC관 (복합관)', shortName: 'MCC관', leftPct: 22, topPct: 74 },
  { key: '방목학술정보관', shortName: '방목학술정보관', leftPct: 76, topPct: 73 },
  { key: '야외 · 정문/셔틀정류장', shortName: '정문 · 버스정류장', leftPct: 50, topPct: 87 },
];

export const CAMPUS_PEDESTRIAN_PATHS: Record<CampusType, CampusPedestrianPathData> = {
  자연캠퍼스: {
    campus: '자연캠퍼스',
    maruPatrolLoop: [
      { xPct: 64.5, yPct: 20.5, corridor: '정문 앞 보행광장' },
      { xPct: 64.5, yPct: 36.5, corridor: '학생회관·창조관 사잇길' },
      { xPct: 73.5, yPct: 36.5, corridor: '명진당 북측 진입로' },
      { xPct: 73.5, yPct: 57.5, corridor: '명진당·체육관 동측 보행로' },
      { xPct: 57.5, yPct: 57.5, corridor: '명진당 남측 중앙광장' },
      { xPct: 54.5, yPct: 65.5, corridor: '함박관 북서측 보행길' },
      { xPct: 44.0, yPct: 74.0, corridor: '제5공학관 남측 산책로' },
      { xPct: 22.5, yPct: 72.5, corridor: '제2·3공학관 사잇길' },
      { xPct: 21.5, yPct: 53.0, corridor: '서측 잔디광장 보행로' },
      { xPct: 24.5, yPct: 33.5, corridor: '채플관·생활관 갈림길' },
      { xPct: 24.5, yPct: 9.5, corridor: '기숙사·채플관 북측 외곽길' },
      { xPct: 45.8, yPct: 9.5, corridor: '정문 서측 보행로' },
      { xPct: 45.8, yPct: 20.5, corridor: '채플관·학생회관 사잇길' },
    ],
    auxiliaryWalkways: [
      {
        id: 'nat-dorm-spur',
        waypoints: [
          { xPct: 24.5, yPct: 24.0 },
          { xPct: 19.8, yPct: 24.0 },
        ],
      },
      {
        id: 'nat-eng34-spur',
        waypoints: [
          { xPct: 22.5, yPct: 72.5 },
          { xPct: 21.0, yPct: 82.0 },
          { xPct: 22.8, yPct: 86.0 },
        ],
      },
      {
        id: 'nat-science-spur',
        waypoints: [
          { xPct: 57.5, yPct: 57.5 },
          { xPct: 69.5, yPct: 63.0 },
        ],
      },
      {
        id: 'nat-hambak-spur',
        waypoints: [
          { xPct: 54.5, yPct: 65.5 },
          { xPct: 56.2, yPct: 71.0 },
        ],
      },
    ],
  },
  인문캠퍼스: {
    campus: '인문캠퍼스',
    maruPatrolLoop: [
      { xPct: 35.5, yPct: 76.5, corridor: '본관 앞 광장 남서측 보행로' },
      { xPct: 35.5, yPct: 35.5, corridor: '학생회관·종합관 서측 중정로' },
      { xPct: 35.5, yPct: 14.5, corridor: '행정동·생활관 사잇길' },
      { xPct: 39.5, yPct: 5.5, corridor: '인문생활관 북측 산책로' },
      { xPct: 56.5, yPct: 5.5, corridor: '생활관 북동측 능선길' },
      { xPct: 64.0, yPct: 14.5, corridor: '생활관·국제관 사잇길' },
      { xPct: 64.0, yPct: 35.5, corridor: '종합관·미래관 동측 보행로' },
      { xPct: 64.0, yPct: 76.5, corridor: '방목관·광장 남동측 보행로' },
    ],
    auxiliaryWalkways: [
      {
        id: 'hum-south-axis',
        waypoints: [
          { xPct: 28.0, yPct: 76.5 },
          { xPct: 35.5, yPct: 76.5 },
          { xPct: 64.0, yPct: 76.5 },
          { xPct: 68.5, yPct: 76.5 },
        ],
      },
      {
        id: 'hum-central-cross',
        waypoints: [
          { xPct: 28.5, yPct: 35.5 },
          { xPct: 70.5, yPct: 35.5 },
        ],
      },
      {
        id: 'hum-plaza-north',
        waypoints: [
          { xPct: 35.5, yPct: 55.5 },
          { xPct: 64.0, yPct: 55.5 },
        ],
      },
    ],
    skybridgeSegment: {
      id: 'hum-skybridge',
      waypoints: [
        { xPct: 29.0, yPct: 47.0 },
        { xPct: 41.5, yPct: 46.0 },
      ],
    },
  },
};

interface PedestrianPiece {
  kind: 'line' | 'quad';
  ax: number;
  ay: number;
  bx: number;
  by: number;
  cx: number;
  cy: number;
  len: number;
  startDist: number;
  endDist: number;
}

function buildSvgPolylinePath(waypoints: PedestrianWaypoint[], closed: boolean): string {
  if (waypoints.length === 0) return '';
  const cmds = waypoints.map((wp, idx) => {
    const x = (wp.xPct * 8).toFixed(1);
    const y = (wp.yPct * 4).toFixed(1);
    return `${idx === 0 ? 'M' : 'L'} ${x} ${y}`;
  });
  if (closed) cmds.push('Z');
  return cmds.join(' ');
}

function buildFilletLoopSvgPath(waypoints: PedestrianWaypoint[], cornerRadiusPct = 2.0): string {
  const n = waypoints.length;
  if (n < 2) return '';
  const cmds: string[] = [];

  for (let i = 0; i < n; i += 1) {
    const prev = waypoints[(i - 1 + n) % n];
    const curr = waypoints[i];
    const next = waypoints[(i + 1) % n];

    const dxIn = curr.xPct - prev.xPct;
    const dyIn = curr.yPct - prev.yPct;
    const lenIn = Math.hypot(dxIn, dyIn) || 1;

    const dxOut = next.xPct - curr.xPct;
    const dyOut = next.yPct - curr.yPct;
    const lenOut = Math.hypot(dxOut, dyOut) || 1;

    const cut = Math.min(cornerRadiusPct, lenIn * 0.25, lenOut * 0.25);
    const inX = (curr.xPct - (dxIn / lenIn) * cut) * 8;
    const inY = (curr.yPct - (dyIn / lenIn) * cut) * 4;
    const cx = curr.xPct * 8;
    const cy = curr.yPct * 4;
    const outX = (curr.xPct + (dxOut / lenOut) * cut) * 8;
    const outY = (curr.yPct + (dyOut / lenOut) * cut) * 4;

    if (i === 0) {
      cmds.push(`M ${outX.toFixed(1)} ${outY.toFixed(1)}`);
    } else {
      cmds.push(`L ${inX.toFixed(1)} ${inY.toFixed(1)}`);
      cmds.push(`Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${outX.toFixed(1)} ${outY.toFixed(1)}`);
    }
  }

  // Close final corner back to index 0
  const last = waypoints[n - 1];
  const first = waypoints[0];
  const second = waypoints[1];
  const dxIn0 = first.xPct - last.xPct;
  const dyIn0 = first.yPct - last.yPct;
  const lenIn0 = Math.hypot(dxIn0, dyIn0) || 1;
  const dxOut0 = second.xPct - first.xPct;
  const dyOut0 = second.yPct - first.yPct;
  const lenOut0 = Math.hypot(dxOut0, dyOut0) || 1;
  const cut0 = Math.min(cornerRadiusPct, lenIn0 * 0.25, lenOut0 * 0.25);
  const inX0 = (first.xPct - (dxIn0 / lenIn0) * cut0) * 8;
  const inY0 = (first.yPct - (dyIn0 / lenIn0) * cut0) * 4;
  const outX0 = (first.xPct + (dxOut0 / lenOut0) * cut0) * 8;
  const outY0 = (first.yPct + (dyOut0 / lenOut0) * cut0) * 4;
  cmds.push(`L ${inX0.toFixed(1)} ${inY0.toFixed(1)}`);
  cmds.push(
    `Q ${(first.xPct * 8).toFixed(1)} ${(first.yPct * 4).toFixed(1)} ${outX0.toFixed(1)} ${outY0.toFixed(1)}`
  );
  cmds.push('Z');
  return cmds.join(' ');
}

function createPedestrianLoopSampler(waypoints: PedestrianWaypoint[], cornerRadiusPct = 2.0) {
  const n = waypoints.length;
  const trimIn: Array<[number, number]> = [];
  const trimOut: Array<[number, number]> = [];
  const pieces: PedestrianPiece[] = [];

  for (let i = 0; i < n; i += 1) {
    const prev = waypoints[(i - 1 + n) % n];
    const curr = waypoints[i];
    const next = waypoints[(i + 1) % n];

    const dxIn = curr.xPct - prev.xPct;
    const dyIn = curr.yPct - prev.yPct;
    const lenIn = Math.hypot(dxIn, dyIn) || 1;

    const dxOut = next.xPct - curr.xPct;
    const dyOut = next.yPct - curr.yPct;
    const lenOut = Math.hypot(dxOut, dyOut) || 1;

    const cut = Math.min(cornerRadiusPct, lenIn * 0.25, lenOut * 0.25);
    trimIn.push([curr.xPct - (dxIn / lenIn) * cut, curr.yPct - (dyIn / lenIn) * cut]);
    trimOut.push([curr.xPct + (dxOut / lenOut) * cut, curr.yPct + (dyOut / lenOut) * cut]);
  }

  let totalLength = 0;
  for (let i = 0; i < n; i += 1) {
    const nextIdx = (i + 1) % n;
    const sx = trimOut[i][0];
    const sy = trimOut[i][1];
    const ex = trimIn[nextIdx][0];
    const ey = trimIn[nextIdx][1];
    const lineLen = Math.hypot(ex - sx, ey - sy);
    if (lineLen > 0.001) {
      pieces.push({
        kind: 'line',
        ax: sx,
        ay: sy,
        bx: ex,
        by: ey,
        cx: 0,
        cy: 0,
        len: lineLen,
        startDist: totalLength,
        endDist: totalLength + lineLen,
      });
      totalLength += lineLen;
    }

    const qax = trimIn[nextIdx][0];
    const qay = trimIn[nextIdx][1];
    const qbx = waypoints[nextIdx].xPct;
    const qby = waypoints[nextIdx].yPct;
    const qcx = trimOut[nextIdx][0];
    const qcy = trimOut[nextIdx][1];
    const approxLen = (Math.hypot(qbx - qax, qby - qay) + Math.hypot(qcx - qbx, qcy - qby)) * 0.85;
    if (approxLen > 0.001) {
      pieces.push({
        kind: 'quad',
        ax: qax,
        ay: qay,
        bx: qbx,
        by: qby,
        cx: qcx,
        cy: qcy,
        len: approxLen,
        startDist: totalLength,
        endDist: totalLength + approxLen,
      });
      totalLength += approxLen;
    }
  }

  return (progress: number) => {
    if (pieces.length === 0 || totalLength <= 0) {
      return { xPct: 50, yPct: 50, tx: 1, ty: 0 };
    }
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
      return {
        xPct: piece.ax + (piece.bx - piece.ax) * u,
        yPct: piece.ay + (piece.by - piece.ay) * u,
        tx: piece.bx - piece.ax,
        ty: piece.by - piece.ay,
      };
    }
    const inv = 1 - u;
    return {
      xPct: inv * inv * piece.ax + 2 * inv * u * piece.bx + u * u * piece.cx,
      yPct: inv * inv * piece.ay + 2 * inv * u * piece.by + u * u * piece.cy,
      tx: 2 * inv * (piece.bx - piece.ax) + 2 * u * (piece.cx - piece.bx),
      ty: 2 * inv * (piece.by - piece.ay) + 2 * u * (piece.cy - piece.by),
    };
  };
}

interface MobileZone {
  id: string;
  label: string;
  cols: string;
  buildings: Array<{ key: string; shortName: string }>;
}

const NATURAL_MOBILE_ZONES: MobileZone[] = [
  {
    id: 'nat-north',
    label: '북측 · 정문 / 채플관 / 학생회관 / 생활관',
    cols: 'grid-cols-2',
    buildings: [
      { key: '야외 · 정문/셔틀정류장', shortName: '정문 · 셔틀' },
      { key: '60주년 채플관', shortName: '60주년 채플관' },
      { key: '학생회관', shortName: '학생회관' },
      { key: '생활관 (기숙사)', shortName: '생활관' },
    ],
  },
  {
    id: 'nat-east',
    label: '동측 · 창조예술관 / 체육관 / 명진당',
    cols: 'grid-cols-3',
    buildings: [
      { key: '창조예술관', shortName: '창조예술관' },
      { key: '실내체육관 · 운동장', shortName: '체육관 · 운동장' },
      { key: '명진당 (도서관)', shortName: '명진당' },
    ],
  },
  {
    id: 'nat-center',
    label: '중앙 · 제1·2·5공학관 / 함박 / 과학관',
    cols: 'grid-cols-3',
    buildings: [
      { key: '제1공학관', shortName: '제1공학관' },
      { key: '제2공학관', shortName: '제2공학관' },
      { key: '제5공학관', shortName: '제5공학관' },
      { key: '함박관', shortName: '함박관' },
      { key: '차세대과학관', shortName: '차세대과학관' },
    ],
  },
  {
    id: 'nat-sw',
    label: '남서측(고지대) · 제3·4공학관',
    cols: 'grid-cols-2',
    buildings: [
      { key: '제3공학관', shortName: '제3공학관' },
      { key: '제4공학관', shortName: '제4공학관' },
    ],
  },
];

const HUMANITIES_MOBILE_ZONES: MobileZone[] = [
  {
    id: 'hum-south',
    label: '남측 입구 · 정문 / 방목학술정보관 / MCC관',
    cols: 'grid-cols-3',
    buildings: [
      { key: '야외 · 정문/셔틀정류장', shortName: '정문 · 정류장' },
      { key: '방목학술정보관', shortName: '방목학술정보관' },
      { key: 'MCC관 (복합관)', shortName: 'MCC관' },
    ],
  },
  {
    id: 'hum-center',
    label: '중앙 · 종합관(본관) / 학생회관 / 미래관 / 광장',
    cols: 'grid-cols-2',
    buildings: [
      { key: '종합관 (본관)', shortName: '종합관 (본관)' },
      { key: '학생회관', shortName: '학생회관' },
      { key: '미래관', shortName: '미래관' },
      { key: '야외 · 본관 앞 광장', shortName: '본관 앞 광장' },
    ],
  },
  {
    id: 'hum-north',
    label: '북측(상단) · 국제관 / 행정동 / 인문생활관',
    cols: 'grid-cols-3',
    buildings: [
      { key: '국제관 (경상관)', shortName: '국제관' },
      { key: '행정동', shortName: '행정동' },
      { key: '인문생활관 (기숙사)', shortName: '인문생활관' },
    ],
  },
];

const MARKER_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 26,
  mass: 0.72,
};

export const CampusMapSection: React.FC<CampusMapSectionProps> = ({
  items,
  selectedCampus,
  selectedBuilding,
  onSelectBuilding,
  onOpen3DMap,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [hoveredBuilding, setHoveredBuilding] = useState<string | null>(null);
  const [activeMapCampus, setActiveMapCampus] = useState<CampusType>(
    selectedCampus === '인문캠퍼스' ? '인문캠퍼스' : '자연캠퍼스'
  );
  const [maruReaction, setMaruReaction] = useState<'!' | '?' | null>(null);
  const maruHolderRef = useRef<HTMLDivElement | null>(null);
  const maruSpriteRef = useRef<HTMLImageElement | null>(null);
  const maruShadowRef = useRef<HTMLSpanElement | null>(null);
  const maruProgressRef = useRef<number>(0);
  const maruFacingRightRef = useRef<boolean>(false);
  const maruReactionRef = useRef<'!' | '?' | null>(null);
  const maruReactionTimersRef = useRef<number[]>([]);

  useEffect(() => {
    if (selectedCampus !== 'all') {
      setActiveMapCampus(selectedCampus);
    }
  }, [selectedCampus]);

  const pedestrianPathData = useMemo(
    () => CAMPUS_PEDESTRIAN_PATHS[activeMapCampus],
    [activeMapCampus]
  );

  const maruLoopSvgPath = useMemo(
    () => buildFilletLoopSvgPath(pedestrianPathData.maruPatrolLoop, 2.0),
    [pedestrianPathData]
  );

  const sampleMaruLoop = useMemo(
    () => createPedestrianLoopSampler(pedestrianPathData.maruPatrolLoop, 2.0),
    [pedestrianPathData]
  );

  // Reset Maru to the start of the active campus pedestrian path on campus switch
  useEffect(() => {
    maruProgressRef.current = 0;
    maruFacingRightRef.current = false;
    maruReactionRef.current = null;
    setMaruReaction(null);
    maruReactionTimersRef.current.forEach((id) => window.clearTimeout(id));
    maruReactionTimersRef.current = [];
  }, [activeMapCampus]);

  // Animate Maru strictly along the configured campus pedestrian-only loop
  useEffect(() => {
    const initialPose = sampleMaruLoop(maruProgressRef.current);
    if (Math.abs(initialPose.tx) > 0.05) {
      maruFacingRightRef.current = initialPose.tx > 0;
    }
    if (maruHolderRef.current) {
      maruHolderRef.current.style.left = `${initialPose.xPct.toFixed(3)}%`;
      maruHolderRef.current.style.top = `${initialPose.yPct.toFixed(3)}%`;
    }
    if (maruSpriteRef.current) {
      const dir = maruFacingRightRef.current ? -1 : 1;
      maruSpriteRef.current.style.transform = `scaleX(${dir})`;
    }

    if (!isExpanded) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let rafId = 0;
    let lastTime = performance.now();
    let walkPhase = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const isPausedForReaction = maruReactionRef.current !== null;
      if (!isPausedForReaction) {
        maruProgressRef.current = (maruProgressRef.current + dt * 0.022) % 1;
        walkPhase += dt * 7.2;
      }

      const pose = sampleMaruLoop(maruProgressRef.current);
      if (Math.abs(pose.tx) > 0.05) {
        maruFacingRightRef.current = pose.tx > 0;
      }

      if (maruHolderRef.current) {
        maruHolderRef.current.style.left = `${pose.xPct.toFixed(3)}%`;
        maruHolderRef.current.style.top = `${pose.yPct.toFixed(3)}%`;
      }

      if (maruSpriteRef.current) {
        const dir = maruFacingRightRef.current ? -1 : 1;
        if (maruReactionRef.current === '!') {
          maruSpriteRef.current.style.transform = `translateY(-5px) scaleX(${dir}) rotate(${dir * -10}deg)`;
        } else if (maruReactionRef.current === '?') {
          const tilt = Math.sin(now * 0.015) * 9;
          maruSpriteRef.current.style.transform = `translateY(1px) scaleX(${dir}) rotate(${tilt.toFixed(1)}deg)`;
        } else {
          const bob = Math.abs(Math.sin(walkPhase)) * -3.0;
          const sway = Math.cos(walkPhase) * 3.2;
          maruSpriteRef.current.style.transform = `translateY(${bob.toFixed(2)}px) scaleX(${dir}) rotate(${sway.toFixed(2)}deg)`;
        }
      }

      if (maruShadowRef.current) {
        const strideLift = isPausedForReaction ? 0 : Math.abs(Math.sin(walkPhase));
        const scale = maruReactionRef.current === '!' ? 0.8 : 1 - strideLift * 0.14;
        maruShadowRef.current.style.transform = `scale(${scale.toFixed(3)})`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [isExpanded, sampleMaruLoop]);

  useEffect(() => {
    return () => {
      maruReactionTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const handleMaruClick = () => {
    maruReactionTimersRef.current.forEach((id) => window.clearTimeout(id));
    maruReactionTimersRef.current = [];
    maruReactionRef.current = '!';
    setMaruReaction('!');

    const t1 = window.setTimeout(() => {
      maruReactionRef.current = '?';
      setMaruReaction('?');
    }, 650);
    const t2 = window.setTimeout(() => {
      maruReactionRef.current = null;
      setMaruReaction(null);
    }, 2200);
    maruReactionTimersRef.current.push(t1, t2);
  };

  const campusScopedItems = useMemo(
    () => items.filter((item) => item.campus === activeMapCampus),
    [items, activeMapCampus]
  );

  const statsByBuilding = useMemo(() => {
    const map = new Map<string, BuildingStats>();
    for (const item of campusScopedItems) {
      const current = map.get(item.building) ?? {
        lostActive: 0,
        foundActive: 0,
        resolved: 0,
        total: 0,
      };
      if (item.status === 'resolved') {
        current.resolved += 1;
      } else if (item.type === 'lost') {
        current.lostActive += 1;
      } else {
        current.foundActive += 1;
      }
      current.total += 1;
      map.set(item.building, current);
    }
    return map;
  }, [campusScopedItems]);

  const desktopNodes =
    activeMapCampus === '인문캠퍼스' ? HUMANITIES_DESKTOP_NODES : NATURAL_DESKTOP_NODES;
  const mobileZones =
    activeMapCampus === '인문캠퍼스' ? HUMANITIES_MOBILE_ZONES : NATURAL_MOBILE_ZONES;

  const isSelectedOnActiveCampus =
    selectedBuilding !== 'all' &&
    (selectedCampus === 'all' || selectedCampus === activeMapCampus) &&
    desktopNodes.some((n) => n.key === selectedBuilding);

  const previewBuilding =
    hoveredBuilding ?? (isSelectedOnActiveCampus ? selectedBuilding : null);
  const previewStats = previewBuilding ? statsByBuilding.get(previewBuilding) : null;

  const totalActiveOnMap = useMemo(() => {
    let count = 0;
    for (const stats of statsByBuilding.values()) {
      count += stats.lostActive + stats.foundActive;
    }
    return count;
  }, [statsByBuilding]);

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-label={`${activeMapCampus} 건물 목록`}
        className="rounded-2xl bg-white dark:bg-[#131b2e] border border-[#e2e8f0] dark:border-[#334155] overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#e2e8f0] dark:border-[#334155]/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#e8f0fe] dark:bg-[#1e293b] text-[#003876] dark:text-[#60a5fa] flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-[#0f172a] dark:text-[#f8fafc] truncate">
                건물 목록
              </h2>
              <p className="text-[11px] sm:text-xs text-[#64748b] dark:text-[#94a3b8] truncate">
                자연 · 인문캠퍼스 건물 마커를 누르면 해당 구역의 분실물만 바로 확인할 수 있습니다
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden md:flex items-center gap-3 text-[11px] font-semibold text-[#64748b] dark:text-[#94a3b8] mr-1">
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

            {onOpen3DMap && (
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                transition={MARKER_SPRING}
                onClick={() => onOpen3DMap(activeMapCampus)}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg bg-[#003876] hover:bg-[#0056b3] dark:bg-[#2563eb] dark:hover:bg-[#3b82f6] text-white text-xs font-bold whitespace-nowrap transition-colors"
              >
                <Box className="w-3.5 h-3.5" aria-hidden="true" />
                <span>3D 지도</span>
              </motion.button>
            )}

            <button
              type="button"
              onClick={() => setIsExpanded((prev) => !prev)}
              aria-expanded={isExpanded}
              className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-lg bg-[#f1f4f9] dark:bg-[#1e293b] hover:bg-[#e2e8f0] dark:hover:bg-[#334155] text-xs font-semibold text-[#0f172a] dark:text-[#f8fafc] whitespace-nowrap transition-colors"
            >
              <span>{isExpanded ? '접기' : '열기'}</span>
              {isExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {isExpanded && (
            <motion.div
              key="campus-map-body"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="p-3.5 sm:p-5 space-y-3 bg-[#f8f9ff] dark:bg-[#0b0f19]/70">
                {/* Inline Campus Capsule Switcher */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div
                    role="tablist"
                    aria-label="건물 목록 캠퍼스 전환"
                    className="relative inline-grid grid-cols-2 p-1 rounded-full bg-[#e8edf5] dark:bg-[#0f172a] border border-[#dce4f0] dark:border-[#334155]"
                  >
                    {(
                      [
                        {
                          id: '자연캠퍼스',
                          label: '자연캠퍼스',
                          region: '용인',
                          icon: Trees,
                          activeText: 'text-[#0f766e] dark:text-[#34d399]',
                          badgeActive: 'bg-emerald-500/15 text-[#0f766e] dark:text-[#34d399]',
                        },
                        {
                          id: '인문캠퍼스',
                          label: '인문캠퍼스',
                          region: '서울',
                          icon: Landmark,
                          activeText: 'text-[#4338ca] dark:text-[#818cf8]',
                          badgeActive: 'bg-indigo-500/15 text-[#4338ca] dark:text-[#a5b4fc]',
                        },
                      ] as const
                    ).map((c) => {
                      const active = activeMapCampus === c.id;
                      const Icon = c.icon;
                      const activeCnt = items.filter(
                        (it) => it.campus === c.id && it.status === 'active'
                      ).length;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setActiveMapCampus(c.id)}
                          className={`relative z-10 inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                            active
                              ? c.activeText
                              : 'text-[#64748b] dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-white'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="map-campus-capsule"
                              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                              className="absolute inset-0 -z-10 rounded-full bg-white dark:bg-[#1e293b] shadow-sm border border-[#e2e8f0]/80 dark:border-[#334155]"
                            />
                          )}
                          <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{c.label}</span>
                          <span className="hidden xs:inline text-[10px] font-semibold opacity-75">
                            {c.region}
                          </span>
                          {activeCnt > 0 && (
                            <span
                              className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold tabular-nums ${
                                active
                                  ? c.badgeActive
                                  : 'bg-white/80 dark:bg-slate-800 text-[#64748b] dark:text-[#94a3b8]'
                              }`}
                            >
                              {activeCnt}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <span className="text-[11px] font-medium text-[#64748b] dark:text-[#94a3b8] tabular-nums">
                    {activeMapCampus} 진행중 마커 {totalActiveOnMap}건
                  </span>
                </div>

                {/* Desktop / Tablet Interactive Architectural Campus Map (sm+) */}
                <div className="hidden sm:block relative w-full h-[360px] md:h-[390px] rounded-2xl border border-[#e2e8f0] dark:border-[#334155] bg-[#eef3fb] dark:bg-[#0f172a] overflow-hidden select-none">
                  {/* SVG Campus Terrain, Roads & Green Lawns */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 800 400"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                  >
                    <defs>
                      <pattern
                        id={`campus-grid-${activeMapCampus}`}
                        width="25"
                        height="25"
                        patternUnits="userSpaceOnUse"
                      >
                        <path
                          d="M 25 0 L 0 0 0 25"
                          fill="none"
                          className="stroke-slate-300/45 dark:stroke-slate-700/35"
                          strokeWidth="0.7"
                        />
                      </pattern>
                    </defs>
                    <rect width="800" height="400" fill={`url(#campus-grid-${activeMapCampus})`} />

                    {activeMapCampus === '자연캠퍼스' ? (
                      <>
                        {/* Natural Campus Lawns & East Sports Field */}
                        <ellipse
                          cx="280"
                          cy="170"
                          rx="110"
                          ry="52"
                          className="fill-emerald-500/[0.07] dark:fill-emerald-400/[0.06]"
                        />
                        <rect
                          x="660"
                          y="145"
                          width="96"
                          height="135"
                          rx="26"
                          className="fill-emerald-500/[0.09] dark:fill-emerald-400/[0.07] stroke-emerald-500/20"
                          strokeWidth="1.2"
                        />
                      </>
                    ) : (
                      <>
                        {/* Humanities Campus Courtyard & North Slope */}
                        <ellipse
                          cx="390"
                          cy="78"
                          rx="190"
                          ry="48"
                          className="fill-emerald-500/[0.08] dark:fill-emerald-400/[0.06]"
                        />
                        <circle
                          cx="400"
                          cy="264"
                          r="42"
                          className="fill-blue-500/[0.07] dark:fill-blue-400/[0.08] stroke-blue-500/20"
                          strokeWidth="1.2"
                        />
                      </>
                    )}

                    {/* Auxiliary Pedestrian Walkways (rendered from CAMPUS_PEDESTRIAN_PATHS) */}
                    {pedestrianPathData.auxiliaryWalkways.map((seg) => (
                      <path
                        key={seg.id}
                        d={buildSvgPolylinePath(seg.waypoints, false)}
                        fill="none"
                        className="stroke-white/90 dark:stroke-slate-700/70"
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    ))}

                    {/* Skybridge Connector (학생회관 <-> 종합관 2층 구름다리) */}
                    {pedestrianPathData.skybridgeSegment && (
                      <path
                        d={buildSvgPolylinePath(pedestrianPathData.skybridgeSegment.waypoints, false)}
                        fill="none"
                        className="stroke-[#2563eb]/45"
                        strokeWidth="6"
                        strokeLinecap="round"
                      />
                    )}

                    {/* Primary Pedestrian-Only Patrol Loop (Maru walks strictly along this path) */}
                    <path
                      d={maruLoopSvgPath}
                      fill="none"
                      className="stroke-white dark:stroke-slate-700/85"
                      strokeWidth="14"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d={maruLoopSvgPath}
                      fill="none"
                      className="stroke-sky-400/55 dark:stroke-sky-400/35"
                      strokeWidth="1.6"
                      strokeDasharray="6 6"
                    />
                  </svg>

                  {/* Maru Mascot Walking Strictly Along Campus Pedestrian-Only Path */}
                  <div
                    ref={maruHolderRef}
                    style={{
                      left: `${pedestrianPathData.maruPatrolLoop[0].xPct}%`,
                      top: `${pedestrianPathData.maruPatrolLoop[0].yPct}%`,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-[82%] z-20 pointer-events-none"
                  >
                    <button
                      type="button"
                      onClick={handleMaruClick}
                      aria-label="보행자 전용 경로를 순찰 중인 마루"
                      title="캠퍼스 보행자 전용 경로 순찰 중 · 클릭하면 마루가 반응해요"
                      className="pointer-events-auto group relative flex flex-col items-center focus:outline-none"
                    >
                      {maruReaction && (
                        <span
                          className={`mb-0.5 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-black shadow-sm border ${
                            maruReaction === '!'
                              ? 'bg-amber-50 text-orange-600 border-orange-400'
                              : 'bg-indigo-50 text-blue-600 border-blue-400'
                          }`}
                        >
                          {maruReaction}
                        </span>
                      )}
                      <img
                        ref={maruSpriteRef}
                        src="/assets/aistudio/image_34bdc9aa.png"
                        alt="마루"
                        draggable={false}
                        className="w-8 h-9 object-contain drop-shadow-[0_2px_4px_rgba(15,23,42,0.28)] select-none"
                      />
                      <span
                        ref={maruShadowRef}
                        aria-hidden="true"
                        className="-mt-1 w-5 h-1.5 rounded-full bg-slate-900/25 dark:bg-black/45 blur-[0.5px]"
                      />
                    </button>
                  </div>

                  {/* Compass & Campus Label */}
                  <div className="pointer-events-none absolute top-3 left-3.5 flex items-center gap-1.5 text-[11px] font-bold text-[#64748b] dark:text-[#94a3b8]">
                    <Compass className="w-3.5 h-3.5 text-[#003876] dark:text-[#60a5fa]" aria-hidden="true" />
                    <span>
                      {activeMapCampus === '인문캠퍼스'
                        ? '명지대 인문캠퍼스 배치도 (남쪽=정문 기준)'
                        : '명지대 자연캠퍼스 배치도 (북쪽=정문 기준)'}
                    </span>
                  </div>

                  {totalActiveOnMap === 0 && (
                    <div className="pointer-events-none absolute bottom-3 left-3.5 text-[11px] font-medium text-[#64748b] dark:text-[#94a3b8] bg-white/80 dark:bg-[#131b2e]/85 px-2.5 py-1 rounded-lg border border-[#e2e8f0] dark:border-[#334155]">
                      현재 진행중인 위치 마커가 없습니다 · 건물을 눌러 바로 필터링할 수 있습니다
                    </div>
                  )}

                  {/* Positioned Building Nodes & Interactive Animated Markers */}
                  {desktopNodes.map((node) => {
                    const stats = statsByBuilding.get(node.key);
                    const isSelected =
                      selectedBuilding === node.key &&
                      (selectedCampus === 'all' || selectedCampus === activeMapCampus);
                    const isHovered = hoveredBuilding === node.key;
                    const isHighlighted = isSelected || isHovered;
                    const activeCount = (stats?.lostActive ?? 0) + (stats?.foundActive ?? 0);
                    const hasLost = (stats?.lostActive ?? 0) > 0;
                    const hasFound = (stats?.foundActive ?? 0) > 0;
                    const hasResolvedOnly = activeCount === 0 && (stats?.resolved ?? 0) > 0;
                    const tooltipBelow = node.topPct <= 22;

                    return (
                      <div
                        key={`${activeMapCampus}-${node.key}`}
                        style={{ left: `${node.leftPct}%`, top: `${node.topPct}%` }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 ${
                          isHovered ? 'z-30' : isSelected ? 'z-20' : 'z-10'
                        }`}
                      >
                        <motion.button
                          type="button"
                          onClick={() =>
                            onSelectBuilding(isSelected ? 'all' : node.key, activeMapCampus)
                          }
                          onHoverStart={() => setHoveredBuilding(node.key)}
                          onHoverEnd={() =>
                            setHoveredBuilding((curr) => (curr === node.key ? null : curr))
                          }
                          onFocus={() => setHoveredBuilding(node.key)}
                          onBlur={() =>
                            setHoveredBuilding((curr) => (curr === node.key ? null : curr))
                          }
                          initial={false}
                          animate={{
                            scale: isSelected ? 1.07 : 1,
                            y: isSelected ? -2 : 0,
                          }}
                          whileHover={{
                            scale: isSelected ? 1.09 : 1.08,
                            y: -4,
                          }}
                          whileTap={{
                            scale: 0.93,
                            y: 0,
                          }}
                          transition={MARKER_SPRING}
                          className={`relative min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] ${
                            isSelected
                              ? 'bg-[#003876] dark:bg-[#2563eb] text-white border-transparent shadow-lg shadow-[#003876]/25 dark:shadow-blue-900/40'
                              : activeCount > 0
                                ? 'bg-white dark:bg-[#131b2e] text-[#0f172a] dark:text-[#f8fafc] border-[#2563eb] shadow-sm hover:shadow-md hover:shadow-[#2563eb]/15'
                                : 'bg-white/95 dark:bg-[#131b2e]/95 text-[#0f172a] dark:text-[#e2e8f0] border-[#cbd5e1] dark:border-[#334155] shadow-xs hover:border-[#2563eb] hover:text-[#003876] dark:hover:text-[#60a5fa] hover:shadow-md'
                          }`}
                        >
                          {/* Soft Animated Focus/Hover Ring */}
                          <AnimatePresence>
                            {isHighlighted && (
                              <motion.span
                                aria-hidden="true"
                                initial={{ opacity: 0, scale: 0.88 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.92 }}
                                transition={{ duration: 0.18, ease: 'easeOut' }}
                                className={`pointer-events-none absolute -inset-1.5 rounded-2xl border-2 ${
                                  isSelected
                                    ? 'border-[#2563eb]/45 dark:border-[#60a5fa]/50 bg-[#2563eb]/10'
                                    : 'border-[#2563eb]/35 dark:border-[#60a5fa]/40 bg-[#2563eb]/5'
                                }`}
                              />
                            )}
                          </AnimatePresence>

                          {/* Floating Map Marker Pin */}
                          {activeCount > 0 && (
                            <motion.span
                              aria-label={`진행중 ${activeCount}건`}
                              initial={false}
                              animate={{
                                scale: isHighlighted ? 1.12 : 1,
                                y: isHighlighted ? -2 : 0,
                              }}
                              transition={MARKER_SPRING}
                              className={`absolute -top-3 -right-2 inline-flex items-center gap-0.5 h-5 px-1.5 rounded-full text-[10px] font-extrabold tabular-nums shadow-sm ${
                                hasLost && !hasFound
                                  ? 'bg-[#ef4444] text-white'
                                  : hasFound && !hasLost
                                    ? 'bg-[#2563eb] text-white'
                                    : 'bg-[#003876] text-white'
                              }`}
                            >
                              <MapPin className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                              {activeCount}
                            </motion.span>
                          )}

                          {hasResolvedOnly && (
                            <motion.span
                              aria-label={`해결완료 ${stats?.resolved}건`}
                              initial={false}
                              animate={{
                                scale: isHighlighted ? 1.12 : 1,
                                y: isHighlighted ? -2 : 0,
                              }}
                              transition={MARKER_SPRING}
                              className="absolute -top-2.5 -right-2 inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#10b981] text-white text-[10px] font-bold shadow-sm"
                            >
                              ✓
                            </motion.span>
                          )}

                          <span className="relative z-10">{node.shortName}</span>
                        </motion.button>

                        {/* Smooth Hover/Focus Tooltip */}
                        <AnimatePresence>
                          {isHovered && (
                            <motion.div
                              role="tooltip"
                              initial={{ opacity: 0, y: tooltipBelow ? -4 : 4, scale: 0.94 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: tooltipBelow ? -3 : 3, scale: 0.96 }}
                              transition={{ duration: 0.16, ease: 'easeOut' }}
                              className={`pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-1 rounded-lg bg-[#0f172a] dark:bg-[#f8fafc] text-white dark:text-[#0f172a] text-[11px] font-semibold shadow-lg z-40 tabular-nums ${
                                tooltipBelow ? 'top-full mt-2' : 'bottom-full mb-2.5'
                              }`}
                            >
                              {stats && stats.total > 0
                                ? `분실 ${stats.lostActive} · 습득 ${stats.foundActive} · 완료 ${stats.resolved}`
                                : '클릭하여 이 건물만 보기'}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>

                {/* Mobile Responsive Schematic Zone Layout (< sm) */}
                <div className="sm:hidden space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#64748b] dark:text-[#94a3b8]">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-[#ef4444]" aria-hidden="true" />
                        분실
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-[#2563eb]" aria-hidden="true" />
                        습득
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-[#10b981]" aria-hidden="true" />
                        완료
                      </span>
                    </div>
                    {selectedBuilding !== 'all' && (
                      <button
                        type="button"
                        onClick={() => onSelectBuilding('all')}
                        className="inline-flex items-center gap-1 text-[#2563eb] dark:text-[#60a5fa]"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        전체
                      </button>
                    )}
                  </div>

                  <div className="rounded-xl border border-[#e2e8f0] dark:border-[#334155] bg-[#eef3fb]/70 dark:bg-[#0f172a] p-3 space-y-2.5">
                    {mobileZones.map((zone) => (
                      <div key={zone.id} className="space-y-1">
                        <p className="text-[10px] font-semibold text-[#64748b] dark:text-[#94a3b8]">
                          {zone.label}
                        </p>
                        <div className={`grid ${zone.cols} gap-1.5`}>
                          {zone.buildings.map((b) => {
                            const stats = statsByBuilding.get(b.key);
                            const isSelected =
                              selectedBuilding === b.key &&
                              (selectedCampus === 'all' || selectedCampus === activeMapCampus);
                            const activeCount = (stats?.lostActive ?? 0) + (stats?.foundActive ?? 0);
                            const hasLost = (stats?.lostActive ?? 0) > 0;
                            const hasFound = (stats?.foundActive ?? 0) > 0;
                            const hasResolvedOnly = activeCount === 0 && (stats?.resolved ?? 0) > 0;

                            return (
                              <motion.button
                                key={`${activeMapCampus}-${b.key}`}
                                type="button"
                                onClick={() =>
                                  onSelectBuilding(isSelected ? 'all' : b.key, activeMapCampus)
                                }
                                initial={false}
                                animate={{
                                  scale: isSelected ? 1.02 : 1,
                                }}
                                whileHover={{ scale: 1.02, y: -1 }}
                                whileTap={{ scale: 0.94 }}
                                transition={MARKER_SPRING}
                                className={`relative min-h-[40px] px-2 py-1.5 rounded-lg border text-[11px] font-bold flex items-center justify-between gap-1 transition-colors duration-200 ${
                                  isSelected
                                    ? 'bg-[#003876] dark:bg-[#2563eb] text-white border-transparent shadow-sm ring-2 ring-[#2563eb]/25'
                                    : activeCount > 0
                                      ? 'bg-white dark:bg-[#131b2e] text-[#0f172a] dark:text-[#f8fafc] border-[#2563eb] shadow-xs'
                                      : 'bg-white dark:bg-[#131b2e] text-[#0f172a] dark:text-[#e2e8f0] border-[#e2e8f0] dark:border-[#334155] hover:border-[#2563eb]'
                                }`}
                              >
                                <span className="truncate">{b.shortName}</span>
                                {activeCount > 0 ? (
                                  <motion.span
                                    initial={false}
                                    animate={{ scale: isSelected ? 1.08 : 1 }}
                                    transition={MARKER_SPRING}
                                    className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-extrabold tabular-nums shrink-0 ${
                                      isSelected
                                        ? 'bg-white text-[#003876]'
                                        : hasLost && !hasFound
                                          ? 'bg-[#ef4444] text-white'
                                          : hasFound && !hasLost
                                            ? 'bg-[#2563eb] text-white'
                                            : 'bg-[#003876] text-white'
                                    }`}
                                  >
                                    {activeCount}
                                  </motion.span>
                                ) : hasResolvedOnly ? (
                                  <span className="inline-flex items-center justify-center w-[18px] h-[18px] rounded-full bg-[#10b981]/20 text-[#059669] dark:text-[#34d399] text-[10px] font-bold shrink-0">
                                    ✓
                                  </span>
                                ) : null}
                              </motion.button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Selected / Hovered Building Status Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748b] dark:text-[#94a3b8]">
                  {!previewBuilding ? (
                    <span>
                      현재 <strong className="text-[#0f172a] dark:text-[#f8fafc]">{activeMapCampus} 전체 건물</strong>을 보고 있습니다.
                    </span>
                  ) : (
                    <span className="tabular-nums">
                      {hoveredBuilding ? '미리보기:' : '선택된 위치:'}{' '}
                      <strong className="text-[#003876] dark:text-[#60a5fa]">
                        {activeMapCampus} {previewBuilding}
                      </strong>
                      {previewStats
                        ? ` (분실 ${previewStats.lostActive} · 습득 ${previewStats.foundActive} · 완료 ${previewStats.resolved})`
                        : ' (등록된 게시글 없음)'}
                    </span>
                  )}

                  {selectedBuilding !== 'all' && (
                    <button
                      type="button"
                      onClick={() => onSelectBuilding('all')}
                      className="hidden sm:inline-flex items-center gap-1 font-semibold text-[#2563eb] dark:text-[#60a5fa] hover:underline"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      전체 건물 보기
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </MotionConfig>
  );
};
