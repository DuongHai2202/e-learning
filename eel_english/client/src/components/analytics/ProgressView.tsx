'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLearning } from '../../context/LearningContext';
import { CoachOverviewV2, fetchCoachOverviewV2, fetchSrsStats } from '../../lib/api';
import { WeeklyRecoveryChart } from './WeeklyRecoveryChart';

type SrsSnapshot = {
  totalCards: number;
  dueNow: number;
  masteredCount: number;
  learningCount: number;
  reviewedToday: number;
};

const EMPTY_SRS: SrsSnapshot = {
  totalCards: 0,
  dueNow: 0,
  masteredCount: 0,
  learningCount: 0,
  reviewedToday: 0
};

export const ProgressView: React.FC = () => {
  const {
    language,
    userProfile,
    isAuthenticated,
    xp,
    streak,
    hasStudiedToday,
    completedLessons,
    activeDeficitCount,
    customDecks,
    targetLevel,
    todayXp,
    dailyXpGoal,
    setActiveTab,
    openAuthModal,
    openErrorVault,
    openMicroWorkout
  } = useLearning();

  const [srs, setSrs] = useState<SrsSnapshot>(EMPTY_SRS);
  const [coachOverview, setCoachOverview] = useState<CoachOverviewV2 | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const loadSnapshot = useCallback(async () => {
    setIsLoading(true);
    setLoadError(false);
    try {
      const [srsData, coachData] = await Promise.all([
        fetchSrsStats(userProfile?.id),
        isAuthenticated ? fetchCoachOverviewV2() : Promise.resolve(null)
      ]);
      setSrs({
        totalCards: Number(srsData?.totalCards || 0),
        dueNow: Number(srsData?.dueNow || 0),
        masteredCount: Number(srsData?.masteredCount || 0),
        learningCount: Number(srsData?.learningCount || 0),
        reviewedToday: Number(srsData?.reviewedToday || 0)
      });
      setCoachOverview(coachData);
    } catch {
      setLoadError(true);
      setSrs(EMPTY_SRS);
      setCoachOverview(null);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, userProfile?.id]);

  useEffect(() => {
    void loadSnapshot();
  }, [loadSnapshot]);

  const goalPercent = Math.min(100, Math.round((todayXp / Math.max(1, dailyXpGoal)) * 100));
  const retentionPercent = srs.totalCards > 0
    ? Math.round((srs.masteredCount / srs.totalCards) * 100)
    : 0;

  const nextActions = useMemo(() => [
    {
      index: '01',
      label: language === 'vi' ? 'Lỗi cần xử lý' : 'Open fixes',
      value: activeDeficitCount,
      detail: language === 'vi' ? 'Ôn lại các điểm yếu đang mở' : 'Recover the mistakes still open',
      action: openErrorVault,
      actionLabel: language === 'vi' ? 'Mở kho lỗi' : 'Open error vault',
      tone: 'pitfall'
    },
    {
      index: '02',
      label: language === 'vi' ? 'Thẻ đến hạn' : 'Cards due',
      value: srs.dueNow,
      detail: language === 'vi' ? 'Giữ nhịp nhớ bằng một phiên ngắn' : 'Keep retention with a short review',
      action: () => setActiveTab('flashcards'),
      actionLabel: language === 'vi' ? 'Vào ôn thẻ' : 'Review cards',
      tone: 'accent'
    },
    {
      index: '03',
      label: language === 'vi' ? 'Buổi học tiếp theo' : 'Next study block',
      value: language === 'vi' ? '2 phút' : '2 min',
      detail: language === 'vi' ? 'Luyện một lỗi hoặc một câu nói' : 'Practise one error or one sentence',
      action: () => openMicroWorkout('progress_next_step'),
      actionLabel: language === 'vi' ? 'Bắt đầu ngay' : 'Start now',
      tone: 'growth'
    }
  ], [activeDeficitCount, language, openErrorVault, openMicroWorkout, setActiveTab, srs.dueNow]);

  return (
    <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8">
      <section className="relative overflow-hidden rounded-[28px] border border-editorial-sand/90 dark:border-editorial-sandDark bg-gradient-to-br from-editorial-creamSoft via-editorial-cream to-accent-50/70 dark:from-editorial-darkSoft dark:via-editorial-dark dark:to-accent-950/30 p-6 sm:p-9 shadow-[0_18px_50px_-28px_rgba(26,92,84,0.45)]">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full border-[24px] border-accent-500/10 dark:border-accent-300/10" />
        <div className="relative grid lg:grid-cols-[minmax(0,1fr)_280px] gap-7 items-stretch">
          <div className="space-y-4">
            <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent-700 dark:text-accent-300">
              {language === 'vi' ? 'Tiến bộ học tập' : 'Learning progress'}
            </div>
            <div>
              <h1 className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight text-editorial-ink dark:text-white leading-tight">
                {language === 'vi' ? 'Biết mình đang ở đâu, biết bước tiếp theo.' : 'Know where you are. Know what comes next.'}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-editorial-inkMuted dark:text-slate-300">
                {language === 'vi'
                  ? 'Một màn hình để xem tiến độ thật, lỗi còn mở và hành động học tập nên làm tiếp theo.'
                  : 'One place to see your real progress, open gaps, and the next learning action.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                onClick={() => setActiveTab('speaking')}
                className="rounded-xl bg-editorial-ink px-4 py-2.5 text-xs font-bold text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-editorial-ink"
              >
                {language === 'vi' ? 'Luyện nói tiếp' : 'Continue speaking'}
              </button>
              <button
                onClick={() => setActiveTab('roadmap')}
                className="rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white/70 dark:bg-editorial-darkSoft/70 px-4 py-2.5 text-xs font-bold text-editorial-ink dark:text-white hover:border-accent-400 transition-colors"
              >
                {language === 'vi' ? 'Học ngữ pháp' : 'Study grammar'}
              </button>
            </div>
          </div>

          <aside className="rounded-2xl border border-editorial-sand/80 dark:border-editorial-sandDark bg-white/70 dark:bg-editorial-darkSoft/75 p-4 shadow-soft-sm flex flex-col justify-between gap-5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-[0.14em] text-editorial-inkMuted">{language === 'vi' ? 'Mục tiêu ngày' : 'Daily target'}</span>
              <span className="font-mono font-bold text-accent-600 dark:text-accent-300">{goalPercent}%</span>
            </div>
            <div>
              <div className="flex items-end justify-between gap-3">
                <span className="font-heading text-3xl font-extrabold text-editorial-ink dark:text-white">{todayXp}</span>
                <span className="pb-1 text-xs font-semibold text-editorial-inkMuted">/ {dailyXpGoal} XP</span>
              </div>
              <div className="mt-3 h-2 rounded-full bg-editorial-cream dark:bg-editorial-dark overflow-hidden">
                <div className="h-full rounded-full bg-accent-500 transition-all" style={{ width: `${goalPercent}%` }} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 border-t border-editorial-sand/80 dark:border-editorial-sandDark pt-3 text-[11px]">
              <div>
                <div className="font-mono text-lg font-bold text-editorial-ink dark:text-white">{streak}</div>
                <div className="text-editorial-inkMuted">{hasStudiedToday ? (language === 'vi' ? 'đã học hôm nay' : 'active today') : (language === 'vi' ? 'học hôm nay để giữ chuỗi' : 'study today to keep it')}</div>
              </div>
              <div>
                <div className="font-mono text-lg font-bold text-editorial-ink dark:text-white">{targetLevel}</div>
                <div className="text-editorial-inkMuted">{language === 'vi' ? 'mục tiêu' : 'target level'}</div>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: language === 'vi' ? 'XP tích lũy' : 'Total XP', value: xp, note: language === 'vi' ? 'Năng lượng học tập' : 'Learning momentum' },
          { label: language === 'vi' ? 'Bài đã hoàn thành' : 'Lessons complete', value: completedLessons.length, note: language === 'vi' ? 'Trong lộ trình Grammar' : 'Across grammar roadmap' },
          { label: language === 'vi' ? 'Thẻ đã thuộc' : 'Cards mastered', value: srs.masteredCount, note: `${retentionPercent}% ${language === 'vi' ? 'tỷ lệ ghi nhớ' : 'retention rate'}` },
          { label: language === 'vi' ? 'Lượt ôn hôm nay' : 'Reviews today', value: srs.reviewedToday, note: `${srs.dueNow} ${language === 'vi' ? 'thẻ đến hạn' : 'cards due'}` }
        ].map((metric) => (
          <div key={metric.label} className="rounded-2xl border border-editorial-sand/80 dark:border-editorial-sandDark bg-editorial-creamSoft/70 dark:bg-editorial-darkSoft/70 p-4">
            <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-editorial-inkMuted">{metric.label}</div>
            <div className="mt-2 font-heading text-2xl font-extrabold text-editorial-ink dark:text-white">{isLoading ? '—' : metric.value}</div>
            <div className="mt-1 text-[11px] text-editorial-inkMuted">{metric.note}</div>
          </div>
        ))}
      </section>

      {loadError && (
        <div className="rounded-2xl border border-pitfall-500/30 bg-pitfall-50/70 dark:bg-pitfall-500/10 px-4 py-3 text-xs text-pitfall-700 dark:text-pitfall-300 flex items-center justify-between gap-3">
          <span>{language === 'vi' ? 'Một phần số liệu chưa tải được. Bạn vẫn có thể tiếp tục học.' : 'Some progress data could not be loaded. You can still keep learning.'}</span>
          <button onClick={() => void loadSnapshot()} className="shrink-0 font-bold underline">{language === 'vi' ? 'Thử lại' : 'Retry'}</button>
        </div>
      )}

      <section className="grid lg:grid-cols-[minmax(0,1fr)_320px] gap-4 items-start">
        <WeeklyRecoveryChart onStartPractice={() => setActiveTab('roadmap')} />

        <aside className="rounded-2xl border border-editorial-sand/80 dark:border-editorial-sandDark bg-editorial-creamSoft/70 dark:bg-editorial-darkSoft/70 p-5 space-y-4">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-editorial-inkMuted">{language === 'vi' ? 'Bước tiếp theo' : 'Next actions'}</div>
            <h2 className="mt-1 font-heading text-lg font-bold text-editorial-ink dark:text-white">{language === 'vi' ? 'Giữ nhịp học ngắn và đều.' : 'Keep the rhythm short and steady.'}</h2>
          </div>
          <div className="space-y-2.5">
            {nextActions.map((item) => (
              <button
                key={item.index}
                onClick={item.action}
                className="w-full rounded-xl border border-editorial-sand/80 dark:border-editorial-sandDark bg-white/75 dark:bg-editorial-darkSoft/80 p-3 text-left hover:border-accent-400 hover:-translate-y-0.5 transition-all"
              >
                <div className="flex items-start gap-3">
                  <span className="font-mono text-[10px] font-bold text-accent-600 dark:text-accent-300">{item.index}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-editorial-ink dark:text-white">{item.label}</span>
                      <span className="font-mono text-sm font-bold text-editorial-ink dark:text-white">{item.value}</span>
                    </span>
                    <span className="mt-1 block text-[11px] leading-relaxed text-editorial-inkMuted">{item.detail}</span>
                    <span className="mt-2 block text-[10px] font-bold text-accent-600 dark:text-accent-300">{item.actionLabel} →</span>
                  </span>
                </div>
              </button>
            ))}
          </div>
        </aside>
      </section>

      <section className="rounded-2xl border border-editorial-sand/80 dark:border-editorial-sandDark bg-white/60 dark:bg-editorial-darkSoft/60 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-editorial-sand/80 dark:border-editorial-sandDark pb-4">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-editorial-inkMuted">{language === 'vi' ? 'Bản ghi học tập' : 'Learning record'}</div>
            <h2 className="mt-1 font-heading text-lg font-bold text-editorial-ink dark:text-white">{language === 'vi' ? 'Những gì hệ thống đang theo dõi' : 'What the system is tracking'}</h2>
          </div>
          <span className="text-[11px] text-editorial-inkMuted">{language === 'vi' ? 'Dữ liệu theo tài khoản' : 'Account-scoped data'}</span>
        </div>

        {coachOverview ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-4">
            {[
              [language === 'vi' ? 'Lượt nói 7 ngày' : 'Speaking turns · 7d', coachOverview.turnsLast7Days],
              [language === 'vi' ? 'Lần sửa đạt' : 'Repairs passed', coachOverview.repairsPassed],
              [language === 'vi' ? 'XP 7 ngày' : 'XP · 7d', coachOverview.xpLast7Days],
              [language === 'vi' ? 'Sổ từ cá nhân' : 'Personal wordbook', customDecks.length]
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-xl bg-editorial-cream/80 dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark px-3 py-3">
                <div className="text-[10px] text-editorial-inkMuted">{label}</div>
                <div className="mt-1 font-mono text-lg font-bold text-editorial-ink dark:text-white">{value}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="max-w-2xl text-xs leading-relaxed text-editorial-inkMuted">
              {isAuthenticated
                ? (language === 'vi' ? 'Hoàn thành một lượt luyện nói để hệ thống bắt đầu ghi nhận nhịp phản xạ và các lần sửa câu.' : 'Complete a speaking turn to start tracking your speaking rhythm and sentence repairs.')
                : (language === 'vi' ? 'Đăng nhập để lưu tiến độ, lịch ôn và lịch sử luyện nói trên nhiều thiết bị.' : 'Sign in to save progress, review schedules, and speaking history across devices.')}
            </p>
            {!isAuthenticated && (
              <button onClick={() => openAuthModal('login')} className="shrink-0 rounded-xl bg-accent-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-accent-700 transition-colors">
                {language === 'vi' ? 'Đăng nhập đồng bộ' : 'Sign in to sync'}
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
