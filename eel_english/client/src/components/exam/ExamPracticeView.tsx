'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLearning } from '../../context/LearningContext';
import {
  fetchGrammarLevels,
  fetchMistakesVault,
  fetchVocabularyExercises,
  fetchVocabularyTopics,
  submitExamAttempt
} from '../../lib/api';
import { pickEnSafe } from '../../utils/i18nData';

type ExamSkill = 'grammar' | 'vocabulary';
type ExamMode = 'balanced' | 'weak_spots';
type ExamStage = 'setup' | 'active' | 'result';

type ExamQuestion = {
  id: string;
  skill: ExamSkill;
  topicId: string;
  topicTitle: string;
  conceptId: string;
  prompt: string;
  questionText: string;
  options: string[];
  answer: string;
  explanation: string;
  quickRule: string;
  similarExample: string;
};

type ExamResultRow = ExamQuestion & {
  chosen: string;
  correct: boolean;
};

const LEVEL_CODES: Record<string, string[]> = {
  A2: ['a2'],
  'B1-B2': ['b1', 'b2'],
  C1: ['c1']
};

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeAnswer(value: string): string {
  return text(value).toLowerCase().replace(/[.,!?;:]+$/g, '').replace(/\s+/g, ' ');
}

function shuffle<T>(items: T[]): T[] {
  return [...items].sort(() => Math.random() - 0.5);
}

function extractGrammarQuestions(payload: any, language: 'vi' | 'en'): ExamQuestion[] {
  const units = Array.isArray(payload?.units) ? payload.units : [];
  const result: ExamQuestion[] = [];

  units.forEach((unit: any) => {
    const unitId = text(unit?.id) || 'grammar';
    const topicTitle = language === 'en'
      ? text(unit?.title) || text(unit?.titleVi) || 'Grammar'
      : text(unit?.titleVi) || text(unit?.title) || 'Ngữ pháp';
    const pool = Array.isArray(unit?.pool)
      ? unit.pool
      : Array.isArray(unit?.quizzes)
        ? unit.quizzes
        : [];

    pool.forEach((raw: any, index: number) => {
      const answer = text(raw?.answer || raw?.correctAnswer);
      const options: string[] = Array.from(new Set<string>(
        (Array.isArray(raw?.options) ? raw.options : [])
          .map((item: any) => text(item))
          .filter(Boolean)
      ));
      if (!answer || options.length < 2) return;

      const prompt = language === 'en'
        ? pickEnSafe(raw?.promptEn, pickEnSafe(raw?.prompt, raw?.sentence || 'Choose the correct answer.'))
        : text(raw?.prompt || raw?.sentence) || 'Chọn đáp án đúng.';
      const sentence = text(raw?.sentence || raw?.prompt || prompt);
      const explanation = language === 'en'
        ? pickEnSafe(raw?.explainEn || raw?.explanationEn, `The correct answer is “${answer}”.`)
        : text(raw?.explain || raw?.explanationVi) || `Đáp án đúng là “${answer}”.`;
      const rule = language === 'en'
        ? pickEnSafe(unit?.formulaEn, pickEnSafe(unit?.formula, unit?.summary || 'Review the structure used in this sentence.'))
        : text(unit?.formula || unit?.summary) || 'Xem lại cấu trúc được dùng trong câu.';

      result.push({
        id: `grammar:${unitId}:${index}`,
        skill: 'grammar',
        topicId: unitId,
        topicTitle,
        conceptId: `grammar.lesson.${unitId}.${index}`,
        prompt,
        questionText: sentence,
        options: shuffle(options),
        answer,
        explanation,
        quickRule: rule,
        similarExample: text(unit?.example)
      });
    });
  });

  return result;
}

