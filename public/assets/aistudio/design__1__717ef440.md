# DESIGN.md: 명지대 분실물 (Myongji Lost & Found) 디자인 시스템

## 1. 개요 및 디자인 철학 (Design Philosophy)

* **서비스 명칭:** 명지대 분실물 (Myongji Campus Lost & Found)
* **목적:** 대학 캠퍼스 내에서 파편화된 분실/습득 채널(에브리타임, 단톡방, 경비실)을 단일화하고, 1분 안에 직관적으로 물품을 등록 및 조회하여 회수할 수 있는 신뢰성 높은 모바일 퍼스트 웹앱.
* **디자인 키워드:** 
  - **Academic & Trustworthy:** 명지대학교 공식 UI 아이덴티티와 정체성 계승
  - **Mobile-First & High Accessibility:** 한 손 조작 편의성, 직관적인 탭/필터 구조
  - **Dual Mode (Light / Dark):** 시스템(`prefers-color-scheme`) 연동 및 부드러운 전환 모션

---

## 2. 브랜드 컬러 시스템 (Color Palette)

명지대학교 공식 상징색인 **명지 블루(Myongji Blue)**를 중심 Primary 컬러로 채택하고, 가독성과 대비비를 극대화한 기능적 컬러 팔레트를 구성합니다.

### 2.1 Primary & Accent Colors
| 역할 (Role) | 컬러명 (Token) | HEX 코드 | 설명 및 용도 |
| :--- | :--- | :--- | :--- |
| **Primary (명지 블루)** | `color-primary` | `#003876` | 명지대 공식 UI 메인 컬러, 헤더 포인트, CTA 버튼 |
| **Primary Variant / Light** | `color-primary-variant`| `#0056b3` | 그라데이션 하이라이트, 액티브 상태, 서브 뱃지 |
| **Primary Container** | `color-primary-container` | `#e8f0fe` | 선택된 칩, 소프트 하이라이트 배경 (라이트모드) |
| **Accent / Point** | `color-accent-blue` | `#2563eb` | 실시간 집계 뱃지, 실시간 상태 인디케이터 |
| **Success (해결완료)** | `color-success` | `#10b981` | 상태 완료 태그, 처리 성공 알림 |
| **Warning / Notice** | `color-warning` | `#f59e0b` | 습득 주의 안내, 보관 기한 안내 |
| **Danger / Lost** | `color-danger` | `#ef4444` | 분실했어요 태그, 긴급 알림 뱃지 |

### 2.2 Surface & Background (라이트 / 다크 듀얼 모드)

#### [Light Mode]
* **Page Background (`surface`):** `#f8f9ff` (맑고 시원한 쿨톤 화이트)
* **Card Container Lowest (`surface-container-lowest`):** `#ffffff` (순백색 카드 표면)
* **Card Container Low (`surface-container-low`):** `#f1f4f9` (칩 배경, 서브 블록)
* **Border / Divider:** `#e2e8f0` (섬세하고 절제된 카드 경계선)
* **Text Primary:** `#0f172a` (선명한 슬레이트 네이비)
* **Text Secondary:** `#64748b` (설명, 힌트, 보조 라벨)

#### [Dark Mode]
* **Page Background (`surface-dark`):** `#0b0f19` (깊이감 있는 다크 네이비 블랙)
* **Card Container (`surface-dark-card`):** `#131b2e` (고대비 림 하이라이트가 적용된 표면)
* **Card Container High:** `#1e293b` (인풋창, 서브 박스 배경)
* **Border / Rim Glow:** `#334155` 및 `rgba(255, 255, 255, 0.08)` (은은한 림 하이라이트)
* **Text Primary:** `#f8fafc` (또렷한 가독성의 소프트 화이트)
* **Text Secondary:** `#94a3b8` (다크모드 보조 텍스트)

---

## 3. 타이포그래피 (Typography System)

* **Font Family:** `Plus Jakarta Sans`, `Pretendard`, `-apple-system`, `BlinkMacSystemFont`, `system-ui`, sans-serif
* **기본 텍스트 렌더링:** `-webkit-font-smoothing: antialiased; letter-spacing: -0.015em;`

| 분류 (Level) | 크기 (Font Size) | 두께 (Weight) | 행간 (Line Height) | 사용처 |
| :--- | :--- | :--- | :--- | :--- |
| **Display / Hero** | `22px ~ 24px` | Bold (700) | `1.3` | 상단 히어로 배너 메인 카피 |
| **Heading 1** | `18px ~ 20px` | Bold (700) | `1.4` | 상단 헤더 타이틀, 모달 헤드라인 |
| **Heading 2** | `16px ~ 17px` | SemiBold (600) | `1.4` | 섹션 제목, 피드 카테고리 헤더 |
| **Body Large** | `15px` | Medium (500) | `1.5` | 메인 본문, 검색창 인풋 텍스트 |
| **Body Medium** | `13px ~ 14px` | Regular (400) / SemiBold (600) | `1.5` | 피드 카드 상세 문구, 안내 팁 박스 |
| **Caption / Badge** | `11px ~ 12px` | SemiBold (600) | `1.3` | 상태 뱃지, 건물 칩, 등록 일시 |

