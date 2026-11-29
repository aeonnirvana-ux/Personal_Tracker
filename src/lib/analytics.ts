import {
  HABIT_TARGETS,
  type BodyMeasurement,
  type DailyLog,
} from '../types/tracker';

export type BenchmarkStatus = 'Exceeding Target' | 'Needs Focus';

export interface BenchmarkRow {
  id: string;
  metric: string;
  targetLabel: string;
  currentLabel: string;
  achievementRate: number; // percentage, e.g. 112.5
  status: BenchmarkStatus;
  cadenceGoal: string;
  insight: string;
}

export interface WeightSummary {
  latestWeight: number | null;
  latestDate: string | null;
  startingWeight: number | null;
  startingDate: string | null;
  weightChange: number | null;
  avgWeight: number | null;
}

export interface WeeklySummaryRow {
  weekKey: string;
  label: string;
  daysLogged: number;
  avgProtein: number;
  gymSessions: number;
  cardioSessions: number;
  typingSessions: number;
  impulseDays: number;
  avgSleep: number;
  isOverall?: boolean;
}

export interface TrackerAnalytics {
  daysLogged: number;
  trackingStreak: number;
  avgProtein: number;
  avgSleep: number;
  gymCount: number;
  gymRate: number;
  cardioCount: number;
  cardioRate: number;
  typingCount: number;
  typingRate: number;
  impulseCount: number;
  impulseRate: number;
  proteinGoalHitCount: number;
  proteinGoalHitRate: number;
  benchmarks: BenchmarkRow[];
  weightSummary: WeightSummary;
  weeklyRows: WeeklySummaryRow[];
}

export interface MeasurementSummary {
  currentWeight: number | null;
  totalWeightChange: number | null;
  currentWaist: number | null;
  totalWaistChange: number | null;
  checkInsCompleted: number;
  nextMeasurementDue: string | null;
}

function parseISODate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function addDaysISO(dateStr: string, days: number): string {
  const dt = parseISODate(dateStr);
  dt.setDate(dt.getDate() + days);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function computeTrackingStreak(sortedAsc: DailyLog[]): number {
  if (sortedAsc.length === 0) return 0;
  let streak = 1;
  for (let i = sortedAsc.length - 1; i > 0; i--) {
    const curr = parseISODate(sortedAsc[i].date);
    const prev = parseISODate(sortedAsc[i - 1].date);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      streak += 1;
    } else if (diffDays > 1) {
      break;
    }
  }
  return streak;
}

