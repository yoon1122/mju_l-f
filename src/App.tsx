import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  X,
  EyeOff,
  Eye,
  RotateCcw,
  Plus,
  Building2,
  PackageSearch,
  CheckCircle2,
  Map as MapIcon,
  BellRing,
  Trees,
  Landmark,
  Compass,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  ALL_BUILDINGS,
  CAMPUS_BUILDINGS,
  CATEGORIES,
  type CampusType,
  type CategoryType,
  type CreateItemPayload,
  type ItemType,
  type LostFoundItem,
  type TrendingKeyword,
  type UpdateItemPayload,
} from './types';
import { TopBar } from './components/TopBar';
import { HeroSection } from './components/HeroSection';
import { ItemCard } from './components/ItemCard';
import { ItemFormModal } from './components/ItemFormModal';
import { ItemDetailModal } from './components/ItemDetailModal';
import { CustodyModal } from './components/CustodyModal';
import { NotificationModal } from './components/NotificationModal';
import { SearchModal } from './components/SearchModal';
import { CampusMapSection } from './components/CampusMapSection';
import { Campus3DMapModal } from './components/map3d/Campus3DMapModal';
import { MobileBottomBar } from './components/MobileBottomBar';
import { AnonymousChatModal } from './components/AnonymousChatModal';
import {
  showBrowserNotificationForItem,
  useCategoryNotifications,
} from './hooks/useCategoryNotifications';
import { useAnonymousChat } from './hooks/useAnonymousChat';