---

## 4. 컴포넌트 명세 (Component Guidelines)

### 4.1 상단 내비게이션 바 (Top App Bar)
* **높이:** `60px` 고정, Sticky 포지션 (`backdrop-blur-md`, `z-index: 50`)
* **좌측:** 명지대학교 공식 심볼 엠블럼 (`image.png`) + 볼드한 `명지대 분실물` 타이틀 (터치 시 홈 피드로 이동, `cursor: pointer`)
* **우측 액션 아이콘:**
  1. `검색 (돋보기)`: 터치 시 검색 인풋으로 부드럽게 스크롤 & 오토 포커스
  2. `다크모드 토글 (달/해)`: 시스템 테마 수동 스위칭
  3. `알림 (종)`: 캠퍼스 알림 센터 바텀시트 모달 호출

### 4.2 히어로 배너 (Hero Action Card)
* **배경:** 명지 블루 입체 그라데이션 (`from-[#003876] via-[#004b99] to-[#002855]`)
* **브랜드 요소:** 우측 상단 명지대학교 공식 엠블럼 엠보싱 배지 및 은은한 로고 워터마크
* **액션 버튼 2종:**
  - `[+ 분실물 등록하기]` (화이트 버튼 / 명지 블루 텍스트)
  - `[주운 물건 알리기]` (글래스모피즘 반투명 블루 버튼)

### 4.3 스마트 검색 및 실시간 인기 키워드 (Search & Trending)
* **검색 필드:** 둥근 필 스타일 (`rounded-2xl`), 좌측 돋보기 아이콘, 클리어(X) 버튼
* **실시간 집계 인기 키워드:**
  - 초기 상태: `"검색 기록이 없습니다. 캠퍼스 물품을 검색해 보세요!"`
  - 동적 상태: 사용자가 검색창에 입력한 키워드를 실시간 카운트하여 1~5위 순위 뱃지 칩으로 노출
  - 원클릭 연동: 키워드 칩 탭 시 즉시 해당 검색어로 자동 필터링

### 4.4 카테고리 & 건물 필터 칩 (Filters)
* **구분 탭:** `전체 (0)`, `분실했어요 (0)`, `주웠어요 (0)` 세그먼트 컨트롤러
* **건물 필터:** 명지대학교 자연캠퍼스 실제 건물 반영 (`전체 건물`, `공학관`, `중앙도서관`, `학생회관`, `기숙사` 등) 가로 스크롤 칩
* **카테고리 칩:** `전자기기`, `지갑/카드`, `의류/잡화`, `도서/문구`, `기타`

### 4.5 빈 상태 화면 (Empty State UI)
* **아이콘:** 원형 서피스 컨테이너 내 일러스트레이티브 라인 아이콘 (`rounded-full bg-slate-100 dark:bg-slate-800`)
* **헤드라인:** `"현재 등록된 분실/습득물이 없어요"`
* **상세 설명:** 친절한 안내 카피와 함께 사용자 전환 유도
* **CTA 액션:**
  - `[+ 지금 첫 분실/습득물 등록하기]` (Primary 볼드 버튼)
  - `[선택한 필터 전체 초기화]` (Secondary 라인 버튼)

### 4.6 하단 플로팅 글쓰기 버튼 (FAB) & 탭바
* **FAB (`+ 글쓰기`):** 우측 하단 고정, 명지 블루 솔리드 컬러와 부드러운 엘레베이션 섀도우 (`shadow-lg shadow-blue-900/30`)
* **하단 탭바:** `홈/피드`, `분실물`, `습득물`, `글쓰기` 4개 탭 구조, 활성 탭 인디케이터

---

## 5. 인터랙션 및 애니메이션 (Interactions & Motion)

* **테마 전환 트랜지션 (Theme Transition):**
  - `transition: background-color 0.3s ease, color 0.3s ease, border-color 0.3s ease;`
  - 라이트 ↔ 다크 전환 시 눈부심을 방지하는 부드러운 페이드 모션.
* **마이크로 인터랙션 (Micro-interactions):**
  - 버튼/칩 탭 시 `active:scale-[0.98]` 또는 `active:scale-95` 피드백 적용.
  - 모달/바텀시트 오픈 시 `translate-y-0 opacity-100` 스프링 트랜지션.

---

## 6. 개발 및 컴포넌트 토큰 요약 (Tailwind Token Mapping)

```css
:root {
  --color-primary: #003876;
  --color-primary-variant: #0056b3;
  --color-surface: #f8f9ff;
  --color-surface-card: #ffffff;
  --color-border: #e2e8f0;
  --color-text-main: #0f172a;
  --color-text-sub: #64748b;
  --radius-card: 16px;
  --radius-button: 12px;
}

@media (prefers-color-scheme: dark) {
  :root {
    --color-surface: #0b0f19;
    --color-surface-card: #131b2e;
    --color-border: #334155;
    --color-text-main: #f8fafc;
    --color-text-sub: #94a3b8;
  }
}
```
