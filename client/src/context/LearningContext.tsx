'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { CefrLevel, FlashcardWord, PlantStage, AchievementBadge } from '../types';
import { PLANT_STAGES } from '../data/plantLevels';
import { syncUserProgress, fetchMistakesVault, loginUserApi, registerUserApi, fetchCurrentUserApi, fetchUserProgressApi, saveWordbookApi, removeWordbookApi } from '../lib/api';
import confetti from 'canvas-confetti';

export type TextSize = 's' | 'm' | 'l';
export type AppTheme = 'light' | 'dark';
export type AppLanguage = 'vi' | 'en';
export type MainViewTab = 'home' | 'roadmap' | 'flashcards' | 'topics' | 'speaking' | 'customDecks';
export type TargetLearnerLevel = 'A2' | 'B1-B2' | 'C1';
export type SpeechAccentPref = 'en-US' | 'en-GB';
export type NeuralVoicePref = 'browser' | 'Aoede' | 'Kore' | 'Puck';

const INITIAL_ACHIEVEMENTS: AchievementBadge[] = [
  {
    id: 'first_lesson',
    titleVi: 'Bước chân đầu tiên',
    titleEn: 'First Footstep',
    descriptionVi: 'Hoàn thành bài học ngữ pháp đầu tiên trong lộ trình',
    descriptionEn: 'Complete your very first grammar lesson',
    icon: '🎯',
    progress: 1,
    maxProgress: 1,
    unlockedAt: '2026-11-04'
  },
  {
    id: 'streak_3',
    titleVi: 'Ngọn lửa kiên trì',
    titleEn: 'Persistent Flame',
    descriptionVi: 'Duy trì chuỗi học 3 ngày liên tiếp',
    descriptionEn: 'Maintain a 3-day study streak',
    icon: '🔥',
    progress: 3,
    maxProgress: 3,
    unlockedAt: '2026-11-04'
  },
  {
    id: 'vocab_master_10',
    titleVi: 'Thợ săn từ vựng',
    titleEn: 'Vocab Hunter',
    descriptionVi: 'Lưu hoặc ôn tập thành công 10 từ vựng vào sổ từ',
    descriptionEn: 'Save or master 10 vocabulary cards',
    icon: '📚',
    progress: 4,
    maxProgress: 10
  },
  {
    id: 'voice_explorer',
    titleVi: 'Chiến binh đàm thoại',
    titleEn: 'Voice Champion',
    descriptionVi: 'Thực hiện 5 lượt đàm thoại trực tiếp với AI Speaking Coach',
    descriptionEn: 'Complete 5 conversational turns with AI Speaking Coach',
    icon: '🎙️',
    progress: 2,
    maxProgress: 5
  }
];

export interface UserProfile {
  id?: string;
  name: string;
  email: string;
  avatarUrl: string;
}

