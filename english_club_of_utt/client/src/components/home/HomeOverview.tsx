'use client';

import React, { useState, useEffect } from 'react';
import { useLearning } from '../../context/LearningContext';
import {
  fetchSrsStats,
  fetchSpeakingHistory
} from '../../lib/api';
import {
  ArrowRight,
  Compass,
  Mic,
  AlertCircle,
  BookOpen,
  Layers,
  Zap,
  Bookmark,
  ChevronRight,
  Flame,
  Search
} from 'lucide-react';
import { WeeklyRecoveryChart } from '../analytics/WeeklyRecoveryChart';
import { CefrLevel } from '../../types';

interface HomeOverviewProps {
  onOpenAuth?: (initialMode?: 'login' | 'register') => void;
}

export const HomeOverview: React.FC<HomeOverviewProps> = ({ onOpenAuth }) => {
  const {
    language,
    setActiveTab,
    openErrorVault,
    openDictionary,
    openMicroWorkout,
    userProfile,
    isAuthenticated,
    todayXp,
    dailyXpGoal,
    streak,
    hasStudiedToday,
    completedLessons,
    customDecks,
    activeDeficitCount,
    targetLevel,
    openSettings
  } = useLearning();

  const isGuest = !isAuthenticated || !userProfile;

  const mappedCefr: CefrLevel = targetLevel === 'A2' ? 'A2' : targetLevel === 'C1' ? 'C1' : 'B1';
  const [selectedCefr, setSelectedCefr] = useState<CefrLevel>(mappedCefr);
  const [srsStats, setSrsStats] = useState<{ dueNow: number; totalCards: number; reviewedToday: number }>({
    dueNow: 0,
    totalCards: 0,
    reviewedToday: 0
  });
  const [speakingCount, setSpeakingCount] = useState<number>(0);

  useEffect(() => {
    setSelectedCefr(mappedCefr);
  }, [mappedCefr]);

  useEffect(() => {
    let active = true;
    fetchSrsStats(userProfile?.id)
      .then((res) => {
        if (active && res) {
          setSrsStats({
            dueNow: Number(res.dueNow || 0),
            totalCards: Number(res.totalCards || 0),
            reviewedToday: Number(res.reviewedToday || 0)
          });
        }
      })
      .catch(() => {});

    fetchSpeakingHistory(userProfile?.id)
      .then((list) => {
        if (active && Array.isArray(list)) {
          setSpeakingCount(list.length);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [userProfile?.id]);

  const cefrDetails: Record<CefrLevel, { nameVi: string; nameEn: string; focusVi: string; focusEn: string }> = {
    A1: {
      nameVi: 'Sơ cấp (Breakthrough)',
      nameEn: 'Breakthrough',
      focusVi: 'Hiện tại đơn, Động từ To be, Đại từ và giao tiếp cơ bản hằng ngày.',
      focusEn: 'Present Simple, To be, Subject pronouns and essential daily phrases.'
    },
    A2: {
      nameVi: 'Cơ bản (Waystage)',
      nameEn: 'Waystage',
      focusVi: 'Quá khứ đơn, Tương lai gần, Giới từ và hội thoại tình huống quen thuộc.',
      focusEn: 'Past Simple, Future intentions, Prepositions and familiar topics.'
    },
    B1: {
      nameVi: 'Trung cấp (Threshold)',
      nameEn: 'Threshold',
      focusVi: 'Hiện tại hoàn thành, Động từ khuyết thiếu, Câu điều kiện loại 1 & 2.',
      focusEn: 'Present Perfect, Modals, Conditionals and independent reasoning.'
    },
    B2: {
      nameVi: 'Trung cao cấp (Vantage)',
      nameEn: 'Vantage',
      focusVi: 'Câu bị động, Mệnh đề quan hệ, Cụm phân từ và phản xạ tranh luận.',
      focusEn: 'Passive Voice, Relative Clauses, Participles and structured debate.'
    },
    C1: {
      nameVi: 'Cao cấp (Effective)',
      nameEn: 'Effective',
      focusVi: 'Đảo ngữ, Câu chẻ nhấn mạnh, Diễn đạt học thuật & công sở tinh tế.',
      focusEn: 'Inversion, Cleft Sentences, nuanced workplace and academic registers.'
    },
    C2: {
      nameVi: 'Thành thạo (Mastery)',
      nameEn: 'Mastery',
      focusVi: 'Thành ngữ học thuật, Sắc thái ngữ dụng và diễn đạt tự nhiên như bản xứ.',
      focusEn: 'Academic idioms, pragmatic nuance and near-native expression.'
    }
  };

  const goalPct = Math.min(100, Math.round((todayXp / Math.max(1, dailyXpGoal)) * 100));

  const primaryAction =
    srsStats.dueNow > 0
      ? {
          titleVi: `Ôn ${srsStats.dueNow} thẻ từ vựng đến hạn hôm nay`,
          titleEn: `Review ${srsStats.dueNow} Due Flashcards Now`,
          descVi: 'Ôn lại những từ bạn sắp quên trong một phiên ngắn khoảng 2 phút.',
          descEn: 'Review the words you are most likely to forget in a focused two-minute session.',
          ctaVi: 'Vào ôn Thẻ nhớ ngay',
          ctaEn: 'Start SRS Review',
          onClick: () => setActiveTab('flashcards')
        }
      : activeDeficitCount > 0
      ? {
          titleVi: `Ôn lại ${activeDeficitCount} lỗi ngữ pháp đang mở`,
          titleEn: `Review ${activeDeficitCount} grammar points`,
          descVi: 'Làm bài ngắn tập trung vào những câu bạn từng trả lời nhầm.',
          descEn: 'Take a short practice set focused on sentences you previously missed.',
          ctaVi: 'Mở Bài ôn 2 phút',
          ctaEn: 'Launch 2-Min Workout',
          onClick: () => openMicroWorkout('workout_home')
        }
      : {
          titleVi: 'Bắt đầu một buổi luyện nói có mục tiêu',
          titleEn: 'Start a focused speaking practice session',
          descVi: 'Luyện phản xạ nói trên trình duyệt, nhận phản hồi theo từng lượt và sửa lại câu ngay khi còn nhớ.',
          descEn: 'Practise speaking in the browser, review each turn, and repair your sentences while they are fresh.',
          ctaVi: 'Mở phòng luyện nói',
          ctaEn: 'Open speaking practice',
          onClick: () => setActiveTab('speaking')
        };

  return (
    <div className="ecu-home ecu-shell space-y-8 py-2 sm:py-5">

      {/* 1. ECU WORKSPACE HEADER */}
      <section className="ecu-home-hero border-b border-editorial-sand/90 pb-8 dark:border-editorial-sandDark sm:pb-10">
        <div className="flex flex-col gap-9 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-3">
              <span className="ecu-kicker">ECU / {language === 'vi' ? 'KHÔNG GIAN HỌC TẬP' : 'LEARNING WORKSPACE'}</span>
              <button
                onClick={openSettings}
                className="inline-flex items-center gap-2 text-xs font-semibold text-editorial-inkMuted transition-colors hover:text-accent-700 dark:hover:text-accent-300"
              >
                <Flame className="h-3.5 w-3.5 text-streak-500" aria-hidden="true" />
                <span>{streak} {language === 'vi' ? 'ngày liên tục' : 'day streak'}</span>
                <span className="text-[11px] font-bold text-growth-600 dark:text-growth-300">{hasStudiedToday ? (language === 'vi' ? 'Đã học hôm nay' : 'Active today') : (language === 'vi' ? 'Học hôm nay để giữ chuỗi' : 'Study today to keep it')}</span>
              </button>
            </div>

            <h1 className="mt-5 max-w-2xl font-heading text-3xl font-extrabold leading-[1.15] tracking-tight text-editorial-ink dark:text-white sm:text-5xl">
              {language === 'vi' ? (
                <>
                  {isAuthenticated && userProfile ? `Chào ${userProfile.name}. ` : ''}
                  Hôm nay bạn muốn <span className="text-accent-600 dark:text-accent-300">tiến bộ ở đâu?</span>
                </>
              ) : (
                <>
                  {isAuthenticated && userProfile ? `Welcome back, ${userProfile.name}. ` : ''}
                  What would you like to <span className="text-accent-600 dark:text-accent-300">improve today?</span>
                </>
              )}
            </h1>

            <p className="mt-5 max-w-2xl text-sm leading-relaxed text-editorial-inkMuted dark:text-slate-300 sm:text-base">
              {language === 'vi'
                ? 'Chọn một nhiệm vụ nhỏ, làm đến nơi và xem lại điều đã thay đổi trong cách bạn dùng tiếng Anh.'
                : 'Choose one small task, finish it, and review what changed in the way you use English.'}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
              <button
                onClick={() => setActiveTab('speaking')}
                className="inline-flex items-center gap-2 bg-[#081B31] px-5 py-3 text-xs font-bold text-white transition-colors hover:bg-[#102B4B] dark:bg-white dark:text-[#081B31] dark:hover:bg-slate-200 sm:text-sm"
              >
                <Mic className="h-4 w-4" aria-hidden="true" />
                <span>{language === 'vi' ? 'Mở phiên phản xạ nói' : 'Open speaking session'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                onClick={() => setActiveTab('roadmap')}
                className="inline-flex items-center gap-2 border-b border-editorial-ink/30 pb-1 text-xs font-semibold text-editorial-ink transition-colors hover:border-accent-500 hover:text-accent-700 dark:border-white/30 dark:text-slate-200 dark:hover:text-accent-300 sm:text-sm"
              >
                <Compass className="h-4 w-4 text-accent-600 dark:text-accent-300" aria-hidden="true" />
                <span>{language === 'vi' ? 'Xem lộ trình' : 'View roadmap'}</span>
              </button>
              <button
                onClick={() => openDictionary()}
                className="inline-flex items-center gap-2 border-b border-editorial-ink/30 pb-1 text-xs font-semibold text-editorial-ink transition-colors hover:border-accent-500 hover:text-accent-700 dark:border-white/30 dark:text-slate-200 dark:hover:text-accent-300 sm:text-sm"
              >
                <Search className="h-4 w-4 text-accent-600 dark:text-accent-300" aria-hidden="true" />
                <span>{language === 'vi' ? 'Tra từ nhanh' : 'Quick lookup'}</span>
              </button>
              {isGuest && onOpenAuth && (
                <button
                  onClick={() => onOpenAuth('login')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-editorial-inkMuted transition-colors hover:text-accent-700 dark:hover:text-accent-300"
                >
                  <span>{language === 'vi' ? 'Đăng nhập để lưu tiến độ' : 'Sign in to save progress'}</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <aside className="w-full max-w-sm border-l-2 border-accent-500 pl-5 dark:border-accent-300 lg:mb-1">
            <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-editorial-inkMuted">
              {language === 'vi' ? 'MỤC TIÊU ĐANG THEO' : 'CURRENT TARGET'}
            </div>
            <div className="mt-3 flex items-end justify-between gap-4">
              <div>
                <div className="font-mono text-3xl font-bold text-editorial-ink dark:text-white">{selectedCefr}</div>
                <div className="mt-1 text-sm font-semibold text-editorial-ink dark:text-slate-200">
                  {language === 'vi' ? cefrDetails[selectedCefr].nameVi : cefrDetails[selectedCefr].nameEn}
                </div>
              </div>
              <button
                onClick={openSettings}
                className="text-right text-xs font-semibold text-accent-700 hover:underline dark:text-accent-300"
              >
                {language === 'vi' ? 'Đổi mục tiêu' : 'Change target'}
              </button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-editorial-inkMuted">
              {language === 'vi' ? cefrDetails[selectedCefr].focusVi : cefrDetails[selectedCefr].focusEn}
            </p>
          </aside>
        </div>

        <div className="mt-9 grid grid-cols-2 border-t border-editorial-sand/80 pt-5 dark:border-editorial-sandDark sm:grid-cols-4">
          <div className="border-r border-editorial-sand/80 pr-4 dark:border-editorial-sandDark">
            <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-editorial-inkMuted">{language === 'vi' ? 'Hôm nay' : 'Today'}</div>
            <div className="mt-2 text-lg font-bold text-editorial-ink dark:text-white">{todayXp}/{dailyXpGoal} XP</div>
          </div>
          <div className="border-r border-editorial-sand/80 px-4 dark:border-editorial-sandDark">
            <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-editorial-inkMuted">{language === 'vi' ? 'Thẻ đến hạn' : 'Due cards'}</div>
            <div className="mt-2 text-lg font-bold text-editorial-ink dark:text-white">{srsStats.dueNow}</div>
          </div>
          <div className="border-r border-editorial-sand/80 px-4 dark:border-editorial-sandDark">
            <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-editorial-inkMuted">{language === 'vi' ? 'Lỗi đang mở' : 'Open fixes'}</div>
            <div className="mt-2 text-lg font-bold text-editorial-ink dark:text-white">{activeDeficitCount}</div>
          </div>
          <div className="pl-4">
            <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-editorial-inkMuted">{language === 'vi' ? 'Phiên nói' : 'Speaking sessions'}</div>
            <div className="mt-2 text-lg font-bold text-editorial-ink dark:text-white">{speakingCount}</div>
          </div>
        </div>
      </section>

      {/* 2. TODAY'S STUDY PLAN */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
          <span className="ecu-kicker">
            {language === 'vi' ? 'Kế hoạch học hôm nay' : 'Today’s study plan'}
          </span>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab('progress')}
              className="text-xs font-semibold text-editorial-inkMuted hover:text-accent-600 dark:hover:text-accent-400 hover:underline inline-flex items-center gap-1"
            >
              <span>{language === 'vi' ? 'Xem tiến bộ' : 'View progress'}</span>
            </button>
            <button
              onClick={() => openMicroWorkout('workout_home')}
              className="text-xs font-semibold text-accent-600 dark:text-accent-400 hover:underline inline-flex items-center gap-1"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{language === 'vi' ? 'Làm bài ôn nhanh 2 phút' : '2-Min Quick Workout'}</span>
            </button>
          </div>
        </div>

        <div className="relative flex flex-col justify-between gap-4 overflow-hidden border border-l-4 border-accent-500 bg-[#F4F8FC] p-5 dark:border-accent-700/40 dark:border-l-accent-300 dark:bg-accent-950/25 sm:flex-row sm:items-center sm:p-6">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-accent-600 dark:text-accent-400 uppercase tracking-wider">
              <span className="h-1.5 w-1.5 rounded-full bg-accent-600" />
              <span>{language === 'vi' ? 'Bước tiếp theo' : 'Next step'}</span>
            </div>
            <h2 className="font-heading text-lg font-bold text-editorial-ink dark:text-white">
              {language === 'vi' ? primaryAction.titleVi : primaryAction.titleEn}
            </h2>
            <p className="text-xs sm:text-sm text-editorial-inkMuted">
              {language === 'vi' ? primaryAction.descVi : primaryAction.descEn}
            </p>
          </div>
          <button
            onClick={primaryAction.onClick}
            className="flex shrink-0 items-center gap-2 bg-editorial-ink px-5 py-3 text-xs font-semibold text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-editorial-ink sm:text-sm"
          >
            <span>{language === 'vi' ? primaryAction.ctaVi : primaryAction.ctaEn}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <button
            onClick={() => setActiveTab('flashcards')}
            className="group rounded-none border border-l-2 border-editorial-sand/80 bg-editorial-creamSoft/70 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-accent-500/60 hover:shadow-soft-sm dark:border-editorial-sandDark dark:bg-editorial-darkSoft/70"
          >
            <div className="flex items-center justify-between text-xs text-editorial-inkMuted">
              <span>{language === 'vi' ? 'Thẻ SRS đến hạn' : 'SRS Due Now'}</span>
              <Layers className="w-4 h-4 text-accent-500" />
            </div>
            <div className="font-heading text-2xl font-bold text-editorial-ink dark:text-white">
              {srsStats.dueNow}
            </div>
            <div className="text-[11px] text-editorial-inkMuted group-hover:text-accent-600 transition-colors">
              {srsStats.totalCards} {language === 'vi' ? 'thẻ đã tạo · Bấm để ôn →' : 'cards total · Review →'}
            </div>
          </button>

          <button
            onClick={() => setActiveTab('roadmap')}
            className="group rounded-none border border-l-2 border-editorial-sand/80 bg-editorial-creamSoft/70 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-accent-500/60 hover:shadow-soft-sm dark:border-editorial-sandDark dark:bg-editorial-darkSoft/70"
          >
            <div className="flex items-center justify-between text-xs text-editorial-inkMuted">
              <span>{language === 'vi' ? 'Ngữ pháp đã xong' : 'Grammar Done'}</span>
              <Compass className="w-4 h-4 text-growth-500" />
            </div>
            <div className="font-heading text-2xl font-bold text-editorial-ink dark:text-white">
              {completedLessons.length}
            </div>
            <div className="text-[11px] text-editorial-inkMuted group-hover:text-accent-600 transition-colors">
              {language === 'vi' ? `Mục tiêu ${targetLevel} · Học tiếp →` : `Target ${targetLevel} · Continue →`}
            </div>
          </button>

          <button
            onClick={openErrorVault}
            className="group rounded-none border border-l-2 border-editorial-sand/80 bg-editorial-creamSoft/70 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-pitfall-500/60 hover:shadow-soft-sm dark:border-editorial-sandDark dark:bg-editorial-darkSoft/70"
          >
            <div className="flex items-center justify-between text-xs text-editorial-inkMuted">
              <span>{language === 'vi' ? 'Lỗ hổng cần sửa' : 'Active Mistakes'}</span>
              <AlertCircle className="w-4 h-4 text-pitfall-500" />
            </div>
            <div className="font-heading text-2xl font-bold text-editorial-ink dark:text-white">
              {activeDeficitCount}
            </div>
            <div className="text-[11px] text-editorial-inkMuted group-hover:text-pitfall-600 transition-colors">
              {language === 'vi' ? 'Mở Kho Lỗ hổng →' : 'Open Vault →'}
            </div>
          </button>

          <button
            onClick={() => setActiveTab('customDecks')}
            className="group rounded-none border border-l-2 border-editorial-sand/80 bg-editorial-creamSoft/70 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-accent-500/60 hover:shadow-soft-sm dark:border-editorial-sandDark dark:bg-editorial-darkSoft/70"
          >
            <div className="flex items-center justify-between text-xs text-editorial-inkMuted">
              <span>{language === 'vi' ? 'Sổ từ & Luyện nói' : 'Wordbook & Speaking'}</span>
              <Bookmark className="w-4 h-4 text-streak-500" />
            </div>
            <div className="font-heading text-2xl font-bold text-editorial-ink dark:text-white">
              {customDecks.length}
            </div>
            <div className="text-[11px] text-editorial-inkMuted group-hover:text-accent-600 transition-colors">
              {speakingCount} {language === 'vi' ? 'buổi luyện · Xem sổ từ →' : 'sessions · Open Wordbook →'}
            </div>
          </button>
        </div>
      </section>

      {/* 3. MODULE ROUTE */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 px-1">
          <div>
            <div className="text-xs font-bold text-editorial-inkMuted uppercase tracking-wider font-mono">
            {language === 'vi' ? 'Các khu vực học' : 'Learning areas'}
            </div>
            <p className="mt-1 text-xs text-editorial-inkMuted">
              {language === 'vi' ? 'Chọn một khu vực phù hợp với mục tiêu hôm nay.' : 'Choose the area that matches today’s goal.'}
            </p>
          </div>
          <span className="text-[11px] font-semibold text-editorial-inkMuted">{language === 'vi' ? 'Chọn một để tiếp tục' : 'Choose one to continue'}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="group min-h-[190px] rounded-none border border-t-2 border-editorial-sand/80 bg-editorial-creamSoft/70 p-5 transition-all hover:-translate-y-0.5 hover:border-accent-500/60 hover:shadow-soft-sm dark:border-editorial-sandDark dark:bg-editorial-darkSoft/70">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.14em] text-accent-600 dark:text-accent-300">
                <span>01 / {language === 'vi' ? 'TỪ VỰNG' : 'VOCABULARY'}</span>
                <span className="text-editorial-inkMuted">{language === 'vi' ? 'Tra cứu' : 'Lookup'}</span>
              </div>
              <div>
                <h3 className="font-heading font-bold text-base text-editorial-ink dark:text-white">
                  {language === 'vi' ? 'Từ vựng Oxford & IELTS' : 'Oxford & IELTS Vocabulary'}
                </h3>
                <p className="mt-1.5 text-xs text-editorial-inkMuted leading-relaxed">
                  {language === 'vi'
                    ? 'Tra từ theo chủ đề, xem IPA và học qua ngữ cảnh thực tế.'
                    : 'Look up by topic, review IPA, and learn through practical context.'}
                </p>
              </div>
            </div>
            <button
              onClick={() => setActiveTab('topics')}
              className="pt-4 text-xs font-bold text-accent-600 hover:text-accent-700 inline-flex items-center gap-1.5 text-left"
            >
              <span>{language === 'vi' ? 'Khám phá bộ chủ đề' : 'Explore vocabulary'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="group min-h-[190px] rounded-none border border-t-2 border-editorial-sand/80 bg-editorial-creamSoft/70 p-5 transition-all hover:-translate-y-0.5 hover:border-growth-500/60 hover:shadow-soft-sm dark:border-editorial-sandDark dark:bg-editorial-darkSoft/70">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.14em] text-growth-600 dark:text-growth-300">
                <span>02 / {language === 'vi' ? 'PHẢN XẠ' : 'SPEAKING'}</span>
                <span className="text-editorial-inkMuted">{language === 'vi' ? 'Thực hành' : 'Practice'}</span>
              </div>
              <div>
                <h3 className="font-heading font-bold text-base text-editorial-ink dark:text-white">
                  {language === 'vi' ? 'Phòng luyện nói 1:1' : 'Speaking Practice Studio'}
                </h3>
                <p className="mt-1.5 text-xs text-editorial-inkMuted leading-relaxed">
                  {language === 'vi'
                    ? 'Một buổi nói có mục tiêu, phản hồi theo lượt và bước sửa rõ ràng.'
                    : 'A focused speaking session with turn-by-turn feedback and a clear repair step.'}
                </p>
              </div>
            </div>
            <button
              onClick={() => setActiveTab('speaking')}
              className="pt-4 text-xs font-bold text-growth-600 hover:text-growth-700 inline-flex items-center gap-1.5 text-left"
            >
              <span>{language === 'vi' ? 'Vào phòng luyện nói' : 'Enter speaking practice'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="group min-h-[190px] rounded-none border border-t-2 border-editorial-sand/80 bg-editorial-creamSoft/70 p-5 transition-all hover:-translate-y-0.5 hover:border-pitfall-500/60 hover:shadow-soft-sm dark:border-editorial-sandDark dark:bg-editorial-darkSoft/70">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.14em] text-pitfall-600 dark:text-pitfall-300">
                <span>03 / {language === 'vi' ? 'CỦNG CỐ' : 'RECALL'}</span>
                <span className="text-editorial-inkMuted">{language === 'vi' ? 'Ôn lại' : 'Recover'}</span>
              </div>
              <div>
                <h3 className="font-heading font-bold text-base text-editorial-ink dark:text-white">
                  {language === 'vi' ? 'Vá lỗ hổng & ôn 2 phút' : 'Error Vault & 2-Min Recall'}
                </h3>
                <p className="mt-1.5 text-xs text-editorial-inkMuted leading-relaxed">
                  {language === 'vi'
                    ? 'Ôn đúng lỗi sai đang mở để chuyển kiến thức vào trí nhớ dài hạn.'
                    : 'Recover open mistakes and move the knowledge into long-term memory.'}
                </p>
              </div>
            </div>
            <button
              onClick={() => openMicroWorkout('workout_card')}
              className="pt-4 text-xs font-bold text-pitfall-600 hover:text-pitfall-700 inline-flex items-center gap-1.5 text-left"
            >
              <span>{language === 'vi' ? 'Khởi động bài ôn 2 phút' : 'Start 2-Min Workout'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* 4. CEFR PROGRESSION STEPPING STONES */}
      <section className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold text-editorial-inkMuted uppercase tracking-wider font-mono">
            {language === 'vi' ? '6 Cấp độ Chuẩn CEFR' : 'Six CEFR Levels'}
          </span>
          <button
            onClick={() => setActiveTab('roadmap')}
            className="text-xs font-semibold text-accent-600 dark:text-accent-400 hover:underline flex items-center gap-1"
          >
            <span>{language === 'vi' ? 'Xem toàn bộ lộ trình' : 'Full Curriculum'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="card-editorial p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as CefrLevel[]).map((lvl) => (
              <button
                key={lvl}
                onClick={() => setSelectedCefr(lvl)}
                className={`rounded-md border py-2.5 font-heading text-sm font-bold transition-all ${
                  selectedCefr === lvl
                    ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink border-transparent shadow-xs'
                    : 'bg-editorial-cream dark:bg-editorial-dark border-editorial-sand dark:border-editorial-sandDark text-editorial-inkMuted hover:border-accent-500'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-editorial-sand dark:border-editorial-sandDark">
            <div className="space-y-1">
              <div className="font-heading font-bold text-base text-editorial-ink dark:text-white">
                {selectedCefr} · {language === 'vi' ? cefrDetails[selectedCefr].nameVi : cefrDetails[selectedCefr].nameEn}
              </div>
              <p className="text-xs sm:text-sm text-editorial-inkMuted">
                {language === 'vi' ? cefrDetails[selectedCefr].focusVi : cefrDetails[selectedCefr].focusEn}
              </p>
            </div>

            <button
              onClick={() => setActiveTab('roadmap')}
              className="shrink-0 bg-accent-500 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-600"
            >
              {language === 'vi' ? `Học cấp độ ${selectedCefr}` : `Study ${selectedCefr}`}
            </button>
          </div>
        </div>
      </section>

      {/* 5. REAL WEEKLY RECOVERY ANALYTICS */}
      <section>
        <WeeklyRecoveryChart onStartPractice={() => setActiveTab('roadmap')} />
      </section>
    </div>
  );
};
