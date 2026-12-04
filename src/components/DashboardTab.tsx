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
  Pencil,
  Plus,
  Search,
  Trash2,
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
import { BodyMeasurementDiagram } from './BodyMeasurementDiagram';

interface DashboardTabProps {
  dailyLogs: DailyLog[];
  measurements: BodyMeasurement[];
  onEditDailyLog: (date: string) => void;
  onDeleteDailyLog: (date: string) => Promise<void>;
  onSaveMeasurement: (input: BodyMeasurementInput) => Promise<void>;
  onDeleteMeasurement: (date: string) => Promise<void>;
  onGoToQuickLog: () => void;
}

type HistoryFilter = 'all' | 'gym' | 'cardio' | 'protein100' | 'impulse';

const APPLE_SPRING = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 34,
  mass: 0.85,
};

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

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

export const DashboardTab: React.FC<DashboardTabProps> = ({
  dailyLogs,
  measurements,
  onEditDailyLog,
  onDeleteDailyLog,
  onSaveMeasurement,
  onDeleteMeasurement,
  onGoToQuickLog,
}) => {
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
      { habit: 'Typing Class', pct: Math.round(analytics.typingRate * 10) / 10 },
      { habit: 'Impulse Control', pct: Math.round(analytics.impulseRate * 10) / 10 },
      {
        habit: 'Protein (100g+)',
        pct: Math.round(analytics.proteinGoalHitRate * 10) / 10,
      },
    ],
    [analytics]
  );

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

  const glassTooltipStyle = {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    backdropFilter: 'blur(16px)',
    border: '1px solid rgba(20, 83, 60, 0.16)',
    borderRadius: '14px',
    boxShadow: '0 10px 26px -10px rgba(10, 44, 31, 0.2)',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6">
      {/* Top Action Header with Export to CSV */}
      <div className="liquid-glass rounded-[26px] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#0E1F18] tracking-tight">
            Daily Habit & Fitness Dashboard
          </h2>
          <p className="text-xs text-[#4B665A] mt-0.5 tabular-nums">
            {dailyLogs.length > 0
              ? `${dailyLogs.length} logged days · ${formatShortDate(chronologicalLogs[0].date)} – ${formatShortDate(chronologicalLogs[chronologicalLogs.length - 1].date)}`
              : 'Charts, bi-weekly body measurements, and CSV exports'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            transition={APPLE_SPRING}
            onClick={() => exportDailyLogsToCsv(dailyLogs)}
            disabled={dailyLogs.length === 0}
            className="min-h-[42px] px-4 py-2 rounded-2xl liquid-btn-primary text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export to CSV</span>
          </motion.button>

          {measurements.length > 0 && (
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              transition={APPLE_SPRING}
              onClick={() => exportMeasurementsToCsv(measurements)}
              className="min-h-[42px] px-3.5 py-2 rounded-2xl border border-white/90 bg-white/80 hover:bg-white shadow-2xs text-[#14533C] text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Measurements CSV</span>
            </motion.button>
          )}
        </div>
      </div>

      {/* 4 Executive Overview Glass KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          {
            label: 'Avg Daily Protein',
            value: `${Math.round(analytics.avgProtein)} g`,
            sub: 'Target: 100 g / day',
          },
          {
            label: 'Impulse Control',
            value: `${analytics.impulseRate.toFixed(1)}%`,
            sub: `${analytics.impulseCount} / ${analytics.daysLogged} days controlled`,
          },
          {
            label: 'Avg Sleep',
            value: `${analytics.avgSleep.toFixed(1)} hrs`,
            sub: 'Target: 8.0 hrs / night',
          },
          {
            label: 'Latest Body Weight',
            value:
              analytics.weightSummary.latestWeight !== null
                ? `${analytics.weightSummary.latestWeight.toFixed(1)} kg`
                : '—',
            sub: analytics.weightSummary.latestDate
              ? `As of ${formatShortDate(analytics.weightSummary.latestDate)}`
              : 'Not recorded yet',
          },
        ].map((card, idx) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -2 }}
            transition={{ duration: 0.3, delay: idx * 0.03, ease: EASE_OUT }}
            className="liquid-glass-tint rounded-[22px] p-4"
          >
            <p className="text-xs font-semibold text-[#14533C]">{card.label}</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-[#0C2218] mt-1">
              {card.value}
            </p>
            <p className="text-xs text-[#426052] mt-0.5 tabular-nums">{card.sub}</p>
          </motion.div>
        ))}
      </div>

      {/* 4 Interactive Charts */}
      {dailyLogs.length === 0 ? (
        <div className="liquid-glass rounded-[26px] p-8 text-center">
          <p className="text-sm font-semibold text-[#0E1F18]">
            Charts will appear once you have logged at least one day
          </p>
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            transition={APPLE_SPRING}
            onClick={onGoToQuickLog}
            className="mt-4 min-h-[42px] px-4 py-2 rounded-2xl liquid-btn-primary text-white text-xs font-semibold cursor-pointer"
          >
            Log First Entry
          </motion.button>
        </div>
      ) : (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* 1. Daily Protein Intake Bar Chart */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE_OUT }}
            className="liquid-glass rounded-[26px] p-5"
          >
            <div className="mb-4">
              <h3 className="text-sm font-bold text-[#14533C]">Daily Protein Intake (g)</h3>
              <p className="text-xs text-[#4B665A] tabular-nums">
                Average: {Math.round(analytics.avgProtein)}g · Target: 100g/day
              </p>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={proteinChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="proteinBarGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#1A6E50" stopOpacity={0.95} />
                      <stop offset="100%" stopColor="#0E4431" stopOpacity={0.88} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(20,83,60,0.09)" vertical={false} />
                  <XAxis
                    dataKey="dateLabel"
                    tick={{ fontSize: 11, fill: '#486256' }}
                    tickLine={false}
                    axisLine={{ stroke: 'rgba(20,83,60,0.14)' }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#486256' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={glassTooltipStyle}
                    formatter={(val) => [`${val} g`, 'Protein']}
                  />
                  <ReferenceLine
                    y={HABIT_TARGETS.proteinDailyGrams}
                    stroke="#0F513B"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                  />
                  <Bar
                    dataKey="protein"
                    fill="url(#proteinBarGrad)"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={28}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          {/* 2. Body Weight Trend Line Chart */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.05, ease: EASE_OUT }}
            className="liquid-glass rounded-[26px] p-5"
          >
            <div className="mb-4">
              <h3 className="text-sm font-bold text-[#14533C]">Body Weight Trend (kg)</h3>
              <p className="text-xs text-[#4B665A] tabular-nums">
                {analytics.weightSummary.startingWeight !== null &&
                analytics.weightSummary.latestWeight !== null
                  ? `Tracked from ${analytics.weightSummary.startingWeight.toFixed(1)} kg to ${analytics.weightSummary.latestWeight.toFixed(1)} kg`
                  : 'Log body weight to view trend'}
              </p>
            </div>
            <div className="h-60 w-full">
              {weightChartData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-[#5E776B]">
                  No weight entries recorded yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weightChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(20,83,60,0.09)" />
                    <XAxis
                      dataKey="dateLabel"
                      tick={{ fontSize: 11, fill: '#486256' }}
                      tickLine={false}
                      axisLine={{ stroke: 'rgba(20,83,60,0.14)' }}
                    />
                    <YAxis
                      domain={['dataMin - 1', 'dataMax + 1']}
                      tick={{ fontSize: 11, fill: '#486256' }}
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
                      stroke="#14533C"
                      strokeWidth={2.75}
                      dot={{ r: 3.5, fill: '#14533C', strokeWidth: 2, stroke: '#FFFFFF' }}
                      activeDot={{ r: 5.5, fill: '#0E3F2D', stroke: '#FFFFFF', strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </motion.div>

          {/* 3. Daily Sleep Duration Area Chart */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.08, ease: EASE_OUT }}
            className="liquid-glass rounded-[26px] p-5"
          >
            <div className="mb-4">
              <h3 className="text-sm font-bold text-[#14533C]">Daily Sleep Duration (hrs)</h3>
              <p className="text-xs text-[#4B665A] tabular-nums">
                Average: {analytics.avgSleep.toFixed(1)} hrs/night · Target: 8.0 hrs
              </p>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sleepChartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="sleepAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#1B7554" stopOpacity={0.38} />
                      <stop offset="100%" stopColor="#1B7554" stopOpacity={0.04} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(20,83,60,0.09)" vertical={false} />
                  <XAxis
                    dataKey="dateLabel"
                    tick={{ fontSize: 11, fill: '#486256' }}
                    tickLine={false}
                    axisLine={{ stroke: 'rgba(20,83,60,0.14)' }}
                  />
                  <YAxis
                    domain={[0, 12]}
                    tick={{ fontSize: 11, fill: '#486256' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={glassTooltipStyle}
                    formatter={(val) => [`${Number(val).toFixed(1)} hrs`, 'Sleep']}
                  />
                  <ReferenceLine
                    y={HABIT_TARGETS.sleepDailyHours}
                    stroke="#0F513B"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                  />
                  <Area
                    type="monotone"
                    dataKey="sleep"
                    stroke="#14533C"
                    strokeWidth={2.25}
                    fill="url(#sleepAreaGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          {/* 4. Habit Adherence Breakdown Horizontal Bar Chart */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.11, ease: EASE_OUT }}
            className="liquid-glass rounded-[26px] p-5"
          >
            <div className="mb-4">
              <h3 className="text-sm font-bold text-[#14533C]">Habit Adherence Breakdown (%)</h3>
              <p className="text-xs text-[#4B665A] tabular-nums">
                Share of {analytics.daysLogged} logged days meeting each habit
              </p>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={adherenceChartData}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="adherenceBarGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#0E4431" stopOpacity={0.92} />
                      <stop offset="100%" stopColor="#1E7B5A" stopOpacity={0.95} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(20,83,60,0.09)" horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fontSize: 11, fill: '#486256' }}
                    tickLine={false}
                    axisLine={{ stroke: 'rgba(20,83,60,0.14)' }}
                  />
                  <YAxis
                    type="category"
                    dataKey="habit"
                    width={100}
                    tick={{ fontSize: 11, fill: '#142920', fontWeight: 500 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={glassTooltipStyle}
                    formatter={(val) => [`${val}%`, 'Adherence']}
                  />
                  <Bar
                    dataKey="pct"
                    fill="url(#adherenceBarGrad)"
                    radius={[0, 6, 6, 0]}
                    barSize={20}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        </section>
      )}

      {/* Bi-Weekly Body Measurements Tracker */}
      <section className="liquid-glass rounded-[26px] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#14533C]/10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#14533C]">
              Bi-Weekly Body Measurements Tracker
            </h3>
            <p className="text-xs text-[#4B665A] mt-0.5">
              Anthropometric circumference & body composition log every 2 weeks.
            </p>
          </div>
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            transition={APPLE_SPRING}
            onClick={openNewMeasurementForm}
            className="min-h-[42px] px-4 py-2 rounded-2xl liquid-btn-primary text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Log Check-In</span>
          </motion.button>
        </div>

        {/* 6-Column Measurement KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 bg-[#DFEFE5]/65 border-b border-[#14533C]/10 divide-y sm:divide-y-0 sm:divide-x divide-[#14533C]/10">
          <div className="p-3.5">
            <p className="text-[11px] font-semibold text-[#14533C]">Current Weight</p>
            <p className="text-base font-bold font-mono tabular-nums text-[#0C2218] mt-0.5">
              {measurementSummary.currentWeight !== null
                ? `${measurementSummary.currentWeight.toFixed(1)} kg`
                : '—'}
            </p>
          </div>
          <div className="p-3.5">
            <p className="text-[11px] font-semibold text-[#14533C]">Total Weight Change</p>
            <p className="text-base font-bold font-mono tabular-nums text-[#0C2218] mt-0.5">
              {measurementSummary.totalWeightChange !== null
                ? `${measurementSummary.totalWeightChange > 0 ? '+' : ''}${measurementSummary.totalWeightChange.toFixed(1)} kg`
                : '—'}
            </p>
          </div>
          <div className="p-3.5">
            <p className="text-[11px] font-semibold text-[#14533C]">Current Waist</p>
            <p className="text-base font-bold font-mono tabular-nums text-[#0C2218] mt-0.5">
              {measurementSummary.currentWaist !== null
                ? `${measurementSummary.currentWaist.toFixed(1)} in`
                : '—'}
            </p>
          </div>
          <div className="p-3.5">
            <p className="text-[11px] font-semibold text-[#14533C]">Total Waist Change</p>
            <p className="text-base font-bold font-mono tabular-nums text-[#0C2218] mt-0.5">
              {measurementSummary.totalWaistChange !== null
                ? `${measurementSummary.totalWaistChange > 0 ? '+' : ''}${measurementSummary.totalWaistChange.toFixed(1)} in`
                : '—'}
            </p>
          </div>
          <div className="p-3.5">
            <p className="text-[11px] font-semibold text-[#14533C]">Check-Ins Completed</p>
            <p className="text-base font-bold font-mono tabular-nums text-[#0C2218] mt-0.5">
              {measurementSummary.checkInsCompleted}
            </p>
          </div>
          <div className="p-3.5">
            <p className="text-[11px] font-semibold text-[#14533C]">Next Due</p>
            <p className="text-base font-bold font-mono tabular-nums text-[#0C2218] mt-0.5">
              {measurementSummary.nextMeasurementDue ?? '—'}
            </p>
          </div>
        </div>

        {/* Smooth Inline Measurement Form */}
        <AnimatePresence>
          {showMeasForm && (
            <motion.form
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
              onSubmit={handleSaveMeasurementSubmit}
              className="p-5 bg-white/70 border-b border-[#14533C]/10 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-[#14533C]">
                  Record Bi-Weekly Measurement Check-In
                </h4>
                <button
                  type="button"
                  onClick={() => setShowMeasForm(false)}
                  aria-label="Close measurement form"
                  className="min-w-[36px] min-h-[36px] rounded-xl hover:bg-[#E2EFE7] flex items-center justify-center text-[#354E42] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#233B30] mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={measForm.date}
                    onChange={(e) => setMeasForm((prev) => ({ ...prev, date: e.target.value }))}
                    className="w-full min-h-[40px] rounded-xl border border-[#C6DBD0] bg-white/90 px-2.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#233B30] mb-1">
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
                    className="w-full min-h-[40px] rounded-xl border border-[#C6DBD0] bg-white/90 px-2.5 text-sm font-mono tabular-nums"
                  />
                </div>
                {numericMeasFields.map((f) => (
                  <div key={f.key}>
                    <label className="block text-xs font-semibold text-[#233B30] mb-1">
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
                      className="w-full min-h-[40px] rounded-xl border border-[#C6DBD0] bg-white/90 px-2.5 text-sm font-mono tabular-nums"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#233B30] mb-1">
                  Progress / Notes
                </label>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.MEASUREMENT_NOTES_MAX}
                  value={measForm.notes}
                  onChange={(e) => setMeasForm((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="e.g. Morning fasted baseline measurements"
                  className="w-full min-h-[40px] rounded-xl border border-[#C6DBD0] bg-white/90 px-3 text-sm"
                />
              </div>

              {measError && (
                <p className="text-xs text-rose-700 font-medium">{measError}</p>
              )}

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowMeasForm(false)}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-[#C6DBD0] bg-white/90 text-xs font-semibold text-[#2B4338] cursor-pointer"
                >
                  Cancel
                </button>
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.96 }}
                  transition={APPLE_SPRING}
                  disabled={measSaving}
                  className="min-h-[40px] px-5 py-2 rounded-xl liquid-btn-primary text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {measSaving ? 'Saving...' : 'Save Check-In'}
                </motion.button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Measurement History Table */}
        {sortedMeasurementsAsc.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#4B665A]">
            No body measurements logged yet. Tap <strong>Log Check-In</strong> to record your baseline.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#14533C]/95 text-white text-xs font-semibold">
                  <th className="py-2.5 px-3 whitespace-nowrap">Date</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">#</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Weight</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Biceps</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Chest</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Shoulders</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Thighs</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Calves</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Neck</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Waist</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Waist Δ</th>
                  <th className="py-2.5 px-3">Notes</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#14533C]/8 text-xs font-mono tabular-nums">
                {sortedMeasurementsAsc.map((m) => {
                  const waistDelta =
                    baselineWaist !== null
                      ? Math.round((m.waist - baselineWaist) * 10) / 10
                      : 0;
                  return (
                    <tr key={m.id} className="hover:bg-white/60 transition-colors">
                      <td className="py-3 px-3 font-semibold text-[#0E1F18] whitespace-nowrap">
                        {m.date}
                      </td>
                      <td className="py-3 px-3 text-right">{m.checkInNumber}</td>
                      <td className="py-3 px-3 text-right">{m.bodyWeight.toFixed(1)} kg</td>
                      <td className="py-3 px-3 text-right">{m.biceps.toFixed(1)} in</td>
                      <td className="py-3 px-3 text-right">{m.chest.toFixed(1)} in</td>
                      <td className="py-3 px-3 text-right">{m.shoulders.toFixed(1)} in</td>
                      <td className="py-3 px-3 text-right">{m.thighs.toFixed(1)} in</td>
                      <td className="py-3 px-3 text-right">{m.calves.toFixed(1)} in</td>
                      <td className="py-3 px-3 text-right">{m.neck.toFixed(1)} in</td>
                      <td className="py-3 px-3 text-right font-semibold">{m.waist.toFixed(1)} in</td>
                      <td className="py-3 px-3 text-right">
                        {waistDelta > 0 ? `+${waistDelta.toFixed(1)}` : waistDelta.toFixed(1)} in
                      </td>
                      <td className="py-3 px-3 font-sans text-[#354E42] max-w-[200px] truncate">
                        {m.notes || '—'}
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        {confirmDeleteMeas === m.id ? (
                          <span className="inline-flex items-center gap-1.5 font-sans">
                            <button
                              type="button"
                              onClick={async () => {
                                await onDeleteMeasurement(m.id);
                                setConfirmDeleteMeas(null);
                              }}
                              className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteMeas(null)}
                              className="px-2 py-1 rounded-lg border border-[#C6DBD0] bg-white text-[11px] cursor-pointer"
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
                              className="p-1.5 rounded-lg hover:bg-[#E2EFE7] text-[#14533C] cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteMeas(m.id)}
                              aria-label={`Delete measurement ${m.date}`}
                              className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-700 cursor-pointer"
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
        <div className="border-t border-[#14533C]/10 bg-white/45">
          <button
            type="button"
            onClick={() => setShowProtocol((v) => !v)}
            className="w-full px-5 py-3 text-left flex items-center justify-between text-xs font-semibold text-[#14533C] hover:bg-white/60 transition-colors cursor-pointer"
          >
            <span>Bi-Weekly Measurement Protocol & Best Practices</span>
            {showProtocol ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          <AnimatePresence>
            {showProtocol && (
              <motion.ol
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className="px-5 pb-4 text-xs text-[#2B4739] space-y-1.5 list-decimal list-inside leading-relaxed"
              >
                <li>
                  <strong>Timing:</strong> Take all measurements first thing in the morning upon waking, post-toilet, and fasted before food or water.
                </li>
                <li>
                  <strong>Measuring Tape:</strong> Use a flexible non-stretch tape level and parallel to the floor, pulled snug without compressing soft tissue.
                </li>
                <li>
                  <strong>Sites:</strong> Chest (across nipples), Shoulders (widest deltoids), Waist (at navel), Biceps (flexed peak), Thighs (mid-thigh), Calves (widest), Neck (below Adam&apos;s apple).
                </li>
                <li>
                  <strong>Consistency:</strong> Log measurements every 2 weeks on Sunday morning alongside your daily habit check-in.
                </li>
              </motion.ol>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* Interactive Visual Body Measurement Diagram */}
      <BodyMeasurementDiagram
        measurements={measurements}
        onLogCheckIn={openNewMeasurementForm}
      />

      {/* Full Daily Log History Table */}
      <section className="liquid-glass rounded-[26px] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#14533C]/10 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#0E1F18]">Daily Log History</h3>
            <p className="text-xs text-[#4B665A] mt-0.5 tabular-nums">
              Showing {filteredHistory.length} of {dailyLogs.length} entries
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-[#5F7A6D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search date or notes..."
                className="w-full sm:w-52 min-h-[38px] pl-9 pr-3 rounded-xl border border-white/90 bg-white/80 text-xs text-[#0E1F18] placeholder:text-[#789285] shadow-2xs focus:outline-none focus:ring-2 focus:ring-[#14533C]/40"
              />
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[#DCEBE2]/60 border border-white/75 overflow-x-auto">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'gym', label: 'Gym' },
                  { id: 'cardio', label: 'Cardio' },
                  { id: 'protein100', label: '100g+' },
                  { id: 'impulse', label: 'Impulse' },
                ] as { id: HistoryFilter; label: string }[]
              ).map((f) => {
                const active = historyFilter === f.id;
                return (
                  <motion.button
                    key={f.id}
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    transition={APPLE_SPRING}
                    onClick={() => setHistoryFilter(f.id)}
                    className={`relative px-2.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      active ? 'text-white font-semibold' : 'text-[#314C3F] hover:text-[#0E1F18]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="history-filter-pill"
                        transition={APPLE_SPRING}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-xl liquid-btn-primary"
                      />
                    )}
                    <span className="relative z-10">{f.label}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#4B665A]">
            No daily logs match your current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#14533C]/95 text-white text-xs font-semibold">
                  <th className="py-3 px-3 whitespace-nowrap">Date</th>
                  <th className="py-3 px-3 whitespace-nowrap">Day</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Protein</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">Gym</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">Cardio</th>
                  <th className="py-3 px-3 whitespace-nowrap">Gym Notes</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">Typing</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">Impulse</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Sleep</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Weight</th>
                  <th className="py-3 px-3 whitespace-nowrap">General Notes</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#14533C]/8 text-xs">
                {filteredHistory.map((log) => (
                  <tr key={log.id} className="hover:bg-white/60 transition-colors">
                    <td className="py-3 px-3 font-mono font-semibold tabular-nums text-[#0E1F18] whitespace-nowrap">
                      {log.date}
                    </td>
                    <td className="py-3 px-3 text-[#4B665A] whitespace-nowrap">
                      {getWeekdayShort(log.date)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap">
                      <span
                        className={
                          log.proteinIntake >= HABIT_TARGETS.proteinDailyGrams
                            ? 'text-[#14533C]'
                            : 'text-[#0E1F18]'
                        }
                      >
                        {log.proteinIntake} g
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          log.gymAttended ? 'text-[#15803D]' : 'text-rose-700'
                        }`}
                      >
                        {log.gymAttended ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          log.cardioCompleted ? 'text-[#15803D]' : 'text-rose-700'
                        }`}
                      >
                        {log.cardioCompleted ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td
                      className="py-3 px-3 text-[#324B3F] max-w-[180px] truncate"
                      title={log.gymNotes}
                    >
                      {log.gymNotes || '—'}
                    </td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          log.typingClass ? 'text-[#15803D]' : 'text-rose-700'
                        }`}
                      >
                        {log.typingClass ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          log.impulseControl ? 'text-[#15803D]' : 'text-amber-700'
                        }`}
                      >
                        {log.impulseControl ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      {log.sleepHours.toFixed(1)} hrs
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      {log.bodyWeight !== null ? `${log.bodyWeight.toFixed(1)} kg` : '—'}
                    </td>
                    <td
                      className="py-3 px-3 text-[#324B3F] max-w-[200px] truncate"
                      title={log.generalNotes}
                    >
                      {log.generalNotes || '—'}
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      {confirmDeleteLog === log.id ? (
                        <span className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={async () => {
                              await onDeleteDailyLog(log.id);
                              setConfirmDeleteLog(null);
                            }}
                            className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteLog(null)}
                            className="px-2 py-1 rounded-lg border border-[#C6DBD0] bg-white text-[11px] cursor-pointer"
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
                            className="p-1.5 rounded-lg hover:bg-[#E2EFE7] text-[#14533C] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteLog(log.id)}
                            aria-label={`Delete log for ${log.date}`}
                            className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
