import React, { useState } from 'react';
import {
  CheckCircle2,
  Smartphone,
  Wallet,
  ShoppingBag,
  BookOpen,
  Package,
  AlertCircle,
  HandHeart,
  ArrowRight,
  Eye,
} from 'lucide-react';
import type { CategoryType, LostFoundItem } from '../types';
import { formatRelativeTime } from '../utils/format';

interface ItemCardProps {
  item: LostFoundItem;
  onSelect: (item: LostFoundItem) => void;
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

export const ItemCard: React.FC<ItemCardProps> = ({ item, onSelect }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const CategoryIcon = getCategoryIcon(item.category);
  const isResolved = item.status === 'resolved';
  const isFound = item.type === 'found';

  const shortBuilding = item.building.split(' (')[0];

  return (
    <article className="group h-full">
      <button
        type="button"
        onClick={() => onSelect(item)}
        className="w-full h-full text-left flex flex-col overflow-hidden rounded-2xl bg-white dark:bg-[#131b2e] border border-[#e2e8f0] dark:border-[#334155] hover:border-[#2563eb] dark:hover:border-[#3b82f6] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
      >
        <div className="relative w-full aspect-[4/3] overflow-hidden bg-[#f1f4f9] dark:bg-[#1e293b] border-b border-[#e2e8f0] dark:border-[#334155]/70">
          {item.imageUrl && !imgFailed ? (
            <img
              src={item.imageUrl}
              alt={item.title}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
                isResolved ? 'opacity-70 grayscale-[35%]' : ''
              }`}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#f1f4f9] to-[#e2e8f0] dark:from-[#131b2e] dark:to-[#1e293b] text-[#003876] dark:text-[#60a5fa] px-4">
              <div className="w-12 h-12 rounded-xl bg-white/85 dark:bg-[#0b0f19]/60 flex items-center justify-center">
                <CategoryIcon className="w-6 h-6" aria-hidden="true" />
              </div>
              <span className="text-xs font-medium text-[#64748b] dark:text-[#94a3b8]">
                등록된 사진 없음 · {item.category}
              </span>
            </div>
          )}

          {isResolved && (
            <div className="absolute inset-0 bg-[#0b0f19]/55 backdrop-blur-[1px] flex items-center justify-center">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#10b981] text-white text-sm font-bold shadow-sm">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                해결완료
              </span>
            </div>
          )}
        </div>

        <div className="flex-1 flex flex-col justify-between p-4 sm:p-5 gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs flex-wrap">
              {isResolved ? (
                <span className="inline-flex items-center gap-1 font-semibold text-[#10b981]">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {isFound ? '주웠어요 · 해결완료' : '분실했어요 · 해결완료'}
                </span>
              ) : isFound ? (
                <span className="inline-flex items-center gap-1 font-semibold text-[#003876] dark:text-[#60a5fa]">
                  <HandHeart className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  주웠어요 · 진행중
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-semibold text-[#ef4444] dark:text-[#f87171]">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  분실했어요 · 찾는중
                </span>
              )}
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                ·
              </span>
              <span className="text-[#64748b] dark:text-[#94a3b8] font-medium truncate">
                {item.campus} {shortBuilding}
              </span>
            </div>

            <h3 className="text-base font-bold text-[#0f172a] dark:text-[#f8fafc] line-clamp-1 group-hover:text-[#003876] dark:group-hover:text-[#60a5fa] transition-colors">
              {item.title}
            </h3>

            <p className="text-[13px] sm:text-sm text-[#64748b] dark:text-[#94a3b8] line-clamp-2 leading-relaxed">
              {item.detailLocation} — {item.description}
            </p>
          </div>

          <div className="pt-3 border-t border-[#e2e8f0]/70 dark:border-[#334155]/60 flex items-center justify-between gap-2 text-xs text-[#64748b] dark:text-[#94a3b8]">
            <div className="flex items-center gap-1.5 min-w-0 tabular-nums">
              <span className="truncate">{item.category}</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">{formatRelativeTime(item.createdAt)}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>조회 {(item.viewCount ?? 0).toLocaleString()}</span>
              </span>
            </div>
            <span className="inline-flex items-center gap-1 font-semibold text-[#2563eb] dark:text-[#60a5fa] whitespace-nowrap shrink-0">
              상세보기
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </div>
        </div>
      </button>
    </article>
  );
};