export default function App() {
  const [items, setItems] = useState<LostFoundItem[]>([]);
  const [trendingKeywords, setTrendingKeywords] = useState<TrendingKeyword[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  });

  // Filters
  const [filterCampus, setFilterCampus] = useState<'all' | CampusType>('all');
  const [filterType, setFilterType] = useState<'all' | ItemType>('all');
  const [filterBuilding, setFilterBuilding] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<'all' | CategoryType>('all');
  const [hideResolved, setHideResolved] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [formInitialType, setFormInitialType] = useState<ItemType>('lost');
  const [formInitialCampus, setFormInitialCampus] = useState<CampusType>('자연캠퍼스');
  const [formInitialBuilding, setFormInitialBuilding] = useState<string | undefined>(undefined);
  const [editingItem, setEditingItem] = useState<LostFoundItem | null>(null);
  const [verifiedEditPin, setVerifiedEditPin] = useState<string>('');
  const [selectedItem, setSelectedItem] = useState<LostFoundItem | null>(null);
  const [custodyOpen, setCustodyOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [map3dOpen, setMap3dOpen] = useState(false);
  const [map3dInitialCampus, setMap3dInitialCampus] = useState<CampusType>('자연캠퍼스');
  const [chatOpen, setChatOpen] = useState(false);
  const [chatTargetItem, setChatTargetItem] = useState<LostFoundItem | null>(null);

  // Toast & live category alert banner
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [liveAlertItem, setLiveAlertItem] = useState<LostFoundItem | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const liveAlertTimerRef = useRef<number | null>(null);

  const {
    permission: pushPermission,
    subscribedCategories,
    itemType: subscriptionItemType,
    enabled: subscriptionEnabled,
    hasPushEndpoint,
    saving: savingSubscription,
    statusMessage: subscriptionStatusMessage,
    alerts: matchedAlerts,
    unreadAlertCount,
    saveSubscription,
    unsubscribeAll,
    sendTestPush,
    doesItemMatchSubscription,
    recordMatchedAlert,
    markAllAlertsRead,
    clearAlerts,
  } = useCategoryNotifications();

  const doesMatchRef = useRef(doesItemMatchSubscription);
  const recordAlertRef = useRef(recordMatchedAlert);
  doesMatchRef.current = doesItemMatchSubscription;
  recordAlertRef.current = recordMatchedAlert;

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  }, []);

  const {
    myRooms: chatRooms,
    unreadChatTotal,
    wsConnected,
    refreshMyRooms,
    setActiveRoomId,
    joinItemChat,
    sendMessage,
    markRoomRead,
  } = useAnonymousChat((room, msg) => {
    showToast(`${room.peerLabel}님으로부터 새 익명 채팅: "${msg.text.slice(0, 28)}"`);
  });

  const showLiveAlertBanner = useCallback((item: LostFoundItem) => {
    setLiveAlertItem(item);
    if (liveAlertTimerRef.current) {
      window.clearTimeout(liveAlertTimerRef.current);
    }
    liveAlertTimerRef.current = window.setTimeout(() => {
      setLiveAlertItem(null);
    }, 7000);
  }, []);

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [itemsRes, kwRes] = await Promise.all([
        fetch('/api/items'),
        fetch('/api/keywords'),
      ]);
      if (!itemsRes.ok) {
        throw new Error('분실물 목록을 불러오지 못했습니다.');
      }
      const itemsData = await itemsRes.json();
      setItems(Array.isArray(itemsData.items) ? itemsData.items : []);

      if (kwRes.ok) {
        const kwData = await kwRes.json();
        setTrendingKeywords(Array.isArray(kwData.keywords) ? kwData.keywords : []);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : '서버 연결에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // Real-time Server-Sent Events stream for live feed sync & subscribed category push alerts
  useEffect(() => {
    if (typeof EventSource === 'undefined') return;
    const es = new EventSource('/api/events');

    const handleCreated = (ev: MessageEvent) => {
      try {
        const data = JSON.parse(ev.data) as { item?: LostFoundItem };
        const incoming = data.item;
        if (!incoming) return;

        setItems((prev) => {
          if (prev.some((it) => it.id === incoming.id)) return prev;
          return [incoming, ...prev];
        });

        if (doesMatchRef.current(incoming)) {
          recordAlertRef.current(incoming);
          showLiveAlertBanner(incoming);
          showBrowserNotificationForItem(incoming);
        }
      } catch {
        // Ignore malformed SSE payload
      }
    };

    const handleUpdated = (ev: MessageEvent) => {
      try {
        const data = JSON.parse(ev.data) as { item?: LostFoundItem };
        const updated = data.item;
        if (!updated) return;
        setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
        setSelectedItem((curr) => (curr?.id === updated.id ? updated : curr));
      } catch {
        // Ignore
      }
    };

    const handleDeleted = (ev: MessageEvent) => {
      try {
        const data = JSON.parse(ev.data) as { id?: string };
        if (!data.id) return;
        setItems((prev) => prev.filter((it) => it.id !== data.id));
        setSelectedItem((curr) => (curr?.id === data.id ? null : curr));
      } catch {
        // Ignore
      }
    };

    es.addEventListener('item:created', handleCreated as EventListener);
    es.addEventListener('item:viewed', handleUpdated as EventListener);
    es.addEventListener('item:updated', handleUpdated as EventListener);
    es.addEventListener('item:resolved', handleUpdated as EventListener);
    es.addEventListener('item:deleted', handleDeleted as EventListener);

    return () => {
      es.close();
    };
  }, [showLiveAlertBanner]);

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      try {
        localStorage.setItem('mju-lost-found-theme', next ? 'dark' : 'light');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const recordSearchKeyword = async (raw: string) => {
    const trimmed = raw.trim();
    if (trimmed.length < 2 || trimmed.length > 24) return;
    try {
      const res = await fetch('/api/keywords', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keyword: trimmed }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.keywords)) {
          setTrendingKeywords(data.keywords);
        }
      }
    } catch {
      // Non-blocking
    }
  };

  const handleSubmitSearch = (keyword: string) => {
    setSearchQuery(keyword);
    if (keyword.trim().length >= 2) {
      recordSearchKeyword(keyword);
    }
  };

  const handleOpenCreate = (
    initialType: ItemType = 'lost',
    initialBuilding?: string,
    initialCampus?: CampusType
  ) => {
    setFormMode('create');
    setFormInitialType(initialType);
    setFormInitialCampus(
      initialCampus ?? (filterCampus !== 'all' ? filterCampus : '자연캠퍼스')
    );
    setFormInitialBuilding(initialBuilding);
    setEditingItem(null);
    setVerifiedEditPin('');
    setFormOpen(true);
  };

  const handleOpen3DMap = (campus?: CampusType) => {
    setMap3dInitialCampus(
      campus ?? (filterCampus !== 'all' ? filterCampus : '자연캠퍼스')
    );
    setMap3dOpen(true);
  };

  const handleCreateItem = async (payload: CreateItemPayload) => {
    const res = await fetch('/api/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || '게시글 등록에 실패했습니다.');
    }
    setItems((prev) => (prev.some((it) => it.id === data.item.id) ? prev : [data.item, ...prev]));
    showToast('게시글이 등록되었습니다.');
  };

  const handleUpdateItem = async (id: string, payload: UpdateItemPayload) => {
    const res = await fetch(`/api/items/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || '게시글 수정에 실패했습니다.');
    }
    setItems((prev) => prev.map((it) => (it.id === id ? data.item : it)));
    setSelectedItem(data.item);
    showToast('게시글이 수정되었습니다.');
  };

  const handleResolveItem = async (id: string, pin: string, action: 'resolve' | 'reopen') => {
    const res = await fetch(`/api/items/${id}/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin, action }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || '상태 변경에 실패했습니다.');
    }
    setItems((prev) => prev.map((it) => (it.id === id ? data.item : it)));
    setSelectedItem(data.item);
    showToast(action === 'resolve' ? '해결완료 처리되었습니다.' : '진행중으로 변경되었습니다.');
  };

  const handleDeleteItem = async (id: string, pin: string) => {
    const res = await fetch(`/api/items/${id}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || '게시글 삭제에 실패했습니다.');
    }
    setItems((prev) => prev.filter((it) => it.id !== id));
    setSelectedItem(null);
    showToast('게시글이 삭제되었습니다.');
  };

  const handleVerifyAndEdit = async (item: LostFoundItem, pin: string) => {
    const res = await fetch(`/api/items/${item.id}/verify-pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || '비밀번호가 일치하지 않습니다.');
    }
    setSelectedItem(null);
    setEditingItem(item);
    setVerifiedEditPin(pin);
    setFormMode('edit');
    setFormOpen(true);
  };

  const handleSelectItem = useCallback(async (item: LostFoundItem) => {
    const optimisticItem: LostFoundItem = {
      ...item,
      viewCount: (item.viewCount ?? 0) + 1,
    };
    setSelectedItem(optimisticItem);
    setItems((prev) => prev.map((it) => (it.id === item.id ? optimisticItem : it)));

    try {
      const res = await fetch(`/api/items/${item.id}/view`, {
        method: 'POST',
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.item) {
        setItems((prev) => prev.map((it) => (it.id === data.item.id ? data.item : it)));
        setSelectedItem((curr) => (curr?.id === data.item.id ? data.item : curr));
      }
    } catch {
      // Non-blocking fallback keeps UI responsive
    }
  }, []);

  const itemsRef = useRef<LostFoundItem[]>(items);
  itemsRef.current = items;

  // Open item if user clicked a browser notification or opened a deep-link (?item=...)
  useEffect(() => {
    const openById = (itemId: string) => {
      const found = itemsRef.current.find((entry) => entry.id === itemId);
      if (found) {
        handleSelectItem(found);
      }
    };

    const handleCustomOpen = (ev: Event) => {
      const customEv = ev as CustomEvent<{ itemId?: string }>;
      if (customEv.detail?.itemId) {
        openById(customEv.detail.itemId);
      }
    };

    const handleSwMessage = (ev: MessageEvent) => {
      if (ev.data?.type === 'MJU_NOTIFICATION_CLICK' && typeof ev.data.itemId === 'string') {
        openById(ev.data.itemId);
      }
    };

    window.addEventListener('mju-open-item', handleCustomOpen);
    navigator.serviceWorker?.addEventListener('message', handleSwMessage);
    return () => {
      window.removeEventListener('mju-open-item', handleCustomOpen);
      navigator.serviceWorker?.removeEventListener('message', handleSwMessage);
    };
  }, [handleSelectItem]);

  useEffect(() => {
    if (loading || items.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const targetId = params.get('item');
    if (!targetId) return;
    const found = items.find((entry) => entry.id === targetId);
    if (found) {
      handleSelectItem(found);
      params.delete('item');
      const nextUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}`;
      window.history.replaceState({}, '', nextUrl);
    }
  }, [loading, items, handleSelectItem]);

  const resetAllFilters = () => {
    setFilterCampus('all');
    setFilterType('all');
    setFilterBuilding('all');
    setFilterCategory('all');
    setHideResolved(false);
    setSearchQuery('');
  };

  const handleSelectCampusFilter = (nextCampus: 'all' | CampusType) => {
    setFilterCampus(nextCampus);
    if (
      nextCampus !== 'all' &&
      filterBuilding !== 'all' &&
      !CAMPUS_BUILDINGS[nextCampus].includes(filterBuilding)
    ) {
      setFilterBuilding('all');
    }
  };

  const campusCounts = useMemo(() => {
    const natural = items.filter((i) => i.campus === '자연캠퍼스').length;
    const humanities = items.filter((i) => i.campus === '인문캠퍼스').length;
    return {
      all: items.length,
      자연캠퍼스: natural,
      인문캠퍼스: humanities,
    };
  }, [items]);

  const counts = useMemo(() => {
    const scoped =
      filterCampus === 'all'
        ? items
        : items.filter((i) => i.campus === filterCampus);
    const total = scoped.length;
    const found = scoped.filter((i) => i.type === 'found').length;
    const lost = scoped.filter((i) => i.type === 'lost').length;
    const active = items.filter((i) => i.status === 'active').length;
    const resolved = scoped.filter((i) => i.status === 'resolved').length;
    return { total, found, lost, active, resolved };
  }, [items, filterCampus]);

  const mapItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (filterType !== 'all' && item.type !== filterType) return false;
      if (filterCategory !== 'all' && item.category !== filterCategory) return false;
      if (hideResolved && item.status === 'resolved') return false;
      if (q) {
        const haystack = [
          item.title,
          item.description,
          item.campus,
          item.building,
          item.detailLocation,
          item.category,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [items, filterType, filterCategory, hideResolved, searchQuery]);

  const filteredItems = useMemo(() => {
    return mapItems.filter((item) => {
      if (filterCampus !== 'all' && item.campus !== filterCampus) return false;
      if (filterBuilding !== 'all' && item.building !== filterBuilding) return false;
      return true;
    });
  }, [mapItems, filterCampus, filterBuilding]);

  const visibleBuildings = useMemo(
    () => (filterCampus === 'all' ? ALL_BUILDINGS : CAMPUS_BUILDINGS[filterCampus]),
    [filterCampus]
  );

  const hasActiveFilters =
    filterCampus !== 'all' ||
    filterType !== 'all' ||
    filterBuilding !== 'all' ||
    filterCategory !== 'all' ||
    hideResolved ||
    searchQuery.trim().length > 0;

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#f8f9ff] dark:bg-[#0b0f19] text-[#0f172a] dark:text-[#f8fafc] transition-colors duration-300">
      <TopBar
        isDark={isDark}
        hasSearchQuery={searchQuery.trim().length > 0}
        onToggleTheme={toggleTheme}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenNotifications={() => {
          markAllAlertsRead();
          setNotificationsOpen(true);
        }}
        onOpenChats={() => {
          setChatTargetItem(null);
          setChatOpen(true);
        }}
        onResetHome={resetAllFilters}
        activeNoticeCount={counts.active}
        subscribedCategoryCount={subscriptionEnabled ? subscribedCategories.length : 0}
        unreadAlertCount={unreadAlertCount}
        unreadChatCount={unreadChatTotal}
      />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-7 pb-24 md:pb-16 space-y-5 sm:space-y-6">
        {/* Hero Action Card */}
        <HeroSection
          onRegisterLost={() => handleOpenCreate('lost')}
          onRegisterFound={() => handleOpenCreate('found')}
        />

        {/* Active Search Filter Bar (only visible when user searched via top search icon) */}
        {searchQuery.trim().length > 0 && (
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-[#e8f0fe] dark:bg-[#131b2e] border border-[#2563eb]/25 dark:border-[#334155]">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#003876] dark:text-[#60a5fa] truncate"
            >
              <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">검색어: &lsquo;{searchQuery.trim()}&rsquo;</span>
            </button>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="검색어 초기화"
              className="inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-lg bg-white dark:bg-[#1e293b] text-xs font-semibold text-[#0f172a] dark:text-[#f8fafc] border border-[#e2e8f0] dark:border-[#334155] shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              해제
            </button>
          </div>
        )}

        {/* 4.4 Segmented Tabs & Horizontal Building / Category Filter Chips */}
        <section aria-label="필터 및 구분" className="space-y-3">
          {/* Campus Selector Bar (Editorial Underline Tabs with Campus Identity) */}
          <div className="border-b border-[#e2e8f0] dark:border-[#334155]/90">
            <div
              role="tablist"
              aria-label="캠퍼스 선택"
              className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar -mb-px"
            >
              {(
                [
                  {
                    id: 'all',
                    label: '전체 캠퍼스',
                    region: null,
                    count: campusCounts.all,
                    icon: Compass,
                    activeText: 'text-[#003876] dark:text-[#60a5fa]',
                    dotColor: 'bg-[#003876] dark:bg-[#60a5fa]',
                    badgeActive: 'bg-[#003876]/10 text-[#003876] dark:bg-[#60a5fa]/15 dark:text-[#93c5fd]',
                    barColor: 'bg-[#003876] dark:bg-[#60a5fa]',
                  },
                  {
                    id: '자연캠퍼스',
                    label: '자연캠퍼스',
                    region: '용인',
                    count: campusCounts['자연캠퍼스'],
                    icon: Trees,
                    activeText: 'text-[#0f766e] dark:text-[#34d399]',
                    dotColor: 'bg-[#10b981]',
                    badgeActive: 'bg-emerald-500/15 text-[#0f766e] dark:text-[#34d399]',
                    barColor: 'bg-[#0f766e] dark:bg-[#34d399]',
                  },
                  {
                    id: '인문캠퍼스',
                    label: '인문캠퍼스',
                    region: '서울',
                    count: campusCounts['인문캠퍼스'],
                    icon: Landmark,
                    activeText: 'text-[#4338ca] dark:text-[#818cf8]',
                    dotColor: 'bg-[#6366f1]',
                    badgeActive: 'bg-indigo-500/15 text-[#4338ca] dark:text-[#a5b4fc]',
                    barColor: 'bg-[#4338ca] dark:bg-[#818cf8]',
                  },
                ] as const
              ).map((c) => {
                const active = filterCampus === c.id;
                const Icon = c.icon;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleSelectCampusFilter(c.id)}
                    className={`relative inline-flex items-center gap-1.5 sm:gap-2 min-h-[44px] px-3 sm:px-4 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? c.activeText
                        : 'text-[#64748b] dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-[#e2e8f0]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{c.label}</span>
                    {c.region && (
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${
                          active
                            ? c.badgeActive
                            : 'bg-slate-100 dark:bg-slate-800/80 text-[#64748b] dark:text-[#94a3b8]'
                        }`}
                      >
                        {c.region}
                      </span>
                    )}
                    <span
                      className={`text-[11px] font-extrabold tabular-nums ${
                        active ? '' : 'text-[#94a3b8] dark:text-[#64748b]'
                      }`}
                    >
                      {c.count}
                    </span>
                    {active && (
                      <motion.span
                        layoutId="feed-campus-underline"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className={`absolute inset-x-2 bottom-0 h-[2.5px] rounded-full ${c.barColor}`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 1: Segmented Control + Quick Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="grid grid-cols-3 sm:inline-grid p-1 rounded-2xl bg-white dark:bg-[#131b2e] border border-[#e2e8f0] dark:border-[#334155]">
              {(
                [
                  { id: 'all', label: '전체', count: counts.total },
                  { id: 'lost', label: '분실했어요', count: counts.lost },
                  { id: 'found', label: '주웠어요', count: counts.found },
                ] as const
              ).map((tab) => {
                const active = filterType === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterType(tab.id)}
                    className={`min-h-[42px] px-3 sm:px-5 rounded-xl text-xs sm:text-sm font-bold tabular-nums whitespace-nowrap transition-all ${
                      active
                        ? 'bg-[#003876] dark:bg-[#2563eb] text-white shadow-xs'
                        : 'text-[#64748b] dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-white'
                    }`}
                  >
                    {tab.label} ({tab.count})
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setHideResolved((prev) => !prev)}
                aria-pressed={hideResolved}
                className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border text-xs font-semibold whitespace-nowrap transition-all ${
                  hideResolved
                    ? 'bg-[#003876] dark:bg-[#2563eb] text-white border-transparent'
                    : 'bg-white dark:bg-[#131b2e] text-[#64748b] dark:text-[#94a3b8] border-[#e2e8f0] dark:border-[#334155] hover:border-[#2563eb]'
                }`}
              >
                {hideResolved ? (
                  <EyeOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>해결완료 숨기기</span>
              </button>

              <button
                type="button"
                onClick={() => setCustodyOpen(true)}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-[#131b2e] border border-[#e2e8f0] dark:border-[#334155] hover:border-[#2563eb] text-xs font-semibold text-[#003876] dark:text-[#60a5fa] whitespace-nowrap transition-colors"
              >
                <Building2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>보관함 안내</span>
              </button>
            </div>
          </div>

          {/* Row 2: Horizontal Scrollable Campus Building Filter Chips */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setFilterBuilding('all')}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-all active:scale-95 ${
                filterBuilding === 'all'
                  ? 'bg-[#003876] dark:bg-[#2563eb] text-white border-transparent'
                  : 'bg-white dark:bg-[#131b2e] text-[#64748b] dark:text-[#94a3b8] border-[#e2e8f0] dark:border-[#334155] hover:border-[#2563eb]'
              }`}
            >
              전체 건물
            </button>

            {visibleBuildings.map((b) => {
              const active = filterBuilding === b;
              const shortLabel = b.split(' (')[0];
              return (
                <button
                  key={b}
                  type="button"
                  onClick={() => setFilterBuilding(active ? 'all' : b)}
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-all active:scale-95 ${
                    active
                      ? 'bg-[#003876] dark:bg-[#2563eb] text-white border-transparent'
                      : 'bg-white dark:bg-[#131b2e] text-[#64748b] dark:text-[#94a3b8] border-[#e2e8f0] dark:border-[#334155] hover:border-[#2563eb]'
                  }`}
                >
                  {shortLabel}
                </button>
              );
            })}
          </div>

          {/* Row 3: Horizontal Scrollable Category Filter Chips */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              <span className="text-xs font-semibold text-[#64748b] dark:text-[#94a3b8] whitespace-nowrap shrink-0 pr-0.5">
                분류:
              </span>
              <button
                type="button"
                onClick={() => setFilterCategory('all')}
                className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-all active:scale-95 ${
                  filterCategory === 'all'
                    ? 'bg-[#e8f0fe] dark:bg-[#2563eb] text-[#003876] dark:text-white border-[#003876]/25 dark:border-transparent'
                    : 'bg-white dark:bg-[#131b2e] text-[#64748b] dark:text-[#94a3b8] border-[#e2e8f0] dark:border-[#334155] hover:border-[#2563eb]'
                }`}
              >
                전체
              </button>

              {CATEGORIES.map((cat) => {
                const active = filterCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFilterCategory(active ? 'all' : cat)}
                    className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-all active:scale-95 ${
                      active
                        ? 'bg-[#003876] dark:bg-[#2563eb] text-white border-transparent'
                        : 'bg-white dark:bg-[#131b2e] text-[#64748b] dark:text-[#94a3b8] border-[#e2e8f0] dark:border-[#334155] hover:border-[#2563eb]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  markAllAlertsRead();
                  setNotificationsOpen(true);
                }}
                className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                  subscriptionEnabled && subscribedCategories.length > 0
                    ? 'bg-[#e8f0fe] dark:bg-[#1e293b] text-[#003876] dark:text-[#60a5fa] border-[#2563eb]/30 dark:border-[#3b82f6]/40'
                    : 'bg-white dark:bg-[#131b2e] text-[#475569] dark:text-[#cbd5e1] border-[#e2e8f0] dark:border-[#334155] hover:border-[#2563eb]'
                }`}
              >
                <BellRing className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="tabular-nums">
                  {subscriptionEnabled && subscribedCategories.length > 0
                    ? `알림 구독 (${subscribedCategories.length})`
                    : '카테고리 알림'}
                </span>
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-xl text-xs font-semibold text-[#2563eb] dark:text-[#60a5fa] hover:bg-[#e8f0fe] dark:hover:bg-[#1e293b] whitespace-nowrap shrink-0 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  초기화
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Campus Building Layout Visualization */}
        <CampusMapSection
          items={mapItems}
          selectedCampus={filterCampus}
          selectedBuilding={filterBuilding}
          onSelectBuilding={(building, campus) => {
            if (campus && building !== 'all') {
              setFilterCampus(campus);
            }
            setFilterBuilding(building);
          }}
          onOpen3DMap={(campus) => handleOpen3DMap(campus)}
        />

        {/* Feed Section */}
        <section aria-label="분실물 및 습득물 피드" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-[17px] font-bold text-[#0f172a] dark:text-[#f8fafc] tabular-nums">
              실시간 명지대 피드 <span className="text-sm font-semibold text-[#64748b] dark:text-[#94a3b8]">({filteredItems.length}건)</span>
            </h2>
            <span className="text-xs font-medium text-[#64748b] dark:text-[#94a3b8]">
              최신순
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="rounded-2xl bg-white dark:bg-[#131b2e] border border-[#e2e8f0] dark:border-[#334155] overflow-hidden animate-pulse"
                >
                  <div className="aspect-[4/3] bg-slate-200 dark:bg-slate-800" />
                  <div className="p-5 space-y-3">
                    <div className="h-3.5 w-1/2 bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="h-5 w-3/4 bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="h-4 w-full bg-slate-200 dark:bg-slate-800 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : loadError ? (
            <div className="rounded-2xl bg-white dark:bg-[#131b2e] border border-[#e2e8f0] dark:border-[#334155] p-10 text-center space-y-4">
              <p className="text-base font-bold text-[#ef4444]">{loadError}</p>
              <button
                type="button"
                onClick={fetchAllData}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#003876] dark:bg-[#2563eb] text-white text-sm font-semibold"
              >
                다시 시도하기
              </button>
            </div>
          ) : filteredItems.length === 0 ? (
            /* 4.5 Empty State UI */
            <div className="rounded-2xl bg-white dark:bg-[#131b2e] border border-[#e2e8f0] dark:border-[#334155] px-6 py-14 text-center space-y-5">
              <div className="w-16 h-16 mx-auto rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[#003876] dark:text-[#60a5fa]">
                <PackageSearch className="w-8 h-8" aria-hidden="true" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h3 className="text-lg font-bold text-[#0f172a] dark:text-[#f8fafc]">
                  현재 등록된 분실/습득물이 없어요
                </h3>
                <p className="text-sm text-[#64748b] dark:text-[#94a3b8] leading-relaxed">
                  선택하신 필터나 검색어에 해당하는 게시글이 없습니다. 첫 분실·습득물을 등록하거나 필터를 초기화해 보세요.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleOpenCreate(filterType === 'found' ? 'found' : 'lost')}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#003876] hover:bg-[#0056b3] dark:bg-[#2563eb] dark:hover:bg-[#3b82f6] text-white text-sm font-bold active:scale-[0.98] transition-all"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  지금 첫 분실/습득물 등록하기
                </button>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-xl border border-[#e2e8f0] dark:border-[#334155] text-sm font-semibold text-[#0f172a] dark:text-[#f8fafc] hover:bg-[#f1f4f9] dark:hover:bg-[#1e293b] active:scale-[0.98] transition-all"
                  >
                    선택한 필터 전체 초기화
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredItems.map((item) => (
                <ItemCard key={item.id} item={item} onSelect={handleSelectItem} />
              ))}
            </div>
          )}
        </section>

        {/* Custody Tip Banner */}
        <button
          type="button"
          onClick={() => setCustodyOpen(true)}
          className="w-full text-left rounded-2xl bg-[#f1f4f9] dark:bg-[#131b2e] border border-[#e2e8f0] dark:border-[#334155] hover:border-[#2563eb] p-4 sm:p-5 flex items-start gap-3.5 transition-colors"
        >
          <div className="w-9 h-9 rounded-xl bg-white dark:bg-[#1e293b] border border-[#e2e8f0] dark:border-[#334155] flex items-center justify-center text-[#003876] dark:text-[#60a5fa] shrink-0">
            <Building2 className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold text-[#0f172a] dark:text-[#f8fafc]">
              명지대 분실물 보관 안내
            </p>
            <p className="text-xs sm:text-sm text-[#64748b] dark:text-[#94a3b8] leading-relaxed">
              학생증이나 신분증, 귀중품을 습득하셨다면 가까운 건물 경비실 또는 학생지원팀으로 인계해 주시면 더 빠르게 주인을 찾을 수 있습니다.
            </p>
          </div>
        </button>
      </main>

      <footer className="hidden md:block border-t border-[#e2e8f0] dark:border-[#334155]/70 bg-white dark:bg-[#0b0f19]">
        <div className="max-w-5xl mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#64748b] dark:text-[#94a3b8]">
          <p>명지대 분실물 · 명지대학교 자연 · 인문캠퍼스 통합 유실물 플랫폼</p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setCustodyOpen(true)}
              className="hover:text-[#003876] dark:hover:text-white transition-colors"
            >
              교내 유실물 보관함 안내
            </button>
            <button
              type="button"
              onClick={() => handleOpenCreate('lost')}
              className="hover:text-[#003876] dark:hover:text-white transition-colors"
            >
              분실물 등록
            </button>
          </div>
        </div>
      </footer>

      {/* 4.6 Mobile Bottom Tab Bar */}
      <MobileBottomBar
        activeType={filterType}
        isMapOpen={map3dOpen}
        onSelectType={setFilterType}
        onOpenCreate={() => handleOpenCreate('lost')}
        onOpenMap={() => handleOpen3DMap()}
      />

      {/* 4.6 Floating Action Dock (Desktop / Tablet): 글쓰기 + 지도 */}
      <div className="hidden md:flex fixed bottom-7 right-7 z-30 items-center gap-2.5">
        <button
          type="button"
          onClick={() => handleOpenCreate('lost')}
          className="inline-flex items-center gap-2 h-12 px-5 rounded-full bg-[#003876] hover:bg-[#0056b3] dark:bg-[#2563eb] dark:hover:bg-[#3b82f6] text-white text-sm font-bold shadow-lg shadow-blue-900/30 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>글쓰기</span>
        </button>

        <button
          type="button"
          onClick={() => handleOpen3DMap()}
          className="inline-flex items-center gap-2 h-12 px-5 rounded-full bg-white hover:bg-[#f1f4f9] dark:bg-[#131b2e] dark:hover:bg-[#1e293b] text-[#003876] dark:text-[#60a5fa] border border-[#cbd5e1] dark:border-[#334155] text-sm font-bold shadow-lg active:scale-95 transition-all"
        >
          <MapIcon className="w-4 h-4" aria-hidden="true" />
          <span>지도</span>
        </button>
      </div>

      {/* 3D Campus Map Modal */}
      <Campus3DMapModal
        isOpen={map3dOpen}
        isDark={isDark}
        items={items}
        initialCampus={map3dInitialCampus}
        initialSelectedBuilding={filterBuilding}
        onClose={() => setMap3dOpen(false)}
        onSelectItem={handleSelectItem}
        onApplyBuildingFilter={(b, campus) => {
          setFilterCampus(campus);
          setFilterBuilding(b);
        }}
        onCreateAtBuilding={(b, campus) => handleOpenCreate('lost', b, campus)}
      />

      {/* Modals */}
      <ItemFormModal
        isOpen={formOpen}
        mode={formMode}
        initialType={formInitialType}
        initialCampus={formInitialCampus}
        initialBuilding={formInitialBuilding}
        editingItem={editingItem}
        verifiedPin={verifiedEditPin}
        onClose={() => setFormOpen(false)}
        onCreate={handleCreateItem}
        onUpdate={handleUpdateItem}
      />

      <ItemDetailModal
        item={selectedItem}
        allItems={items}
        onClose={() => setSelectedItem(null)}
        onResolve={handleResolveItem}
        onDelete={handleDeleteItem}
        onVerifyAndEdit={handleVerifyAndEdit}
        onSelectItem={handleSelectItem}
        onOpenChat={(item) => {
          setSelectedItem(null);
          setChatTargetItem(item);
          setChatOpen(true);
        }}
      />

      <AnonymousChatModal
        isOpen={chatOpen}
        targetItem={chatTargetItem}
        myRooms={chatRooms}
        wsConnected={wsConnected}
        onClose={() => {
          setChatOpen(false);
          setChatTargetItem(null);
        }}
        onSetActiveRoomId={setActiveRoomId}
        onJoinItemChat={joinItemChat}
        onSendMessage={sendMessage}
        onMarkRoomRead={markRoomRead}
        onRefreshRooms={refreshMyRooms}
      />

      <CustodyModal
        isOpen={custodyOpen}
        initialCampus={filterCampus}
        onClose={() => setCustodyOpen(false)}
      />

      <NotificationModal
        isOpen={notificationsOpen}
        items={items}
        onClose={() => setNotificationsOpen(false)}
        onSelectItem={handleSelectItem}
        onOpenCustody={() => setCustodyOpen(true)}
        permission={pushPermission}
        subscribedCategories={subscribedCategories}
        subscriptionItemType={subscriptionItemType}
        subscriptionEnabled={subscriptionEnabled}
        hasPushEndpoint={hasPushEndpoint}
        savingSubscription={savingSubscription}
        subscriptionStatusMessage={subscriptionStatusMessage}
        matchedAlerts={matchedAlerts}
        onSaveSubscription={saveSubscription}
        onUnsubscribeAll={unsubscribeAll}
        onSendTestPush={sendTestPush}
        onClearMatchedAlerts={clearAlerts}
      />

      <SearchModal
        isOpen={searchOpen}
        searchQuery={searchQuery}
        matchCount={filteredItems.length}
        trendingKeywords={trendingKeywords}
        onChangeQuery={setSearchQuery}
        onSubmitSearch={handleSubmitSearch}
        onClose={() => setSearchOpen(false)}
      />

      {/* Interactive Live Subscribed Category Alert Banner */}
      {liveAlertItem && (
        <div
          role="alert"
          aria-live="assertive"
          className="fixed top-[72px] right-4 left-4 sm:left-auto sm:max-w-sm z-50 rounded-2xl bg-white dark:bg-[#131b2e] border-2 border-[#2563eb] shadow-2xl p-3.5 flex items-start gap-3"
        >
          <div className="w-9 h-9 rounded-xl bg-[#003876] dark:bg-[#2563eb] text-white flex items-center justify-center shrink-0">
            <BellRing className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold text-[#2563eb] dark:text-[#60a5fa]">
              구독 알림 · {liveAlertItem.category} ({liveAlertItem.type === 'found' ? '습득물' : '분실물'})
            </p>
            <p className="text-sm font-bold text-[#0f172a] dark:text-[#f8fafc] truncate mt-0.5">
              {liveAlertItem.title}
            </p>
            <p className="text-xs text-[#64748b] dark:text-[#94a3b8] truncate">
              {liveAlertItem.campus} · {liveAlertItem.building.split(' (')[0]} · {liveAlertItem.detailLocation}
            </p>
            <div className="flex items-center gap-2 mt-2">
              <button
                type="button"
                onClick={() => {
                  const target = liveAlertItem;
                  setLiveAlertItem(null);
                  handleSelectItem(target);
                }}
                className="min-h-[32px] px-3 rounded-lg bg-[#003876] dark:bg-[#2563eb] text-white text-xs font-bold"
              >
                바로 확인하기
              </button>
              <button
                type="button"
                onClick={() => setLiveAlertItem(null)}
                className="min-h-[32px] px-2.5 rounded-lg text-xs font-semibold text-[#64748b] hover:text-[#0f172a] dark:hover:text-white"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-8 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#003876] dark:bg-[#1e293b] text-white text-sm font-semibold shadow-xl border border-white/10"
        >
          <CheckCircle2 className="w-4 h-4 text-[#10b981] shrink-0" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
