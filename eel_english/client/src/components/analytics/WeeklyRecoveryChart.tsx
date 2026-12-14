'use client';

import React, { useState, useEffect } from 'react';
import { useLearning } from '../../context/LearningContext';
import { fetchWeeklyRecoveryAnalytics } from '../../lib/api';
import {
  TrendingUp,
  Target,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  Calendar
} from 'lucide-react';

interface WeeklyPoint {
  weekLabel: string;
  weekRange: string;
  total: number;
  resolved: number;
  recoveryRate: number;
}

interface AnalyticsData {
  weeks: WeeklyPoint[];
  currentRecoveryRate: number;
  totalMistakes: number;
  totalResolved: number;
  targetRate: number;
}

const EMPTY_ANALYTICS: AnalyticsData = {
  weeks: [],
  currentRecoveryRate: 0,
  totalMistakes: 0,
  totalResolved: 0,
  targetRate: 85.0
};

interface WeeklyRecoveryChartProps {
  onStartPractice?: () => void;
  className?: string;
}

export const WeeklyRecoveryChart: React.FC<WeeklyRecoveryChartProps> = ({
  onStartPractice,
  className = ''
}) => {
  const { userProfile, language } = useLearning();
  const [data, setData] = useState<AnalyticsData>(EMPTY_ANALYTICS);
  const [loading, setLoading] = useState<boolean>(true);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    fetchWeeklyRecoveryAnalytics(userProfile?.id)
      .then((res) => {
        if (!active) return;
        if (res && Array.isArray(res.weeks) && res.weeks.length > 0) {
          setData({
            weeks: res.weeks.map((w: any, i: number) => ({
              weekLabel: w.weekLabel || (language === 'vi' ? `Tuần ${i + 1}` : `Week ${i + 1}`),
              weekRange: w.weekRange || '',
              total: Number(w.total ?? w.totalMistakes ?? 0),
              resolved: Number(w.resolved ?? w.resolvedMistakes ?? 0),
              recoveryRate: Number(w.recoveryRate ?? 0)
            })),
            currentRecoveryRate: Number(res.currentRate ?? res.currentRecoveryRate ?? 0),
            totalMistakes: Number(res.overallTotal ?? res.totalMistakes ?? 0),
            totalResolved: Number(res.overallResolved ?? res.totalResolved ?? 0),
            targetRate: 85.0
          });
        } else {
          setData(EMPTY_ANALYTICS);
        }
      })
      .catch(() => {
        if (active) setData(EMPTY_ANALYTICS);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userProfile?.id, language]);

  const chartHeight = 160;
  const chartWidth = 440;
  const paddingX = 40;
  const paddingY = 24;

  const innerWidth = chartWidth - paddingX * 2;
  const innerHeight = chartHeight - paddingY * 2;

  const points = data.weeks.map((w, idx) => {
    const x = paddingX + (idx / Math.max(1, data.weeks.length - 1)) * innerWidth;
    const rate = Math.min(100, Math.max(0, w.recoveryRate));
    const y = paddingY + innerHeight - (rate / 100) * innerHeight;
    return { ...w, x, y };
  });

  const targetY = paddingY + innerHeight - (data.targetRate / 100) * innerHeight;
  const pathD =
    points.length > 0
      ? points.reduce((acc, p, idx) => `${acc} ${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`, '')
      : '';
  const areaD =
    points.length > 0
      ? `${pathD} L ${points[points.length - 1].x.toFixed(1)} ${(paddingY + innerHeight).toFixed(1)} L ${points[0].x.toFixed(1)} ${(paddingY + innerHeight).toFixed(1)} Z`
      : '';

  const activePoint = hoveredIndex !== null ? points[hoveredIndex] : points[points.length - 1];

  return (
    <div className={`card-editorial p-5 sm:p-6 space-y-5 ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-editorial-sand dark:border-editorial-sandDark pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-editorial-inkMuted">
            <BarChart3 className="w-3.5 h-3.5 text-growth-500" />
            <span>{language === 'vi' ? 'Chỉ số Khắc phục Lỗ hổng' : 'Deficit Recovery Metrics'}</span>
          </div>
          <h3 className="font-heading text-base font-bold text-editorial-ink dark:text-white">
            {language === 'vi' ? 'Tỷ lệ Khắc phục Lỗi sai theo Tuần' : 'Weekly Error Recovery Rate'}
          </h3>
        </div>

        <div className="px-3 py-1.5 rounded-xl bg-growth-50 dark:bg-growth-500/15 border border-growth-500/30 flex items-center gap-2 self-start sm:self-auto">
          <TrendingUp className="w-4 h-4 text-growth-600" />
          <div>
            <div className="font-mono text-[10px] text-growth-600 dark:text-growth-400 uppercase font-semibold">
              {language === 'vi' ? 'Tuần hiện tại' : 'Current Week'}
            </div>
            <div className="text-sm font-bold font-mono text-growth-700 dark:text-growth-300">
              {data.currentRecoveryRate.toFixed(1)}%
            </div>
          </div>
        </div>
      </div>

      {/* 3 Metric Summary Cards */}
      <div className="grid grid-cols-3 gap-3 font-mono text-xs">
        <div className="p-3 rounded-xl bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark">
          <div className="text-[10px] text-editorial-inkMuted uppercase flex items-center gap-1">
            <AlertCircle className="w-3 h-3 text-pitfall-500" />
            <span>{language === 'vi' ? 'Tổng lỗi ghi nhận' : 'Total Logged'}</span>
          </div>
          <div className="text-base font-bold text-editorial-ink dark:text-white mt-1">
            {data.totalMistakes}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark">
          <div className="text-[10px] text-editorial-inkMuted uppercase flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-growth-500" />
            <span>{language === 'vi' ? 'Đã khắc phục' : 'Resolved'}</span>
          </div>
          <div className="text-base font-bold text-growth-600 dark:text-growth-400 mt-1">
            {data.totalResolved}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark">
          <div className="text-[10px] text-editorial-inkMuted uppercase flex items-center gap-1">
            <Target className="w-3 h-3 text-streak-500" />
            <span>{language === 'vi' ? 'Mục tiêu chuẩn' : 'Target Rate'}</span>
          </div>
          <div className="text-base font-bold text-editorial-ink dark:text-white mt-1">
            {data.targetRate.toFixed(0)}%
          </div>
        </div>
      </div>

      {!loading && points.length === 0 ? (
        <div className="p-6 rounded-xl bg-editorial-cream dark:bg-editorial-dark border border-dashed border-editorial-sand dark:border-editorial-sandDark text-center space-y-2.5">
          <p className="text-xs text-editorial-inkMuted">
            {language === 'vi'
              ? 'Chưa có dữ liệu lỗi sai theo tuần. Hãy làm bài luyện Ngữ pháp hoặc hoàn thành một buổi luyện nói để biểu đồ cập nhật tiến bộ thực tế của bạn.'
              : 'No weekly recovery data logged yet. Complete a grammar exercise or speaking practice session to track your progress.'}
          </p>
          {onStartPractice && (
            <button
              onClick={onStartPractice}
              className="px-4 py-2 rounded-xl bg-accent-500 hover:bg-accent-600 text-white text-xs font-semibold transition-colors"
            >
              {language === 'vi' ? 'Làm bài Ngữ pháp ngay' : 'Start Grammar Practice'}
            </button>
          )}
        </div>
      ) : (
        <div className="relative pt-2">
          <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-44 overflow-visible">
            <defs>
              <linearGradient id="recoveryGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1E7B62" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#1E7B62" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {[0, 50, 100].map((val) => {
              const y = paddingY + innerHeight - (val / 100) * innerHeight;
              return (
                <g key={val}>
                  <line
                    x1={paddingX}
                    y1={y}
                    x2={chartWidth - paddingX}
                    y2={y}
                    stroke="currentColor"
                    className="text-editorial-sand dark:text-editorial-sandDark"
                    strokeWidth="1"
                  />
                  <text
                    x={paddingX - 8}
                    y={y + 3}
                    textAnchor="end"
                    className="text-[9px] fill-editorial-inkMuted font-mono"
                  >
                    {val}%
                  </text>
                </g>
              );
            })}

            <line
              x1={paddingX}
              y1={targetY}
              x2={chartWidth - paddingX}
              y2={targetY}
              stroke="#E29B35"
              strokeDasharray="4 4"
              strokeWidth="1.2"
            />
            <text
              x={chartWidth - paddingX + 6}
              y={targetY + 3}
              textAnchor="start"
              className="text-[9px] fill-streak-500 font-mono font-bold"
            >
              {data.targetRate.toFixed(0)}%
            </text>

            <path d={areaD} fill="url(#recoveryGradient)" />
            <path
              d={pathD}
              fill="none"
              stroke="#1E7B62"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {points.map((p, idx) => {
              const isHovered = hoveredIndex === idx;
              const isCurrent = idx === points.length - 1;
              return (
                <g
                  key={idx}
                  className="cursor-pointer transition-transform"
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                >
                  <circle cx={p.x} cy={p.y} r={14} fill="transparent" />
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isHovered ? 6 : isCurrent ? 5 : 4}
                    fill={isCurrent ? '#1E7B62' : '#ffffff'}
                    stroke="#1E7B62"
                    strokeWidth={isHovered ? 3 : 2}
                  />
                  <text
                    x={p.x}
                    y={chartHeight - 4}
                    textAnchor="middle"
                    className={`text-[10px] font-mono transition-colors ${
                      isHovered || isCurrent
                        ? 'fill-editorial-ink dark:fill-white font-bold'
                        : 'fill-editorial-inkMuted'
                    }`}
                  >
                    {language === 'vi' ? p.weekLabel : `Wk ${idx + 1}`}
                  </text>
                </g>
              );
            })}
          </svg>

          {activePoint && (
            <div className="mt-4 p-3 rounded-xl bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark flex items-center justify-between text-xs font-mono">
              <div className="flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-editorial-inkMuted" />
                <span className="font-bold text-editorial-ink dark:text-slate-200">
                  {activePoint.weekLabel} {activePoint.weekRange ? `(${activePoint.weekRange})` : ''}
                </span>
              </div>

              <div className="flex items-center gap-4">
                <span className="text-editorial-inkMuted">
                  {language === 'vi' ? 'Khắc phục:' : 'Resolved:'}{' '}
                  <strong className="text-growth-600 dark:text-growth-400 font-bold">
                    {activePoint.resolved}/{activePoint.total}
                  </strong>
                </span>

                <span className="px-2 py-0.5 rounded bg-growth-50 dark:bg-growth-500/15 text-growth-700 dark:text-growth-300 font-bold">
                  {activePoint.recoveryRate.toFixed(1)}%
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="p-3.5 rounded-xl bg-editorial-cream/80 dark:bg-editorial-dark/60 border border-editorial-sand dark:border-editorial-sandDark text-xs flex items-start gap-2.5">
        <Target className="w-4 h-4 text-accent-500 shrink-0 mt-0.5" />
        <p className="text-editorial-inkMuted leading-relaxed text-[11px]">
          {language === 'vi'
            ? 'Chỉ số phục hồi lỗi sai đo tỷ lệ điểm yếu bạn đã ôn tập và vượt qua thành công. Ngưỡng 85% là dấu hiệu kiến thức đã chuyển vào trí nhớ dài hạn.'
            : 'Recovery metrics measure the share of recorded mistakes successfully overcome through spaced recall. Reaching 85% signals long-term retention.'}
        </p>
      </div>
    </div>
  );
};
