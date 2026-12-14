'use client';

import React from 'react';
import { IELTS_TOPICS } from '../../data/ieltsTopics';
import { useLearning } from '../../context/LearningContext';
import { Globe, Cpu, GraduationCap, Users, HeartPulse, TrendingUp, BookOpen, ArrowRight } from 'lucide-react';

const iconMap: Record<string, any> = {
  Globe,
  Cpu,
  GraduationCap,
  Users,
  HeartPulse,
  TrendingUp,
};

export const TopicSelector: React.FC = () => {
  const { language, setActiveTab } = useLearning();

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="rounded-xl border border-editorial-sand/90 bg-white p-6 shadow-editorial dark:border-editorial-sandDark dark:bg-editorial-darkSoft sm:p-8">
        <div className="max-w-3xl space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-oxford-200/60 bg-oxford-50 px-3 py-1 text-xs font-semibold text-oxford-700 dark:border-midnight-700 dark:bg-midnight-800 dark:text-oxford-300">
            <BookOpen className="w-3.5 h-3.5 text-oxford-600" />
            <span>{language === 'vi' ? 'Tuyển Tập Từ Vựng Học Thuật • 25 Chủ Đề Trọng Tâm' : 'Academic Lexicon • 25 Core Topics'}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white font-reading">
            {language === 'vi' ? 'Hệ Thống Từ Vựng Chuyên Sâu IELTS & Oxford' : 'IELTS & Oxford Topic Vocabulary'}
          </h1>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
            {language === 'vi'
              ? 'Tất cả các bộ từ đều đi kèm phiên âm chuẩn quốc tế IPA, bản dịch ngữ nghĩa chính xác, cụm từ hay dùng (collocations) và câu ví dụ văn cảnh thực tế.'
              : 'Every vocabulary card comes with standard IPA transcriptions, precise translations, high-frequency collocations, and authentic context sentences.'}
          </p>
        </div>
      </div>

      {/* Grid of Topics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {IELTS_TOPICS.map((topic, idx) => {
          const Icon = iconMap[topic.iconName] || BookOpen;
          return (
            <div
              key={topic.id}
              onClick={() => setActiveTab('flashcards')}
              className="group flex cursor-pointer flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-6 shadow-soft transition-all duration-200 hover:border-oxford-500 hover:shadow-soft-lg dark:border-midnight-800 dark:bg-midnight-900 dark:hover:border-oxford-500"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-oxford-100 bg-oxford-50 text-oxford-600 transition-colors group-hover:bg-oxford-100 dark:border-midnight-800 dark:bg-midnight-950 dark:text-oxford-400">
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-midnight-950 px-2.5 py-1 rounded-xl">
                    {topic.cardCount} {language === 'vi' ? 'từ' : 'words'}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1 group-hover:text-oxford-600 transition-colors font-reading">
                  {language === 'en' ? topic.nameEn : topic.nameVi}
                </h3>
                <p className="text-xs text-slate-400 mb-3">
                  {language === 'en' ? topic.nameVi : topic.nameEn}
                </p>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3 mb-4">
                  {language === 'vi' ? topic.descriptionVi : topic.descriptionEn}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-midnight-800/80 flex items-center justify-between text-xs font-bold text-oxford-600 dark:text-oxford-400">
                <span>{language === 'vi' ? 'Luyện tập bộ thẻ này' : 'Practice this set'}</span>
                <div className="w-7 h-7 rounded-xl bg-oxford-50 dark:bg-midnight-800 flex items-center justify-center group-hover:bg-oxford-600 group-hover:text-white transition-colors">
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
