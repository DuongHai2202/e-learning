import React from 'react';

type Language = 'vi' | 'en';

interface ContentIntroProps {
  language: Language;
  eyebrow: { vi: string; en: string };
  title: { vi: string; en: string };
  description: { vi: string; en: string };
  meta?: React.ReactNode;
  accent?: 'accent' | 'growth' | 'pitfall';
}

const accentBar: Record<NonNullable<ContentIntroProps['accent']>, string> = {
  accent: 'bg-accent-500',
  growth: 'bg-growth-500',
  pitfall: 'bg-pitfall-500'
};

export const ContentIntro: React.FC<ContentIntroProps> = ({
  language,
  eyebrow,
  title,
  description,
  meta,
  accent = 'accent'
}) => (
  <header className="ecu-section-intro flex flex-col gap-4 border-b border-editorial-sand/90 pb-5 dark:border-editorial-sandDark sm:gap-6 lg:flex-row lg:items-end lg:justify-between">
    <div className="flex min-w-0 items-start gap-3">
      <span className={`mt-1 h-14 w-1 shrink-0 ${accentBar[accent]}`} aria-hidden="true" />
      <div className="min-w-0 space-y-1.5">
        <div className="ecu-kicker">{language === 'vi' ? eyebrow.vi : eyebrow.en}</div>
        <h1 className="max-w-3xl font-heading text-2xl font-extrabold tracking-tight text-editorial-ink dark:text-white sm:text-3xl">
          {language === 'vi' ? title.vi : title.en}
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-editorial-inkMuted dark:text-slate-300">
          {language === 'vi' ? description.vi : description.en}
        </p>
      </div>
    </div>
    {meta && (
      <div className="shrink-0 border-l border-editorial-sand pl-4 text-xs text-editorial-inkMuted dark:border-editorial-sandDark dark:text-slate-300">
        {meta}
      </div>
    )}
  </header>
);
