export interface DailyLogInput {
  date: string; // YYYY-MM-DD
  proteinIntake: number;
  gymAttended: boolean;
  cardioCompleted: boolean;
  gymNotes: string;
  typingClass: boolean;
  typingNotes: string;
  impulseControl: boolean;
  sleepHours: number;
  bodyWeight: number | null;
  generalNotes: string;
}

export interface DailyLog extends DailyLogInput {
  id: string;
  userId: string;
}

export interface BodyMeasurementInput {
  date: string; // YYYY-MM-DD
  checkInNumber: number;
  bodyWeight: number;
  biceps: number;
  chest: number;
  shoulders: number;
  thighs: number;
  calves: number;
  neck: number;
  waist: number;
  notes: string;
}

export interface BodyMeasurement extends BodyMeasurementInput {
  id: string;
  userId: string;
}

export type ActiveTab = 'quick-log' | 'analytics' | 'dashboard';

/**
 * Exact limits synchronized with firebase-blueprint.json & firestore.rules.
 */
export const BLUEPRINT_LIMITS = {
  DATE_PATTERN: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  DISPLAY_NAME_MAX: 120,
  GYM_NOTES_MAX: 300,
  TYPING_NOTES_MAX: 300,
  GENERAL_NOTES_MAX: 500,
  MEASUREMENT_NOTES_MAX: 500,
  PROTEIN_MIN: 0,
  PROTEIN_MAX: 1000,
  SLEEP_MIN: 0,
  SLEEP_MAX: 24,
  WEIGHT_MIN: 20,
  WEIGHT_MAX: 350,
  CIRCUMFERENCE_MIN: 0,
  CIRCUMFERENCE_MAX: 120,
} as const;

/**
 * Exact user targets specified for Analytics & Targets.
 */
export const HABIT_TARGETS = {
  proteinDailyGrams: 100,
  gymWeeklySessions: 4,
  cardioWeeklySessions: 3,
  typingWeeklySessions: 6,
  impulseWeeklyDays: 7,
  sleepDailyHours: 8.0,
} as const;

export function sanitizeDailyLogInput(input: DailyLogInput): DailyLogInput {
  const protein = Number.isFinite(input.proteinIntake)
    ? Math.min(BLUEPRINT_LIMITS.PROTEIN_MAX, Math.max(BLUEPRINT_LIMITS.PROTEIN_MIN, Math.round(input.proteinIntake * 10) / 10))
    : 0;

  const sleep = Number.isFinite(input.sleepHours)
    ? Math.min(BLUEPRINT_LIMITS.SLEEP_MAX, Math.max(BLUEPRINT_LIMITS.SLEEP_MIN, Math.round(input.sleepHours * 10) / 10))
    : 0;

  const weight =
    input.bodyWeight !== null && Number.isFinite(input.bodyWeight)
      ? Math.min(BLUEPRINT_LIMITS.WEIGHT_MAX, Math.max(BLUEPRINT_LIMITS.WEIGHT_MIN, Math.round(input.bodyWeight * 10) / 10))
      : null;

  return {
    date: input.date.trim().slice(0, 10),
    proteinIntake: protein,
    gymAttended: Boolean(input.gymAttended),
    cardioCompleted: Boolean(input.cardioCompleted),
    gymNotes: input.gymNotes.trim().slice(0, BLUEPRINT_LIMITS.GYM_NOTES_MAX),
    typingClass: Boolean(input.typingClass),
    typingNotes: input.typingNotes.trim().slice(0, BLUEPRINT_LIMITS.TYPING_NOTES_MAX),
    impulseControl: Boolean(input.impulseControl),
    sleepHours: sleep,
    bodyWeight: weight,
    generalNotes: input.generalNotes.trim().slice(0, BLUEPRINT_LIMITS.GENERAL_NOTES_MAX),
  };
}

export function sanitizeMeasurementInput(input: BodyMeasurementInput): BodyMeasurementInput {
  const clampCirc = (v: number) =>
    Number.isFinite(v)
      ? Math.min(BLUEPRINT_LIMITS.CIRCUMFERENCE_MAX, Math.max(BLUEPRINT_LIMITS.CIRCUMFERENCE_MIN, Math.round(v * 10) / 10))
      : 0;

  const weight = Number.isFinite(input.bodyWeight)
    ? Math.min(BLUEPRINT_LIMITS.WEIGHT_MAX, Math.max(BLUEPRINT_LIMITS.WEIGHT_MIN, Math.round(input.bodyWeight * 10) / 10))
    : 70;

  return {
    date: input.date.trim().slice(0, 10),
    checkInNumber: Math.max(1, Math.min(10000, Math.round(input.checkInNumber || 1))),
    bodyWeight: weight,
    biceps: clampCirc(input.biceps),
    chest: clampCirc(input.chest),
    shoulders: clampCirc(input.shoulders),
    thighs: clampCirc(input.thighs),
    calves: clampCirc(input.calves),
    neck: clampCirc(input.neck),
    waist: clampCirc(input.waist),
    notes: input.notes.trim().slice(0, BLUEPRINT_LIMITS.MEASUREMENT_NOTES_MAX),
  };
}

export function getLocalTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getWeekdayShort(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return '';
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { weekday: 'short' });
}

export function formatShortDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