function extractVocabularyQuestions(topic: any, payload: any, language: 'vi' | 'en'): ExamQuestion[] {
  const words = payload?.words && typeof payload.words === 'object' ? payload.words : {};
  const entries = Object.entries(words) as Array<[string, any]>;
  const topicId = text(topic?.id) || text(payload?.topic) || 'vocabulary';
  const topicTitle = language === 'en'
    ? text(topic?.titleEn || topic?.title) || topicId
    : text(topic?.titleVi || topic?.title) || topicId;
  const answers = entries.map(([answer]) => answer).filter(Boolean);
  const result: ExamQuestion[] = [];

  entries.forEach(([answer, raw], index) => {
    const rows = Array.isArray(raw?.s) && raw.s.length > 0
      ? raw.s
      : Array.isArray(raw?.l)
        ? raw.l
        : [];
    const row = rows.find((candidate: any) => Array.isArray(candidate) && text(candidate[0])) as any[] | undefined;
    if (!row) return;
    const sentence = text(row[0]);
    const distractors = shuffle(answers.filter((candidate) => candidate !== answer)).slice(0, 3);
    if (!sentence || distractors.length < 2) return;

    result.push({
      id: `vocabulary:${topicId}:${index}`,
      skill: 'vocabulary',
      topicId,
      topicTitle,
      conceptId: `vocabulary.topic.${topicId}.${text(answer).toLowerCase().replace(/\s+/g, '-')}`,
      prompt: language === 'en' ? 'Choose the word or phrase that completes the sentence.' : 'Chọn từ hoặc cụm từ hoàn thành câu.',
      questionText: sentence,
      options: shuffle([answer, ...distractors]),
      answer,
      explanation: language === 'en'
        ? `The best answer is “${answer}” for this context.`
        : `Trong ngữ cảnh này, đáp án phù hợp là “${answer}”.`,
      quickRule: language === 'en'
        ? `Review how “${answer}” is used in context.`
        : `Ôn lại cách dùng “${answer}” trong ngữ cảnh.`,
      similarExample: sentence
    });
  });

  return result;
}

