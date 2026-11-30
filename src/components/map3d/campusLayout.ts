import type { CampusType } from '../../types';

export type BuildingArchStyle =
  | 'engWing'
  | 'engModern'
  | 'library'
  | 'studentUnion'
  | 'arts'
  | 'science'
  | 'hambak'
  | 'dormitory'
  | 'gymStadium'
  | 'mainGate'
  | 'chapel'
  | 'mainHall'
  | 'bangmokLibrary'
  | 'mccComplex'
  | 'plazaPavilion';

export interface CampusBuildingSpec {
  key: string;
  shortName: string;
  zoneLabel: string;
  description: string;
  x: number;
  z: number;
  rotY: number;
  width: number;
  depth: number;
  height: number;
  style: BuildingArchStyle;
  accentHex: string;
}

export interface CameraPreset {
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export interface RoadSegmentSpec {
  points: Array<[number, number]>;
  width: number;
}

export const NATURAL_CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'overview',
    label: '전체 전경',
    position: [0, 48, 64],
    target: [0, 1.5, 2],
  },
  {
    id: 'gateCentral',
    label: '정문·명진당·회관',
    position: [12, 26, 18],
    target: [9, 2.0, -10],
  },
  {
    id: 'engineering',
    label: '공학관 1~5',
    position: [-20, 34, 46],
    target: [-12, 2.0, 12],
  },
  {
    id: 'dorm',
    label: '생활관 (기숙사)',
    position: [-32, 22, 8],
    target: [-32, 2.5, -18],
  },
  {
    id: 'sportsArts',
    label: '창조관·체육관·운동장',
    position: [30, 25, 20],
    target: [28, 2.0, -6],
  },
];

export const HUMANITIES_CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'overview',
    label: '전체 전경',
    position: [0, 44, 58],
    target: [0, 2.0, 0],
  },
  {
    id: 'southGate',
    label: '정문·방목관·MCC',
    position: [4, 24, 46],
    target: [2, 2.0, 15],
  },
  {
    id: 'centralHall',
    label: '종합관·학생회관',
    position: [-6, 22, 22],
    target: [-3, 2.5, -2],
  },
  {
    id: 'eastAcademic',
    label: '국제관·미래관',
    position: [34, 23, 12],
    target: [18, 2.5, -6],
  },
  {
    id: 'northDorm',
    label: '행정동·인문생활관',
    position: [-14, 24, -2],
    target: [-6, 3.0, -22],
  },
];

