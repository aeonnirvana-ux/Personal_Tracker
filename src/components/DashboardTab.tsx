import React, { useMemo, useState } from 'react';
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

  // Chart data (chronological ascending)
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

  // Bi-weekly measurement modal/drawer state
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

  // Daily log history search & filter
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

  return (
    <div className="space-y-6">
      {/* Top Action Header with Export to CSV */}
      <div className="bg-white border border-[#D4E2D9] rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#111C17]">
            Daily Habit & Fitness Dashboard
          </h2>
          <p className="text-xs text-[#546B60] mt-0.5 tabular-nums">
            {dailyLogs.length > 0
              ? `${dailyLogs.length} logged days · ${formatShortDate(chronologicalLogs[0].date)} – ${formatShortDate(chronologicalLogs[chronologicalLogs.length - 1].date)}`
              : 'Charts, bi-weekly body measurements, and CSV exports'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => exportDailyLogsToCsv(dailyLogs)}
            disabled={dailyLogs.length === 0}
            className="min-h-[42px] px-4 py-2 rounded-lg bg-[#14533C] hover:bg-[#0E3F2D] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export to CSV</span>
          </button>

          {measurements.length > 0 && (
            <button
              type="button"
              onClick={() => exportMeasurementsToCsv(measurements)}
              className="min-h-[42px] px-3.5 py-2 rounded-lg border border-[#BBD4C4] bg-white hover:bg-[#F2F7F4] text-[#14533C] text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Measurements CSV</span>
            </button>
          )}
        </div>
      </div>

      {/* 4 Executive Overview KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#E5F0E9] border border-[#C3D8CB] rounded-xl p-4">
          <p className="text-xs font-semibold text-[#14533C]">Avg Daily Protein</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0E261C] mt-1">
            {Math.round(analytics.avgProtein)} g
          </p>
          <p className="text-xs text-[#456355] mt-0.5">Target: 100 g / day</p>
        </div>
        <div className="bg-[#E5F0E9] border border-[#C3D8CB] rounded-xl p-4">
          <p className="text-xs font-semibold text-[#14533C]">Impulse Control</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0E261C] mt-1">
            {analytics.impulseRate.toFixed(1)}%
          </p>
          <p className="text-xs text-[#456355] mt-0.5 tabular-nums">
            {analytics.impulseCount} / {analytics.daysLogged} days controlled
          </p>
        </div>
        <div className="bg-[#E5F0E9] border border-[#C3D8CB] rounded-xl p-4">
          <p className="text-xs font-semibold text-[#14533C]">Avg Sleep</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0E261C] mt-1">
            {analytics.avgSleep.toFixed(1)} hrs
          </p>
          <p className="text-xs text-[#456355] mt-0.5">Target: 8.0 hrs / night</p>
        </div>
        <div className="bg-[#E5F0E9] border border-[#C3D8CB] rounded-xl p-4">
          <p className="text-xs font-semibold text-[#14533C]">Latest Body Weight</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0E261C] mt-1">
            {analytics.weightSummary.latestWeight !== null
              ? `${analytics.weightSummary.latestWeight.toFixed(1)} kg`
              : '—'}
          </p>
          <p className="text-xs text-[#456355] mt-0.5 font-mono">
            {analytics.weightSummary.latestDate
              ? `As of ${formatShortDate(analytics.weightSummary.latestDate)}`
              : 'Not recorded yet'}
          </p>
        </div>
      </div>

      {/* 4 Charts Grid (Matching Spreadsheet Dashboard) */}
      {dailyLogs.length === 0 ? (
        <div className="bg-white border border-[#D4E2D9] rounded-xl p-8 text-center">
          <p className="text-sm font-semibold text-[#111C17]">
            Charts will appear once you have logged at least one day
          </p>
          <button
            type="button"
            onClick={onGoToQuickLog}
            className="mt-4 min-h-[42px] px-4 py-2 rounded-lg bg-[#14533C] text-white text-xs font-semibold hover:bg-[#0E3F2D] cursor-pointer"
          >
            Log First Entry
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* 1. Daily Protein Intake Bar Chart */}
          <div className="bg-white border border-[#D4E2D9] rounded-xl p-5">
            <div className="mb-4">
              <h3 className="text-sm font-bold text-[#14533C]">Daily Protein Intake (g)</h3>
              <p className="text-xs text-[#546B60] tabular-nums">
                Average: {Math.round(analytics.avgProtein)}g · Target: 100g/day
              </p>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={proteinChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5EEE8" vertical={false} />
                  <XAxis
                    dataKey="dateLabel"
                    tick={{ fontSize: 11, fill: '#4E655A' }}
                    tickLine={false}
                    axisLine={{ stroke: '#D4E2D9' }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#4E655A' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #C6D8CD',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    formatter={(val) => [`${val} g`, 'Protein']}
                  />
                  <ReferenceLine
                    y={HABIT_TARGETS.proteinDailyGrams}
                    stroke="#0F513B"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                  />
                  <Bar dataKey="protein" fill="#14533C" radius={[4, 4, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 2. Body Weight Trend Line Chart */}
          <div className="bg-white border border-[#D4E2D9] rounded-xl p-5">
            <div className="mb-4">
              <h3 className="text-sm font-bold text-[#14533C]">Body Weight Trend (kg)</h3>
              <p className="text-xs text-[#546B60] tabular-nums">
                {analytics.weightSummary.startingWeight !== null &&
                analytics.weightSummary.latestWeight !== null
                  ? `Tracked from ${analytics.weightSummary.startingWeight.toFixed(1)} kg to ${analytics.weightSummary.latestWeight.toFixed(1)} kg`
                  : 'Log body weight to view trend'}
              </p>
            </div>
            <div className="h-60 w-full">
              {weightChartData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-[#647B70]">
                  No weight entries recorded yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weightChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5EEE8" />
                    <XAxis
                      dataKey="dateLabel"
                      tick={{ fontSize: 11, fill: '#4E655A' }}
                      tickLine={false}
                      axisLine={{ stroke: '#D4E2D9' }}
                    />
                    <YAxis
                      domain={['dataMin - 1', 'dataMax + 1']}
                      tick={{ fontSize: 11, fill: '#4E655A' }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) => Number(v).toFixed(1)}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #C6D8CD',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                      formatter={(val) => [`${Number(val).toFixed(1)} kg`, 'Weight']}
                    />
                    <Line
                      type="monotone"
                      dataKey="weight"
                      stroke="#14533C"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: '#14533C', strokeWidth: 0 }}
                      activeDot={{ r: 5, fill: '#0E3F2D' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* 3. Daily Sleep Duration Area Chart */}
          <div className="bg-white border border-[#D4E2D9] rounded-xl p-5">
            <div className="mb-4">
              <h3 className="text-sm font-bold text-[#14533C]">Daily Sleep Duration (hrs)</h3>
              <p className="text-xs text-[#546B60] tabular-nums">
                Average: {analytics.avgSleep.toFixed(1)} hrs/night · Target: 8.0 hrs
              </p>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sleepChartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5EEE8" vertical={false} />
                  <XAxis
                    dataKey="dateLabel"
                    tick={{ fontSize: 11, fill: '#4E655A' }}
                    tickLine={false}
                    axisLine={{ stroke: '#D4E2D9' }}
                  />
                  <YAxis
                    domain={[0, 12]}
                    tick={{ fontSize: 11, fill: '#4E655A' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #C6D8CD',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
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
                    strokeWidth={2}
                    fill="#8CB59E"
                    fillOpacity={0.42}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 4. Habit Adherence Breakdown Horizontal Bar Chart */}
          <div className="bg-white border border-[#D4E2D9] rounded-xl p-5">
            <div className="mb-4">
              <h3 className="text-sm font-bold text-[#14533C]">Habit Adherence Breakdown (%)</h3>
              <p className="text-xs text-[#546B60] tabular-nums">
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
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5EEE8" horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fontSize: 11, fill: '#4E655A' }}
                    tickLine={false}
                    axisLine={{ stroke: '#D4E2D9' }}
                  />
                  <YAxis
                    type="category"
                    dataKey="habit"
                    width={100}
                    tick={{ fontSize: 11, fill: '#1C3026', fontWeight: 500 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #C6D8CD',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    formatter={(val) => [`${val}%`, 'Adherence']}
                  />
                  <Bar dataKey="pct" fill="#14533C" radius={[0, 4, 4, 0]} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>
      )}

      {/* Bi-Weekly Body Measurements Tracker */}
      <section className="bg-white border border-[#D4E2D9] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E3ECE6] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#14533C]">
              Bi-Weekly Body Measurements Tracker
            </h3>
            <p className="text-xs text-[#546B60] mt-0.5">
              Anthropometric circumference & body composition log every 2 weeks.
            </p>
          </div>
          <button
            type="button"
            onClick={openNewMeasurementForm}
            className="min-h-[42px] px-4 py-2 rounded-lg bg-[#14533C] hover:bg-[#0E3F2D] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Log Check-In</span>
          </button>
        </div>

        {/* 6-Column Measurement KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 bg-[#E5F0E9] border-b border-[#C9DED1] divide-y sm:divide-y-0 sm:divide-x divide-[#C9DED1]">
          <div className="p-3.5">
            <p className="text-[11px] font-semibold text-[#14533C]">Current Weight</p>
            <p className="text-base font-bold font-mono tabular-nums text-[#0E261C] mt-0.5">
              {measurementSummary.currentWeight !== null
                ? `${measurementSummary.currentWeight.toFixed(1)} kg`
                : '—'}
            </p>
          </div>
          <div className="p-3.5">
            <p className="text-[11px] font-semibold text-[#14533C]">Total Weight Change</p>
            <p className="text-base font-bold font-mono tabular-nums text-[#0E261C] mt-0.5">
              {measurementSummary.totalWeightChange !== null
                ? `${measurementSummary.totalWeightChange > 0 ? '+' : ''}${measurementSummary.totalWeightChange.toFixed(1)} kg`
                : '—'}
            </p>
          </div>
          <div className="p-3.5">
            <p className="text-[11px] font-semibold text-[#14533C]">Current Waist</p>
            <p className="text-base font-bold font-mono tabular-nums text-[#0E261C] mt-0.5">
              {measurementSummary.currentWaist !== null
                ? `${measurementSummary.currentWaist.toFixed(1)} in`
                : '—'}
            </p>
          </div>
          <div className="p-3.5">
            <p className="text-[11px] font-semibold text-[#14533C]">Total Waist Change</p>
            <p className="text-base font-bold font-mono tabular-nums text-[#0E261C] mt-0.5">
              {measurementSummary.totalWaistChange !== null
                ? `${measurementSummary.totalWaistChange > 0 ? '+' : ''}${measurementSummary.totalWaistChange.toFixed(1)} in`
                : '—'}
            </p>
          </div>
          <div className="p-3.5">
            <p className="text-[11px] font-semibold text-[#14533C]">Check-Ins Completed</p>
            <p className="text-base font-bold font-mono tabular-nums text-[#0E261C] mt-0.5">
              {measurementSummary.checkInsCompleted}
            </p>
          </div>
          <div className="p-3.5">
            <p className="text-[11px] font-semibold text-[#14533C]">Next Due</p>
            <p className="text-base font-bold font-mono tabular-nums text-[#0E261C] mt-0.5">
              {measurementSummary.nextMeasurementDue ?? '—'}
            </p>
          </div>
        </div>

        {/* Inline Measurement Form */}
        {showMeasForm && (
          <form
            onSubmit={handleSaveMeasurementSubmit}
            className="p-5 bg-[#F8FBF9] border-b border-[#D4E2D9] space-y-4"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#14533C]">
                Record Bi-Weekly Measurement Check-In
              </h4>
              <button
                type="button"
                onClick={() => setShowMeasForm(false)}
                aria-label="Close measurement form"
                className="min-w-[36px] min-h-[36px] rounded-lg hover:bg-[#E5F0E9] flex items-center justify-center text-[#3B5246] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#2A3F35] mb-1">
                  Date
                </label>
                <input
                  type="date"
                  required
                  value={measForm.date}
                  onChange={(e) => setMeasForm((prev) => ({ ...prev, date: e.target.value }))}
                  className="w-full min-h-[40px] rounded-lg border border-[#C6D8CD] bg-white px-2.5 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#2A3F35] mb-1">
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
                  className="w-full min-h-[40px] rounded-lg border border-[#C6D8CD] bg-white px-2.5 text-sm font-mono tabular-nums"
                />
              </div>
              {numericMeasFields.map((f) => (
                <div key={f.key}>
                  <label className="block text-xs font-semibold text-[#2A3F35] mb-1">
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
                    className="w-full min-h-[40px] rounded-lg border border-[#C6D8CD] bg-white px-2.5 text-sm font-mono tabular-nums"
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2A3F35] mb-1">
                Progress / Notes
              </label>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.MEASUREMENT_NOTES_MAX}
                value={measForm.notes}
                onChange={(e) => setMeasForm((prev) => ({ ...prev, notes: e.target.value }))}
                placeholder="e.g. Morning fasted baseline measurements"
                className="w-full min-h-[40px] rounded-lg border border-[#C6D8CD] bg-white px-3 text-sm"
              />
            </div>

            {measError && (
              <p className="text-xs text-rose-700 font-medium">{measError}</p>
            )}

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowMeasForm(false)}
                className="min-h-[40px] px-4 py-2 rounded-lg border border-[#C6D8CD] bg-white text-xs font-semibold text-[#31473C] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={measSaving}
                className="min-h-[40px] px-5 py-2 rounded-lg bg-[#14533C] hover:bg-[#0E3F2D] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
              >
                {measSaving ? 'Saving...' : 'Save Check-In'}
              </button>
            </div>
          </form>
        )}

        {/* Measurement History Table */}
        {sortedMeasurementsAsc.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#546B60]">
            No body measurements logged yet. Tap <strong>Log Check-In</strong> to record your baseline.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#14533C] text-white text-xs font-semibold">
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
              <tbody className="divide-y divide-[#E7EFEA] text-xs font-mono tabular-nums">
                {sortedMeasurementsAsc.map((m) => {
                  const waistDelta =
                    baselineWaist !== null
                      ? Math.round((m.waist - baselineWaist) * 10) / 10
                      : 0;
                  return (
                    <tr key={m.id} className="hover:bg-[#F7FAF8]">
                      <td className="py-3 px-3 font-semibold text-[#111C17] whitespace-nowrap">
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
                      <td className="py-3 px-3 font-sans text-[#3E5549] max-w-[200px] truncate">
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
                              className="px-2 py-1 rounded bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteMeas(null)}
                              className="px-2 py-1 rounded border border-[#C6D8CD] text-[11px] cursor-pointer"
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
                              className="p-1.5 rounded hover:bg-[#E5F0E9] text-[#14533C] cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteMeas(m.id)}
                              aria-label={`Delete measurement ${m.date}`}
                              className="p-1.5 rounded hover:bg-rose-50 text-rose-700 cursor-pointer"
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
        <div className="border-t border-[#E3ECE6] bg-[#F8FBF9]">
          <button
            type="button"
            onClick={() => setShowProtocol((v) => !v)}
            className="w-full px-5 py-3 text-left flex items-center justify-between text-xs font-semibold text-[#14533C] hover:bg-[#EEF6F1] transition-colors cursor-pointer"
          >
            <span>Bi-Weekly Measurement Protocol & Best Practices</span>
            {showProtocol ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {showProtocol && (
            <ol className="px-5 pb-4 text-xs text-[#314D3F] space-y-1.5 list-decimal list-inside leading-relaxed">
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
            </ol>
          )}
        </div>
      </section>

      {/* Full Daily Log History Table */}
      <section className="bg-white border border-[#D4E2D9] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E3ECE6] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#111C17]">Daily Log History</h3>
            <p className="text-xs text-[#546B60] mt-0.5 tabular-nums">
              Showing {filteredHistory.length} of {dailyLogs.length} entries
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-[#6B8276] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search date or notes..."
                className="w-full sm:w-52 min-h-[38px] pl-9 pr-3 rounded-lg border border-[#C6D8CD] text-xs text-[#111C17] placeholder:text-[#7F968A] focus:outline-none focus:ring-2 focus:ring-[#14533C]"
              />
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F1F6F3] overflow-x-auto">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'gym', label: 'Gym' },
                  { id: 'cardio', label: 'Cardio' },
                  { id: 'protein100', label: '100g+' },
                  { id: 'impulse', label: 'Impulse' },
                ] as { id: HistoryFilter; label: string }[]
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setHistoryFilter(f.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    historyFilter === f.id
                      ? 'bg-[#14533C] text-white'
                      : 'text-[#395146] hover:text-[#111C17]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#546B60]">
            No daily logs match your current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#14533C] text-white text-xs font-semibold">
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
              <tbody className="divide-y divide-[#E7EFEA] text-xs">
                {filteredHistory.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F7FAF8] transition-colors">
                    <td className="py-3 px-3 font-mono font-semibold tabular-nums text-[#111C17] whitespace-nowrap">
                      {log.date}
                    </td>
                    <td className="py-3 px-3 text-[#546B60] whitespace-nowrap">
                      {getWeekdayShort(log.date)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap">
                      <span
                        className={
                          log.proteinIntake >= HABIT_TARGETS.proteinDailyGrams
                            ? 'text-[#14533C]'
                            : 'text-[#111C17]'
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
                      className="py-3 px-3 text-[#3A5045] max-w-[180px] truncate"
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
                      className="py-3 px-3 text-[#3A5045] max-w-[200px] truncate"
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
                            className="px-2 py-1 rounded bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteLog(null)}
                            className="px-2 py-1 rounded border border-[#C6D8CD] text-[11px] cursor-pointer"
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
                            className="p-1.5 rounded hover:bg-[#E5F0E9] text-[#14533C] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteLog(log.id)}
                            aria-label={`Delete log for ${log.date}`}
                            className="p-1.5 rounded hover:bg-rose-50 text-rose-700 cursor-pointer"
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
