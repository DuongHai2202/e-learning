'use client';

import React from 'react';
import {
  BarChart3,
  BookOpen,
  Bookmark,
  CheckSquare2,
  Flame,
  GraduationCap,
  Layers3,
  Library,
  LogIn,
  LogOut,
  Mic2,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings2,
  Sun,
  UserPlus,
} from 'lucide-react';
import { useLearning } from '../../context/LearningContext';

export const Topbar: React.FC = () => {
  const {
    userProfile,
    streak,
    theme,
    language,
    activeTab,
    toggleTheme,
    setLanguage,
    setActiveTab,
    openErrorVault,
    openDictionary,
    activeDeficitCount,
    isAuthenticated,
    openAuthModal,
    logoutUser,
    openSettings,
  } = useLearning();

  const [isCollapsed, setIsCollapsed] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    setIsCollapsed(window.localStorage.getItem('ecu_sidebar_collapsed') === '1');
  }, []);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem('ecu_sidebar_collapsed', isCollapsed ? '1' : '0');
  }, [isCollapsed]);

  const navItems = [
    { id: 'home', labelVi: 'Tổng quan', labelEn: 'Overview', icon: GraduationCap },
    { id: 'roadmap', labelVi: 'Ngữ pháp', labelEn: 'Grammar', icon: BookOpen },
    { id: 'topics', labelVi: 'Từ vựng', labelEn: 'Vocabulary', icon: Library },
    { id: 'practice', labelVi: 'Luyện đề', labelEn: 'Practice', icon: CheckSquare2 },
    { id: 'flashcards', labelVi: 'Thẻ ghi nhớ', labelEn: 'Flashcards', icon: Layers3 },
    { id: 'speaking', labelVi: 'Phản xạ nói', labelEn: 'Speaking', icon: Mic2 },
    { id: 'progress', labelVi: 'Tiến độ', labelEn: 'Progress', icon: BarChart3 },
    { id: 'customDecks', labelVi: 'Sổ từ riêng', labelEn: 'Wordbook', icon: Bookmark },
  ];

  const label = (vi: string, en: string) => (language === 'vi' ? vi : en);

  const renderNav = (mobile = false) => (
    <nav
      aria-label={label('Điều hướng chính', 'Primary navigation')}
      className={mobile ? 'flex min-w-max items-center gap-1 px-3 pb-2' : 'space-y-1'}
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id as any)}
            aria-current={isActive ? 'page' : undefined}
            title={!mobile && isCollapsed ? (language === 'vi' ? item.labelVi : item.labelEn) : undefined}
            className={mobile
              ? `flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'border-accent-500 text-accent-700 dark:border-accent-300 dark:text-accent-200'
                    : 'border-transparent text-editorial-inkMuted hover:border-editorial-sand hover:text-editorial-ink dark:text-slate-400 dark:hover:text-white'
                }`
              : `group flex w-full items-center gap-3 border-l-2 py-2.5 text-left text-sm transition-colors ${isCollapsed ? 'justify-center px-2' : 'px-3'} ${
                  isActive
                    ? 'border-accent-300 bg-white/10 font-semibold text-white'
                    : 'border-transparent text-slate-300 hover:bg-white/[0.06] hover:text-white'
                }`}
          >
            <Icon
              className={mobile
                ? `h-4 w-4 shrink-0 ${isActive ? 'text-accent-600 dark:text-accent-300' : 'text-current'}`
                : `h-[17px] w-[17px] shrink-0 ${isActive ? 'text-accent-200' : 'text-slate-400 group-hover:text-accent-200'}`}
              strokeWidth={mobile ? 1.9 : 1.8}
              aria-hidden="true"
            />
            <span className={`whitespace-nowrap ${!mobile && isCollapsed ? 'hidden' : ''}`}>
              {language === 'vi' ? item.labelVi : item.labelEn}
            </span>
          </button>
        );
      })}
    </nav>
  );

  const UtilityActions = ({ compact = false, sidebarCompact = false }: { compact?: boolean; sidebarCompact?: boolean }) => (
    <div className={compact ? 'flex items-center gap-1' : 'space-y-1.5'}>
      <button
        type="button"
        onClick={() => openDictionary()}
        className={sidebarCompact
          ? 'flex h-10 w-full items-center justify-center text-slate-300 transition-colors hover:bg-white/[0.06] hover:text-white'
          : compact
          ? 'flex h-9 w-9 items-center justify-center border border-editorial-sand/80 text-editorial-inkMuted transition-colors hover:border-accent-400 hover:text-accent-700 dark:border-editorial-sandDark dark:text-slate-300 dark:hover:text-white'
          : 'flex w-full items-center gap-3 px-3 py-2 text-left text-xs font-semibold text-slate-300 transition-colors hover:bg-white/[0.06] hover:text-white'}
        aria-label={label('Mở từ điển', 'Open dictionary')}
        title={label('Tra từ điển (Ctrl+K)', 'Dictionary (Ctrl+K)')}
      >
        <Search className={compact || sidebarCompact ? 'h-4 w-4' : 'h-4 w-4 text-accent-200'} strokeWidth={1.9} aria-hidden="true" />
        {!compact && !sidebarCompact && <span>{label('Tra từ điển', 'Dictionary')}</span>}
      </button>

      <button
        type="button"
        onClick={openErrorVault}
        className={sidebarCompact
          ? 'relative flex h-10 w-full items-center justify-center text-slate-300 transition-colors hover:bg-white/[0.06] hover:text-white'
          : compact
          ? 'relative flex h-9 w-9 items-center justify-center border border-editorial-sand/80 text-editorial-inkMuted transition-colors hover:border-pitfall-400 hover:text-pitfall-600 dark:border-editorial-sandDark dark:text-slate-300 dark:hover:text-white'
          : 'flex w-full items-center gap-3 px-3 py-2 text-left text-xs font-semibold text-slate-300 transition-colors hover:bg-white/[0.06] hover:text-white'}
        aria-label={label('Mở kho lỗi sai', 'Open error vault')}
        title={label('Kho lỗi sai', 'Error vault')}
      >
        <span className="relative flex shrink-0">
          <BookOpen className={compact || sidebarCompact ? 'h-4 w-4' : 'h-4 w-4 text-pitfall-200'} strokeWidth={1.9} aria-hidden="true" />
          {activeDeficitCount > 0 && (
            <span className="absolute -right-2 -top-2 min-w-[16px] rounded-full bg-pitfall-500 px-1 text-center text-[9px] font-bold leading-4 text-white">
              {activeDeficitCount}
            </span>
          )}
        </span>
        {!compact && !sidebarCompact && <span>{label('Kho lỗi sai', 'Error vault')}</span>}
      </button>
    </div>
  );

  const ThemeButton = ({ compact = false, sidebarCompact = false }: { compact?: boolean; sidebarCompact?: boolean }) => (
    <button
      type="button"
      onClick={toggleTheme}
      className={sidebarCompact
        ? 'flex h-10 w-full items-center justify-center text-slate-300 transition-colors hover:bg-white/[0.06] hover:text-white'
        : compact
        ? 'flex h-9 w-9 items-center justify-center border border-editorial-sand/80 text-editorial-inkMuted transition-colors hover:border-accent-400 hover:text-accent-700 dark:border-editorial-sandDark dark:text-slate-300 dark:hover:text-white'
        : 'flex w-full items-center gap-3 px-3 py-2 text-left text-xs font-semibold text-slate-300 transition-colors hover:bg-white/[0.06] hover:text-white'}
      aria-label={theme === 'dark' ? label('Chuyển sang nền sáng', 'Switch to light theme') : label('Chuyển sang nền tối', 'Switch to dark theme')}
      aria-pressed={theme === 'dark'}
      title={theme === 'dark' ? label('Nền sáng', 'Light theme') : label('Nền tối', 'Dark theme')}
    >
      {theme === 'dark' ? (
        <Sun className={compact || sidebarCompact ? 'h-4 w-4' : 'h-4 w-4 text-amber-200'} strokeWidth={1.9} aria-hidden="true" />
      ) : (
        <Moon className={compact || sidebarCompact ? 'h-4 w-4' : 'h-4 w-4 text-accent-200'} strokeWidth={1.9} aria-hidden="true" />
      )}
      {!compact && !sidebarCompact && <span>{theme === 'dark' ? label('Nền sáng', 'Light theme') : label('Nền tối', 'Dark theme')}</span>}
    </button>
  );

  const AccountActions = ({ compact = false, sidebarCompact = false }: { compact?: boolean; sidebarCompact?: boolean }) => (
    isAuthenticated && userProfile ? (
      <div className={compact || sidebarCompact ? 'flex items-center gap-1' : 'border-t border-white/10 pt-3'}>
        <div className={compact || sidebarCompact ? 'hidden' : 'mb-2 flex items-center gap-2 px-3'}>
          <img
            src={userProfile.avatarUrl || 'https://api.dicebear.com/7.x/bottts/svg?seed=student'}
            alt={userProfile.name}
            className="h-8 w-8 rounded-full border border-white/20 object-cover"
          />
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold text-white">{userProfile.name}</div>
            <div className="text-[10px] text-slate-400">{label('Người học ECU', 'ECU learner')}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={logoutUser}
          className={sidebarCompact
            ? 'flex h-10 w-full items-center justify-center text-slate-300 transition-colors hover:bg-white/[0.06] hover:text-white'
            : compact
            ? 'flex h-9 w-9 items-center justify-center border border-editorial-sand/80 text-editorial-inkMuted transition-colors hover:border-pitfall-400 hover:text-pitfall-600 dark:border-editorial-sandDark dark:text-slate-300 dark:hover:text-white'
            : 'flex w-full items-center gap-3 px-3 py-2 text-left text-xs font-semibold text-slate-300 transition-colors hover:bg-white/[0.06] hover:text-white'}
          aria-label={label('Đăng xuất', 'Sign out')}
          title={label('Đăng xuất', 'Sign out')}
        >
          <LogOut className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
          {!compact && !sidebarCompact && <span>{label('Đăng xuất', 'Sign out')}</span>}
        </button>
      </div>
    ) : (
      <div className={compact || sidebarCompact ? 'flex items-center gap-1' : 'border-t border-white/10 pt-3'}>
        <button
          type="button"
          onClick={() => openAuthModal('login')}
          className={sidebarCompact
            ? 'flex h-10 w-full items-center justify-center text-slate-300 transition-colors hover:bg-white/[0.06] hover:text-white'
            : compact
            ? 'flex h-9 w-9 items-center justify-center border border-editorial-sand/80 text-editorial-inkMuted transition-colors hover:border-accent-400 hover:text-accent-700 dark:border-editorial-sandDark dark:text-slate-300 dark:hover:text-white'
            : 'flex w-full items-center gap-3 px-3 py-2 text-left text-xs font-semibold text-slate-300 transition-colors hover:bg-white/[0.06] hover:text-white'}
          aria-label={label('Đăng nhập', 'Sign in')}
          title={label('Đăng nhập', 'Sign in')}
        >
          <LogIn className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
          {!compact && !sidebarCompact && <span>{label('Đăng nhập', 'Sign in')}</span>}
        </button>
        {!compact && !sidebarCompact && (
          <button
            type="button"
            onClick={() => openAuthModal('register')}
            className="mt-1 flex w-full items-center gap-3 px-3 py-2 text-left text-xs font-semibold text-accent-200 transition-colors hover:bg-white/[0.06] hover:text-white"
            title={label('Tạo tài khoản', 'Create account')}
          >
            <UserPlus className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
            <span>{label('Tạo tài khoản', 'Create account')}</span>
          </button>
        )}
      </div>
    )
  );

  return (
    <>
      <aside className={`sticky top-0 z-40 hidden h-screen shrink-0 flex-col bg-[#081B31] text-white transition-[width] duration-200 lg:flex ${isCollapsed ? 'w-[76px]' : 'w-[248px]'}`}>
        <div className={`border-b border-white/10 pb-5 pt-6 ${isCollapsed ? 'px-3' : 'px-5'}`}>
          <div className={`flex items-center gap-3 ${isCollapsed ? 'flex-col' : 'justify-between'}`}>
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className={`group flex items-center gap-3 text-left ${isCollapsed ? 'justify-center' : ''}`}
              title={isCollapsed ? 'ECU' : undefined}
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#1D8DD1]/70 bg-[#061226] shadow-[0_8px_22px_rgba(0,0,0,0.2)] transition-transform group-hover:scale-[1.03]">
                <img src="/ecu-logo.svg" alt="ECU" className="h-full w-full object-cover" />
              </span>
              <span className={`min-w-0 ${isCollapsed ? 'hidden' : ''}`}>
                <span className="block font-heading text-[17px] font-extrabold tracking-[0.03em] text-white">ECU</span>
                <span className="mt-1 block truncate text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-400">English Club of UTT</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setIsCollapsed((value) => !value)}
              className="flex h-8 w-8 items-center justify-center text-slate-400 transition-colors hover:bg-white/[0.08] hover:text-white"
              aria-label={isCollapsed ? label('Mở rộng thanh bên', 'Expand sidebar') : label('Thu gọn thanh bên', 'Collapse sidebar')}
              title={isCollapsed ? label('Mở rộng thanh bên', 'Expand sidebar') : label('Thu gọn thanh bên', 'Collapse sidebar')}
            >
              {isCollapsed ? <PanelLeftOpen className="h-4 w-4" strokeWidth={1.9} /> : <PanelLeftClose className="h-4 w-4" strokeWidth={1.9} />}
            </button>
          </div>
        </div>

        <div className={`flex-1 overflow-y-auto py-6 ${isCollapsed ? 'px-2' : 'px-3'}`}>
          <div className={`px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500 ${isCollapsed ? 'hidden' : ''}`}>
            {label('Không gian học tập', 'Learning workspace')}
          </div>
          <div className="mt-3">{renderNav()}</div>

          <div className="mt-8 border-t border-white/10 pt-6">
            <div className={`mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500 ${isCollapsed ? 'hidden' : ''}`}>
              {label('Công cụ nhanh', 'Quick tools')}
            </div>
            <UtilityActions sidebarCompact={isCollapsed} />
          </div>
        </div>

        <div className={`border-t border-white/10 py-4 ${isCollapsed ? 'px-2' : 'px-3'}`}>
          <div className={`mb-3 flex items-center justify-between px-3 text-xs ${isCollapsed ? 'justify-center px-0' : ''}`} title={`${streak} ${label('ngày học liên tục', 'study streak')}`}>
            <span className={`text-slate-400 ${isCollapsed ? 'hidden' : ''}`}>{label('Chuỗi học', 'Study streak')}</span>
            <span className="flex items-center gap-1 font-semibold text-white">
              <Flame className="h-3.5 w-3.5 text-amber-300" strokeWidth={1.9} aria-hidden="true" />
              <span>{streak}</span>
              <span className={isCollapsed ? 'hidden' : ''}>{label('ngày', 'days')}</span>
            </span>
          </div>

          <div className="mb-3 flex items-center gap-1 border-b border-white/10 pb-3">
            <button
              type="button"
              onClick={() => setLanguage('vi')}
              className={`flex-1 px-2 py-1.5 text-[11px] font-bold transition-colors ${language === 'vi' ? 'bg-white text-[#081B31]' : 'text-slate-400 hover:text-white'}`}
            >
              VI
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`flex-1 px-2 py-1.5 text-[11px] font-bold transition-colors ${language === 'en' ? 'bg-white text-[#081B31]' : 'text-slate-400 hover:text-white'}`}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            onClick={openSettings}
            className={`flex w-full items-center gap-3 py-2 text-left text-xs font-semibold text-slate-300 transition-colors hover:bg-white/[0.06] hover:text-white ${isCollapsed ? 'justify-center px-0' : 'px-3'}`}
            title={label('Tùy chỉnh học tập', 'Learner preferences')}
          >
            <Settings2 className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
            <span className={isCollapsed ? 'hidden' : ''}>{label('Thiết lập học tập', 'Learning settings')}</span>
          </button>
          <ThemeButton sidebarCompact={isCollapsed} />
          <AccountActions sidebarCompact={isCollapsed} />
        </div>
      </aside>

      <header className="sticky top-0 z-40 flex flex-col border-b border-editorial-sand/90 bg-white/95 shadow-[0_1px_0_rgba(7,20,46,0.03)] backdrop-blur-xl dark:border-editorial-sandDark dark:bg-editorial-dark/95 lg:hidden">
        <div className="flex h-16 items-center justify-between gap-3 px-4">
          <button type="button" onClick={() => setActiveTab('home')} className="flex min-w-0 items-center gap-2.5 text-left">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#1D8DD1]/60 bg-[#07142E]">
              <img src="/ecu-logo.svg" alt="ECU" className="h-full w-full object-cover" />
            </span>
            <span className="min-w-0">
              <span className="block font-heading text-[15px] font-extrabold text-editorial-ink dark:text-white">ECU</span>
              <span className="block truncate text-[9px] font-semibold uppercase tracking-[0.1em] text-editorial-inkMuted">English Club of UTT</span>
            </span>
          </button>

          <div className="flex shrink-0 items-center gap-1">
            <UtilityActions compact />
            <ThemeButton compact />
            <button
              type="button"
              onClick={openSettings}
              className="flex h-9 w-9 items-center justify-center border border-editorial-sand/80 text-editorial-inkMuted transition-colors hover:border-accent-400 hover:text-accent-700 dark:border-editorial-sandDark dark:text-slate-300 dark:hover:text-white"
              aria-label={label('Thiết lập học tập', 'Learning settings')}
              title={label('Thiết lập học tập', 'Learning settings')}
            >
              <Settings2 className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
            </button>
            <AccountActions compact />
          </div>
        </div>
        <div className="overflow-x-auto border-t border-editorial-sand/60 dark:border-editorial-sandDark/60">
          {renderNav(true)}
        </div>
      </header>
    </>
  );
};
