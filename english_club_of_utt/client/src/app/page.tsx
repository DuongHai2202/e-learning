'use client';

import React, { useState, useEffect } from 'react';
import { useLearning } from '../context/LearningContext';
import { Topbar } from '../components/layout/Topbar';
import { Footer } from '../components/layout/Footer';
import { RoadmapView } from '../components/roadmap/RoadmapView';
import { VocabularyView } from '../components/vocabulary/VocabularyView';
import { ExamPracticeView } from '../components/exam/ExamPracticeView';
import { FlashcardStudy } from '../components/flashcards/FlashcardStudy';
import { CustomDeckManager } from '../components/flashcards/CustomDeckManager';
import { SpeakingChatbot } from '../components/ai/SpeakingChatbot';
import { SmartDictionaryModal } from '../components/dictionary/SmartDictionaryModal';
import { SelectionLookupTooltip } from '../components/dictionary/SelectionLookupTooltip';
import { ErrorVaultModal } from '../components/diagnostic/ErrorVaultModal';
import { DailyMicroWorkoutModal } from '../components/workout/DailyMicroWorkoutModal';
import { HomeOverview } from '../components/home/HomeOverview';
import { ProgressView } from '../components/analytics/ProgressView';
import { AuthPage } from '../components/auth/AuthPage';
import { LearnerSettingsModal } from '../components/settings/LearnerSettingsModal';
import { Minimize2, CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export default function Home() {
  const {
    activeTab,
    zenMode,
    setZenMode,
    language,
    isErrorVaultOpen,
    closeErrorVault,
    authModalMode,
    openAuthModal,
    isMicroWorkoutOpen,
    workoutToken,
    openMicroWorkout,
    closeMicroWorkout,
    openDictionary,
    toast,
    dismissToast
  } = useLearning();

  // 1-Click Email Nudge URL Handler (?workout=daily&token=...) + Ctrl/Cmd+K Dictionary Shortcut
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const workoutParam = params.get('workout');
    const tokenParam = params.get('token');
    if (workoutParam === 'daily' || tokenParam) {
      openMicroWorkout(tokenParam || 'workout_direct');
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openDictionary();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openDictionary, openMicroWorkout]);

  return (
    <div className="relative flex min-h-screen flex-col bg-editorial-cream text-editorial-ink transition-colors dark:bg-editorial-dark dark:text-[#EAE6DF] lg:flex-row">

      {activeTab === 'auth' ? null : !zenMode ? (
        <Topbar />
      ) : (
        <div className="fixed top-4 right-4 z-50">
          <button
            onClick={() => setZenMode(false)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-editorial-ink dark:bg-white text-white dark:text-editorial-ink rounded-xl text-xs font-semibold shadow-lg transition-all hover:opacity-90"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            <span>{language === 'vi' ? 'Thoát Zen' : 'Exit Zen'}</span>
          </button>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-[60] max-w-sm animate-in fade-in slide-in-from-bottom-3 duration-200">
          <div className={`card-editorial px-4 py-3 flex items-center gap-2.5 text-xs font-semibold shadow-lg border ${
            toast.type === 'success'
              ? 'border-growth-500/40 bg-growth-50 dark:bg-editorial-darkSoft text-growth-700 dark:text-growth-400'
              : toast.type === 'warning'
              ? 'border-pitfall-500/40 bg-pitfall-50 dark:bg-editorial-darkSoft text-pitfall-600 dark:text-pitfall-400'
              : 'border-accent-500/40 bg-white dark:bg-editorial-darkSoft text-editorial-ink dark:text-white'
          }`}>
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-growth-500 shrink-0" />
            ) : toast.type === 'warning' ? (
              <AlertCircle className="w-4 h-4 text-pitfall-500 shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-accent-500 shrink-0" />
            )}
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              onClick={dismissToast}
              className="icon-visible p-0.5 opacity-60 hover:opacity-100"
              aria-label={language === 'vi' ? 'Đóng thông báo' : 'Dismiss notification'}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {activeTab === 'auth' ? (
        <main className="flex-1 w-full">
          <AuthPage initialMode={authModalMode} />
        </main>
      ) : (
        <div className="flex min-w-0 flex-1 flex-col">
          <main className="ecu-content w-full flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-10 xl:px-12">
            {activeTab === 'home' && <HomeOverview onOpenAuth={openAuthModal} />}
            {activeTab === 'roadmap' && <RoadmapView />}
            {activeTab === 'topics' && <VocabularyView />}
            {activeTab === 'practice' && <ExamPracticeView />}
            {activeTab === 'flashcards' && <FlashcardStudy />}
            {activeTab === 'speaking' && <SpeakingChatbot />}
            {activeTab === 'progress' && <ProgressView />}
            {activeTab === 'customDecks' && <CustomDeckManager />}
          </main>
          {!zenMode && <Footer />}
        </div>
      )}

      <SmartDictionaryModal />
      <SelectionLookupTooltip />
      <ErrorVaultModal
        isOpen={isErrorVaultOpen}
        onClose={closeErrorVault}
        onStartRecoveryWorkout={(token) => openMicroWorkout(token || 'workout_recovery')}
      />
      <DailyMicroWorkoutModal
        isOpen={isMicroWorkoutOpen}
        workoutToken={workoutToken}
        onClose={closeMicroWorkout}
      />
      <LearnerSettingsModal />

    </div>
  );
}
