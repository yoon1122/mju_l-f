import React, { useEffect, useState } from 'react';
import {
  X,
  Bell,
  BellRing,
  BellOff,
  Building2,
  HandHeart,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Eye,
  Smartphone,
  Wallet,
  ShoppingBag,
  BookOpen,
  Package,
  Send,
  Check,
  ShieldAlert,
} from 'lucide-react';
import {
  CATEGORIES,
  type CategoryType,
  type LostFoundItem,
  type RealTimeNotificationEntry,
  type SubscriptionTargetType,
} from '../types';
import { formatRelativeTime } from '../utils/format';
import type { BrowserPermissionState } from '../hooks/useCategoryNotifications';

interface NotificationModalProps {
  isOpen: boolean;
  items: LostFoundItem[];
  onClose: () => void;
  onSelectItem: (item: LostFoundItem) => void;
  onOpenCustody: () => void;
  // Push subscription controls
  permission: BrowserPermissionState;
  subscribedCategories: CategoryType[];
  subscriptionItemType: SubscriptionTargetType;
  subscriptionEnabled: boolean;
  hasPushEndpoint: boolean;
  savingSubscription: boolean;
  subscriptionStatusMessage: string | null;
  matchedAlerts: RealTimeNotificationEntry[];
  onSaveSubscription: (
    categories: CategoryType[],
    itemType: SubscriptionTargetType,
    enabled: boolean,
    options?: { requestBrowserPermission?: boolean }
  ) => Promise<unknown>;
  onUnsubscribeAll: () => Promise<void>;
  onSendTestPush: (category?: CategoryType) => Promise<{ ok: boolean; message: string }>;
  onClearMatchedAlerts: () => void;
}

function getCategoryIcon(category: CategoryType) {
  switch (category) {
    case '전자기기':
      return Smartphone;
    case '지갑/카드':
      return Wallet;
    case '의류/잡화':
      return ShoppingBag;
    case '도서/문구':
      return BookOpen;
    default:
      return Package;
  }
}

