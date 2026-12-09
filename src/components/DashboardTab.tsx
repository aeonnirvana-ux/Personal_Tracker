import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ChevronDown,
  ChevronUp,
  Download,
  Moon,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Utensils,
  Weight,
  X,
} from 'lucide-react';
import {
  computeAnalytics,
  computeMeasurementSummary,
} from '../lib/analytics';
import { exportDailyLogsToCsv, exportMeasurementsToCsv } from '../lib/csv';
import {
  BLUEPRINT_LIMITS,
  formatShortDate,
  getLocalTodayISO,
  getWeekdayShort,
  HABIT_TARGETS,
  type BodyMeasurement,
  type BodyMeasurementInput,
  type DailyLog,
} from '../types/tracker';
import {
  ActivityRing,
  IOS_EASE,
  IOS_SPRING,
  ParallaxCard,
  ParallaxDepth,
  SegmentedGlass,
} from './AppleUI';

interface DashboardTabProps {
  dailyLogs: DailyLog[];
  measurements: BodyMeasurement[];
  onEditDailyLog: (date: string) => void;
  onDeleteDailyLog: (date: string) => Promise<void>;
  onSaveMeasurement: (input: BodyMeasurementInput) => Promise<void>;
  onDeleteMeasurement: (date: string) => Promise<void>;
  onGoToQuickLog: () => void;
  theme?: 'light' | 'dark';
}

type HistoryFilter = 'all' | 'gym' | 'cardio' | 'protein100' | 'impulse';
type BodySiteKey = 'neck' | 'shoulders' | 'chest' | 'biceps' | 'waist' | 'thighs' | 'calves';

function createEmptyMeasurement(
  nextCheckIn: number,
  latestWeight: number | null,
  latest?: BodyMeasurement
): BodyMeasurementInput {
  return {
    date: getLocalTodayISO(),
    checkInNumber: nextCheckIn,
    bodyWeight: latest?.bodyWeight ?? latestWeight ?? 90.0,
    biceps: latest?.biceps ?? 14.0,
    chest: latest?.chest ?? 42.0,
    shoulders: latest?.shoulders ?? 46.0,
    thighs: latest?.thighs ?? 23.0,
    calves: latest?.calves ?? 16.0,
    neck: latest?.neck ?? 16.5,
    waist: latest?.waist ?? 38.0,
    notes: '',
  };
}

const BODY_SITES: {
  key: BodySiteKey;
  label: string;
  side: 'left' | 'right';
  cx: number;
  cy: number;
  lowerIsBetter?: boolean;
}[] = [
  { key: 'neck', label: 'Neck', side: 'left', cx: 110, cy: 56 },
  { key: 'biceps', label: 'Biceps', side: 'left', cx: 64, cy: 112 },
  { key: 'waist', label: 'Waist (Navel)', side: 'left', cx: 110, cy: 152, lowerIsBetter: true },
  { key: 'thighs', label: 'Thighs', side: 'left', cx: 92, cy: 222 },
  { key: 'shoulders', label: 'Shoulders', side: 'right', cx: 146, cy: 84 },
  { key: 'chest', label: 'Chest', side: 'right', cx: 110, cy: 108 },
  { key: 'calves', label: 'Calves', side: 'right', cx: 128, cy: 286 },
];

