'use client';

import React from 'react';
import { useLearning } from '../../context/LearningContext';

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
      <div className="flex items-center gap-1 p-1.5 bg-editorial-darkSoft/95 backdrop-blur-xl text-white rounded-2xl shadow-soft-lg border border-editorial-sandDark/80 ring-1 ring-white/10">

        {/* Dictionary button */}
        <button
          onClick={() => openDictionary()}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 text-slate-200 hover:text-white transition-all active:scale-95"
          title={language === 'vi' ? 'Tra nhanh từ điển (Bôi đen từ hoặc click)' : 'Quick Dictionary Lookup'}
        >
          <span>{language === 'vi' ? 'Tra từ điển' : 'Dictionary'}</span>
        </button>

        {/* Speaking Partner button */}
        <button
          onClick={() => setActiveTab('speaking')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all active:scale-95 ${activeTab === 'speaking'
            ? 'bg-accent-600 text-white shadow-soft-sm'
            : 'bg-white/5 hover:bg-white/10 text-slate-200 hover:text-white'
            }`}
          title={language === 'vi' ? 'Luyện nói phản xạ cùng gia sư bản ngữ' : 'Practice reflex speaking with native tutor'}
        >
          <span>{language === 'vi' ? 'Luyện nói 1-1' : 'Speaking Partner'}</span>
        </button>

        {/* Wordbook count */}
        <button
          onClick={() => setActiveTab('customDecks')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all active:scale-95 ${activeTab === 'customDecks'
            ? 'bg-accent-600 text-white font-bold'
            : 'bg-white/5 hover:bg-white/10 text-slate-200 hover:text-white'
            }`}
          title={language === 'vi' ? 'Sổ tay từ vựng cá nhân' : 'Personal Wordbook'}
        >
          <span>{language === 'vi' ? 'Sổ từ' : 'Wordbook'}</span>
          {customDecks.length > 0 && (
            <span className="px-1.5 py-0.2 bg-streak-500 text-white rounded-md text-[10px] font-black font-mono">
              {customDecks.length}
            </span>
          )}
        </button>

        {/* Zen Mode Switch */}
        <button
          onClick={() => setZenMode((prev) => !prev)}
          className={`p-2 rounded-xl text-xs transition-all ${zenMode
            ? 'bg-accent-600 text-white'
            : 'text-slate-400 hover:text-white hover:bg-white/10'
            }`}
          title={zenMode ? (language === 'vi' ? 'Tắt chế độ Zen' : 'Exit Zen Mode') : (language === 'vi' ? 'Bật chế độ Zen tập trung' : 'Enter Zen Focus Mode')}
        >
          {zenMode ? (language === 'vi' ? 'Thoát tập trung' : 'Exit focus') : (language === 'vi' ? 'Tập trung' : 'Focus')}
        </button>

      </div>
    </div>
  );
};
