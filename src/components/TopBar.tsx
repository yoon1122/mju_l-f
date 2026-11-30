import React from 'react';
import { Search, Sun, Moon, Bell, BellRing, MessageCircle } from 'lucide-react';

interface TopBarProps {
  isDark: boolean;
  hasSearchQuery?: boolean;
  onToggleTheme: () => void;
  onOpenSearch: () => void;
  onOpenNotifications: () => void;
  onOpenChats: () => void;
  onResetHome: () => void;
  activeNoticeCount: number;
  subscribedCategoryCount?: number;
  unreadAlertCount?: number;
  unreadChatCount?: number;
}

export const TopBar: React.FC<TopBarProps> = ({
  isDark,
  hasSearchQuery = false,
  onToggleTheme,
  onOpenSearch,
  onOpenNotifications,
  onOpenChats,
  onResetHome,
  activeNoticeCount,
  subscribedCategoryCount = 0,
  unreadAlertCount = 0,
  unreadChatCount = 0,
}) => {
  const hasActiveSubscription = subscribedCategoryCount > 0;

  return (
    <header className="sticky top-0 z-50 h-[60px] bg-white/85 dark:bg-[#0b0f19]/85 backdrop-blur-md border-b border-[#e2e8f0] dark:border-[#334155]/70 transition-colors duration-300">
      <div className="max-w-5xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onResetHome();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex items-center gap-2.5 text-lg sm:text-xl font-bold tracking-tight text-[#003876] dark:text-[#f8fafc] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] rounded-lg"
        >
          <img
            src="/assets/aistudio/image_2707fb28.png"
            alt="명지대학교 로고"
            className="w-8 h-8 rounded-full object-contain bg-white p-0.5 border border-[#e2e8f0] dark:border-white/20 shrink-0"
          />
          <span>명지대 분실물</span>
        </a>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="검색 창 열기"
            title="검색"
            className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl active:scale-95 transition-all ${
              hasSearchQuery
                ? 'bg-[#e8f0fe] dark:bg-[#1e293b] text-[#2563eb] dark:text-[#60a5fa]'
                : 'text-[#0f172a] dark:text-[#f8fafc] hover:bg-[#f1f4f9] dark:hover:bg-[#131b2e]'
            }`}
          >
            <Search className="w-5 h-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenChats}
            aria-label="내 익명 채팅함 열기"
            title="익명 채팅함"
            className="relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#0f172a] dark:text-[#f8fafc] hover:bg-[#f1f4f9] dark:hover:bg-[#131b2e] active:scale-95 transition-all"
          >
            <MessageCircle className="w-5 h-5" aria-hidden="true" />
            {unreadChatCount > 0 && (
              <span className="absolute top-1.5 right-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#2563eb] text-white text-[10px] font-bold flex items-center justify-center tabular-nums leading-none">
                {unreadChatCount > 9 ? '9+' : unreadChatCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? '라이트 모드로 전환' : '다크 모드로 전환'}
            title={isDark ? '라이트 모드' : '다크 모드'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#0f172a] dark:text-[#f8fafc] hover:bg-[#f1f4f9] dark:hover:bg-[#131b2e] active:scale-95 transition-all"
          >
            {isDark ? (
              <Sun className="w-5 h-5 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="w-5 h-5 text-[#003876]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label="캠퍼스 알림 센터 및 푸시 구독 설정 열기"
            title="알림 및 카테고리 푸시 구독"
            className={`relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl active:scale-95 transition-all ${
              hasActiveSubscription
                ? 'bg-[#e8f0fe]/70 dark:bg-[#1e293b] text-[#003876] dark:text-[#60a5fa]'
                : 'text-[#0f172a] dark:text-[#f8fafc] hover:bg-[#f1f4f9] dark:hover:bg-[#131b2e]'
            }`}
          >
            {hasActiveSubscription ? (
              <BellRing className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Bell className="w-5 h-5" aria-hidden="true" />
            )}
            {unreadAlertCount > 0 && (
              <span className="absolute top-1.5 right-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#ef4444] text-white text-[10px] font-bold flex items-center justify-center tabular-nums leading-none">
                {unreadAlertCount > 9 ? '9+' : unreadAlertCount}
              </span>
            )}
            {activeNoticeCount > 0 && (
              <span className="sr-only">진행중인 알림 {activeNoticeCount}건</span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