interface LearningContextType {
  userProfile: UserProfile | null;
  isAuthenticated: boolean;
  isAuthModalOpen: boolean;
  authModalMode: 'login' | 'register';
  guestSpeakingTurns: number;
  xp: number;
  streak: number;
  currentPlant: PlantStage;
  nextPlant: PlantStage | null;
  xpToNextStage: number;
  completedLessons: string[];
  lessonScores: Record<string, number>;
  masteredVocab: string[];
  customDecks: FlashcardWord[];
  achievements: AchievementBadge[];
  textSize: TextSize;
  theme: AppTheme;
  language: AppLanguage;
  zenMode: boolean;
  activeTab: MainViewTab;
  isDictionaryOpen: boolean;
  dictionaryQueryWord: string;
  selectedTextPopup: { word: string; x: number; y: number } | null;
  isErrorVaultOpen: boolean;
  activeDeficitCount: number;
  targetLevel: TargetLearnerLevel;
  dailyXpGoal: number;
  todayXp: number;
  preferredAccent: SpeechAccentPref;
  preferredSpeechRate: number;
  preferredNeuralVoice: NeuralVoicePref;
  preferredSilencePauseMs: number;
  isSettingsOpen: boolean;
  isMicroWorkoutOpen: boolean;
  workoutToken: string;
  toast: { id: number; message: string; type: 'info' | 'success' | 'warning' } | null;
  addXp: (amount: number, reason?: string) => void;
  markLessonDone: (lessonId: string, rewardXp: number, scorePercent?: number) => void;
  toggleTheme: () => void;
  setTextSize: (size: TextSize) => void;
  setLanguage: (lang: AppLanguage) => void;
  setZenMode: (enabled: boolean | ((prev: boolean) => boolean)) => void;
  setTargetLevel: (lvl: TargetLearnerLevel) => void;
  setDailyXpGoal: (goal: number) => void;
  setPreferredAccent: (accent: SpeechAccentPref) => void;
  setPreferredSpeechRate: (rate: number) => void;
  setPreferredNeuralVoice: (voice: NeuralVoicePref) => void;
  setPreferredSilencePauseMs: (ms: number) => void;
  openSettings: () => void;
  closeSettings: () => void;
  setActiveTab: (tab: MainViewTab) => void;
  openDictionary: (word?: string) => void;
  closeDictionary: () => void;
  setSelectedTextPopup: (popup: { word: string; x: number; y: number } | null) => void;
  saveWordToDeck: (word: FlashcardWord) => void;
  removeWordFromDeck: (wordId: string) => void;
  openErrorVault: () => void;
  closeErrorVault: () => void;
  refreshDeficitCount: () => Promise<void>;
  loginUser: (email: string, password: string) => Promise<boolean>;
  registerUser: (email: string, password: string, name: string) => Promise<boolean>;
  logoutUser: () => void;
  openAuthModal: (mode?: 'login' | 'register') => void;
  closeAuthModal: () => void;
  recordGuestSpeakingTurn: () => boolean;
  openMicroWorkout: (token?: string) => void;
  closeMicroWorkout: () => void;
  showToast: (message: string, type?: 'info' | 'success' | 'warning') => void;
  dismissToast: () => void;
}

const LearningContext = createContext<LearningContextType | undefined>(undefined);