function rankQuestions(questions: ExamQuestion[], mistakes: any[], mode: ExamMode): ExamQuestion[] {
  const activeMistakes = (mistakes || []).filter((item) => !item?.isResolved && item?.masteryStatus !== 'resolved');
  const topicTokens = activeMistakes
    .flatMap((item) => [item?.topicId, item?.topicTitle, item?.conceptId])
    .map((value) => text(value).toLowerCase())
    .filter(Boolean);
  const skillCounts = activeMistakes.reduce<Record<string, number>>((acc, item) => {
    const skill = text(item?.skill || item?.category).toLowerCase();
    if (skill) acc[skill] = (acc[skill] || 0) + 1;
    return acc;
  }, {});

  const score = (question: ExamQuestion) => {
    const haystack = `${question.topicId} ${question.topicTitle} ${question.conceptId}`.toLowerCase();
    const topicMatch = topicTokens.some((token) => haystack.includes(token) || token.includes(question.topicId.toLowerCase()));
    const skillMatch = Object.entries(skillCounts).some(([skill, count]) =>
      count > 0 && question.skill.includes(skill.replace('từ vựng', 'vocabulary'))
    );
    return (topicMatch ? 20 : 0) + (skillMatch ? 5 : 0);
  };

  return [...questions].sort((a, b) => {
    if (mode === 'weak_spots' && score(a) !== score(b)) return score(b) - score(a);
    return Math.random() - 0.5;
  });
}

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(Math.max(0, totalSeconds) / 60);
  const seconds = Math.max(0, totalSeconds) % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export const ExamPracticeView: React.FC = () => {
  const {
    language,
    targetLevel,
    userProfile,
    isAuthenticated,
    addXp,
    refreshDeficitCount,
    showToast,
    openAuthModal,
    openErrorVault,
    setActiveTab
  } = useLearning();
  const [stage, setStage] = useState<ExamStage>('setup');
  const [mode, setMode] = useState<ExamMode>('balanced');
  const [questionCount, setQuestionCount] = useState(12);
  const [preparedQuestions, setPreparedQuestions] = useState<ExamQuestion[]>([]);
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [mistakes, setMistakes] = useState<any[]>([]);
  const [isLoadingBank, setIsLoadingBank] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submittedIds, setSubmittedIds] = useState<Record<string, boolean>>({});
  const [resultRows, setResultRows] = useState<ExamResultRow[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [attemptId, setAttemptId] = useState('');
  const [isPersisting, setIsPersisting] = useState(false);
  const [persistedResult, setPersistedResult] = useState<any>(null);
  const finishingRef = useRef(false);

  const loadQuestionBank = useCallback(async () => {
    setIsLoadingBank(true);
    try {
      const codes = LEVEL_CODES[targetLevel] || LEVEL_CODES['B1-B2'];
      const [grammarPayloads, topicPayload] = await Promise.all([
        Promise.all(codes.map((code) => fetchGrammarLevels(code))),
        fetchVocabularyTopics()
      ]);
      const grammarQuestions = grammarPayloads.flatMap((payload) => extractGrammarQuestions(payload, language));
      const preferredTopicIds = ['education', 'work', 'communication', 'technology'];
      const topicList = Array.isArray(topicPayload) ? topicPayload : [];
      const selectedTopics = preferredTopicIds
        .map((id) => topicList.find((topic: any) => text(topic?.id) === id))
        .filter(Boolean)
        .concat(topicList.filter((topic: any) => !preferredTopicIds.includes(text(topic?.id))))
        .slice(0, 4);
      const vocabularyPayloads = await Promise.all(
        selectedTopics.map(async (topic: any) => ({
          topic,
          payload: await fetchVocabularyExercises(text(topic?.id))
        }))
      );
      const vocabularyQuestions = vocabularyPayloads.flatMap(({ topic, payload }) =>
        extractVocabularyQuestions(topic, payload, language)
      );
      const unique = new Map<string, ExamQuestion>();
      [...grammarQuestions, ...vocabularyQuestions].forEach((question) => unique.set(question.id, question));
      setPreparedQuestions(Array.from(unique.values()));
    } catch {
      setPreparedQuestions([]);
      showToast(language === 'vi' ? 'Chưa tải được ngân hàng câu hỏi.' : 'The question bank could not be loaded.', 'warning');
    } finally {
      setIsLoadingBank(false);
    }
  }, [language, showToast, targetLevel]);

  useEffect(() => {
    let active = true;
    void Promise.all([loadQuestionBank(), fetchMistakesVault(userProfile?.id)]).then(([, vault]) => {
      if (active) setMistakes(vault?.recentMistakes || []);
    });
    return () => { active = false; };
  }, [loadQuestionBank, userProfile?.id]);

  const weakSpotCount = useMemo(
    () => mistakes.filter((item) => !item?.isResolved && item?.masteryStatus !== 'resolved').length,
    [mistakes]
  );

  const currentQuestion = questions[currentIndex];
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] || '' : '';
  const currentSubmitted = currentQuestion ? !!submittedIds[currentQuestion.id] : false;
  const currentCorrect = currentQuestion ? normalizeAnswer(currentAnswer) === normalizeAnswer(currentQuestion.answer) : false;

  const finishExam = useCallback(async () => {
    if (finishingRef.current || questions.length === 0) return;
    finishingRef.current = true;
    const rows: ExamResultRow[] = questions.map((question) => {
      const chosen = answers[question.id] || '';
      return { ...question, chosen, correct: normalizeAnswer(chosen) === normalizeAnswer(question.answer) };
    });
    const durationSeconds = startedAt ? Math.max(1, Math.round((Date.now() - startedAt) / 1000)) : 0;
    const correctCount = rows.filter((row) => row.correct).length;
    setResultRows(rows);
    setStage('result');

    if (isAuthenticated && userProfile?.id && attemptId) {
      setIsPersisting(true);
      const response = await submitExamAttempt({
        userId: userProfile.id,
        attemptId,
        mode,
        level: targetLevel,
        durationSeconds,
        questions: rows.map((row) => ({
          id: row.id,
          skill: row.skill,
          category: row.skill,
          topicId: row.topicId,
          topicTitle: row.topicTitle,
          conceptId: row.conceptId,
          questionText: row.questionText,
          answer: row.chosen,
          correctAnswer: row.answer,
          quickRule: row.quickRule,
          similarExample: row.similarExample
        }))
      });
      setPersistedResult(response);
      setIsPersisting(false);
      if (response?.status === 'ok' && !response?.duplicate) {
        addXp(Number(response.xpEarned || 0), language === 'vi' ? 'Hoàn thành luyện đề' : 'Completed exam practice');
        await refreshDeficitCount();
      } else if (!response) {
        showToast(language === 'vi' ? 'Đã chấm trên máy này, nhưng chưa đồng bộ được kết quả.' : 'The attempt was scored locally but could not be synced.', 'warning');
      }
    }
    if (correctCount === rows.length && rows.length > 0) {
      showToast(language === 'vi' ? 'Hoàn thành đề với kết quả tuyệt vời.' : 'Excellent work on this practice set.', 'success');
    }
    finishingRef.current = false;
  }, [addXp, answers, attemptId, isAuthenticated, language, mode, questions, refreshDeficitCount, showToast, startedAt, targetLevel, userProfile?.id]);

  useEffect(() => {
    if (stage !== 'active' || secondsLeft <= 0) return;
    const timer = window.setTimeout(() => setSecondsLeft((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft, stage]);

  useEffect(() => {
    if (stage === 'active' && secondsLeft === 0 && startedAt) void finishExam();
  }, [finishExam, secondsLeft, stage, startedAt]);

  const startExam = () => {
    const ranked = rankQuestions(preparedQuestions, mistakes, mode);
    const count = Math.min(questionCount, ranked.length);
    if (count === 0) return;
    const selected = ranked.slice(0, count);
    setQuestions(selected);
    setCurrentIndex(0);
    setAnswers({});
    setSubmittedIds({});
    setResultRows([]);
    setPersistedResult(null);
    setAttemptId(`attempt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
    setStartedAt(Date.now());
    setSecondsLeft(Math.max(300, count * 45));
    finishingRef.current = false;
    setStage('active');
  };

  const resetToSetup = () => {
    setStage('setup');
    setQuestions([]);
    setCurrentIndex(0);
    setAnswers({});
    setSubmittedIds({});
    setResultRows([]);
    setPersistedResult(null);
    setStartedAt(null);
    setSecondsLeft(0);
    finishingRef.current = false;
  };

  const selectAnswer = (option: string) => {
    if (!currentQuestion || currentSubmitted) return;
    setAnswers((previous) => ({ ...previous, [currentQuestion.id]: option }));
  };

  const submitCurrent = () => {
    if (!currentQuestion || !currentAnswer) return;
    setSubmittedIds((previous) => ({ ...previous, [currentQuestion.id]: true }));
  };

  const nextQuestion = () => {
    if (currentIndex >= questions.length - 1) {
      void finishExam();
      return;
    }
    setCurrentIndex((value) => value + 1);
  };

  const skillSummary = useMemo(() => {
    return (['grammar', 'vocabulary'] as ExamSkill[]).map((skill) => {
      const rows = resultRows.filter((row) => row.skill === skill);
      const correct = rows.filter((row) => row.correct).length;
      return { skill, total: rows.length, correct, percent: rows.length ? Math.round((correct / rows.length) * 100) : 0 };
    });
  }, [resultRows]);

  const resultScore = resultRows.length
    ? Math.round((resultRows.filter((row) => row.correct).length / resultRows.length) * 100)
    : 0;
  const openWrongRows = resultRows.filter((row) => !row.correct);

  return (
    <div className="mx-auto max-w-6xl space-y-6 sm:space-y-8">
      <section className="relative overflow-hidden rounded-[28px] border border-editorial-sand/90 dark:border-editorial-sandDark bg-gradient-to-br from-editorial-creamSoft via-editorial-cream to-accent-50/70 dark:from-editorial-darkSoft dark:via-editorial-dark dark:to-accent-950/30 p-6 sm:p-9 shadow-[0_18px_50px_-28px_rgba(26,92,84,0.45)]">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full border-[24px] border-accent-500/10 dark:border-accent-300/10" />
        <div className="relative max-w-3xl space-y-4">
          <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-700 dark:text-accent-300">
            {language === 'vi' ? 'LUYỆN ĐỀ THÍCH ỨNG' : 'ADAPTIVE EXAM PRACTICE'}
          </div>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight text-editorial-ink dark:text-white leading-tight">
            {language === 'vi' ? 'Làm đề ngắn, biết chính xác mình cần sửa gì.' : 'Take a focused set and see exactly what to fix next.'}
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-editorial-inkMuted dark:text-slate-300">
            {language === 'vi'
              ? 'Mỗi câu sai được đưa lại vào ma trận lỗi sai. Đề ưu tiên có thể bám vào lỗi đang mở của tài khoản thay vì chọn câu hỏi ngẫu nhiên.'
              : 'Every wrong answer can feed the diagnostic matrix. Weak-spot mode prioritizes open deficits instead of serving a random set.'}
          </p>
        </div>
      </section>

      {stage === 'setup' && (
        <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] items-start">
          <div className="rounded-2xl border border-editorial-sand/80 dark:border-editorial-sandDark bg-white/70 dark:bg-editorial-darkSoft/70 p-5 sm:p-6 space-y-6">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-editorial-inkMuted">01</div>
              <h2 className="mt-1 font-heading text-xl font-bold text-editorial-ink dark:text-white">
                {language === 'vi' ? 'Chọn cách luyện' : 'Choose your practice mode'}
              </h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {([
                {
                  key: 'balanced' as ExamMode,
                  title: language === 'vi' ? 'Cân bằng' : 'Balanced',
                  detail: language === 'vi' ? 'Trộn Grammar và Vocabulary theo mục tiêu trình độ.' : 'Mix Grammar and Vocabulary around your target level.'
                },
                {
                  key: 'weak_spots' as ExamMode,
                  title: language === 'vi' ? 'Ưu tiên lỗi sai' : 'Weak spots first',
                  detail: language === 'vi' ? 'Đẩy các chủ đề đang có lỗi mở lên trước.' : 'Move topics with open deficits to the front.'
                }
              ]).map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setMode(option.key)}
                  className={`rounded-2xl border p-4 text-left transition-all ${mode === option.key
                    ? 'border-accent-500 bg-accent-50/80 shadow-sm dark:border-accent-400 dark:bg-accent-500/10'
                    : 'border-editorial-sand/80 bg-editorial-creamSoft/60 hover:border-accent-300 dark:border-editorial-sandDark dark:bg-editorial-dark/50'
                  }`}
                  aria-pressed={mode === option.key}
                >
                  <div className="font-semibold text-editorial-ink dark:text-white">{option.title}</div>
                  <div className="mt-2 text-sm leading-relaxed text-editorial-inkMuted dark:text-slate-300">{option.detail}</div>
                </button>
              ))}
            </div>

            <div className="border-t border-editorial-sand/80 dark:border-editorial-sandDark pt-5">
              <div className="text-sm font-semibold text-editorial-ink dark:text-white">
                {language === 'vi' ? 'Số câu' : 'Question count'}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {[8, 12, 20].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setQuestionCount(count)}
                    className={`rounded-xl border px-4 py-2.5 text-sm font-bold transition-colors ${questionCount === count
                      ? 'border-editorial-ink bg-editorial-ink text-white dark:border-white dark:bg-white dark:text-editorial-ink'
                      : 'border-editorial-sand bg-white text-editorial-ink hover:border-accent-400 dark:border-editorial-sandDark dark:bg-editorial-dark dark:text-white'
                    }`}
                    aria-pressed={questionCount === count}
                  >
                    {count} {language === 'vi' ? 'câu' : 'questions'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-editorial-sand/80 dark:border-editorial-sandDark pt-5">
              <p className="text-sm text-editorial-inkMuted dark:text-slate-300">
                {isLoadingBank
                  ? (language === 'vi' ? 'Đang tải ngân hàng câu hỏi...' : 'Loading the question bank...')
                  : `${preparedQuestions.length} ${language === 'vi' ? 'câu đã sẵn sàng' : 'questions ready'}`}
              </p>
              <button
                type="button"
                onClick={startExam}
                disabled={isLoadingBank || preparedQuestions.length === 0}
                className="rounded-xl bg-accent-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-accent-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {language === 'vi' ? 'Bắt đầu làm đề' : 'Start practice'}
              </button>
            </div>
          </div>

          <aside className="rounded-2xl border border-editorial-sand/80 dark:border-editorial-sandDark bg-editorial-creamSoft/70 dark:bg-editorial-darkSoft/70 p-5 space-y-5">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-editorial-inkMuted">02</div>
              <h2 className="mt-1 font-heading text-lg font-bold text-editorial-ink dark:text-white">
                {language === 'vi' ? 'Đề này lấy dữ liệu ở đâu?' : 'What powers this set?'}
              </h2>
            </div>
            <dl className="space-y-3 text-sm">
              <div className="flex items-start justify-between gap-3 border-b border-editorial-sand/70 dark:border-editorial-sandDark pb-3">
                <dt className="text-editorial-inkMuted">{language === 'vi' ? 'Trình độ' : 'Level'}</dt>
                <dd className="font-bold text-editorial-ink dark:text-white">{targetLevel}</dd>
              </div>
              <div className="flex items-start justify-between gap-3 border-b border-editorial-sand/70 dark:border-editorial-sandDark pb-3">
                <dt className="text-editorial-inkMuted">{language === 'vi' ? 'Ngân hàng' : 'Bank'}</dt>
                <dd className="text-right font-semibold text-editorial-ink dark:text-white">Grammar + Vocabulary</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-editorial-inkMuted">{language === 'vi' ? 'Lỗi mở' : 'Open deficits'}</dt>
                <dd className="font-bold text-pitfall-600 dark:text-pitfall-300">{weakSpotCount}</dd>
              </div>
            </dl>
            <p className="text-sm leading-relaxed text-editorial-inkMuted dark:text-slate-300">
              {isAuthenticated
                ? (language === 'vi' ? 'Kết quả, câu sai và kỹ năng yếu sẽ được đồng bộ vào tài khoản.' : 'Results, wrong answers, and weak skills will sync to your account.')
                : (language === 'vi' ? 'Bạn vẫn có thể làm đề như khách. Đăng nhập sau khi nộp để lưu vào ma trận.' : 'You can practise as a guest. Sign in after finishing to save the matrix data.')}
            </p>
          </aside>
        </section>
      )}

      {stage === 'active' && currentQuestion && (
        <section className="rounded-2xl border border-editorial-sand/80 dark:border-editorial-sandDark bg-white/75 dark:bg-editorial-darkSoft/75 p-5 sm:p-7 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-editorial-sand/80 dark:border-editorial-sandDark pb-5">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-accent-700 dark:text-accent-300">
                <span className="rounded-full bg-accent-50 px-2.5 py-1 dark:bg-accent-500/15">{currentQuestion.skill === 'grammar' ? 'Grammar' : 'Vocabulary'}</span>
                <span className="rounded-full border border-editorial-sand px-2.5 py-1 text-editorial-inkMuted dark:border-editorial-sandDark">{currentQuestion.topicTitle}</span>
              </div>
              <div className="mt-3 text-sm font-semibold text-editorial-inkMuted dark:text-slate-300">
                {language === 'vi' ? `Câu ${currentIndex + 1} / ${questions.length}` : `Question ${currentIndex + 1} / ${questions.length}`}
              </div>
            </div>
            <div className={`font-mono text-lg font-bold ${secondsLeft <= 60 ? 'text-pitfall-600 dark:text-pitfall-300' : 'text-editorial-ink dark:text-white'}`} aria-live="polite">
              {formatTime(secondsLeft)}
            </div>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-editorial-cream dark:bg-editorial-dark">
            <div className="h-full rounded-full bg-accent-500 transition-all" style={{ width: `${((currentIndex + (currentSubmitted ? 1 : 0)) / questions.length) * 100}%` }} />
          </div>

          <div className="space-y-5">
            <div>
              <div className="text-sm font-semibold text-editorial-inkMuted dark:text-slate-300">{currentQuestion.prompt}</div>
              <h2 className="mt-3 whitespace-pre-wrap break-words font-heading text-xl sm:text-2xl font-bold leading-relaxed text-editorial-ink dark:text-white">
                {currentQuestion.questionText}
              </h2>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {currentQuestion.options.map((option) => {
                const selected = currentAnswer === option;
                const correctOption = currentSubmitted && normalizeAnswer(option) === normalizeAnswer(currentQuestion.answer);
                const wrongSelection = currentSubmitted && selected && !currentCorrect;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => selectAnswer(option)}
                    disabled={currentSubmitted}
                    className={`min-h-14 rounded-xl border px-4 py-3 text-left text-base font-semibold transition-all ${correctOption
                      ? 'border-growth-500 bg-growth-50 text-growth-700 dark:border-growth-400 dark:bg-growth-500/10 dark:text-growth-200'
                      : wrongSelection
                        ? 'border-pitfall-500 bg-pitfall-50 text-pitfall-700 dark:border-pitfall-400 dark:bg-pitfall-500/10 dark:text-pitfall-200'
                        : selected
                          ? 'border-accent-500 bg-accent-50 text-accent-800 shadow-sm dark:border-accent-400 dark:bg-accent-500/10 dark:text-accent-100'
                          : 'border-editorial-sand bg-editorial-creamSoft/60 text-editorial-ink hover:border-accent-300 dark:border-editorial-sandDark dark:bg-editorial-dark/50 dark:text-white'
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>

            {currentSubmitted && (
              <div className={`rounded-xl border p-4 text-sm leading-relaxed ${currentCorrect
                ? 'border-growth-500/30 bg-growth-50/80 text-growth-800 dark:bg-growth-500/10 dark:text-growth-200'
                : 'border-pitfall-500/30 bg-pitfall-50/80 text-pitfall-800 dark:bg-pitfall-500/10 dark:text-pitfall-200'
              }`} aria-live="polite">
                <div className="font-bold">{currentCorrect ? (language === 'vi' ? 'Chính xác.' : 'Correct.') : (language === 'vi' ? `Đáp án đúng: ${currentQuestion.answer}` : `Correct answer: ${currentQuestion.answer}`)}</div>
                <div className="mt-1">{currentQuestion.explanation}</div>
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-editorial-sand/80 dark:border-editorial-sandDark pt-5">
            <button type="button" onClick={() => void finishExam()} className="text-sm font-semibold text-editorial-inkMuted hover:text-pitfall-600 dark:hover:text-pitfall-300">
              {language === 'vi' ? 'Nộp đề ngay' : 'Finish now'}
            </button>
            {!currentSubmitted ? (
              <button type="button" onClick={submitCurrent} disabled={!currentAnswer} className="rounded-xl bg-editorial-ink px-5 py-3 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-editorial-ink">
                {language === 'vi' ? 'Kiểm tra đáp án' : 'Check answer'}
              </button>
            ) : (
              <button type="button" onClick={nextQuestion} className="rounded-xl bg-accent-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-accent-700">
                {currentIndex === questions.length - 1
                  ? (language === 'vi' ? 'Xem kết quả' : 'See results')
                  : (language === 'vi' ? 'Câu tiếp theo' : 'Next question')}
              </button>
            )}
          </div>
        </section>
      )}

      {stage === 'result' && (
        <section className="space-y-5">
          <div className="rounded-2xl border border-editorial-sand/80 dark:border-editorial-sandDark bg-white/75 dark:bg-editorial-darkSoft/75 p-5 sm:p-7">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-editorial-sand/80 dark:border-editorial-sandDark pb-5">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent-700 dark:text-accent-300">{language === 'vi' ? 'KẾT QUẢ LUYỆN ĐỀ' : 'PRACTICE RESULT'}</div>
                <h2 className="mt-2 font-heading text-2xl sm:text-3xl font-extrabold text-editorial-ink dark:text-white">{resultScore}%</h2>
                <p className="mt-1 text-sm text-editorial-inkMuted dark:text-slate-300">
                  {resultRows.filter((row) => row.correct).length}/{resultRows.length} {language === 'vi' ? 'câu đúng' : 'correct answers'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={resetToSetup} className="rounded-xl border border-editorial-sand bg-white px-4 py-2.5 text-sm font-bold text-editorial-ink hover:border-accent-400 dark:border-editorial-sandDark dark:bg-editorial-dark dark:text-white">
                  {language === 'vi' ? 'Làm đề khác' : 'New practice set'}
                </button>
                {!isAuthenticated && (
                  <button type="button" onClick={() => openAuthModal('login')} className="rounded-xl bg-accent-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-accent-700">
                    {language === 'vi' ? 'Đăng nhập để lưu' : 'Sign in to save'}
                  </button>
                )}
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {skillSummary.map((summary) => (
                <div key={summary.skill} className="rounded-xl border border-editorial-sand/80 bg-editorial-creamSoft/70 p-4 dark:border-editorial-sandDark dark:bg-editorial-dark/50">
                  <div className="text-xs font-bold uppercase tracking-[0.12em] text-editorial-inkMuted">{summary.skill === 'grammar' ? 'Grammar' : 'Vocabulary'}</div>
                  <div className="mt-2 flex items-end justify-between gap-3">
                    <span className="font-heading text-2xl font-bold text-editorial-ink dark:text-white">{summary.percent}%</span>
                    <span className="text-sm text-editorial-inkMuted">{summary.correct}/{summary.total}</span>
                  </div>
                </div>
              ))}
            </div>

            {isPersisting && <p className="mt-4 text-sm text-editorial-inkMuted">{language === 'vi' ? 'Đang đồng bộ kết quả vào ma trận...' : 'Syncing the result into your matrix...'}</p>}
            {!isPersisting && isAuthenticated && persistedResult?.status === 'ok' && (
              <p className="mt-4 text-sm font-semibold text-growth-700 dark:text-growth-300">
                {language === 'vi' ? `Đã lưu ${persistedResult.newMistakes || 0} lỗi mới và cộng ${persistedResult.xpEarned || 0} XP.` : `${persistedResult.newMistakes || 0} new deficits saved and ${persistedResult.xpEarned || 0} XP awarded.`}
              </p>
            )}
          </div>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px] items-start">
            <div className="rounded-2xl border border-editorial-sand/80 dark:border-editorial-sandDark bg-white/75 dark:bg-editorial-darkSoft/75 p-5 space-y-4">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-editorial-inkMuted">{language === 'vi' ? 'CẦN ÔN LẠI' : 'REVIEW NEXT'}</div>
                <h3 className="mt-1 font-heading text-lg font-bold text-editorial-ink dark:text-white">
                  {openWrongRows.length === 0
                    ? (language === 'vi' ? 'Không có câu sai trong đề này.' : 'No wrong answers in this set.')
                    : (language === 'vi' ? `${openWrongRows.length} câu nên đưa vào vòng ôn tiếp theo` : `${openWrongRows.length} answers should feed the next review`)}
                </h3>
              </div>
              {openWrongRows.length > 0 && (
                <div className="space-y-3">
                  {openWrongRows.slice(0, 5).map((row) => (
                    <div key={row.id} className="rounded-xl border border-pitfall-500/20 bg-pitfall-50/60 p-4 dark:bg-pitfall-500/10">
                      <div className="text-xs font-bold text-pitfall-700 dark:text-pitfall-300">{row.topicTitle}</div>
                      <div className="mt-1 text-sm font-semibold leading-relaxed text-editorial-ink dark:text-white">{row.questionText}</div>
                      <div className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
                        <span className="text-pitfall-700 dark:text-pitfall-300">{language === 'vi' ? 'Bạn chọn' : 'Your answer'}: {row.chosen || '—'}</span>
                        <span className="font-semibold text-growth-700 dark:text-growth-300">{language === 'vi' ? 'Đáp án đúng' : 'Correct'}: {row.answer}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <aside className="rounded-2xl border border-editorial-sand/80 dark:border-editorial-sandDark bg-editorial-creamSoft/70 dark:bg-editorial-darkSoft/70 p-5 space-y-3">
              <div className="text-sm font-bold text-editorial-ink dark:text-white">{language === 'vi' ? 'Bước tiếp theo' : 'Next step'}</div>
              <button type="button" onClick={openErrorVault} className="w-full rounded-xl border border-editorial-sand bg-white px-4 py-3 text-left text-sm font-semibold text-editorial-ink hover:border-accent-400 dark:border-editorial-sandDark dark:bg-editorial-dark dark:text-white">
                {language === 'vi' ? 'Mở ma trận lỗi sai' : 'Open error matrix'}
              </button>
              <button type="button" onClick={() => setActiveTab('speaking')} className="w-full rounded-xl bg-editorial-ink px-4 py-3 text-left text-sm font-semibold text-white hover:opacity-90 dark:bg-white dark:text-editorial-ink">
                {language === 'vi' ? 'Chuyển sang luyện nói' : 'Move to speaking practice'}
              </button>
            </aside>
          </div>
        </section>
      )}
    </div>
  );
};
