import React, { useEffect, useState } from 'react';
import { X, Building2, Clock, Phone, Copy, Check, Compass, Trees, Landmark } from 'lucide-react';
import { CUSTODY_DESKS, type CampusType } from '../types';

interface CustodyModalProps {
  isOpen: boolean;
  initialCampus?: 'all' | CampusType;
  onClose: () => void;
}

export const CustodyModal: React.FC<CustodyModalProps> = ({
  isOpen,
  initialCampus = 'all',
  onClose,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [campusTab, setCampusTab] = useState<'all' | CampusType>(initialCampus);

  useEffect(() => {
    if (!isOpen) return;
    setCampusTab(initialCampus);
  }, [isOpen, initialCampus]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const visibleDesks =
    campusTab === 'all'
      ? CUSTODY_DESKS
      : CUSTODY_DESKS.filter((desk) => desk.campus === campusTab);

  const handleCopyPhone = async (id: string, phone: string) => {
    try {
      await navigator.clipboard.writeText(phone);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#001b3f]/45 dark:bg-black/70 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="custody-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-2xl max-h-[90dvh] flex flex-col bg-white dark:bg-[#131b2e] rounded-t-3xl sm:rounded-2xl border border-[#e2e8f0] dark:border-[#334155] shadow-2xl overflow-hidden">
        <div className="sm:hidden w-10 h-1 bg-slate-300 dark:bg-slate-600 rounded-full mx-auto mt-3 shrink-0" />

        <div className="px-5 sm:px-6 py-4 border-b border-[#e2e8f0] dark:border-[#334155] flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 id="custody-modal-title" className="text-lg font-bold text-[#0f172a] dark:text-[#f8fafc]">
              명지대 유실물 보관함 안내
            </h2>
            <p className="text-xs text-[#64748b] dark:text-[#94a3b8] mt-0.5">
              게시판에 없는 물품은 캠퍼스 내 경비실 및 유실물센터에 보관 중일 수 있습니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="보관함 안내 닫기"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
          <div className="border-b border-[#e2e8f0] dark:border-[#334155]">
            <div className="flex items-center gap-1 -mb-px overflow-x-auto no-scrollbar">
              {(
                [
                  {
                    id: 'all',
                    label: '전체 캠퍼스',
                    icon: Compass,
                    activeClass:
                      'text-[#003876] dark:text-[#60a5fa] border-[#003876] dark:border-[#60a5fa]',
                  },
                  {
                    id: '자연캠퍼스',
                    label: '자연캠퍼스 (용인)',
                    icon: Trees,
                    activeClass:
                      'text-[#0f766e] dark:text-[#34d399] border-[#0f766e] dark:border-[#34d399]',
                  },
                  {
                    id: '인문캠퍼스',
                    label: '인문캠퍼스 (서울)',
                    icon: Landmark,
                    activeClass:
                      'text-[#4338ca] dark:text-[#818cf8] border-[#4338ca] dark:border-[#818cf8]',
                  },
                ] as const
              ).map((tab) => {
                const active = campusTab === tab.id;
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCampusTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 text-xs font-bold whitespace-nowrap border-b-2 transition-colors ${
                      active
                        ? tab.activeClass
                        : 'text-[#64748b] dark:text-[#94a3b8] border-transparent hover:text-[#0f172a] dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="divide-y divide-[#e2e8f0] dark:divide-[#334155] border border-[#e2e8f0] dark:border-[#334155] rounded-2xl overflow-hidden">
            {visibleDesks.map((desk) => (
              <div key={desk.id} className="p-4 sm:p-5 bg-white dark:bg-[#131b2e] space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#2563eb] dark:text-[#60a5fa]">
                      {desk.campus}
                    </p>
                    <h3 className="text-base font-bold text-[#0f172a] dark:text-[#f8fafc] mt-0.5">
                      {desk.name}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyPhone(desk.id, desk.phone)}
                    className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg bg-[#f1f4f9] dark:bg-[#1e293b] hover:bg-slate-200/70 dark:hover:bg-slate-700 text-xs font-semibold text-[#0f172a] dark:text-[#f8fafc] tabular-nums shrink-0 transition-colors"
                  >
                    {copiedId === desk.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        복사됨
                      </>
                    ) : (
                      <>
                        <Phone className="w-3.5 h-3.5 text-[#003876] dark:text-[#60a5fa]" />
                        {desk.phone}
                        <Copy className="w-3 h-3 opacity-60" />
                      </>
                    )}
                  </button>
                </div>

                <div className="space-y-1 text-xs sm:text-sm text-[#64748b] dark:text-[#94a3b8]">
                  <p className="flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{desk.location}</span>
                  </p>
                  <p className="flex items-center gap-1.5 tabular-nums">
                    <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{desk.hours}</span>
                  </p>
                </div>

                <p className="text-xs text-[#64748b] dark:text-[#94a3b8] leading-relaxed">
                  {desk.notes}
                </p>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-xl bg-[#f1f4f9] dark:bg-[#0b0f19] border border-[#e2e8f0] dark:border-[#334155] text-xs sm:text-sm text-[#64748b] dark:text-[#94a3b8] leading-relaxed">
            <p className="font-bold text-[#003876] dark:text-[#60a5fa] mb-1">
              학생증 · 지갑 습득 및 수령 안내
            </p>
            <p>
              타인의 신분증이나 카드가 포함된 지갑을 습득한 경우, 개인정보 보호를 위해 게시글 사진에 학번·주민등록번호가 노출되지 않도록 가린 뒤 등록하거나 가까운 경비실·학생복지봉사팀에 인계해 주세요.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
