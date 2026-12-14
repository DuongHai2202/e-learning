'use client';

import React, { useState } from 'react';
import { useLearning } from '../../context/LearningContext';
import { PLANT_STAGES } from '../../data/plantLevels';
import {
  Flame,
  Trophy,
  Sparkles,
  BookOpen,
  Search,
  CheckCircle2,
  Circle,
  ArrowRight,
  Target,
  Award
} from 'lucide-react';

export const LearnerCompanionSidebar: React.FC = () => {
  const {
    userProfile,
    xp,
    streak,
    currentPlant,
    nextPlant,
    xpToNextStage,
    language,
    completedLessons,
    openDictionary
  } = useLearning();

  const [dictInput, setDictInput] = useState('');

  const prevRequired = currentPlant.requiredXp;
  const targetRequired = nextPlant ? nextPlant.requiredXp : prevRequired + 2000;
  const progressPercent = Math.min(
    100,
    Math.max(0, Math.round(((xp - prevRequired) / (targetRequired - prevRequired)) * 100))
  );

  const handleQuickLookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (dictInput.trim()) {
      openDictionary(dictInput.trim());
      setDictInput('');
    }
  };

  return (
    <aside className="space-y-5 sticky top-20">

      {/* 1. User Profile & Goal Card */}
      <div className="academic-card rounded-3xl p-5 relative overflow-hidden">
        <div className="flex items-center gap-3.5">
          <div className="relative">
            <img
              src={userProfile.avatarUrl}
              alt={userProfile.name}
              className="w-12 h-12 rounded-2xl object-cover border-2 border-white dark:border-midnight-800 shadow-soft-sm"
            />
            <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white dark:border-midnight-900" />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white font-reading truncate">
              {userProfile.name}
            </h3>
            <p className="text-[11px] text-slate-400 truncate">
              {userProfile.email}
            </p>
            <div className="inline-flex items-center gap-1.5 mt-1 text-[10px] font-bold text-oxford-700 dark:text-oxford-300 font-mono">
              <span>BẬC A1 BREAKTHROUGH</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Streak Flame Card with Warm Champagne Gold Tone */}
      <div className="academic-card rounded-3xl p-5 border-l-4 border-l-amber-500 bg-gradient-to-br from-white via-white to-amber-50/20 dark:from-midnight-900 dark:via-midnight-900 dark:to-amber-950/20">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Flame className="w-4 h-4 fill-current animate-bounce" style={{ animationDuration: '2.5s' }} />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white font-reading">
                {streak} {language === 'vi' ? 'ngày liên tiếp' : 'Days Streak'}
              </div>
              <div className="text-[10px] text-slate-400">
                {language === 'vi' ? 'Chuỗi học tập đều đặn' : 'Daily study rhythm'}
              </div>
            </div>
          </div>

            <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full font-mono">
            ACTIVE
          </span>
        </div>

        <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed mt-2">
          {language === 'vi'
            ? 'Tuyệt vời! Hoàn thành thêm 1 bài hôm nay để nâng chuỗi lên ngày thứ 5.'
            : 'Complete 1 lesson today to extend your streak to day 5!'}
        </p>
      </div>

      {/* 3. Vườn Tri Thức (Knowledge Tree) - Living Organic Growth */}
      <div className="academic-card rounded-3xl p-5 space-y-3.5 bg-gradient-to-br from-white via-white to-emerald-50/20 dark:from-midnight-900 dark:via-midnight-900 dark:to-emerald-950/20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="text-[11px] font-bold tracking-wide p-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300">
              {language === 'vi' ? `Giai đoạn ${currentPlant.id}` : `Stage ${currentPlant.id}`}
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                {language === 'vi' ? `Chặng ${currentPlant.id} / 6 • Cây Tri Thức` : `Stage ${currentPlant.id}/6 • Knowledge Tree`}
              </div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white font-reading">
                {language === 'vi' ? currentPlant.nameVi : currentPlant.nameEn}
              </h4>
            </div>
          </div>

          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 font-mono">
            {progressPercent}%
          </span>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1.5">
          <div className="w-full h-2.5 bg-slate-100 dark:bg-midnight-950 rounded-full overflow-hidden p-0.5 border border-slate-200/50 dark:border-midnight-800">
            <div
              className="h-full bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-400 rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono">
            <span>{xp} XP</span>
            <span>
              {nextPlant ? `${nextPlant.requiredXp} XP (${language === 'vi' ? nextPlant.nameVi : nextPlant.nameEn})` : 'MAX'}
            </span>
          </div>
        </div>

        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed border-t border-slate-100 dark:border-midnight-800/80 pt-2.5">
          {language === 'vi' ? currentPlant.descriptionVi : currentPlant.descriptionEn}
        </p>
      </div>

      {/* 4. Daily Study Quest / Checklist */}
      <div className="academic-card rounded-3xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white font-reading">
            <Target className="w-4 h-4 text-oxford-600 dark:text-oxford-400" />
            <span>{language === 'vi' ? 'Mục tiêu hôm nay' : 'Daily Quests'}</span>
          </div>
          <span className="text-[11px] font-mono text-slate-400 font-bold">1 / 3</span>
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50/70 dark:bg-midnight-950/60 text-slate-700 dark:text-slate-300">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span className="line-through text-slate-400">
              {language === 'vi' ? 'Hoàn thành 1 bài ngữ pháp (1/1)' : 'Complete 1 lesson (1/1)'}
            </span>
          </div>

          <div className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50/70 dark:bg-midnight-950/60 text-slate-700 dark:text-slate-300">
            <Circle className="w-4 h-4 text-slate-400 shrink-0" />
            <span>
              {language === 'vi' ? 'Ôn tập 10 thẻ từ vựng (4/10)' : 'Review 10 flashcards (4/10)'}
            </span>
          </div>

          <div className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50/70 dark:bg-midnight-950/60 text-slate-700 dark:text-slate-300">
            <Circle className="w-4 h-4 text-slate-400 shrink-0" />
            <span>
              {language === 'vi' ? 'Luyện nói 1 chủ đề (0/1)' : 'Practice one speaking topic (0/1)'}
            </span>
          </div>
        </div>
      </div>

      {/* 5. Quick In-Sidebar Dictionary Search */}
      <div className="academic-card rounded-3xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white font-reading">
          <BookOpen className="w-4 h-4 text-oxford-600 dark:text-oxford-400" />
          <span>{language === 'vi' ? 'Tra từ điển nhanh' : 'Quick Dictionary'}</span>
        </div>

        <form onSubmit={handleQuickLookup} className="relative">
          <input
            type="text"
            value={dictInput}
            onChange={(e) => setDictInput(e.target.value)}
            placeholder={language === 'vi' ? 'Nhập từ tiếng Anh...' : 'Type English word...'}
            className="w-full pl-3.5 pr-8 py-2 rounded-xl border border-slate-200 dark:border-midnight-800 bg-slate-50 dark:bg-midnight-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-oxford-500"
          />
          <button
            type="submit"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-oxford-600 transition-colors"
          >
            <Search className="w-3.5 h-3.5" />
          </button>
        </form>
        <p className="text-[10px] text-slate-400 leading-tight">
          {language === 'vi' ? 'Bạn cũng có thể bôi đen bất kỳ từ vựng nào trên trang để tra cứu tức thì.' : 'Double click any word on screen to lookup.'}
        </p>
      </div>

    </aside>
  );
};

