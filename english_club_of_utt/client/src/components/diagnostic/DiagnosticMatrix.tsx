'use client';

import React, { useMemo, useState } from 'react';

type MatrixLanguage = 'vi' | 'en';
type SkillKey = 'grammar' | 'vocabulary' | 'pronunciation' | 'fluency';

type MatrixCell = {
  active: number;
  occurrences: number;
  severity: string;
  impact: number;
  items: any[];
};

type MatrixRow = {
  key: string;
  label: string;
  active: number;
  impact: number;
  cells: Record<SkillKey, MatrixCell | null>;
};

export type DiagnosticMatrixPayload = {
  generatedAt?: string;
  dataSource?: string;
  activeCount: number;
  topicCount: number;
  priorityCells: number;
  rows: Array<{
    key: string;
    label: string;
    active: number;
    impact: number;
    cells: Partial<Record<SkillKey, MatrixCell | null>>;
  }>;
};

interface DiagnosticMatrixProps {
  mistakes: any[];
  language: MatrixLanguage;
  onStartPractice?: () => void;
  serverMatrix?: DiagnosticMatrixPayload | null;
}

const SKILLS: Array<{ key: SkillKey; vi: string; en: string }> = [
  { key: 'grammar', vi: 'Ngữ pháp', en: 'Grammar' },
  { key: 'vocabulary', vi: 'Từ vựng', en: 'Vocabulary' },
  { key: 'pronunciation', vi: 'Phát âm', en: 'Pronunciation' },
  { key: 'fluency', vi: 'Độ trôi chảy', en: 'Fluency' }
];

const severityWeight: Record<string, number> = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4
};

function normalizeSkill(item: any): SkillKey {
  const raw = `${item?.skill || ''} ${item?.category || ''}`.toLowerCase();
  if (raw.includes('pronunciation') || raw.includes('phát âm')) return 'pronunciation';
  if (raw.includes('fluency') || raw.includes('trôi chảy')) return 'fluency';
  if (raw.includes('vocabulary') || raw.includes('vocab') || raw.includes('từ vựng')) return 'vocabulary';
  return 'grammar';
}

function normalizeSeverity(value: unknown): string {
  const severity = String(value || 'medium').toLowerCase();
  return severityWeight[severity] ? severity : 'medium';
}

function cellTone(cell: MatrixCell | null): string {
  if (!cell || cell.active === 0) {
    return 'border-editorial-sand/70 bg-editorial-creamSoft text-editorial-inkMuted dark:border-editorial-sandDark dark:bg-editorial-darkSoft/50';
  }
  if (cell.impact >= 12) {
    return 'border-pitfall-500/40 bg-pitfall-50 text-pitfall-700 dark:border-pitfall-500/50 dark:bg-pitfall-500/15 dark:text-pitfall-200';
  }
  if (cell.impact >= 6) {
    return 'border-streak-500/40 bg-streak-50 text-streak-700 dark:border-streak-500/50 dark:bg-streak-500/15 dark:text-streak-200';
  }
  return 'border-accent-400/40 bg-accent-50 text-accent-700 dark:border-accent-400/50 dark:bg-accent-500/15 dark:text-accent-200';
}

