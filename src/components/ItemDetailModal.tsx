import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  MapPin,
  Clock,
  Copy,
  Check,
  ExternalLink,
  CheckCircle2,
  RotateCcw,
  Pencil,
  Trash2,
  AlertCircle,
  Lock,
  HandHeart,
  Package,
  Eye,
  MessageCircle,
  Sparkles,
  ChevronRight,
} from 'lucide-react';
import type { LostFoundItem } from '../types';
import { formatExactDateTime, formatRelativeTime, isHttpUrl } from '../utils/format';

interface ItemDetailModalProps {
  item: LostFoundItem | null;
  allItems?: LostFoundItem[];
  onClose: () => void;
  onResolve: (id: string, pin: string, action: 'resolve' | 'reopen') => Promise<void>;
  onDelete: (id: string, pin: string) => Promise<void>;
  onVerifyAndEdit: (item: LostFoundItem, pin: string) => Promise<void>;
  onOpenChat?: (item: LostFoundItem) => void;
  onSelectItem?: (item: LostFoundItem) => void;
}

type PendingAction = 'resolve' | 'reopen' | 'edit' | 'delete' | null;

export const ItemDetailModal: React.FC<ItemDetailModalProps> = ({
  item,
  allItems = [],
  onClose,
  onResolve,
  onDelete,
  onVerifyAndEdit,
  onOpenChat,
  onSelectItem,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const relatedItems = useMemo(() => {
    if (!item || allItems.length === 0) return [];
    const scored = allItems
      .filter((candidate) => candidate.id !== item.id)
      .map((candidate) => {
        const sameCampus = candidate.campus === item.campus;
        const sameBuilding = sameCampus && candidate.building === item.building;
        const sameCategory = candidate.category === item.category;
        if (!sameBuilding && !sameCategory) {
          return null;
        }
        let score = 0;
        if (sameBuilding && sameCategory) score += 6;
        else if (sameBuilding) score += 3;
        else if (sameCategory) score += 2;

        if (sameCampus) score += 1;
        if (candidate.type !== item.type) score += 2; // lost <-> found match
        if (candidate.status === 'active') score += 1;

        const matchLabel =
          sameBuilding && sameCategory
            ? '같은 건물 · 같은 분류'
            : sameBuilding
              ? '같은 건물'
              : '비슷한 분류';

        return { item: candidate, score, matchLabel };
      })
      .filter((entry): entry is { item: LostFoundItem; score: number; matchLabel: string } =>
        entry !== null
      );

    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return new Date(b.item.createdAt).getTime() - new Date(a.item.createdAt).getTime();
    });

    return scored.slice(0, 4);
  }, [item, allItems]);

  useEffect(() => {
    setImgFailed(false);
    setCopied(false);
    setPendingAction(null);
    setPin('');
    setPinError(null);
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [item?.id]);

  useEffect(() => {
    if (!item) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [item, onClose]);

  if (!item) return null;

  const isResolved = item.status === 'resolved';
  const isFound = item.type === 'found';
  const contactIsUrl = isHttpUrl(item.contactValue);

  const contactLabel =
    item.contactType === 'chat'
      ? '앱 내 익명 채팅'
      : item.contactType === 'openchat'
        ? '카카오톡 오픈채팅'
        : item.contactType === 'phone'
          ? '휴대폰 번호'
          : '카카오톡 ID';

  const handleCopyContact = async () => {
    try {
      await navigator.clipboard.writeText(item.contactValue);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingAction) return;
    setPinError(null);

    if (!/^\d{4}$/.test(pin)) {
      setPinError('숫자 4자리 비밀번호를 입력해 주세요.');
      return;
    }

    setProcessing(true);
    try {
      if (pendingAction === 'resolve') {
        await onResolve(item.id, pin, 'resolve');
        setPendingAction(null);
        setPin('');
      } else if (pendingAction === 'reopen') {
        await onResolve(item.id, pin, 'reopen');
        setPendingAction(null);
        setPin('');
      } else if (pendingAction === 'edit') {
        await onVerifyAndEdit(item, pin);
      } else if (pendingAction === 'delete') {
        await onDelete(item.id, pin);
        onClose();
      }
    } catch (err) {
      setPinError(err instanceof Error ? err.message : '요청을 처리하지 못했습니다.');
    } finally {
      setProcessing(false);
    }
  };

  const actionLabel =
    pendingAction === 'resolve'
      ? '해결완료 처리'
      : pendingAction === 'reopen'
        ? '진행중으로 되돌리기'
        : pendingAction === 'edit'
          ? '수정 화면 열기'
          : '게시글 삭제';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#001b3f]/45 dark:bg-black/70 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-2xl max-h-[92dvh] flex flex-col bg-white dark:bg-[#131b2e] rounded-t-3xl sm:rounded-2xl border border-[#e2e8f0] dark:border-[#334155] shadow-2xl overflow-hidden">
        <div className="sm:hidden w-10 h-1 bg-slate-300 dark:bg-slate-600 rounded-full mx-auto mt-3 shrink-0" />

        <div className="px-5 sm:px-6 py-4 border-b border-[#e2e8f0] dark:border-[#334155] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2 text-xs font-semibold">
            {isResolved ? (
              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                해결완료
              </span>
            ) : isFound ? (
              <span className="inline-flex items-center gap-1 text-[#003876] dark:text-[#60a5fa]">
                <HandHeart className="w-4 h-4" aria-hidden="true" />
                주웠어요 · 진행중
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[#dc2626] dark:text-[#f87171]">
                <AlertCircle className="w-4 h-4" aria-hidden="true" />
                잃어버렸어요 · 찾는중
              </span>
            )}
            <span aria-hidden="true" className="text-slate-400">
              ·
            </span>
            <span className="text-[#434750] dark:text-[#94a3b8] tabular-nums">{item.category}</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="상세 창 닫기"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div ref={scrollContainerRef} className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-6">
          <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
            {item.imageUrl && !imgFailed ? (
              <img
                src={item.imageUrl}
                alt={item.title}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className={`w-full h-full object-cover ${isResolved ? 'opacity-75 grayscale-[30%]' : ''}`}
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-[#434750] dark:text-[#94a3b8]">
                <Package className="w-10 h-10 opacity-60" aria-hidden="true" />
                <span className="text-sm font-medium">등록된 사진이 없습니다</span>
              </div>
            )}

            {isResolved && (
              <div className="absolute inset-0 bg-[#0b111e]/50 flex items-center justify-center">
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold text-base shadow-md">
                  <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                  인계 · 해결완료
                </span>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <h2
              id="detail-modal-title"
              className="text-xl sm:text-2xl font-bold text-[#181c20] dark:text-[#f8fafc] leading-snug"
            >
              {item.title}
            </h2>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#434750] dark:text-[#94a3b8]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#181c20] dark:text-[#e2e8f0]">
                <MapPin className="w-4 h-4 text-[#003876] dark:text-[#60a5fa] shrink-0" aria-hidden="true" />
                {item.campus} · {item.building}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                {formatExactDateTime(item.createdAt)} 등록
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
                조회 {(item.viewCount ?? 0).toLocaleString()}회
              </span>
            </div>

            <div className="pt-2 space-y-2">
              <p className="text-sm font-semibold text-[#003876] dark:text-[#60a5fa]">
                상세 위치: {item.detailLocation}
              </p>
              <p className="text-sm sm:text-base text-[#181c20] dark:text-[#e2e8f0] leading-relaxed whitespace-pre-line">
                {item.description}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#f1f4f9] dark:bg-[#0b111e] border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#434750] dark:text-[#94a3b8]">
                작성자 연락처 ({contactLabel})
              </span>
              {isResolved && item.resolvedAt && (
                <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {formatExactDateTime(item.resolvedAt)} 완료
                </span>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm font-bold text-[#181c20] dark:text-[#f8fafc] break-all">
                {item.contactType === 'chat'
                  ? '1:1 익명 채팅으로 연락 (개인정보 노출 없음)'
                  : item.contactValue}
              </p>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {onOpenChat && (
                  <button
                    type="button"
                    onClick={() => onOpenChat(item)}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg bg-[#003876] hover:bg-[#0b4a94] dark:bg-[#2563eb] dark:hover:bg-[#3b82f6] text-xs font-bold text-white transition-colors active:scale-[0.98]"
                  >
                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>익명 채팅으로 연락하기</span>
                  </button>
                )}

                {item.contactType !== 'chat' && (
                  <button
                    type="button"
                    onClick={handleCopyContact}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#181c20] dark:text-[#f8fafc] hover:border-[#2563eb] transition-colors"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        복사됨
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        연락처 복사
                      </>
                    )}
                  </button>
                )}

                {contactIsUrl && (
                  <a
                    href={item.contactValue}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 hover:border-[#2563eb] text-xs font-bold text-[#003876] dark:text-[#60a5fa] transition-colors"
                  >
                    <span>외부 링크 열기</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Recommended Similar / Same-Building Posts */}
          <section
            aria-label="함께 보면 좋은 게시글"
            className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#003876] dark:text-[#60a5fa] shrink-0" aria-hidden="true" />
                <h3 className="text-sm font-bold text-[#0f172a] dark:text-[#f8fafc]">
                  함께 보면 좋은 게시글
                </h3>
              </div>
              <span className="text-[11px] font-medium text-[#64748b] dark:text-[#94a3b8]">
                같은 건물 · 비슷한 분류 추천
              </span>
            </div>

            {relatedItems.length === 0 ? (
              <p className="px-3.5 py-3 rounded-xl bg-[#f8f9ff] dark:bg-[#0b111e] border border-slate-200 dark:border-slate-800 text-xs text-[#64748b] dark:text-[#94a3b8]">
                동일한 건물이나 비슷한 카테고리의 다른 게시글이 등록되면 이곳에 추천됩니다.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {relatedItems.map(({ item: rec, matchLabel }) => {
                  const recResolved = rec.status === 'resolved';
                  const recFound = rec.type === 'found';
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => onSelectItem?.(rec)}
                      className="group text-left p-3 rounded-xl bg-[#f8f9ff] dark:bg-[#0b111e] border border-slate-200 dark:border-slate-800 hover:border-[#2563eb] transition-colors flex items-center gap-3"
                    >
                      <div className="w-12 h-12 rounded-lg overflow-hidden bg-slate-200/70 dark:bg-slate-800 flex items-center justify-center shrink-0">
                        {rec.imageUrl ? (
                          <img
                            src={rec.imageUrl}
                            alt={rec.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Package className="w-5 h-5 text-[#64748b] dark:text-[#94a3b8]" aria-hidden="true" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-1.5 text-[10px] font-bold">
                          <span
                            className={
                              recResolved
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : recFound
                                  ? 'text-[#003876] dark:text-[#60a5fa]'
                                  : 'text-[#dc2626] dark:text-[#f87171]'
                            }
                          >
                            {recResolved ? '해결완료' : recFound ? '습득' : '분실'}
                          </span>
                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                            ·
                          </span>
                          <span className="text-[#2563eb] dark:text-[#60a5fa] truncate">
                            {matchLabel}
                          </span>
                        </div>

                        <p className="text-xs font-bold text-[#0f172a] dark:text-[#f8fafc] truncate group-hover:text-[#003876] dark:group-hover:text-[#60a5fa] transition-colors">
                          {rec.title}
                        </p>

                        <p className="text-[11px] text-[#64748b] dark:text-[#94a3b8] truncate tabular-nums">
                          {rec.campus} · {rec.building.split(' (')[0]} · {formatRelativeTime(rec.createdAt)}
                        </p>
                      </div>

                      <ChevronRight className="w-4 h-4 text-[#94a3b8] group-hover:text-[#2563eb] shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {pendingAction && (
            <form
              onSubmit={handlePinSubmit}
              className="p-4 rounded-xl bg-white dark:bg-[#0b111e] border border-[#2563eb] dark:border-[#3b82f6] space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#181c20] dark:text-[#f8fafc]">
                  <Lock className="w-4 h-4 text-[#2563eb] dark:text-[#60a5fa]" aria-hidden="true" />
                  {actionLabel} — 비밀번호 확인
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPendingAction(null);
                    setPin('');
                    setPinError(null);
                  }}
                  className="text-xs font-semibold text-[#64748b] hover:text-[#181c20] dark:hover:text-white"
                >
                  취소
                </button>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  autoFocus
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="등록 시 입력한 4자리 숫자"
                  className="flex-1 h-11 px-3.5 rounded-lg bg-[#f1f4f9] dark:bg-[#182234] border border-slate-200 dark:border-slate-700 text-sm text-[#181c20] dark:text-[#f8fafc] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2563eb]"
                />
                <button
                  type="submit"
                  disabled={processing}
                  className={`min-h-[44px] px-5 rounded-lg text-sm font-bold text-white transition-colors disabled:opacity-50 ${
                    pendingAction === 'delete'
                      ? 'bg-[#dc2626] hover:bg-red-700'
                      : 'bg-[#003876] hover:bg-[#0b4a94] dark:bg-[#2563eb] dark:hover:bg-[#3b82f6]'
                  }`}
                >
                  {processing ? '확인 중...' : '확인'}
                </button>
              </div>

              {pinError && (
                <p role="alert" className="text-xs font-semibold text-[#dc2626] dark:text-[#f87171]">
                  {pinError}
                </p>
              )}
            </form>
          )}
        </div>

        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-[#f9f9ff] dark:bg-[#111827] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPendingAction('edit');
                setPin('');
                setPinError(null);
              }}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold text-[#434750] dark:text-[#94a3b8] hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              수정
            </button>
            <button
              type="button"
              onClick={() => {
                setPendingAction('delete');
                setPin('');
                setPinError(null);
              }}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold text-[#dc2626] dark:text-[#f87171] hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              삭제
            </button>
          </div>

          {!isResolved ? (
            <button
              type="button"
              onClick={() => {
                setPendingAction('resolve');
                setPin('');
                setPinError(null);
              }}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold active:scale-[0.98] transition-all"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              해결완료 처리
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setPendingAction('reopen');
                setPin('');
                setPinError(null);
              }}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[#181c20] dark:text-[#f8fafc] text-xs font-bold transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              진행중으로 되돌리기
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
