'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useLearning } from '../../context/LearningContext';
import { CEFR_LEVELS_META, GRAMMAR_LESSONS } from '../../data/cefrRoadmap';
import { CefrLevel } from '../../types';
import { localizeGrammarGroup, pickEnSafe } from '../../utils/i18nData';
import { GrammarLessonModal } from './GrammarLessonModal';
import { ContentIntro } from '../layout/ContentIntro';
import { fetchGrammarLevels, fetchGrammarLesson, recordMistake, createQuickSrsCard } from '../../lib/api';
import { speakEnglish } from '../../utils/speech';
import {
  Check,
  Volume2,
  Search,
  ArrowLeft,
  ArrowRight,
  Compass,
  Lightbulb,
  Zap,
  Lock,
  BookOpen
} from 'lucide-react';

const MODULE_NAME_EN_MAP: Record<string, string> = {
  'Từ loại': 'Parts of Speech',
  'Thì hiện tại đơn': 'Present Simple',
  'Hiện tại đơn': 'Present Simple',
  'Động từ to be': 'Verb "To Be"',
  'Thì quá khứ': 'Past Tenses',
  'Quá khứ đơn': 'Past Simple',
  'Thì tương lai': 'Future Tenses',
  'Tương lai đơn': 'Future Simple',
  'Thì hoàn thành': 'Perfect Tenses',
  'Hiện tại hoàn thành': 'Present Perfect',
  'Lượng từ': 'Quantifiers',
  'Giới từ': 'Prepositions',
  'Mạo từ': 'Articles',
  'Đại từ': 'Pronouns',
  'Danh từ': 'Nouns',
  'Tính từ': 'Adjectives',
  'Trạng từ': 'Adverbs',
  'Tính từ & Trạng từ': 'Adjectives & Adverbs',
  'Động từ khiếm khuyết': 'Modal Verbs',
  'Câu điều kiện': 'Conditionals',
  'Câu bị động': 'Passive Voice',
  'Mệnh đề quan hệ': 'Relative Clauses',
  'Câu so sánh': 'Comparisons',
  'Mệnh đề danh từ': 'Noun Clauses',
  'Đảo ngữ': 'Inversion',
  'Rút gọn mệnh đề': 'Reduced Clauses',
  'Cụm động từ': 'Phrasal Verbs',
  'Ngữ pháp căn bản': 'Core Grammar',
  'Ngữ pháp nâng cao': 'Advanced Grammar',
  'Cấu trúc câu': 'Sentence Structures',
};

