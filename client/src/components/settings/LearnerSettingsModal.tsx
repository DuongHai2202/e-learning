'use client';

import React from 'react';
import { useLearning } from '../../context/LearningContext';
import { X, SlidersHorizontal, Volume2, Type, Target, Maximize2 } from 'lucide-react';

export const LearnerSettingsModal: React.FC = () => {
  const {
    isSettingsOpen,
    closeSettings,
    language,
    setLanguage,
    theme,
    toggleTheme,
    textSize,
    setTextSize,
    targetLevel,
    setTargetLevel,
    dailyXpGoal,
    setDailyXpGoal,
    todayXp,
    preferredAccent,
    setPreferredAccent,
    preferredSpeechRate,
    setPreferredSpeechRate,
    preferredNeuralVoice,
    setPreferredNeuralVoice,
    preferredSilencePauseMs,
    setPreferredSilencePauseMs,
    zenMode,
    setZenMode
  } = useLearning();

  if (!isSettingsOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={closeSettings}
    >
      <div
        className="card-editorial w-full max-w-lg p-6 sm:p-7 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-editorial-sand dark:border-editorial-sandDark pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-accent-50 dark:bg-accent-500/15 text-accent-600 dark:text-accent-400 flex items-center justify-center">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-heading text-lg font-bold text-editorial-ink dark:text-white">
                {language === 'vi' ? 'Tùy chỉnh trải nghiệm học' : 'Learner Preferences'}
              </h3>
              <p className="text-xs text-editorial-inkMuted">
                {language === 'vi'
                  ? 'Thiết lập trình độ, giọng đọc và giao diện phù hợp với bạn'
                  : 'Personalize level, voice settings, and study display'}
              </p>
            </div>
          </div>

          <button
            onClick={closeSettings}
            className="p-2 rounded-xl text-editorial-inkMuted hover:text-editorial-ink dark:hover:text-white transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. Target CEFR Level */}
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-xs sm:text-sm font-bold text-editorial-ink dark:text-white">
            <Target className="w-4 h-4 text-accent-500" />
            <span>{language === 'vi' ? 'Trình độ mục tiêu hiện tại' : 'Current Target Level'}</span>
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'A2' as const, labelVi: 'A1–A2 Cơ bản', labelEn: 'A1–A2 Basic' },
              { id: 'B1-B2' as const, labelVi: 'B1–B2 Giao tiếp', labelEn: 'B1–B2 Intermediate' },
              { id: 'C1' as const, labelVi: 'C1–C2 Chuyên sâu', labelEn: 'C1–C2 Advanced' }
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setTargetLevel(item.id)}
                className={`p-2.5 rounded-xl border text-xs font-semibold text-center transition-colors ${
                  targetLevel === item.id
                    ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink border-transparent'
                    : 'bg-editorial-cream dark:bg-editorial-dark border-editorial-sand dark:border-editorial-sandDark text-editorial-inkMuted hover:border-accent-500'
                }`}
              >
                {language === 'vi' ? item.labelVi : item.labelEn}
              </button>
            ))}
          </div>
        </div>

        {/* 2. Daily XP Goal */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs sm:text-sm">
            <label className="font-bold text-editorial-ink dark:text-white">
              {language === 'vi' ? 'Mục tiêu luyện tập mỗi ngày' : 'Daily Study Goal'}
            </label>
            <span className="font-semibold text-accent-600 dark:text-accent-400">
              {language === 'vi' ? `Hôm nay: ${todayXp} / ${dailyXpGoal} XP` : `Today: ${todayXp} / ${dailyXpGoal} XP`}
            </span>
          </div>
          <div className="w-full h-1.5 bg-editorial-cream dark:bg-editorial-dark rounded-full overflow-hidden">
            <div
              className="h-full bg-accent-500 transition-all rounded-full"
              style={{ width: `${Math.min(100, Math.round((todayXp / dailyXpGoal) * 100))}%` }}
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { xp: 30, vi: '30 XP · Nhẹ nhàng', en: '30 XP · Casual' },
              { xp: 60, vi: '60 XP · Đều đặn', en: '60 XP · Regular' },
              { xp: 120, vi: '120 XP · Tăng tốc', en: '120 XP · Intense' }
            ].map((g) => (
              <button
                key={g.xp}
                onClick={() => setDailyXpGoal(g.xp)}
                className={`p-2.5 rounded-xl border text-xs font-semibold text-center transition-colors ${
                  dailyXpGoal === g.xp
                    ? 'bg-accent-500 text-white border-transparent'
                    : 'bg-editorial-cream dark:bg-editorial-dark border-editorial-sand dark:border-editorial-sandDark text-editorial-inkMuted hover:border-accent-500'
                }`}
              >
                {language === 'vi' ? g.vi : g.en}
              </button>
            ))}
          </div>
        </div>

        {/* 3. Voice Accent & Speed */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-editorial-ink dark:text-white">
              <Volume2 className="w-4 h-4 text-accent-500" />
              <span>{language === 'vi' ? 'Giọng đọc ưu tiên' : 'Preferred Accent'}</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'en-US' as const, vi: 'Mỹ (US)', en: 'US English' },
                { id: 'en-GB' as const, vi: 'Anh (UK)', en: 'UK English' }
              ].map((a) => (
                <button
                  key={a.id}
                  onClick={() => setPreferredAccent(a.id)}
                  className={`p-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                    preferredAccent === a.id
                      ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink border-transparent'
                      : 'bg-editorial-cream dark:bg-editorial-dark border-editorial-sand dark:border-editorial-sandDark text-editorial-inkMuted'
                  }`}
                >
                  {language === 'vi' ? a.vi : a.en}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs sm:text-sm font-bold text-editorial-ink dark:text-white">
              {language === 'vi' ? 'Tốc độ đọc mặc định' : 'Speech Rate'}
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { val: 0.75, label: '0.75x' },
                { val: 0.95, label: '0.95x' },
                { val: 1.1, label: '1.1x' }
              ].map((r) => (
                <button
                  key={r.val}
                  onClick={() => setPreferredSpeechRate(r.val)}
                  className={`p-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                    Math.abs(preferredSpeechRate - r.val) < 0.05
                      ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink border-transparent'
                      : 'bg-editorial-cream dark:bg-editorial-dark border-editorial-sand dark:border-editorial-sandDark text-editorial-inkMuted'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 3b. Voice AI Model & Silence Auto-Send */}
        <div className="space-y-3 pt-1">
          <div className="space-y-2">
            <label className="block text-xs sm:text-sm font-bold text-editorial-ink dark:text-white">
              {language === 'vi' ? 'Giọng nói AI (Voice Chat)' : 'Voice AI Persona'}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {[
                { id: 'Aoede' as const, vi: 'Aoede · Ấm áp', en: 'Aoede (Warm)' },
                { id: 'Kore' as const, vi: 'Kore · Rõ ràng', en: 'Kore (Clear)' },
                { id: 'Puck' as const, vi: 'Puck · Nam tính', en: 'Puck (Male)' },
                { id: 'browser' as const, vi: 'Tức thì (Máy)', en: 'Instant Local' }
              ].map((v) => (
                <button
                  key={v.id}
                  onClick={() => setPreferredNeuralVoice(v.id)}
                  className={`p-2 rounded-xl border text-[11px] font-semibold text-center transition-colors ${
                    preferredNeuralVoice === v.id
                      ? 'bg-accent-500 text-white border-transparent'
                      : 'bg-editorial-cream dark:bg-editorial-dark border-editorial-sand dark:border-editorial-sandDark text-editorial-inkMuted hover:border-accent-500'
                  }`}
                >
                  {language === 'vi' ? v.vi : v.en}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs sm:text-sm font-bold text-editorial-ink dark:text-white">
              {language === 'vi' ? 'Độ chờ ngưng nói để tự gửi' : 'Silence Pause Before Auto-Send'}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { ms: 1400, vi: '1.4s · Nhanh', en: '1.4s · Fast' },
                { ms: 2000, vi: '2.0s · Tự nhiên', en: '2.0s · Natural' },
                { ms: 2800, vi: '2.8s · Chờ nghĩ', en: '2.8s · Relaxed' }
              ].map((p) => (
                <button
                  key={p.ms}
                  onClick={() => setPreferredSilencePauseMs(p.ms)}
                  className={`p-2 rounded-xl border text-xs font-semibold text-center transition-colors ${
                    preferredSilencePauseMs === p.ms
                      ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink border-transparent'
                      : 'bg-editorial-cream dark:bg-editorial-dark border-editorial-sand dark:border-editorial-sandDark text-editorial-inkMuted'
                  }`}
                >
                  {language === 'vi' ? p.vi : p.en}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 4. Text Size & Display */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-editorial-ink dark:text-white">
              <Type className="w-4 h-4 text-accent-500" />
              <span>{language === 'vi' ? 'Cỡ chữ hiển thị' : 'Font Size'}</span>
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 's' as const, vi: 'Nhỏ', en: 'Small' },
                { id: 'm' as const, vi: 'Vừa', en: 'Medium' },
                { id: 'l' as const, vi: 'Lớn', en: 'Large' }
              ].map((sz) => (
                <button
                  key={sz.id}
                  onClick={() => setTextSize(sz.id)}
                  className={`p-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                    textSize === sz.id
                      ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink border-transparent'
                      : 'bg-editorial-cream dark:bg-editorial-dark border-editorial-sand dark:border-editorial-sandDark text-editorial-inkMuted'
                  }`}
                >
                  {language === 'vi' ? sz.vi : sz.en}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs sm:text-sm font-bold text-editorial-ink dark:text-white">
              {language === 'vi' ? 'Ngôn ngữ & Giao diện' : 'Language & Theme'}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setLanguage(language === 'vi' ? 'en' : 'vi')}
                className="p-2.5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark text-xs font-semibold text-editorial-ink dark:text-white"
              >
                {language === 'vi' ? 'Tiếng Việt' : 'English'}
              </button>
              <button
                onClick={toggleTheme}
                className="p-2.5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark text-xs font-semibold text-editorial-ink dark:text-white"
              >
                {theme === 'dark' ? (language === 'vi' ? 'Nền tối' : 'Dark') : (language === 'vi' ? 'Nền sáng' : 'Light')}
              </button>
            </div>
          </div>
        </div>

        {/* 5. Zen Mode Toggle */}
        <div className="p-3.5 rounded-2xl bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Maximize2 className="w-4 h-4 text-accent-500 shrink-0" />
            <div>
              <div className="text-xs sm:text-sm font-bold text-editorial-ink dark:text-white">
                {language === 'vi' ? 'Chế độ tập trung (Zen Mode)' : 'Zen Focus Mode'}
              </div>
              <div className="text-xs text-editorial-inkMuted">
                {language === 'vi' ? 'Ẩn thanh tiêu đề phía trên khi đang làm bài' : 'Hide the top navigation bar while studying'}
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              setZenMode((z) => !z);
              closeSettings();
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
              zenMode
                ? 'bg-accent-500 text-white'
                : 'bg-white dark:bg-editorial-darkSoft border border-editorial-sand dark:border-editorial-sandDark text-editorial-ink dark:text-white'
            }`}
          >
            {zenMode ? (language === 'vi' ? 'Đang bật' : 'On') : (language === 'vi' ? 'Bật ngay' : 'Enable')}
          </button>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            onClick={closeSettings}
            className="px-5 py-2.5 rounded-xl bg-accent-500 hover:bg-accent-600 text-white text-sm font-semibold transition-colors"
          >
            {language === 'vi' ? 'Xong' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
};
