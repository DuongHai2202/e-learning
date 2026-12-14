'use client';

import React, { useState, useMemo } from 'react';
import { useLearning } from '../../context/LearningContext';
import { FlashcardWord } from '../../types';
import { FlashcardStudy } from './FlashcardStudy';
import { lookupDictionary } from '../../lib/api';
import { speakEnglish } from '../../utils/speech';
import {
  Plus,
  Trash2,
  Download,
  Bookmark,
  BookOpen,
  Volume2,
  X,
  Search,
  Sparkles
} from 'lucide-react';

export const CustomDeckManager: React.FC = () => {
  const {
    customDecks,
    removeWordFromDeck,
    saveWordToDeck,
    openDictionary,
    language,
    preferredAccent,
    preferredSpeechRate,
    preferredNeuralVoice,
    showToast
  } = useLearning();

  const [isStudyingDeck, setIsStudyingDeck] = useState<boolean>(false);
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [levelFilter, setLevelFilter] = useState<'all' | 'A1-A2' | 'B1-B2' | 'C1-C2'>('all');

  // Form states
  const [newWord, setNewWord] = useState('');
  const [newPhonetic, setNewPhonetic] = useState('');
  const [newLevel, setNewLevel] = useState<'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'>('B1');
  const [newDefVi, setNewDefVi] = useState('');
  const [newDefEn, setNewDefEn] = useState('');
  const [newExampleEn, setNewExampleEn] = useState('');
  const [isAutoFilling, setIsAutoFilling] = useState<boolean>(false);

  const filteredDecks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customDecks.filter((item) => {
      if (levelFilter === 'A1-A2' && item.level !== 'A1' && item.level !== 'A2') return false;
      if (levelFilter === 'B1-B2' && item.level !== 'B1' && item.level !== 'B2') return false;
      if (levelFilter === 'C1-C2' && item.level !== 'C1' && item.level !== 'C2') return false;
      if (!q) return true;
      return (
        item.word.toLowerCase().includes(q) ||
        (item.definitionVi || '').toLowerCase().includes(q) ||
        (item.definitionEn || '').toLowerCase().includes(q)
      );
    });
  }, [customDecks, searchQuery, levelFilter]);

  const handleAutoFillFromDict = async () => {
    const clean = newWord.trim().toLowerCase().replace(/^[^a-zA-Z]+|[^a-zA-Z]+$/g, '');
    if (!clean) return;
    setIsAutoFilling(true);
    try {
      const res = await lookupDictionary(clean);
      if (res && Array.isArray(res.entries) && res.entries.length > 0 && res.entries[0]?.definition) {
        const entry = res.entries[0];
        setNewPhonetic(res.phonetic || '');
        setNewDefVi(entry.definition || '');
        setNewDefEn(entry.partOfSpeech || res.topic || '');
        if (Array.isArray(entry.examples) && entry.examples[0]) {
          setNewExampleEn(entry.examples[0]);
        }
        const rawEyebrow = String(res.eyebrow || '').toUpperCase();
        const foundLv = (['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const).find((lv) => rawEyebrow.includes(lv));
        if (foundLv) setNewLevel(foundLv);
        showToast(
          language === 'vi'
            ? `Đã tự điền dữ liệu chuẩn cho "${res.word || clean}" từ từ điển!`
            : `Auto-filled "${res.word || clean}" from dictionary!`,
          'success'
        );
      } else {
        showToast(
          language === 'vi'
            ? `Chưa tìm thấy từ "${clean}" trong kho từ điển — bạn có thể tự nhập nghĩa bên dưới.`
            : `Word "${clean}" not found in dictionary — please enter details manually.`,
          'warning'
        );
      }
    } finally {
      setIsAutoFilling(false);
    }
  };

  const handleAddWord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWord.trim() || !newDefVi.trim()) return;

    const wordItem: FlashcardWord = {
      id: 'custom-' + Date.now(),
      word: newWord.trim(),
      phonetic: newPhonetic.trim() || '/.../',
      partOfSpeech: 'phrase',
      level: newLevel,
      definitionVi: newDefVi.trim(),
      definitionEn: newDefEn.trim() || newDefVi.trim(),
      exampleEn: newExampleEn.trim() || `I am actively using "${newWord.trim()}" in conversation.`,
      exampleVi: ''
    };

    saveWordToDeck(wordItem);
    showToast(
      language === 'vi' ? `Đã lưu "${wordItem.word}" vào Sổ từ!` : `Saved "${wordItem.word}" to Wordbook!`,
      'success'
    );
    setNewWord('');
    setNewPhonetic('');
    setNewDefVi('');
    setNewDefEn('');
    setNewExampleEn('');
    setNewLevel('B1');
    setShowAddModal(false);
  };

  const handleExportCSV = () => {
    const header = 'Word,Phonetic,Level,Vietnamese Meaning,Example\n';
    const esc = (v: string) => `"${String(v || '').replace(/"/g, '""')}"`;
    const rows = customDecks
      .map((w) => [esc(w.word), esc(w.phonetic), esc(w.level), esc(w.definitionVi), esc(w.exampleEn)].join(','))
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vivid_english_wordbook.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(language === 'vi' ? 'Đã xuất Sổ từ ra file CSV!' : 'Exported Wordbook as CSV!', 'success');
  };

  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(customDecks, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', 'vivid_english_wordbook.json');
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast(language === 'vi' ? 'Đã xuất Sổ từ ra file JSON!' : 'Exported Wordbook as JSON!', 'success');
  };

  if (isStudyingDeck && customDecks.length > 0) {
    return (
      <div className="space-y-4">
        <button
          onClick={() => setIsStudyingDeck(false)}
          className="text-xs font-semibold text-editorial-inkMuted hover:text-accent-600 flex items-center gap-1.5 transition-colors"
        >
          ← {language === 'vi' ? 'Quay lại danh sách sổ từ' : 'Back to Wordbook'}
        </button>
        <FlashcardStudy customWords={filteredDecks.length > 0 ? filteredDecks : customDecks} />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header & Actions */}
      <div className="border-b border-editorial-sand dark:border-editorial-sandDark pb-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-accent-600 dark:text-accent-400">
              {language === 'vi' ? 'Sổ từ cá nhân' : 'Personal Wordbook'}
            </div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-editorial-ink dark:text-white">
              {language === 'vi' ? 'Từ vựng đã lưu' : 'Saved Vocabulary Collection'}
            </h1>
            <p className="text-sm text-editorial-inkMuted dark:text-slate-400">
              {customDecks.length}{' '}
              {language === 'vi' ? 'từ đã lưu — chạm bất kỳ từ nào để tra chi tiết hoặc ôn thẻ nhớ.' : 'words saved — tap any word to inspect or study.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {customDecks.length > 0 && (
              <>
                <button
                  onClick={() => setIsStudyingDeck(true)}
                  className="px-4 py-2.5 rounded-xl bg-accent-500 hover:bg-accent-600 text-white font-semibold text-sm flex items-center gap-2 transition-colors"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>{language === 'vi' ? 'Ôn tập ngay' : 'Study Now'}</span>
                </button>

                <button
                  onClick={handleExportCSV}
                  className="px-3 py-2.5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-darkSoft text-xs font-semibold text-editorial-inkMuted hover:text-editorial-ink dark:hover:text-white inline-flex items-center gap-1.5 transition-colors"
                  title={language === 'vi' ? 'Xuất Excel / Anki CSV' : 'Export CSV'}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV</span>
                </button>

                <button
                  onClick={handleExportJSON}
                  className="px-3 py-2.5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-darkSoft text-xs font-semibold text-editorial-inkMuted hover:text-editorial-ink dark:hover:text-white inline-flex items-center gap-1.5 transition-colors"
                  title={language === 'vi' ? 'Xuất file JSON' : 'Export JSON'}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>JSON</span>
                </button>
              </>
            )}

            <button
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2.5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-darkSoft hover:border-accent-500 text-editorial-ink dark:text-white font-semibold text-sm flex items-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{language === 'vi' ? 'Thêm từ mới' : 'Add Word'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Search & Level Filter Bar */}
      {customDecks.length > 0 && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-editorial-inkMuted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={language === 'vi' ? 'Tìm từ tiếng Anh hoặc nghĩa tiếng Việt...' : 'Search words or meanings...'}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-darkSoft text-xs text-editorial-ink dark:text-white focus:outline-none focus:border-accent-500"
            />
          </div>

          <div className="flex items-center gap-1.5 text-xs font-semibold">
            {(['all', 'A1-A2', 'B1-B2', 'C1-C2'] as const).map((lv) => (
              <button
                key={lv}
                onClick={() => setLevelFilter(lv)}
                className={`px-3 py-1.5 rounded-lg border transition-colors ${levelFilter === lv
                  ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink border-transparent'
                  : 'bg-white dark:bg-editorial-darkSoft border-editorial-sand dark:border-editorial-sandDark text-editorial-inkMuted hover:border-accent-500'
                  }`}
              >
                {lv === 'all' ? (language === 'vi' ? 'Tất cả' : 'All') : lv}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Word list */}
      {customDecks.length === 0 ? (
        <div className="card-editorial text-center py-16 border-dashed p-8">
          <div className="w-12 h-12 mx-auto rounded-xl border border-editorial-sand dark:border-editorial-sandDark flex items-center justify-center text-accent-500 mb-3 bg-editorial-cream dark:bg-editorial-dark">
            <Bookmark className="w-6 h-6" />
          </div>
          <h3 className="font-heading text-lg font-bold text-editorial-ink dark:text-white">
            {language === 'vi' ? 'Sổ từ hiện đang trống' : 'Your wordbook is empty'}
          </h3>
          <p className="text-sm text-editorial-inkMuted dark:text-slate-400 max-w-sm mx-auto mt-1.5 mb-5">
            {language === 'vi'
              ? 'Bấm nút Lưu ở bất kỳ thẻ từ nào, bôi đen từ vựng để tra, hoặc tự thêm từ mới có tự điền từ điển.'
              : 'Bookmark any flashcard word, highlight any text, or add a word with automatic dictionary fill.'}
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-5 py-2.5 rounded-xl bg-accent-500 hover:bg-accent-600 text-white font-semibold text-sm transition-colors"
          >
            + {language === 'vi' ? 'Thêm từ đầu tiên' : 'Add first word'}
          </button>
        </div>
      ) : filteredDecks.length === 0 ? (
        <div className="card-editorial p-10 text-center text-xs text-editorial-inkMuted">
          {language === 'vi' ? 'Không có từ nào khớp bộ lọc tìm kiếm.' : 'No saved words match your filter.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredDecks.map((item) => (
            <div
              key={item.id}
              className="card-editorial p-4 sm:p-5 flex items-center justify-between gap-3 hover:border-accent-500/50"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => openDictionary(item.word)}
                    className="font-heading font-bold text-editorial-ink dark:text-white text-base hover:text-accent-600 transition-colors text-left"
                    title={language === 'vi' ? 'Bấm để tra chi tiết từ điển' : 'Look up details'}
                  >
                    {item.word}
                  </button>
                  {item.level && (
                    <span className="px-1.5 py-0.5 rounded bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark text-[10px] font-bold text-editorial-inkMuted">
                      {item.level}
                    </span>
                  )}
                  {item.phonetic && item.phonetic !== '/.../' && (
                    <span className="ipa-badge">{item.phonetic}</span>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      speakEnglish(item.word, preferredAccent, preferredSpeechRate, {
                        neuralVoice: preferredNeuralVoice
                      })
                    }
                    className="p-1.5 rounded-lg bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark text-editorial-inkMuted hover:text-accent-600 transition-colors"
                    title={language === 'vi' ? 'Nghe phát âm' : 'Listen'}
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="text-sm text-editorial-ink dark:text-slate-200 truncate">
                  {language === 'vi' ? item.definitionVi : item.definitionEn || item.definitionVi}
                </div>
                {item.exampleEn && (
                  <div className="text-xs text-editorial-inkMuted truncate italic">
                    "{item.exampleEn}"
                  </div>
                )}
              </div>

              <button
                onClick={() => {
                  removeWordFromDeck(item.id);
                  showToast(
                    language === 'vi' ? `Đã xóa "${item.word}" khỏi Sổ từ.` : `Removed "${item.word}".`,
                    'info'
                  );
                }}
                className="p-2 rounded-xl text-editorial-inkMuted hover:text-pitfall-600 hover:bg-pitfall-50 dark:hover:bg-pitfall-500/15 transition-colors shrink-0"
                title={language === 'vi' ? 'Xóa từ khỏi sổ từ' : 'Remove from wordbook'}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Add Word Modal (Warm Editorial + Dictionary Auto-Fill) */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-editorial-ink/50 dark:bg-black/75 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="card-editorial max-w-md w-full p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-editorial-sand dark:border-editorial-sandDark">
              <h3 className="font-heading text-base font-bold text-editorial-ink dark:text-white">
                {language === 'vi' ? 'Thêm từ mới vào Sổ từ' : 'Add New Word to Wordbook'}
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="icon-visible p-1.5 rounded-lg text-editorial-inkMuted hover:text-editorial-ink dark:hover:text-white"
                aria-label={language === 'vi' ? 'Đóng thêm từ' : 'Close add word'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddWord} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-editorial-inkMuted mb-1">
                  {language === 'vi' ? 'Từ tiếng Anh *' : 'English Word *'}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={newWord}
                    onChange={(e) => setNewWord(e.target.value)}
                    placeholder="e.g. resilience"
                    className="flex-1 px-3 py-2 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark text-editorial-ink dark:text-white text-xs focus:outline-none focus:border-accent-500"
                  />
                  <button
                    type="button"
                    disabled={!newWord.trim() || isAutoFilling}
                    onClick={handleAutoFillFromDict}
                    className="px-3 py-2 rounded-xl bg-accent-50 dark:bg-accent-500/15 border border-accent-500/30 text-accent-600 dark:text-accent-300 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40 shrink-0"
                    title={language === 'vi' ? 'Tra tự động IPA, nghĩa tiếng Việt & ví dụ từ kho 9.922 từ' : 'Auto-fill from Oxford & IELTS dictionary'}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{isAutoFilling ? '...' : (language === 'vi' ? 'Tự điền' : 'Auto-fill')}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-editorial-inkMuted mb-1">
                    {language === 'vi' ? 'Phiên âm IPA' : 'Phonetic IPA'}
                  </label>
                  <input
                    type="text"
                    value={newPhonetic}
                    onChange={(e) => setNewPhonetic(e.target.value)}
                    placeholder="/rɪˈzɪl.jəns/"
                    className="w-full px-3 py-2 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark text-editorial-ink dark:text-white text-xs font-mono focus:outline-none focus:border-accent-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-editorial-inkMuted mb-1">
                    {language === 'vi' ? 'Trình độ' : 'Level'}
                  </label>
                  <select
                    value={newLevel}
                    onChange={(e) => setNewLevel(e.target.value as any)}
                    className="w-full px-2.5 py-2 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark text-editorial-ink dark:text-white text-xs focus:outline-none focus:border-accent-500"
                  >
                    {(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const).map((lv) => (
                      <option key={lv} value={lv}>{lv}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-editorial-inkMuted mb-1">
                  {language === 'vi' ? 'Nghĩa tiếng Việt *' : 'Vietnamese Meaning *'}
                </label>
                <input
                  type="text"
                  required
                  value={newDefVi}
                  onChange={(e) => setNewDefVi(e.target.value)}
                  placeholder={language === 'vi' ? 'vd: khả năng phục hồi nhanh, sức bền' : 'capacity to recover quickly'}
                  className="w-full px-3 py-2 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark text-editorial-ink dark:text-white text-xs focus:outline-none focus:border-accent-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-editorial-inkMuted mb-1">
                  {language === 'vi' ? 'Câu ví dụ tiếng Anh' : 'English Example'}
                </label>
                <input
                  type="text"
                  value={newExampleEn}
                  onChange={(e) => setNewExampleEn(e.target.value)}
                  placeholder="e.g. She showed remarkable resilience."
                  className="w-full px-3 py-2 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark text-editorial-ink dark:text-white text-xs focus:outline-none focus:border-accent-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-editorial-sand dark:border-editorial-sandDark">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl border border-editorial-sand dark:border-editorial-sandDark text-xs font-semibold text-editorial-inkMuted hover:text-editorial-ink"
                >
                  {language === 'vi' ? 'Hủy' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-accent-500 hover:bg-accent-600 text-white text-xs font-semibold transition-colors"
                >
                  {language === 'vi' ? 'Lưu từ' : 'Save Word'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