function getMondayStart(dateStr: string): string {
  const dt = parseISODate(dateStr);
  const day = dt.getDay(); // 0=Sun, 1=Mon...
  const diff = day === 0 ? -6 : 1 - day;
  dt.setDate(dt.getDate() + diff);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatWeekRange(mondayISO: string): string {
  const start = parseISODate(mondayISO);
  const end = parseISODate(addDaysISO(mondayISO, 6));
  const startStr = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const endStr = end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${startStr} – ${endStr}`;
}

export function computeAnalytics(logs: DailyLog[]): TrackerAnalytics {
  const sortedAsc = [...logs].sort((a, b) => a.date.localeCompare(b.date));
  const daysLogged = sortedAsc.length;

  if (daysLogged === 0) {
    return {
      daysLogged: 0,
      trackingStreak: 0,
      avgProtein: 0,
      avgSleep: 0,
      gymCount: 0,
      gymRate: 0,
      cardioCount: 0,
      cardioRate: 0,
      typingCount: 0,
      typingRate: 0,
      impulseCount: 0,
      impulseRate: 0,
      proteinGoalHitCount: 0,
      proteinGoalHitRate: 0,
      benchmarks: [
        {
          id: 'protein',
          metric: 'Protein Intake',
          targetLabel: `${HABIT_TARGETS.proteinDailyGrams} g`,
          currentLabel: '0.0 g',
          achievementRate: 0,
          status: 'Needs Focus',
          cadenceGoal: 'Daily (7 days/wk)',
          insight: 'Optimal for muscle synthesis & recovery',
        },
        {
          id: 'gym',
          metric: 'Gym Workouts',
          targetLabel: `${HABIT_TARGETS.gymWeeklySessions} days`,
          currentLabel: '0.0 days',
          achievementRate: 0,
          status: 'Needs Focus',
          cadenceGoal: '4 days / week',
          insight: 'Resistance training consistency builds strength',
        },
        {
          id: 'cardio',
          metric: 'Cardio (20–30m Treadmill)',
          targetLabel: `${HABIT_TARGETS.cardioWeeklySessions} days`,
          currentLabel: '0.0 days',
          achievementRate: 0,
          status: 'Needs Focus',
          cadenceGoal: '3 days / week',
          insight: 'Aerobic endurance, recovery & caloric expenditure',
        },
        {
          id: 'typing',
          metric: 'Typing Class',
          targetLabel: `${HABIT_TARGETS.typingWeeklySessions} days`,
          currentLabel: '0.0 days',
          achievementRate: 0,
          status: 'Needs Focus',
          cadenceGoal: '6 days / week (Sun off)',
          insight: 'Daily speed & accuracy compounding (Mon–Sat)',
        },
        {
          id: 'impulse',
          metric: 'Impulse Control',
          targetLabel: `${HABIT_TARGETS.impulseWeeklyDays} days`,
          currentLabel: '0.0 days',
          achievementRate: 0,
          status: 'Needs Focus',
          cadenceGoal: 'Daily (7 days/wk)',
          insight: 'Mindfulness, discipline & daily self-regulation',
        },
        {
          id: 'sleep',
          metric: 'Sleep Duration',
          targetLabel: `${HABIT_TARGETS.sleepDailyHours.toFixed(1)} hrs`,
          currentLabel: '0.0 hrs',
          achievementRate: 0,
          status: 'Needs Focus',
          cadenceGoal: 'Daily (7 days/wk)',
          insight: 'Restorative sleep baseline supports recovery',
        },
      ],
      weightSummary: {
        latestWeight: null,
        latestDate: null,
        startingWeight: null,
        startingDate: null,
        weightChange: null,
        avgWeight: null,
      },
      weeklyRows: [],
    };
  }

  const totalProtein = sortedAsc.reduce((acc, l) => acc + l.proteinIntake, 0);
  const totalSleep = sortedAsc.reduce((acc, l) => acc + l.sleepHours, 0);
  const gymCount = sortedAsc.filter((l) => l.gymAttended).length;
  const cardioCount = sortedAsc.filter((l) => l.cardioCompleted).length;
  const typingCount = sortedAsc.filter((l) => l.typingClass).length;
  const impulseCount = sortedAsc.filter((l) => l.impulseControl).length;
  const proteinGoalHitCount = sortedAsc.filter(
    (l) => l.proteinIntake >= HABIT_TARGETS.proteinDailyGrams
  ).length;

  const avgProtein = totalProtein / daysLogged;
  const avgSleep = totalSleep / daysLogged;

  // Weekly pace normalized per 7 days (exact spreadsheet pacing formula)
  const gymPacePerWeek = (gymCount / daysLogged) * 7;
  const cardioPacePerWeek = (cardioCount / daysLogged) * 7;
  const typingPacePerWeek = (typingCount / daysLogged) * 7;
  const impulsePacePerWeek = (impulseCount / daysLogged) * 7;

  const proteinAch = (avgProtein / HABIT_TARGETS.proteinDailyGrams) * 100;
  const gymAch = (gymPacePerWeek / HABIT_TARGETS.gymWeeklySessions) * 100;
  const cardioAch = (cardioPacePerWeek / HABIT_TARGETS.cardioWeeklySessions) * 100;
  const typingAch = (typingPacePerWeek / HABIT_TARGETS.typingWeeklySessions) * 100;
  const impulseAch = (impulsePacePerWeek / HABIT_TARGETS.impulseWeeklyDays) * 100;
  const sleepAch = (avgSleep / HABIT_TARGETS.sleepDailyHours) * 100;

  const toStatus = (rate: number): BenchmarkStatus =>
    rate >= 100 ? 'Exceeding Target' : 'Needs Focus';

  const benchmarks: BenchmarkRow[] = [
    {
      id: 'protein',
      metric: 'Protein Intake',
      targetLabel: `${HABIT_TARGETS.proteinDailyGrams} g`,
      currentLabel: `${avgProtein.toFixed(1)} g`,
      achievementRate: proteinAch,
      status: toStatus(proteinAch),
      cadenceGoal: 'Daily (7 days/wk)',
      insight:
        proteinAch >= 100
          ? 'Meeting daily muscle synthesis & recovery target'
          : `${proteinGoalHitCount} of ${daysLogged} days hit ${HABIT_TARGETS.proteinDailyGrams}g+ goal`,
    },
    {
      id: 'gym',
      metric: 'Gym Workouts',
      targetLabel: `${HABIT_TARGETS.gymWeeklySessions} days/wk`,
      currentLabel: `${gymPacePerWeek.toFixed(1)} days/wk`,
      achievementRate: gymAch,
      status: toStatus(gymAch),
      cadenceGoal: '4 days / week',
      insight:
        gymAch >= 100
          ? 'Resistance training consistency is strong'
          : `${gymCount} of ${daysLogged} logged days completed`,
    },
    {
      id: 'cardio',
      metric: 'Cardio (20–30m Treadmill)',
      targetLabel: `${HABIT_TARGETS.cardioWeeklySessions} days/wk`,
      currentLabel: `${cardioPacePerWeek.toFixed(1)} days/wk`,
      achievementRate: cardioAch,
      status: toStatus(cardioAch),
      cadenceGoal: '3 days / week',
      insight:
        cardioAch >= 100
          ? 'Aerobic endurance & caloric expenditure on target'
          : `${cardioCount} treadmill sessions logged so far`,
    },
    {
      id: 'typing',
      metric: 'Typing Class',
      targetLabel: `${HABIT_TARGETS.typingWeeklySessions} days/wk`,
      currentLabel: `${typingPacePerWeek.toFixed(1)} days/wk`,
      achievementRate: typingAch,
      status: toStatus(typingAch),
      cadenceGoal: '6 days / week (Sun off)',
      insight:
        typingAch >= 100
          ? 'Typing speed practice cadence on target'
          : `${typingCount} sessions logged across ${daysLogged} days`,
    },
    {
      id: 'impulse',
      metric: 'Impulse Control',
      targetLabel: `${HABIT_TARGETS.impulseWeeklyDays} days/wk`,
      currentLabel: `${impulsePacePerWeek.toFixed(1)} days/wk`,
      achievementRate: impulseAch,
      status: toStatus(impulseAch),
      cadenceGoal: 'Daily (7 days/wk)',
      insight:
        impulseAch >= 100
          ? 'Full mindfulness & daily impulse discipline'
          : `${impulseCount} of ${daysLogged} days controlled`,
    },
    {
      id: 'sleep',
      metric: 'Sleep Duration',
      targetLabel: `${HABIT_TARGETS.sleepDailyHours.toFixed(1)} hrs`,
      currentLabel: `${avgSleep.toFixed(1)} hrs`,
      achievementRate: sleepAch,
      status: toStatus(sleepAch),
      cadenceGoal: 'Daily (7 days/wk)',
      insight:
        sleepAch >= 100
          ? 'Restorative sleep baseline is solid'
          : 'Aim for earlier wind-down to hit 8.0 hrs/night',
    },
  ];

  // Weight summary
  const weighedLogs = sortedAsc.filter(
    (l): l is DailyLog & { bodyWeight: number } => l.bodyWeight !== null
  );
  const weightSummary: WeightSummary =
    weighedLogs.length > 0
      ? {
          startingWeight: weighedLogs[0].bodyWeight,
          startingDate: weighedLogs[0].date,
          latestWeight: weighedLogs[weighedLogs.length - 1].bodyWeight,
          latestDate: weighedLogs[weighedLogs.length - 1].date,
          weightChange:
            Math.round(
              (weighedLogs[weighedLogs.length - 1].bodyWeight - weighedLogs[0].bodyWeight) * 10
            ) / 10,
          avgWeight:
            Math.round(
              (weighedLogs.reduce((acc, l) => acc + l.bodyWeight, 0) / weighedLogs.length) * 10
            ) / 10,
        }
      : {
          latestWeight: null,
          latestDate: null,
          startingWeight: null,
          startingDate: null,
          weightChange: null,
          avgWeight: null,
        };

  // Weekly aggregation (Monday - Sunday buckets, newest week first + Overall row)
  const weekBuckets = new Map<string, DailyLog[]>();
  for (const log of sortedAsc) {
    const mon = getMondayStart(log.date);
    const arr = weekBuckets.get(mon) ?? [];
    arr.push(log);
    weekBuckets.set(mon, arr);
  }

  const sortedWeeks = Array.from(weekBuckets.entries()).sort((a, b) =>
    b[0].localeCompare(a[0])
  );

  const weeklyRows: WeeklySummaryRow[] = sortedWeeks.map(([mon, items], idx) => ({
    weekKey: mon,
    label: idx === 0 ? `Latest Week (${formatWeekRange(mon)})` : `Week of ${formatWeekRange(mon)}`,
    daysLogged: items.length,
    avgProtein: Math.round(items.reduce((s, x) => s + x.proteinIntake, 0) / items.length),
    gymSessions: items.filter((x) => x.gymAttended).length,
    cardioSessions: items.filter((x) => x.cardioCompleted).length,
    typingSessions: items.filter((x) => x.typingClass).length,
    impulseDays: items.filter((x) => x.impulseControl).length,
    avgSleep: Math.round((items.reduce((s, x) => s + x.sleepHours, 0) / items.length) * 10) / 10,
  }));

  weeklyRows.push({
    weekKey: 'overall',
    label: 'Overall / Cumulative',
    daysLogged,
    avgProtein: Math.round(avgProtein),
    gymSessions: gymCount,
    cardioSessions: cardioCount,
    typingSessions: typingCount,
    impulseDays: impulseCount,
    avgSleep: Math.round(avgSleep * 10) / 10,
    isOverall: true,
  });

  return {
    daysLogged,
    trackingStreak: computeTrackingStreak(sortedAsc),
    avgProtein,
    avgSleep,
    gymCount,
    gymRate: (gymCount / daysLogged) * 100,
    cardioCount,
    cardioRate: (cardioCount / daysLogged) * 100,
    typingCount,
    typingRate: (typingCount / daysLogged) * 100,
    impulseCount,
    impulseRate: (impulseCount / daysLogged) * 100,
    proteinGoalHitCount,
    proteinGoalHitRate: (proteinGoalHitCount / daysLogged) * 100,
    benchmarks,
    weightSummary,
    weeklyRows,
  };
}

export function computeMeasurementSummary(measurements: BodyMeasurement[]): MeasurementSummary {
  if (measurements.length === 0) {
    return {
      currentWeight: null,
      totalWeightChange: null,
      currentWaist: null,
      totalWaistChange: null,
      checkInsCompleted: 0,
      nextMeasurementDue: null,
    };
  }

  const sortedAsc = [...measurements].sort((a, b) => a.date.localeCompare(b.date));
  const baseline = sortedAsc[0];
  const latest = sortedAsc[sortedAsc.length - 1];

  return {
    currentWeight: latest.bodyWeight,
    totalWeightChange: Math.round((latest.bodyWeight - baseline.bodyWeight) * 10) / 10,
    currentWaist: latest.waist,
    totalWaistChange: Math.round((latest.waist - baseline.waist) * 10) / 10,
    checkInsCompleted: sortedAsc.length,
    nextMeasurementDue: addDaysISO(latest.date, 14),
  };
}