export const LearningProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [guestSpeakingTurns, setGuestSpeakingTurns] = useState<number>(0);
  const [xp, setXp] = useState<number>(450);
  const [streak, setStreak] = useState<number>(4);
  const [completedLessons, setCompletedLessons] = useState<string[]>(['a1-be-pronouns']);
  const [lessonScores, setLessonScores] = useState<Record<string, number>>({ 'a1-be-pronouns': 100 });
  const [masteredVocab, setMasteredVocab] = useState<string[]>(['voc-env-1']);
  const [customDecks, setCustomDecks] = useState<FlashcardWord[]>([]);
  const [achievements, setAchievements] = useState<AchievementBadge[]>(INITIAL_ACHIEVEMENTS);
  const [textSize, setTextSizeState] = useState<TextSize>('m');
  const [theme, setThemeState] = useState<AppTheme>('light');
  const [language, setLanguageState] = useState<AppLanguage>('vi');
  const [zenMode, setZenMode] = useState<boolean>(false);
  const [activeTab, setActiveTabState] = useState<MainViewTab>('home');
  const setActiveTab = useCallback((tab: MainViewTab) => {
    setActiveTabState(tab);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('vivid_active_tab', tab);
      window.history.replaceState(null, '', '#' + tab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);
  const [isDictionaryOpen, setIsDictionaryOpen] = useState<boolean>(false);
  const [dictionaryQueryWord, setDictionaryQueryWord] = useState<string>('');
  const [selectedTextPopup, setSelectedTextPopup] = useState<{ word: string; x: number; y: number } | null>(null);
  const [isErrorVaultOpen, setIsErrorVaultOpen] = useState<boolean>(false);
  const [activeDeficitCount, setActiveDeficitCount] = useState<number>(0);
  const [targetLevel, setTargetLevel] = useState<TargetLearnerLevel>('B1-B2');
  const [dailyXpGoal, setDailyXpGoal] = useState<number>(60);
  const [todayXp, setTodayXp] = useState<number>(0);
  const [preferredAccent, setPreferredAccent] = useState<SpeechAccentPref>('en-US');
  const [preferredSpeechRate, setPreferredSpeechRate] = useState<number>(0.95);
  const [preferredNeuralVoice, setPreferredNeuralVoice] = useState<NeuralVoicePref>('Aoede');
  const [preferredSilencePauseMs, setPreferredSilencePauseMs] = useState<number>(2000);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isMicroWorkoutOpen, setIsMicroWorkoutOpen] = useState<boolean>(false);
  const [workoutToken, setWorkoutToken] = useState<string>('');
  const [toast, setToast] = useState<{ id: number; message: string; type: 'info' | 'success' | 'warning' } | null>(null);

  const showToast = useCallback((message: string, type: 'info' | 'success' | 'warning' = 'info') => {
    const id = Date.now();
    setToast({ id, message, type });
    setTimeout(() => {
      setToast((curr) => (curr && curr.id === id ? null : curr));
    }, 3800);
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const openMicroWorkout = useCallback((token?: string) => {
    setWorkoutToken(token || 'workout_direct');
    setIsMicroWorkoutOpen(true);
  }, []);

  const closeMicroWorkout = useCallback(() => {
    setIsMicroWorkoutOpen(false);
  }, []);

  const refreshDeficitCount = useCallback(async () => {
    try {
      const vault = await fetchMistakesVault(userProfile?.id);
      setActiveDeficitCount(vault.totalUnresolved || 0);
    } catch (e) {
      // Non-blocking fallback
    }
  }, [userProfile?.id]);

  // Load from localStorage on mount in client
  useEffect(() => {
    try {
      const savedXp = localStorage.getItem('vivid_xp');
      if (savedXp) setXp(parseInt(savedXp, 10));

      const savedStreak = localStorage.getItem('vivid_streak');
      if (savedStreak) setStreak(parseInt(savedStreak, 10));

      const savedLessons = localStorage.getItem('vivid_completed_lessons');
      if (savedLessons) setCompletedLessons(JSON.parse(savedLessons));

      const savedScores = localStorage.getItem('vivid_lesson_scores');
      if (savedScores) setLessonScores(JSON.parse(savedScores));

      const savedVocab = localStorage.getItem('vivid_mastered_vocab');
      if (savedVocab) setMasteredVocab(JSON.parse(savedVocab));

      const savedDecks = localStorage.getItem('vivid_custom_decks');
      if (savedDecks) setCustomDecks(JSON.parse(savedDecks));

      const savedSize = localStorage.getItem('vivid_text_size') as TextSize;
      if (savedSize === 's' || savedSize === 'l' || savedSize === 'm') {
        setTextSizeState(savedSize);
        document.documentElement.dataset.textSize = savedSize;
      }

      const savedTheme = localStorage.getItem('vivid_theme') as AppTheme;
      if (savedTheme === 'dark' || savedTheme === 'light') {
        setThemeState(savedTheme);
        if (savedTheme === 'dark') document.documentElement.classList.add('dark');
      } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        setThemeState('dark');
        document.documentElement.classList.add('dark');
      }

      const savedLang = localStorage.getItem('vivid_lang') as AppLanguage;
      if (savedLang === 'en' || savedLang === 'vi') setLanguageState(savedLang);

      const savedTargetLvl = localStorage.getItem('vivid_target_level') as TargetLearnerLevel;
      if (savedTargetLvl === 'A2' || savedTargetLvl === 'B1-B2' || savedTargetLvl === 'C1') {
        setTargetLevel(savedTargetLvl);
      }
      const savedGoal = localStorage.getItem('vivid_daily_xp_goal');
      if (savedGoal) {
        const parsedGoal = parseInt(savedGoal, 10);
        if ([30, 60, 120].includes(parsedGoal)) setDailyXpGoal(parsedGoal);
      }
      const savedAccent = localStorage.getItem('vivid_pref_accent') as SpeechAccentPref;
      if (savedAccent === 'en-US' || savedAccent === 'en-GB') setPreferredAccent(savedAccent);
      const savedRate = localStorage.getItem('vivid_pref_rate');
      if (savedRate) {
        const r = parseFloat(savedRate);
        if (!isNaN(r) && r >= 0.7 && r <= 1.2) setPreferredSpeechRate(r);
      }
      const savedNeural = localStorage.getItem('vivid_pref_neural_voice') as NeuralVoicePref;
      if (savedNeural === 'browser' || savedNeural === 'Aoede' || savedNeural === 'Kore' || savedNeural === 'Puck') {
        setPreferredNeuralVoice(savedNeural);
      }
      const savedSilence = localStorage.getItem('vivid_pref_silence_ms');
      if (savedSilence) {
        const ms = parseInt(savedSilence, 10);
        if ([1400, 2000, 2800].includes(ms)) setPreferredSilencePauseMs(ms);
      }
      const todayKey = new Date().toISOString().slice(0, 10);
      const savedTodayDate = localStorage.getItem('vivid_today_date');
      const savedTodayXp = localStorage.getItem('vivid_today_xp');
      if (savedTodayDate === todayKey && savedTodayXp) {
        setTodayXp(parseInt(savedTodayXp, 10) || 0);
      } else {
        localStorage.setItem('vivid_today_date', todayKey);
        localStorage.setItem('vivid_today_xp', '0');
      }

      // Sync activeTab from URL hash cleanly
      const validTabs: MainViewTab[] = ['home', 'roadmap', 'flashcards', 'topics', 'speaking', 'customDecks'];
      const rawHash = window.location.hash.replace('#', '') as MainViewTab;
      if (validTabs.includes(rawHash)) {
        setActiveTabState(rawHash);
      } else {
        const savedTab = sessionStorage.getItem('vivid_active_tab') as MainViewTab;
        if (savedTab && validTabs.includes(savedTab)) {
          setActiveTabState(savedTab);
        }
      }

      // Refresh mistakes deficit count on mount
      refreshDeficitCount();

      // Check for saved user session
      const savedUserStr = localStorage.getItem('vivid_user');
      const savedToken = localStorage.getItem('vivid_auth_token');
      if (savedUserStr) {
        try {
          const parsed = JSON.parse(savedUserStr);
          setUserProfile(parsed);
          setIsAuthenticated(true);
        } catch {}
      } else if (savedToken) {
        fetchCurrentUserApi(savedToken).then((res) => {
          if (res && res.user) {
            setUserProfile(res.user);
            setIsAuthenticated(true);
          }
        });
      }
    } catch (e) {
      console.warn('LocalStorage error:', e);
    }
  }, []);

  // Sync to HTML root & storage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    document.documentElement.dataset.textSize = textSize;
    localStorage.setItem('vivid_text_size', textSize);
  }, [textSize]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('vivid_theme', theme);
  }, [theme]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('vivid_xp', xp.toString());
  }, [xp]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('vivid_streak', streak.toString());
  }, [streak]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('vivid_completed_lessons', JSON.stringify(completedLessons));
  }, [completedLessons]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('vivid_lesson_scores', JSON.stringify(lessonScores));
  }, [lessonScores]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('vivid_custom_decks', JSON.stringify(customDecks));
  }, [customDecks]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('vivid_lang', language);
  }, [language]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('vivid_target_level', targetLevel);
    localStorage.setItem('vivid_daily_xp_goal', String(dailyXpGoal));
    localStorage.setItem('vivid_pref_accent', preferredAccent);
    localStorage.setItem('vivid_pref_rate', String(preferredSpeechRate));
    localStorage.setItem('vivid_pref_neural_voice', preferredNeuralVoice);
    localStorage.setItem('vivid_pref_silence_ms', String(preferredSilencePauseMs));
  }, [targetLevel, dailyXpGoal, preferredAccent, preferredSpeechRate, preferredNeuralVoice, preferredSilencePauseMs]);

  // Hydrate full progress from PostgreSQL for authenticated user
  const hydrateUserProgress = useCallback(async (uid: string) => {
    try {
      const prog = await fetchUserProgressApi(uid);
      if (prog) {
        if (typeof prog.xp === 'number') setXp(prog.xp);
        if (typeof prog.streak === 'number') setStreak(prog.streak);
        if (Array.isArray(prog.completedLessons) && prog.completedLessons.length > 0) {
          setCompletedLessons(prog.completedLessons);
        }
        if (prog.lessonScores && Object.keys(prog.lessonScores).length > 0) {
          setLessonScores(prog.lessonScores);
        }
        if (Array.isArray(prog.wordbookItems) && prog.wordbookItems.length > 0) {
          setCustomDecks(
            prog.wordbookItems.map((it: any) => ({
              id: it.id || `wb-${it.word}`,
              word: it.word,
              phonetic: it.phonetic || '',
              partOfSpeech: 'term' as any,
              level: 'B1',
              definitionEn: it.note || '',
              definitionVi: it.meaning || '',
              exampleEn: '',
              exampleVi: ''
            }))
          );
        }
      }
      const vault = await fetchMistakesVault(uid);
      setActiveDeficitCount(vault.totalUnresolved || 0);
    } catch {}
  }, []);

  // Sync to Go backend ONLY when authenticated
  useEffect(() => {
    if (typeof window === 'undefined' || !isAuthenticated || !userProfile?.id) return;
    const timer = setTimeout(() => {
      syncUserProgress({
        userId: userProfile.id,
        xp,
        streak,
        completedLessons,
        lessonScores,
        savedWords: [],
        lastActive: new Date().toISOString()
      });
    }, 1000);
    return () => clearTimeout(timer);
  }, [xp, streak, completedLessons, lessonScores, isAuthenticated, userProfile?.id]);

  // Plant stage progression
  const currentPlantIndex = PLANT_STAGES.reduce((acc, stage, idx) => {
    return xp >= stage.requiredXp ? idx : acc;
  }, 0);
  const currentPlant = PLANT_STAGES[currentPlantIndex];
  const nextPlant = currentPlantIndex < PLANT_STAGES.length - 1 ? PLANT_STAGES[currentPlantIndex + 1] : null;
  const xpToNextStage = nextPlant ? Math.max(0, nextPlant.requiredXp - xp) : 0;

  const addXp = (amount: number, reason?: string) => {
    setTodayXp((prevToday) => {
      const nextToday = prevToday + amount;
      if (typeof window !== 'undefined') {
        const todayKey = new Date().toISOString().slice(0, 10);
        localStorage.setItem('vivid_today_date', todayKey);
        localStorage.setItem('vivid_today_xp', String(nextToday));
      }
      return nextToday;
    });
    setXp((prev) => {
      const updated = prev + amount;
      if (nextPlant && updated >= nextPlant.requiredXp && typeof window !== 'undefined') {
        try {
          confetti({
            particleCount: 100,
            spread: 80,
            origin: { y: 0.6 }
          });
        } catch (e) {}
      }
      return updated;
    });
  };

  const markLessonDone = (lessonId: string, rewardXp: number, scorePercent: number = 100) => {
    if (!completedLessons.includes(lessonId)) {
      setCompletedLessons((prev) => [...prev, lessonId]);
      addXp(rewardXp);
    }
    setLessonScores((prev) => ({
      ...prev,
      [lessonId]: Math.max(prev[lessonId] || 0, scorePercent)
    }));
  };

  const toggleTheme = () => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const setTextSize = (size: TextSize) => {
    setTextSizeState(size);
  };

  const setLanguage = (lang: AppLanguage) => {
    setLanguageState(lang);
  };

  const openDictionary = (word?: string) => {
    if (word) {
      setDictionaryQueryWord(word);
    }
    setIsDictionaryOpen(true);
  };

  const closeDictionary = () => {
    setIsDictionaryOpen(false);
  };

  const saveWordToDeck = (word: FlashcardWord) => {
    setCustomDecks((prev) => {
      if (prev.some((w) => w.word.toLowerCase() === word.word.toLowerCase())) {
        return prev;
      }
      return [word, ...prev];
    });
    if (isAuthenticated && userProfile?.id) {
      saveWordbookApi({
        userId: userProfile.id,
        word: word.word,
        meaning: word.definitionVi || word.definitionEn,
        phonetic: word.phonetic,
        note: word.exampleEn || word.definitionEn
      });
    }
    addXp(15, 'Đã thêm từ mới vào sổ từ');
  };

  const removeWordFromDeck = (wordId: string) => {
    const target = customDecks.find((w) => w.id === wordId);
    setCustomDecks((prev) => prev.filter((w) => w.id !== wordId));
    if (target && isAuthenticated && userProfile?.id) {
      removeWordbookApi({ userId: userProfile.id, word: target.word });
    }
  };

  const openErrorVault = () => {
    setIsErrorVaultOpen(true);
  };

  const closeErrorVault = () => {
    setIsErrorVaultOpen(false);
    refreshDeficitCount();
  };

  const loginUser = async (email: string, password: string): Promise<boolean> => {
    try {
      const res = await loginUserApi(email, password);
      if (res && res.user && res.token) {
        setUserProfile(res.user);
        setIsAuthenticated(true);
        if (res.user.xp) setXp(res.user.xp);
        if (res.user.streak) setStreak(res.user.streak);
        localStorage.setItem('vivid_auth_token', res.token);
        localStorage.setItem('vivid_user', JSON.stringify(res.user));
        if (res.user.id) {
          await hydrateUserProgress(res.user.id);
        }
        return true;
      }
    } catch (e: any) {
      console.warn('Login error:', e);
    }
    return false;
  };

  const registerUser = async (email: string, password: string, name: string): Promise<boolean> => {
    try {
      const res = await registerUserApi(email, password, name);
      if (res && res.user && res.token) {
        setUserProfile(res.user);
        setIsAuthenticated(true);
        if (res.user.xp) setXp(res.user.xp);
        if (res.user.streak) setStreak(res.user.streak);
        localStorage.setItem('vivid_auth_token', res.token);
        localStorage.setItem('vivid_user', JSON.stringify(res.user));
        if (res.user.id) {
          await hydrateUserProgress(res.user.id);
        }
        return true;
      }
    } catch (e: any) {
      console.warn('Register error:', e);
    }
    return false;
  };

  const logoutUser = () => {
    setUserProfile(null);
    setIsAuthenticated(false);
    localStorage.removeItem('vivid_auth_token');
    localStorage.removeItem('vivid_user');
  };

  const openAuthModal = (mode: 'login' | 'register' = 'login') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const recordGuestSpeakingTurn = (): boolean => {
    if (isAuthenticated) return true;
    if (guestSpeakingTurns < 3) {
      setGuestSpeakingTurns((prev) => prev + 1);
      return true;
    }
    openAuthModal('register');
    return false;
  };

  return (
    <LearningContext.Provider
      value={{
        userProfile,
        isAuthenticated,
        isAuthModalOpen,
        authModalMode,
        guestSpeakingTurns,
        xp,
        streak,
        currentPlant,
        nextPlant,
        xpToNextStage,
        completedLessons,
        lessonScores,
        masteredVocab,
        customDecks,
        achievements,
        textSize,
        theme,
        language,
        zenMode,
        activeTab,
        isDictionaryOpen,
        dictionaryQueryWord,
        selectedTextPopup,
        isErrorVaultOpen,
        activeDeficitCount,
        targetLevel,
        dailyXpGoal,
        todayXp,
        preferredAccent,
        preferredSpeechRate,
        preferredNeuralVoice,
        preferredSilencePauseMs,
        isSettingsOpen,
        isMicroWorkoutOpen,
        workoutToken,
        toast,
        addXp,
        markLessonDone,
        toggleTheme,
        setTextSize,
        setLanguage,
        setZenMode,
        setTargetLevel,
        setDailyXpGoal,
        setPreferredAccent,
        setPreferredSpeechRate,
        setPreferredNeuralVoice,
        setPreferredSilencePauseMs,
        openSettings: () => setIsSettingsOpen(true),
        closeSettings: () => setIsSettingsOpen(false),
        setActiveTab,
        openDictionary,
        closeDictionary,
        setSelectedTextPopup,
        saveWordToDeck,
        removeWordFromDeck,
        openErrorVault,
        closeErrorVault,
        refreshDeficitCount,
        loginUser,
        registerUser,
        logoutUser,
        openAuthModal,
        closeAuthModal,
        recordGuestSpeakingTurn,
        openMicroWorkout,
        closeMicroWorkout,
        showToast,
        dismissToast
      }}
    >
      {children}
    </LearningContext.Provider>
  );
};

export const useLearning = () => {
  const context = useContext(LearningContext);
  if (!context) {
    throw new Error('useLearning must be used within LearningProvider');
  }
  return context;
};
