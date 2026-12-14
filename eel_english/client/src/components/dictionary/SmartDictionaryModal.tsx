'use client';

import React, { useState, useEffect } from 'react';
import { useLearning } from '../../context/LearningContext';
import { LOCAL_DICTIONARY, lookupWordOnline } from '../../data/dictionaryData';
import { lookupDictionary, getAudioPronunciationUrl } from '../../lib/api';
import { DictionaryEntry, FlashcardWord } from '../../types';
import { speakEnglish } from '../../utils/speech';
import { localizePosNoteEn, pickEnSafe } from '../../utils/i18nData';
import {
  X,
  Search,
  Volume2,
  Bookmark,
  Check,
  BookOpen
} from 'lucide-react';

export const SmartDictionaryModal: React.FC = () => {
  const {
    isDictionaryOpen,
    closeDictionary,
    dictionaryQueryWord,
    language,
    saveWordToDeck,
    customDecks,
    preferredAccent,
    preferredSpeechRate
  } = useLearning();

  const [query, setQuery] = useState<string>('');
  const [result, setResult] = useState<DictionaryEntry | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [notFound, setNotFound] = useState<boolean>(false);
  const [sourceLabel, setSourceLabel] = useState<string>('');

  useEffect(() => {
    if (isDictionaryOpen) {
      const searchWord = dictionaryQueryWord || 'resilience';
      setQuery(searchWord);
      handleSearch(searchWord);
    }
  }, [isDictionaryOpen, dictionaryQueryWord]);

  const playWordAudio = (word: string) => {
    if (!word) return;
    if (preferredAccent === 'en-GB' || preferredSpeechRate < 0.9) {
      speakEnglish(word, preferredAccent, preferredSpeechRate);
      return;
    }
    const audio = new Audio(getAudioPronunciationUrl(word));
    audio.playbackRate = preferredSpeechRate;
    audio.onerror = () => speakEnglish(word, preferredAccent, preferredSpeechRate);
    audio.play().catch(() => speakEnglish(word, preferredAccent, preferredSpeechRate));
  };

  const handleSearch = async (wordToSearch: string) => {
    const clean = wordToSearch.trim().toLowerCase().replace(/^[^a-zA-Z]+|[^a-zA-Z]+$/g, '');
    if (!clean) return;

    setLoading(true);
    setNotFound(false);

    // In EN mode, check curated English or online English dictionary first so definitions are 100% English
    if (language === 'en') {
      if (LOCAL_DICTIONARY[clean]) {
        setResult(LOCAL_DICTIONARY[clean]);
        setSourceLabel('Curated Lexicon');
        setLoading(false);
        return;
      }
      const onlineEn = await lookupWordOnline(clean);
      if (onlineEn) {
        setResult(onlineEn);
        setSourceLabel('English Dictionary');
        setLoading(false);
        return;
      }
    }

    // Check PostgreSQL 9,922-word Oxford & IELTS Dictionary
    try {
      const dbRes = await lookupDictionary(clean);
      if (dbRes && Array.isArray(dbRes.entries) && dbRes.entries.length > 0 && dbRes.entries[0]?.definition) {
        const firstEntry = dbRes.entries[0];
        const isPostgres = Boolean(dbRes.topic || dbRes.eyebrow);
        const rawPos = firstEntry.partOfSpeech || dbRes.topic || '';
        const cleanEnPos = localizePosNoteEn(rawPos);
        const mapped: DictionaryEntry = {
          word: dbRes.word || clean,
          phonetic: dbRes.phonetic || '',
          partOfSpeech: language === 'vi' ? (dbRes.topic || firstEntry.partOfSpeech || 'term') : cleanEnPos,
          level: pickEnSafe(String(dbRes.eyebrow || '').replace(/Bậc/gi, 'Level'), 'Oxford / IELTS') as any,
          definitions: [
            {
              meaningVi: firstEntry.definition || '',
              meaningEn: language === 'vi' ? rawPos : cleanEnPos,
              exampleEn: Array.isArray(firstEntry.examples) && firstEntry.examples[0] ? firstEntry.examples[0] : '',
              exampleVi: ''
            }
          ],
          collocations: [],
          synonyms: []
        };
        setResult(mapped);
        setSourceLabel(isPostgres ? 'Oxford & IELTS DB' : 'Dictionary API');
        setLoading(false);
        return;
      }
    } catch {}

    // 2. Check curated local dictionary
    if (LOCAL_DICTIONARY[clean]) {
      setResult(LOCAL_DICTIONARY[clean]);
      setSourceLabel('Curated Lexicon');
      setLoading(false);
      return;
    }

    // 3. Fallback online dictionary
    const online = await lookupWordOnline(clean);
    if (online) {
      setResult(online);
      setSourceLabel('Online Dictionary');
    } else {
      setResult(null);
      setNotFound(true);
    }
    setLoading(false);
  };

  if (!isDictionaryOpen) return null;

  const isSaved = result && customDecks.some((w) => w.word.toLowerCase() === result.word.toLowerCase());

  const handleSaveToDeck = () => {
    if (!result) return;
    const wordCard: FlashcardWord = {
      id: 'dict-' + Date.now(),
      word: result.word,
      phonetic: result.phonetic,
      partOfSpeech: (result.partOfSpeech.split(' ')[0] as any) || 'phrase',
      level: 'B1',
      definitionEn: result.definitions[0]?.meaningEn || '',
      definitionVi: result.definitions[0]?.meaningVi || '',
      exampleEn: result.definitions[0]?.exampleEn || '',
      exampleVi: result.definitions[0]?.exampleVi || '',
      collocations: result.collocations
    };
    saveWordToDeck(wordCard);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={closeDictionary}
    >
      <div
        className="card-editorial max-w-xl w-full p-6 shadow-2xl space-y-5 max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-editorial-sand dark:border-editorial-sandDark pb-3.5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-accent-50 dark:bg-accent-500/15 text-accent-600 dark:text-accent-400 flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-heading text-base sm:text-lg font-bold text-editorial-ink dark:text-white">
                {language === 'vi' ? 'Từ điển Tra cứu Nhanh' : 'Bilingual Dictionary'}
              </h3>
              <p className="text-xs text-editorial-inkMuted">
                {language === 'vi' ? 'Phiên âm IPA · Nghĩa tiếng Việt · Câu ví dụ' : 'IPA · Meaning · Examples'}
              </p>
            </div>
          </div>

          <button
            onClick={closeDictionary}
            className="icon-visible p-1.5 rounded-xl text-editorial-inkMuted hover:text-editorial-ink dark:hover:text-white transition-colors"
            aria-label={language === 'vi' ? 'Đóng từ điển' : 'Close dictionary'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch(query)}
            placeholder={language === 'vi' ? 'Nhập từ tiếng Anh để tra cứu...' : 'Type English word to lookup...'}
            className="w-full pl-9 pr-24 py-2.5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark text-editorial-ink dark:text-white text-sm focus:outline-none focus:border-accent-500"
          />
          <Search className="w-4 h-4 text-editorial-inkMuted absolute left-3 top-1/2 -translate-y-1/2" />
          <button
            onClick={() => handleSearch(query)}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3.5 py-1.5 rounded-lg bg-accent-500 hover:bg-accent-600 text-white font-semibold text-xs transition-colors"
          >
            {language === 'vi' ? 'Tra từ' : 'Search'}
          </button>
        </div>

        {/* Word Result View */}
        {loading ? (
          <div className="text-center py-10 space-y-2">
            <div className="w-5 h-5 mx-auto border-2 border-accent-500 border-t-transparent rounded-full animate-spin" />
            <div className="text-xs text-editorial-inkMuted">
              {language === 'vi' ? 'Đang tra cứu...' : 'Searching dictionary...'}
            </div>
          </div>
        ) : notFound ? (
          <div className="text-center py-10 text-editorial-inkMuted space-y-1">
            <div className="font-bold text-sm text-editorial-ink dark:text-white">
              {language === 'vi' ? `Không tìm thấy từ "${query}"` : `No entry found for "${query}"`}
            </div>
            <p className="text-xs">
              {language === 'vi' ? 'Hãy kiểm tra lại chính tả hoặc thử dạng từ gốc.' : 'Check spelling or try the base word form.'}
            </p>
          </div>
        ) : result ? (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-editorial-sand dark:border-editorial-sandDark pb-3.5">
              <div className="space-y-1">
                <div className="flex items-baseline gap-2 flex-wrap">
                  <h2 className="font-heading text-2xl font-bold text-editorial-ink dark:text-white">
                    {result.word}
                  </h2>
                  <span className="text-xs font-medium text-accent-600 dark:text-accent-400">
                    {result.level || 'B1'} · {result.partOfSpeech}
                  </span>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  {result.phonetic && (
                    <span className="ipa-badge">{result.phonetic}</span>
                  )}
                  <button
                    onClick={() => playWordAudio(result.word)}
                    className="px-3 py-1 rounded-xl bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark text-xs font-semibold text-editorial-ink dark:text-slate-200 hover:border-accent-500 inline-flex items-center gap-1.5"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-accent-500" />
                    <span>{language === 'vi' ? 'Nghe phát âm' : 'Listen'}</span>
                  </button>
                  {sourceLabel && (
                    <span className="text-[11px] text-editorial-inkMuted">{sourceLabel}</span>
                  )}
                </div>
              </div>

              <button
                onClick={handleSaveToDeck}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors shrink-0 ${
                  isSaved
                    ? 'bg-growth-50 text-growth-600 dark:bg-growth-500/15 dark:text-growth-400 border border-growth-500/30'
                    : 'border border-editorial-sand dark:border-editorial-sandDark text-editorial-ink dark:text-slate-200 hover:border-accent-500'
                }`}
              >
                {isSaved ? <Check className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                <span>{isSaved ? (language === 'vi' ? 'Đã lưu' : 'Saved') : (language === 'vi' ? 'Lưu sổ từ' : 'Save')}</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {result.definitions.map((def, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark space-y-1.5 text-sm"
                >
                  <div className="font-bold text-editorial-ink dark:text-white">
                    {language === 'vi' ? (def.meaningVi || def.meaningEn) : def.meaningEn}
                  </div>
                  {language === 'vi' && def.meaningEn && def.meaningEn !== def.meaningVi && (
                    <div className="text-xs text-editorial-inkMuted">
                      {def.meaningEn}
                    </div>
                  )}

                  {def.exampleEn && (
                    <div className="pt-2 border-t border-editorial-sand/60 dark:border-editorial-sandDark/60 mt-2 space-y-0.5 text-xs sm:text-sm">
                      <div className="italic text-editorial-ink dark:text-slate-200">
                        "{def.exampleEn}"
                      </div>
                      {def.exampleVi && language === 'vi' && (
                        <div className="text-editorial-inkMuted text-xs">{def.exampleVi}</div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {result.collocations && result.collocations.length > 0 && (
              <div className="text-xs text-editorial-inkMuted pt-1">
                <strong className="text-editorial-ink dark:text-white mr-1.5">
                  {language === 'vi' ? 'Cụm hay đi kèm:' : 'Collocations:'}
                </strong>
                {result.collocations.join(' · ')}
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
};
