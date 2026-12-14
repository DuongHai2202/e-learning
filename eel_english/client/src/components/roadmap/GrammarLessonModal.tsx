'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { QuizPoolQuestion } from '../../types';
import { localizeGrammarGroup, pickEnSafe } from '../../utils/i18nData';
import { useLearning } from '../../context/LearningContext';
import { speakEnglish } from '../../utils/speech';
import { submitGrammarQuiz, recordMistake, createQuickSrsCard } from '../../lib/api';
import {
  explainMistakeWithAI,
  getQuestionGuidanceWithAI,
  ErrorDiagnosisResult,
  QuestionGuidanceResult
} from '../../lib/aiService';
import {
  X,
  Volume2,
  AlertCircle,
  HelpCircle,
  Award,
  BookOpen,
  Lightbulb,
  Check,
  ArrowRight,
  Zap
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface GrammarLessonModalProps {
  lesson: any;
  initialTab?: 'theory' | 'errors' | 'quiz';
  onClose: () => void;
}

export const GrammarLessonModal: React.FC<GrammarLessonModalProps> = ({
  lesson,
  initialTab = 'quiz',
  onClose
}) => {
  const {
    userProfile,
    isAuthenticated,
    openAuthModal,
    markLessonDone,
    addXp,
    language,
    refreshDeficitCount,
    showToast,
    targetLevel,
    preferredAccent,
    preferredSpeechRate
  } = useLearning();

  const [activeTab, setActiveTab] = useState<'theory' | 'errors' | 'quiz'>(initialTab);
  const initialTier: 'easy' | 'medium' | 'hard' =
    targetLevel === 'A2' ? 'easy' : targetLevel === 'C1' ? 'hard' : 'medium';
  const [selectedTier, setSelectedTier] = useState<'easy' | 'medium' | 'hard'>(initialTier);
  const [currentQuizIndex, setCurrentQuizIndex] = useState<number>(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});
  const [showExplanation, setShowExplanation] = useState<boolean>(false);
  const [quizScore, setQuizScore] = useState<number>(0);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);

  const [aiGuidance, setAiGuidance] = useState<QuestionGuidanceResult | null>(null);
  const [isLoadingGuidance, setIsLoadingGuidance] = useState<boolean>(false);
  const [showGuidance, setShowGuidance] = useState<boolean>(false);

  const [aiDiagnosis, setAiDiagnosis] = useState<ErrorDiagnosisResult | null>(null);
  const [isLoadingDiagnosis, setIsLoadingDiagnosis] = useState<boolean>(false);
  const [showDiagnosis, setShowDiagnosis] = useState<boolean>(false);
  const [cardCreatedMap, setCardCreatedMap] = useState<Record<number, boolean>>({});

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const rawData: any = lesson.data || lesson;
  const detail = rawData.lesson || {};
  const formula =
    language === 'en'
      ? pickEnSafe(rawData.formulaEn, pickEnSafe(rawData.formula, ''))
      : (rawData.formula || lesson.formula || '');
  const summary =
    language === 'en'
      ? pickEnSafe(rawData.summaryEn, '')
      : (rawData.summary || '');
  const title = language === 'vi' ? (rawData.titleVi || rawData.title) : (rawData.title || rawData.titleVi);
  const cefrLevel = rawData.cefr || rawData.level || lesson.level || 'A1';
  const group = localizeGrammarGroup(rawData.group || rawData.lesson_group || lesson.category, language);

  const quizPool: QuizPoolQuestion[] = useMemo(() => {
    if (Array.isArray(rawData.pool) && rawData.pool.length > 0) {
      const tierIndices = rawData.levels?.[selectedTier] || rawData.questions || [];
      const picked = Array.isArray(tierIndices) && tierIndices.length > 0
        ? tierIndices.map((idx: number) => rawData.pool[idx]).filter(Boolean)
        : rawData.pool.slice(0, 10);
      return picked.map((q: any) => ({
        ...q,
        prompt:
          language === 'en'
            ? pickEnSafe(q.promptEn, pickEnSafe(q.prompt, 'Choose the correct answer.'))
            : (q.prompt || 'Chọn đáp án đúng.'),
        explain:
          language === 'en'
            ? pickEnSafe(q.explainEn || q.explanationEn, `Correct answer: "${q.answer}".`)
            : (q.explain || q.explanationVi || '')
      }));
    }
    if (Array.isArray(lesson.quizzes) && lesson.quizzes.length > 0) {
      return lesson.quizzes.map((q: any) => ({
        prompt: language === 'vi' ? (q.questionVi || q.questionEn) : (q.questionEn || q.questionVi),
        sentence: q.questionEn,
        options: q.options,
        answer: q.correctAnswer,
        explain: language === 'vi' ? (q.explanationVi || q.explanationEn) : (q.explanationEn || q.explanationVi),
        guidance: language === 'vi' ? 'Trắc nghiệm ngữ pháp' : 'Grammar Quiz'
      }));
    }
    return [];
  }, [rawData, selectedTier, lesson, language]);

  const currentQuiz: QuizPoolQuestion | undefined = quizPool[currentQuizIndex];

  const handleSelectOption = (option: string) => {
    if (showExplanation) return;
    setSelectedAnswers((prev) => ({ ...prev, [currentQuizIndex]: option }));
    setAiDiagnosis(null);
    setShowDiagnosis(false);
  };

  const handleSubmitQuestion = () => {
    if (!selectedAnswers[currentQuizIndex] || !currentQuiz) return;

    const chosen = selectedAnswers[currentQuizIndex].trim();
    const isCorrect = chosen === currentQuiz.answer.trim();
    if (isCorrect) {
      setQuizScore((prev) => prev + 1);
    } else {
      if (isAuthenticated && userProfile?.id) {
        recordMistake({
          userId: userProfile.id,
          category: 'grammar',
          topicId: lesson.id || 'grammar',
          topicTitle: title,
          questionText: currentQuiz.sentence || currentQuiz.prompt || '',
          wrongAnswer: chosen,
          correctAnswer: currentQuiz.answer,
          quickRule: formula || summary || 'Kiểm tra chủ ngữ và thì của câu.',
          similarExample: currentQuiz.explain,
          source: 'grammar_quiz',
          skill: 'grammar',
          severity: 'medium'
        }).then(() => refreshDeficitCount());
      }
    }
    setShowExplanation(true);
  };

  const handleCreateQuickCard = async () => {
    if (!currentQuiz) return;
    if (!isAuthenticated || !userProfile?.id) {
      openAuthModal('register');
      return;
    }
    try {
      const result = await createQuickSrsCard({
        userId: userProfile?.id,
        word: currentQuiz.answer,
        topic: title,
        quickRule: formula || currentQuiz.explain || (language === 'vi' ? 'Quy tắc ngữ pháp' : 'Grammar rule'),
        example: currentQuiz.sentence || currentQuiz.prompt
      });
      if (!result) {
        showToast(
          language === 'vi' ? 'Chưa thể tạo thẻ SRS lúc này.' : 'The SRS card could not be created right now.',
          'warning'
        );
        return;
      }
      setCardCreatedMap((prev) => ({ ...prev, [currentQuizIndex]: true }));
      if (Number(result.xpEarned) > 0) {
        addXp(Number(result.xpEarned), language === 'vi' ? 'Lưu thẻ ghi nhớ' : 'Saved flashcard');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleNextQuestion = async () => {
    setAiGuidance(null);
    setShowGuidance(false);
    setAiDiagnosis(null);
    setShowDiagnosis(false);

    if (currentQuizIndex < quizPool.length - 1) {
      setCurrentQuizIndex((prev) => prev + 1);
      setShowExplanation(false);
    } else {
      if (!isAuthenticated || !userProfile?.id) {
        openAuthModal('register');
        showToast(
          language === 'vi'
            ? 'Hãy đăng nhập để lưu kết quả, lỗi sai và XP của bài học.'
            : 'Sign in to save your result, mistakes and XP from this lesson.',
          'warning'
        );
        return;
      }

      const isCorrectLast = currentQuiz && selectedAnswers[currentQuizIndex]?.trim() === currentQuiz.answer.trim();
      const finalScore = isCorrectLast ? quizScore + 1 : quizScore;
      const percent = Math.round((finalScore / (quizPool.length || 1)) * 100);

      const persisted = await submitGrammarQuiz({
        userId: userProfile.id,
        lessonId: lesson.id,
        scorePercent: percent,
        stars: percent >= 90 ? 3 : percent >= 70 ? 2 : 1,
        xpReward: 50
      });

      if (!persisted) {
        showToast(
          language === 'vi'
            ? 'Chưa lưu được kết quả. Vui lòng kiểm tra kết nối và thử lại.'
            : 'The result could not be saved. Check your connection and try again.',
          'warning'
        );
        return;
      }

      markLessonDone(lesson.id, 0, percent);
      addXp(Number(persisted.xpEarned || 0));
      setIsCompleted(true);

      if (percent >= 70) {
        try {
          confetti({ particleCount: 45, spread: 55, origin: { y: 0.6 } });
        } catch {}
      }
    }
  };

  const handleRestartQuiz = () => {
    setCurrentQuizIndex(0);
    setSelectedAnswers({});
    setShowExplanation(false);
    setQuizScore(0);
    setIsCompleted(false);
    setAiGuidance(null);
    setShowGuidance(false);
    setAiDiagnosis(null);
    setShowDiagnosis(false);
  };

  const handleTriggerAiGuidance = async () => {
    if (!currentQuiz) return;
    if (aiGuidance) {
      setShowGuidance((prev) => !prev);
      return;
    }
    setIsLoadingGuidance(true);
    setShowGuidance(true);
    try {
      const res = await getQuestionGuidanceWithAI({
        question: currentQuiz.sentence || currentQuiz.prompt || '',
        options: currentQuiz.options || [],
        formula,
        lang: language
      });
      setAiGuidance(res);
    } finally {
      setIsLoadingGuidance(false);
    }
  };

  const handleTriggerAiDiagnosis = async () => {
    if (!currentQuiz || !selectedAnswers[currentQuizIndex]) return;
    if (aiDiagnosis) {
      setShowDiagnosis((prev) => !prev);
      return;
    }
    setIsLoadingDiagnosis(true);
    setShowDiagnosis(true);
    try {
      const res = await explainMistakeWithAI({
        question: currentQuiz.sentence || currentQuiz.prompt || '',
        options: currentQuiz.options || [],
        chosenAnswer: selectedAnswers[currentQuizIndex],
        correctAnswer: currentQuiz.answer,
        contextRule: formula,
        lang: language
      });
      setAiDiagnosis(res);
    } finally {
      setIsLoadingDiagnosis(false);
    }
  };

  const errorsList = detail.errors || lesson.commonMistakes || [];
  const examplesList = detail.examples || lesson.examples || [];
  const contrastData = detail.contrast;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-editorial-ink/60 dark:bg-black/75 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white dark:bg-editorial-darkSoft border border-editorial-sand dark:border-editorial-sandDark rounded-2xl max-w-3xl w-full max-h-[92vh] overflow-hidden flex flex-col shadow-2xl">

        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-editorial-sand/80 dark:border-editorial-sandDark flex items-start justify-between sticky top-0 bg-white dark:bg-editorial-darkSoft z-10">
          <div>
            <div className="flex items-center gap-2 text-xs text-editorial-inkMuted mb-1">
              <span className="px-2 py-0.5 rounded bg-accent-50 text-accent-700 font-bold text-[11px]">
                {language === 'vi' ? `Cấp độ ${cefrLevel}` : `Level ${cefrLevel}`}
              </span>
              <span>·</span>
              <span>{group}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-heading font-bold tracking-tight text-editorial-ink dark:text-white leading-snug">
              {title}
            </h2>
          </div>

          <button
            onClick={onClose}
            className="icon-visible p-2 rounded-lg text-editorial-inkMuted hover:text-editorial-ink dark:hover:text-white hover:bg-black/5 transition-colors"
            aria-label={language === 'vi' ? 'Đóng' : 'Close'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Friendly Large Tab Bar */}
        <div className="px-5 sm:px-6 py-3 border-b border-editorial-sand/80 dark:border-editorial-sandDark bg-editorial-cream/60 dark:bg-editorial-dark flex items-center gap-2 overflow-x-auto scrollbar-none text-xs font-semibold">
          <button
            onClick={() => setActiveTab('quiz')}
            className={`px-4 py-2 rounded-xl flex items-center gap-2 transition-all whitespace-nowrap ${
              activeTab === 'quiz'
                ? 'bg-accent-500 text-white shadow-xs'
                : 'text-editorial-inkMuted hover:bg-white dark:hover:bg-editorial-darkSoft'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            <span>{language === 'vi' ? `Làm bài tập (${quizPool.length})` : `Practice Quiz (${quizPool.length})`}</span>
          </button>

          <button
            onClick={() => setActiveTab('theory')}
            className={`px-4 py-2 rounded-xl flex items-center gap-2 transition-all whitespace-nowrap ${
              activeTab === 'theory'
                ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink shadow-xs'
                : 'text-editorial-inkMuted hover:bg-white dark:hover:bg-editorial-darkSoft'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>{language === 'vi' ? 'Xem thêm ví dụ' : 'More Examples'}</span>
          </button>

          <button
            onClick={() => setActiveTab('errors')}
            className={`px-4 py-2 rounded-xl flex items-center gap-2 transition-all whitespace-nowrap ${
              activeTab === 'errors'
                ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink shadow-xs'
                : 'text-editorial-inkMuted hover:bg-white dark:hover:bg-editorial-darkSoft'
            }`}
          >
            <AlertCircle className="w-4 h-4" />
            <span>{language === 'vi' ? `Lỗi hay gặp (${errorsList.length})` : `Common Traps (${errorsList.length})`}</span>
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 sm:p-8 flex-1 overflow-y-auto space-y-6">

          {/* TAB 1: THEORY & EXAMPLES */}
          {activeTab === 'theory' && (
            <div className="space-y-6">
              {formula && (
                <div className="p-5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream/60 dark:bg-editorial-dark space-y-2">
                  <span className="text-xs font-bold text-accent-600 uppercase tracking-wider">
                    {language === 'vi' ? 'Công thức cần nhớ' : 'Key Formula'}
                  </span>
                  <div className="font-mono text-base sm:text-lg font-bold text-editorial-ink dark:text-white">
                    {formula}
                  </div>
                  {summary && (
                    <p className="text-sm text-editorial-inkMuted leading-relaxed pt-1">
                      {summary}
                    </p>
                  )}
                </div>
              )}

              {(detail.purpose || detail.purposeEn || lesson.theoryEn || summary) && (
                <div className="p-5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark text-sm text-editorial-ink dark:text-slate-200 leading-relaxed space-y-1.5">
                  <div className="text-xs font-bold text-editorial-inkMuted uppercase tracking-wider">
                    {language === 'vi' ? 'Cách sử dụng' : 'When to use'}
                  </div>
                  <p>
                    {language === 'en'
                      ? pickEnSafe(detail.purposeEn || lesson.theoryEn || summary, 'Review the formula and examples below.')
                      : (detail.purpose || summary)}
                  </p>
                </div>
              )}

              {contrastData && contrastData.items && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold text-editorial-inkMuted uppercase tracking-wider">
                    {language === 'en'
                      ? pickEnSafe(contrastData.titleEn, 'Comparison')
                      : (contrastData.title || 'So sánh các dạng')}
                  </h3>
                  <div className="overflow-x-auto rounded-xl border border-editorial-sand dark:border-editorial-sandDark">
                    <table className="w-full text-xs sm:text-sm text-left">
                      <thead className="bg-editorial-cream dark:bg-editorial-dark text-editorial-ink dark:text-white font-semibold border-b border-editorial-sand dark:border-editorial-sandDark">
                        <tr>
                          <th className="p-3.5">{language === 'vi' ? 'Dạng' : 'Form'}</th>
                          <th className="p-3.5">{language === 'vi' ? 'Ý nghĩa' : 'Meaning'}</th>
                          <th className="p-3.5">{language === 'vi' ? 'Ví dụ' : 'Example'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-editorial-sand/60 dark:divide-editorial-sandDark">
                        {contrastData.items.map((item: any, idx: number) => (
                          <tr key={idx}>
                            <td className="p-3.5 font-mono font-semibold text-editorial-ink dark:text-white">{item.form}</td>
                            <td className="p-3.5 text-editorial-inkMuted">{language === 'en' ? pickEnSafe(item.meaningEn, item.form) : item.meaning}</td>
                            <td className="p-3.5 font-medium text-editorial-ink dark:text-slate-200">{item.example}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {examplesList.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold text-editorial-inkMuted uppercase tracking-wider">
                    {language === 'vi' ? 'Câu ví dụ thực tế (Bấm để nghe)' : 'Real Examples'}
                  </h3>
                  <div className="space-y-2.5">
                    {examplesList.map((eg: any, idx: number) => {
                      const sentence = eg.sentence || eg.en;
                      const translation = eg.translation || eg.vi;
                      const note = language === 'en' ? pickEnSafe(eg.noteEn, '') : eg.note;

                      return (
                        <div
                          key={idx}
                          className="p-4 rounded-xl border border-editorial-sand dark:border-editorial-sandDark flex items-center justify-between gap-3"
                        >
                          <div className="space-y-0.5">
                            <div className="font-semibold text-editorial-ink dark:text-white text-sm">
                              {sentence}
                            </div>
                            {language === 'vi' && translation && (
                              <div className="text-xs text-editorial-inkMuted">
                                {translation}
                              </div>
                            )}
                            {note && (
                              <div className="text-xs text-accent-600 dark:text-accent-200 pt-0.5">
                                {note}
                              </div>
                            )}
                          </div>
                          <button
                            onClick={() => speakEnglish(sentence, preferredAccent, preferredSpeechRate)}
                            className="px-3 py-1.5 rounded-lg border border-editorial-sand dark:border-editorial-sandDark text-editorial-ink dark:text-slate-200 hover:border-accent-500 text-xs font-semibold flex items-center gap-1.5 shrink-0"
                          >
                            <Volume2 className="w-4 h-4 text-accent-500" />
                            <span>{language === 'vi' ? 'Nghe' : 'Listen'}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: COMMON ERRORS */}
          {activeTab === 'errors' && (
            <div className="space-y-4">
              <p className="text-sm text-editorial-inkMuted leading-relaxed">
                {language === 'vi'
                  ? 'So sánh nhanh câu hay viết nhầm và cách sửa đúng:'
                  : 'Compare common mistakes with their accurate forms:'}
              </p>

              {errorsList.length === 0 ? (
                <div className="text-center py-12 text-sm text-editorial-inkMuted">
                  {language === 'vi' ? 'Không có ghi chú lỗi riêng cho bài này.' : 'No specific error notes for this lesson.'}
                </div>
              ) : (
                <div className="space-y-3">
                  {errorsList.map((err: any, idx: number) => {
                    const wrong = err.wrong || err.incorrect;
                    const correct = err.correct;
                    const note = language === 'en' ? pickEnSafe(err.noteEn || err.reasonEn, '') : (err.note || err.reasonVi);

                    return (
                      <div
                        key={idx}
                        className="p-4 rounded-xl border border-editorial-sand dark:border-editorial-sandDark space-y-2 bg-editorial-cream/40 dark:bg-editorial-dark"
                      >
                        <div className="space-y-1 text-sm">
                          <div className="text-pitfall-600 line-through">
                            {language === 'vi' ? 'Chưa đúng:' : 'Avoid:'} {wrong}
                          </div>
                          <div className="text-growth-600 dark:text-growth-500 font-bold">
                            {language === 'vi' ? 'Cách đúng:' : 'Use:'} {correct}
                          </div>
                        </div>

                        {note && (
                          <p className="text-xs text-editorial-inkMuted leading-relaxed pt-2 border-t border-editorial-sand/60 dark:border-editorial-sandDark">
                            {note}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PRACTICE QUIZ */}
          {activeTab === 'quiz' && (
            <div className="space-y-6">

              {/* Tier selector */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-editorial-sand/80 dark:border-editorial-sandDark pb-3">
                <span className="text-xs font-semibold text-editorial-inkMuted">
                  {language === 'vi' ? 'Chọn độ khó bài tập:' : 'Difficulty level:'}
                </span>
                <div className="flex items-center gap-1 border border-editorial-sand dark:border-editorial-sandDark p-1 rounded-xl text-xs font-semibold bg-editorial-cream/50 dark:bg-editorial-dark">
                  {(['easy', 'medium', 'hard'] as const).map((tier) => (
                    <button
                      key={tier}
                      onClick={() => { setSelectedTier(tier); handleRestartQuiz(); }}
                      className={`px-3 py-1 rounded-lg transition-colors ${
                        selectedTier === tier
                          ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink'
                          : 'text-editorial-inkMuted hover:text-editorial-ink'
                      }`}
                    >
                      {tier === 'easy'
                        ? (language === 'vi' ? 'Cơ bản' : 'Basic')
                        : tier === 'medium'
                        ? (language === 'vi' ? 'Trung bình' : 'Medium')
                        : (language === 'vi' ? 'Nâng cao' : 'Advanced')}
                    </button>
                  ))}
                </div>
              </div>

              {!isCompleted ? (
                <div>
                  {quizPool.length === 0 ? (
                    <div className="text-center py-12 text-sm text-editorial-inkMuted">
                      {language === 'vi' ? 'Đang tải câu hỏi...' : 'Loading questions...'}
                    </div>
                  ) : currentQuiz ? (
                    <div className="space-y-5">
                      <div className="flex items-center justify-between text-xs text-editorial-inkMuted">
                        <span className="font-mono font-bold text-editorial-ink dark:text-white">
                          {language === 'vi' ? 'Câu' : 'Question'} {currentQuizIndex + 1} / {quizPool.length}
                        </span>

                        <button
                          onClick={handleTriggerAiGuidance}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-editorial-sand dark:border-editorial-sandDark text-editorial-ink dark:text-slate-200 hover:border-accent-500 text-xs font-semibold transition-colors"
                        >
                          <Lightbulb className="w-3.5 h-3.5 text-streak-500" />
                          <span>{language === 'vi' ? 'Xem gợi ý' : 'Hint'}</span>
                        </button>
                      </div>

                      {/* Question prompt */}
                      <div className="p-5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream/60 dark:bg-editorial-dark space-y-1.5">
                        <p className="text-xs text-editorial-inkMuted">
                          {currentQuiz.prompt || (language === 'vi' ? 'Chọn đáp án đúng để điền vào chỗ trống:' : 'Select the right answer:')}
                        </p>
                        {currentQuiz.sentence && (
                          <p className="text-base sm:text-lg font-bold text-editorial-ink dark:text-white leading-relaxed">
                            {currentQuiz.sentence}
                          </p>
                        )}
                      </div>

                      {/* Hint Drawer */}
                      {showGuidance && (
                        <div className="p-4 rounded-xl border border-streak-500/30 bg-streak-50 dark:bg-editorial-dark text-xs space-y-1.5">
                          {isLoadingGuidance ? (
                            <p className="text-editorial-inkMuted italic">
                              {language === 'vi' ? 'Đang tạo gợi ý...' : 'Loading hint...'}
                            </p>
                          ) : aiGuidance ? (
                            <div className="space-y-1.5 text-editorial-ink dark:text-slate-200 leading-relaxed">
                              <p>• {aiGuidance.coreFocus}</p>
                              <p>• {aiGuidance.eliminationClue}</p>
                              <p className="font-semibold text-accent-600">{aiGuidance.helpfulTip}</p>
                            </div>
                          ) : null}
                        </div>
                      )}

                      {/* Options */}
                      <div className="space-y-2.5">
                        {(currentQuiz.options || []).map((opt: string, idx: number) => {
                          const isSelected = selectedAnswers[currentQuizIndex] === opt;
                          const isCorrect = opt.trim() === currentQuiz.answer.trim();
                          let optStyle = "border-editorial-sand dark:border-editorial-sandDark hover:border-accent-500 text-editorial-ink dark:text-slate-200 bg-white dark:bg-editorial-darkSoft";

                          if (showExplanation) {
                            if (isCorrect) {
                              optStyle = "bg-growth-50 border-growth-500 text-growth-600 font-bold";
                            } else if (isSelected) {
                              optStyle = "bg-pitfall-50 border-pitfall-500 text-pitfall-600 font-semibold";
                            }
                          } else if (isSelected) {
                            optStyle = "bg-editorial-cream dark:bg-editorial-dark border-editorial-ink dark:border-white text-editorial-ink dark:text-white font-bold";
                          }

                          return (
                            <button
                              key={idx}
                              disabled={showExplanation}
                              onClick={() => handleSelectOption(opt)}
                              className={`w-full p-4 rounded-xl border text-left text-sm transition-all flex items-center justify-between ${optStyle}`}
                            >
                              <div className="flex items-center gap-3">
                                <span className="w-6 h-6 rounded-md bg-editorial-cream dark:bg-editorial-dark text-editorial-inkMuted font-mono text-xs font-bold flex items-center justify-center shrink-0">
                                  {String.fromCharCode(65 + idx)}
                                </span>
                                <span>{opt}</span>
                              </div>
                              {showExplanation && isCorrect && <Check className="w-4 h-4 text-growth-600" />}
                            </button>
                          );
                        })}
                      </div>

                      {/* Explanation & Error Action */}
                      {showExplanation && (
                        <div className="space-y-3 pt-1">
                          {currentQuiz.explain && (
                            <div className="p-4 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream/50 dark:bg-editorial-dark text-xs sm:text-sm text-editorial-ink dark:text-slate-200 space-y-1">
                              <div className="font-bold text-editorial-inkMuted text-xs">
                                {language === 'vi' ? 'Giải thích:' : 'Explanation:'}
                              </div>
                              <p className="leading-relaxed">{currentQuiz.explain}</p>
                            </div>
                          )}

                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <button
                              onClick={handleTriggerAiDiagnosis}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-editorial-sand dark:border-editorial-sandDark text-editorial-ink dark:text-slate-200 hover:border-accent-500 text-xs font-semibold transition-colors"
                            >
                              <span>{language === 'vi' ? 'Phân tích lỗi chi tiết' : 'Detailed Breakdown'}</span>
                            </button>

                            {selectedAnswers[currentQuizIndex]?.trim() !== currentQuiz.answer.trim() && (
                              <button
                                onClick={handleCreateQuickCard}
                                disabled={!!cardCreatedMap[currentQuizIndex]}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                                  cardCreatedMap[currentQuizIndex]
                                    ? 'bg-growth-50 text-growth-600 border-growth-500/40'
                                    : 'border-editorial-sand dark:border-editorial-sandDark text-editorial-ink dark:text-slate-200 hover:border-accent-500'
                                }`}
                              >
                                <Zap className="w-3.5 h-3.5 text-streak-500" />
                                <span>
                                  {cardCreatedMap[currentQuizIndex]
                                    ? (language === 'vi' ? 'Đã lưu thẻ nhớ' : 'Saved to Cards')
                                    : (language === 'vi' ? 'Lưu thành thẻ nhớ' : 'Save Flashcard')}
                                </span>
                              </button>
                            )}
                          </div>

                          {showDiagnosis && (
                            <div className="p-4 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream/60 dark:bg-editorial-dark text-xs space-y-2">
                              {isLoadingDiagnosis ? (
                                <p className="text-editorial-inkMuted italic">
                                  {language === 'vi' ? 'Đang phân tích...' : 'Analyzing...'}
                                </p>
                              ) : aiDiagnosis ? (
                                <div className="space-y-2 text-editorial-ink dark:text-slate-200 leading-relaxed">
                                  <p><strong className="text-pitfall-600">{language === 'vi' ? 'Lý do sai:' : 'Why wrong:'}</strong> {aiDiagnosis.whyWrong}</p>
                                  <p><strong className="text-growth-600">{language === 'vi' ? 'Cách đúng:' : 'Why correct:'}</strong> {aiDiagnosis.whyCorrect}</p>
                                  <p className="font-semibold text-accent-600">{language === 'vi' ? 'Mẹo nhớ:' : 'Rule:'} {aiDiagnosis.reflexRule}</p>
                                </div>
                              ) : null}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Submit / Next Button */}
                      <div className="flex justify-end pt-2">
                        {!showExplanation ? (
                          <button
                            onClick={handleSubmitQuestion}
                            disabled={!selectedAnswers[currentQuizIndex]}
                            className="px-6 py-3 rounded-xl bg-accent-500 hover:bg-accent-600 disabled:opacity-40 text-white font-bold text-sm transition-colors shadow-xs"
                          >
                            {language === 'vi' ? 'Kiểm tra đáp án' : 'Check Answer'}
                          </button>
                        ) : (
                          <button
                            onClick={handleNextQuestion}
                            className="px-6 py-3 rounded-xl bg-accent-500 hover:bg-accent-600 text-white font-bold text-sm transition-colors flex items-center gap-2 shadow-xs"
                          >
                            <span>
                              {currentQuizIndex < quizPool.length - 1
                                ? (language === 'vi' ? 'Câu tiếp theo' : 'Next Question')
                                : (language === 'vi' ? 'Xem kết quả' : 'Finish Quiz')}
                            </span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="py-8 text-center space-y-5">
                  <div className="w-14 h-14 rounded-2xl bg-growth-50 text-growth-600 border border-growth-100 flex items-center justify-center mx-auto">
                    <Award className="w-7 h-7" />
                  </div>
                  <div>
                    <h3 className="text-xl font-heading font-bold text-editorial-ink dark:text-white">
                      {language === 'vi' ? 'Hoàn thành bài luyện tập!' : 'Lesson Complete!'}
                    </h3>
                    <p className="text-sm text-editorial-inkMuted mt-1">
                      {language === 'vi'
                        ? `Bạn làm đúng ${quizScore} / ${quizPool.length} câu (+50 XP).`
                        : `You scored ${quizScore} out of ${quizPool.length} (+50 XP).`}
                    </p>
                  </div>

                  <div className="flex items-center justify-center gap-3 pt-2">
                    <button
                      onClick={handleRestartQuiz}
                      className="px-5 py-2.5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark text-xs font-semibold hover:border-editorial-ink transition-colors"
                    >
                      {language === 'vi' ? 'Làm lại' : 'Try Again'}
                    </button>
                    <button
                      onClick={onClose}
                      className="px-6 py-2.5 rounded-xl bg-accent-500 hover:bg-accent-600 text-white text-xs font-bold transition-colors"
                    >
                      {language === 'vi' ? 'Hoàn tất' : 'Done'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
