'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { FlashcardWord } from '../../types';
import { TOPIC_VOCABULARY } from '../../data/ieltsTopics';
import { useLearning } from '../../context/LearningContext';
import {
  fetchDueSrsCards,
  fetchSrsStats,
  submitSrsReview,
  fetchVocabularyTopics,
  fetchVocabularyCards,
  getAudioPronunciationUrl
} from '../../lib/api';
import { speakEnglish } from '../../utils/speech';
import { ContentIntro } from '../layout/ContentIntro';
import { localizePosNoteEn, pickEnSafe } from '../../utils/i18nData';
import {
  Volume2,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  Gauge,
  CheckCircle2,
  Layers,
  Shuffle,
  ArrowLeftRight,
  Keyboard,
  HelpCircle,
  Trophy,
  RotateCcw,
  Check,
  X,
  SlidersHorizontal,
  Plus
} from 'lucide-react';

interface SrsCardItem extends FlashcardWord {
  nextIntervals?: {
    again: number;
    hard: number;
    good: number;
    easy: number;
  };
  reps?: number;
  intervalDays?: number;
}

type StudyMode = 'flip' | 'dictation' | 'quiz';

interface FlashcardStudyProps {
  customWords?: FlashcardWord[];
}

export const FlashcardStudy: React.FC<FlashcardStudyProps> = ({ customWords }) => {
  const {
    userProfile,
    isAuthenticated,
    addXp,
    language,
    saveWordToDeck,
    customDecks,
    openDictionary,
    preferredAccent,
    preferredSpeechRate
  } = useLearning();

  const [selectedSource, setSelectedSource] = useState<string>(customWords ? 'custom' : 'srs_due');
  const [studyMode, setStudyMode] = useState<StudyMode>('flip');
  const [frontType, setFrontType] = useState<'en' | 'vi' | 'audio'>('en');
  const reverseSides = frontType === 'vi';
  const [sessionLimit, setSessionLimit] = useState<number>(20);
  const [cardFilter, setCardFilter] = useState<'all' | 'unmastered' | 'withExamples'>('all');
  const [showIpaOnFront, setShowIpaOnFront] = useState<boolean>(true);
  const [showExampleOnBack, setShowExampleOnBack] = useState<boolean>(true);
  const [autoSpeakOnFlip, setAutoSpeakOnFlip] = useState<boolean>(false);
  const [speechAccent, setSpeechAccent] = useState<'en-US' | 'en-GB'>(preferredAccent);
  const [showOptionsPanel, setShowOptionsPanel] = useState<boolean>(false);

  // Quick-add custom flashcard inline
  const [showQuickAdd, setShowQuickAdd] = useState<boolean>(false);
  const [qaWord, setQaWord] = useState<string>('');
  const [qaMeaning, setQaMeaning] = useState<string>('');
  const [qaPhonetic, setQaPhonetic] = useState<string>('');
  const [qaExample, setQaExample] = useState<string>('');

  const [topicsList, setTopicsList] = useState<any[]>([]);
  const [baseDeckWords, setBaseDeckWords] = useState<SrsCardItem[]>(
    customWords && customWords.length > 0 ? customWords : TOPIC_VOCABULARY
  );
  const [wordsList, setWordsList] = useState<SrsCardItem[]>(
    customWords && customWords.length > 0 ? customWords : TOPIC_VOCABULARY
  );
  const [loadingDeck, setLoadingDeck] = useState<boolean>(false);
  const [srsNotice, setSrsNotice] = useState<string>('');
  const [srsStats, setSrsStats] = useState<{
    totalCards: number;
    dueNow: number;
    masteredCount: number;
    learningCount: number;
    reviewedToday: number;
    wordReps?: Record<string, number>;
  }>({
    totalCards: 0,
    dueNow: 0,
    masteredCount: 0,
    learningCount: 0,
    reviewedToday: 0,
    wordReps: {}
  });

  // Session state & real queue
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [autoSpeech, setAutoSpeech] = useState<boolean>(false);
  const [playbackRate, setPlaybackRate] = useState<number>(preferredSpeechRate);
  const [reviewedCount, setReviewedCount] = useState<number>(0);
  const [forgotCount, setForgotCount] = useState<number>(0);
  const [sessionXp, setSessionXp] = useState<number>(0);
  const [sessionFinished, setSessionFinished] = useState<boolean>(false);
  const [scheduleToast, setScheduleToast] = useState<string>('');
  const [isReviewSubmitting, setIsReviewSubmitting] = useState<boolean>(false);
  const reviewSessionIdRef = useRef<string>(`srs-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  // Dictation mode states
  const [typedWord, setTypedWord] = useState<string>('');
  const [dictationChecked, setDictationChecked] = useState<boolean>(false);
  const [dictationCorrect, setDictationCorrect] = useState<boolean>(false);
  const [showDictationHint, setShowDictationHint] = useState<boolean>(false);
  const dictationInputRef = useRef<HTMLInputElement>(null);

  // Quiz mode states
  const [quizChoice, setQuizChoice] = useState<string | null>(null);
  const [quizAnswered, setQuizAnswered] = useState<boolean>(false);

  const playWordSound = (word: string) => {
    if (!word) return;
    if (speechAccent === 'en-GB') {
      speakEnglish(word, speechAccent, playbackRate);
      return;
    }
    const audio = new Audio(getAudioPronunciationUrl(word));
    audio.playbackRate = playbackRate;
    audio.onerror = () => {
      speakEnglish(word, speechAccent, playbackRate);
    };
    audio.play().catch(() => {
      speakEnglish(word, speechAccent, playbackRate);
    });
  };

  // Load saved flashcard preferences once
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem('ecu_fc_prefs');
      if (raw) {
        const p = JSON.parse(raw);
        if (typeof p.sessionLimit === 'number') setSessionLimit(p.sessionLimit);
        if (p.cardFilter === 'all' || p.cardFilter === 'unmastered' || p.cardFilter === 'withExamples') setCardFilter(p.cardFilter);
        if (p.frontType === 'en' || p.frontType === 'vi' || p.frontType === 'audio') setFrontType(p.frontType);
        if (typeof p.showIpaOnFront === 'boolean') setShowIpaOnFront(p.showIpaOnFront);
        if (typeof p.showExampleOnBack === 'boolean') setShowExampleOnBack(p.showExampleOnBack);
        if (typeof p.autoSpeakOnFlip === 'boolean') setAutoSpeakOnFlip(p.autoSpeakOnFlip);
        if (typeof p.autoSpeech === 'boolean') setAutoSpeech(p.autoSpeech);
      }
    } catch {}
  }, []);

  // Save flashcard preferences cleanly
  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(
      'ecu_fc_prefs',
      JSON.stringify({
        sessionLimit,
        cardFilter,
        frontType,
        showIpaOnFront,
        showExampleOnBack,
        autoSpeakOnFlip,
        autoSpeech
      })
    );
  }, [sessionLimit, cardFilter, frontType, showIpaOnFront, showExampleOnBack, autoSpeakOnFlip, autoSpeech]);

  // Sync defaults from Global Learner Preferences
  useEffect(() => {
    setSpeechAccent(preferredAccent);
    setPlaybackRate(preferredSpeechRate);
  }, [preferredAccent, preferredSpeechRate]);

  // Recompute active session queue genuinely (no fake fallback if filter matches 0)
  useEffect(() => {
    const repsMap = srsStats.wordReps || {};
    let filtered = [...baseDeckWords];
    if (cardFilter === 'unmastered') {
      filtered = filtered.filter((c) => {
        const knownReps = repsMap[c.word.toLowerCase()] ?? c.reps ?? 0;
        return knownReps < 2;
      });
    } else if (cardFilter === 'withExamples') {
      filtered = filtered.filter((c) => Boolean(c.exampleEn && c.exampleEn.trim()));
    }
    const limited = sessionLimit > 0 ? filtered.slice(0, sessionLimit) : filtered;
    setWordsList(limited);
    setCurrentIndex(0);
    setSessionFinished(false);
  }, [baseDeckWords, sessionLimit, cardFilter, srsStats.wordReps]);

  const refreshStats = () => {
    fetchSrsStats(userProfile?.id).then((stats) => {
      setSrsStats(stats);
    });
  };

  // Load all 31 topics + initial SRS stats
  useEffect(() => {
    refreshStats();
    if (customWords) return;
    fetchVocabularyTopics().then((data) => {
      if (Array.isArray(data)) setTopicsList(data);
    });
  }, [customWords, userProfile?.id]);

  // Reset per-card interactive state when moving card or switching mode
  useEffect(() => {
    setIsFlipped(false);
    setTypedWord('');
    setDictationChecked(false);
    setDictationCorrect(false);
    setShowDictationHint(false);
    setQuizChoice(null);
    setQuizAnswered(false);

    const activeWord = wordsList[currentIndex];
    if (!sessionFinished && activeWord) {
      if (autoSpeech || studyMode === 'dictation' || frontType === 'audio') {
        playWordSound(activeWord.word);
      }
      if (studyMode === 'dictation') {
        setTimeout(() => dictationInputRef.current?.focus(), 60);
      }
    }
  }, [currentIndex, studyMode, sessionFinished, frontType]);

  // Load cards based on selected deck source
  const loadSelectedDeck = () => {
    if (customWords && customWords.length > 0) {
      setBaseDeckWords(customWords);
      setCurrentIndex(0);
      setSessionFinished(false);
      return;
    }

    if (selectedSource === 'my_wordbook') {
      setLoadingDeck(false);
      setSessionFinished(false);
      setReviewedCount(0);
      setForgotCount(0);
      setSessionXp(0);
      if (customDecks.length > 0) {
        setBaseDeckWords(customDecks);
        setSrsNotice('');
      } else {
        setBaseDeckWords(TOPIC_VOCABULARY.slice(0, 10));
        setSrsNotice(
          language === 'vi'
            ? 'Sổ từ cá nhân đang trống — hãy bấm Lưu (Bookmark) hoặc + Thêm thẻ nhanh.'
            : 'Your personal wordbook is empty — bookmark words or quick-add below.'
        );
      }
      return;
    }

    let active = true;
    setLoadingDeck(true);
    setSrsNotice('');
    setSessionFinished(false);
    setReviewedCount(0);
    setForgotCount(0);
    setSessionXp(0);

    if (selectedSource === 'srs_due') {
      fetchDueSrsCards(userProfile?.id)
        .then((due) => {
          if (!active) return;
          if (Array.isArray(due) && due.length > 0) {
            const mapped: SrsCardItem[] = due.map((c: any, idx: number) => ({
              id: `srs-${idx}-${c.word}`,
              word: c.word,
              phonetic: c.phonetic || '',
              partOfSpeech: 'phrase',
              level: 'B1',
              topicId: c.topic || 'SRS',
              definitionEn: localizePosNoteEn(c.note) !== 'Vocabulary term' ? localizePosNoteEn(c.note) : (c.exampleEn || 'Spaced Repetition Review'),
              definitionVi: c.meaningVi || c.note || `Từ cần ôn tập (${c.topic || 'SRS'})`,
              collocations: [],
              exampleEn: c.exampleEn || '',
              exampleVi: '',
              reps: c.reps || 0,
              intervalDays: c.intervalDays || 0,
              nextIntervals: c.nextIntervals || { again: 0, hard: 1, good: 1, easy: 4 }
            }));
            setBaseDeckWords(mapped);
          } else {
            setBaseDeckWords(TOPIC_VOCABULARY);
            setSrsNotice(
              language === 'vi'
                ? 'Hôm nay bạn đã ôn hết thẻ SRS đến hạn! Đang mở bộ từ vựng gợi ý.'
                : 'All due SRS cards completed for today! Showing recommended deck.'
            );
          }
        })
        .finally(() => {
          if (active) setLoadingDeck(false);
        });
    } else {
      fetchVocabularyCards(selectedSource)
        .then((data) => {
          if (!active) return;
          const rows = data?.rows || (Array.isArray(data) ? data : []);
          if (rows.length > 0) {
            const mapped: SrsCardItem[] = rows.slice(0, 100).map((r: any, i: number) =>
              Array.isArray(r)
                ? {
                    id: `${selectedSource}-${i}`,
                    word: String(r[0] || ''),
                    definitionVi: String(r[1] || ''),
                    definitionEn: localizePosNoteEn(String(r[2] || '')),
                    partOfSpeech: 'phrase',
                    level: 'B1',
                    topicId: selectedSource,
                    exampleEn: Array.isArray(r[3]) && r[3][0] ? String(r[3][0]) : '',
                    exampleVi: Array.isArray(r[3]) && r[3][1] ? String(r[3][1]) : '',
                    phonetic: r[4] ? `/${String(r[4]).replace(/\//g, '')}/` : '',
                    nextIntervals: { again: 0, hard: 1, good: 1, easy: 4 }
                  }
                : {
                    id: r.id || `${selectedSource}-${i}`,
                    word: r.word || '',
                    definitionVi: r.meaning || r.definitionVi || '',
                    definitionEn: pickEnSafe(r.definitionEn, localizePosNoteEn(r.note)),
                    partOfSpeech: 'phrase',
                    level: 'B1',
                    topicId: selectedSource,
                    exampleEn: r.examples?.[0] || r.exampleEn || '',
                    exampleVi: '',
                    phonetic: r.ipa || r.phonetic || '',
                    nextIntervals: { again: 0, hard: 1, good: 1, easy: 4 }
                  }
            );
            setBaseDeckWords(mapped);
          }
        })
        .finally(() => {
          if (active) setLoadingDeck(false);
        });
    }

    return () => {
      active = false;
    };
  };

  useEffect(() => {
    const cleanup = loadSelectedDeck();
    return cleanup;
  }, [selectedSource, customWords, userProfile?.id]);

  const getWordPromptMeaning = (w: SrsCardItem) => {
    if (language === 'vi') return w.definitionVi || w.definitionEn;
    return pickEnSafe(w.definitionEn, w.exampleEn || 'English vocabulary card');
  };

  const currentWord: SrsCardItem = wordsList[currentIndex] || wordsList[0] || TOPIC_VOCABULARY[0];
  const isBookmarked = customDecks.some(
    (w) => w.word.toLowerCase() === currentWord.word.toLowerCase()
  );

  // Build deterministic 4 options for Recall Quiz mode
  const quizOptions = useMemo(() => {
    if (!currentWord || wordsList.length === 0) return [];
    const targetVal = reverseSides
      ? currentWord.word
      : getWordPromptMeaning(currentWord);
    const pool = wordsList
      .filter((w) => w.word.toLowerCase() !== currentWord.word.toLowerCase())
      .map((w) => (reverseSides ? w.word : getWordPromptMeaning(w)))
      .filter(Boolean);

    const distractors: string[] = [];
    for (let offset = 1; distractors.length < 3 && offset <= pool.length; offset++) {
      const candidate = pool[(currentIndex * 5 + offset) % pool.length];
      if (candidate && candidate !== targetVal && !distractors.includes(candidate)) {
        distractors.push(candidate);
      }
    }
    while (distractors.length < 3) {
      distractors.push(
        reverseSides
          ? `sample term ${distractors.length + 1}`
          : language === 'vi'
          ? `nghĩa tham khảo ${distractors.length + 1}`
          : `reference meaning ${distractors.length + 1}`
      );
    }

    const opts = [...distractors];
    opts.splice(currentIndex % 4, 0, targetVal);
    return opts;
  }, [currentWord, wordsList, currentIndex, reverseSides]);

  // Keyboard shortcuts in Flip mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (sessionFinished || isReviewSubmitting || studyMode !== 'flip') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (e.code === 'ArrowRight') {
        handleNext();
      } else if (e.code === 'ArrowLeft') {
        handlePrev();
      } else if (e.key === '1') {
        handleRate('again');
      } else if (e.key === '2') {
        handleRate('hard');
      } else if (e.key === '3') {
        handleRate('good');
      } else if (e.key === '4') {
        handleRate('easy');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleShuffleDeck = () => {
    const copy = [...wordsList];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setWordsList(copy);
    setCurrentIndex(0);
    setSessionFinished(false);
    setReviewedCount(0);
    setForgotCount(0);
    setSessionXp(0);
  };

  const handleNext = () => {
    if (currentIndex < wordsList.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setSessionFinished(true);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  const showToast = (msg: string) => {
    setScheduleToast(msg);
    setTimeout(() => {
      setScheduleToast((prev) => (prev === msg ? '' : prev));
    }, 3200);
  };

  const handleRate = async (quality: 'again' | 'hard' | 'good' | 'easy') => {
    if (isReviewSubmitting || sessionFinished) return;
    setIsReviewSubmitting(true);
    let xpGained = 10;
    if (quality === 'again') xpGained = 5;
    if (quality === 'good') xpGained = 15;
    if (quality === 'easy') xpGained = 20;

    const canPersistReview = Boolean(isAuthenticated && userProfile?.id);
    // Authenticated XP is mirrored from the server response below. Guest
    // sessions remain local-only and are never sent as learner progress.
    if (!canPersistReview) {
      addXp(xpGained, 'Ôn tập thẻ từ vựng');
      setSessionXp((prev) => prev + xpGained);
    }
    setReviewedCount((prev) => prev + 1);

    // Re-queue forgotten cards later in the same session so the user actually learns them
    let nextWordsList = wordsList;
    if (quality === 'again') {
      setForgotCount((prev) => prev + 1);
      const insertAt = Math.min(wordsList.length, currentIndex + 3);
      nextWordsList = [...wordsList];
      nextWordsList.splice(insertAt, 0, {
        ...currentWord,
        id: `${currentWord.id}-retry-${Date.now()}`
      });
      setWordsList(nextWordsList);
      showToast(
        language === 'vi'
          ? `Đã đưa "${currentWord.word}" về phía sau để bạn ôn lại ngay trong phiên này.`
          : `Re-queued "${currentWord.word}" in this session for active retry.`
      );
    }

    if (canPersistReview) {
      const res = await submitSrsReview({
        userId: userProfile?.id,
        word: currentWord.word,
        topic: currentWord.topicId || selectedSource,
        quality,
        reviewId: `srs-${userProfile?.id}-${reviewSessionIdRef.current}-${currentWord.id}-${quality}`
      });
      refreshStats();
      if (res && typeof res.xpEarned === 'number') {
        addXp(res.xpEarned, 'Ôn tập thẻ từ vựng');
        setSessionXp((prev) => prev + res.xpEarned);
      } else if (!res) {
        showToast(
          language === 'vi'
            ? 'Chưa lưu được lịch ôn. Vui lòng thử lại khi kết nối ổn định.'
            : 'The review could not be saved. Try again when the connection is stable.'
        );
      }
      if (res && quality !== 'again') {
        const d = res.intervalDays ?? 1;
        showToast(
          language === 'vi'
            ? `Đã lưu lịch ôn "${currentWord.word}": gặp lại sau ${d} ngày (+${xpGained} XP)`
            : `Scheduled "${currentWord.word}" for ${d} day(s) (+${xpGained} XP)`
        );
      }
    }

    if (currentIndex < nextWordsList.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setSessionFinished(true);
    }
    setIsReviewSubmitting(false);
  };

  const handleBookmarkToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isBookmarked) {
      saveWordToDeck(currentWord);
    }
  };

  const handleCheckDictation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedWord.trim() || dictationChecked) return;
    const isOk = typedWord.trim().toLowerCase() === currentWord.word.trim().toLowerCase();
    setDictationChecked(true);
    setDictationCorrect(isOk);
    if (isOk) {
      addXp(15, 'Nghe viết chính tả Flashcard');
      setSessionXp((p) => p + 15);
    }
  };

  const handleSelectQuizOption = (opt: string) => {
    if (quizAnswered) return;
    const targetVal = reverseSides
      ? currentWord.word
      : getWordPromptMeaning(currentWord);
    setQuizChoice(opt);
    setQuizAnswered(true);
    if (opt === targetVal) {
      addXp(12, 'Trắc nghiệm phản xạ Flashcard');
      setSessionXp((p) => p + 12);
    }
  };

  const intervals = currentWord.nextIntervals || { again: 0, hard: 1, good: 1, easy: 4 };

  return (
    <div className="ecu-content-page max-w-2xl mx-auto space-y-5">

      <ContentIntro
        language={language}
        eyebrow={{ vi: 'ÔN TẬP CÁCH QUÃNG', en: 'SPACED REVIEW' }}
        title={{ vi: 'Ôn đúng thẻ, đúng thời điểm.', en: 'Review the right cards at the right time.' }}
        description={{
          vi: 'Bắt đầu từ các thẻ đến hạn, tự đánh giá mức nhớ và để hệ thống sắp lịch ôn tiếp theo theo độ chắc của bạn.',
          en: 'Start with due cards, rate your recall, and let the schedule adapt to how well each word is sticking.'
        }}
        meta={(
          <div className="space-y-1.5">
            <div className="font-bold uppercase tracking-[0.12em] text-editorial-inkMuted">SRS</div>
            <div className="font-heading text-lg font-extrabold text-editorial-ink dark:text-white">{srsStats.dueNow}</div>
            <div>{language === 'vi' ? 'thẻ cần ôn' : 'cards due'}</div>
          </div>
        )}
        accent="growth"
      />

      {/* Real SRS Statistics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="card-editorial px-3.5 py-2.5 flex items-center justify-between">
          <span className="text-xs text-editorial-inkMuted">{language === 'vi' ? 'Cần ôn' : 'Due Now'}</span>
          <span className="font-heading font-bold text-base text-accent-600 dark:text-accent-400">{srsStats.dueNow}</span>
        </div>
        <div className="card-editorial px-3.5 py-2.5 flex items-center justify-between">
          <span className="text-xs text-editorial-inkMuted">{language === 'vi' ? 'Đang học' : 'Learning'}</span>
          <span className="font-heading font-bold text-base text-streak-600 dark:text-streak-400">{srsStats.learningCount}</span>
        </div>
        <div className="card-editorial px-3.5 py-2.5 flex items-center justify-between">
          <span className="text-xs text-editorial-inkMuted">{language === 'vi' ? 'Thuộc lòng' : 'Mastered'}</span>
          <span className="font-heading font-bold text-base text-growth-600 dark:text-growth-400">{srsStats.masteredCount}</span>
        </div>
        <div className="card-editorial px-3.5 py-2.5 flex items-center justify-between">
          <span className="text-xs text-editorial-inkMuted">{language === 'vi' ? 'Ôn hôm nay' : 'Today'}</span>
          <span className="font-heading font-bold text-base text-editorial-ink dark:text-white">{srsStats.reviewedToday}</span>
        </div>
      </div>

      {/* Deck Switcher + Pro Customization Bar */}
      {!customWords && (
        <div className="card-editorial p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-editorial-ink dark:text-white shrink-0">
              <Layers className="w-4 h-4 text-accent-500 shrink-0" />
              <span>{language === 'vi' ? 'Bộ thẻ:' : 'Deck:'}</span>
            </div>

            <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <select
                value={selectedSource}
                onChange={(e) => setSelectedSource(e.target.value)}
                className="flex-1 bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark text-editorial-ink dark:text-white py-2 px-3 rounded-xl font-medium focus:outline-none focus:border-accent-500 text-xs sm:text-sm cursor-pointer"
              >
                <option value="srs_due">
                  {language === 'vi' ? `Thẻ cần ôn hôm nay (${srsStats.dueNow})` : `Due SRS Queue (${srsStats.dueNow})`}
                </option>
                <option value="my_wordbook">
                  {language === 'vi' ? `Sổ từ cá nhân (${customDecks.length})` : `Personal Wordbook (${customDecks.length})`}
                </option>
                {topicsList.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title} ({t.count || 200})
                  </option>
                ))}
              </select>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={handleShuffleDeck}
                  className="px-3 py-2 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-dark text-xs font-semibold text-editorial-ink dark:text-slate-200 hover:border-accent-500 transition-colors flex items-center gap-1.5"
                >
                  <Shuffle className="w-3.5 h-3.5 text-accent-500" />
                  <span>{language === 'vi' ? 'Trộn thẻ' : 'Shuffle'}</span>
                </button>

                <button
                  onClick={() => setShowOptionsPanel((s) => !s)}
                  className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                    showOptionsPanel
                      ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink border-transparent'
                      : 'bg-white dark:bg-editorial-dark border-editorial-sand dark:border-editorial-sandDark text-editorial-ink dark:text-slate-200 hover:border-accent-500'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{language === 'vi' ? 'Tùy chỉnh' : 'Options'}</span>
                </button>

                <button
                  onClick={() => setShowQuickAdd((q) => !q)}
                  className="px-3 py-2 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-dark text-xs font-semibold text-accent-600 dark:text-accent-400 hover:border-accent-500 transition-colors flex items-center gap-1"
                  title={language === 'vi' ? 'Thêm thẻ mới nhanh' : 'Quick Add Card'}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{language === 'vi' ? 'Thêm thẻ' : 'Add'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Collapsible Pro Study Options */}
          {showOptionsPanel && (
            <div className="pt-3.5 border-t border-editorial-sand dark:border-editorial-sandDark grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {/* Session Card Limit */}
              <div className="space-y-1.5">
                <label className="font-bold text-editorial-ink dark:text-white block">
                  {language === 'vi' ? 'Số thẻ mỗi phiên học' : 'Cards per session'}
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {[10, 20, 30, 100].map((lim) => (
                    <button
                      key={lim}
                      onClick={() => setSessionLimit(lim)}
                      className={`py-1.5 rounded-lg border font-semibold transition-colors ${
                        sessionLimit === lim
                          ? 'bg-accent-500 text-white border-transparent'
                          : 'bg-editorial-cream dark:bg-editorial-dark border-editorial-sand dark:border-editorial-sandDark text-editorial-inkMuted'
                      }`}
                    >
                      {lim === 100 ? (language === 'vi' ? 'Tất cả' : 'All') : `${lim}`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Card Filter */}
              <div className="space-y-1.5">
                <label className="font-bold text-editorial-ink dark:text-white block">
                  {language === 'vi' ? 'Lọc thẻ ưu tiên' : 'Card Filter'}
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'all' as const, vi: 'Tất cả', en: 'All' },
                    { id: 'unmastered' as const, vi: 'Chưa thuộc', en: 'Due/New' },
                    { id: 'withExamples' as const, vi: 'Có ví dụ', en: 'With Examples' }
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setCardFilter(f.id)}
                      className={`py-1.5 px-2 rounded-lg border font-semibold transition-colors ${
                        cardFilter === f.id
                          ? 'bg-accent-500 text-white border-transparent'
                          : 'bg-editorial-cream dark:bg-editorial-dark border-editorial-sand dark:border-editorial-sandDark text-editorial-inkMuted'
                      }`}
                    >
                      {language === 'vi' ? f.vi : f.en}
                    </button>
                  ))}
                </div>
              </div>

              {/* Front Side Display Mode */}
              <div className="space-y-1.5">
                <label className="font-bold text-editorial-ink dark:text-white block">
                  {language === 'vi' ? 'Mặt trước hiển thị' : 'Front Side Prompt'}
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'en' as const, vi: 'Từ tiếng Anh', en: 'English' },
                    { id: 'vi' as const, vi: 'Nghĩa Việt', en: 'Definition' },
                    { id: 'audio' as const, vi: 'Chỉ Audio', en: 'Audio Only' }
                  ].map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setFrontType(m.id)}
                      className={`py-1.5 px-2 rounded-lg border font-semibold transition-colors ${
                        frontType === m.id
                          ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink border-transparent'
                          : 'bg-editorial-cream dark:bg-editorial-dark border-editorial-sand dark:border-editorial-sandDark text-editorial-inkMuted'
                      }`}
                    >
                      {language === 'vi' ? m.vi : m.en}
                    </button>
                  ))}
                </div>
              </div>

              {/* Voice Accent + Display Toggles */}
              <div className="space-y-1.5">
                <label className="font-bold text-editorial-ink dark:text-white block">
                  {language === 'vi' ? 'Giọng đọc & Hiển thị thẻ' : 'Voice & Card Display'}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => setSpeechAccent(speechAccent === 'en-US' ? 'en-GB' : 'en-US')}
                    className="px-2.5 py-1.5 rounded-lg border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark font-semibold text-editorial-ink dark:text-white"
                  >
                    {speechAccent === 'en-US'
                      ? (language === 'vi' ? 'Giọng Mỹ (US)' : 'US Accent')
                      : (language === 'vi' ? 'Giọng Anh (UK)' : 'UK Accent')}
                  </button>
                  <button
                    onClick={() => setShowIpaOnFront((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-lg border font-semibold ${
                      showIpaOnFront
                        ? 'bg-growth-50 border-growth-500/30 text-growth-600 dark:bg-growth-500/15 dark:text-growth-400'
                        : 'bg-editorial-cream dark:bg-editorial-dark border-editorial-sand text-editorial-inkMuted'
                    }`}
                  >
                    {showIpaOnFront ? (language === 'vi' ? 'Hiện IPA' : 'Show IPA') : (language === 'vi' ? 'Ẩn IPA' : 'Hide IPA')}
                  </button>
                  <button
                    onClick={() => setShowExampleOnBack((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-lg border font-semibold ${
                      showExampleOnBack
                        ? 'bg-growth-50 border-growth-500/30 text-growth-600 dark:bg-growth-500/15 dark:text-growth-400'
                        : 'bg-editorial-cream dark:bg-editorial-dark border-editorial-sand text-editorial-inkMuted'
                    }`}
                  >
                    {showExampleOnBack ? (language === 'vi' ? 'Hiện ví dụ' : 'Examples') : (language === 'vi' ? 'Ẩn ví dụ' : 'No Examples')}
                  </button>
                  <button
                    onClick={() => setAutoSpeakOnFlip((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-lg border font-semibold ${
                      autoSpeakOnFlip
                        ? 'bg-growth-50 border-growth-500/30 text-growth-600 dark:bg-growth-500/15 dark:text-growth-400'
                        : 'bg-editorial-cream dark:bg-editorial-dark border-editorial-sand text-editorial-inkMuted'
                    }`}
                  >
                    {autoSpeakOnFlip ? (language === 'vi' ? 'Đọc khi lật' : 'Auto-Speak') : (language === 'vi' ? 'Tắt đọc khi lật' : 'Mute on Flip')}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Inline Quick Add Custom Flashcard */}
          {showQuickAdd && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!qaWord.trim() || !qaMeaning.trim()) return;
                const newItem: SrsCardItem = {
                  id: `qa-${Date.now()}`,
                  word: qaWord.trim(),
                  definitionVi: qaMeaning.trim(),
                  definitionEn: '',
                  phonetic: qaPhonetic.trim(),
                  partOfSpeech: 'phrase',
                  level: 'B1',
                  topicId: 'Sổ từ cá nhân',
                  exampleEn: qaExample.trim(),
                  exampleVi: '',
                  nextIntervals: { again: 0, hard: 1, good: 1, easy: 4 }
                };
                saveWordToDeck(newItem);
                setBaseDeckWords((prev) => [newItem, ...prev]);
                setQaWord('');
                setQaMeaning('');
                setQaPhonetic('');
                setQaExample('');
                setShowQuickAdd(false);
                showToast(language === 'vi' ? `Đã thêm thẻ "${newItem.word}" vào bộ ôn tập!` : `Added "${newItem.word}"!`);
              }}
              className="pt-3.5 border-t border-editorial-sand dark:border-editorial-sandDark space-y-2.5 text-xs"
            >
              <div className="font-bold text-editorial-ink dark:text-white">
                {language === 'vi' ? 'Thêm nhanh thẻ từ vựng mới (tự lưu vào Sổ từ)' : 'Quick Add New Flashcard'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  value={qaWord}
                  onChange={(e) => setQaWord(e.target.value)}
                  placeholder={language === 'vi' ? 'Từ tiếng Anh *' : 'English word *'}
                  className="px-3 py-2 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark focus:outline-none focus:border-accent-500"
                />
                <input
                  type="text"
                  required
                  value={qaMeaning}
                  onChange={(e) => setQaMeaning(e.target.value)}
                  placeholder={language === 'vi' ? 'Nghĩa tiếng Việt *' : 'Meaning *'}
                  className="px-3 py-2 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark focus:outline-none focus:border-accent-500"
                />
                <input
                  type="text"
                  value={qaPhonetic}
                  onChange={(e) => setQaPhonetic(e.target.value)}
                  placeholder="IPA (/.../)"
                  className="px-3 py-2 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark font-mono focus:outline-none focus:border-accent-500"
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={qaExample}
                  onChange={(e) => setQaExample(e.target.value)}
                  placeholder={language === 'vi' ? 'Câu ví dụ minh họa (tùy chọn)' : 'Example sentence (optional)'}
                  className="flex-1 px-3 py-2 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark focus:outline-none focus:border-accent-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-accent-500 hover:bg-accent-600 text-white font-semibold"
                >
                  {language === 'vi' ? 'Lưu & Học ngay' : 'Save Card'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* 3 Active Study Mode Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-editorial-sand dark:border-editorial-sandDark">
        <div role="tablist" aria-label={language === 'vi' ? 'Chế độ ôn thẻ' : 'Flashcard study modes'} className="flex flex-wrap items-center gap-3">
          <button
            role="tab"
            aria-selected={studyMode === 'flip'}
            onClick={() => setStudyMode('flip')}
            className={`border-b-2 px-1 py-2.5 text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors ${
              studyMode === 'flip'
                ? 'border-accent-600 text-accent-700 dark:border-accent-300 dark:text-accent-300'
                : 'border-transparent text-editorial-inkMuted dark:text-slate-300 hover:border-editorial-sand'
            }`}
          >
            <RotateCw className="w-4 h-4" />
            <span>{language === 'vi' ? 'Lật thẻ SM-2' : 'Flip & SM-2'}</span>
          </button>

          <button
            role="tab"
            aria-selected={studyMode === 'dictation'}
            onClick={() => setStudyMode('dictation')}
            className={`border-b-2 px-1 py-2.5 text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors ${
              studyMode === 'dictation'
                ? 'border-accent-600 text-accent-700 dark:border-accent-300 dark:text-accent-300'
                : 'border-transparent text-editorial-inkMuted dark:text-slate-300 hover:border-editorial-sand'
            }`}
          >
            <Keyboard className="w-4 h-4" />
            <span>{language === 'vi' ? 'Nghe & Gõ từ' : 'Listen & Type'}</span>
          </button>

          <button
            role="tab"
            aria-selected={studyMode === 'quiz'}
            onClick={() => setStudyMode('quiz')}
            className={`border-b-2 px-1 py-2.5 text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors ${
              studyMode === 'quiz'
                ? 'border-accent-600 text-accent-700 dark:border-accent-300 dark:text-accent-300'
                : 'border-transparent text-editorial-inkMuted dark:text-slate-300 hover:border-editorial-sand'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            <span>{language === 'vi' ? 'Trắc nghiệm 4 chọn 1' : 'Quick Quiz'}</span>
          </button>
        </div>

        {/* Speed & Auto-read */}
        <div className="flex items-center gap-2 text-xs">
          <button
            onClick={() => {
              const next = playbackRate < 0.85 ? 0.95 : playbackRate < 1.0 ? 1.1 : 0.75;
              setPlaybackRate(next);
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-darkSoft hover:border-accent-500 font-semibold transition-colors"
            title={language === 'vi' ? 'Đổi tốc độ đọc (0.75x / 0.95x / 1.1x)' : 'Cycle audio speed'}
          >
            <Gauge className="w-3.5 h-3.5 text-editorial-inkMuted" />
            <span>{playbackRate < 0.85 ? '0.75x' : playbackRate > 1.0 ? '1.1x' : '0.95x'}</span>
          </button>

          <button
            onClick={() => setAutoSpeech((prev) => !prev)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border font-semibold transition-colors ${
              autoSpeech
                ? 'border-accent-500 bg-accent-50 text-accent-600 dark:bg-accent-500/15 dark:text-accent-300'
                : 'border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-darkSoft text-editorial-inkMuted'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>{autoSpeech ? (language === 'vi' ? 'Tự đọc: Bật' : 'Auto: On') : (language === 'vi' ? 'Tự đọc: Tắt' : 'Auto: Off')}</span>
          </button>
        </div>
      </div>

      {srsNotice && (
        <div className="text-xs sm:text-sm text-editorial-inkMuted bg-white dark:bg-editorial-darkSoft border border-editorial-sand dark:border-editorial-sandDark px-4 py-2.5 rounded-xl text-center">
          {srsNotice}
        </div>
      )}

      {scheduleToast && (
        <div className="text-xs sm:text-sm font-medium text-growth-600 dark:text-growth-400 bg-growth-50 dark:bg-growth-500/15 border border-growth-500/30 px-4 py-2.5 rounded-xl text-center">
          {scheduleToast}
        </div>
      )}

      {/* Progress & Counter */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs sm:text-sm text-editorial-inkMuted">
          <div className="flex items-center gap-3">
            <span className="font-bold text-editorial-ink dark:text-white">
              {language === 'vi' ? 'Thẻ' : 'Card'} {Math.min(currentIndex + 1, wordsList.length)} / {wordsList.length}
            </span>
            {reviewedCount > 0 && (
              <span className="inline-flex items-center gap-1 text-growth-600 dark:text-growth-400 font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                {reviewedCount} {language === 'vi' ? 'đã hoàn thành' : 'completed'}
              </span>
            )}
          </div>
          {sessionXp > 0 && (
            <span className="font-semibold text-accent-600 dark:text-accent-400">+{sessionXp} XP</span>
          )}
        </div>

        <div className="w-full h-2 bg-editorial-sand/60 dark:bg-editorial-sandDark rounded-full overflow-hidden">
          <div
            className="h-full bg-accent-500 transition-all duration-300 rounded-full"
            style={{
              width: `${sessionFinished ? 100 : ((currentIndex + 1) / Math.max(1, wordsList.length)) * 100}%`
            }}
          />
        </div>
      </div>

      {/* Main Content Area */}
      {loadingDeck ? (
        <div className="min-h-[340px] card-editorial flex items-center justify-center p-8 text-sm text-editorial-inkMuted">
          {language === 'vi' ? 'Đang tải bộ thẻ học tập...' : 'Loading flashcards...'}
        </div>
      ) : wordsList.length === 0 ? (
        <div className="min-h-[300px] card-editorial flex flex-col items-center justify-center p-8 text-center space-y-4">
          <p className="text-sm font-semibold text-editorial-ink dark:text-white">
            {language === 'vi'
              ? 'Không có thẻ nào khớp với bộ lọc bạn vừa chọn trong bộ thẻ này.'
              : 'No cards in this deck match your active filter.'}
          </p>
          <button
            onClick={() => setCardFilter('all')}
            className="px-4 py-2 rounded-xl bg-accent-500 hover:bg-accent-600 text-white text-sm font-semibold transition-colors"
          >
            {language === 'vi' ? 'Hiển thị tất cả thẻ' : 'Reset Filter to All Cards'}
          </button>
        </div>
      ) : sessionFinished ? (
        /* SESSION COMPLETE SUMMARY SCREEN */
        <div className="card-editorial p-8 sm:p-10 text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-growth-50 dark:bg-growth-500/15 border border-growth-500/30 flex items-center justify-center text-growth-600 dark:text-growth-400">
            <Trophy className="w-7 h-7" />
          </div>

          <div className="space-y-1.5">
            <h3 className="font-heading text-2xl font-bold text-editorial-ink dark:text-white">
              {language === 'vi' ? 'Hoàn thành phiên ôn thẻ!' : 'Study Session Complete!'}
            </h3>
            <p className="text-sm text-editorial-inkMuted dark:text-slate-400">
              {language === 'vi'
                ? 'Lịch ôn tập SM-2 đã được cập nhật vào tài khoản của bạn.'
                : 'Your SM-2 spaced repetition schedule has been updated.'}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 max-w-md mx-auto pt-2">
            <div className="p-3 rounded-xl bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark">
              <div className="text-xs text-editorial-inkMuted">{language === 'vi' ? 'Số lượt ôn' : 'Reviewed'}</div>
              <div className="font-heading font-bold text-lg text-editorial-ink dark:text-white mt-0.5">{reviewedCount || wordsList.length}</div>
            </div>
            <div className="p-3 rounded-xl bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark">
              <div className="text-xs text-editorial-inkMuted">{language === 'vi' ? 'Ôn lại' : 'Retried'}</div>
              <div className="font-heading font-bold text-lg text-streak-600 dark:text-streak-400 mt-0.5">{forgotCount}</div>
            </div>
            <div className="p-3 rounded-xl bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark">
              <div className="text-xs text-editorial-inkMuted">{language === 'vi' ? 'Điểm thưởng' : 'XP Earned'}</div>
              <div className="font-heading font-bold text-lg text-growth-600 dark:text-growth-400 mt-0.5">+{sessionXp}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={() => {
                setSessionFinished(false);
                setCurrentIndex(0);
                setReviewedCount(0);
                setForgotCount(0);
                setSessionXp(0);
              }}
              className="px-5 py-2.5 rounded-xl bg-accent-500 hover:bg-accent-600 text-white text-sm font-semibold flex items-center gap-2 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{language === 'vi' ? 'Học lại bộ này' : 'Restart Deck'}</span>
            </button>

            <button
              onClick={() => {
                setSessionFinished(false);
                setCurrentIndex(0);
                setStudyMode(studyMode === 'flip' ? 'dictation' : 'flip');
              }}
              className="px-5 py-2.5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-darkSoft text-editorial-ink dark:text-white text-sm font-semibold hover:border-accent-500 transition-colors"
            >
              {studyMode === 'flip'
                ? (language === 'vi' ? 'Chuyển sang Nghe & Gõ từ' : 'Try Listen & Type')
                : (language === 'vi' ? 'Quay lại Lật thẻ SM-2' : 'Back to Flip Mode')}
            </button>
          </div>
        </div>
      ) : studyMode === 'dictation' ? (
        /* MODE 2: LISTEN & TYPE DICTATION */
        <div className="card-editorial p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <span className="px-3 py-1 rounded-lg bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark text-xs font-semibold text-editorial-inkMuted">
              {language === 'vi' ? 'Nghe phát âm và gõ lại từ tiếng Anh' : 'Listen and spell the word'}
            </span>
            <button
              onClick={() => openDictionary(currentWord.word)}
              className="text-xs font-semibold text-accent-600 dark:text-accent-400 hover:underline"
            >
              {language === 'vi' ? 'Tra từ điển' : 'Lookup'}
            </button>
          </div>

          <div className="text-center space-y-4 py-2">
            <button
              type="button"
              onClick={() => playWordSound(currentWord.word)}
              className="mx-auto px-5 py-3 rounded-2xl bg-accent-500 hover:bg-accent-600 text-white font-semibold text-sm inline-flex items-center gap-2.5 shadow-sm transition-colors"
            >
              <Volume2 className="w-5 h-5" />
              <span>{language === 'vi' ? 'Nghe phát âm' : 'Play Audio'}</span>
            </button>

            <div className="space-y-1">
              <p className="text-base sm:text-lg font-bold text-editorial-ink dark:text-white">
                {getWordPromptMeaning(currentWord)}
              </p>
              <button
                type="button"
                onClick={() => setShowDictationHint((h) => !h)}
                className="text-xs font-medium text-editorial-inkMuted hover:text-accent-600 underline"
              >
                {showDictationHint
                  ? (language === 'vi' ? 'Ẩn gợi ý chữ cái' : 'Hide letter hint')
                  : (language === 'vi' ? 'Xem gợi ý chữ đầu & phiên âm' : 'Show hint')}
              </button>
              {showDictationHint && (
                <div className="text-xs text-editorial-inkMuted pt-1">
                  {currentWord.word[0]}{'_'.repeat(Math.max(2, currentWord.word.length - 1))} ({currentWord.word.length} {language === 'vi' ? 'chữ cái' : 'letters'})
                  {currentWord.phonetic && <span className="ipa-badge ml-2">{currentWord.phonetic}</span>}
                </div>
              )}
            </div>
          </div>

          <form onSubmit={handleCheckDictation} className="space-y-3">
            <input
              ref={dictationInputRef}
              type="text"
              value={typedWord}
              disabled={dictationChecked}
              onChange={(e) => setTypedWord(e.target.value)}
              placeholder={language === 'vi' ? 'Gõ từ tiếng Anh bạn nghe được...' : 'Type the English word...'}
              className={`w-full px-4 py-3.5 rounded-xl border text-center font-heading text-lg font-bold focus:outline-none transition-colors ${
                dictationChecked
                  ? dictationCorrect
                    ? 'bg-growth-50 border-growth-500 text-growth-600 dark:bg-growth-500/15 dark:text-growth-400'
                    : 'bg-pitfall-50 border-pitfall-500 text-pitfall-600 dark:bg-pitfall-500/15 dark:text-pitfall-400'
                  : 'bg-editorial-cream dark:bg-editorial-dark border-editorial-sand dark:border-editorial-sandDark text-editorial-ink dark:text-white focus:border-accent-500'
              }`}
            />

            {!dictationChecked ? (
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleNext}
                  className="px-4 py-2.5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark text-sm font-semibold text-editorial-inkMuted hover:border-editorial-ink"
                >
                  {language === 'vi' ? 'Bỏ qua' : 'Skip'}
                </button>
                <button
                  type="submit"
                  disabled={!typedWord.trim()}
                  className="flex-1 py-2.5 rounded-xl bg-editorial-ink dark:bg-white text-white dark:text-editorial-ink text-sm font-semibold disabled:opacity-40 transition-colors"
                >
                  {language === 'vi' ? 'Kiểm tra chính tả' : 'Check Spelling'}
                </button>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold">
                    {dictationCorrect ? (
                      <span className="text-growth-600 dark:text-growth-400 flex items-center gap-1.5">
                        <Check className="w-4 h-4" />
                        {language === 'vi' ? `Chính xác! "${currentWord.word}" (+15 XP)` : `Exact match! "${currentWord.word}"`}
                      </span>
                    ) : (
                      <span className="text-pitfall-600 dark:text-pitfall-400 flex items-center gap-1.5">
                        <X className="w-4 h-4" />
                        {language === 'vi' ? `Đáp án đúng: "${currentWord.word}"` : `Correct spelling: "${currentWord.word}"`}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={isReviewSubmitting}
                    onClick={() => handleRate(dictationCorrect ? 'good' : 'again')}
                    className="px-4 py-2 rounded-xl bg-accent-500 hover:bg-accent-600 text-white text-sm font-semibold transition-colors"
                  >
                    {language === 'vi' ? 'Lưu & Tiếp tục →' : 'Save & Next →'}
                  </button>
                </div>
                {currentWord.exampleEn && (
                  <p className="text-xs sm:text-sm italic text-editorial-inkMuted dark:text-slate-400">
                    "{currentWord.exampleEn}"
                  </p>
                )}
              </div>
            )}
          </form>
        </div>
      ) : studyMode === 'quiz' ? (
        /* MODE 3: 4-OPTION RECALL QUIZ */
        <div className="card-editorial p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <span className="px-3 py-1 rounded-lg bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark text-xs font-semibold text-editorial-inkMuted">
              {reverseSides
                ? (language === 'vi' ? 'Chọn từ tiếng Anh phù hợp' : 'Select matching English term')
                : (language === 'vi' ? 'Chọn nghĩa tiếng Việt đúng' : 'Select matching meaning')}
            </span>

            <button
              type="button"
              onClick={() => playWordSound(currentWord.word)}
              className="px-3 py-1.5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark text-xs font-semibold text-editorial-ink dark:text-slate-200 hover:border-accent-500 inline-flex items-center gap-1.5"
            >
              <Volume2 className="w-3.5 h-3.5 text-accent-500" />
              <span>{language === 'vi' ? 'Nghe từ' : 'Listen'}</span>
            </button>
          </div>

          <div className="text-center py-2 space-y-1.5">
            {frontType === 'audio' ? (
              <div className="space-y-2 py-2">
                <p className="text-xs font-semibold text-editorial-inkMuted">
                  {language === 'vi' ? 'Nghe phát âm và chọn nghĩa đúng:' : 'Listen and pick the meaning:'}
                </p>
                {quizAnswered && (
                  <div className="font-heading text-2xl font-bold text-editorial-ink dark:text-white">
                    {currentWord.word} {currentWord.phonetic && <span className="ipa-badge ml-1">{currentWord.phonetic}</span>}
                  </div>
                )}
              </div>
            ) : (
              <>
                <h3 className="font-heading text-2xl sm:text-4xl font-extrabold text-editorial-ink dark:text-white">
                  {reverseSides ? (currentWord.definitionVi || currentWord.definitionEn) : currentWord.word}
                </h3>
                {!reverseSides && showIpaOnFront && currentWord.phonetic && (
                  <div><span className="ipa-badge">{currentWord.phonetic}</span></div>
                )}
              </>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            {quizOptions.map((opt, idx) => {
              const targetVal = reverseSides
                ? currentWord.word
                : (currentWord.definitionVi || currentWord.definitionEn);
              const isCorrect = opt === targetVal;
              const isPicked = quizChoice === opt;
              let style = 'bg-white dark:bg-editorial-dark border-editorial-sand dark:border-editorial-sandDark text-editorial-ink dark:text-slate-200 hover:border-accent-500';
              if (quizAnswered) {
                if (isCorrect) {
                  style = 'bg-growth-50 dark:bg-growth-500/15 border-growth-500 text-growth-600 dark:text-growth-400 font-bold';
                } else if (isPicked) {
                  style = 'bg-pitfall-50 dark:bg-pitfall-500/15 border-pitfall-500 text-pitfall-600 dark:text-pitfall-400 font-bold';
                }
              }

              return (
                <button
                  key={idx}
                  disabled={quizAnswered}
                  onClick={() => handleSelectQuizOption(opt)}
                  className={`p-3.5 rounded-xl border text-left text-sm font-medium flex items-center justify-between gap-3 transition-all ${style}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-lg bg-editorial-cream dark:bg-editorial-darkSoft border border-editorial-sand dark:border-editorial-sandDark text-xs font-bold flex items-center justify-center shrink-0">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span>{opt}</span>
                  </div>
                  {quizAnswered && isCorrect && <Check className="w-4 h-4 text-growth-600 shrink-0" />}
                </button>
              );
            })}
          </div>

          {quizAnswered && (
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-editorial-sand dark:border-editorial-sandDark">
              <div className="text-xs sm:text-sm text-editorial-inkMuted">
                {quizChoice === (reverseSides ? currentWord.word : (currentWord.definitionVi || currentWord.definitionEn))
                  ? <span className="text-growth-600 dark:text-growth-400 font-bold">{language === 'vi' ? 'Chính xác! (+12 XP)' : 'Correct! (+12 XP)'}</span>
                  : <span className="text-pitfall-600 dark:text-pitfall-400 font-bold">{language === 'vi' ? 'Chưa đúng — sẽ lưu để bạn ôn lại sớm.' : 'Incorrect — scheduled for quick review.'}</span>}
              </div>

              <button
                disabled={isReviewSubmitting}
                onClick={() =>
                  handleRate(
                    quizChoice === (reverseSides ? currentWord.word : (currentWord.definitionVi || currentWord.definitionEn))
                      ? 'good'
                      : 'again'
                  )
                }
                className="px-4 py-2.5 rounded-xl bg-accent-500 hover:bg-accent-600 text-white text-sm font-semibold transition-colors"
              >
                {language === 'vi' ? 'Thẻ tiếp theo →' : 'Next Card →'}
              </button>
            </div>
          )}
        </div>
      ) : (
        /* MODE 1: FLIP CARD + REAL SM-2 SCHEDULING */
        <>
          <div
            onClick={() => setIsFlipped((prev) => !prev)}
            className="cursor-pointer select-none group min-h-[340px] card-editorial hover:border-accent-500/70 p-6 sm:p-8 flex flex-col justify-between relative"
          >
            {/* Card Header */}
            <div className="flex items-center justify-between text-xs text-editorial-inkMuted gap-2">
              <button
                onClick={handleBookmarkToggle}
                className={`px-2.5 py-1.5 rounded-xl border inline-flex items-center gap-1.5 font-semibold transition-colors ${
                  isBookmarked
                    ? 'bg-accent-50 border-accent-200 text-accent-600 dark:bg-accent-500/15 dark:text-accent-300'
                    : 'border-editorial-sand dark:border-editorial-sandDark text-editorial-inkMuted hover:border-accent-500 hover:text-accent-600'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                <span>{isBookmarked ? (language === 'vi' ? 'Đã lưu' : 'Saved') : (language === 'vi' ? 'Lưu từ' : 'Save')}</span>
              </button>

              <span className="px-2.5 py-1 rounded-lg bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark text-xs font-medium">
                {currentWord.topicId || 'SRS'}
              </span>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  openDictionary(currentWord.word);
                }}
                className="hover:text-accent-600 underline font-semibold text-xs"
              >
                {language === 'vi' ? 'Tra chi tiết' : 'Dictionary'}
              </button>
            </div>

            {/* Card Center Content */}
            {!isFlipped ? (
              <div className="text-center my-auto space-y-4 py-6">
                {frontType === 'audio' ? (
                  <div className="space-y-3">
                    <p className="text-xs font-semibold text-editorial-inkMuted">
                      {language === 'vi' ? 'Chế độ Audio-First: Nghe và nhớ lại từ & nghĩa' : 'Audio-First: Listen and recall'}
                    </p>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        playWordSound(currentWord.word);
                      }}
                      className="mx-auto px-6 py-3.5 rounded-2xl bg-accent-500 hover:bg-accent-600 text-white font-semibold text-sm inline-flex items-center gap-2 shadow-sm transition-colors"
                    >
                      <Volume2 className="w-5 h-5" />
                      <span>{language === 'vi' ? 'Nghe phát âm thẻ này' : 'Play Card Audio'}</span>
                    </button>
                  </div>
                ) : (
                  <>
                    <h2 className="text-3xl sm:text-5xl font-heading font-extrabold tracking-tight text-editorial-ink dark:text-white">
                      {reverseSides
                        ? getWordPromptMeaning(currentWord)
                        : currentWord.word}
                    </h2>

                    {!reverseSides && (
                      <div className="inline-flex items-center gap-2.5 bg-editorial-cream dark:bg-editorial-dark px-4 py-2 rounded-xl border border-editorial-sand dark:border-editorial-sandDark">
                        {showIpaOnFront && currentWord.phonetic && (
                          <span className="font-mono text-sm text-editorial-inkMuted dark:text-slate-300">
                            {currentWord.phonetic}
                          </span>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            playWordSound(currentWord.word);
                          }}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-600 dark:text-accent-400 hover:underline"
                        >
                          <Volume2 className="w-4 h-4" />
                          <span>{language === 'vi' ? 'Nghe' : 'Listen'}</span>
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            ) : (
              <div className="my-auto space-y-4 text-left py-4">
                <div>
                  <div className="text-xs font-bold text-accent-600 dark:text-accent-400 mb-1">
                    {reverseSides || frontType === 'audio'
                      ? (language === 'vi' ? 'Từ tiếng Anh & Giải nghĩa' : 'English Word & Meaning')
                      : (language === 'vi' ? 'Nghĩa tiếng Việt' : 'Meaning')}
                  </div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <div className="text-xl sm:text-2xl font-heading font-bold text-editorial-ink dark:text-white leading-snug">
                      {frontType === 'audio'
                        ? `${currentWord.word} — ${getWordPromptMeaning(currentWord)}`
                        : reverseSides
                        ? currentWord.word
                        : getWordPromptMeaning(currentWord)}
                    </div>
                    {(reverseSides || frontType === 'audio') && currentWord.phonetic && (
                      <span className="ipa-badge">{currentWord.phonetic}</span>
                    )}
                  </div>
                  {language === 'vi' && currentWord.definitionEn && currentWord.definitionEn !== currentWord.definitionVi && (
                    <div className="text-xs sm:text-sm text-editorial-inkMuted dark:text-slate-400 mt-1.5">
                      {currentWord.definitionEn}
                    </div>
                  )}
                </div>

                {currentWord.collocations && currentWord.collocations.length > 0 && (
                  <div className="p-3 rounded-xl bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark text-xs sm:text-sm">
                    <span className="font-semibold text-editorial-ink dark:text-white mr-1.5">
                      {language === 'vi' ? 'Cụm hay đi kèm:' : 'Collocations:'}
                    </span>
                    <span className="text-editorial-inkMuted dark:text-slate-300">
                      {currentWord.collocations.join('  ·  ')}
                    </span>
                  </div>
                )}

                {showExampleOnBack && currentWord.exampleEn && (
                  <div className="pt-3 border-t border-editorial-sand/60 dark:border-editorial-sandDark/60 flex items-start justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="text-xs sm:text-sm font-medium text-editorial-ink dark:text-slate-100 italic leading-relaxed">
                        "{currentWord.exampleEn}"
                      </div>
                      {currentWord.exampleVi && (
                        <div className="text-xs text-editorial-inkMuted dark:text-slate-400">
                          {currentWord.exampleVi}
                        </div>
                      )}
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        speakEnglish(currentWord.exampleEn, speechAccent, playbackRate);
                      }}
                      className="px-2.5 py-1.5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark text-xs font-semibold text-editorial-inkMuted hover:border-accent-500 hover:text-accent-600 transition-colors shrink-0 inline-flex items-center gap-1"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{language === 'vi' ? 'Nghe ví dụ' : 'Play'}</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Explicit Footer with Clear Flip Button */}
            <div className="flex items-center justify-between pt-4 border-t border-editorial-sand/60 dark:border-editorial-sandDark/60 gap-2 text-xs sm:text-sm">
              <button
                disabled={currentIndex === 0}
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrev();
                }}
                className="flex items-center gap-1 px-3.5 py-2 rounded-xl border border-editorial-sand dark:border-editorial-sandDark hover:border-accent-500 font-semibold disabled:opacity-35 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>{language === 'vi' ? 'Trước' : 'Prev'}</span>
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  const next = !isFlipped;
                  setIsFlipped(next);
                  if (next && autoSpeakOnFlip) playWordSound(currentWord.word);
                }}
                className="flex-1 sm:flex-initial px-5 py-2 rounded-xl bg-accent-500 hover:bg-accent-600 text-white font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                <RotateCw className="w-4 h-4" />
                <span>
                  {isFlipped
                    ? (language === 'vi' ? 'Lật về mặt trước' : 'Show Front')
                    : (language === 'vi' ? 'Lật xem nghĩa' : 'Flip Card')}
                </span>
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleNext();
                }}
                className="flex items-center gap-1 px-3.5 py-2 rounded-xl border border-editorial-sand dark:border-editorial-sandDark hover:border-accent-500 font-semibold transition-colors"
              >
                <span>{currentIndex === wordsList.length - 1 ? (language === 'vi' ? 'Hoàn thành' : 'Finish') : (language === 'vi' ? 'Sau' : 'Next')}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Real Dynamic SM-2 Rating Bar */}
          <div className="space-y-2">
            <div className="text-xs font-medium text-editorial-inkMuted text-center">
              {language === 'vi'
                ? 'Chọn mức độ nhớ để hệ thống hẹn lịch ôn lại đúng lúc (phím 1–4)'
                : 'Rate your recall to schedule the optimal next review (keys 1–4)'}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs sm:text-sm">
              <button
                disabled={isReviewSubmitting}
                onClick={() => handleRate('again')}
                className="p-3 rounded-xl border border-pitfall-500/30 bg-pitfall-50 dark:bg-pitfall-500/10 text-pitfall-600 dark:text-pitfall-400 hover:border-pitfall-500 text-center transition-colors"
              >
                <div className="font-bold">1. {language === 'vi' ? 'Quên rồi' : 'Again'}</div>
                <div className="text-[11px] opacity-80 mt-0.5">
                  {language === 'vi' ? 'Ôn lại trong phiên' : 'Retry in session'}
                </div>
              </button>

              <button
                disabled={isReviewSubmitting}
                onClick={() => handleRate('hard')}
                className="p-3 rounded-xl border border-streak-500/30 bg-streak-50 dark:bg-streak-500/10 text-streak-600 dark:text-streak-400 hover:border-streak-500 text-center transition-colors"
              >
                <div className="font-bold">2. {language === 'vi' ? 'Hơi khó' : 'Hard'}</div>
                <div className="text-[11px] opacity-80 mt-0.5">
                  {intervals.hard} {language === 'vi' ? 'ngày' : 'day(s)'}
                </div>
              </button>

              <button
                disabled={isReviewSubmitting}
                onClick={() => handleRate('good')}
                className="p-3 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-darkSoft text-editorial-ink dark:text-white hover:border-accent-500 text-center transition-colors"
              >
                <div className="font-bold">3. {language === 'vi' ? 'Nhớ tốt' : 'Good'}</div>
                <div className="text-[11px] opacity-80 mt-0.5">
                  {intervals.good} {language === 'vi' ? 'ngày (+15 XP)' : 'day(s) (+15 XP)'}
                </div>
              </button>

              <button
                disabled={isReviewSubmitting}
                onClick={() => handleRate('easy')}
                className="p-3 rounded-xl border border-growth-500/30 bg-growth-50 dark:bg-growth-500/10 text-growth-600 dark:text-growth-400 hover:border-growth-500 text-center transition-colors"
              >
                <div className="font-bold">4. {language === 'vi' ? 'Thuộc lòng' : 'Easy'}</div>
                <div className="text-[11px] opacity-80 mt-0.5">
                  {intervals.easy} {language === 'vi' ? 'ngày (+20 XP)' : 'day(s) (+20 XP)'}
                </div>
              </button>
            </div>
          </div>
        </>
      )}

    </div>
  );
};
