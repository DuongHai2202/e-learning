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
  Sparkles,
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
          descVi: 'Hệ thống SM-2 đã chọn lọc đúng những từ bạn sắp quên để ôn lại trong 2 phút.',
          descEn: 'SM-2 surfaced the exact words you are about to forget for quick 2-minute retention.',
          ctaVi: 'Vào ôn Thẻ nhớ ngay',
          ctaEn: 'Start SRS Review',
          onClick: () => setActiveTab('flashcards')
        }
      : activeDeficitCount > 0
      ? {
          titleVi: `Vá nhanh ${activeDeficitCount} lỗ hổng ngữ pháp hay nhầm`,
          titleEn: `Fix ${activeDeficitCount} Grammar Blind Spots`,
          descVi: 'Luyện bài 2 phút tập trung vào đúng những câu bạn từng trả lời nhầm.',
          descEn: 'Take a 2-minute micro workout targeting your recorded mistakes.',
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
    <div className="max-w-6xl mx-auto space-y-8 sm:space-y-12 py-2 sm:py-6">

      {/* 1. HERO + QUICK LAUNCH */}
      <section className="relative overflow-hidden rounded-[28px] border border-editorial-sand/90 dark:border-editorial-sandDark bg-gradient-to-br from-editorial-creamSoft via-editorial-cream to-accent-50/70 dark:from-editorial-darkSoft dark:via-editorial-dark dark:to-accent-950/30 p-6 sm:p-10 shadow-[0_18px_50px_-28px_rgba(26,92,84,0.45)]">
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full border-[28px] border-accent-500/10 dark:border-accent-300/10" />
        <div className="pointer-events-none absolute right-12 bottom-8 h-20 w-20 rounded-full bg-growth-500/10 blur-2xl" />
        <div className="relative grid lg:grid-cols-[minmax(0,1fr)_280px] gap-8 items-stretch">
        <div className="max-w-3xl space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-editorial-creamSoft/90 dark:bg-editorial-darkSoft border border-editorial-sand dark:border-editorial-sandDark font-semibold text-editorial-ink dark:text-slate-200">
              <span className="w-2 h-2 rounded-full bg-growth-500" />
              <span>{language === 'vi' ? 'Lộ trình CEFR A1 — C2 & Luyện nói' : 'CEFR A1 — C2 & Speaking Practice'}</span>
            </span>

            <button
              onClick={openSettings}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-editorial-creamSoft/90 dark:bg-editorial-darkSoft border border-editorial-sand dark:border-editorial-sandDark hover:border-accent-400 font-semibold text-editorial-inkMuted dark:text-slate-300 transition-colors"
            >
              <Flame className="w-3.5 h-3.5 text-streak-500" />
              <span>{streak} {language === 'vi' ? 'ngày' : 'd'} · {todayXp}/{dailyXpGoal} XP</span>
              <span className="hidden text-[10px] font-bold uppercase tracking-[0.08em] text-growth-600 sm:inline dark:text-growth-300">{hasStudiedToday ? (language === 'vi' ? 'Đã học hôm nay' : 'Active today') : (language === 'vi' ? 'Chưa học hôm nay' : 'Not active today')}</span>
              <span className="w-12 h-1.5 bg-editorial-cream dark:bg-editorial-dark rounded-full overflow-hidden">
                <span className="block h-full bg-growth-500 rounded-full" style={{ width: `${goalPct}%` }} />
              </span>
            </button>
          </div>

          <h1 className="text-3xl sm:text-5xl font-heading font-extrabold tracking-tight text-editorial-ink dark:text-white leading-[1.18]">
            {language === 'vi' ? (
              <>
                {isAuthenticated && userProfile ? `Chào ${userProfile.name}, ` : ''}
                Học Tiếng Anh Thực Chiến. <br className="hidden sm:inline" />
                <span className="text-accent-500">Nói Tự Tin, Vá Đúng Lỗ Hổng.</span>
              </>
            ) : (
              <>
                {isAuthenticated && userProfile ? `Welcome back, ${userProfile.name}. ` : ''}
                Practical English Mastery. <br className="hidden sm:inline" />
                <span className="text-accent-500">Speak Naturally, Fix Blind Spots.</span>
              </>
            )}
          </h1>

          <p className="text-sm sm:text-base text-editorial-inkMuted dark:text-slate-300 leading-relaxed max-w-2xl">
            {language === 'vi'
              ? 'Kết hợp Ngữ pháp CEFR 6 bậc, Kho 9.900+ từ Oxford & IELTS, Thẻ ghi nhớ SM-2 và phòng luyện nói phản xạ theo từng buổi học.'
              : 'A 6-tier CEFR grammar roadmap, 9,900+ Oxford & IELTS entries, SM-2 spaced repetition, and structured speaking practice.'}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              onClick={() => setActiveTab('speaking')}
              className="px-5 py-3 rounded-lg bg-accent-600 hover:bg-accent-700 text-white font-bold text-xs sm:text-sm transition-all flex items-center gap-2 shadow-soft-sm"
            >
              <Mic className="w-4 h-4" />
              <span>{language === 'vi' ? 'Bắt đầu luyện nói' : 'Start speaking practice'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => setActiveTab('roadmap')}
              className="px-5 py-3 rounded-lg border border-editorial-sand dark:border-editorial-sandDark bg-editorial-creamSoft dark:bg-editorial-darkSoft hover:border-accent-400 text-editorial-ink dark:text-slate-200 font-semibold text-xs sm:text-sm transition-colors flex items-center gap-2"
            >
              <Compass className="w-4 h-4 text-accent-500" />
              <span>{language === 'vi' ? 'Lộ trình Ngữ pháp' : 'Grammar Roadmap'}</span>
            </button>

            <button
              onClick={() => openDictionary()}
              className="px-4 py-3 rounded-lg border border-editorial-sand dark:border-editorial-sandDark bg-editorial-creamSoft dark:bg-editorial-darkSoft hover:border-accent-400 text-editorial-ink dark:text-slate-200 font-semibold text-xs sm:text-sm transition-colors flex items-center gap-1.5"
            >
              <Search className="w-4 h-4 text-accent-500" />
              <span>{language === 'vi' ? 'Tra từ điển' : 'Dictionary'}</span>
            </button>

            {isGuest && onOpenAuth && (
              <button
                onClick={() => onOpenAuth('login')}
                className="px-3 py-3 text-xs font-semibold text-editorial-inkMuted hover:text-accent-600 transition-colors inline-flex items-center gap-1"
              >
                <span>{language === 'vi' ? 'Đăng nhập đồng bộ tiến độ' : 'Sign in to sync'}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <aside className="flex flex-col justify-between rounded-2xl border border-editorial-sand/80 dark:border-editorial-sandDark bg-white/70 dark:bg-editorial-darkSoft/75 p-4 shadow-soft-sm">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-editorial-inkMuted">
                {language === 'vi' ? 'Mục tiêu hôm nay' : 'Today’s focus'}
              </span>
              <span className="text-[10px] font-mono font-bold text-accent-600 dark:text-accent-300">{selectedCefr}</span>
            </div>
            <div>
              <div className="font-heading text-xl font-bold text-editorial-ink dark:text-white">
                {language === 'vi' ? 'Một buổi học gọn, có kết quả.' : 'One focused session at a time.'}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-editorial-inkMuted">
                {language === 'vi'
                  ? 'Chọn một điểm cần cải thiện, luyện ngay và ghi lại điều đã sửa.'
                  : 'Choose one priority, practise it, and keep the improvement.'}
              </p>
            </div>
          </div>
          <div className="space-y-3 pt-5 mt-5 border-t border-editorial-sand/80 dark:border-editorial-sandDark">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-editorial-inkMuted">{language === 'vi' ? 'Tiến độ ngày' : 'Daily progress'}</span>
              <span className="text-editorial-ink dark:text-white">{todayXp}/{dailyXpGoal} XP</span>
            </div>
            <div className="h-2 rounded-full bg-editorial-cream dark:bg-editorial-dark overflow-hidden">
              <div className="h-full rounded-full bg-accent-500 transition-all" style={{ width: `${goalPct}%` }} />
            </div>
            <div className="flex items-center justify-between text-[11px] text-editorial-inkMuted">
              <span>{srsStats.dueNow} {language === 'vi' ? 'thẻ đến hạn' : 'cards due'}</span>
              <span>{activeDeficitCount} {language === 'vi' ? 'lỗi đang mở' : 'open fixes'}</span>
            </div>
          </div>
        </aside>
        </div>
      </section>

      {/* 2. LIVE LEARNING COCKPIT */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
          <span className="text-xs font-bold text-editorial-inkMuted uppercase tracking-wider font-mono">
            {language === 'vi' ? 'Nhịp học hôm nay' : 'Today’s learning rhythm'}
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

        <div className="relative overflow-hidden rounded-2xl border border-accent-500/30 bg-accent-50/55 dark:bg-accent-500/10 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-accent-600 dark:text-accent-400 uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{language === 'vi' ? 'Gợi ý ưu tiên ngay lúc này' : 'Recommended Next Step'}</span>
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
            className="px-5 py-3 rounded-xl bg-editorial-ink dark:bg-white text-white dark:text-editorial-ink font-semibold text-xs sm:text-sm hover:opacity-90 transition-opacity shrink-0 flex items-center gap-2"
          >
            <span>{language === 'vi' ? primaryAction.ctaVi : primaryAction.ctaEn}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <button
            onClick={() => setActiveTab('flashcards')}
            className="group rounded-2xl border border-editorial-sand/80 dark:border-editorial-sandDark bg-editorial-creamSoft/70 dark:bg-editorial-darkSoft/70 p-4 text-left hover:-translate-y-0.5 hover:border-accent-500/60 hover:shadow-soft-sm transition-all space-y-1.5"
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
            className="group rounded-2xl border border-editorial-sand/80 dark:border-editorial-sandDark bg-editorial-creamSoft/70 dark:bg-editorial-darkSoft/70 p-4 text-left hover:-translate-y-0.5 hover:border-accent-500/60 hover:shadow-soft-sm transition-all space-y-1.5"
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
            className="group rounded-2xl border border-editorial-sand/80 dark:border-editorial-sandDark bg-editorial-creamSoft/70 dark:bg-editorial-darkSoft/70 p-4 text-left hover:-translate-y-0.5 hover:border-pitfall-500/60 hover:shadow-soft-sm transition-all space-y-1.5"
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
            className="group rounded-2xl border border-editorial-sand/80 dark:border-editorial-sandDark bg-editorial-creamSoft/70 dark:bg-editorial-darkSoft/70 p-4 text-left hover:-translate-y-0.5 hover:border-accent-500/60 hover:shadow-soft-sm transition-all space-y-1.5"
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
              {language === 'vi' ? 'Ba điểm chạm chính' : 'Three core study routes'}
            </div>
            <p className="mt-1 text-xs text-editorial-inkMuted">
              {language === 'vi' ? 'Mỗi phiên học nên kết thúc bằng một hành động cụ thể.' : 'Every study session should end with one concrete action.'}
            </p>
          </div>
          <span className="text-[11px] font-semibold text-editorial-inkMuted">{language === 'vi' ? 'Chọn một để tiếp tục' : 'Choose one to continue'}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="group rounded-2xl border border-editorial-sand/80 dark:border-editorial-sandDark bg-editorial-creamSoft/70 dark:bg-editorial-darkSoft/70 p-5 flex flex-col justify-between min-h-[190px] hover:-translate-y-0.5 hover:border-accent-500/60 hover:shadow-soft-sm transition-all">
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

          <div className="group rounded-2xl border border-editorial-sand/80 dark:border-editorial-sandDark bg-editorial-creamSoft/70 dark:bg-editorial-darkSoft/70 p-5 flex flex-col justify-between min-h-[190px] hover:-translate-y-0.5 hover:border-growth-500/60 hover:shadow-soft-sm transition-all">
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

          <div className="group rounded-2xl border border-editorial-sand/80 dark:border-editorial-sandDark bg-editorial-creamSoft/70 dark:bg-editorial-darkSoft/70 p-5 flex flex-col justify-between min-h-[190px] hover:-translate-y-0.5 hover:border-pitfall-500/60 hover:shadow-soft-sm transition-all">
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
                className={`py-2.5 rounded-xl font-heading font-bold text-sm transition-all border ${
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
              className="px-4 py-2 rounded-xl bg-accent-500 hover:bg-accent-600 text-white text-xs font-semibold shrink-0 transition-colors"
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
