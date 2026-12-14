'use client';

import React, { useState } from 'react';
import { SpeakingEvaluationResult } from '../../lib/aiService';
import { AccentType, speakEnglish } from '../../utils/speech';
import {
  TrendingUp,
  SpellCheck,
  Volume2,
  BookmarkPlus,
  CheckCircle2,
  Mic,
  MicOff,
  PlusCircle,
  BookOpen,
  AlertTriangle,
  Target,
  Layers,
  Headphones
} from 'lucide-react';

interface SpeakingCoachPanelProps {
  evaluation: SpeakingEvaluationResult;
  turnEvaluations: SpeakingEvaluationResult[];
  globalLang: 'vi' | 'en';
  levelMode: 'auto' | 'manual';
  tutorLevel: string;
  accent: AccentType;
  speechRate: number;
  savedMistakeIds: Record<string, boolean>;
  isShadowing: boolean;
  shadowTranscript: string;
  shadowResult: {
    percent: number;
    wordStates: Array<{ word: string; matched: boolean }>;
  } | null;
  savingSrsKey?: string | null;
  compact?: boolean;
  userAudioUrl?: string;
  onSaveToSrs: (word: string, rule: string, example: string) => void;
  onStartShadowing: (targetSentence?: string) => void;
  onOpenDictionary: (word: string) => void;
  onJumpToGrammarLesson?: (lessonId: string) => void;
  renderInteractiveText: (text: string) => React.ReactNode;
}

