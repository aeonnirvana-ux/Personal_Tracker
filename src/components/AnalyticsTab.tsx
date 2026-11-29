import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { AlertCircle, CheckCircle2, TrendingDown, TrendingUp } from 'lucide-react';
import { computeAnalytics } from '../lib/analytics';
import type { DailyLog } from '../types/tracker';

interface AnalyticsTabProps {
  dailyLogs: DailyLog[];
  onGoToQuickLog: () => void;
}

type PeriodFilter = 'all' | '30d' | '14d' | '7d';

const APPLE_SPRING = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 34,
  mass: 0.85,
};

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

export const AnalyticsTab: React.FC<AnalyticsTabProps> = ({
  dailyLogs,
  onGoToQuickLog,
}) => {
  const [period, setPeriod] = useState<PeriodFilter>('all');

  const filteredLogs = useMemo(() => {
    if (period === 'all') return dailyLogs;
    const limit = period === '7d' ? 7 : period === '14d' ? 14 : 30;
    return [...dailyLogs]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, limit);
  }, [dailyLogs, period]);

  const analytics = useMemo(() => computeAnalytics(filteredLogs), [filteredLogs]);

  const kpiCards = [
    {
      label: 'Avg Daily Protein',
      value: `${Math.round(analytics.avgProtein)} g`,
      sub: 'Target 100 g/day',
    },
    {
      label: 'Gym Adherence',
      value: `${analytics.gymRate.toFixed(1)}%`,
      sub: `${analytics.gymCount} / ${analytics.daysLogged} days`,
    },
    {
      label: 'Cardio Adherence',
      value: `${analytics.cardioRate.toFixed(1)}%`,
      sub: `${analytics.cardioCount} / ${analytics.daysLogged} days`,
    },
    {
      label: 'Typing Adherence',
      value: `${analytics.typingRate.toFixed(1)}%`,
      sub: `${analytics.typingCount} / ${analytics.daysLogged} days`,
    },
    {
      label: 'Impulse Control',
      value: `${analytics.impulseRate.toFixed(1)}%`,
      sub: `${analytics.impulseCount} / ${analytics.daysLogged} days`,
    },
    {
      label: 'Avg Daily Sleep',
      value: `${analytics.avgSleep.toFixed(1)} hrs`,
      sub: 'Target 8.0 hrs/day',
    },
    {
      label: 'Days Logged',
      value: `${analytics.daysLogged} Days`,
      sub: period === 'all' ? 'All recorded logs' : `Last ${period}`,
    },
    {
      label: 'Tracking Streak',
      value: `${analytics.trackingStreak} Days`,
      sub: 'Consecutive days',
    },
  ];

  const periodOptions: { id: PeriodFilter; label: string }[] = [
    { id: 'all', label: 'All Time' },
    { id: '30d', label: 'Last 30d' },
    { id: '14d', label: 'Last 14d' },
    { id: '7d', label: 'Last 7d' },
  ];

  if (dailyLogs.length === 0) {
    return (
      <div className="liquid-glass rounded-[28px] p-10 text-center max-w-xl mx-auto">
        <h2 className="text-lg font-bold text-[#0E1F18]">No analytics data yet</h2>
        <p className="text-sm text-[#4A6458] mt-2 leading-relaxed">
          Log your first daily entry or import your 15-day spreadsheet history on the Quick Log tab to see live target benchmarks and pacing.
        </p>
        <motion.button
          type="button"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.96 }}
          transition={APPLE_SPRING}
          onClick={onGoToQuickLog}
          className="mt-5 min-h-[44px] px-5 py-2.5 rounded-2xl liquid-btn-primary text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          Go to Quick Log
        </motion.button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Executive Emerald Liquid Glass Header & Sliding Segmented Control */}
      <div className="liquid-glass-emerald text-white rounded-[26px] px-5 py-4.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-12 w-48 h-48 rounded-full bg-white/10 blur-3xl"
        />
        <div className="relative z-10">
          <h2 className="text-lg font-bold tracking-tight">
            Habit & Fitness Analytics
          </h2>
          <p className="text-xs text-[#C7E4D5] mt-0.5">
            Live averages & pacing benchmarks against your exact daily and weekly goals.
          </p>
        </div>

        <div
          role="group"
          aria-label="Analytics timeframe"
          className="relative z-10 inline-flex items-center p-1 rounded-2xl bg-black/22 border border-white/12 backdrop-blur-md self-start sm:self-auto"
        >
          {periodOptions.map((opt) => {
            const active = period === opt.id;
            return (
              <motion.button
                key={opt.id}
                type="button"
                whileTap={{ scale: 0.95 }}
                transition={APPLE_SPRING}
                onClick={() => setPeriod(opt.id)}
                className={`relative px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active ? 'text-[#0E3F2D] font-semibold' : 'text-[#D4ECE0] hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="analytics-period-pill"
                    transition={APPLE_SPRING}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-xl bg-white shadow-sm"
                  />
                )}
                <span className="relative z-10">{opt.label}</span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* 8 Frosted Liquid Glass KPI Tiles */}
      <section aria-label="Key Performance Metrics">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
          {kpiCards.map((kpi, idx) => (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -2 }}
              transition={{ duration: 0.3, delay: idx * 0.025, ease: EASE_OUT }}
              className="liquid-glass-tint rounded-[22px] p-4"
            >
              <p className="text-xs font-semibold text-[#14533C] truncate">{kpi.label}</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#0C2218] mt-1.5">
                {kpi.value}
              </p>
              <p className="text-xs text-[#426052] mt-1 tabular-nums">{kpi.sub}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Habit Target Benchmarks & Pacing */}
      <section className="liquid-glass rounded-[26px] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#14533C]/10 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#0E1F18]">
              Habit Target Benchmarks & Pacing
            </h3>
            <p className="text-xs text-[#4B665A] mt-0.5">
              100g Protein/day · 4x Gym/wk · 3x Cardio/wk · 6x Typing/wk · 7x Impulse/wk · 8.0 hrs Sleep/day
            </p>
          </div>
          <span className="text-xs font-semibold text-[#14533C] tabular-nums">
            {analytics.benchmarks.filter((b) => b.status === 'Exceeding Target').length} of{' '}
            {analytics.benchmarks.length} on target
          </span>
        </div>

        {/* Desktop Executive Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#14533C]/95 text-white text-xs font-semibold">
                <th className="py-3 px-4">Habit / Goal Metric</th>
                <th className="py-3 px-4 text-right">Target</th>
                <th className="py-3 px-4 text-right">Current Performance</th>
                <th className="py-3 px-4 w-44">Achievement Rate</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Cadence Goal</th>
                <th className="py-3 px-4">Health & Fitness Insight</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#14533C]/8 text-sm">
              {analytics.benchmarks.map((row) => {
                const exceeding = row.status === 'Exceeding Target';
                const ratio = Math.min(1, Math.max(0, row.achievementRate / 100));
                return (
                  <tr key={row.id} className="hover:bg-white/60 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-[#0E1F18] whitespace-nowrap">
                      {row.metric}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#2E463B] whitespace-nowrap">
                      {row.targetLabel}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-[#0E1F18] whitespace-nowrap">
                      {row.currentLabel}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="flex-1 h-2 bg-[#DCEAE2] rounded-full overflow-hidden">
                          <motion.div
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: ratio }}
                            transition={{ duration: 0.55, ease: EASE_OUT }}
                            style={{ originX: 0 }}
                            className={`h-full w-full rounded-full ${
                              exceeding ? 'bg-[#15803D]' : 'bg-[#D6455D]'
                            }`}
                          />
                        </div>
                        <span className="text-xs font-mono font-semibold tabular-nums text-[#1B3429] w-12 text-right">
                          {row.achievementRate.toFixed(1)}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold shadow-2xs ${
                          exceeding
                            ? 'bg-[#15804A] text-white'
                            : 'bg-[#D6455D] text-white'
                        }`}
                      >
                        {exceeding ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        )}
                        {row.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#466054] whitespace-nowrap">
                      {row.cadenceGoal}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#354E42]">
                      {row.insight}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Stacked Benchmark Cards */}
        <div className="md:hidden divide-y divide-[#14533C]/10">
          {analytics.benchmarks.map((row) => {
            const exceeding = row.status === 'Exceeding Target';
            const ratio = Math.min(1, Math.max(0, row.achievementRate / 100));
            return (
              <div key={row.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#0E1F18]">{row.metric}</p>
                    <p className="text-xs text-[#4B665A]">{row.cadenceGoal}</p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
                      exceeding ? 'bg-[#15804A] text-white' : 'bg-[#D6455D] text-white'
                    }`}
                  >
                    {exceeding ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5" />
                    )}
                    {row.status}
                  </span>
                </div>

                <div className="flex items-baseline justify-between text-xs font-mono tabular-nums">
                  <span className="text-[#496357]">
                    Current: <strong className="text-[#0E1F18]">{row.currentLabel}</strong>
                  </span>
                  <span className="text-[#496357]">
                    Target: <strong className="text-[#0E1F18]">{row.targetLabel}</strong>
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="flex-1 h-2 bg-[#DCEAE2] rounded-full overflow-hidden">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: ratio }}
                      transition={{ duration: 0.55, ease: EASE_OUT }}
                      style={{ originX: 0 }}
                      className={`h-full w-full rounded-full ${
                        exceeding ? 'bg-[#15803D]' : 'bg-[#D6455D]'
                      }`}
                    />
                  </div>
                  <span className="text-xs font-mono font-semibold tabular-nums text-[#0E1F18]">
                    {row.achievementRate.toFixed(1)}%
                  </span>
                </div>

                <p className="text-xs text-[#466054]">{row.insight}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Body Weight Tracking & Progress */}
      <section className="liquid-glass rounded-[26px] overflow-hidden">
        <div className="bg-[#DFEFE5]/70 px-5 py-3 border-b border-[#14533C]/10">
          <h3 className="text-sm font-bold text-[#0E3F2D]">
            Body Weight Tracking & Progress
          </h3>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#14533C]/10">
          <div className="p-4 sm:p-5">
            <p className="text-xs text-[#4B665A] font-medium">Latest Weight</p>
            <p className="text-xl font-bold font-mono tabular-nums text-[#0E1F18] mt-1">
              {analytics.weightSummary.latestWeight !== null
                ? `${analytics.weightSummary.latestWeight.toFixed(1)} kg`
                : '—'}
            </p>
            {analytics.weightSummary.latestDate && (
              <p className="text-xs text-[#5E776B] mt-0.5 font-mono">
                {analytics.weightSummary.latestDate}
              </p>
            )}
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs text-[#4B665A] font-medium">Starting Weight</p>
            <p className="text-xl font-bold font-mono tabular-nums text-[#0E1F18] mt-1">
              {analytics.weightSummary.startingWeight !== null
                ? `${analytics.weightSummary.startingWeight.toFixed(1)} kg`
                : '—'}
            </p>
            {analytics.weightSummary.startingDate && (
              <p className="text-xs text-[#5E776B] mt-0.5 font-mono">
                {analytics.weightSummary.startingDate}
              </p>
            )}
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs text-[#4B665A] font-medium">Weight Change</p>
            <div className="flex items-center gap-1.5 mt-1">
              {analytics.weightSummary.weightChange !== null && (
                analytics.weightSummary.weightChange <= 0 ? (
                  <TrendingDown className="w-4 h-4 text-[#15804A]" />
                ) : (
                  <TrendingUp className="w-4 h-4 text-amber-700" />
                )
              )}
              <p className="text-xl font-bold font-mono tabular-nums text-[#0E1F18]">
                {analytics.weightSummary.weightChange !== null
                  ? `${analytics.weightSummary.weightChange > 0 ? '+' : ''}${analytics.weightSummary.weightChange.toFixed(1)} kg`
                  : '—'}
              </p>
            </div>
            <p className="text-xs text-[#5E776B] mt-0.5">Net delta in range</p>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs text-[#4B665A] font-medium">Average Weight</p>
            <p className="text-xl font-bold font-mono tabular-nums text-[#0E1F18] mt-1">
              {analytics.weightSummary.avgWeight !== null
                ? `${analytics.weightSummary.avgWeight.toFixed(1)} kg`
                : '—'}
            </p>
            <p className="text-xs text-[#5E776B] mt-0.5">Across weighed days</p>
          </div>
        </div>
      </section>

      {/* Weekly Aggregated Performance */}
      <section className="liquid-glass rounded-[26px] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#14533C]/10">
          <h3 className="text-base font-bold text-[#0E1F18]">
            Weekly Aggregated Performance
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#14533C]/95 text-white text-xs font-semibold">
                <th className="py-3 px-4">Period</th>
                <th className="py-3 px-4 text-right">Days Logged</th>
                <th className="py-3 px-4 text-right">Avg Protein (g)</th>
                <th className="py-3 px-4 text-right">Gym</th>
                <th className="py-3 px-4 text-right">Cardio</th>
                <th className="py-3 px-4 text-right">Typing</th>
                <th className="py-3 px-4 text-right">Impulse</th>
                <th className="py-3 px-4 text-right">Avg Sleep</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#14533C]/8 text-sm font-mono tabular-nums">
              {analytics.weeklyRows.map((row) => (
                <tr
                  key={row.weekKey}
                  className={
                    row.isOverall
                      ? 'bg-[#DFEFE5]/75 font-bold text-[#0E3F2D]'
                      : 'hover:bg-white/60 text-[#0E1F18]'
                  }
                >
                  <td className="py-3 px-4 font-sans font-semibold whitespace-nowrap">
                    {row.label}
                  </td>
                  <td className="py-3 px-4 text-right">{row.daysLogged}</td>
                  <td className="py-3 px-4 text-right">{row.avgProtein} g</td>
                  <td className="py-3 px-4 text-right">{row.gymSessions}</td>
                  <td className="py-3 px-4 text-right">{row.cardioSessions}</td>
                  <td className="py-3 px-4 text-right">{row.typingSessions}</td>
                  <td className="py-3 px-4 text-right">{row.impulseDays}</td>
                  <td className="py-3 px-4 text-right">{row.avgSleep.toFixed(1)} hrs</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
