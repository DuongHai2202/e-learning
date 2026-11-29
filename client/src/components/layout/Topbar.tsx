'use client';

import React from 'react';
import { useLearning } from '../../context/LearningContext';
import {
  Home,
  Compass,
  BookOpen,
  Layers,
  Mic,
  Bookmark,
  Moon,
  Sun,
  AlertCircle,
  LogOut,
  Flame,
  SlidersHorizontal,
  Search
} from 'lucide-react';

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
    { id: 'home', labelVi: 'Trang chủ', labelEn: 'Home', icon: Home },
    { id: 'roadmap', labelVi: 'Ngữ pháp', labelEn: 'Grammar', icon: Compass },
    { id: 'topics', labelVi: 'Từ vựng', labelEn: 'Vocabulary', icon: BookOpen },
    { id: 'flashcards', labelVi: 'Thẻ nhớ', labelEn: 'Flashcards', icon: Layers },
    { id: 'speaking', labelVi: 'Luyện nói', labelEn: 'Speaking', icon: Mic },
    { id: 'customDecks', labelVi: 'Sổ từ', labelEn: 'Wordbook', icon: Bookmark },
  ];

  return (
    <header className="sticky top-0 z-40 bg-editorial-cream/95 dark:bg-editorial-dark/95 backdrop-blur-md border-b border-editorial-sand dark:border-editorial-sandDark transition-colors">
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3 sm:gap-6">

          {/* LEFT: Brand Identity */}
          <button
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2 group shrink-0 text-left focus:outline-none"
          >
            <div className="w-8 h-8 rounded-xl bg-editorial-ink dark:bg-white text-editorial-cream dark:text-editorial-ink flex items-center justify-center font-heading font-extrabold text-sm shadow-xs transition-colors shrink-0">
              V
            </div>
            <div className="flex items-baseline gap-1.5 whitespace-nowrap">
              <span className="font-heading font-extrabold text-lg text-editorial-ink dark:text-white tracking-tight">
                Vivid<span className="text-accent-500">English</span>
              </span>
              <span className="hidden xl:inline-block text-[10px] font-mono font-semibold text-editorial-inkMuted dark:text-slate-400 border border-editorial-sand dark:border-editorial-sandDark px-1.5 py-0.2 rounded">
                CEFR
              </span>
            </div>
          </button>

          {/* CENTER: Concise Navigation Tabs (Always single line, no wrapping) */}
          <nav className="hidden md:flex items-center gap-1 overflow-x-auto scrollbar-none py-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id as any)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap shrink-0 transition-all ${
                    isActive
                      ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink font-semibold shadow-xs'
                      : 'text-editorial-inkMuted dark:text-slate-400 hover:text-editorial-ink dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5 font-medium'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 opacity-80 shrink-0" />
                  <span className="whitespace-nowrap">{language === 'vi' ? item.labelVi : item.labelEn}</span>
                </button>
              );
            })}
          </nav>

          {/* RIGHT: Status & Account Controls (Compact & Single Line) */}
          <div className="flex items-center gap-2 text-xs shrink-0 whitespace-nowrap">

            {/* Quick Dictionary Lookup (Ctrl+K) */}
            <button
              onClick={() => openDictionary()}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-editorial-ink dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/5 border border-editorial-sand dark:border-editorial-sandDark text-xs transition-colors shadow-xs whitespace-nowrap shrink-0"
              title={language === 'vi' ? 'Tra từ điển Oxford & IELTS (Ctrl+K)' : 'Quick Dictionary (Ctrl+K)'}
            >
              <Search className="w-3.5 h-3.5 text-accent-500 shrink-0" />
              <span className="hidden lg:inline font-medium whitespace-nowrap">
                {language === 'vi' ? 'Tra từ' : 'Lookup'}
              </span>
            </button>

            {/* Error Deficit Vault */}
            <button
              onClick={openErrorVault}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-editorial-ink dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/5 border border-editorial-sand dark:border-editorial-sandDark text-xs transition-colors shadow-xs whitespace-nowrap shrink-0"
              title={language === 'vi' ? 'Hồ sơ lỗi sai & Thẻ ôn tập ngắt quãng' : 'Deficit Knowledge Vault'}
            >
              <AlertCircle className="w-3.5 h-3.5 text-pitfall-500 shrink-0" />
              <span className="hidden sm:inline font-medium whitespace-nowrap">
                {language === 'vi' ? 'Lỗ hổng' : 'Vault'}
              </span>
              {activeDeficitCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-pitfall-500 text-white text-[10px] font-bold shrink-0">
                  {activeDeficitCount}
                </span>
              )}
            </button>

            {/* Streak Indicator */}
            <div
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-editorial-ink dark:text-slate-200 text-xs border border-editorial-sand dark:border-editorial-sandDark bg-white/60 dark:bg-editorial-darkSoft/60 whitespace-nowrap shrink-0 font-medium"
              title={`${streak} ngày học liên tục`}
            >
              <Flame className="w-3.5 h-3.5 text-streak-500 shrink-0 fill-streak-500" />
              <span>{streak}{language === 'vi' ? ' ngày' : 'd'}</span>
            </div>

            {/* Language Switcher */}
            <div className="flex items-center rounded-lg border border-editorial-sand dark:border-editorial-sandDark p-0.5 text-xs font-semibold bg-white/80 dark:bg-editorial-darkSoft shrink-0">
              <button
                onClick={() => setLanguage('vi')}
                className={`px-2 py-0.5 rounded transition-all whitespace-nowrap ${
                  language === 'vi'
                    ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink font-bold shadow-xs'
                    : 'text-editorial-inkMuted hover:text-editorial-ink dark:hover:text-white'
                }`}
              >
                VI
              </button>
              <button
                onClick={() => setLanguage('en')}
                className={`px-2 py-0.5 rounded transition-all whitespace-nowrap ${
                  language === 'en'
                    ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink font-bold shadow-xs'
                    : 'text-editorial-inkMuted hover:text-editorial-ink dark:hover:text-white'
                }`}
              >
                EN
              </button>
            </div>

            {/* Dark Mode Toggle */}
            <button
              onClick={toggleTheme}
              className="p-1.5 rounded-lg text-editorial-inkMuted hover:text-editorial-ink dark:hover:text-white border border-editorial-sand dark:border-editorial-sandDark transition-colors shrink-0"
              aria-label="Toggle theme"
              title={language === 'vi' ? 'Đổi nền Sáng / Tối' : 'Toggle theme'}
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
            </button>

            {/* Learner Preferences Modal Button */}
            <button
              onClick={openSettings}
              className="p-1.5 rounded-lg text-editorial-inkMuted hover:text-accent-600 dark:hover:text-white border border-editorial-sand dark:border-editorial-sandDark transition-colors shrink-0"
              aria-label="Learner Preferences"
              title={language === 'vi' ? 'Tùy chỉnh học tập (Cỡ chữ, Trình độ, Giọng đọc)' : 'Preferences'}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>

            {/* User Profile or Guest Auth */}
            {isAuthenticated && userProfile ? (
              <div className="flex items-center gap-2 pl-1 border-l border-editorial-sand dark:border-editorial-sandDark shrink-0">
                <img
                  src={userProfile.avatarUrl || 'https://api.dicebear.com/7.x/bottts/svg?seed=student'}
                  alt={userProfile.name}
                  className="w-7 h-7 rounded-full object-cover border border-editorial-sand dark:border-slate-700 shadow-xs shrink-0"
                />
                <span className="hidden lg:inline text-xs font-semibold text-editorial-ink dark:text-slate-200 truncate max-w-[100px] whitespace-nowrap">
                  {userProfile.name}
                </span>
                <button
                  onClick={logoutUser}
                  className="p-1.5 rounded-md text-editorial-inkMuted hover:text-pitfall-500 transition-colors shrink-0"
                  title={language === 'vi' ? 'Đăng xuất' : 'Sign Out'}
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 shrink-0 whitespace-nowrap">
                <button
                  onClick={() => openAuthModal('login')}
                  className="px-3 py-1.5 rounded-lg text-editorial-ink dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/5 transition-colors font-semibold text-xs whitespace-nowrap"
                >
                  {language === 'vi' ? 'Đăng nhập' : 'Sign In'}
                </button>
                <button
                  onClick={() => openAuthModal('register')}
                  className="hidden sm:inline-flex px-3.5 py-1.5 rounded-lg bg-accent-500 hover:bg-accent-600 text-white font-semibold text-xs transition-colors shadow-xs whitespace-nowrap"
                >
                  {language === 'vi' ? 'Đăng ký' : 'Sign Up'}
                </button>
              </div>
            )}

          </div>
        </div>

        {/* Mobile Navigation Bar */}
        <div className="flex md:hidden overflow-x-auto py-2 gap-1 border-t border-editorial-sand/60 dark:border-editorial-sandDark/60 scrollbar-none text-xs">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as any)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink font-bold'
                    : 'text-editorial-inkMuted dark:text-slate-400 hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{language === 'vi' ? item.labelVi : item.labelEn}</span>
              </button>
            );
          })}
        </div>

      </div>
    </header>
  );
};
