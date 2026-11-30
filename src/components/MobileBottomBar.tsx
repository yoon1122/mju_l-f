import React from 'react';
import { Home, AlertCircle, HandHeart, PlusSquare, Map as MapIcon } from 'lucide-react';

interface MobileBottomBarProps {
  activeType: 'all' | 'found' | 'lost';
  isMapOpen: boolean;
  onSelectType: (type: 'all' | 'found' | 'lost') => void;
  onOpenCreate: () => void;
  onOpenMap: () => void;
}

export const MobileBottomBar: React.FC<MobileBottomBarProps> = ({
  activeType,
  isMapOpen,
  onSelectType,
  onOpenCreate,
  onOpenMap,
}) => {
  return (
    <nav
      aria-label="모바일 하단 내비게이션"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 dark:bg-[#0b0f19]/95 backdrop-blur-md border-t border-[#e2e8f0] dark:border-[#334155]"
    >
      <div className="grid grid-cols-5 h-full">
        <button
          type="button"
          onClick={() => {
            onSelectType('all');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
            !isMapOpen && activeType === 'all'
              ? 'text-[#003876] dark:text-[#60a5fa]'
              : 'text-[#64748b] dark:text-[#94a3b8]'
          }`}
        >
          <Home className="w-5 h-5" aria-hidden="true" />
          <span>홈/피드</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectType('lost')}
          className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
            !isMapOpen && activeType === 'lost'
              ? 'text-[#ef4444] dark:text-[#f87171]'
              : 'text-[#64748b] dark:text-[#94a3b8]'
          }`}
        >
          <AlertCircle className="w-5 h-5" aria-hidden="true" />
          <span>분실물</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectType('found')}
          className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
            !isMapOpen && activeType === 'found'
              ? 'text-[#003876] dark:text-[#60a5fa]'
              : 'text-[#64748b] dark:text-[#94a3b8]'
          }`}
        >
          <HandHeart className="w-5 h-5" aria-hidden="true" />
          <span>습득물</span>
        </button>

        <button
          type="button"
          onClick={onOpenCreate}
          className="flex flex-col items-center justify-center min-h-[44px] gap-0.5 text-[11px] font-bold whitespace-nowrap text-[#2563eb] dark:text-[#60a5fa]"
        >
          <PlusSquare className="w-5 h-5" aria-hidden="true" />
          <span>글쓰기</span>
        </button>

        <button
          type="button"
          onClick={onOpenMap}
          className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 text-[11px] font-bold whitespace-nowrap transition-colors ${
            isMapOpen
              ? 'text-[#003876] dark:text-[#60a5fa]'
              : 'text-[#434750] dark:text-[#cbd5e1]'
          }`}
        >
          <MapIcon className="w-5 h-5" aria-hidden="true" />
          <span>지도</span>
        </button>
      </div>
    </nav>
  );
};
