import React from 'react';
import { SquarePen, HandHeart } from 'lucide-react';

interface HeroSectionProps {
  onRegisterLost: () => void;
  onRegisterFound: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onRegisterLost,
  onRegisterFound,
}) => {
  return (
    <section
      aria-label="명지대 분실물 히어로 배너"
      className="relative h-full flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#002855] via-[#003876] to-[#0056b3] text-white p-5 sm:p-6 shadow-lg shadow-[#003876]/15"
    >
      {/* Subtle Background Emblem Accent */}
      <img
        src="/assets/aistudio/image_2707fb28.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none absolute -right-6 -bottom-10 w-44 h-44 sm:w-48 sm:h-48 object-contain opacity-[0.12] brightness-0 invert"
      />

      <div className="relative z-10 flex items-start justify-between gap-4">
        <div className="space-y-2 min-w-0">
          <p className="text-[11px] sm:text-xs font-semibold text-[#93c5fd]">
            명지대학교 자연 · 인문캠퍼스 통합 분실물 찾기 앱
          </p>

          <h1 className="text-[23px] sm:text-[26px] font-extrabold leading-[1.26] tracking-tight text-white">
            명지대 분실물,
            <br />
            1분 만에 찾기
          </h1>

          <p className="text-xs sm:text-[13px] text-[#dbeafe]/90 leading-relaxed">
            에타·단톡방 헤매지 마세요!
            <br />
            건물별로 실시간 확인하고 바로 연결돼요.
          </p>
        </div>

        {/* Top-Right Official Myongji University Seal */}
        <div className="flex flex-col items-center shrink-0 pt-0.5">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-white p-1 shadow-md ring-2 ring-white/25 flex items-center justify-center">
            <img
              src="/assets/aistudio/image_2707fb28.png"
              alt="명지대학교 심볼"
              className="w-full h-full object-contain"
            />
          </div>
          <span className="mt-1.5 text-[11px] font-semibold text-[#dbeafe] tracking-tight whitespace-nowrap">
            명지대학교
          </span>
        </div>
      </div>

      <div className="relative z-10 mt-5 grid grid-cols-2 sm:max-w-md gap-2.5">
        <button
          type="button"
          onClick={onRegisterLost}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 sm:px-4 py-2.5 rounded-xl bg-white text-[#003876] hover:bg-[#f1f4f9] font-bold text-xs sm:text-sm active:scale-[0.98] transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white shadow-sm"
        >
          <SquarePen className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>분실물 등록하기</span>
        </button>

        <button
          type="button"
          onClick={onRegisterFound}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 sm:px-4 py-2.5 rounded-xl bg-white/12 hover:bg-white/20 backdrop-blur-sm text-white border border-white/25 font-semibold text-xs sm:text-sm active:scale-[0.98] transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <HandHeart className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>주운 물건 알리기</span>
        </button>
      </div>
    </section>
  );
};
