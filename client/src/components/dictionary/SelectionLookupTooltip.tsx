'use client';

import React, { useEffect, useState } from 'react';
import { useLearning } from '../../context/LearningContext';
import { speakEnglish } from '../../utils/speech';
import { BookOpen, Volume2 } from 'lucide-react';

export const SelectionLookupTooltip: React.FC = () => {
  const { openDictionary, language, preferredAccent, preferredSpeechRate, preferredNeuralVoice } = useLearning();
  const [selectedWord, setSelectedWord] = useState<string>('');
  const [coords, setCoords] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const handleMouseUp = () => {
      const selection = window.getSelection();
      const text = selection?.toString().trim();

      if (text && text.length >= 2 && text.length <= 36 && !text.includes('\n')) {
        const clean = text.replace(/[^a-zA-Z\s\-']/g, '').trim();
        if (clean && selection && selection.rangeCount > 0) {
          const range = selection.getRangeAt(0);
          const rect = range.getBoundingClientRect();
          if (rect && rect.width > 0) {
            setSelectedWord(clean);
            setCoords({
              x: Math.min(window.innerWidth - 110, Math.max(110, rect.left + rect.width / 2)),
              y: Math.max(54, rect.top - 10)
            });
            return;
          }
        }
      }

      setTimeout(() => {
        setCoords(null);
      }, 180);
    };

    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  if (!coords || !selectedWord) return null;

  return (
    <div
      style={{
        position: 'fixed',
        left: `${coords.x}px`,
        top: `${coords.y}px`,
        transform: 'translate(-50%, -100%)',
        zIndex: 9999
      }}
      className="animate-in fade-in zoom-in-95 duration-150"
    >
      <div className="flex items-center gap-1 p-1 rounded-xl bg-editorial-ink dark:bg-white text-white dark:text-editorial-ink shadow-xl border border-editorial-sand/30">
        <button
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            openDictionary(selectedWord);
            setCoords(null);
          }}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg hover:bg-white/10 dark:hover:bg-black/10 text-xs font-semibold transition-colors cursor-pointer"
        >
          <BookOpen className="w-3.5 h-3.5 text-accent-400 dark:text-accent-600" />
          <span>
            {language === 'vi' ? 'Tra:' : 'Lookup:'} <span className="underline decoration-dotted">{selectedWord}</span>
          </span>
        </button>
        <button
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            speakEnglish(selectedWord, preferredAccent, preferredSpeechRate, {
              neuralVoice: preferredNeuralVoice
            });
          }}
          title={language === 'vi' ? 'Nghe phát âm' : 'Pronounce'}
          className="p-1.5 rounded-lg hover:bg-white/10 dark:hover:bg-black/10 text-accent-300 dark:text-accent-600 transition-colors cursor-pointer"
        >
          <Volume2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
