import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  Award,
  CalendarDays,
  CheckCircle2,
  Dumbbell,
  Flame,
  Keyboard,
  Moon,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Utensils,
} from 'lucide-react';
import { computeAnalytics } from '../lib/analytics';
import type { DailyLog } from '../types/tracker';
import {
  ActivityRing,
  IOS_EASE,
  IOS_SPRING,
  ParallaxCard,
  ParallaxDepth,
  SegmentedGlass,
} from './AppleUI';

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

  const overallAdherenceScore = useMemo(() => {
    if (analytics.benchmarks.length === 0) return 0;
    const sum = analytics.benchmarks.reduce(
      (acc, b) => acc + Math.min(100, b.achievementRate),
      0
    );
    return Math.round((sum / analytics.benchmarks.length) * 10) / 10;
  }, [analytics.benchmarks]);

  const exceedingCount = useMemo(
    () => analytics.benchmarks.filter((b) => b.status === 'Exceeding Target').length,
    [analytics.benchmarks]
  );

  const kpiCards = [
    {
      label: 'Avg Protein',
      value: `${Math.round(analytics.avgProtein)} g`,
      sub: 'Target 100 g/day',
      pct: Math.min(100, Math.round(analytics.avgProtein)),
      color: '#20C478',
      icon: Utensils,
    },
    {
      label: 'Gym Sessions',
      value: `${analytics.gymRate.toFixed(0)}%`,
      sub: `${analytics.gymCount} / ${analytics.daysLogged} days`,
      pct: Math.min(100, Math.round((analytics.gymRate / 57.1) * 100)),
      color: '#2997FF',
      icon: Dumbbell,
    },
    {
      label: 'Zone 2 Cardio',
      value: `${analytics.cardioRate.toFixed(0)}%`,
      sub: `${analytics.cardioCount} / ${analytics.daysLogged} days`,
      pct: Math.min(100, Math.round((analytics.cardioRate / 42.9) * 100)),
      color: '#06B6D4',
      icon: Flame,
    },
    {
      label: 'Typing Practice',
      value: `${analytics.typingRate.toFixed(0)}%`,
      sub: `${analytics.typingCount} / ${analytics.daysLogged} days`,
      pct: Math.min(100, Math.round((analytics.typingRate / 85.7) * 100)),
      color: '#A855F7',
      icon: Keyboard,
    },
    {
      label: 'Impulse Control',
      value: `${analytics.impulseRate.toFixed(0)}%`,
      sub: `${analytics.impulseCount} / ${analytics.daysLogged} days`,
      pct: Math.round(analytics.impulseRate),
      color: '#F59E0B',
      icon: ShieldCheck,
    },
    {
      label: 'Restorative Sleep',
      value: `${analytics.avgSleep.toFixed(1)} hr`,
      sub: 'Target 8.0 hr/night',
      pct: Math.min(100, Math.round((analytics.avgSleep / 8) * 100)),
      color: '#38BDF8',
      icon: Moon,
    },
    {
      label: 'Days Logged',
      value: `${analytics.daysLogged}`,
      sub: period === 'all' ? 'Total entries' : `Window: ${period}`,
      pct: Math.min(100, analytics.daysLogged * 5),
      color: '#20C478',
      icon: CalendarDays,
    },
    {
      label: 'Active Streak',
      value: `${analytics.trackingStreak}d`,
      sub: 'Consecutive days',
      pct: Math.min(100, analytics.trackingStreak * 7),
      color: '#EC4899',
      icon: Award,
    },
  ];

  const periodOptions: { id: PeriodFilter; label: string }[] = [
    { id: 'all', label: 'All Time' },
    { id: '30d', label: '30 Days' },
    { id: '14d', label: '14 Days' },
    { id: '7d', label: '7 Days' },
  ];

  if (dailyLogs.length === 0) {
    return (
      <div className="liquid-glass rounded-[30px] p-10 text-center max-w-xl mx-auto">
        <h2 className="text-lg font-bold text-[var(--text-primary)]">
          No trend benchmarks yet
        </h2>
        <p className="text-sm text-[var(--text-secondary)] mt-2 leading-relaxed">
          Log your first check-in or import your 15-day spreadsheet history on the Summary tab to unlock live weekly pacing rings.
        </p>
        <motion.button
          type="button"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.96 }}
          transition={IOS_SPRING}
          onClick={onGoToQuickLog}
          className="mt-5 min-h-[44px] px-5 py-2.5 rounded-full liquid-btn-primary text-white text-sm font-semibold cursor-pointer"
        >
          Open Summary & Log
        </motion.button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Controls + 3D Spatial Adherence Hero Card */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-medium text-[var(--text-secondary)]">
          Comparing live performance across <strong className="sf-rounded text-[var(--text-primary)]">{analytics.daysLogged}</strong> logged days
        </p>
        <SegmentedGlass
          options={periodOptions}
          value={period}
          onChange={setPeriod}
          layoutId="ios27-analytics-period"
          ariaLabel="Analytics timeframe"
        />
      </div>

      <ParallaxCard
        intensity={5}
        className="liquid-glass-emerald text-white rounded-[32px] p-6 sm:p-8 relative overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-[#38BDF8]/20 blur-3xl"
        />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#BDF5DA]">
              Composite Benchmark Score
            </p>
            <div className="flex items-baseline gap-3 mt-1">
              <span className="sf-rounded text-4xl sm:text-5xl font-bold tracking-tight">
                {overallAdherenceScore.toFixed(1)}%
              </span>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/15 border border-white/20 text-[#D7FBE8]">
                {exceedingCount} of {analytics.benchmarks.length} benchmarks on target
              </span>
            </div>
            <p className="text-sm text-white/80 mt-2 max-w-xl">
              100g daily protein · 4x gym · 3x cardio · 6x typing · 7x impulse control · 8.0h restorative sleep.
            </p>
          </div>

          <ParallaxDepth depth={30} className="self-start sm:self-center">
            <div className="rounded-[24px] bg-white/12 border border-white/22 px-4 py-3.5 backdrop-blur-xl flex items-center gap-3.5 shadow-[0_14px_30px_-10px_rgba(0,0,0,0.4)]">
              <ActivityRing
                progress={overallAdherenceScore}
                size={54}
                strokeWidth={5.5}
                color="#34E89E"
                trackColor="rgba(255,255,255,0.16)"
              />
              <div>
                <p className="sf-rounded text-lg font-bold text-white leading-tight">
                  {Math.round(analytics.avgProtein) >= 100 ? `+${Math.round(analytics.avgProtein - 100)}g` : `${Math.round(analytics.avgProtein)}g`}
                </p>
                <p className="text-[11.5px] text-white/75">
                  {Math.round(analytics.avgProtein) >= 100 ? 'Protein Surplus' : 'Daily Protein Avg'}
                </p>
              </div>
            </div>
          </ParallaxDepth>
        </div>
      </ParallaxCard>

      {/* 8 Spatial Parallax KPI Ring Tiles */}
      <section aria-label="Key Performance Metrics">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
          {kpiCards.map((kpi, idx) => {
            const Icon = kpi.icon;
            return (
              <motion.div
                key={kpi.label}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.025, ease: IOS_EASE }}
              >
                <ParallaxCard
                  intensity={4.5}
                  className="liquid-glass rounded-[24px] p-4 h-full flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)] truncate">
                      {kpi.label}
                    </span>
                    <ActivityRing
                      progress={kpi.pct}
                      size={34}
                      strokeWidth={3.8}
                      color={kpi.color}
                    >
                      <Icon className="w-3 h-3 text-[var(--text-primary)] opacity-75" />
                    </ActivityRing>
                  </div>

                  <div className="mt-2">
                    <p className="text-[26px] font-bold sf-rounded text-[var(--text-primary)] leading-tight">
                      {kpi.value}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5 sf-rounded truncate">
                      {kpi.sub}
                    </p>
                  </div>
                </ParallaxCard>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Weekly Benchmark Pacing (Apple Health Inset List + Desktop Ledger) */}
      <section className="liquid-glass rounded-[30px] overflow-hidden">
        <div className="px-6 py-4.5 border-b border-[var(--glass-border-subtle)] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
              Weekly Benchmark Pacing
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Real-time adherence velocity and personalized coaching insights
            </p>
          </div>
          <span className="px-3 py-1 rounded-full ios-inset text-xs font-semibold sf-rounded text-[var(--text-accent)]">
            {exceedingCount} / {analytics.benchmarks.length} Exceeding
          </span>
        </div>

        <div className="divide-y divide-[var(--glass-border-subtle)]">
          {analytics.benchmarks.map((row) => {
            const exceeding = row.status === 'Exceeding Target';
            const ratio = Math.min(1, Math.max(0, row.achievementRate / 100));
            return (
              <div
                key={row.id}
                className="px-5 sm:px-6 py-4 hover:bg-[var(--bg-inset)] transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                  <div className="flex items-center gap-3">
                    <ActivityRing
                      progress={row.achievementRate}
                      size={36}
                      strokeWidth={4}
                      color={exceeding ? '#20C478' : '#FB7185'}
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-[14.5px] font-semibold text-[var(--text-primary)]">
                          {row.metric}
                        </p>
                        <span className="text-[11px] text-[var(--text-tertiary)] hidden sm:inline">
                          · {row.cadenceGoal}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                        {row.insight}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 ml-auto">
                    <div className="text-right sf-rounded">
                      <p className="text-sm font-bold text-[var(--text-primary)]">
                        {row.currentLabel}
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        Goal {row.targetLabel}
                      </p>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-semibold whitespace-nowrap ${
                        exceeding
                          ? 'bg-[#20C478]/16 text-[var(--text-accent)] border border-[#20C478]/30'
                          : 'bg-rose-500/14 text-rose-600 dark:text-rose-300 border border-rose-500/30'
                      }`}
                    >
                      {exceeding ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      )}
                      {exceeding ? 'On Target' : 'Needs Focus'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 pl-12">
                  <div className="flex-1 h-[7px] ios-inset rounded-full overflow-hidden">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: ratio }}
                      transition={{ duration: 0.6, ease: IOS_EASE }}
                      style={{ originX: 0 }}
                      className={`h-full w-full rounded-full ${
                        exceeding
                          ? 'bg-gradient-to-r from-[#16A364] to-[#34E89E]'
                          : 'bg-gradient-to-r from-[#E11D48] to-[#FB7185]'
                      }`}
                    />
                  </div>
                  <span className="text-xs font-bold sf-rounded text-[var(--text-secondary)] w-12 text-right">
                    {row.achievementRate.toFixed(0)}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Body Weight Trajectory Summary */}
      <section className="liquid-glass rounded-[30px] overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--glass-border-subtle)]">
          <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
            Body Weight Trajectory
          </h3>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--glass-border-subtle)]">
          <div className="p-5">
            <p className="text-xs text-[var(--text-secondary)] font-medium">Latest Weight</p>
            <p className="text-2xl font-bold sf-rounded text-[var(--text-primary)] mt-1">
              {analytics.weightSummary.latestWeight !== null
                ? `${analytics.weightSummary.latestWeight.toFixed(1)} kg`
                : '—'}
            </p>
            {analytics.weightSummary.latestDate && (
              <p className="text-xs text-[var(--text-tertiary)] mt-0.5 sf-rounded">
                {analytics.weightSummary.latestDate}
              </p>
            )}
          </div>
          <div className="p-5">
            <p className="text-xs text-[var(--text-secondary)] font-medium">Starting Weight</p>
            <p className="text-2xl font-bold sf-rounded text-[var(--text-primary)] mt-1">
              {analytics.weightSummary.startingWeight !== null
                ? `${analytics.weightSummary.startingWeight.toFixed(1)} kg`
                : '—'}
            </p>
            {analytics.weightSummary.startingDate && (
              <p className="text-xs text-[var(--text-tertiary)] mt-0.5 sf-rounded">
                {analytics.weightSummary.startingDate}
              </p>
            )}
          </div>
          <div className="p-5">
            <p className="text-xs text-[var(--text-secondary)] font-medium">Net Delta</p>
            <div className="flex items-center gap-1.5 mt-1">
              {analytics.weightSummary.weightChange !== null &&
                (analytics.weightSummary.weightChange <= 0 ? (
                  <TrendingDown className="w-4 h-4 text-[#20C478]" />
                ) : (
                  <TrendingUp className="w-4 h-4 text-amber-500" />
                ))}
              <p className="text-2xl font-bold sf-rounded text-[var(--text-primary)]">
                {analytics.weightSummary.weightChange !== null
                  ? `${analytics.weightSummary.weightChange > 0 ? '+' : ''}${analytics.weightSummary.weightChange.toFixed(1)} kg`
                  : '—'}
              </p>
            </div>
            <p className="text-xs text-[var(--text-tertiary)] mt-0.5">Selected window</p>
          </div>
          <div className="p-5">
            <p className="text-xs text-[var(--text-secondary)] font-medium">Mean Weight</p>
            <p className="text-2xl font-bold sf-rounded text-[var(--text-primary)] mt-1">
              {analytics.weightSummary.avgWeight !== null
                ? `${analytics.weightSummary.avgWeight.toFixed(1)} kg`
                : '—'}
            </p>
            <p className="text-xs text-[var(--text-tertiary)] mt-0.5">Across weighed days</p>
          </div>
        </div>
      </section>

      {/* Weekly Aggregated Rollup */}
      <section className="liquid-glass rounded-[30px] overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--glass-border-subtle)]">
          <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
            Weekly Aggregated Rollup
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="ios-inset text-[var(--text-secondary)] text-[11px] font-semibold uppercase tracking-[0.05em]">
                <th className="py-3 px-4">Week</th>
                <th className="py-3 px-4 text-right">Days</th>
                <th className="py-3 px-4 text-right">Avg Protein</th>
                <th className="py-3 px-4 text-right">Gym</th>
                <th className="py-3 px-4 text-right">Cardio</th>
                <th className="py-3 px-4 text-right">Typing</th>
                <th className="py-3 px-4 text-right">Impulse</th>
                <th className="py-3 px-4 text-right">Avg Sleep</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--glass-border-subtle)] text-sm sf-rounded">
              {analytics.weeklyRows.map((row) => (
                <tr
                  key={row.weekKey}
                  className={
                    row.isOverall
                      ? 'bg-[#20C478]/12 font-bold text-[var(--text-accent)]'
                      : 'hover:bg-[var(--bg-inset)] text-[var(--text-primary)] transition-colors'
                  }
                >
                  <td className="py-3.5 px-4 font-sans font-semibold whitespace-nowrap">
                    {row.label}
                  </td>
                  <td className="py-3.5 px-4 text-right">{row.daysLogged}</td>
                  <td className="py-3.5 px-4 text-right">{row.avgProtein} g</td>
                  <td className="py-3.5 px-4 text-right">{row.gymSessions}</td>
                  <td className="py-3.5 px-4 text-right">{row.cardioSessions}</td>
                  <td className="py-3.5 px-4 text-right">{row.typingSessions}</td>
                  <td className="py-3.5 px-4 text-right">{row.impulseDays}</td>
                  <td className="py-3.5 px-4 text-right">{row.avgSleep.toFixed(1)} hr</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
