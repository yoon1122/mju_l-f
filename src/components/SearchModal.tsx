import React, { useEffect, useRef } from 'react';
import { Search, X, ArrowRight } from 'lucide-react';
import type { TrendingKeyword } from '../types';

interface SearchModalProps {
  isOpen: boolean;
  searchQuery: string;
  matchCount: number;
  trendingKeywords: TrendingKeyword[];
  onChangeQuery: (value: string) => void;
  onSubmitSearch: (keyword: string) => void;
  onClose: () => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  searchQuery,
  matchCount,
  trendingKeywords,
  onChangeQuery,
  onSubmitSearch,
  onClose,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 50);

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitSearch(searchQuery);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#001b3f]/45 dark:bg-black/70 backdrop-blur-xs pt-4 sm:pt-16 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="search-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl bg-white dark:bg-[#131b2e] rounded-2xl border border-[#e2e8f0] dark:border-[#334155] shadow-2xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#e2e8f0] dark:border-[#334155] flex items-center justify-between">
          <h2 id="search-modal-title" className="text-sm font-bold text-[#0f172a] dark:text-[#f8fafc]">
            명지대 분실물 검색
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="검색 창 닫기"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#64748b] dark:text-[#94a3b8] hover:bg-[#f1f4f9] dark:hover:bg-[#1e293b] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-5">
          <form onSubmit={handleFormSubmit} className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-[#2563eb] dark:text-[#60a5fa]"
                aria-hidden="true"
              />
              <input
                ref={inputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => onChangeQuery(e.target.value)}
                placeholder="물품명, 건물명, 특징 등을 검색해보세요"
                aria-label="검색어 입력"
                className="w-full h-12 pl-11 pr-9 rounded-2xl bg-[#f1f4f9] dark:bg-[#1e293b] border border-transparent focus:border-[#2563eb] text-sm sm:text-[15px] font-medium text-[#0f172a] dark:text-[#f8fafc] placeholder-[#64748b] dark:placeholder-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onChangeQuery('')}
                  aria-label="검색어 지우기"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-[#64748b] hover:text-[#0f172a] dark:text-[#94a3b8] dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="min-h-[48px] px-4 sm:px-5 rounded-2xl bg-[#003876] hover:bg-[#0056b3] dark:bg-[#2563eb] dark:hover:bg-[#3b82f6] text-white text-sm font-semibold whitespace-nowrap shrink-0 active:scale-[0.98] transition-all"
            >
              검색
            </button>
          </form>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#0f172a] dark:text-[#f8fafc]">
                인기 검색어 (실시간 집계순)
              </span>
              <span className="text-[11px] text-[#64748b] dark:text-[#94a3b8]">
                검색 시 자동 집계
              </span>
            </div>

            {trendingKeywords.length === 0 ? (
              <p className="text-xs text-[#64748b] dark:text-[#94a3b8] py-1">
                검색 기록이 없습니다. 찾고 있는 물품이나 건물을 검색해 보세요!
              </p>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                {trendingKeywords.map((entry, idx) => (
                  <button
                    key={entry.keyword}
                    type="button"
                    onClick={() => {
                      onChangeQuery(entry.keyword);
                      onSubmitSearch(entry.keyword);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 min-h-[34px] px-3 py-1.5 rounded-xl bg-[#e8f0fe] dark:bg-[#1e293b] hover:bg-[#dbeafe] dark:hover:bg-[#334155] text-xs text-[#003876] dark:text-[#f8fafc] font-semibold tabular-nums active:scale-95 transition-all"
                  >
                    <span className="text-[#2563eb] dark:text-[#60a5fa] font-bold">{idx + 1}</span>
                    <span>{entry.keyword}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {searchQuery.trim().length > 0 && (
            <button
              type="button"
              onClick={() => {
                onSubmitSearch(searchQuery);
                onClose();
              }}
              className="w-full min-h-[44px] px-4 rounded-xl bg-[#f1f4f9] dark:bg-[#1e293b] hover:bg-[#e8f0fe] dark:hover:bg-[#334155] text-xs sm:text-sm font-bold text-[#003876] dark:text-[#60a5fa] flex items-center justify-between transition-colors tabular-nums"
            >
              <span>&lsquo;{searchQuery.trim()}&rsquo; 검색 결과 {matchCount}건 보기</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
