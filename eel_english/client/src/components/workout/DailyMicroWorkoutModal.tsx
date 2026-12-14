'use client';

import React, { useState, useEffect } from 'react';
import { useLearning } from '../../context/LearningContext';
import { localizeGrammarGroup, pickEnSafe } from '../../utils/i18nData';
import { fetch1ClickWorkout, complete1ClickWorkout } from '../../lib/api';
import confetti from 'canvas-confetti';
import {
  X,
  Zap,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Trophy,
  Sparkles,
  BookOpen
} from 'lucide-react';

interface DailyMicroWorkoutModalProps {
  isOpen: boolean;
  workoutToken?: string;
  onClose: () => void;
}

interface WorkoutItem {
  category: string;
  topicTitle: string;
  questionText: string;
  options: string[];
  correctAnswer: string;
  quickRule: string;
  quickRuleEn?: string;
  originalMistake?: string;
}

const FALLBACK_QUESTIONS: WorkoutItem[] = [
  {
    category: 'Grammar',
    topicTitle: 'Present Simple vs Continuous',
    questionText: 'Look! She ___ a new dress today.',
    options: ['wears', 'is wearing', 'wore', 'wearing'],
    correctAnswer: 'is wearing',
    quickRule: 'Hành động đang diễn ra tại thời điểm nói (dấu hiệu "Look!") dùng Present Continuous: S + am/is/are + V-ing.',
    quickRuleEn: 'Actions happening right now ("Look!") take the Present Continuous: S + am/is/are + V-ing.'
  },
  {
    category: 'Grammar',
    topicTitle: 'Subject-Verb Agreement',
    questionText: 'Neither the teacher nor the students ___ in the classroom.',
    options: ['is', 'are', 'was', 'has been'],
    correctAnswer: 'are',
    quickRule: 'Với cấu trúc "Neither... nor...", động từ chia theo chủ ngữ gần nó nhất ("the students" -> are).',
    quickRuleEn: 'With "Neither... nor...", the verb agrees with the closer subject ("the students" -> are).'
  },
  {
    category: 'Vocabulary',
    topicTitle: 'Work & Productivity',
    questionText: 'We need to ___ our workflow to eliminate redundant steps and save time.',
    options: ['streamline', 'hesitate', 'deteriorate', 'scatter'],
    correctAnswer: 'streamline',
    quickRule: '"Streamline" (hợp lý hóa quy trình) thường đi với workflow/process.',
    quickRuleEn: '"Streamline" means making a workflow or system simpler and more efficient.'
  }
];