// Coordinates derived from Myongji University Natural Sciences Campus official GPS positions (North = -Z, East = +X)
export const CAMPUS_BUILDINGS_3D: CampusBuildingSpec[] = [
  {
    key: '야외 · 정문/셔틀정류장',
    shortName: '정문 · 셔틀정류장',
    zoneLabel: '북측 캠퍼스 입구 (명지로)',
    description: '자연캠퍼스 정문 · 통학/셔틀버스 승강장 및 수위실',
    x: 9,
    z: -31,
    rotY: 0,
    width: 9.5,
    depth: 5.0,
    height: 4.8,
    style: 'mainGate',
    accentHex: '#003876',
  },
  {
    key: '60주년 채플관',
    shortName: '60주년 채플관',
    zoneLabel: '북중앙 채플 · 행정 구역 (Y22)',
    description: '대강당 채플실 · 교목실 · 주요 교내 행정부서 및 행사 홀',
    x: -7,
    z: -22,
    rotY: 0.04,
    width: 9.2,
    depth: 6.0,
    height: 8.0,
    style: 'chapel',
    accentHex: '#003876',
  },
  {
    key: '생활관 (기숙사)',
    shortName: '생활관',
    zoneLabel: '북서측 기숙사 단지',
    description: '명덕관 · 명현관 · 제3학생기숙사(1·4·5·B동) 및 통합 행정실',
    x: -33,
    z: -18,
    rotY: 0.12,
    width: 12.0,
    depth: 7.4,
    height: 9.2,
    style: 'dormitory',
    accentHex: '#003876',
  },
  {
    key: '학생회관',
    shortName: '학생회관',
    zoneLabel: '북중앙 학생복지 구역',
    description: '학생복지봉사팀 유실물센터 · 학생복지관 · 학생식당 · 동아리실',
    x: 4,
    z: -16,
    rotY: 0.05,
    width: 8.6,
    depth: 5.0,
    height: 5.8,
    style: 'studentUnion',
    accentHex: '#2563eb',
  },
  {
    key: '창조예술관',
    shortName: '창조예술관',
    zoneLabel: '북동측 예술 구역',
    description: '창조관 · 예술관 스튜디오 · 디자인 조형 실습실',
    x: 24,
    z: -13,
    rotY: -0.1,
    width: 8.8,
    depth: 5.2,
    height: 6.4,
    style: 'arts',
    accentHex: '#1d4ed8',
  },
  {
    key: '실내체육관 · 운동장',
    shortName: '체육관 · 운동장',
    zoneLabel: '동측 체육 단지',
    description: '실내체육관 · 체육문화관 · 대운동장 트랙 및 잔디구장',
    x: 35,
    z: -3,
    rotY: 0,
    width: 14.5,
    depth: 9.6,
    height: 5.4,
    style: 'gymStadium',
    accentHex: '#059669',
  },
  {
    key: '제1공학관',
    shortName: '제1공학관',
    zoneLabel: '중앙 공학 구역',
    description: '제1공학관 1층 경비안내실 · 셔틀 정류장 및 강의실',
    x: 2,
    z: -7.0,
    rotY: 0.04,
    width: 8.2,
    depth: 4.8,
    height: 7.2,
    style: 'engWing',
    accentHex: '#003876',
  },
  {
    key: '명진당 (도서관)',
    shortName: '명진당',
    zoneLabel: '캠퍼스 중심 광장 (백마상)',
    description: '중앙도서관(Y3) · 1층 종합대출실/데스크 및 명진당 셔틀 정류장',
    x: 17.0,
    z: -1.5,
    rotY: -0.06,
    width: 10.0,
    depth: 6.2,
    height: 8.6,
    style: 'library',
    accentHex: '#003876',
  },
  {
    key: '제5공학관',
    shortName: '제5공학관',
    zoneLabel: '중앙 공학 구역 (Y5)',
    description: '컴퓨터·정보통신·교통공학 강의실 및 실습실',
    x: 4.0,
    z: 3.5,
    rotY: 0.04,
    width: 8.2,
    depth: 4.8,
    height: 7.4,
    style: 'engModern',
    accentHex: '#2563eb',
  },
  {
    key: '제2공학관',
    shortName: '제2공학관',
    zoneLabel: '중앙 서측 공학 구역 (에코바이오관)',
    description: '에코바이오관(Y8) · 화공·바이오 실험실 및 강의실',
    x: -5,
    z: 7,
    rotY: 0.1,
    width: 8.2,
    depth: 4.8,
    height: 6.8,
    style: 'engWing',
    accentHex: '#1e40af',
  },
  {
    key: '차세대과학관',
    shortName: '차세대과학관',
    zoneLabel: '남동측 이학 연구 구역 (Y23)',
    description: '자연과학대학 실험·연구실 및 대형 계단강의실',
    x: 23,
    z: 9.5,
    rotY: -0.1,
    width: 9.2,
    depth: 5.2,
    height: 7.8,
    style: 'science',
    accentHex: '#0284c7',
  },
  {
    key: '함박관',
    shortName: '함박관',
    zoneLabel: '중앙 남측 구역 (Y9)',
    description: '미래교육원 · 계단강의실 및 함박산 연결 보행로',
    x: 12,
    z: 11.5,
    rotY: -0.06,
    width: 8.2,
    depth: 4.8,
    height: 6.2,
    style: 'hambak',
    accentHex: '#0369a1',
  },
  {
    key: '제3공학관',
    shortName: '제3공학관',
    zoneLabel: '남서측 고지대 공학 구역 (Y19)',
    description: '전기·전자공학동 및 제3공학관 셔틀 종점 승강장',
    x: -33,
    z: 25,
    rotY: 0.2,
    width: 9.2,
    depth: 5.4,
    height: 7.0,
    style: 'engWing',
    accentHex: '#1e40af',
  },
  {
    key: '제4공학관',
    shortName: '제4공학관',
    zoneLabel: '남서측 공학 구역 (Y13)',
    description: '토목환경·기계·건축 연계 강의실 및 구조실험동 방면',
    x: -21,
    z: 30,
    rotY: 0.14,
    width: 8.8,
    depth: 5.2,
    height: 7.0,
    style: 'engModern',
    accentHex: '#2563eb',
  },
];

