import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, TrendingDown, TrendingUp } from 'lucide-react';
import { computeAnalytics } from '../lib/analytics';
import type { DailyLog } from '../types/tracker';

interface AnalyticsTabProps {
  dailyLogs: DailyLog[];
  onGoToQuickLog: () => void;
}

type PeriodFilter = 'all' | '30d' | '14d' | '7d';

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
      <div className="bg-white border border-[#D4E2D9] rounded-xl p-10 text-center max-w-xl mx-auto">
        <h2 className="text-lg font-bold text-[#111C17]">No analytics data yet</h2>
        <p className="text-sm text-[#4F645A] mt-2 leading-relaxed">
          Log your first daily entry or import your 15-day spreadsheet history on the Quick Log tab to see live target benchmarks and pacing.
        </p>
        <button
          type="button"
          onClick={onGoToQuickLog}
          className="mt-5 min-h-[44px] px-5 py-2.5 rounded-lg bg-[#14533C] hover:bg-[#0E3F2D] text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          Go to Quick Log
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Executive Header & Timeframe Filter */}
      <div className="bg-[#14533C] text-white rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight">
            Habit & Fitness Analytics
          </h2>
          <p className="text-xs text-[#C7E0D3] mt-0.5">
            Live averages & pacing benchmarks against your exact daily and weekly goals.
          </p>
        </div>

        <div
          role="group"
          aria-label="Analytics timeframe"
          className="inline-flex items-center p-1 rounded-lg bg-[#0D3C2B] self-start sm:self-auto"
        >
          {periodOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPeriod(opt.id)}
              className={`px-3 py-1.5 min-h-[36px] rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                period === opt.id
                  ? 'bg-white text-[#14533C] font-semibold'
                  : 'text-[#D4E9DD] hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* 8 Executive KPI Summary Tiles */}
      <section aria-label="Key Performance Metrics">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {kpiCards.map((kpi) => (
            <div
              key={kpi.label}
              className="bg-[#E5F0E9] border border-[#C3D8CB] rounded-xl p-4"
            >
              <p className="text-xs font-semibold text-[#14533C] truncate">{kpi.label}</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#0E261C] mt-1.5">
                {kpi.value}
              </p>
              <p className="text-xs text-[#456355] mt-1 tabular-nums">{kpi.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Habit Target Benchmarks & Pacing */}
      <section className="bg-white border border-[#D4E2D9] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E3ECE6] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#111C17]">
              Habit Target Benchmarks & Pacing
            </h3>
            <p className="text-xs text-[#546B60] mt-0.5">
              100g Protein/day · 4x Gym/wk · 3x Cardio/wk · 6x Typing/wk · 7x Impulse/wk · 8.0 hrs Sleep/day
            </p>
          </div>
          <span className="text-xs font-medium text-[#14533C] tabular-nums">
            {analytics.benchmarks.filter((b) => b.status === 'Exceeding Target').length} of{' '}
            {analytics.benchmarks.length} on target
          </span>
        </div>

        {/* Desktop Executive Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#14533C] text-white text-xs font-semibold">
                <th className="py-3 px-4">Habit / Goal Metric</th>
                <th className="py-3 px-4 text-right">Target</th>
                <th className="py-3 px-4 text-right">Current Performance</th>
                <th className="py-3 px-4 w-44">Achievement Rate</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Cadence Goal</th>
                <th className="py-3 px-4">Health & Fitness Insight</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EFEA] text-sm">
              {analytics.benchmarks.map((row) => {
                const exceeding = row.status === 'Exceeding Target';
                const clampedPct = Math.min(100, Math.max(0, row.achievementRate));
                return (
                  <tr key={row.id} className="hover:bg-[#F7FAF8] transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-[#111C17] whitespace-nowrap">
                      {row.metric}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#30473C] whitespace-nowrap">
                      {row.targetLabel}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-[#111C17] whitespace-nowrap">
                      {row.currentLabel}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="flex-1 h-2 bg-[#E6EFE9] rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              exceeding ? 'bg-[#15803D]' : 'bg-[#D6455D]'
                            }`}
                            style={{ width: `${clampedPct}%` }}
                          />
                        </div>
                        <span className="text-xs font-mono font-semibold tabular-nums text-[#1F352B] w-12 text-right">
                          {row.achievementRate.toFixed(1)}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold ${
                          exceeding
                            ? 'bg-[#16804B] text-white'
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
                    <td className="py-3.5 px-4 text-xs text-[#4C6257] whitespace-nowrap">
                      {row.cadenceGoal}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#3C5247]">
                      {row.insight}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Stacked Benchmark Cards */}
        <div className="md:hidden divide-y divide-[#E7EFEA]">
          {analytics.benchmarks.map((row) => {
            const exceeding = row.status === 'Exceeding Target';
            const clampedPct = Math.min(100, Math.max(0, row.achievementRate));
            return (
              <div key={row.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#111C17]">{row.metric}</p>
                    <p className="text-xs text-[#546B60]">{row.cadenceGoal}</p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 ${
                      exceeding ? 'bg-[#16804B] text-white' : 'bg-[#D6455D] text-white'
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
                  <span className="text-[#4F645A]">
                    Current: <strong className="text-[#111C17]">{row.currentLabel}</strong>
                  </span>
                  <span className="text-[#4F645A]">
                    Target: <strong className="text-[#111C17]">{row.targetLabel}</strong>
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="flex-1 h-2 bg-[#E6EFE9] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        exceeding ? 'bg-[#15803D]' : 'bg-[#D6455D]'
                      }`}
                      style={{ width: `${clampedPct}%` }}
                    />
                  </div>
                  <span className="text-xs font-mono font-semibold tabular-nums text-[#111C17]">
                    {row.achievementRate.toFixed(1)}%
                  </span>
                </div>

                <p className="text-xs text-[#4C6257]">{row.insight}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Body Weight Tracking & Progress */}
      <section className="bg-white border border-[#D4E2D9] rounded-xl overflow-hidden">
        <div className="bg-[#E5F0E9] px-5 py-3 border-b border-[#C9DED1]">
          <h3 className="text-sm font-bold text-[#0E3F2D]">
            Body Weight Tracking & Progress
          </h3>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E7EFEA]">
          <div className="p-4 sm:p-5">
            <p className="text-xs text-[#546B60] font-medium">Latest Weight</p>
            <p className="text-xl font-bold font-mono tabular-nums text-[#111C17] mt-1">
              {analytics.weightSummary.latestWeight !== null
                ? `${analytics.weightSummary.latestWeight.toFixed(1)} kg`
                : '—'}
            </p>
            {analytics.weightSummary.latestDate && (
              <p className="text-xs text-[#647B70] mt-0.5 font-mono">
                {analytics.weightSummary.latestDate}
              </p>
            )}
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs text-[#546B60] font-medium">Starting Weight</p>
            <p className="text-xl font-bold font-mono tabular-nums text-[#111C17] mt-1">
              {analytics.weightSummary.startingWeight !== null
                ? `${analytics.weightSummary.startingWeight.toFixed(1)} kg`
                : '—'}
            </p>
            {analytics.weightSummary.startingDate && (
              <p className="text-xs text-[#647B70] mt-0.5 font-mono">
                {analytics.weightSummary.startingDate}
              </p>
            )}
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs text-[#546B60] font-medium">Weight Change</p>
            <div className="flex items-center gap-1.5 mt-1">
              {analytics.weightSummary.weightChange !== null && (
                analytics.weightSummary.weightChange <= 0 ? (
                  <TrendingDown className="w-4 h-4 text-[#16804B]" />
                ) : (
                  <TrendingUp className="w-4 h-4 text-amber-700" />
                )
              )}
              <p className="text-xl font-bold font-mono tabular-nums text-[#111C17]">
                {analytics.weightSummary.weightChange !== null
                  ? `${analytics.weightSummary.weightChange > 0 ? '+' : ''}${analytics.weightSummary.weightChange.toFixed(1)} kg`
                  : '—'}
              </p>
            </div>
            <p className="text-xs text-[#647B70] mt-0.5">Net delta in range</p>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs text-[#546B60] font-medium">Average Weight</p>
            <p className="text-xl font-bold font-mono tabular-nums text-[#111C17] mt-1">
              {analytics.weightSummary.avgWeight !== null
                ? `${analytics.weightSummary.avgWeight.toFixed(1)} kg`
                : '—'}
            </p>
            <p className="text-xs text-[#647B70] mt-0.5">Across weighed days</p>
          </div>
        </div>
      </section>

      {/* Weekly Aggregated Performance */}
      <section className="bg-white border border-[#D4E2D9] rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E3ECE6]">
          <h3 className="text-base font-bold text-[#111C17]">
            Weekly Aggregated Performance
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#14533C] text-white text-xs font-semibold">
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
            <tbody className="divide-y divide-[#E7EFEA] text-sm font-mono tabular-nums">
              {analytics.weeklyRows.map((row) => (
                <tr
                  key={row.weekKey}
                  className={
                    row.isOverall
                      ? 'bg-[#E5F0E9] font-bold text-[#0E3F2D]'
                      : 'hover:bg-[#F7FAF8] text-[#111C17]'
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