export const SpeakingCoachPanel: React.FC<SpeakingCoachPanelProps> = ({
  evaluation,
  turnEvaluations,
  globalLang,
  levelMode,
  tutorLevel,
  accent,
  speechRate,
  savedMistakeIds,
  isShadowing,
  shadowTranscript,
  shadowResult,
  savingSrsKey = null,
  compact = false,
  userAudioUrl,
  onSaveToSrs,
  onStartShadowing,
  onOpenDictionary,
  onJumpToGrammarLesson,
  renderInteractiveText
}) => {
  const [activeTab, setActiveTab] = useState<'diagnosis' | 'fixes' | 'upgrade'>('fixes');

  const detLevel = evaluation.detectedCefr || evaluation.cefrLevel || 'B1';
  const nextLevel = evaluation.adaptedTargetCefr || 'B1+';
  const mistakesList = evaluation.diagnosedMistakes || [];
  const spellingCount = mistakesList.filter((m) =>
    ['spelling', 'capitalization', 'contraction', 'article'].includes(m.category || '')
  ).length;

  const ladder = evaluation.elevationLadder || {
    corrected: evaluation.correctedSentence || evaluation.nativeUpgrade,
    naturalNative: evaluation.levelUpVersion?.sentence || evaluation.nativeUpgrade,
    advancedExecutive: evaluation.levelUpVersion?.sentence || evaluation.nativeUpgrade
  };
  const nextAction = evaluation.nextLearningAction;
  const nextActionInstruction = nextAction
    ? globalLang === 'vi'
      ? nextAction.instructionVi || nextAction.instruction
      : nextAction.instruction
    : '';
  const nextActionHint = nextAction
    ? globalLang === 'vi'
      ? nextAction.supportHintVi || nextAction.supportHint
      : nextAction.supportHint
    : '';
  const nextActionCriteria = nextAction
    ? globalLang === 'vi'
      ? nextAction.successCriteriaVi?.length
        ? nextAction.successCriteriaVi
        : nextAction.successCriteria
      : nextAction.successCriteria
    : [];

  const getMistakeBadgeLabel = (cat?: string) => {
    switch (cat) {
      case 'spelling':
      case 'capitalization':
      case 'contraction':
        return globalLang === 'vi' ? 'Chính tả' : 'Spelling';
      case 'article':
        return globalLang === 'vi' ? 'Mạo từ' : 'Article';
      case 'preposition':
        return globalLang === 'vi' ? 'Giới từ' : 'Preposition';
      case 'tense':
        return globalLang === 'vi' ? 'Chia thì' : 'Tense';
      case 'word_choice':
        return globalLang === 'vi' ? 'Dùng từ' : 'Word Choice';
      default:
        return globalLang === 'vi' ? 'Ngữ pháp' : 'Grammar';
    }
  };

  const pillars = evaluation.skillBreakdown
    ? [
        {
          id: 'fluency',
          label: globalLang === 'vi' ? 'Trôi chảy' : 'Fluency',
          data: evaluation.skillBreakdown.fluency
        },
        {
          id: 'grammar',
          label: globalLang === 'vi' ? 'Ngữ pháp' : 'Grammar',
          data: evaluation.skillBreakdown.grammar
        },
        {
          id: 'lexical',
          label: globalLang === 'vi' ? 'Từ vựng' : 'Lexical',
          data: evaluation.skillBreakdown.lexical
        },
        {
          id: 'mechanics',
          label: globalLang === 'vi' ? 'Chính tả' : 'Mechanics',
          data: evaluation.skillBreakdown.mechanics
        }
      ]
    : [
        {
          id: 'fluency',
          label: globalLang === 'vi' ? 'Trôi chảy' : 'Fluency',
          data: { score: evaluation.fluencyScore, cefr: detLevel, diagnosis: '' }
        },
        {
          id: 'grammar',
          label: globalLang === 'vi' ? 'Ngữ pháp' : 'Grammar',
          data: { score: evaluation.grammarScore, cefr: detLevel, diagnosis: '' }
        },
        {
          id: 'lexical',
          label: globalLang === 'vi' ? 'Từ vựng' : 'Lexical',
          data: { score: evaluation.vocabularyScore, cefr: detLevel, diagnosis: '' }
        },
        {
          id: 'mechanics',
          label: globalLang === 'vi' ? 'Chính tả' : 'Mechanics',
          data: { score: evaluation.spellingScore ?? 90, cefr: detLevel, diagnosis: '' }
        }
      ];

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      {/* 1. Always-visible Live Adaptive CEFR & IELTS Calibration Strip */}
      <div className="border-l-2 border-accent-500 border-y border-r border-accent-500/25 bg-white/70 p-3 dark:border-accent-500/25 dark:bg-editorial-darkSoft/70 space-y-2 text-xs">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="font-bold text-accent-700 dark:text-accent-300 inline-flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>
              {globalLang === 'vi'
                ? `CEFR thực tế: ${detLevel} → Mục tiêu ${nextLevel}`
                : `Detected: ${detLevel} → Target ${nextLevel}`}
            </span>
          </span>
          <div className="flex items-center gap-1.5">
            {evaluation.estimatedIeltsBand && (
              <span className="px-2 py-0.5 rounded-md bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink text-[10px] font-bold">
                IELTS ~{evaluation.estimatedIeltsBand}
              </span>
            )}
            <span className="px-2 py-0.5 rounded-md bg-white dark:bg-editorial-dark border border-editorial-sand text-[10px] font-bold text-editorial-ink dark:text-slate-200">
              {evaluation.levelStatus === 'level_up'
                ? globalLang === 'vi'
                   ? '↑ Vừa tiến bộ'
                   : '↑ Progressed'
                : levelMode === 'auto'
                ? globalLang === 'vi'
                  ? 'Thích ứng tự động'
                  : 'Auto-Adapted'
                : globalLang === 'vi'
                  ? `Mức ${tutorLevel}`
                  : `Level ${tutorLevel}`}
            </span>
          </div>
        </div>

        {evaluation.adaptationNote && (
          <p className="text-[11px] text-editorial-inkMuted dark:text-slate-300 leading-relaxed">
            {evaluation.adaptationNote}
          </p>
        )}

        {/* Turn-by-turn CEFR progression trail */}
        {turnEvaluations.length > 1 && (
          <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-accent-500/15 text-[10px]">
            <span className="font-semibold text-editorial-inkMuted">
              {globalLang === 'vi' ? 'Quỹ đạo:' : 'Trajectory:'}
            </span>
            {turnEvaluations.slice(-5).map((te, idx) => (
              <React.Fragment key={idx}>
                {idx > 0 && <span className="text-editorial-inkMuted">→</span>}
                <span className="px-1.5 py-0.5 rounded bg-white dark:bg-editorial-dark border border-editorial-sand font-bold text-editorial-ink dark:text-white">
                  L{Math.max(1, turnEvaluations.length - Math.min(5, turnEvaluations.length) + idx + 1)}: {te.detectedCefr || te.cefrLevel}
                </span>
              </React.Fragment>
            ))}
          </div>
        )}
      </div>

      {/* Placement Verdict Card (if Placement Check reached verdict) */}
      {evaluation.placementVerdict && evaluation.placementVerdict.cefrBand && (
        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-50 to-accent-50/60 dark:from-emerald-500/15 dark:to-accent-500/10 border border-emerald-500/35 text-xs space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-heading font-bold text-emerald-800 dark:text-emerald-300">
              {globalLang === 'vi' ? 'Kết luận kiểm tra trình độ nói' : 'Speaking placement verdict'}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white font-bold text-[11px]">
              CEFR {evaluation.placementVerdict.cefrBand} · IELTS ~{evaluation.placementVerdict.ieltsBand}
            </span>
          </div>
          <div className="space-y-1 text-[11px] text-editorial-ink dark:text-slate-200">
            <div><strong>{globalLang === 'vi' ? 'Điểm mạnh:' : 'Strength:'}</strong> {evaluation.placementVerdict.strength}</div>
            <div><strong>{globalLang === 'vi' ? 'Khoảng trống:' : 'Gap:'}</strong> {evaluation.placementVerdict.gap}</div>
            <div className="text-accent-700 dark:text-accent-300 font-semibold">
              {globalLang === 'vi' ? 'Bước học tiếp:' : 'Next step:'} {evaluation.placementVerdict.studyPlan}
            </div>
          </div>
        </div>
      )}

      {/* Speech Telemetry (WPM, Fillers, Memory & Self-Audio Replay) */}
      {(evaluation.speechTelemetry || userAudioUrl || evaluation.memoryContext) && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          {evaluation.speechTelemetry && evaluation.speechTelemetry.wpm > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-white dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark font-semibold text-editorial-ink dark:text-slate-200">
              {evaluation.speechTelemetry.wpm} WPM · {evaluation.speechTelemetry.paceLabel}
            </span>
          )}
          {evaluation.speechTelemetry && evaluation.speechTelemetry.fillerCount > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-500/15 border border-amber-500/30 font-semibold text-amber-800 dark:text-amber-300">
              {globalLang === 'vi'
                ? `${evaluation.speechTelemetry.fillerCount} từ đệm (${evaluation.speechTelemetry.fillerWords.join(', ')})`
                : `${evaluation.speechTelemetry.fillerCount} filler(s)`}
            </span>
          )}
          {userAudioUrl && (
            <button
              type="button"
              onClick={() => {
                const a = new Audio(userAudioUrl);
                a.play().catch(() => {});
              }}
              className="px-2.5 py-1 rounded-full bg-accent-50 dark:bg-accent-500/15 border border-accent-500/30 font-bold text-accent-700 dark:text-accent-300 inline-flex items-center gap-1 hover:bg-accent-500 hover:text-white transition-colors"
            >
              <Volume2 className="w-3 h-3" />
              <span>{globalLang === 'vi' ? 'Nghe lại giọng mình' : 'Play my voice'}</span>
            </button>
          )}
          {evaluation.memoryContext &&
            ((evaluation.memoryContext.weakSpots?.length || 0) > 0 ||
              (evaluation.memoryContext.targetWords?.length || 0) > 0) && (
              <span className="px-2.5 py-1 rounded-full bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand text-editorial-inkMuted">
                {globalLang === 'vi' ? 'Đã liên kết Error Vault và SRS' : 'Linked Error Vault and SRS'}
              </span>
            )}
        </div>
      )}

      {/* Applied Mastery Bonus Banner */}
      {evaluation.appliedMastery && evaluation.appliedMastery.matchedPhrases.length > 0 && (
        <div className="p-2.5 rounded-xl bg-growth-50 dark:bg-growth-500/15 border border-growth-500/35 text-xs text-growth-700 dark:text-growth-300 flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-growth-500 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="font-bold">{evaluation.appliedMastery.praise}</div>
          </div>
        </div>
      )}

      {/* One executable upgrade step: diagnose -> retrieve -> transfer. */}
      {nextAction && (
        <div className="p-3.5 rounded-2xl bg-accent-50/70 dark:bg-accent-500/10 border border-accent-500/30 space-y-2.5 text-xs">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="font-bold text-accent-700 dark:text-accent-300 inline-flex items-center gap-1.5">
                <Target className="w-4 h-4 shrink-0" />
                <span>{globalLang === 'vi' ? 'Bước luyện tiếp theo' : 'Next practice step'}</span>
              </div>
              <div className="mt-0.5 font-semibold text-editorial-ink dark:text-white">
                {globalLang === 'vi' ? nextAction.titleVi || nextAction.title : nextAction.title}
              </div>
            </div>
            {nextAction.type !== 'confirm_transcript' && (
              <span className="px-2 py-0.5 rounded-full bg-white dark:bg-editorial-dark border border-accent-500/25 text-[10px] font-bold text-accent-700 dark:text-accent-300 whitespace-nowrap">
                {nextAction.type === 'repair_and_reuse'
                  ? globalLang === 'vi' ? 'Sửa → dùng lại' : 'Repair → reuse'
                  : nextAction.type === 'transfer'
                    ? globalLang === 'vi' ? 'Chuyển ngữ cảnh' : 'Transfer'
                    : globalLang === 'vi' ? 'Mở rộng' : 'Extend'}
              </span>
            )}
          </div>
          <p className="text-editorial-ink dark:text-slate-200 leading-relaxed">{nextActionInstruction}</p>

          {nextAction.targetPattern && (
            <div className="px-2.5 py-1.5 rounded-xl bg-white/80 dark:bg-editorial-dark border border-accent-500/20 font-mono text-[11px] font-semibold text-accent-700 dark:text-accent-300 break-words">
              {nextAction.targetPattern}
            </div>
          )}

          {nextActionCriteria && nextActionCriteria.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {nextActionCriteria.slice(0, 4).map((criterion, index) => (
                <span key={`${criterion}-${index}`} className="px-2 py-1 rounded-lg bg-white/80 dark:bg-editorial-dark border border-editorial-sand text-[10px] font-semibold text-editorial-inkMuted dark:text-slate-300">
                  {criterion}
                </span>
              ))}
            </div>
          )}

          {nextActionHint && (
            <p className="text-[11px] text-editorial-inkMuted dark:text-slate-300">
              {globalLang === 'vi' ? 'Gợi ý hỗ trợ: ' : 'Support: '}{nextActionHint}
            </p>
          )}

          {nextAction.targetSentence && (
            <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
              <p className="italic text-editorial-ink dark:text-slate-100 leading-relaxed min-w-0 flex-1">
                “{nextAction.targetSentence}”
              </p>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => speakEnglish(nextAction.targetSentence!, accent, speechRate)}
                  className="px-2.5 py-1 rounded-lg border border-accent-500/25 bg-white dark:bg-editorial-dark text-accent-700 dark:text-accent-300 font-semibold inline-flex items-center gap-1"
                >
                  <Volume2 className="w-3 h-3" />
                  <span>{globalLang === 'vi' ? 'Nghe mẫu' : 'Listen'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onStartShadowing(nextAction.targetSentence)}
                  className={`px-2.5 py-1 rounded-lg font-bold inline-flex items-center gap-1 ${isShadowing ? 'bg-pitfall-500 text-white' : 'bg-growth-600 text-white'}`}
                >
                  <Mic className="w-3 h-3" />
                  <span>{isShadowing ? '...' : globalLang === 'vi' ? 'Nói theo mẫu' : 'Drill'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Focused Sub-Navigation Tabs inside Coach Panel */}
      <div role="tablist" aria-label={globalLang === 'vi' ? 'Các lớp phản hồi' : 'Feedback layers'} className="grid grid-cols-3 gap-3 border-b border-editorial-sand dark:border-editorial-sandDark text-[11px] font-bold">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'fixes'}
          onClick={() => setActiveTab('fixes')}
          className={`border-b-2 py-2 px-1 transition-colors flex items-center justify-center gap-1 ${
            activeTab === 'fixes'
              ? 'border-accent-600 text-accent-700 dark:border-accent-300 dark:text-accent-300'
              : 'border-transparent text-editorial-inkMuted hover:border-editorial-sand hover:text-editorial-ink'
          }`}
        >
          <SpellCheck className="w-3.5 h-3.5 text-pitfall-500" />
          <span>
            {globalLang === 'vi'
              ? `Sửa lỗi (${mistakesList.length})`
              : `Fixes (${mistakesList.length})`}
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'upgrade'}
          onClick={() => setActiveTab('upgrade')}
          className={`border-b-2 py-2 px-1 transition-colors flex items-center justify-center gap-1 ${
            activeTab === 'upgrade'
              ? 'border-accent-600 text-accent-700 dark:border-accent-300 dark:text-accent-300'
              : 'border-transparent text-editorial-inkMuted hover:border-editorial-sand hover:text-editorial-ink'
          }`}
        >
          <Layers className="w-3.5 h-3.5 text-accent-500" />
          <span>{globalLang === 'vi' ? 'Câu tự nhiên hơn' : 'Natural phrasing'}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'diagnosis'}
          onClick={() => setActiveTab('diagnosis')}
          className={`border-b-2 py-2 px-1 transition-colors flex items-center justify-center gap-1 ${
            activeTab === 'diagnosis'
              ? 'border-accent-600 text-accent-700 dark:border-accent-300 dark:text-accent-300'
              : 'border-transparent text-editorial-inkMuted hover:border-editorial-sand hover:text-editorial-ink'
          }`}
        >
          <Target className="w-3.5 h-3.5 text-growth-500" />
          <span>{globalLang === 'vi' ? '4 Trụ cột' : 'Rubric'}</span>
        </button>
      </div>

      {/* TAB 1: SPELLING / GRAMMAR / INLINE DIFF / PRONUNCIATION IPA */}
      {activeTab === 'fixes' && (
        <div className="space-y-3">
          {/* Word-by-Word Visual Diff */}
          {evaluation.wordDiff && evaluation.wordDiff.some((d) => d.kind !== 'equal') && (
            <div className="p-3 rounded-xl bg-white dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark space-y-1.5 text-xs">
              <div className="text-[10px] font-bold uppercase tracking-wide text-editorial-inkMuted">
                {globalLang === 'vi' ? 'So sánh từng chữ (Gốc vs Đã sửa)' : 'Word-by-Word Diff'}
              </div>
              <div className="leading-relaxed flex flex-wrap gap-x-1 gap-y-1">
                {evaluation.wordDiff.map((seg, i) => {
                  if (seg.kind === 'delete') {
                    return (
                      <span
                        key={i}
                        className="px-1.5 py-0.5 rounded bg-pitfall-50 dark:bg-pitfall-500/20 text-pitfall-600 line-through decoration-pitfall-500"
                      >
                        {seg.text}
                      </span>
                    );
                  }
                  if (seg.kind === 'insert') {
                    return (
                      <span
                        key={i}
                        className="px-1.5 py-0.5 rounded bg-growth-50 dark:bg-growth-500/20 text-growth-700 dark:text-growth-300 font-bold"
                      >
                        {seg.text}
                      </span>
                    );
                  }
                  return (
                    <span key={i} className="text-editorial-ink dark:text-slate-200 py-0.5">
                      {seg.text}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Clean Corrected Sentence */}
          {evaluation.correctedSentence && (
            <div className="p-3 rounded-xl bg-growth-50/70 dark:bg-growth-500/10 border border-growth-500/30 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wide text-growth-600 dark:text-growth-400">
                  {globalLang === 'vi' ? 'Câu sửa hoàn chỉnh' : 'Clean corrected sentence'}
                </span>
                <div className="flex items-center gap-2">
                  {typeof evaluation.spellingScore === 'number' && spellingCount > 0 && (
                    <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300">
                      {globalLang === 'vi' ? `Chính tả ${evaluation.spellingScore}%` : `Spelling ${evaluation.spellingScore}%`}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => speakEnglish(evaluation.correctedSentence!, accent, speechRate)}
                    className="text-[11px] font-semibold text-growth-600 hover:underline inline-flex items-center gap-1"
                  >
                    <Volume2 className="w-3 h-3" />
                    <span>{globalLang === 'vi' ? 'Nghe' : 'Listen'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartShadowing(evaluation.correctedSentence!)}
                    className="px-2 py-0.5 rounded-full bg-growth-600 text-white text-[10px] font-bold inline-flex items-center gap-1"
                    title={globalLang === 'vi' ? 'Nói lại câu đúng ngay để sửa thói quen' : 'Repeat corrected sentence'}
                  >
                    <Mic className="w-2.5 h-2.5" />
                    <span>{isShadowing ? '...' : globalLang === 'vi' ? 'Nói lại cho chuẩn' : 'Repair Drill'}</span>
                  </button>
                </div>
              </div>
              <p className="font-semibold text-editorial-ink dark:text-white leading-relaxed">
                "{renderInteractiveText(evaluation.correctedSentence)}"
              </p>
            </div>
          )}

          {mistakesList.length > 0 && (
            <div className="border-l-2 border-pitfall-500 border-y border-r border-pitfall-500/25 bg-pitfall-50/50 p-3 dark:border-pitfall-500/25 dark:bg-pitfall-500/10 text-xs space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-pitfall-700 dark:text-pitfall-300">
                  {globalLang === 'vi' ? 'Ưu tiên sửa trước' : 'Fix this first'}
                </span>
                <span className="font-mono text-[10px] font-bold text-editorial-inkMuted">
                  01 / {String(mistakesList.length).padStart(2, '0')}
                </span>
              </div>
              <div className="font-semibold text-editorial-ink dark:text-white">
                <span className="line-through text-pitfall-600">{mistakesList[0].original}</span>
                <span className="mx-1.5 text-editorial-inkMuted">→</span>
                <span className="text-growth-700 dark:text-growth-300">{mistakesList[0].correction}</span>
              </div>
              <p className="text-[11px] leading-relaxed text-editorial-inkMuted dark:text-slate-300">
                {mistakesList[0].reason}
              </p>
            </div>
          )}

          {/* Detailed Categorized Mistakes */}
          {mistakesList.length > 0 ? (
            <div className="space-y-2">
              {mistakesList.map((m, i) => {
                const saved = savedMistakeIds[m.correction];
                const saving = savingSrsKey === m.correction;
                const isSpell = ['spelling', 'capitalization', 'contraction'].includes(m.category || '');
                return (
                  <div
                    key={i}
                    className="p-2.5 rounded-xl bg-pitfall-50/80 dark:bg-pitfall-500/10 border border-pitfall-500/20 text-xs space-y-1"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                            isSpell
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                              : 'bg-pitfall-100 text-pitfall-700 dark:bg-pitfall-500/25 dark:text-pitfall-300'
                          }`}
                        >
                          {getMistakeBadgeLabel(m.category)}
                        </span>
                        <span className="line-through text-pitfall-600">{m.original}</span>
                        <span className="font-bold text-growth-600">→ {m.correction}</span>
                      </div>
                      <button
                        type="button"
                        disabled={saved || saving}
                        onClick={() =>
                          onSaveToSrs(m.correction, m.reason, evaluation.correctedSentence || evaluation.nativeUpgrade)
                        }
                        className="px-2 py-0.5 rounded-lg bg-white dark:bg-editorial-dark border border-editorial-sand text-[10px] font-semibold text-accent-600 disabled:text-growth-600 shrink-0 inline-flex items-center gap-1"
                      >
                        <BookmarkPlus className="w-3 h-3" />
                        <span>{saving ? (globalLang === 'vi' ? 'Đang lưu' : 'Saving') : saved ? (globalLang === 'vi' ? 'Đã lưu' : 'Saved') : (globalLang === 'vi' ? 'Lưu ôn' : 'Save')}</span>
                      </button>
                    </div>
                    <p className="text-[11px] text-editorial-inkMuted dark:text-slate-300">{m.reason}</p>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-2.5 rounded-xl bg-growth-50 dark:bg-growth-500/15 border border-growth-500/30 text-xs font-semibold text-growth-600 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {globalLang === 'vi'
                   ? 'Chính tả và ngữ pháp không có lỗi rõ ràng. Bạn có thể xem thêm cách diễn đạt tự nhiên hơn.'
                   : 'No spelling or grammar slips found. You can review a more natural phrasing.'}
              </span>
            </div>
          )}

          {/* Recurring Mistake Habits Alert */}
          {evaluation.recurringErrors && evaluation.recurringErrors.length > 0 && (
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-500/30 text-xs space-y-1.5">
              <div className="font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{globalLang === 'vi' ? 'Cảnh báo thói quen lặp lại:' : 'Recurring Habit Alert:'}</span>
              </div>
              {evaluation.recurringErrors.map((re, idx) => (
                <div key={idx} className="text-[11px] space-y-0.5">
                  <div className="font-semibold text-editorial-ink dark:text-white">
                    • {re.pattern} ({re.count}x)
                  </div>
                  <div className="text-editorial-inkMuted dark:text-slate-300">{re.advice}</div>
                </div>
              ))}
            </div>
          )}

          {/* Multimodal Real Audio Pronunciation Analysis (when Gemini heard real mic audio) */}
          {evaluation.audioPronunciationAnalysis && evaluation.audioPronunciationAnalysis.pronunciationScore > 0 && (
            <div className="p-3 rounded-xl bg-accent-50/70 dark:bg-accent-500/10 border border-accent-500/30 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-accent-700 dark:text-accent-300 inline-flex items-center gap-1.5">
                  <Headphones className="w-3.5 h-3.5" />
                  <span>{globalLang === 'vi' ? 'Chẩn đoán trực tiếp từ audio giọng nói' : 'Direct voice audio diagnosis'}</span>
                </span>
                <span className="px-2 py-0.5 rounded-full bg-white dark:bg-editorial-dark border border-accent-500/30 font-bold text-[11px] text-accent-700">
                  {evaluation.audioPronunciationAnalysis.pronunciationScore}/100
                </span>
              </div>
              {evaluation.audioPronunciationAnalysis.intonationNote && (
                <p className="text-[11px] text-editorial-ink dark:text-slate-200 leading-relaxed">
                  {evaluation.audioPronunciationAnalysis.intonationNote}
                </p>
              )}
              {evaluation.audioPronunciationAnalysis.mispronouncedWords?.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {evaluation.audioPronunciationAnalysis.mispronouncedWords.map((mw, idx) => (
                    <div key={idx} className="p-2 rounded-lg bg-white/90 dark:bg-editorial-dark border border-editorial-sand space-y-0.5 text-[11px]">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-pitfall-600">{mw.word}</span>
                          <span className="ml-1.5 font-mono text-editorial-inkMuted">{mw.ipa}</span>
                          {mw.heardAs && (
                            <span className="ml-2 text-editorial-inkMuted">
                              ({globalLang === 'vi' ? 'nghe thành' : 'heard as'}: "{mw.heardAs}")
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => speakEnglish(mw.word, accent, 0.7)}
                          className="px-2 py-0.5 rounded bg-accent-50 text-accent-600 font-semibold text-[10px]"
                        >
                          Tốc độ 0.7x
                        </button>
                      </div>
                      <div className="text-editorial-inkMuted">{mw.fixTip}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Vietnamese Pronunciation & Stress Watchlist */}
          {evaluation.pronunciationAlerts && evaluation.pronunciationAlerts.length > 0 && (
            <div className="p-3 rounded-xl bg-white dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark space-y-2 text-xs">
              <div className="font-bold text-editorial-ink dark:text-white flex items-center gap-1.5">
                <Headphones className="w-3.5 h-3.5 text-accent-500" />
                <span>{globalLang === 'vi' ? 'Lưu ý phát âm & trọng âm (IPA):' : 'Pronunciation & Stress Watch:'}</span>
              </div>
              <div className="space-y-2">
                {evaluation.pronunciationAlerts.map((pa, idx) => (
                  <div key={idx} className="p-2 rounded-lg bg-editorial-cream dark:bg-editorial-darkSoft space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-accent-600">{pa.word}</span>
                        <span className="ml-2 font-mono text-[11px] text-editorial-inkMuted">{pa.ipa}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => speakEnglish(pa.word, accent, 0.7)}
                          className="px-2 py-0.5 rounded bg-white dark:bg-editorial-dark border border-editorial-sand text-[10px] font-semibold"
                        >
                          0.7x
                        </button>
                        <button
                          type="button"
                          onClick={() => speakEnglish(pa.word, accent, 1.0)}
                          className="p-1 rounded bg-white dark:bg-editorial-dark border border-editorial-sand text-accent-500"
                        >
                          <Volume2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <p className="text-[11px] text-editorial-inkMuted dark:text-slate-300">{pa.pitfall}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: 3-TIER ELEVATION LADDER + GRAMMAR FORMULA + VOCABULARY BOOSTERS */}
      {activeTab === 'upgrade' && (
        <div className="space-y-3">
          {/* 3-Step Elevation Ladder */}
          <div className="p-3 rounded-2xl bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-bold text-accent-600 inline-flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>{globalLang === 'vi' ? 'Ba cách diễn đạt từ đúng đến tự nhiên' : 'Three ways to phrase the idea'}</span>
              </span>
              {evaluation.levelUpVersion?.targetBand && (
                <span className="px-2 py-0.5 rounded bg-accent-500 text-white text-[10px] font-bold">
                  {detLevel} → {evaluation.levelUpVersion.targetBand}
                </span>
              )}
            </div>

            {[
              {
                label: globalLang === 'vi' ? 'Tầng 1 · Chuẩn đúng' : 'Tier 1 · Accurate',
                badgeColor: 'bg-growth-50 text-growth-700',
                text: ladder.corrected
              },
              {
                label: globalLang === 'vi' ? 'Tầng 2 · Tự nhiên bản xứ' : 'Tier 2 · Natural Native',
                badgeColor: 'bg-accent-50 text-accent-700',
                text: ladder.naturalNative
              },
              {
                label: globalLang === 'vi' ? 'Tầng 3 · Chuyên sâu (Band 7.5+ / C1)' : 'Tier 3 · Executive / C1',
                badgeColor: 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink',
                text: ladder.advancedExecutive
              }
            ].map((tier, idx) => (
              <div
                key={idx}
                className="p-2.5 rounded-xl bg-white dark:bg-editorial-darkSoft border border-editorial-sand dark:border-editorial-sandDark space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${tier.badgeColor}`}>{tier.label}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => speakEnglish(tier.text, accent, speechRate)}
                      className="px-2 py-0.5 rounded border border-editorial-sand text-[10px] font-semibold inline-flex items-center gap-1"
                    >
                      <Volume2 className="w-3 h-3 text-accent-500" />
                      <span>{globalLang === 'vi' ? 'Nghe' : 'Listen'}</span>
                    </button>
                    {idx >= 1 && (
                      <button
                        type="button"
                        onClick={() => onStartShadowing(tier.text)}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold inline-flex items-center gap-1 ${
                          isShadowing ? 'bg-pitfall-500 text-white' : 'bg-accent-500 text-white'
                        }`}
                      >
                        {isShadowing ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                        <span>{isShadowing ? '...' : globalLang === 'vi' ? 'Đọc theo' : 'Shadow'}</span>
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-xs sm:text-sm font-medium italic text-editorial-ink dark:text-white leading-relaxed">
                  "{renderInteractiveText(tier.text)}"
                </p>
              </div>
            ))}

            {evaluation.levelUpVersion?.whyBetter && (
              <p className="text-[11px] text-editorial-inkMuted dark:text-slate-300">
                <strong>{globalLang === 'vi' ? 'Vì sao hay hơn: ' : 'Why better: '}</strong>
                {evaluation.levelUpVersion.whyBetter}
              </p>
            )}

            {shadowTranscript && isShadowing && (
              <div className="text-[11px] text-editorial-inkMuted italic">{shadowTranscript}</div>
            )}
            {shadowResult && (
              <div className="p-2 rounded-xl bg-white dark:bg-editorial-darkSoft border border-editorial-sand text-[11px] font-bold text-growth-600 flex items-center justify-between">
                <span>
                  {globalLang === 'vi'
                    ? `Độ khớp đọc theo: ${shadowResult.percent}%`
                    : `Shadowing match: ${shadowResult.percent}%`}
                </span>
                {shadowResult.percent >= 70 && <span>+30 XP</span>}
              </div>
            )}
          </div>

          {/* Transferable Grammar Formula Takeaway */}
          {evaluation.grammarTakeaway && (
            <div className="p-3 rounded-xl bg-white dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-editorial-ink dark:text-white flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-accent-500" />
                  <span>{globalLang === 'vi' ? 'Mẫu cấu trúc áp dụng được ngay' : 'Reusable Structure Formula'}</span>
                </span>
                {evaluation.grammarTakeaway.roadmapTopicHint && (
                  evaluation.grammarTakeaway.roadmapLessonId && onJumpToGrammarLesson ? (
                    <button
                      type="button"
                      onClick={() => onJumpToGrammarLesson(evaluation.grammarTakeaway!.roadmapLessonId!)}
                      className="text-[10px] font-bold text-accent-600 hover:underline inline-flex items-center gap-1"
                    >
                      <span>{globalLang === 'vi' ? `Ôn: ${evaluation.grammarTakeaway.roadmapTopicHint} →` : `Study: ${evaluation.grammarTakeaway.roadmapTopicHint} →`}</span>
                    </button>
                  ) : (
                    <span className="text-[10px] font-semibold text-accent-600">
                      {evaluation.grammarTakeaway.roadmapTopicHint}
                    </span>
                  )
                )}
              </div>
              <div className="px-2.5 py-1.5 rounded-lg bg-accent-50/80 dark:bg-accent-500/15 font-mono text-[11px] font-bold text-accent-700 dark:text-accent-300">
                {evaluation.grammarTakeaway.formula}
              </div>
              <p className="text-[11px] text-editorial-inkMuted dark:text-slate-300">
                {evaluation.grammarTakeaway.explanation}
              </p>
              {!compact && evaluation.grammarTakeaway.examples?.length > 0 && (
                <div className="space-y-1 pt-1 border-t border-editorial-sand dark:border-editorial-sandDark">
                  {evaluation.grammarTakeaway.examples.slice(0, 2).map((ex, i) => (
                    <div key={i} className="flex items-center justify-between gap-2 text-[11px] text-editorial-ink dark:text-slate-200">
                      <span>• {ex}</span>
                      <button
                        type="button"
                        onClick={() => speakEnglish(ex, accent, speechRate)}
                        className="text-accent-500 shrink-0"
                      >
                        <Volume2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Expanded Phrases & Collocations */}
          {evaluation.expandedPhrases && evaluation.expandedPhrases.length > 0 && (
            <div className="space-y-1.5 text-xs">
              <div className="font-bold text-editorial-ink dark:text-white flex items-center gap-1.5">
                <PlusCircle className="w-3.5 h-3.5 text-growth-500" />
                <span>{globalLang === 'vi' ? 'Cụm từ ăn điểm (thử dùng ở lượt sau):' : 'Vocabulary Boosters (use next turn):'}</span>
              </div>
              <div className="space-y-1.5">
                {evaluation.expandedPhrases.map((ep, idx) => {
                  const savedPhrase = savedMistakeIds[ep.phrase];
                  const savingPhrase = savingSrsKey === ep.phrase;
                  return (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-white dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-1.5 py-0.5 rounded bg-growth-50 dark:bg-growth-500/15 text-growth-600 text-[10px] font-bold">
                            {ep.cefr}
                          </span>
                          <button
                            type="button"
                            onClick={() => onOpenDictionary(ep.phrase)}
                            className="font-bold text-editorial-ink dark:text-white hover:text-accent-600 hover:underline text-left"
                          >
                            {ep.phrase}
                          </button>
                        </div>
                        <button
                          type="button"
                          disabled={savedPhrase || savingPhrase}
                          onClick={() => onSaveToSrs(ep.phrase, ep.meaning, ep.example)}
                          className="px-2 py-0.5 rounded-lg border border-editorial-sand text-[10px] font-semibold text-accent-600 disabled:text-growth-600 shrink-0"
                        >
                          {savingPhrase ? (globalLang === 'vi' ? 'Đang lưu' : 'Saving') : savedPhrase ? (globalLang === 'vi' ? 'Đã lưu' : 'Saved') : (globalLang === 'vi' ? 'Lưu ôn' : 'Save')}
                        </button>
                      </div>
                      <div className="text-[11px] text-editorial-inkMuted">{ep.meaning}</div>
                      {!compact && ep.example && (
                        <div className="text-[11px] italic text-editorial-ink dark:text-slate-300 flex items-center justify-between gap-2">
                          <span>"{ep.example}"</span>
                          <button
                            type="button"
                            onClick={() => speakEnglish(ep.example, accent, speechRate)}
                            className="text-accent-500 shrink-0"
                          >
                            <Volume2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: 4-PILLAR CEFR RUBRIC & COACHING PRIORITY */}
      {activeTab === 'diagnosis' && (
        <div className="space-y-3 text-xs">
          {evaluation.coachingFocus && (
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-500/30 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
              {evaluation.coachingFocus}
            </div>
          )}
          <div className="space-y-2.5">
            {pillars.map((p) => {
              const isWeakest = evaluation.weakestPillar === p.id;
              return (
                <div
                  key={p.id}
                  className={`p-2.5 rounded-xl border space-y-1.5 ${
                    isWeakest
                      ? 'bg-amber-50/50 dark:bg-amber-500/10 border-amber-500/35'
                      : 'bg-white dark:bg-editorial-dark border-editorial-sand dark:border-editorial-sandDark'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-editorial-ink dark:text-white flex items-center gap-1.5">
                      <span>{p.label}</span>
                      {isWeakest && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500 text-white text-[9px] font-bold uppercase">
                          {globalLang === 'vi' ? 'Cần ưu tiên' : 'Priority'}
                        </span>
                      )}
                    </span>
                    <span className="font-bold text-accent-600">
                      {p.data.cefr} · {p.data.score}/100
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-editorial-cream dark:bg-editorial-darkSoft overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        p.data.score >= 80
                          ? 'bg-growth-500'
                          : p.data.score >= 65
                          ? 'bg-accent-500'
                          : 'bg-pitfall-500'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(10, p.data.score))}%` }}
                    />
                  </div>
                  {p.data.diagnosis && (
                    <p className="text-[11px] text-editorial-inkMuted dark:text-slate-300">{p.data.diagnosis}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
