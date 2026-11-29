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
          titleVi: 'Trò chuyện Voice AI 1:1 cùng Emma ngay hôm nay',
          titleEn: 'Practice Live Voice Chat with Emma Today',
          descVi: 'Luyện phản xạ nói tiếng Anh tự nhiên như gọi thoại, sửa câu và đọc đuổi tức thì.',
          descEn: 'Natural real-time GPT-style voice conversation with instant phrasing upgrades.',
          ctaVi: 'Mở Phòng Luyện nói AI',
          ctaEn: 'Open Voice Studio',
          onClick: () => setActiveTab('speaking')
        };

  return (
    <div className="max-w-5xl mx-auto space-y-10 sm:space-y-14 py-2 sm:py-6">

      {/* 1. HERO + QUICK LAUNCH */}
      <section className="card-editorial p-6 sm:p-10 bg-gradient-to-br from-white via-editorial-cream/70 to-accent-50/40 dark:from-editorial-darkSoft dark:via-editorial-dark dark:to-accent-950/20">
        <div className="max-w-3xl space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-editorial-darkSoft border border-editorial-sand dark:border-editorial-sandDark font-semibold text-editorial-ink dark:text-slate-200">
              <span className="w-2 h-2 rounded-full bg-growth-500" />
              <span>{language === 'vi' ? 'Lộ trình CEFR A1 — C2 & Voice AI' : 'CEFR A1 — C2 & Live Voice AI'}</span>
            </span>

            <button
              onClick={openSettings}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-editorial-darkSoft border border-editorial-sand dark:border-editorial-sandDark hover:border-accent-500 font-semibold text-editorial-inkMuted dark:text-slate-300 transition-colors"
            >
              <Flame className="w-3.5 h-3.5 text-streak-500" />
              <span>{streak} {language === 'vi' ? 'ngày' : 'd'} · {todayXp}/{dailyXpGoal} XP</span>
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
              ? 'Kết hợp Ngữ pháp CEFR 6 bậc, Kho 9.900+ từ Oxford & IELTS, Thẻ ghi nhớ SM-2 và Phòng nói chuyện Voice AI giống ChatGPT Voice.'
              : 'Combining a 6-tier CEFR grammar roadmap, 9,900+ Oxford & IELTS entries, SM-2 spaced repetition, and a ChatGPT-style Voice AI studio.'}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              onClick={() => setActiveTab('speaking')}
              className="px-5 py-3 rounded-xl bg-accent-500 hover:bg-accent-600 text-white font-bold text-xs sm:text-sm transition-all flex items-center gap-2 shadow-xs"
            >
              <Mic className="w-4 h-4" />
              <span>{language === 'vi' ? 'Nói chuyện Voice AI với Emma' : 'Voice Chat with Emma'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => setActiveTab('roadmap')}
              className="px-5 py-3 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-darkSoft hover:border-accent-500 text-editorial-ink dark:text-slate-200 font-semibold text-xs sm:text-sm transition-colors flex items-center gap-2"
            >
              <Compass className="w-4 h-4 text-accent-500" />
              <span>{language === 'vi' ? 'Lộ trình Ngữ pháp' : 'Grammar Roadmap'}</span>
            </button>

            <button
              onClick={() => openDictionary()}
              className="px-4 py-3 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-darkSoft hover:border-accent-500 text-editorial-ink dark:text-slate-200 font-semibold text-xs sm:text-sm transition-colors flex items-center gap-1.5"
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
      </section>

      {/* 2. LIVE LEARNING COCKPIT */}
      <section className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold text-editorial-inkMuted uppercase tracking-wider font-mono">
            {language === 'vi' ? 'Bảng Điều Khiển Học Tập Hôm Nay' : 'Today’s Learning Cockpit'}
          </span>
          <button
            onClick={() => openMicroWorkout('workout_home')}
            className="text-xs font-semibold text-accent-600 dark:text-accent-400 hover:underline inline-flex items-center gap-1"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>{language === 'vi' ? 'Làm bài ôn nhanh 2 phút' : '2-Min Quick Workout'}</span>
          </button>
        </div>

        <div className="card-editorial p-5 sm:p-6 border-accent-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
            className="card-editorial p-4 text-left hover:border-accent-500/60 space-y-1.5 group"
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
            className="card-editorial p-4 text-left hover:border-accent-500/60 space-y-1.5 group"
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
            className="card-editorial p-4 text-left hover:border-pitfall-500/60 space-y-1.5 group"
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
            className="card-editorial p-4 text-left hover:border-accent-500/60 space-y-1.5 group"
          >
            <div className="flex items-center justify-between text-xs text-editorial-inkMuted">
              <span>{language === 'vi' ? 'Sổ từ & Nói 1:1' : 'Wordbook & Voice'}</span>
              <Bookmark className="w-4 h-4 text-streak-500" />
            </div>
            <div className="font-heading text-2xl font-bold text-editorial-ink dark:text-white">
              {customDecks.length}
            </div>
            <div className="text-[11px] text-editorial-inkMuted group-hover:text-accent-600 transition-colors">
              {speakingCount} {language === 'vi' ? 'buổi nói · Xem sổ từ →' : 'calls · Open Wordbook →'}
            </div>
          </button>
        </div>
      </section>

      {/* 3. QUICK MODULE LAUNCHPAD */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card-editorial p-5 flex flex-col justify-between space-y-3">
          <div className="space-y-1.5">
            <div className="w-9 h-9 rounded-xl bg-accent-50 dark:bg-accent-500/15 text-accent-600 flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <h3 className="font-heading font-bold text-base text-editorial-ink dark:text-white">
              {language === 'vi' ? 'Từ vựng Oxford & IELTS' : 'Oxford & IELTS Vocabulary'}
            </h3>
            <p className="text-xs text-editorial-inkMuted leading-relaxed">
              {language === 'vi'
                ? 'Hơn 9.900 từ vựng có phiên âm IPA, ví dụ ngữ cảnh, phát âm chuẩn và bài tập điền từ thực hành.'
                : '9,900+ curated words with IPA, context sentences, audio pronunciation and interactive quizzes.'}
            </p>
          </div>
          <button
            onClick={() => setActiveTab('topics')}
            className="text-xs font-bold text-accent-600 hover:underline inline-flex items-center gap-1 pt-1"
          >
            <span>{language === 'vi' ? 'Khám phá bộ chủ đề' : 'Explore Vocabulary'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="card-editorial p-5 flex flex-col justify-between space-y-3">
          <div className="space-y-1.5">
            <div className="w-9 h-9 rounded-xl bg-growth-50 dark:bg-growth-500/15 text-growth-600 flex items-center justify-center">
              <Mic className="w-4 h-4" />
            </div>
            <h3 className="font-heading font-bold text-base text-editorial-ink dark:text-white">
              {language === 'vi' ? 'Voice Chat AI với Emma' : 'GPT-Style Voice Studio'}
            </h3>
            <p className="text-xs text-editorial-inkMuted leading-relaxed">
              {language === 'vi'
                ? 'Nói chuyện tự do bằng giọng nói AI thực tế, tự động đợi khoảng lặng, ngắt lời tự nhiên và gợi ý câu bản xứ.'
                : 'Speak freely with Gemini Voice AI, smart silence detection, instant barge-in and phrasing upgrades.'}
            </p>
          </div>
          <button
            onClick={() => setActiveTab('speaking')}
            className="text-xs font-bold text-growth-600 hover:underline inline-flex items-center gap-1 pt-1"
          >
            <span>{language === 'vi' ? 'Vào phòng luyện nói' : 'Enter Voice Studio'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="card-editorial p-5 flex flex-col justify-between space-y-3">
          <div className="space-y-1.5">
            <div className="w-9 h-9 rounded-xl bg-pitfall-50 dark:bg-pitfall-500/15 text-pitfall-600 flex items-center justify-center">
              <Zap className="w-4 h-4" />
            </div>
            <h3 className="font-heading font-bold text-base text-editorial-ink dark:text-white">
              {language === 'vi' ? 'Vá Lỗ Hổng & Ôn 2 Phút' : 'Error Vault & 2-Min Recall'}
            </h3>
            <p className="text-xs text-editorial-inkMuted leading-relaxed">
              {language === 'vi'
                ? 'Mỗi lỗi sai khi làm bài hoặc nói đều tự động lưu vào Kho Lỗ hổng để bạn ôn nhanh đúng trọng tâm.'
                : 'Every slip in quizzes or speech is saved automatically for focused 2-minute SRS recovery.'}
            </p>
          </div>
          <button
            onClick={() => openMicroWorkout('workout_card')}
            className="text-xs font-bold text-pitfall-600 hover:underline inline-flex items-center gap-1 pt-1"
          >
            <span>{language === 'vi' ? 'Khởi động bài ôn 2 phút' : 'Start 2-Min Workout'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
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