export const DiagnosticMatrix: React.FC<DiagnosticMatrixProps> = ({
  mistakes,
  language,
  onStartPractice,
  serverMatrix
}) => {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const matrix = useMemo(() => {
    if (serverMatrix?.rows) {
      const rows = serverMatrix.rows.map((row) => ({
        ...row,
        cells: {
          grammar: row.cells?.grammar || null,
          vocabulary: row.cells?.vocabulary || null,
          pronunciation: row.cells?.pronunciation || null,
          fluency: row.cells?.fluency || null
        }
      }));
      return {
        rows,
        activeCount: Number(serverMatrix.activeCount || 0),
        priorityCells: Number(serverMatrix.priorityCells || 0)
      };
    }

    const activeMistakes = (mistakes || []).filter(
      (item) => !item?.isResolved && item?.masteryStatus !== 'resolved'
    );
    const rowMap = new Map<string, MatrixRow>();

    activeMistakes.forEach((item) => {
      const rowKey = String(item?.topicId || item?.topicTitle || 'unclassified');
      const rowLabel = String(
        item?.topicTitle || (language === 'vi' ? 'Chưa phân loại' : 'Unclassified')
      );
      const skill = normalizeSkill(item);
      const severity = normalizeSeverity(item?.severity);
      const occurrenceCount = Math.max(1, Number(item?.occurrenceCount || 1));
      const impact = severityWeight[severity] * 3 + occurrenceCount;
      const row = rowMap.get(rowKey) || {
        key: rowKey,
        label: rowLabel,
        active: 0,
        impact: 0,
        cells: { grammar: null, vocabulary: null, pronunciation: null, fluency: null }
      };
      const current = row.cells[skill] || {
        active: 0,
        occurrences: 0,
        severity: 'low',
        impact: 0,
        items: []
      };

      current.active += 1;
      current.occurrences += occurrenceCount;
      current.impact += impact;
      current.items.push(item);
      if ((severityWeight[severity] || 2) > (severityWeight[current.severity] || 1)) {
        current.severity = severity;
      }
      row.cells[skill] = current;
      row.active += 1;
      row.impact += impact;
      rowMap.set(rowKey, row);
    });

    const rows = Array.from(rowMap.values()).sort((a, b) => b.impact - a.impact);
    const cells = rows.flatMap((row) => Object.values(row.cells).filter(Boolean) as MatrixCell[]);
    return {
      rows,
      activeCount: activeMistakes.length,
      priorityCells: cells.filter((cell) => cell.impact >= 6).length
    };
  }, [mistakes, language, serverMatrix]);

  const selected = useMemo(() => {
    if (!selectedKey) return null;
    const [rowKey, skill] = selectedKey.split('::') as [string, SkillKey];
    const row = matrix.rows.find((candidate) => candidate.key === rowKey);
    if (!row) return null;
    return { row, skill, cell: row.cells[skill] };
  }, [matrix.rows, selectedKey]);

  const emptyTitle = language === 'vi' ? 'Chưa có dữ liệu ma trận' : 'No matrix data yet';
  const emptyDescription = language === 'vi'
    ? 'Hoàn thành một bài Grammar, Vocabulary hoặc Speaking để hệ thống tạo điểm lỗi đầu tiên.'
    : 'Complete a Grammar, Vocabulary, or Speaking activity to create the first diagnostic cell.';

  return (
    <section className="card-editorial p-5 sm:p-6 space-y-5" aria-labelledby="diagnostic-matrix-title">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-editorial-sand dark:border-editorial-sandDark pb-4">
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent-600 dark:text-accent-300">
            {language === 'vi' ? 'CHẨN ĐOÁN THEO MA TRẬN' : 'MATRIX DIAGNOSTICS'}
          </div>
          <h3 id="diagnostic-matrix-title" className="font-heading text-lg sm:text-xl font-bold text-editorial-ink dark:text-white">
            {language === 'vi' ? 'Ma trận lỗi sai cần ưu tiên' : 'Priority error matrix'}
          </h3>
          <p className="max-w-2xl text-sm leading-relaxed text-editorial-inkMuted dark:text-slate-300">
            {language === 'vi'
              ? 'Mỗi ô là một điểm giao giữa chủ đề và kỹ năng. Ô càng đậm, lỗi càng lặp lại hoặc có mức độ càng cao.'
              : 'Each cell connects a topic with a skill. Darker cells mean repeated or higher-severity mistakes.'}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-sm">
          <div className="rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark p-2.5 min-w-[92px]">
            <div className="text-xs text-editorial-inkMuted">{language === 'vi' ? 'Lỗi mở' : 'Open errors'}</div>
            <div className="mt-0.5 font-heading text-lg font-bold text-pitfall-600 dark:text-pitfall-300">{matrix.activeCount}</div>
          </div>
          <div className="rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark p-2.5 min-w-[92px]">
            <div className="text-xs text-editorial-inkMuted">{language === 'vi' ? 'Chủ đề' : 'Topics'}</div>
            <div className="mt-0.5 font-heading text-lg font-bold text-editorial-ink dark:text-white">{matrix.rows.length}</div>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark p-2.5 min-w-[92px]">
            <div className="text-xs text-editorial-inkMuted">{language === 'vi' ? 'Ưu tiên cao' : 'Priority cells'}</div>
            <div className="mt-0.5 font-heading text-lg font-bold text-streak-600 dark:text-streak-300">{matrix.priorityCells}</div>
          </div>
        </div>
      </div>

      {matrix.rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark p-8 text-center space-y-2">
          <h4 className="font-heading text-base font-bold text-editorial-ink dark:text-white">{emptyTitle}</h4>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-editorial-inkMuted dark:text-slate-300">{emptyDescription}</p>
          {onStartPractice && (
            <button
              type="button"
              onClick={onStartPractice}
              className="mt-2 rounded-xl bg-accent-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-700"
            >
              {language === 'vi' ? 'Làm bài ôn 2 phút' : 'Start a 2-minute review'}
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-editorial-sand dark:border-editorial-sandDark">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead>
                <tr className="bg-editorial-cream dark:bg-editorial-darkSoft">
                  <th scope="col" className="w-[31%] px-4 py-3 text-left font-semibold text-editorial-ink dark:text-white">
                    {language === 'vi' ? 'Chủ đề' : 'Topic'}
                  </th>
                  {SKILLS.map((skill) => (
                    <th key={skill.key} scope="col" className="px-2 py-3 text-center font-semibold text-editorial-inkMuted">
                      {language === 'vi' ? skill.vi : skill.en}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matrix.rows.map((row) => (
                  <tr key={row.key} className="border-t border-editorial-sand/80 dark:border-editorial-sandDark">
                    <th scope="row" className="px-4 py-3 text-left align-top">
                      <div className="font-semibold text-editorial-ink dark:text-white">{row.label}</div>
                      <div className="mt-0.5 text-xs text-editorial-inkMuted">
                        {row.active} {language === 'vi' ? 'lỗi mở' : 'open errors'}
                      </div>
                    </th>
                    {SKILLS.map((skill) => {
                      const cell = row.cells[skill.key];
                      const key = `${row.key}::${skill.key}`;
                      const label = language === 'vi' ? skill.vi : skill.en;
                      return (
                        <td key={skill.key} className="px-2 py-2 text-center align-middle">
                          <button
                            type="button"
                            disabled={!cell}
                            onClick={() => setSelectedKey(key)}
                            className={`mx-auto flex min-h-[58px] w-full max-w-[112px] flex-col items-center justify-center rounded-xl border px-2 py-1.5 text-center transition-all ${cellTone(cell)} ${cell ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-sm' : 'cursor-default opacity-70'}`}
                            aria-label={cell
                              ? `${row.label}, ${label}: ${cell.active} ${language === 'vi' ? 'lỗi mở' : 'open errors'}`
                              : `${row.label}, ${label}: ${language === 'vi' ? 'không có lỗi mở' : 'no open errors'}`}
                          >
                            <span className="font-heading text-lg font-bold">{cell ? cell.active : '—'}</span>
                            {cell && <span className="text-[11px] font-medium opacity-80">{cell.occurrences}×</span>}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-editorial-inkMuted dark:text-slate-300">
            <span className="font-semibold text-editorial-ink dark:text-white">{language === 'vi' ? 'Mức ưu tiên:' : 'Priority:'}</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-accent-400" />{language === 'vi' ? 'Theo dõi' : 'Monitor'}</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-streak-500" />{language === 'vi' ? 'Cần ôn' : 'Review'}</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-pitfall-500" />{language === 'vi' ? 'Ưu tiên cao' : 'High priority'}</span>
          </div>
        </>
      )}

      {selected && selected.cell && (
        <div className="rounded-2xl border border-accent-300/70 bg-accent-50/70 p-4 dark:border-accent-500/40 dark:bg-accent-500/10">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.12em] text-accent-700 dark:text-accent-200">
                {language === 'vi' ? 'Chi tiết ô chẩn đoán' : 'Diagnostic cell detail'}
              </div>
              <h4 className="mt-1 font-heading text-base font-bold text-editorial-ink dark:text-white">
                {selected.row.label} · {SKILLS.find((skill) => skill.key === selected.skill)?.[language === 'vi' ? 'vi' : 'en']}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setSelectedKey(null)}
              className="self-start rounded-lg px-2.5 py-1.5 text-xs font-semibold text-editorial-inkMuted hover:bg-white/70 hover:text-editorial-ink dark:hover:bg-editorial-darkSoft dark:hover:text-white"
            >
              {language === 'vi' ? 'Đóng' : 'Close'}
            </button>
          </div>

          <div className="mt-3 grid gap-2">
            {selected.cell.items.slice(0, 3).map((item, index) => (
              <div key={`${item?.id || index}`} className="rounded-xl border border-accent-200/80 bg-white/70 p-3 dark:border-accent-500/30 dark:bg-editorial-darkSoft/70">
                <div className="font-medium text-editorial-ink dark:text-white">{item?.questionText || item?.wrongAnswer || (language === 'vi' ? 'Lỗi chưa có câu mẫu' : 'No example sentence')}</div>
                <div className="mt-1 text-xs leading-relaxed text-editorial-inkMuted dark:text-slate-300">
                  {language === 'vi' ? 'Sai' : 'Wrong'}: <span className="text-pitfall-600 dark:text-pitfall-300">{item?.wrongAnswer || '—'}</span>
                  {' · '}
                  {language === 'vi' ? 'Đúng' : 'Correct'}: <span className="font-semibold text-growth-600 dark:text-growth-300">{item?.correctAnswer || '—'}</span>
                </div>
                <div className="mt-1 text-xs text-editorial-inkMuted">
                  {language === 'vi' ? 'Lặp' : 'Repeated'} {Math.max(1, Number(item?.occurrenceCount || 1))}× · {normalizeSeverity(item?.severity)}
                </div>
              </div>
            ))}
          </div>

          {onStartPractice && (
            <button
              type="button"
              onClick={onStartPractice}
              className="mt-3 rounded-xl bg-accent-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-700"
            >
              {language === 'vi' ? 'Ôn các lỗi đang mở' : 'Review these open errors'}
            </button>
          )}
        </div>
      )}
    </section>
  );
};
