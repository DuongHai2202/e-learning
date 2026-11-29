'use client';

import React from 'react';
import { useLearning } from '../../context/LearningContext';

export const Footer: React.FC = () => {
  const { language, setActiveTab, openDictionary } = useLearning();

  return (
    <footer className="mt-16 border-t border-editorial-sand dark:border-editorial-sandDark py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-md bg-editorial-ink dark:bg-white text-white dark:text-editorial-ink flex items-center justify-center font-heading font-extrabold text-[10px]">
                V
              </div>
              <span className="font-heading font-extrabold text-sm text-editorial-ink dark:text-white tracking-tight">
                Vivid<span className="text-accent-500">English</span>
              </span>
            </div>
            <p className="text-[11px] text-editorial-inkMuted max-w-sm">
              {language === 'vi'
                ? 'Nền tảng tự học tiếng Anh phản xạ chuẩn Cambridge & CEFR với Voice AI.'
                : 'Cambridge & CEFR aligned conversational English platform powered by Voice AI.'}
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
              {language === 'vi' ? 'Luyện nói AI' : 'Speaking'}
            </button>
            <button onClick={() => setActiveTab('customDecks')} className="hover:text-editorial-ink dark:hover:text-white transition-colors">
              {language === 'vi' ? 'Sổ từ' : 'Wordbook'}
            </button>
            <button onClick={() => openDictionary()} className="hover:text-accent-600 transition-colors">
              {language === 'vi' ? 'Tra từ điển (Ctrl+K)' : 'Dictionary (Ctrl+K)'}
            </button>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-editorial-sand/60 dark:border-editorial-sandDark/60 text-[10px] text-editorial-inkMuted/70 flex flex-col sm:flex-row items-center justify-between gap-1 font-mono">
          <div>
            © {new Date().getFullYear()} VividEnglish · Cambridge & CEFR A1 — C2
          </div>
          <div>
            Editorial Learning System
          </div>
        </div>
      </div>
    </footer>
  );
};