export const DashboardTab: React.FC<DashboardTabProps> = ({
  dailyLogs,
  measurements,
  onEditDailyLog,
  onDeleteDailyLog,
  onSaveMeasurement,
  onDeleteMeasurement,
  onGoToQuickLog,
  theme = 'light',
}) => {
  const isDark = theme === 'dark';
  const analytics = useMemo(() => computeAnalytics(dailyLogs), [dailyLogs]);
  const measurementSummary = useMemo(
    () => computeMeasurementSummary(measurements),
    [measurements]
  );

  const chronologicalLogs = useMemo(
    () => [...dailyLogs].sort((a, b) => a.date.localeCompare(b.date)),
    [dailyLogs]
  );

  const proteinChartData = useMemo(
    () =>
      chronologicalLogs.map((l) => ({
        dateLabel: formatShortDate(l.date),
        protein: l.proteinIntake,
      })),
    [chronologicalLogs]
  );

  const weightChartData = useMemo(
    () =>
      chronologicalLogs
        .filter((l): l is DailyLog & { bodyWeight: number } => l.bodyWeight !== null)
        .map((l) => ({
          dateLabel: formatShortDate(l.date),
          weight: l.bodyWeight,
        })),
    [chronologicalLogs]
  );

  const sleepChartData = useMemo(
    () =>
      chronologicalLogs.map((l) => ({
        dateLabel: formatShortDate(l.date),
        sleep: l.sleepHours,
      })),
    [chronologicalLogs]
  );

  const adherenceChartData = useMemo(
    () => [
      { habit: 'Gym', pct: Math.round(analytics.gymRate * 10) / 10 },
      { habit: 'Cardio', pct: Math.round(analytics.cardioRate * 10) / 10 },
      { habit: 'Typing', pct: Math.round(analytics.typingRate * 10) / 10 },
      { habit: 'Impulse', pct: Math.round(analytics.impulseRate * 10) / 10 },
      {
        habit: '100g+ Protein',
        pct: Math.round(analytics.proteinGoalHitRate * 10) / 10,
      },
    ],
    [analytics]
  );

  const [activeBodySite, setActiveBodySite] = useState<BodySiteKey | null>('waist');
  const [showMeasForm, setShowMeasForm] = useState(false);
  const [measForm, setMeasForm] = useState<BodyMeasurementInput>(() =>
    createEmptyMeasurement(
      measurements.length + 1,
      analytics.weightSummary.latestWeight,
      measurements[measurements.length - 1]
    )
  );
  const [measSaving, setMeasSaving] = useState(false);
  const [measError, setMeasError] = useState<string | null>(null);
  const [showProtocol, setShowProtocol] = useState(false);
  const [confirmDeleteMeas, setConfirmDeleteMeas] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('all');
  const [confirmDeleteLog, setConfirmDeleteLog] = useState<string | null>(null);

  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dailyLogs.filter((l) => {
      if (historyFilter === 'gym' && !l.gymAttended) return false;
      if (historyFilter === 'cardio' && !l.cardioCompleted) return false;
      if (historyFilter === 'protein100' && l.proteinIntake < HABIT_TARGETS.proteinDailyGrams)
        return false;
      if (historyFilter === 'impulse' && !l.impulseControl) return false;

      if (!q) return true;
      return (
        l.date.includes(q) ||
        l.gymNotes.toLowerCase().includes(q) ||
        l.typingNotes.toLowerCase().includes(q) ||
        l.generalNotes.toLowerCase().includes(q)
      );
    });
  }, [dailyLogs, searchQuery, historyFilter]);

  const sortedMeasurementsAsc = useMemo(
    () => [...measurements].sort((a, b) => a.date.localeCompare(b.date)),
    [measurements]
  );
  const baselineWaist = sortedMeasurementsAsc.length > 0 ? sortedMeasurementsAsc[0].waist : null;
  const latestMeas = sortedMeasurementsAsc[sortedMeasurementsAsc.length - 1] ?? null;
  const prevMeas =
    sortedMeasurementsAsc.length >= 2
      ? sortedMeasurementsAsc[sortedMeasurementsAsc.length - 2]
      : sortedMeasurementsAsc[0] ?? null;

  const openNewMeasurementForm = () => {
    const latest = sortedMeasurementsAsc[sortedMeasurementsAsc.length - 1];
    setMeasForm(
      createEmptyMeasurement(
        sortedMeasurementsAsc.length + 1,
        analytics.weightSummary.latestWeight,
        latest
      )
    );
    setMeasError(null);
    setShowMeasForm(true);
  };

  const openEditMeasurementForm = (m: BodyMeasurement) => {
    setMeasForm({
      date: m.date,
      checkInNumber: m.checkInNumber,
      bodyWeight: m.bodyWeight,
      biceps: m.biceps,
      chest: m.chest,
      shoulders: m.shoulders,
      thighs: m.thighs,
      calves: m.calves,
      neck: m.neck,
      waist: m.waist,
      notes: m.notes,
    });
    setMeasError(null);
    setShowMeasForm(true);
  };

  const handleSaveMeasurementSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMeasSaving(true);
    setMeasError(null);
    try {
      await onSaveMeasurement(measForm);
      setShowMeasForm(false);
    } catch (err: unknown) {
      setMeasError(err instanceof Error ? err.message : 'Unable to save body measurement.');
    } finally {
      setMeasSaving(false);
    }
  };

  const numericMeasFields: {
    key: 'bodyWeight' | 'biceps' | 'chest' | 'shoulders' | 'thighs' | 'calves' | 'neck' | 'waist';
    label: string;
    unit: string;
  }[] = [
    { key: 'bodyWeight', label: 'Body Weight', unit: 'kg' },
    { key: 'waist', label: 'Waist', unit: 'in' },
    { key: 'biceps', label: 'Biceps', unit: 'in' },
    { key: 'chest', label: 'Chest', unit: 'in' },
    { key: 'shoulders', label: 'Shoulders', unit: 'in' },
    { key: 'thighs', label: 'Thighs', unit: 'in' },
    { key: 'calves', label: 'Calves', unit: 'in' },
    { key: 'neck', label: 'Neck', unit: 'in' },
  ];

  const axisColor = isDark ? '#8EA89B' : '#557063';
  const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(16,74,52,0.08)';
  const glassTooltipStyle: React.CSSProperties = {
    backgroundColor: isDark ? 'rgba(18, 30, 25, 0.90)' : 'rgba(255, 255, 255, 0.92)',
    backdropFilter: 'blur(20px)',
    border: isDark
      ? '1px solid rgba(195, 255, 225, 0.22)'
      : '1px solid rgba(255, 255, 255, 0.95)',
    borderRadius: '16px',
    boxShadow: '0 14px 32px -10px rgba(0, 0, 0, 0.28)',
    color: isDark ? '#F3FAF6' : '#0B1913',
    fontSize: '12px',
    fontWeight: 600,
  };

  const renderBodyCallout = (site: (typeof BODY_SITES)[number]) => {
    const isActive = activeBodySite === site.key;
    const val = latestMeas ? latestMeas[site.key] : null;
    const prevVal = prevMeas ? prevMeas[site.key] : null;
    const delta =
      val !== null && prevVal !== null ? Math.round((val - prevVal) * 10) / 10 : null;
    const deltaPositiveForGoal =
      delta !== null && delta !== 0
        ? site.lowerIsBetter
          ? delta < 0
          : delta > 0
        : true;

    return (
      <motion.button
        key={site.key}
        type="button"
        whileHover={{ scale: 1.015 }}
        whileTap={{ scale: 0.98 }}
        transition={IOS_SPRING}
        onPointerEnter={() => setActiveBodySite(site.key)}
        onClick={() => setActiveBodySite(site.key)}
        className={`w-full text-left rounded-[20px] p-3.5 transition-all cursor-pointer ${
          isActive
            ? 'liquid-glass-tint border-[var(--accent-primary)]/45 shadow-sm'
            : 'ios-inset hover:bg-[var(--bg-inset-hover)]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--text-secondary)]">
            {site.label}
          </span>
          {delta !== null && (
            <span
              className={`text-[11px] font-bold sf-rounded px-2 py-0.5 rounded-full ${
                delta === 0
                  ? 'ios-inset text-[var(--text-secondary)]'
                  : deltaPositiveForGoal
                    ? 'bg-[#20C478]/16 text-[var(--text-accent)]'
                    : 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
              }`}
            >
              {delta > 0 ? `+${delta.toFixed(1)}` : delta.toFixed(1)} in
            </span>
          )}
        </div>
        <div className="flex items-baseline justify-between mt-1">
          <span className="text-xl font-bold sf-rounded text-[var(--text-primary)]">
            {val !== null ? `${val.toFixed(1)} in` : '—'}
          </span>
          {prevVal !== null && sortedMeasurementsAsc.length >= 2 && (
            <span className="text-[11px] sf-rounded text-[var(--text-tertiary)]">
              prev {prevVal.toFixed(1)}
            </span>
          )}
        </div>
      </motion.button>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar with Export Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-medium text-[var(--text-secondary)] sf-rounded">
          {dailyLogs.length > 0
            ? `${dailyLogs.length} logged days · ${formatShortDate(chronologicalLogs[0].date)} to ${formatShortDate(chronologicalLogs[chronologicalLogs.length - 1].date)}`
            : 'Apple Health trajectory charts, 3D body atlas, and CSV snapshots'}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.95 }}
            transition={IOS_SPRING}
            onClick={() => exportDailyLogsToCsv(dailyLogs)}
            disabled={dailyLogs.length === 0}
            className="h-9 px-4 rounded-full liquid-btn-primary text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Daily CSV</span>
          </motion.button>

          {measurements.length > 0 && (
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.95 }}
              transition={IOS_SPRING}
              onClick={() => exportMeasurementsToCsv(measurements)}
              className="h-9 px-4 rounded-full liquid-glass text-[var(--text-primary)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[var(--text-accent)]" />
              <span>Body Atlas CSV</span>
            </motion.button>
          )}
        </div>
      </div>

      {/* 4 Spatial Parallax Overview Ring Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          {
            label: 'Avg Daily Protein',
            value: `${Math.round(analytics.avgProtein)} g`,
            sub: 'Goal 100 g / day',
            pct: Math.min(100, Math.round(analytics.avgProtein)),
            color: '#20C478',
            icon: Utensils,
          },
          {
            label: 'Impulse Control',
            value: `${analytics.impulseRate.toFixed(0)}%`,
            sub: `${analytics.impulseCount}/${analytics.daysLogged} clean days`,
            pct: Math.round(analytics.impulseRate),
            color: '#F59E0B',
            icon: ShieldCheck,
          },
          {
            label: 'Restorative Sleep',
            value: `${analytics.avgSleep.toFixed(1)} hr`,
            sub: 'Goal 8.0 hr / night',
            pct: Math.min(100, Math.round((analytics.avgSleep / 8) * 100)),
            color: '#38BDF8',
            icon: Moon,
          },
          {
            label: 'Latest Weight',
            value:
              analytics.weightSummary.latestWeight !== null
                ? `${analytics.weightSummary.latestWeight.toFixed(1)} kg`
                : '—',
            sub: analytics.weightSummary.latestDate
              ? `Logged ${formatShortDate(analytics.weightSummary.latestDate)}`
              : 'No weigh-in yet',
            pct: analytics.weightSummary.latestWeight !== null ? 88 : 0,
            color: '#A855F7',
            icon: Weight,
          },
        ].map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.03, ease: IOS_EASE }}
            >
              <ParallaxCard
                intensity={4.5}
                className="liquid-glass rounded-[26px] p-4.5 h-full flex flex-col justify-between"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)] truncate">
                    {card.label}
                  </span>
                  <ActivityRing
                    progress={card.pct}
                    size={36}
                    strokeWidth={4}
                    color={card.color}
                  >
                    <Icon className="w-3.5 h-3.5 text-[var(--text-primary)] opacity-80" />
                  </ActivityRing>
                </div>

                <div className="mt-2">
                  <p className="text-[26px] font-bold sf-rounded text-[var(--text-primary)] leading-tight">
                    {card.value}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5 sf-rounded truncate">
                    {card.sub}
                  </p>
                </div>
              </ParallaxCard>
            </motion.div>
          );
        })}
      </div>

      {/* 4 Apple Health Interactive Charts */}
      {dailyLogs.length === 0 ? (
        <div className="liquid-glass rounded-[30px] p-8 text-center">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            Health charts appear as soon as your first day is logged
          </p>
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            transition={IOS_SPRING}
            onClick={onGoToQuickLog}
            className="mt-4 min-h-[42px] px-5 py-2 rounded-full liquid-btn-primary text-white text-xs font-semibold cursor-pointer"
          >
            Log First Entry
          </motion.button>
        </div>
      ) : (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* 1. Daily Protein Intake */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: IOS_EASE }}
            className="liquid-glass rounded-[30px] p-5 sm:p-6"
          >
            <div className="flex items-baseline justify-between mb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  Nutrition
                </p>
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  Daily Protein Intake
                </h3>
              </div>
              <span className="text-sm font-bold sf-rounded text-[var(--text-accent)]">
                {Math.round(analytics.avgProtein)} g avg
              </span>
            </div>
            <div className="h-60 w-full sf-rounded">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={proteinChartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="iosProteinGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#30D158" stopOpacity={0.95} />
                      <stop offset="100%" stopColor="#12945B" stopOpacity={0.82} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis
                    dataKey="dateLabel"
                    tick={{ fontSize: 11, fill: axisColor }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: axisColor }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(20,150,96,0.06)', radius: 8 }}
                    contentStyle={glassTooltipStyle}
                    formatter={(val) => [`${val} g`, 'Protein']}
                  />
                  <ReferenceLine
                    y={HABIT_TARGETS.proteinDailyGrams}
                    stroke="#20C478"
                    strokeDasharray="5 5"
                    strokeWidth={1.5}
                  />
                  <Bar
                    dataKey="protein"
                    fill="url(#iosProteinGrad)"
                    radius={[8, 8, 3, 3]}
                    maxBarSize={26}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          {/* 2. Body Weight Trajectory */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.04, ease: IOS_EASE }}
            className="liquid-glass rounded-[30px] p-5 sm:p-6"
          >
            <div className="flex items-baseline justify-between mb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  Body Mass
                </p>
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  Weight Trajectory
                </h3>
              </div>
              {analytics.weightSummary.latestWeight !== null && (
                <span className="text-sm font-bold sf-rounded text-[#A855F7]">
                  {analytics.weightSummary.latestWeight.toFixed(1)} kg
                </span>
              )}
            </div>
            <div className="h-60 w-full sf-rounded">
              {weightChartData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-[var(--text-secondary)]">
                  No weigh-ins recorded yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weightChartData} margin={{ top: 8, right: 12, left: -14, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis
                      dataKey="dateLabel"
                      tick={{ fontSize: 11, fill: axisColor }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      domain={['dataMin - 0.8', 'dataMax + 0.8']}
                      tick={{ fontSize: 11, fill: axisColor }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) => Number(v).toFixed(1)}
                    />
                    <Tooltip
                      contentStyle={glassTooltipStyle}
                      formatter={(val) => [`${Number(val).toFixed(1)} kg`, 'Weight']}
                    />
                    <Line
                      type="monotone"
                      dataKey="weight"
                      stroke="#A855F7"
                      strokeWidth={3}
                      dot={{ r: 3.5, fill: '#A855F7', strokeWidth: 2, stroke: isDark ? '#0B1611' : '#FFFFFF' }}
                      activeDot={{ r: 6, fill: '#A855F7', stroke: '#FFFFFF', strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </motion.div>

          {/* 3. Sleep Duration */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.07, ease: IOS_EASE }}
            className="liquid-glass rounded-[30px] p-5 sm:p-6"
          >
            <div className="flex items-baseline justify-between mb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  Recovery
                </p>
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  Restorative Sleep
                </h3>
              </div>
              <span className="text-sm font-bold sf-rounded text-[#38BDF8]">
                {analytics.avgSleep.toFixed(1)} hr avg
              </span>
            </div>
            <div className="h-60 w-full sf-rounded">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sleepChartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="iosSleepGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#38BDF8" stopOpacity={0.42} />
                      <stop offset="100%" stopColor="#38BDF8" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis
                    dataKey="dateLabel"
                    tick={{ fontSize: 11, fill: axisColor }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    domain={[0, 12]}
                    tick={{ fontSize: 11, fill: axisColor }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={glassTooltipStyle}
                    formatter={(val) => [`${Number(val).toFixed(1)} hr`, 'Sleep']}
                  />
                  <ReferenceLine
                    y={HABIT_TARGETS.sleepDailyHours}
                    stroke="#38BDF8"
                    strokeDasharray="5 5"
                    strokeWidth={1.5}
                  />
                  <Area
                    type="monotone"
                    dataKey="sleep"
                    stroke="#38BDF8"
                    strokeWidth={2.75}
                    fill="url(#iosSleepGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          {/* 4. Habit Adherence Breakdown */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.1, ease: IOS_EASE }}
            className="liquid-glass rounded-[30px] p-5 sm:p-6"
          >
            <div className="flex items-baseline justify-between mb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  Consistency
                </p>
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  Ring Closure Rates
                </h3>
              </div>
              <span className="text-xs font-semibold sf-rounded text-[var(--text-secondary)]">
                {analytics.daysLogged} days
              </span>
            </div>
            <div className="h-60 w-full sf-rounded">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={adherenceChartData}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 16, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="iosAdherenceGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#149660" stopOpacity={0.9} />
                      <stop offset="100%" stopColor="#34E89E" stopOpacity={0.98} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fontSize: 11, fill: axisColor }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="habit"
                    width={96}
                    tick={{ fontSize: 11.5, fill: axisColor, fontWeight: 600 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(20,150,96,0.06)' }}
                    contentStyle={glassTooltipStyle}
                    formatter={(val) => [`${val}%`, 'Adherence']}
                  />
                  <Bar
                    dataKey="pct"
                    fill="url(#iosAdherenceGrad)"
                    radius={[0, 9, 9, 0]}
                    barSize={18}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        </section>
      )}

      {/* 3D Spatial Parallax Anatomical Body Atlas & Bi-Weekly Check-Ins */}
      <section className="liquid-glass rounded-[32px] overflow-hidden">
        <div className="px-6 py-5 border-b border-[var(--glass-border-subtle)] flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-accent)]">
              Anthropometric Body Atlas
            </p>
            <h3 className="text-lg font-bold text-[var(--text-primary)]">
              Bi-Weekly Circumference & Composition
            </h3>
          </div>

          {!showMeasForm && (
            <motion.button
              layoutId="ios27-measurement-morph"
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.95 }}
              transition={IOS_SPRING}
              onClick={openNewMeasurementForm}
              className="h-10 px-4.5 rounded-full liquid-btn-primary text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Log Check-In</span>
            </motion.button>
          )}
        </div>

        {/* In-Place Morphing Glass Measurement Sheet */}
        <AnimatePresence>
          {showMeasForm && (
            <motion.form
              layoutId="ios27-measurement-morph"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={IOS_SPRING}
              onSubmit={handleSaveMeasurementSubmit}
              className="m-5 p-5 sm:p-6 rounded-[26px] liquid-glass-optical space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-base font-bold text-[var(--text-primary)]">
                    Record Bi-Weekly Body Check-In
                  </h4>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Morning fasted measurements · inches & kilograms
                  </p>
                </div>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setShowMeasForm(false)}
                  aria-label="Close measurement form"
                  className="w-8 h-8 rounded-full ios-inset flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </motion.button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wide text-[var(--text-secondary)] mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={measForm.date}
                    onChange={(e) => setMeasForm((prev) => ({ ...prev, date: e.target.value }))}
                    className="w-full h-10 rounded-[12px] ios-input px-2.5 text-xs font-semibold sf-rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wide text-[var(--text-secondary)] mb-1">
                    Check-In #
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    required
                    value={measForm.checkInNumber}
                    onChange={(e) =>
                      setMeasForm((prev) => ({
                        ...prev,
                        checkInNumber: Number(e.target.value) || 1,
                      }))
                    }
                    className="w-full h-10 rounded-[12px] ios-input px-3 text-sm font-bold sf-rounded"
                  />
                </div>
                {numericMeasFields.map((f) => (
                  <div key={f.key}>
                    <label className="block text-[11px] font-semibold uppercase tracking-wide text-[var(--text-secondary)] mb-1">
                      {f.label} ({f.unit})
                    </label>
                    <input
                      type="number"
                      step={0.1}
                      min={0}
                      max={f.key === 'bodyWeight' ? 350 : 120}
                      required
                      value={measForm[f.key]}
                      onChange={(e) =>
                        setMeasForm((prev) => ({
                          ...prev,
                          [f.key]: Number(e.target.value),
                        }))
                      }
                      className="w-full h-10 rounded-[12px] ios-input px-3 text-sm font-bold sf-rounded"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-[var(--text-secondary)] mb-1">
                  Check-In Notes
                </label>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.MEASUREMENT_NOTES_MAX}
                  value={measForm.notes}
                  onChange={(e) => setMeasForm((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="Morning fasted check-in, posture, hydration notes"
                  className="w-full h-10 rounded-[12px] ios-input px-3.5 text-sm"
                />
              </div>

              {measError && (
                <p className="text-xs text-rose-500 font-medium">{measError}</p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowMeasForm(false)}
                  className="h-10 px-4 rounded-full ios-inset text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                >
                  Cancel
                </button>
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.96 }}
                  transition={IOS_SPRING}
                  disabled={measSaving}
                  className="h-10 px-5 rounded-full liquid-btn-primary text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {measSaving ? 'Saving...' : 'Save Check-In'}
                </motion.button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* 6-Column Summary Strip */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 ios-inset border-y border-[var(--glass-border-subtle)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--glass-border-subtle)]">
          {[
            {
              label: 'Current Weight',
              val:
                measurementSummary.currentWeight !== null
                  ? `${measurementSummary.currentWeight.toFixed(1)} kg`
                  : '—',
            },
            {
              label: 'Weight Delta',
              val:
                measurementSummary.totalWeightChange !== null
                  ? `${measurementSummary.totalWeightChange > 0 ? '+' : ''}${measurementSummary.totalWeightChange.toFixed(1)} kg`
                  : '—',
            },
            {
              label: 'Current Waist',
              val:
                measurementSummary.currentWaist !== null
                  ? `${measurementSummary.currentWaist.toFixed(1)} in`
                  : '—',
            },
            {
              label: 'Waist Delta',
              val:
                measurementSummary.totalWaistChange !== null
                  ? `${measurementSummary.totalWaistChange > 0 ? '+' : ''}${measurementSummary.totalWaistChange.toFixed(1)} in`
                  : '—',
            },
            {
              label: 'Check-Ins',
              val: `${measurementSummary.checkInsCompleted}`,
            },
            {
              label: 'Next Due',
              val: measurementSummary.nextMeasurementDue
                ? formatShortDate(measurementSummary.nextMeasurementDue)
                : '—',
            },
          ].map((stat) => (
            <div key={stat.label} className="p-4">
              <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                {stat.label}
              </p>
              <p className="text-base font-bold sf-rounded text-[var(--text-primary)] mt-0.5">
                {stat.val}
              </p>
            </div>
          ))}
        </div>

        {/* Interactive 3D Spatial Anatomical Body Atlas */}
        <div className="p-5 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          {/* Left Callouts */}
          <div className="md:col-span-4 space-y-2.5 order-2 md:order-1">
            {BODY_SITES.filter((s) => s.side === 'left').map(renderBodyCallout)}
          </div>

          {/* Center 3D Parallax Silhouette Stage */}
          <div className="md:col-span-4 order-1 md:order-2">
            <ParallaxCard
              intensity={6.5}
              className="rounded-[28px] ios-inset p-5 flex flex-col items-center justify-center relative overflow-hidden"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(32,196,120,0.16),transparent_70%)]"
              />
              <ParallaxDepth depth={22} className="relative z-10">
                <svg
                  viewBox="0 0 220 340"
                  className="w-48 sm:w-52 h-auto mx-auto overflow-visible"
                  role="img"
                  aria-label="Interactive anatomical measurement map"
                >
                  {/* Anatomical Silhouette */}
                  <g
                    fill={isDark ? 'rgba(52, 232, 158, 0.11)' : 'rgba(20, 150, 96, 0.12)'}
                    stroke={isDark ? 'rgba(52, 232, 158, 0.48)' : 'rgba(20, 150, 96, 0.45)'}
                    strokeWidth="1.6"
                  >
                    {/* Head */}
                    <circle cx="110" cy="30" r="17" />
                    {/* Torso & Limbs */}
                    <path
                      d="M98 48 L122 48 L125 60 L156 72 C164 76 168 84 166 96 L158 156 C156 162 149 162 147 156 L146 104 L137 104 L132 152 L138 186 L132 254 L128 314 C127 321 117 321 116 314 L113 248 L110 202 L107 248 L104 314 C103 321 93 321 92 314 L88 254 L82 186 L88 152 L83 104 L74 104 L73 156 C71 162 64 162 62 156 L54 96 C52 84 56 76 64 72 L95 60 Z"
                      strokeLinejoin="round"
                    />
                  </g>

                  {/* Interactive Measurement Beacons */}
                  {BODY_SITES.map((site) => {
                    const active = activeBodySite === site.key;
                    return (
                      <g
                        key={site.key}
                        onClick={() => setActiveBodySite(site.key)}
                        onPointerEnter={() => setActiveBodySite(site.key)}
                        className="cursor-pointer"
                      >
                        {active && (
                          <circle
                            cx={site.cx}
                            cy={site.cy}
                            r="13"
                            fill="rgba(32, 196, 120, 0.25)"
                          />
                        )}
                        <circle
                          cx={site.cx}
                          cy={site.cy}
                          r={active ? 6 : 4.5}
                          fill={active ? '#20C478' : isDark ? '#38BDF8' : '#149660'}
                          stroke="#FFFFFF"
                          strokeWidth="2"
                        />
                      </g>
                    );
                  })}
                </svg>
              </ParallaxDepth>

              <p className="relative z-10 text-[11px] font-medium text-[var(--text-secondary)] mt-2 text-center">
                {latestMeas
                  ? `Snapshot · ${formatShortDate(latestMeas.date)} (Check-In #${latestMeas.checkInNumber})`
                  : 'Tap Log Check-In to populate your Body Atlas'}
              </p>
            </ParallaxCard>
          </div>

          {/* Right Callouts */}
          <div className="md:col-span-4 space-y-2.5 order-3">
            {BODY_SITES.filter((s) => s.side === 'right').map(renderBodyCallout)}
          </div>
        </div>

        {/* Measurement History Ledger */}
        {sortedMeasurementsAsc.length > 0 && (
          <div className="border-t border-[var(--glass-border-subtle)] overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="ios-inset text-[var(--text-secondary)] text-[11px] font-semibold uppercase tracking-[0.05em]">
                  <th className="py-3 px-4 whitespace-nowrap">Date</th>
                  <th className="py-3 px-3 text-right">#</th>
                  <th className="py-3 px-3 text-right">Weight</th>
                  <th className="py-3 px-3 text-right">Waist</th>
                  <th className="py-3 px-3 text-right">Waist Δ</th>
                  <th className="py-3 px-3 text-right">Chest</th>
                  <th className="py-3 px-3 text-right">Shoulders</th>
                  <th className="py-3 px-3 text-right">Biceps</th>
                  <th className="py-3 px-3 text-right">Thighs</th>
                  <th className="py-3 px-3 text-right">Calves</th>
                  <th className="py-3 px-3 text-right">Neck</th>
                  <th className="py-3 px-3">Notes</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--glass-border-subtle)] text-xs sf-rounded">
                {sortedMeasurementsAsc.map((m) => {
                  const waistDelta =
                    baselineWaist !== null
                      ? Math.round((m.waist - baselineWaist) * 10) / 10
                      : 0;
                  return (
                    <tr
                      key={m.id}
                      className="hover:bg-[var(--bg-inset)] transition-colors text-[var(--text-primary)]"
                    >
                      <td className="py-3 px-4 font-semibold whitespace-nowrap">{m.date}</td>
                      <td className="py-3 px-3 text-right text-[var(--text-secondary)]">
                        {m.checkInNumber}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold">
                        {m.bodyWeight.toFixed(1)} kg
                      </td>
                      <td className="py-3 px-3 text-right font-semibold">
                        {m.waist.toFixed(1)} in
                      </td>
                      <td className="py-3 px-3 text-right text-[var(--text-accent)] font-semibold">
                        {waistDelta > 0 ? `+${waistDelta.toFixed(1)}` : waistDelta.toFixed(1)} in
                      </td>
                      <td className="py-3 px-3 text-right">{m.chest.toFixed(1)} in</td>
                      <td className="py-3 px-3 text-right">{m.shoulders.toFixed(1)} in</td>
                      <td className="py-3 px-3 text-right">{m.biceps.toFixed(1)} in</td>
                      <td className="py-3 px-3 text-right">{m.thighs.toFixed(1)} in</td>
                      <td className="py-3 px-3 text-right">{m.calves.toFixed(1)} in</td>
                      <td className="py-3 px-3 text-right">{m.neck.toFixed(1)} in</td>
                      <td className="py-3 px-3 font-sans text-[var(--text-secondary)] max-w-[180px] truncate">
                        {m.notes || '—'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {confirmDeleteMeas === m.id ? (
                          <span className="inline-flex items-center gap-1.5 font-sans">
                            <button
                              type="button"
                              onClick={async () => {
                                await onDeleteMeasurement(m.id);
                                setConfirmDeleteMeas(null);
                              }}
                              className="px-2.5 py-1 rounded-full bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteMeas(null)}
                              className="px-2.5 py-1 rounded-full ios-inset text-[11px] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditMeasurementForm(m)}
                              aria-label={`Edit measurement ${m.date}`}
                              className="p-1.5 rounded-full hover:bg-[var(--bg-inset-hover)] text-[var(--text-accent)] cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteMeas(m.id)}
                              aria-label={`Delete measurement ${m.date}`}
                              className="p-1.5 rounded-full hover:bg-rose-500/15 text-rose-500 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Collapsible Measurement Protocol */}
        <div className="border-t border-[var(--glass-border-subtle)]">
          <button
            type="button"
            onClick={() => setShowProtocol((v) => !v)}
            className="w-full px-6 py-3.5 text-left flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-inset)] transition-colors cursor-pointer"
          >
            <span>Anthropometric Measurement Protocol & Fasted Guidelines</span>
            {showProtocol ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          <AnimatePresence>
            {showProtocol && (
              <motion.ol
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: IOS_EASE }}
                className="px-6 pb-5 text-xs text-[var(--text-secondary)] space-y-1.5 list-decimal list-inside leading-relaxed"
              >
                <li>
                  <strong className="text-[var(--text-primary)]">Timing:</strong> Measure immediately upon waking, post-void, and fasted before water or breakfast.
                </li>
                <li>
                  <strong className="text-[var(--text-primary)]">Tension:</strong> Keep a non-stretch tape parallel to the floor—snug against skin without compressing tissue.
                </li>
                <li>
                  <strong className="text-[var(--text-primary)]">Landmarks:</strong> Chest (nipple line), Shoulders (peak deltoid width), Waist (navel), Biceps (flexed peak), Thighs (mid-quad), Calves (widest gastrocnemius), Neck (below larynx).
                </li>
              </motion.ol>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* Spotlight-Style Filterable Daily Log History */}
      <section className="liquid-glass rounded-[32px] overflow-hidden">
        <div className="px-6 py-5 border-b border-[var(--glass-border-subtle)] flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
          <div>
            <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
              Check-In Ledger
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5 sf-rounded">
              Showing {filteredHistory.length} of {dailyLogs.length} entries
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search date or workout..."
                className="w-full sm:w-56 h-[38px] pl-9 pr-3.5 rounded-full ios-input text-xs placeholder:text-[var(--text-tertiary)]"
              />
            </div>

            <div className="overflow-x-auto">
              <SegmentedGlass
                options={[
                  { id: 'all', label: 'All' },
                  { id: 'gym', label: 'Gym' },
                  { id: 'cardio', label: 'Cardio' },
                  { id: 'protein100', label: '100g+' },
                  { id: 'impulse', label: 'Impulse' },
                ]}
                value={historyFilter}
                onChange={setHistoryFilter}
                layoutId="ios27-history-filter"
                ariaLabel="Filter daily logs"
              />
            </div>
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="p-9 text-center text-xs text-[var(--text-secondary)]">
            No daily check-ins match your current Spotlight filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="ios-inset text-[var(--text-secondary)] text-[11px] font-semibold uppercase tracking-[0.05em]">
                  <th className="py-3 px-4 whitespace-nowrap">Date</th>
                  <th className="py-3 px-3 whitespace-nowrap">Day</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Protein</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">Gym</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">Cardio</th>
                  <th className="py-3 px-3 whitespace-nowrap">Workout</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">Typing</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">Impulse</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Sleep</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Weight</th>
                  <th className="py-3 px-3 whitespace-nowrap">Notes</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--glass-border-subtle)] text-xs">
                {filteredHistory.map((log) => {
                  const badge = (on: boolean) => (
                    <span
                      className={`inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        on
                          ? 'bg-[#20C478]/16 text-[var(--text-accent)]'
                          : 'ios-inset text-[var(--text-tertiary)]'
                      }`}
                    >
                      {on ? 'Yes' : 'No'}
                    </span>
                  );

                  return (
                    <tr
                      key={log.id}
                      className="hover:bg-[var(--bg-inset)] transition-colors text-[var(--text-primary)]"
                    >
                      <td className="py-3 px-4 sf-rounded font-semibold whitespace-nowrap">
                        {log.date}
                      </td>
                      <td className="py-3 px-3 text-[var(--text-secondary)] whitespace-nowrap">
                        {getWeekdayShort(log.date)}
                      </td>
                      <td className="py-3 px-3 text-right sf-rounded font-bold whitespace-nowrap">
                        <span
                          className={
                            log.proteinIntake >= HABIT_TARGETS.proteinDailyGrams
                              ? 'text-[var(--text-accent)]'
                              : ''
                          }
                        >
                          {log.proteinIntake} g
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        {badge(log.gymAttended)}
                      </td>
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        {badge(log.cardioCompleted)}
                      </td>
                      <td
                        className="py-3 px-3 text-[var(--text-secondary)] max-w-[170px] truncate"
                        title={log.gymNotes}
                      >
                        {log.gymNotes || '—'}
                      </td>
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        {badge(log.typingClass)}
                      </td>
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        {badge(log.impulseControl)}
                      </td>
                      <td className="py-3 px-3 text-right sf-rounded whitespace-nowrap">
                        {log.sleepHours.toFixed(1)} hr
                      </td>
                      <td className="py-3 px-3 text-right sf-rounded whitespace-nowrap">
                        {log.bodyWeight !== null ? `${log.bodyWeight.toFixed(1)} kg` : '—'}
                      </td>
                      <td
                        className="py-3 px-3 text-[var(--text-secondary)] max-w-[190px] truncate"
                        title={log.generalNotes}
                      >
                        {log.generalNotes || '—'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {confirmDeleteLog === log.id ? (
                          <span className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={async () => {
                                await onDeleteDailyLog(log.id);
                                setConfirmDeleteLog(null);
                              }}
                              className="px-2.5 py-1 rounded-full bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteLog(null)}
                              className="px-2.5 py-1 rounded-full ios-inset text-[11px] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditDailyLog(log.date)}
                              aria-label={`Edit log for ${log.date}`}
                              className="p-1.5 rounded-full hover:bg-[var(--bg-inset-hover)] text-[var(--text-accent)] cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteLog(log.id)}
                              aria-label={`Delete log for ${log.date}`}
                              className="p-1.5 rounded-full hover:bg-rose-500/15 text-rose-500 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