// Seoul Humanities Campus (명지대학교 인문캠퍼스, 거북골로 34 · 남측 정문 = +Z, 북측 언덕 = -Z)
export const HUMANITIES_BUILDINGS_3D: CampusBuildingSpec[] = [
  {
    key: '야외 · 정문/셔틀정류장',
    shortName: '정문 · 버스정류장',
    zoneLabel: '남측 캠퍼스 입구 (거북골로)',
    description: '인문캠퍼스 정문 · 셔틀/시내버스 승강장 및 경비안내실',
    x: 2,
    z: 27,
    rotY: 0,
    width: 9.0,
    depth: 4.5,
    height: 4.6,
    style: 'mainGate',
    accentHex: '#003876',
  },
  {
    key: '방목학술정보관',
    shortName: '방목학술정보관',
    zoneLabel: '남동측 중앙도서관 (S9)',
    description: '종합자료실 · 열람실 · 노트북실 및 1층 통합 안내데스크',
    x: 19.5,
    z: 15.5,
    rotY: -0.18,
    width: 11.2,
    depth: 6.4,
    height: 8.4,
    style: 'bangmokLibrary',
    accentHex: '#003876',
  },
  {
    key: 'MCC관 (복합관)',
    shortName: 'MCC관',
    zoneLabel: '남서측 복합교육관 (S10)',
    description: 'Myongji Campus Complex · 대강당, 강의실, 카페 및 편의시설',
    x: -18,
    z: 17,
    rotY: 0.14,
    width: 11.4,
    depth: 6.6,
    height: 9.2,
    style: 'mccComplex',
    accentHex: '#2563eb',
  },
  {
    key: '야외 · 본관 앞 광장',
    shortName: '본관 앞 광장',
    zoneLabel: '캠퍼스 중앙 광장',
    description: '종합관·방목관·MCC관 사이 야외 휴게 광장 및 벤치 구역',
    x: 2,
    z: 11.5,
    rotY: 0,
    width: 7.4,
    depth: 5.4,
    height: 2.2,
    style: 'plazaPavilion',
    accentHex: '#0284c7',
  },
  {
    key: '종합관 (본관)',
    shortName: '종합관 (본관)',
    zoneLabel: '중앙 메인 홀 (S1)',
    description: '구 본관 · 인문/사회과학/ICT/소프트웨어 강의실 및 1층 경비안내실',
    x: 3,
    z: -2,
    rotY: 0,
    width: 12.6,
    depth: 5.8,
    height: 9.4,
    style: 'mainHall',
    accentHex: '#003876',
  },
  {
    key: '학생회관',
    shortName: '학생회관',
    zoneLabel: '중앙 서측 복지동 (S2)',
    description: '인문학생지원팀 유실물센터 · 학생식당 · 동아리실 (종합관 2층 구름다리 연결)',
    x: -14,
    z: -2,
    rotY: 0.05,
    width: 8.6,
    depth: 5.2,
    height: 6.0,
    style: 'studentUnion',
    accentHex: '#2563eb',
  },
  {
    key: '미래관',
    shortName: '미래관',
    zoneLabel: '동측 교육 연구동 (S3)',
    description: '미래교육원 · 일반강의실 및 학과 사무실',
    x: 19.8,
    z: -1,
    rotY: -0.06,
    width: 8.4,
    depth: 5.0,
    height: 7.0,
    style: 'engModern',
    accentHex: '#1d4ed8',
  },
  {
    key: '국제관 (경상관)',
    shortName: '국제관',
    zoneLabel: '북동측 경영·국제 구역 (S4)',
    description: '구 경상관 · 경영대학 강의실 및 대학원 세미나실',
    x: 20.5,
    z: -15,
    rotY: -0.1,
    width: 9.4,
    depth: 5.4,
    height: 7.8,
    style: 'engWing',
    accentHex: '#1e40af',
  },
  {
    key: '행정동',
    shortName: '행정동',
    zoneLabel: '북서측 행정 구역 (S5)',
    description: '대학 행정부서 · 교학처 · 민원 안내 창구',
    x: -12,
    z: -16,
    rotY: 0.08,
    width: 8.4,
    depth: 5.0,
    height: 6.2,
    style: 'science',
    accentHex: '#0369a1',
  },
  {
    key: '인문생활관 (기숙사)',
    shortName: '인문생활관',
    zoneLabel: '북측 상단 기숙사 (S8)',
    description: '인문캠퍼스 교내 생활관 및 1층 통합 안내·경비데스크',
    x: -3,
    z: -28,
    rotY: 0.02,
    width: 12.2,
    depth: 6.8,
    height: 9.6,
    style: 'dormitory',
    accentHex: '#003876',
  },
];

