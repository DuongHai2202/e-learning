'use client';

import React from 'react';
import { useLearning } from '../../context/LearningContext';
import { BookOpen, Mic, Sparkles, Layers, EyeOff } from 'lucide-react';

export const BottomDock: React.FC = () => {
  const {
    openDictionary,
    setActiveTab,
    activeTab,
    zenMode,
    setZenMode,
    language,
    customDecks
  } = useLearning();

  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40">
      <div className="flex items-center gap-1.5 p-1.5 bg-slate-900/90 dark:bg-midnight-950/90 backdrop-blur-xl text-white rounded-full shadow-2xl border border-slate-700/80 ring-1 ring-white/10">

        {/* Dictionary button */}
        <button
          onClick={() => openDictionary()}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-slate-800/80 hover:bg-slate-700 text-slate-200 hover:text-white transition-all active:scale-95"
          title={language === 'vi' ? 'Tra nhanh từ điển (Bôi đen từ hoặc click)' : 'Quick Dictionary Lookup'}
        >
          <BookOpen className="w-3.5 h-3.5 text-oxford-300" />
          <span>{language === 'vi' ? 'Tra từ điển' : 'Dictionary'}</span>
        </button>

        {/* Speaking Partner button */}
        <button
          onClick={() => setActiveTab('speaking')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all active:scale-95 ${activeTab === 'speaking'
            ? 'bg-oxford-600 text-white shadow-soft-sm'
            : 'bg-slate-800/80 hover:bg-slate-700 text-slate-200 hover:text-white'
            }`}
          title={language === 'vi' ? 'Luyện nói phản xạ cùng gia sư bản ngữ' : 'Practice reflex speaking with native tutor'}
        >
          <Mic className={`w-3.5 h-3.5 ${activeTab === 'speaking' ? 'text-mint-300' : 'text-slate-400'}`} />
          <span>{language === 'vi' ? 'Luyện nói 1-1' : 'Speaking Partner'}</span>
        </button>

        {/* Wordbook count */}
        <button
          onClick={() => setActiveTab('customDecks')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-all active:scale-95 ${activeTab === 'customDecks'
            ? 'bg-oxford-600 text-white font-bold'
            : 'bg-slate-800/80 hover:bg-slate-700 text-slate-200 hover:text-white'
            }`}
          title={language === 'vi' ? 'Sổ tay từ vựng cá nhân' : 'Personal Wordbook'}
        >
          <Layers className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden sm:inline">{language === 'vi' ? 'Sổ từ' : 'Wordbook'}</span>
          {customDecks.length > 0 && (
            <span className="px-1.5 py-0.2 bg-amber-400 text-slate-950 rounded-full text-[10px] font-black font-mono">
              {customDecks.length}
            </span>
          )}
        </button>

        {/* Zen Mode Switch */}
        <button
          onClick={() => setZenMode((prev) => !prev)}
          className={`p-2 rounded-full text-xs transition-all ${zenMode
            ? 'bg-oxford-600 text-white'
            : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          title={zenMode ? (language === 'vi' ? 'Tắt chế độ Zen' : 'Exit Zen Mode') : (language === 'vi' ? 'Bật chế độ Zen tập trung' : 'Enter Zen Focus Mode')}
        >
          {zenMode ? <EyeOff className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
        </button>

      </div>
    </div>
  );
};
