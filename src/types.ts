export type ItemType = 'found' | 'lost';
export type ItemStatus = 'active' | 'resolved';
export type CampusType = '자연캠퍼스' | '인문캠퍼스';
export type CategoryType = '전자기기' | '지갑/카드' | '의류/잡화' | '도서/문구' | '기타';
export type ContactType = 'chat' | 'openchat' | 'phone' | 'kakao';

export interface LostFoundItem {
  id: string;
  type: ItemType;
  status: ItemStatus;
  title: string;
  category: CategoryType;
  campus: CampusType;
  building: string;
  detailLocation: string;
  description: string;
  contactType: ContactType;
  contactValue: string;
  imageUrl: string | null;
  viewCount: number;
  createdAt: string;
  resolvedAt: string | null;
}

export interface CreateItemPayload {
  type: ItemType;
  title: string;
  category: CategoryType;
  campus: CampusType;
  building: string;
  detailLocation: string;
  description: string;
  contactType: ContactType;
  contactValue: string;
  imageUrl: string | null;
  pin: string;
  authorClientId?: string;
}

export interface UpdateItemPayload {
  title: string;
  category: CategoryType;
  campus: CampusType;
  building: string;
  detailLocation: string;
  description: string;
  contactType: ContactType;
  contactValue: string;
  imageUrl: string | null;
  pin: string;
}

export interface TrendingKeyword {
  keyword: string;
  count: number;
}

export type SubscriptionTargetType = 'all' | 'lost' | 'found';

export interface CategoryNotificationSubscription {
  clientId: string;
  categories: CategoryType[];
  itemType: SubscriptionTargetType;
  enabled: boolean;
  hasPushEndpoint: boolean;
  updatedAt: string;
}

export interface RealTimeNotificationEntry {
  id: string;
  item: LostFoundItem;
  matchedCategory: CategoryType;
  receivedAt: string;
  read: boolean;
}

export type ChatSenderRole = 'author' | 'inquirer';

export interface AnonymousChatMessage {
  id: string;
  roomId: string;
  senderRole: ChatSenderRole;
  senderLabel: string;
  isMine: boolean;
  text: string;
  createdAt: string;
}

export interface AnonymousChatRoom {
  id: string;
  itemId: string;
  itemTitle: string;
  itemType: ItemType;
  itemBuilding: string;
  itemStatus: ItemStatus;
  inquirerNumber: number;
  peerLabel: string;
  myRole: ChatSenderRole;
  unreadCount: number;
  lastMessageText: string | null;
  lastMessageAt: string | null;
  createdAt: string;
  updatedAt: string;
  messages: AnonymousChatMessage[];
}

export interface CustodyDesk {
  id: string;
  campus: CampusType;
  name: string;
  location: string;
  hours: string;
  phone: string;
  notes: string;
}

export const CATEGORIES: CategoryType[] = [
  '전자기기',
  '지갑/카드',
  '의류/잡화',
  '도서/문구',
  '기타',
];

export const CAMPUSES: CampusType[] = ['자연캠퍼스', '인문캠퍼스'];

export const CAMPUS_BUILDINGS: Record<CampusType, string[]> = {
  자연캠퍼스: [
    '제1공학관',
    '제2공학관',
    '제3공학관',
    '제4공학관',
    '제5공학관',
    '명진당 (도서관)',
    '학생회관',
    '60주년 채플관',
    '창조예술관',
    '함박관',
    '차세대과학관',
    '생활관 (기숙사)',
    '실내체육관 · 운동장',
    '야외 · 정문/셔틀정류장',
  ],
  인문캠퍼스: [
    '종합관 (본관)',
    '방목학술정보관',
    'MCC관 (복합관)',
    '학생회관',
    '국제관 (경상관)',
    '미래관',
    '행정동',
    '인문생활관 (기숙사)',
    '야외 · 본관 앞 광장',
    '야외 · 정문/셔틀정류장',
  ],
};

export const ALL_BUILDINGS: string[] = Array.from(
  new Set([...CAMPUS_BUILDINGS['자연캠퍼스'], ...CAMPUS_BUILDINGS['인문캠퍼스']])
);

export const CUSTODY_DESKS: CustodyDesk[] = [
  {
    id: 'nat-student',
    campus: '자연캠퍼스',
    name: '학생복지봉사팀 유실물센터',
    location: '자연캠퍼스 학생회관 2층 학생복지봉사팀',
    hours: '평일 09:00 – 17:30 (점심 12:00 – 13:00)',
    phone: '031-330-6034',
    notes: '지갑, 학생증, 귀중품 등 14일 이상 미수령 물품 통합 보관',
  },
  {
    id: 'nat-lib',
    campus: '자연캠퍼스',
    name: '명진당 중앙도서관 데스크',
    location: '명진당 1층 종합대출실 / 자료열람실 안내데스크',
    hours: '평일 09:00 – 21:00 · 주말 09:00 – 17:00',
    phone: '031-330-6061',
    notes: '열람실·자료실 내 습득된 이어폰, 전공서적, 텀블러 보관',
  },
  {
    id: 'nat-eng',
    campus: '자연캠퍼스',
    name: '공학관 통합 경비실',
    location: '제1공학관 1층 중앙 로비 경비안내실',
    hours: '24시간 상시 운영 (야간·주말 포함)',
    phone: '031-330-6112',
    notes: '강의실 수업 종료 후 습득된 소지품 당일 보관',
  },
  {
    id: 'nat-dorm',
    campus: '자연캠퍼스',
    name: '생활관 (기숙사) 통합 행정실',
    location: '명덕관 1층 생활관 행정실 및 경비데스크',
    hours: '평일 09:00 – 17:30 · 야간 사감실 당직',
    phone: '031-330-6140',
    notes: '생활관 로비, 세탁실, 편의점 주변 습득물 보관',
  },
  {
    id: 'hum-student',
    campus: '인문캠퍼스',
    name: '인문학생지원팀 유실물센터',
    location: '인문캠퍼스 학생회관 1층 인문학생지원팀',
    hours: '평일 09:00 – 17:30 (점심 12:00 – 13:00)',
    phone: '02-300-1431',
    notes: '학생증, 카드, 지갑 등 인문캠퍼스 미수령 습득물 통합 관리',
  },
  {
    id: 'hum-lib',
    campus: '인문캠퍼스',
    name: '방목학술정보관 안내데스크',
    location: '방목학술정보관 1층 통합 안내·대출데스크',
    hours: '평일 09:00 – 21:00 · 주말 09:00 – 17:00',
    phone: '02-300-1700',
    notes: '열람실·노트북실·그룹스터디룸 내 분실 전자기기 및 도서 보관',
  },
  {
    id: 'hum-main',
    campus: '인문캠퍼스',
    name: '종합관 · MCC관 통합 경비안내실',
    location: '종합관(본관) 1층 로비 / MCC관 지하 1층 경비실',
    hours: '24시간 상시 운영 (야간·주말 포함)',
    phone: '02-300-1500',
    notes: '종합관·MCC관·국제관·미래관 강의실 및 복도 습득물 당일 보관',
  },
  {
    id: 'hum-dorm',
    campus: '인문캠퍼스',
    name: '인문생활관 행정실',
    location: '인문생활관 1층 통합 안내데스크',
    hours: '평일 09:00 – 17:30 · 야간 사감실 당직',
    phone: '02-300-1790',
    notes: '인문생활관 로비, 세탁실 및 출입구 주변 습득물 보관',
  },
];
