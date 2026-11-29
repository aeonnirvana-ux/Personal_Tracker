import {
  getWeekdayShort,
  type BodyMeasurement,
  type DailyLog,
} from '../types/tracker';

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerCsvDownload(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportDailyLogsToCsv(logs: DailyLog[]): void {
  const sortedAsc = [...logs].sort((a, b) => a.date.localeCompare(b.date));
  const headers = [
    'Date',
    'Day',
    'Protein Intake (g)',
    'Gym Attended',
    'Cardio (20-30m Treadmill)',
    'Gym Notes / Workout',
    'Typing Class',
    'Typing WPM / Notes',
    'Impulse Control',
    'Sleep (hrs)',
    'Body Weight (kg)',
    'General Notes / Other Habits',
  ];

  const rows = sortedAsc.map((log) => [
    log.date,
    getWeekdayShort(log.date),
    log.proteinIntake,
    log.gymAttended ? 'Yes' : 'No',
    log.cardioCompleted ? 'Yes' : 'No',
    log.gymNotes,
    log.typingClass ? 'Yes' : 'No',
    log.typingNotes,
    log.impulseControl ? 'Yes' : 'No',
    log.sleepHours,
    log.bodyWeight ?? '',
    log.generalNotes,
  ]);

  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];

  const stamp = new Date().toISOString().slice(0, 10);
  triggerCsvDownload(`daily-habit-fitness-logs-${stamp}.csv`, lines.join('\r\n'));
}

export function exportMeasurementsToCsv(measurements: BodyMeasurement[]): void {
  const sortedAsc = [...measurements].sort((a, b) => a.date.localeCompare(b.date));
  const baselineWaist = sortedAsc.length > 0 ? sortedAsc[0].waist : 0;

  const headers = [
    'Date',
    'Bi-Weekly Check-In #',
    'Body Weight (kg)',
    'Biceps (in)',
    'Chest (in)',
    'Shoulder Circumference (in)',
    'Thighs Circumference (in)',
    'Calves Circumference (in)',
    'Neck Circumference (in)',
    'Waist (in)',
    'Waist Change (in)',
    'Progress / Notes',
  ];

  const rows = sortedAsc.map((m) => [
    m.date,
    m.checkInNumber,
    m.bodyWeight,
    m.biceps,
    m.chest,
    m.shoulders,
    m.thighs,
    m.calves,
    m.neck,
    m.waist,
    Math.round((m.waist - baselineWaist) * 10) / 10,
    m.notes,
  ]);

  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];

  const stamp = new Date().toISOString().slice(0, 10);
  triggerCsvDownload(`biweekly-body-measurements-${stamp}.csv`, lines.join('\r\n'));
}