export const NATURAL_MARU_ROAD_LOOP: Array<[number, number]> = [
  [11.2, -26.5],
  [13.8, -20.5],
  [13.8, -7.2],
  [24.5, -7.2],
  [24.5, 4.2],
  [10.0, 4.2],
  [10.0, -0.5],
  [8.2, -1.8],
  [-3.2, -1.5],
  [-12.5, -0.5],
  [-13.0, 9.5],
  [-23.5, 18.5],
  [-23.5, -13.5],
  [-22.5, -24.5],
  [-7.0, -27.5],
];

export const HUMANITIES_MARU_ROAD_LOOP: Array<[number, number]> = [
  [12.2, 21.5],
  [12.2, 5.0],
  [12.2, -14.0],
  [12.2, -21.5],
  [-3.0, -21.8],
  [-19.5, -21.8],
  [-21.5, -13.0],
  [-21.5, 3.0],
  [-15.0, 5.0],
  [-7.5, 5.0],
  [-7.5, 21.5],
];

export const CAMPUS_ROADS: RoadSegmentSpec[] = [
  // Main North Gate Entrance Spur: 정문 -> 캠퍼스 내부 로터리
  {
    points: [
      [9, -36],
      [11.2, -26.5],
    ],
    width: 2.6,
  },
  // Main Campus Perimeter Road Loop (Maru walks strictly along this paved loop)
  {
    points: [...NATURAL_MARU_ROAD_LOOP, NATURAL_MARU_ROAD_LOOP[0]],
    width: 2.3,
  },
  // South-West Hill Shuttle Spur: 제3공학관 · 제4공학관
  {
    points: [
      [-23.5, 18.5],
      [-25.5, 22.0],
      [-20.5, 25.2],
    ],
    width: 2.2,
  },
  // Hambak & Next-gen Science Connector Spur
  {
    points: [
      [10.0, 4.2],
      [10.0, 6.8],
      [18.5, 6.2],
    ],
    width: 2.0,
  },
];

export const HUMANITIES_ROADS: RoadSegmentSpec[] = [
  // South Gate Entrance Spur -> Front South Axis (stops cleanly before central plaza terrace)
  {
    points: [
      [2, 32],
      [2, 21.5],
      [2, 15.0],
    ],
    width: 2.8,
  },
  // Front South Axis extensions (MCC관 <-> 방목학술정보관)
  {
    points: [
      [-18, 21.5],
      [-7.5, 21.5],
      [12.2, 21.5],
      [19.5, 21.5],
    ],
    width: 2.4,
  },
  // Central Courtyard Boulevard east extension to 미래관
  {
    points: [
      [12.2, 5.0],
      [19.5, 5.0],
    ],
    width: 2.3,
  },
  // Main Humanities Campus Paved Road Loop (Maru walks strictly along this paved loop)
  {
    points: [...HUMANITIES_MARU_ROAD_LOOP, HUMANITIES_MARU_ROAD_LOOP[0]],
    width: 2.3,
  },
];

export const CAMERA_PRESETS = NATURAL_CAMERA_PRESETS;

export interface Campus3DConfig {
  campus: CampusType;
  specs: CampusBuildingSpec[];
  roads: RoadSegmentSpec[];
  presets: CameraPreset[];
}

export function getCampus3DConfig(campus: CampusType): Campus3DConfig {
  if (campus === '인문캠퍼스') {
    return {
      campus: '인문캠퍼스',
      specs: HUMANITIES_BUILDINGS_3D,
      roads: HUMANITIES_ROADS,
      presets: HUMANITIES_CAMERA_PRESETS,
    };
  }
  return {
    campus: '자연캠퍼스',
    specs: CAMPUS_BUILDINGS_3D,
    roads: CAMPUS_ROADS,
    presets: NATURAL_CAMERA_PRESETS,
  };
}
