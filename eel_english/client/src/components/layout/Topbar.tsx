'use client';

import React from 'react';
import { BookOpen, Flame, LogIn, LogOut, Moon, Search, Settings2, Sun, UserPlus } from 'lucide-react';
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

  const navItems = [
    { id: 'home', labelVi: 'Trang chủ', labelEn: 'Home' },
    { id: 'roadmap', labelVi: 'Ngữ pháp', labelEn: 'Grammar' },
    { id: 'topics', labelVi: 'Từ vựng', labelEn: 'Vocabulary' },
    { id: 'practice', labelVi: 'Luyện đề', labelEn: 'Practice' },
    { id: 'flashcards', labelVi: 'Thẻ nhớ', labelEn: 'Flashcards' },
    { id: 'speaking', labelVi: 'Luyện nói', labelEn: 'Speaking' },
    { id: 'progress', labelVi: 'Tiến bộ', labelEn: 'Progress' },
    { id: 'customDecks', labelVi: 'Sổ từ', labelEn: 'Wordbook' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-editorial-cream/90 dark:bg-editorial-dark/90 backdrop-blur-xl border-b border-editorial-sand/80 dark:border-editorial-sandDark shadow-[0_1px_0_rgba(24,48,51,0.03)] transition-colors">
      <div className="max-w-[1440px] w-full mx-auto px-3 sm:px-5 lg:px-6">
        <div className="flex items-center justify-between h-16 gap-2 xl:gap-4">

          {/* LEFT: Brand Identity */}
          <button
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2 group shrink-0 text-left focus:outline-none"
          >
            <div className="flex items-baseline gap-1.5 whitespace-nowrap">
              <span className="font-heading font-extrabold text-base lg:text-lg text-editorial-ink dark:text-white tracking-tight">
                EEL <span className="text-accent-500">English E-learning</span>
              </span>
            </div>
          </button>

          {/* CENTER: Concise Pill Navigation Tabs (Fits cleanly without clipping) */}
          <nav className="hidden md:flex items-center gap-0.5 py-1 shrink-0">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id as any)}
                  className={`flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 rounded-lg text-xs whitespace-nowrap shrink-0 transition-all ${
                    isActive
                      ? 'bg-accent-50 text-accent-700 dark:bg-accent-500/15 dark:text-accent-200 font-semibold'
                      : 'text-editorial-inkMuted dark:text-slate-400 hover:text-editorial-ink dark:hover:text-white hover:bg-accent-50/70 dark:hover:bg-white/5 font-medium'
                  }`}
                >
                  <span className="whitespace-nowrap">{language === 'vi' ? item.labelVi : item.labelEn}</span>
                </button>
              );
            })}
          </nav>

          {/* RIGHT: Status & Account Controls (Compact Pill Group) */}
          <div className="flex items-center gap-1.5 text-xs shrink-0 whitespace-nowrap">

            <div className="hidden sm:flex items-center gap-1.5">
              {/* Quick Dictionary Lookup (Ctrl+K) */}
              <button
                onClick={() => openDictionary()}
                className="icon-visible flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-editorial-ink dark:text-slate-200 hover:bg-accent-50 dark:hover:bg-white/5 border border-editorial-sand/80 dark:border-editorial-sandDark bg-editorial-creamSoft/80 dark:bg-editorial-darkSoft/70 text-xs transition-colors whitespace-nowrap shrink-0"
                title={language === 'vi' ? 'Tra từ điển Oxford & IELTS (Ctrl+K)' : 'Quick Dictionary (Ctrl+K)'}
              >
                <Search className="h-3.5 w-3.5 text-accent-600 dark:text-accent-300" aria-hidden="true" />
                <span className="font-medium whitespace-nowrap">{language === 'vi' ? 'Tra từ' : 'Lookup'}</span>
              </button>

              {/* Error Deficit Vault */}
              <button
                onClick={openErrorVault}
                className="icon-visible flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-editorial-ink dark:text-slate-200 hover:bg-pitfall-50 dark:hover:bg-white/5 border border-editorial-sand/80 dark:border-editorial-sandDark bg-editorial-creamSoft/80 dark:bg-editorial-darkSoft/70 text-xs transition-colors whitespace-nowrap shrink-0"
                title={language === 'vi' ? 'Hồ sơ lỗi sai & Thẻ ôn tập ngắt quãng' : 'Deficit Knowledge Vault'}
              >
                <BookOpen className="h-3.5 w-3.5 text-pitfall-600 dark:text-pitfall-300" aria-hidden="true" />
                <span className="font-medium whitespace-nowrap">
                  {language === 'vi' ? 'Lỗ hổng' : 'Vault'}
                </span>
                {activeDeficitCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-md bg-pitfall-500 text-white text-[10px] font-bold shrink-0">
                    {activeDeficitCount}
                  </span>
                )}
              </button>

              {/* Streak Indicator */}
              <div
                className="icon-visible flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-editorial-ink dark:text-slate-200 text-xs border border-editorial-sand/80 dark:border-editorial-sandDark bg-editorial-creamSoft/80 dark:bg-editorial-darkSoft/70 whitespace-nowrap shrink-0 font-semibold"
                title={`${streak} ngày học liên tục`}
              >
                <Flame className="h-3.5 w-3.5 text-streak-500" aria-hidden="true" />
                <span>{streak} {language === 'vi' ? 'ngày' : 'days'}</span>
              </div>
            </div>

            {/* Language Switcher */}
            <div className="flex items-center rounded-lg border border-editorial-sand/80 dark:border-editorial-sandDark p-0.5 text-[11px] font-semibold bg-editorial-creamSoft/90 dark:bg-editorial-darkSoft shrink-0">
              <button
                onClick={() => setLanguage('vi')}
                className={`px-2 py-0.5 rounded-full transition-all whitespace-nowrap ${
                  language === 'vi'
                    ? 'bg-accent-600 text-white dark:bg-accent-500 dark:text-white font-bold'
                    : 'text-editorial-inkMuted hover:text-editorial-ink dark:hover:text-white'
                }`}
              >
                VI
              </button>
              <button
                onClick={() => setLanguage('en')}
                className={`px-2 py-0.5 rounded-full transition-all whitespace-nowrap ${
                  language === 'en'
                    ? 'bg-accent-600 text-white dark:bg-accent-500 dark:text-white font-bold'
                    : 'text-editorial-inkMuted hover:text-editorial-ink dark:hover:text-white'
                }`}
              >
                EN
              </button>
            </div>

            {/* Dark Mode Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className={`icon-control flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border bg-editorial-creamSoft/80 shadow-[0_1px_0_rgba(24,48,51,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm dark:bg-editorial-darkSoft/80 ${
                theme === 'dark'
                  ? 'border-editorial-sandDark text-streak-300 hover:border-streak-500/60 hover:bg-streak-500/10'
                  : 'border-editorial-sand/80 text-accent-700 hover:border-accent-400/70 hover:bg-accent-50 dark:text-accent-200'
              }`}
              aria-label={theme === 'dark'
                ? (language === 'vi' ? 'Chuyển sang nền sáng' : 'Switch to light theme')
                : (language === 'vi' ? 'Chuyển sang nền tối' : 'Switch to dark theme')}
              aria-pressed={theme === 'dark'}
              title={theme === 'dark'
                ? (language === 'vi' ? 'Nền sáng' : 'Light theme')
                : (language === 'vi' ? 'Nền tối' : 'Dark theme')}
            >
              {theme === 'dark' ? (
                <Sun size={17} strokeWidth={2.1} aria-hidden="true" />
              ) : (
                <Moon size={17} strokeWidth={2.1} aria-hidden="true" />
              )}
            </button>

            {/* Learner Preferences Modal Button */}
            <button
              onClick={openSettings}
              className="icon-visible flex items-center gap-1.5 p-1.5 rounded-lg text-editorial-inkMuted hover:text-accent-700 dark:hover:text-white border border-editorial-sand/80 dark:border-editorial-sandDark bg-editorial-creamSoft/80 dark:bg-editorial-darkSoft/70 transition-colors shrink-0"
              aria-label="Learner Preferences"
              title={language === 'vi' ? 'Tùy chỉnh học tập (Cỡ chữ, Trình độ, Giọng đọc)' : 'Preferences'}
            >
              <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{language === 'vi' ? 'Thiết lập' : 'Settings'}</span>
            </button>

            {/* User Profile or Guest Auth */}
            {isAuthenticated && userProfile ? (
              <div className="flex items-center gap-1.5 pl-1.5 border-l border-editorial-sand dark:border-editorial-sandDark shrink-0">
                <img
                  src={userProfile.avatarUrl || 'https://api.dicebear.com/7.x/bottts/svg?seed=student'}
                  alt={userProfile.name}
                  className="w-7 h-7 rounded-full object-cover border border-editorial-sand dark:border-slate-700 shadow-xs shrink-0"
                />
                <span className="hidden xl:inline text-xs font-semibold text-editorial-ink dark:text-slate-200 truncate max-w-[90px] whitespace-nowrap">
                  {userProfile.name}
                </span>
                <button
                  onClick={logoutUser}
                  className="icon-visible flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-semibold text-editorial-inkMuted hover:text-pitfall-500 hover:bg-pitfall-50 dark:hover:bg-pitfall-500/10 transition-colors shrink-0"
                  title={language === 'vi' ? 'Đăng xuất' : 'Sign Out'}
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{language === 'vi' ? 'Đăng xuất' : 'Sign out'}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 shrink-0 whitespace-nowrap">
                <button
                  onClick={() => openAuthModal('login')}
                  className="icon-visible flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-editorial-ink dark:text-slate-300 hover:bg-accent-50 dark:hover:bg-white/5 transition-colors font-semibold text-xs whitespace-nowrap"
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  {language === 'vi' ? 'Đăng nhập' : 'Sign In'}
                </button>
                <button
                  onClick={() => openAuthModal('register')}
                  className="icon-visible hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-accent-600 hover:bg-accent-700 text-white font-semibold text-xs transition-colors whitespace-nowrap"
                >
                  <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  {language === 'vi' ? 'Đăng ký' : 'Sign Up'}
                </button>
              </div>
            )}

          </div>
        </div>

        {/* Mobile Navigation Bar */}
        <div className="flex md:hidden overflow-x-auto py-2 gap-1 border-t border-editorial-sand/60 dark:border-editorial-sandDark/60 scrollbar-none text-xs">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as any)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-accent-50 text-accent-700 dark:bg-accent-500/15 dark:text-accent-200 font-bold'
                    : 'text-editorial-inkMuted dark:text-slate-400 hover:bg-accent-50/70 dark:hover:bg-white/5'
                }`}
              >
                <span>{language === 'vi' ? item.labelVi : item.labelEn}</span>
              </button>
            );
          })}
        </div>

      </div>
    </header>
  );
};