export const RoadmapView: React.FC = () => {
  const {
    userProfile,
    completedLessons,
    lessonScores,
    language,
    addXp,
    isAuthenticated,
    openAuthModal,
    refreshDeficitCount,
    targetLevel,
    preferredAccent,
    preferredSpeechRate,
    targetGrammarLessonId,
    clearTargetGrammarLesson,
    showToast
  } = useLearning();

  const initialCefr: CefrLevel = targetLevel === 'A2' ? 'A2' : targetLevel === 'C1' ? 'C1' : 'A1';
  const [selectedLevel, setSelectedLevel] = useState<CefrLevel>(initialCefr);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [dbLessons, setDbLessons] = useState<any[]>([]);
  const [isLoadingLevels, setIsLoadingLevels] = useState<boolean>(false);

  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [fullLessonData, setFullLessonData] = useState<any | null>(null);

  const [activeFormIndex, setActiveFormIndex] = useState<number>(0);
  const [isAudioPlaying, setIsAudioPlaying] = useState<boolean>(false);
  const [quizSelectedOption, setQuizSelectedOption] = useState<string | null>(null);
  const [quizAnswered, setQuizAnswered] = useState<boolean>(false);
  const [showQuickHint, setShowQuickHint] = useState<boolean>(false);
  const [quickCardCreated, setQuickCardCreated] = useState<boolean>(false);

  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [modalInitialTab, setModalInitialTab] = useState<'theory' | 'errors' | 'quiz'>('quiz');
  const [mobileTab, setMobileTab] = useState<'curriculum' | 'stage'>('curriculum');

  useEffect(() => {
    if (!targetGrammarLessonId) return;
    const prefix = targetGrammarLessonId.split('-')[0].toUpperCase();
    if (['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].includes(prefix)) {
      setSelectedLevel(prefix as CefrLevel);
    }
    setSelectedLessonId(targetGrammarLessonId);
    setMobileTab('stage');
  }, [targetGrammarLessonId]);

  useEffect(() => {
    let isMounted = true;
    setIsLoadingLevels(true);

    fetchGrammarLevels(selectedLevel)
      .then((data) => {
        if (!isMounted) return;
        if (data && Array.isArray(data.units) && data.units.length > 0) {
          setDbLessons(data.units);
          if (targetGrammarLessonId && data.units.some((u: any) => u.id === targetGrammarLessonId)) {
            setSelectedLessonId(targetGrammarLessonId);
            clearTargetGrammarLesson();
          } else {
            const firstIncomplete = data.units.find((u: any) => !completedLessons.includes(u.id)) || data.units[0];
            setSelectedLessonId(firstIncomplete?.id || null);
          }
        } else {
          const fallback = GRAMMAR_LESSONS.filter((l) => l.level === selectedLevel);
          setDbLessons(fallback);
          setSelectedLessonId(fallback[0]?.id || null);
        }
      })
      .catch(() => {
        if (isMounted) {
          const fallback = GRAMMAR_LESSONS.filter((l) => l.level === selectedLevel);
          setDbLessons(fallback);
          setSelectedLessonId(fallback[0]?.id || null);
        }
      })
      .finally(() => {
        if (isMounted) setIsLoadingLevels(false);
      });

    return () => { isMounted = false; };
  }, [selectedLevel]);

  useEffect(() => {
    if (!selectedLessonId) {
      setFullLessonData(null);
      return;
    }

    let isMounted = true;
    setActiveFormIndex(0);
    setQuizSelectedOption(null);
    setQuizAnswered(false);
    setShowQuickHint(false);
    setQuickCardCreated(false);

    fetchGrammarLesson(selectedLessonId)
      .then((data) => {
        if (!isMounted) return;
        if (data) {
          setFullLessonData(data);
        } else {
          const fallback = dbLessons.find((l) => l.id === selectedLessonId);
          setFullLessonData(fallback || null);
        }
      })
      .catch(() => {
        if (isMounted) {
          const fallback = dbLessons.find((l) => l.id === selectedLessonId);
          setFullLessonData(fallback || null);
        }
      });

    return () => { isMounted = false; };
  }, [selectedLessonId, dbLessons]);

  const filteredLessons = useMemo(() => {
    if (!searchQuery.trim()) return dbLessons;
    const q = searchQuery.toLowerCase();
    return dbLessons.filter((lesson) => {
      const matchTitle = (lesson.title || lesson.titleEn || '').toLowerCase().includes(q) ||
        (lesson.titleVi || '').toLowerCase().includes(q);
      return matchTitle;
    });
  }, [dbLessons, searchQuery]);

  const groupedModules = useMemo(() => {
    const moduleMap = new Map<string, any[]>();
    filteredLessons.forEach((lesson) => {
      const rawModName = lesson.group || lesson.lesson_group || lesson.category || 'Ngữ pháp căn bản';
      const modName = language === 'en' ? (MODULE_NAME_EN_MAP[rawModName] || rawModName) : rawModName;
      if (!moduleMap.has(modName)) moduleMap.set(modName, []);
      moduleMap.get(modName)!.push(lesson);
    });
    const groups: { moduleName: string; lessons: any[] }[] = [];
    moduleMap.forEach((lessons, moduleName) => groups.push({ moduleName, lessons }));
    return groups;
  }, [filteredLessons, language]);

  const levelDoneLessons = dbLessons.filter((l) => completedLessons.includes(l.id));
  const levelProgress = dbLessons.length > 0 ? Math.round((levelDoneLessons.length / dbLessons.length) * 100) : 0;

  const currentLessonIndex = filteredLessons.findIndex((l) => l.id === selectedLessonId);
  const prevLesson = currentLessonIndex > 0 ? filteredLessons[currentLessonIndex - 1] : null;
  const nextLesson = currentLessonIndex >= 0 && currentLessonIndex < filteredLessons.length - 1 ? filteredLessons[currentLessonIndex + 1] : null;

  const selectedLesson = useMemo(() => {
    return fullLessonData || dbLessons.find((l) => l.id === selectedLessonId) || dbLessons[0] || null;
  }, [fullLessonData, dbLessons, selectedLessonId]);

  const isSelectedLessonDone = selectedLesson ? completedLessons.includes(selectedLesson.id) : false;
  const selectedLessonScore = selectedLesson ? lessonScores[selectedLesson.id] : null;

  const handlePlayAudio = (text: string) => {
    if (!text || isAudioPlaying) return;
    setIsAudioPlaying(true);
    speakEnglish(text, preferredAccent, preferredSpeechRate).finally(() => setIsAudioPlaying(false));
  };

  const activeQuiz = useMemo(() => {
    if (!selectedLesson) return null;
    const pool = selectedLesson.pool || selectedLesson.quizzes || [];
    if (pool.length > 0) {
      const q = pool[0];
      if (q.options && q.answer) {
        return {
          sentence:
            q.sentence ||
            (language === 'en'
              ? pickEnSafe(q.promptEn, pickEnSafe(q.prompt, 'Select the right answer:'))
              : (q.prompt || 'Chọn đáp án đúng:')),
          options: q.options,
          answer: q.answer,
          explain: language === 'vi'
            ? (q.explain || q.explanationVi || 'Chính xác! Bạn đã nắm được quy tắc bài này.')
            : pickEnSafe(q.explainEn || q.explanationEn, `Correct answer: "${q.answer}". Review the grammar formula above.`)
        };
      }
    }
    return null;
  }, [selectedLesson, language]);

  const handleSelectQuizOption = (opt: string) => {
    if (quizAnswered || !activeQuiz) return;
    setQuizSelectedOption(opt);
    setQuizAnswered(true);

    const isCorrect = opt.trim().toLowerCase() === activeQuiz.answer.trim().toLowerCase();
    if (isCorrect) {
      addXp(10);
    } else {
      recordMistake({
        userId: userProfile?.id,
        category: 'grammar',
        topicId: selectedLesson.id || 'grammar',
        topicTitle: language === 'en'
          ? (selectedLesson.title || selectedLesson.titleEn || 'Grammar Topic')
          : (selectedLesson.titleVi || selectedLesson.title || 'Ngữ pháp'),
        questionText: activeQuiz.sentence,
        wrongAnswer: opt,
        correctAnswer: activeQuiz.answer,
        quickRule: language === 'en' ? pickEnSafe(selectedLesson.formulaEn, 'Check subject-verb agreement and sentence structure.') : (selectedLesson.formula || 'Kiểm tra chủ ngữ và thì của câu.'),
        similarExample: selectedLesson.example,
        source: 'grammar_quiz',
        skill: 'grammar',
        severity: 'medium'
      }).then(() => refreshDeficitCount());
    }
  };

  const handleCreateInstantFlashcard = async () => {
    if (!activeQuiz) return;
    if (!isAuthenticated || !userProfile?.id) {
      openAuthModal('login');
      return;
    }
    try {
      const result = await createQuickSrsCard({
        userId: userProfile?.id,
        word: activeQuiz.answer,
        topic: language === 'en'
          ? (selectedLesson.title || selectedLesson.titleEn || 'Grammar')
          : (selectedLesson.titleVi || selectedLesson.title || 'Ngữ pháp'),
        quickRule: language === 'en' ? pickEnSafe(selectedLesson.formulaEn, activeQuiz.explain) : (selectedLesson.formula || activeQuiz.explain),
        example: activeQuiz.sentence
      });
      if (!result) {
        showToast(
          language === 'vi' ? 'Chưa thể tạo thẻ SRS lúc này.' : 'The SRS card could not be created right now.',
          'warning'
        );
        return;
      }
      setQuickCardCreated(true);
      if (Number(result.xpEarned) > 0) {
        addXp(Number(result.xpEarned), language === 'vi' ? 'Lưu thẻ ghi nhớ' : 'Saved flashcard');
      }
    } catch {
      showToast(
        language === 'vi' ? 'Có lỗi khi tạo thẻ SRS.' : 'There was a problem creating the SRS card.',
        'warning'
      );
    }
  };

  const lessonForms = useMemo(() => {
    if (!selectedLesson) return [];
    const forms = selectedLesson.lesson?.forms;
    if (Array.isArray(forms) && forms.length > 0) {
      return forms.map((f: any) => ({
        label: language === 'en'
          ? pickEnSafe(f.labelEn, f.label === 'Khẳng định' ? 'Affirmative' : f.label === 'Phủ định' ? 'Negative' : f.label === 'Nghi vấn' ? 'Question' : 'Form')
          : f.label,
        pattern: language === 'en'
          ? pickEnSafe(f.patternEn, pickEnSafe(f.pattern, pickEnSafe(selectedLesson.formulaEn, 'Grammar pattern')))
          : f.pattern,
        example: f.example
      }));
    }
    return [
      {
        label: language === 'vi' ? 'Khẳng định' : 'Affirmative',
        pattern: language === 'en' ? pickEnSafe(selectedLesson.formulaEn, pickEnSafe(selectedLesson.formula, 'S + V + O')) : (selectedLesson.formula || 'S + V + O'),
        example: selectedLesson.example || 'She is a diligent learner.'
      }
    ];
  }, [selectedLesson, language]);

  const currentForm = lessonForms[activeFormIndex] || lessonForms[0];

  return (
    <div className="ecu-content-page max-w-6xl mx-auto space-y-6">

      <ContentIntro
        language={language}
        eyebrow={{ vi: 'LỘ TRÌNH NGỮ PHÁP', en: 'GRAMMAR ROADMAP' }}
        title={{ vi: 'Học theo cấp độ, sửa đúng điểm yếu.', en: 'Study by level and repair the gaps that matter.' }}
        description={{
          vi: 'Chọn một cấp độ, học một quy tắc vừa đủ và kiểm tra ngay bằng câu mẫu. Mỗi bài hoàn thành sẽ đưa bạn gần hơn tới mục tiêu CEFR.',
          en: 'Choose a level, learn one focused rule, and check it immediately with a model sentence. Every completed lesson moves you closer to your CEFR target.'
        }}
        meta={(
          <div className="space-y-1.5">
            <div className="font-bold uppercase tracking-[0.12em] text-editorial-inkMuted">CEFR</div>
            <div className="font-heading text-lg font-extrabold text-editorial-ink dark:text-white">A1 — C2</div>
            <div>{language === 'vi' ? '19 chủ đề nền tảng' : '19 foundation topics'}</div>
          </div>
        )}
      />

      {/* 1. CLEAN LEVEL BAR & PROGRESS */}
      <div className="border-b border-editorial-sand dark:border-editorial-sandDark pb-4">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">

          {/* CEFR Level Tabs */}
          <div role="tablist" aria-label={language === 'vi' ? 'Cấp độ CEFR' : 'CEFR levels'} className="flex items-end gap-4 border-b border-editorial-sand dark:border-editorial-sandDark text-xs overflow-x-auto max-w-full">
            {CEFR_LEVELS_META.map((meta) => {
              const isSelected = selectedLevel === meta.level;
              return (
                <button
                  key={meta.level}
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    setSelectedLevel(meta.level);
                    setMobileTab('curriculum');
                  }}
                  className={`shrink-0 border-b-2 px-1 py-2.5 font-semibold transition-all whitespace-nowrap ${isSelected
                    ? 'border-accent-600 text-accent-700 dark:border-accent-300 dark:text-accent-300'
                    : 'border-transparent text-editorial-inkMuted hover:border-editorial-sand hover:text-editorial-ink dark:hover:text-white'
                    }`}
                >
                  <span className="font-mono font-bold">{meta.level}</span>
                  <span className="hidden sm:inline ml-1.5 font-normal opacity-85">
                    {language === 'vi' ? meta.nameVi.split(' ')[0] : meta.nameEn}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Progress & Search */}
          <div className="flex items-center gap-4 w-full lg:w-auto justify-between lg:justify-end text-xs">
            <div className="flex items-center gap-2 text-editorial-inkMuted">
              <span className="font-bold text-editorial-ink dark:text-white font-mono">
                {levelDoneLessons.length}/{dbLessons.length}
              </span>
              <span>{language === 'vi' ? 'bài đã học' : 'done'}</span>
              <span className="text-editorial-sand">·</span>
              <span className="font-bold text-growth-500 font-mono">{levelProgress}%</span>
            </div>

            <div className="relative w-48 sm:w-60 hidden md:block">
              <Search className="w-3.5 h-3.5 text-editorial-inkMuted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={language === 'vi' ? 'Tìm tên bài học...' : 'Find a lesson...'}
                className="w-full pl-9 pr-3 py-2 bg-white dark:bg-editorial-darkSoft border border-editorial-sand dark:border-editorial-sandDark rounded-xl text-xs text-editorial-ink dark:text-white focus:outline-none focus:border-accent-500 transition-colors"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Toggle */}
      <div className="flex lg:hidden border border-editorial-sand dark:border-editorial-sandDark rounded-xl p-1 text-xs font-semibold bg-white dark:bg-editorial-darkSoft">
        <button
          onClick={() => setMobileTab('curriculum')}
          className={`flex-1 py-2 rounded-lg transition-colors ${mobileTab === 'curriculum'
            ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink'
            : 'text-editorial-inkMuted'
            }`}
        >
          {language === 'vi' ? `Danh sách bài (${filteredLessons.length})` : `Lessons (${filteredLessons.length})`}
        </button>
        <button
          onClick={() => setMobileTab('stage')}
          className={`flex-1 py-2 rounded-lg transition-colors ${mobileTab === 'stage'
            ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink'
            : 'text-editorial-inkMuted'
            }`}
        >
          {language === 'vi' ? 'Nội dung bài học' : 'Current Lesson'}
        </button>
      </div>

      {/* 2. TWO-PANE WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

        {/* LEFT COLUMN: SIMPLE, CLEAN LESSON INDEX */}
        <div className={`lg:col-span-4 card-editorial overflow-hidden ${mobileTab === 'stage' ? 'hidden lg:block' : 'block'}`}>
          <div className="px-5 py-3.5 border-b border-editorial-sand/80 dark:border-editorial-sandDark flex items-center justify-between text-xs bg-editorial-cream/50 dark:bg-editorial-dark">
            <span className="font-bold text-editorial-ink dark:text-white">
              {language === 'vi' ? `Danh sách bài cấp độ ${selectedLevel}` : `Level ${selectedLevel} Lessons`}
            </span>
            <span className="font-mono text-editorial-inkMuted">
              {filteredLessons.length} {language === 'vi' ? 'bài' : 'lessons'}
            </span>
          </div>

          <div className="max-h-[680px] overflow-y-auto divide-y divide-editorial-sand/50 dark:divide-editorial-sandDark/50 custom-scrollbar">
            {isLoadingLevels ? (
              <div className="py-16 text-center text-xs text-editorial-inkMuted">
                {language === 'vi' ? 'Đang tải danh sách bài học...' : 'Loading lessons...'}
              </div>
            ) : filteredLessons.length === 0 ? (
              <div className="p-8 text-center text-editorial-inkMuted text-xs">
                {language === 'vi' ? 'Không tìm thấy bài học phù hợp.' : 'No lessons found.'}
              </div>
            ) : (
              groupedModules.map((moduleGroup, gIdx) => (
                <div key={gIdx} className="p-2.5 sm:p-3">
                  <div className="px-3 py-1.5 text-[11px] font-bold text-accent-600 uppercase tracking-wider">
                    {moduleGroup.moduleName}
                  </div>

                  <div className="space-y-1 mt-1">
                    {moduleGroup.lessons.map((lesson, lIdx) => {
                      const isDone = completedLessons.includes(lesson.id);
                      const isSelected = selectedLessonId === lesson.id;
                      const score = lessonScores[lesson.id];
                      const titleVi = lesson.titleVi || lesson.title;
                      const titleEn = lesson.title || lesson.titleEn;

                      return (
                        <button
                          key={lesson.id}
                          onClick={() => {
                            setSelectedLessonId(lesson.id);
                            setMobileTab('stage');
                          }}
                          className={`w-full text-left px-3.5 py-3 rounded-xl transition-all flex items-center gap-3 ${isSelected
                            ? 'bg-editorial-cream dark:bg-editorial-dark text-editorial-ink dark:text-white border border-accent-500/50 shadow-xs'
                            : 'hover:bg-editorial-cream/60 dark:hover:bg-editorial-dark/50 text-editorial-ink dark:text-slate-200 border border-transparent'
                            }`}
                        >
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                            isDone
                              ? 'bg-growth-50 text-growth-600 border border-growth-500/30'
                              : isSelected
                              ? 'bg-accent-500 text-white'
                              : 'bg-editorial-cream dark:bg-editorial-dark text-editorial-inkMuted'
                          }`}>
                            {isDone ? <Check className="w-3.5 h-3.5" /> : (lIdx + 1)}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs sm:text-sm font-semibold truncate">
                                {language === 'en' ? titleEn : titleVi}
                              </span>
                              {isDone && score && (
                                <span className="font-mono text-[10px] font-bold text-growth-600 shrink-0">
                                  {score}%
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-editorial-inkMuted truncate mt-0.5">
                              {language === 'en' ? localizeGrammarGroup(lesson.group, 'en') : titleEn}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: CLEAR 3-STEP LESSON WORKBENCH */}
        <div className={`lg:col-span-8 space-y-5 ${mobileTab === 'curriculum' ? 'hidden lg:block' : 'block'}`}>
          {!selectedLesson ? (
            <div className="card-editorial p-14 text-center text-editorial-inkMuted text-sm">
              {language === 'vi' ? 'Chọn một bài học bên trái để bắt đầu.' : 'Select a lesson on the left to start.'}
            </div>
          ) : (
            <div className="card-editorial p-6 sm:p-8 space-y-7">

              {/* LESSON HEADER */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-editorial-sand/80 dark:border-editorial-sandDark">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-accent-600 flex items-center gap-2">
                    <span>{language === 'vi' ? `Cấp độ ${selectedLevel}` : `Level ${selectedLevel}`}</span>
                    <span>·</span>
                    <span>
                      {localizeGrammarGroup(selectedLesson.group, language)}
                    </span>
                  </div>

                  <h2 className="text-2xl sm:text-3xl font-heading font-extrabold tracking-tight text-editorial-ink dark:text-white leading-tight">
                    {language === 'en' ? (selectedLesson.title || selectedLesson.titleEn) : (selectedLesson.titleVi || selectedLesson.title)}
                  </h2>

                  <p className="text-xs sm:text-sm text-editorial-inkMuted">
                    {language === 'en'
                      ? pickEnSafe(selectedLesson.summaryEn, '')
                      : (selectedLesson.title || selectedLesson.titleEn)}
                  </p>
                </div>

                {isSelectedLessonDone && (
                  <span className="font-mono text-xs font-bold text-growth-600 border border-growth-500/30 px-3 py-1 rounded-full bg-growth-50 shrink-0">
                    {language === 'vi' ? 'Đã hoàn thành' : 'Completed'} {selectedLessonScore ? `· ${selectedLessonScore}%` : ''}
                  </span>
                )}
              </div>

              {/* STEP 1: FORMULA & AUDIO EXAMPLE */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-editorial-ink dark:text-white">
                    {language === 'vi' ? 'Bước 1 · Công thức & Mẫu câu' : 'Step 1 · Formula & Example'}
                  </span>

                  <div className="flex items-center gap-1 border border-editorial-sand dark:border-editorial-sandDark p-0.5 rounded-xl text-xs bg-editorial-cream/60 dark:bg-editorial-dark">
                    {lessonForms.map((form: any, idx: number) => (
                      <button
                        key={idx}
                        onClick={() => setActiveFormIndex(idx)}
                        className={`px-3 py-1 rounded-lg font-medium transition-colors ${activeFormIndex === idx
                          ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink font-semibold'
                          : 'text-editorial-inkMuted hover:text-editorial-ink'
                          }`}
                      >
                        {form.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream/60 dark:bg-editorial-dark space-y-3">
                  <div className="font-mono text-base sm:text-lg font-bold text-editorial-ink dark:text-white">
                    {currentForm.pattern || (language === 'en' ? pickEnSafe(selectedLesson.formulaEn, 'Grammar pattern') : selectedLesson.formula)}
                  </div>

                  {currentForm.example && (
                    <div className="pt-3 border-t border-editorial-sand/80 dark:border-editorial-sandDark flex items-center justify-between gap-3">
                      <div className="text-sm sm:text-base font-medium text-editorial-ink dark:text-slate-200 italic">
                        "{currentForm.example}"
                      </div>
                      <button
                        onClick={() => handlePlayAudio(currentForm.example)}
                        className="px-3.5 py-2 rounded-xl bg-white dark:bg-editorial-darkSoft border border-editorial-sand dark:border-editorial-sandDark hover:border-accent-500 text-editorial-ink dark:text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 shadow-xs transition-colors"
                      >
                        <Volume2 className="w-4 h-4 text-accent-500" />
                        <span>{language === 'vi' ? 'Nghe câu mẫu' : 'Listen'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* STEP 2: WHEN TO USE & COMMON PITFALL */}
              <div className="space-y-3">
                <div className="text-xs font-bold text-editorial-ink dark:text-white">
                  {language === 'vi' ? 'Bước 2 · Cách dùng & Tránh lỗi sai' : 'Step 2 · Usage & Common Mistakes'}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-dark space-y-1.5">
                    <div className="text-xs font-bold text-editorial-inkMuted">
                      {language === 'vi' ? 'Khi nào dùng?' : 'When to use'}
                    </div>
                    <p className="text-xs sm:text-sm text-editorial-ink dark:text-slate-200 leading-relaxed">
                      {language === 'en'
                        ? pickEnSafe(
                            selectedLesson.lesson?.purposeEn || selectedLesson.summaryEn || selectedLesson.theoryEn,
                            'Apply this grammar pattern accurately according to context and subject agreement.'
                          )
                        : (selectedLesson.lesson?.purpose || selectedLesson.summary)}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-dark space-y-2">
                    <div className="text-xs font-bold text-editorial-inkMuted">
                      {language === 'vi' ? 'So sánh đúng / sai' : 'Right vs Wrong'}
                    </div>
                    <div className="space-y-1.5 text-xs sm:text-sm">
                      <div className="text-pitfall-600 line-through">
                        {language === 'en'
                          ? pickEnSafe(
                              selectedLesson.mistakeEn,
                              pickEnSafe((selectedLesson.mistake || '').replace(/^Sai:\s*/i, 'Wrong: '), 'Wrong: ' + (selectedLesson.lesson?.errors?.[0]?.wrong || 'She are a student.'))
                            )
                          : (selectedLesson.mistake || 'Sai: She are a student.')}
                      </div>
                      <div className="text-growth-600 dark:text-growth-500 font-bold">
                        {selectedLesson.example
                          ? `${language === 'vi' ? 'Đúng:' : 'Correct:'} ${selectedLesson.example}`
                          : (language === 'vi' ? 'Đúng: She is a student.' : 'Correct: She is a student.')}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* STEP 3: QUICK CHECK */}
              {activeQuiz && (
                <div className="p-5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream/40 dark:bg-editorial-dark space-y-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-editorial-ink dark:text-white">
                      {language === 'vi' ? 'Bước 3 · Thử làm 1 câu' : 'Step 3 · Quick Check'}
                    </span>

                    <button
                      onClick={() => setShowQuickHint((prev) => !prev)}
                      className="flex items-center gap-1.5 text-accent-600 font-semibold hover:underline"
                    >
                      <Lightbulb className="w-3.5 h-3.5" />
                      <span>{showQuickHint ? (language === 'vi' ? 'Ẩn gợi ý' : 'Hide hint') : (language === 'vi' ? 'Xem gợi ý' : 'Show hint')}</span>
                    </button>
                  </div>

                  <div className="text-sm sm:text-base font-bold text-editorial-ink dark:text-white">
                    {activeQuiz.sentence}
                  </div>

                  {showQuickHint && (
                    <div className="p-3 rounded-lg bg-streak-50 border border-streak-500/30 text-xs text-editorial-ink">
                      {language === 'vi' ? 'Công thức áp dụng:' : 'Formula:'}{' '}
                      <strong>
                        {language === 'en'
                          ? pickEnSafe(selectedLesson.formulaEn, currentForm?.pattern || 'Follow the grammar formula above')
                          : selectedLesson.formula}
                      </strong>
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs sm:text-sm">
                    {activeQuiz.options.map((opt: string, idx: number) => {
                      const isSelected = quizSelectedOption === opt;
                      const isCorrect = opt.trim().toLowerCase() === activeQuiz.answer.trim().toLowerCase();

                      let btnStyle = 'bg-white dark:bg-editorial-darkSoft border-editorial-sand dark:border-editorial-sandDark hover:border-accent-500 text-editorial-ink dark:text-white';
                      if (quizAnswered) {
                        if (isCorrect) {
                          btnStyle = 'bg-growth-500 text-white border-growth-500 font-bold';
                        } else if (isSelected && !isCorrect) {
                          btnStyle = 'bg-pitfall-500 text-white border-pitfall-500 font-bold';
                        } else {
                          btnStyle = 'opacity-40 border-transparent';
                        }
                      }

                      return (
                        <button
                          key={idx}
                          onClick={() => handleSelectQuizOption(opt)}
                          disabled={quizAnswered}
                          className={`py-2.5 px-3 rounded-xl border font-semibold transition-all text-center ${btnStyle}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {quizAnswered && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                      <p className="text-editorial-ink dark:text-slate-200">{activeQuiz.explain}</p>

                      {quizSelectedOption?.trim().toLowerCase() !== activeQuiz.answer.trim().toLowerCase() && (
                        <button
                          onClick={handleCreateInstantFlashcard}
                          disabled={quickCardCreated}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold border transition-colors ${quickCardCreated
                            ? 'bg-growth-50 text-growth-600 border-growth-500/40'
                            : 'bg-white border-editorial-sand text-editorial-ink hover:border-accent-500'
                            }`}
                        >
                          <Zap className="w-3.5 h-3.5 text-streak-500" />
                          <span>{quickCardCreated ? (language === 'vi' ? 'Đã lưu thẻ nhớ' : 'Saved') : (language === 'vi' ? 'Lưu thành thẻ nhớ' : 'Save Card')}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* BOTTOM NAVIGATION & FULL QUIZ ACTION */}
              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    disabled={!prevLesson}
                    onClick={() => prevLesson && setSelectedLessonId(prevLesson.id)}
                    className="px-4 py-3 rounded-xl border border-editorial-sand dark:border-editorial-sandDark hover:border-editorial-ink disabled:opacity-40 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{language === 'vi' ? 'Bài trước' : 'Prev'}</span>
                  </button>

                  <button
                    disabled={!nextLesson}
                    onClick={() => nextLesson && setSelectedLessonId(nextLesson.id)}
                    className="px-4 py-3 rounded-xl border border-editorial-sand dark:border-editorial-sandDark hover:border-editorial-ink disabled:opacity-40 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <span>{language === 'vi' ? 'Bài tiếp theo' : 'Next'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {!isAuthenticated && selectedLevel !== 'A1' ? (
                  <button
                    onClick={() => openAuthModal('register')}
                    className="px-6 py-3 rounded-xl bg-streak-500 hover:bg-streak-600 text-white font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 shadow-xs"
                  >
                    <Lock className="w-4 h-4" />
                    <span>
                      {language === 'vi'
                        ? `Đăng ký miễn phí để mở khóa ${selectedLevel}`
                        : `Sign up free to unlock ${selectedLevel}`}
                    </span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => { setModalInitialTab('theory'); setIsModalOpen(true); }}
                      className="px-4 py-3 rounded-xl border border-editorial-sand dark:border-editorial-sandDark hover:border-editorial-ink text-editorial-ink dark:text-white font-semibold text-xs flex items-center gap-1.5 transition-colors"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>{language === 'vi' ? 'Xem thêm ví dụ' : 'Examples'}</span>
                    </button>

                    <button
                      onClick={() => { setModalInitialTab('quiz'); setIsModalOpen(true); }}
                      className="flex-1 sm:flex-none px-6 py-3 rounded-xl bg-accent-500 hover:bg-accent-600 text-white font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 shadow-xs"
                    >
                      <span>{language === 'vi' ? 'Làm bài luyện tập đầy đủ' : 'Practice Full Quiz'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

            </div>
          )}
        </div>

      </div>

      {isModalOpen && selectedLesson && (
        <GrammarLessonModal
          lesson={selectedLesson}
          initialTab={modalInitialTab}
          onClose={() => setIsModalOpen(false)}
        />
      )}

    </div>
  );
};