export const NotificationModal: React.FC<NotificationModalProps> = ({
  isOpen,
  items,
  onClose,
  onSelectItem,
  onOpenCustody,
  permission,
  subscribedCategories,
  subscriptionItemType,
  subscriptionEnabled,
  hasPushEndpoint,
  savingSubscription,
  subscriptionStatusMessage,
  matchedAlerts,
  onSaveSubscription,
  onUnsubscribeAll,
  onSendTestPush,
  onClearMatchedAlerts,
}) => {
  const [draftCategories, setDraftCategories] = useState<CategoryType[]>(subscribedCategories);
  const [draftItemType, setDraftItemType] = useState<SubscriptionTargetType>(subscriptionItemType);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [testingPush, setTestingPush] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setDraftCategories(subscribedCategories);
    setDraftItemType(subscriptionItemType);
    setActionFeedback(null);
  }, [isOpen, subscribedCategories, subscriptionItemType]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const recentItems = items.slice(0, 5);

  const toggleDraftCategory = (category: CategoryType) => {
    setActionFeedback(null);
    setDraftCategories((prev) =>
      prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category]
    );
  };

  const handleSaveClick = async () => {
    setActionFeedback(null);
    if (draftCategories.length === 0) {
      if (subscriptionEnabled) {
        await onUnsubscribeAll();
        setActionFeedback('선택된 카테고리가 없어 알림 구독을 해제했습니다.');
      } else {
        setActionFeedback('알림을 받을 카테고리를 1개 이상 선택해 주세요.');
      }
      return;
    }

    try {
      await onSaveSubscription(draftCategories, draftItemType, true, {
        requestBrowserPermission: true,
      });
    } catch (err) {
      setActionFeedback(err instanceof Error ? err.message : '구독 저장에 실패했습니다.');
    }
  };

  const handleTestClick = async () => {
    setTestingPush(true);
    setActionFeedback(null);
    try {
      const result = await onSendTestPush(draftCategories[0]);
      setActionFeedback(result.message);
    } finally {
      setTestingPush(false);
    }
  };

  const handleUnsubscribeClick = async () => {
    setActionFeedback(null);
    await onUnsubscribeAll();
    setDraftCategories([]);
  };

  const hasUnsavedChanges =
    draftCategories.length !== subscribedCategories.length ||
    draftCategories.some((c) => !subscribedCategories.includes(c)) ||
    draftItemType !== subscriptionItemType;

  const permissionBadge =
    permission === 'granted' && subscriptionEnabled
      ? {
          label: hasPushEndpoint ? '브라우저 푸시 활성' : '알림 허용됨',
          cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
        }
      : permission === 'denied'
        ? {
            label: '브라우저 알림 차단됨',
            cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
          }
        : subscriptionEnabled
          ? {
              label: '구독 중 (권한 확인 필요)',
              cls: 'bg-blue-100 text-[#003876] dark:bg-blue-950/70 dark:text-blue-300',
            }
          : {
              label: '구독 안 함',
              cls: 'bg-slate-100 text-[#64748b] dark:bg-slate-800 dark:text-[#94a3b8]',
            };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notification-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[90dvh] flex flex-col bg-white dark:bg-[#131b2e] rounded-t-3xl sm:rounded-2xl border border-[#e2e8f0] dark:border-[#334155] shadow-2xl overflow-hidden">
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 dark:bg-slate-600 rounded-full mx-auto mt-3 shrink-0" />

        <div className="px-5 sm:px-6 py-4 border-b border-[#e2e8f0] dark:border-[#334155] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#003876] dark:text-[#60a5fa]" aria-hidden="true" />
            <h2 id="notification-modal-title" className="text-lg font-bold text-[#0f172a] dark:text-[#f8fafc]">
              캠퍼스 알림 센터
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="알림 센터 닫기"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#64748b] dark:text-[#94a3b8] hover:bg-[#f1f4f9] dark:hover:bg-[#1e293b] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          {/* Category Browser Push Subscription Card */}
          <section
            aria-label="카테고리별 브라우저 푸시 알림 구독"
            className="p-4 sm:p-5 rounded-2xl bg-[#f8f9ff] dark:bg-[#0b111e] border border-[#e2e8f0] dark:border-[#334155] space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#003876] dark:bg-[#2563eb] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <BellRing className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#0f172a] dark:text-[#f8fafc]">
                    카테고리별 새 글 푸시 알림
                  </h3>
                  <p className="text-xs text-[#64748b] dark:text-[#94a3b8] mt-0.5 leading-relaxed">
                    관심 카테고리를 선택하면 새 분실·습득물이 올라올 때 즉시 브라우저 알림을 보내드려요.
                  </p>
                </div>
              </div>
              <span
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 ${permissionBadge.cls}`}
              >
                {permissionBadge.label}
              </span>
            </div>

            {/* Category Multi-Select */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[#475569] dark:text-[#94a3b8]">
                알림 받을 카테고리 선택 (복수 선택 가능)
              </span>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((category) => {
                  const selected = draftCategories.includes(category);
                  const Icon = getCategoryIcon(category);
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => toggleDraftCategory(category)}
                      aria-pressed={selected}
                      className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all active:scale-95 ${
                        selected
                          ? 'bg-[#003876] dark:bg-[#2563eb] text-white border-transparent shadow-xs'
                          : 'bg-white dark:bg-[#131b2e] text-[#475569] dark:text-[#cbd5e1] border-[#e2e8f0] dark:border-[#334155] hover:border-[#2563eb]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{category}</span>
                      {selected && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Target Type Selection */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[#475569] dark:text-[#94a3b8]">
                알림 대상 구분
              </span>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-white dark:bg-[#131b2e] border border-[#e2e8f0] dark:border-[#334155]">
                {(
                  [
                    { id: 'all', label: '전체 (분실·습득)' },
                    { id: 'lost', label: '분실물만' },
                    { id: 'found', label: '습득물만' },
                  ] as const
                ).map((opt) => {
                  const active = draftItemType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setActionFeedback(null);
                        setDraftItemType(opt.id);
                      }}
                      className={`min-h-[36px] px-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                        active
                          ? 'bg-[#e8f0fe] dark:bg-[#2563eb] text-[#003876] dark:text-white'
                          : 'text-[#64748b] dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={savingSubscription}
                onClick={handleSaveClick}
                className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[#003876] hover:bg-[#0056b3] dark:bg-[#2563eb] dark:hover:bg-[#3b82f6] text-white text-xs sm:text-sm font-bold disabled:opacity-60 active:scale-[0.98] transition-all"
              >
                <BellRing className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {savingSubscription
                    ? '저장 중...'
                    : subscriptionEnabled && !hasUnsavedChanges
                      ? '구독 설정 업데이트'
                      : '브라우저 푸시 알림 구독하기'}
                </span>
              </button>

              {subscriptionEnabled && (
                <>
                  <button
                    type="button"
                    disabled={testingPush}
                    onClick={handleTestClick}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#131b2e] border border-[#e2e8f0] dark:border-[#334155] hover:border-[#2563eb] text-xs font-semibold text-[#0f172a] dark:text-[#f8fafc] whitespace-nowrap transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{testingPush ? '전송 중...' : '테스트'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={savingSubscription}
                    onClick={handleUnsubscribeClick}
                    className="inline-flex items-center justify-center gap-1 min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold text-[#dc2626] dark:text-[#f87171] hover:bg-red-50 dark:hover:bg-red-950/30 whitespace-nowrap transition-colors"
                  >
                    <BellOff className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>해제</span>
                  </button>
                </>
              )}
            </div>

            {permission === 'denied' && (
              <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  브라우저 알림 권한이 차단되어 있습니다. 주소창 왼쪽 사이트 설정에서 알림을 &lsquo;허용&rsquo;으로 바꾸면 창이 닫혀 있어도 푸시 알림을 받을 수 있습니다.
                </span>
              </div>
            )}

            {(actionFeedback || subscriptionStatusMessage) && (
              <p className="text-xs font-semibold text-[#003876] dark:text-[#60a5fa]">
                {actionFeedback || subscriptionStatusMessage}
              </p>
            )}
          </section>

          {/* Matched Real-Time Subscription Alerts History */}
          {matchedAlerts.length > 0 && (
            <section aria-label="구독 카테고리 실시간 알림 내역" className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#003876] dark:text-[#60a5fa]">
                  내 구독 카테고리 도착 알림 ({matchedAlerts.length})
                </h3>
                <button
                  type="button"
                  onClick={onClearMatchedAlerts}
                  className="text-[11px] font-semibold text-[#64748b] hover:text-[#0f172a] dark:hover:text-white"
                >
                  내역 비우기
                </button>
              </div>
              <div className="divide-y divide-[#e2e8f0] dark:divide-[#334155]/70 border border-[#2563eb]/25 dark:border-[#334155] rounded-2xl overflow-hidden">
                {matchedAlerts.slice(0, 5).map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectItem(entry.item);
                    }}
                    className="w-full text-left p-3.5 bg-[#e8f0fe]/40 dark:bg-[#131b2e] hover:bg-[#e8f0fe]/70 dark:hover:bg-[#1e293b] transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#003876] dark:text-[#60a5fa] font-bold">
                        <span>{entry.matchedCategory}</span>
                        <span aria-hidden="true">·</span>
                        <span>{entry.item.type === 'found' ? '습득물' : '분실물'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-normal text-[#64748b] dark:text-[#94a3b8] tabular-nums">
                          {formatRelativeTime(entry.receivedAt)}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-[#0f172a] dark:text-[#f8fafc] truncate mt-0.5">
                        {entry.item.title}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#2563eb] dark:text-[#60a5fa] shrink-0" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Official Custody Desks */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenCustody();
            }}
            className="w-full text-left p-4 rounded-2xl bg-[#e8f0fe]/70 dark:bg-[#1e293b] border border-[#2563eb]/20 dark:border-[#334155] hover:border-[#2563eb] transition-colors flex items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#003876] dark:bg-[#2563eb] text-white flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#0f172a] dark:text-[#f8fafc]">
                  교내 공식 유실물 보관함 위치 확인
                </p>
                <p className="text-xs text-[#64748b] dark:text-[#94a3b8] mt-0.5">
                  명진당·공학관 경비실·학생복지봉사팀·생활관 연락처 안내
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#64748b] shrink-0" aria-hidden="true" />
          </button>

          {/* Recent Campus News */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold text-[#64748b] dark:text-[#94a3b8]">
              최근 캠퍼스 분실 · 습득 소식
            </h3>

            {recentItems.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#64748b] dark:text-[#94a3b8]">
                최근 등록된 캠퍼스 소식이 없습니다.
              </p>
            ) : (
              <div className="divide-y divide-[#e2e8f0] dark:divide-[#334155]/70 border border-[#e2e8f0] dark:border-[#334155] rounded-2xl overflow-hidden">
                {recentItems.map((item) => {
                  const isResolved = item.status === 'resolved';
                  const isFound = item.type === 'found';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectItem(item);
                      }}
                      className="w-full text-left p-3.5 sm:p-4 bg-white dark:bg-[#131b2e] hover:bg-[#f8f9ff] dark:hover:bg-[#1e293b] transition-colors flex items-start gap-3"
                    >
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          isResolved
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                            : isFound
                              ? 'bg-[#e8f0fe] dark:bg-blue-950/60 text-[#003876] dark:text-[#60a5fa]'
                              : 'bg-red-50 dark:bg-red-950/60 text-[#ef4444] dark:text-red-400'
                        }`}
                      >
                        {isResolved ? (
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        ) : isFound ? (
                          <HandHeart className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <AlertCircle className="w-4 h-4" aria-hidden="true" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-xs text-[#64748b] dark:text-[#94a3b8] tabular-nums">
                          <span className="font-semibold text-[#0f172a] dark:text-[#f8fafc] shrink-0">
                            {isResolved ? '해결완료' : isFound ? '습득물' : '분실물'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{item.campus} {item.building.split(' (')[0]}</span>
                          <span aria-hidden="true">·</span>
                          <span className="shrink-0">{formatRelativeTime(item.createdAt)}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-0.5 shrink-0">
                            <Eye className="w-3 h-3" aria-hidden="true" />
                            {(item.viewCount ?? 0).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-[#0f172a] dark:text-[#f8fafc] truncate mt-0.5">
                          {item.title}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