export const DailyMicroWorkoutModal: React.FC<DailyMicroWorkoutModalProps> = ({
  isOpen,
  workoutToken,
  onClose
}) => {
  const { userProfile, isAuthenticated, language, addXp, refreshDeficitCount } = useLearning();

  const [loading, setLoading] = useState<boolean>(true);
  const [token, setToken] = useState<string>('workout_local');
  const [questions, setQuestions] = useState<WorkoutItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState<boolean>(false);
  const [resolvedTexts, setResolvedTexts] = useState<string[]>([]);
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [isPersistedWorkout, setIsPersistedWorkout] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) {
      setCurrentIndex(0);
      setSelectedOption(null);
      setIsAnswered(false);
      setResolvedTexts([]);
      setCorrectCount(0);
      setIsCompleted(false);
      setIsPersistedWorkout(false);
      return;
    }

    let active = true;
    setLoading(true);

    fetch1ClickWorkout(workoutToken, userProfile?.id)
      .then((data) => {
        if (!active) return;
        const qList = data?.questions || data?.items;
        if (data && qList && qList.length > 0) {
          setQuestions(qList);
          const nextToken = data.token || workoutToken || 'workout_token';
          setToken(nextToken);
          setIsPersistedWorkout(Boolean(data.token && data.token !== 'workout_local'));
        } else {
          // The recovery flow must remain useful for guests and during a
          // temporary API/database outage. Use the local practice set instead
          // of presenting an empty modal that looks broken.
          setQuestions(FALLBACK_QUESTIONS);
          setToken('workout_local');
          setIsPersistedWorkout(false);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setQuestions(FALLBACK_QUESTIONS);
        setToken('workout_local');
        setIsPersistedWorkout(false);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, workoutToken]);

  if (!isOpen) return null;

  const currentQ = questions[currentIndex];
  const progressPercent = questions.length > 0 ? Math.round(((currentIndex + 1) / questions.length) * 100) : 0;

  const handleSelectOption = (opt: string) => {
    if (isAnswered || !currentQ) return;
    setSelectedOption(opt);
    setIsAnswered(true);

    const isCorrect = opt.trim().toLowerCase() === currentQ.correctAnswer.trim().toLowerCase();
    if (isCorrect) {
      setCorrectCount((prev) => prev + 1);
      setResolvedTexts((prev) => [...prev, currentQ.questionText]);
    }
  };

  const handleNext = async () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setIsAnswered(false);
    } else {
      setIsCompleted(true);
      try {
        confetti({ particleCount: 90, spread: 65, origin: { y: 0.6 } });
      } catch {}

      const finalResolvedTexts =
        selectedOption && currentQ && selectedOption.trim().toLowerCase() === currentQ.correctAnswer.trim().toLowerCase()
          ? Array.from(new Set([...resolvedTexts, currentQ.questionText]))
          : resolvedTexts;

      if (isPersistedWorkout && isAuthenticated) {
        try {
          const result = await complete1ClickWorkout({
            token,
            userId: userProfile?.id,
            resolvedTexts: finalResolvedTexts
          });
          if (result && typeof result.xpEarned === 'number') {
            addXp(result.xpEarned, 'Hoàn thành bài ôn tập phục hồi');
          }
          refreshDeficitCount();
        } catch {
          // The learner still receives the local completion screen; the next
          // authenticated retry can reconcile the server-side workout.
        }
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl card-editorial shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-editorial-sand dark:border-editorial-sandDark">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-streak-50 dark:bg-streak-500/15 text-streak-600 flex items-center justify-center">
              <Zap className="w-4 h-4 fill-current" />
            </div>
            <div>
              <h3 className="font-heading font-bold text-base text-editorial-ink dark:text-white">
                {language === 'vi' ? 'Ôn tập 2 phút hôm nay' : '2-Minute Daily Review'}
              </h3>
              <p className="text-xs text-editorial-inkMuted">
                {language === 'vi' ? 'Củng cố ngay các điểm hay nhầm' : 'Reinforce recent mistakes'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="icon-visible p-1.5 rounded-xl text-editorial-inkMuted hover:text-editorial-ink transition-colors"
            aria-label={language === 'vi' ? 'Đóng bài ôn tập' : 'Close review'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!isCompleted && !loading && (
          <div className="w-full bg-editorial-cream dark:bg-editorial-dark h-1.5">
            <div
              className="bg-accent-500 h-1.5 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        )}

        <div className="p-6 overflow-y-auto space-y-5">
          {loading ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-7 h-7 mx-auto border-2 border-accent-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-editorial-inkMuted">
                {language === 'vi' ? 'Đang chuẩn bị bài ôn tập từ lịch sử lỗi sai...' : 'Preparing review questions...'}
              </p>
            </div>
          ) : isCompleted ? (
            <div className="py-8 text-center space-y-5">
              <div className="w-14 h-14 rounded-2xl bg-streak-50 dark:bg-streak-500/15 text-streak-600 flex items-center justify-center mx-auto">
                <Trophy className="w-7 h-7" />
              </div>

              <div className="space-y-1.5">
                <h4 className="font-heading text-xl font-bold text-editorial-ink dark:text-white">
                  {language === 'vi' ? 'Hoàn thành bài ôn phục hồi!' : 'Workout Completed!'}
                </h4>
                <p className="text-sm text-editorial-inkMuted max-w-sm mx-auto">
                  {isPersistedWorkout && isAuthenticated
                    ? (language === 'vi'
                      ? `Bạn đã làm đúng ${correctCount}/${questions.length} câu. Hồ sơ lỗ hổng đã được cập nhật!`
                      : `You answered ${correctCount}/${questions.length} correctly. Recovery progress updated!`)
                    : (language === 'vi'
                      ? `Bạn đã làm đúng ${correctCount}/${questions.length} câu trong phiên luyện tập này.`
                      : `You answered ${correctCount}/${questions.length} correctly in this practice session.`)}
                </p>
              </div>

              {isPersistedWorkout && isAuthenticated ? (
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-growth-50 dark:bg-growth-500/15 text-growth-600 text-xs font-bold">
                  <Sparkles className="w-4 h-4" />
                  <span>+50 XP {language === 'vi' ? 'Thưởng ôn tập' : 'Review Bonus'}</span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-editorial-cream dark:bg-editorial-dark text-editorial-inkMuted text-xs font-semibold">
                  <span>{language === 'vi' ? 'Phiên luyện tập cục bộ' : 'Local practice session'}</span>
                </div>
              )}

              <div className="pt-2">
                <button
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-xl bg-accent-500 hover:bg-accent-600 text-white font-semibold text-sm transition-colors"
                >
                  {language === 'vi' ? 'Quay lại học tiếp' : 'Return to Workspace'}
                </button>
              </div>
            </div>
          ) : questions.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-editorial-cream dark:bg-editorial-dark text-editorial-inkMuted flex items-center justify-center mx-auto">
                <BookOpen className="w-7 h-7" />
              </div>
              <h4 className="font-heading text-lg font-bold text-editorial-ink dark:text-white">
                {language === 'vi' ? 'Chưa có lỗi cần ôn hôm nay' : 'No recovery items yet'}
              </h4>
              <p className="text-xs text-editorial-inkMuted max-w-sm mx-auto">
                {language === 'vi'
                  ? 'Hãy hoàn thành một bài luyện hoặc một lượt nói để EEL tạo bài ôn tập từ chính lỗi của bạn.'
                  : 'Complete a lesson or speaking turn first so EEL can build a workout from your own evidence.'}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-accent-500 hover:bg-accent-600 text-white font-semibold text-sm transition-colors"
              >
                {language === 'vi' ? 'Quay lại học' : 'Back to learning'}
              </button>
            </div>
          ) : currentQ ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-editorial-inkMuted">
                  {language === 'vi' ? 'Câu' : 'Question'} {currentIndex + 1} / {questions.length}
                </span>
                <span className="px-2.5 py-0.5 rounded-lg bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark text-editorial-inkMuted font-semibold">
                  {localizeGrammarGroup(currentQ.topicTitle, language)}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark">
                <p className="font-heading text-base sm:text-lg font-bold text-editorial-ink dark:text-white leading-relaxed">
                  {currentQ.questionText}
                </p>
              </div>

              <div className="space-y-2.5">
                {(currentQ.options || []).map((opt, idx) => {
                  const isChosen = selectedOption === opt;
                  const isCorrectAnswer = opt.trim().toLowerCase() === currentQ.correctAnswer.trim().toLowerCase();

                  let btnStyle = 'bg-white dark:bg-editorial-darkSoft border-editorial-sand dark:border-editorial-sandDark text-editorial-ink dark:text-slate-200 hover:border-accent-500';
                  if (isAnswered) {
                    if (isCorrectAnswer) {
                      btnStyle = 'bg-growth-50 dark:bg-growth-500/15 border-growth-500 text-growth-600 font-bold';
                    } else if (isChosen) {
                      btnStyle = 'bg-pitfall-50 dark:bg-pitfall-500/15 border-pitfall-500 text-pitfall-600 font-semibold';
                    } else {
                      btnStyle = 'opacity-50 border-editorial-sand';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      onClick={() => handleSelectOption(opt)}
                      disabled={isAnswered}
                      className={`w-full flex items-center justify-between p-3.5 rounded-xl border text-sm text-left transition-all font-medium ${btnStyle}`}
                    >
                      <span>{opt}</span>
                      {isAnswered && isCorrectAnswer && <CheckCircle2 className="w-4 h-4 text-growth-600 shrink-0" />}
                      {isAnswered && isChosen && !isCorrectAnswer && <AlertCircle className="w-4 h-4 text-pitfall-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {isAnswered && (
                <div className="p-4 rounded-xl bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-accent-600">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{language === 'vi' ? 'Ghi nhớ nhanh:' : 'Quick Rule:'}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-editorial-ink dark:text-slate-200 leading-relaxed">
                    {language === 'en'
                      ? pickEnSafe(currentQ.quickRuleEn || currentQ.quickRule, `Correct answer: "${currentQ.correctAnswer}".`)
                      : currentQ.quickRule}
                  </p>
                </div>
              )}
            </div>
          ) : null}
        </div>

        {!isCompleted && !loading && (
          <div className="flex items-center justify-end px-6 py-3.5 border-t border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark">
            {isAnswered && (
              <button
                onClick={handleNext}
                className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-accent-500 hover:bg-accent-600 text-white font-semibold text-sm transition-colors"
              >
                <span>
                  {currentIndex + 1 < questions.length
                    ? (language === 'vi' ? 'Câu tiếp theo' : 'Next Question')
                    : (language === 'vi' ? 'Xem kết quả' : 'Finish')}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
