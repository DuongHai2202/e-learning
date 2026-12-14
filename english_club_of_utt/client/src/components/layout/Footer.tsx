'use client';

import React from 'react';
import { useLearning } from '../../context/LearningContext';

export const Footer: React.FC = () => {
  const { language, setActiveTab, openDictionary } = useLearning();

  return (
    <footer className="mt-16 border-t border-editorial-sand dark:border-editorial-sandDark py-10">
      <div className="ecu-shell px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2.5">
              <img src="/ecu-logo.svg" alt="ECU" className="h-9 w-9 rounded-full border border-accent-300/60 object-cover" />
              <div className="leading-none">
                <div className="font-heading text-sm font-extrabold tracking-[0.02em] text-editorial-ink dark:text-white">ECU</div>
              <div className="mt-1 text-[9px] font-semibold uppercase tracking-[0.13em] text-editorial-inkMuted dark:text-slate-400">English Club of UTT</div>
              </div>
            </div>
            <p className="text-[11px] text-editorial-inkMuted max-w-sm">
              {language === 'vi'
                ? 'Nền tảng tự học tiếng Anh phản xạ theo chuẩn Cambridge & CEFR, tập trung vào tiến bộ đo được.'
                : 'A Cambridge & CEFR aligned conversational English platform focused on measurable progress.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-editorial-inkMuted font-medium">
            <button onClick={() => setActiveTab('roadmap')} className="hover:text-editorial-ink dark:hover:text-white transition-colors">
              {language === 'vi' ? 'Ngữ pháp CEFR' : 'Grammar'}
            </button>
            <button onClick={() => setActiveTab('topics')} className="hover:text-editorial-ink dark:hover:text-white transition-colors">
              {language === 'vi' ? 'Từ vựng Oxford' : 'Vocabulary'}
            </button>
            <button onClick={() => setActiveTab('flashcards')} className="hover:text-editorial-ink dark:hover:text-white transition-colors">
              {language === 'vi' ? 'Thẻ nhớ SRS' : 'Flashcards'}
            </button>
            <button onClick={() => setActiveTab('speaking')} className="hover:text-editorial-ink dark:hover:text-white transition-colors">
              {language === 'vi' ? 'Phòng luyện nói' : 'Speaking Practice'}
            </button>
            <button onClick={() => setActiveTab('progress')} className="hover:text-editorial-ink dark:hover:text-white transition-colors">
              {language === 'vi' ? 'Tiến bộ' : 'Progress'}
            </button>
            <button onClick={() => setActiveTab('customDecks')} className="hover:text-editorial-ink dark:hover:text-white transition-colors">
              {language === 'vi' ? 'Sổ từ' : 'Wordbook'}
            </button>
            <button onClick={() => openDictionary()} className="hover:text-accent-600 transition-colors">
              {language === 'vi' ? 'Tra từ điển (Ctrl+K)' : 'Dictionary (Ctrl+K)'}
            </button>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center justify-between gap-1 border-t border-editorial-sand/60 pt-4 text-[11px] text-editorial-inkMuted/70 dark:border-editorial-sandDark/60 sm:flex-row">
          <div>
            © {new Date().getFullYear()} ECU · English Club of UTT · CEFR A1 — C2
          </div>
          <div>
            English Club of UTT · Learning workspace
          </div>
        </div>
      </div>
    </footer>
  );
};
