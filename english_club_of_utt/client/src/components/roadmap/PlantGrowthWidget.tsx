'use client';

import React from 'react';
import { useLearning } from '../../context/LearningContext';
import { PLANT_STAGES } from '../../data/plantLevels';
import { Trophy, Sparkles, Check, ArrowRight } from 'lucide-react';

export const PlantGrowthWidget: React.FC = () => {
  const { xp, currentPlant, nextPlant, xpToNextStage, language, streak } = useLearning();

  const prevRequired = currentPlant.requiredXp;
  const targetRequired = nextPlant ? nextPlant.requiredXp : prevRequired + 2000;
  const progressPercent = Math.min(
    100,
    Math.max(0, Math.round(((xp - prevRequired) / (targetRequired - prevRequired)) * 100))
  );

  return (
    <div className="bg-gradient-to-b from-white to-slate-50/50 dark:from-midnight-900 dark:to-midnight-950 border border-slate-200/90 dark:border-midnight-800 rounded-3xl p-6 sm:p-7 shadow-soft transition-all">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">

        {/* Left: Plant Icon & Info */}
        <div className="flex items-center gap-5">
          <div className="relative">
            <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-emerald-500/15 via-teal-500/10 to-transparent border border-emerald-500/25 dark:border-emerald-500/30 flex items-center justify-center text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-300 shadow-sm shrink-0 text-center px-2">
              {language === 'vi' ? `Giai đoạn ${currentPlant.id}` : `Stage ${currentPlant.id}`}
            </div>
            <div className="absolute -bottom-1.5 -right-1.5 bg-emerald-600 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full shadow-xs">
              Lv.{currentPlant.id}
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                {language === 'vi' ? 'Vườn tri thức cá nhân' : 'Personal Knowledge Tree'}
              </span>
              <span className="text-slate-300 dark:text-slate-600">•</span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                {language === 'vi' ? `Chặng ${currentPlant.id} / 6` : `Stage ${currentPlant.id} of 6`}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white font-reading flex items-center gap-2">
              <span>{language === 'vi' ? currentPlant.nameVi : currentPlant.nameEn}</span>
            </h2>

            <p className="text-xs text-slate-600 dark:text-slate-300 max-w-lg leading-relaxed">
              {language === 'vi' ? currentPlant.descriptionVi : currentPlant.descriptionEn}
            </p>
          </div>
        </div>

        {/* Right: Progress bar & Target */}
        <div className="w-full lg:w-80 space-y-2.5 p-4 rounded-2xl bg-white/80 dark:bg-midnight-900/80 border border-slate-200/70 dark:border-midnight-800 shadow-xs">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {language === 'vi' ? 'Tiến độ lên chặng kế tiếp' : 'Growth to Next Stage'}
            </span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono text-sm">
              {progressPercent}%
            </span>
          </div>

          <div className="w-full h-3 bg-slate-100 dark:bg-midnight-950 rounded-full overflow-hidden p-0.5 border border-slate-200/50 dark:border-midnight-800">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-400 rounded-full transition-all duration-700 shadow-xs"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {nextPlant ? (
            <div className="flex items-center justify-between text-[11px] pt-0.5">
              <span className="text-slate-500 dark:text-slate-400">
                {language === 'vi'
                  ? `Cần thêm ${xpToNextStage.toLocaleString()} XP`
                  : `${xpToNextStage.toLocaleString()} XP left`}
              </span>
              <span className="font-bold text-oxford-600 dark:text-oxford-400 flex items-center gap-1">
                <span>{language === 'vi' ? `Mục tiêu: ${nextPlant.nameVi}` : `Next: ${nextPlant.nameEn}`}</span>
                <ArrowRight className="w-3 h-3" />
              </span>
            </div>
          ) : (
            <div className="text-xs font-bold text-amber-500 flex items-center gap-1.5 pt-0.5">
              <Trophy className="w-4 h-4" />
              <span>{language === 'vi' ? 'Đã đạt cấp độ tối đa!' : 'Maximum Level Mastered!'}</span>
            </div>
          )}
        </div>

      </div>

      {/* 6 Step Interactive Milestones Road */}
      <div className="mt-6 pt-5 border-t border-slate-200/70 dark:border-midnight-800/80">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
          {PLANT_STAGES.map((stg) => {
            const isReached = xp >= stg.requiredXp;
            const isCurrent = currentPlant.id === stg.id;
            return (
              <div
                key={stg.id}
                className={`p-3 rounded-2xl border text-center transition-all ${
                  isCurrent
                    ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-100 shadow-xs ring-2 ring-emerald-500/20'
                    : isReached
                    ? 'border-slate-200/80 dark:border-midnight-800 bg-white dark:bg-midnight-900 text-slate-800 dark:text-slate-200'
                    : 'border-slate-200/40 dark:border-midnight-800/40 bg-slate-50/40 dark:bg-midnight-950/40 text-slate-400 opacity-60'
                }`}
              >
                <div className="flex items-center justify-center gap-1 mb-1">
                  <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300">{String(stg.id).padStart(2, '0')}</span>
                  {isReached && !isCurrent && (
                    <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400">Đã đạt</span>
                  )}
                </div>
                <div className="text-xs font-bold truncate">
                  {language === 'vi' ? stg.nameVi : stg.nameEn}
                </div>
                <div className={`text-[10px] font-mono mt-0.5 ${isCurrent ? 'text-emerald-700 dark:text-emerald-400 font-bold' : 'text-slate-400'}`}>
                  {stg.requiredXp} XP
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
