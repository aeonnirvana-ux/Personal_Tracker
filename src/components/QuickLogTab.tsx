import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Database,
  Loader2,
  Minus,
  Pencil,
  Plus,
  Send,
  X,
} from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  formatShortDate,
  getLocalTodayISO,
  getWeekdayShort,
  type DailyLog,
  type DailyLogInput,
} from '../types/tracker';

interface QuickLogTabProps {
  dailyLogs: DailyLog[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  onSaveLog: (input: DailyLogInput) => Promise<void>;
  onImportBaseline: () => Promise<void>;
  dataLoading: boolean;
}

const SAMPLE_SENTENCES = [
  '110g protein, legs at gym, slept 8.5 hrs, impulse control yes, 95.5 kg',
  '105g protein, 25m treadmill cardio, 42 wpm typing class, slept 8 hrs, impulse control yes',
];

function buildDefaultForm(date: string, lastWeight: number | null): DailyLogInput {
  return {
    date,
    proteinIntake: 0,
    gymAttended: false,
    cardioCompleted: false,
    gymNotes: '',
    typingClass: false,
    typingNotes: '',
    impulseControl: false,
    sleepHours: 8.0,
    bodyWeight: lastWeight,
    generalNotes: '',
  };
}

function getRecentDates(anchorDate: string, count = 7): string[] {
  const [y, m, d] = anchorDate.split('-').map(Number);
  const base = new Date(y, m - 1, d);
  const out: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const dt = new Date(base);
    dt.setDate(base.getDate() - i);
    const yy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    out.push(`${yy}-${mm}-${dd}`);
  }
  return out;
}

export const QuickLogTab: React.FC<QuickLogTabProps> = ({
  dailyLogs,
  selectedDate,
  onSelectDate,
  onSaveLog,
  onImportBaseline,
  dataLoading,
}) => {
  const todayISO = useMemo(() => getLocalTodayISO(), []);
  const existingForDate = useMemo(
    () => dailyLogs.find((l) => l.date === selectedDate) ?? null,
    [dailyLogs, selectedDate]
  );

  const lastRecordedWeight = useMemo(() => {
    const found = dailyLogs.find((l) => l.bodyWeight !== null);
    return found ? found.bodyWeight : null;
  }, [dailyLogs]);

  const [form, setForm] = useState<DailyLogInput>(() =>
    existingForDate
      ? {
          date: existingForDate.date,
          proteinIntake: existingForDate.proteinIntake,
          gymAttended: existingForDate.gymAttended,
          cardioCompleted: existingForDate.cardioCompleted,
          gymNotes: existingForDate.gymNotes,
          typingClass: existingForDate.typingClass,
          typingNotes: existingForDate.typingNotes,
          impulseControl: existingForDate.impulseControl,
          sleepHours: existingForDate.sleepHours,
          bodyWeight: existingForDate.bodyWeight,
          generalNotes: existingForDate.generalNotes,
        }
      : buildDefaultForm(selectedDate, null)
  );
  const [weightText, setWeightText] = useState<string>(
    existingForDate?.bodyWeight !== null && existingForDate?.bodyWeight !== undefined
      ? String(existingForDate.bodyWeight)
      : ''
  );

  // Sync form when selectedDate or existing log changes
  useEffect(() => {
    if (existingForDate) {
      setForm({
        date: existingForDate.date,
        proteinIntake: existingForDate.proteinIntake,
        gymAttended: existingForDate.gymAttended,
        cardioCompleted: existingForDate.cardioCompleted,
        gymNotes: existingForDate.gymNotes,
        typingClass: existingForDate.typingClass,
        typingNotes: existingForDate.typingNotes,
        impulseControl: existingForDate.impulseControl,
        sleepHours: existingForDate.sleepHours,
        bodyWeight: existingForDate.bodyWeight,
        generalNotes: existingForDate.generalNotes,
      });
      setWeightText(existingForDate.bodyWeight !== null ? String(existingForDate.bodyWeight) : '');
    } else {
      setForm(buildDefaultForm(selectedDate, null));
      setWeightText('');
    }
  }, [selectedDate, existingForDate]);

  // AI Natural-Language Box State
  const [aiInput, setAiInput] = useState('');
  const [autoSaveAi, setAutoSaveAi] = useState(true);
  const [aiParsing, setAiParsing] = useState(false);
  const [aiMessage, setAiMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Manual Save & Baseline Import State
  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [importing, setImporting] = useState(false);

  const dateStrip = useMemo(() => {
    const anchor = selectedDate > todayISO ? selectedDate : todayISO;
    return getRecentDates(anchor, 7);
  }, [selectedDate, todayISO]);

  const loggedDatesSet = useMemo(() => new Set(dailyLogs.map((l) => l.date)), [dailyLogs]);

  const handleAiParse = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = aiInput.trim();
    if (!trimmed) {
      setAiMessage({
        type: 'error',
        text: 'Type a quick summary of your day first.',
      });
      return;
    }

    setAiParsing(true);
    setAiMessage(null);
    setSaveFeedback(null);

    try {
      const response = await fetch('/api/parse-log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: trimmed,
          defaultDate: selectedDate,
        }),
      });

      const payload = (await response.json()) as {
        parsed?: DailyLogInput;
        error?: string;
      };

      if (!response.ok || !payload.parsed) {
        throw new Error(payload.error || 'Could not parse your check-in.');
      }

      const parsed = payload.parsed;
      onSelectDate(parsed.date);
      setForm(parsed);
      setWeightText(parsed.bodyWeight !== null ? String(parsed.bodyWeight) : '');

      if (autoSaveAi) {
        await onSaveLog(parsed);
        setAiInput('');
        setAiMessage({
          type: 'success',
          text: `Logged and saved for ${parsed.date}: ${parsed.proteinIntake}g protein, ${parsed.sleepHours}h sleep${parsed.bodyWeight !== null ? `, ${parsed.bodyWeight} kg` : ''}.`,
        });
      } else {
        setAiMessage({
          type: 'success',
          text: `Fields populated for ${parsed.date}. Review below and tap Save Daily Log.`,
        });
      }
    } catch (err: unknown) {
      setAiMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to parse entry right now.',
      });
    } finally {
      setAiParsing(false);
    }
  };

  const handleManualSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveFeedback(null);

    const parsedWeight =
      weightText.trim() === ''
        ? null
        : Number.isFinite(Number(weightText))
          ? Number(weightText)
          : null;

    if (
      parsedWeight !== null &&
      (parsedWeight < BLUEPRINT_LIMITS.WEIGHT_MIN || parsedWeight > BLUEPRINT_LIMITS.WEIGHT_MAX)
    ) {
      setSaveFeedback({
        type: 'error',
        text: `Body weight must be between ${BLUEPRINT_LIMITS.WEIGHT_MIN} and ${BLUEPRINT_LIMITS.WEIGHT_MAX} kg.`,
      });
      setSaving(false);
      return;
    }

    try {
      await onSaveLog({
        ...form,
        date: selectedDate,
        bodyWeight: parsedWeight,
      });
      setSaveFeedback({
        type: 'success',
        text: existingForDate
          ? `Updated daily log for ${selectedDate}.`
          : `Saved daily log for ${selectedDate}.`,
      });
    } catch (err: unknown) {
      setSaveFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save entry.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleImportClick = async () => {
    setImporting(true);
    setSaveFeedback(null);
    try {
      await onImportBaseline();
      setSaveFeedback({
        type: 'success',
        text: 'Imported your 15-day spreadsheet history (Nov 14–28) and baseline body measurements.',
      });
    } catch (err: unknown) {
      setSaveFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to import spreadsheet baseline.',
      });
    } finally {
      setImporting(false);
    }
  };

  const adjustProtein = (delta: number) => {
    setForm((prev) => ({
      ...prev,
      proteinIntake: Math.min(
        BLUEPRINT_LIMITS.PROTEIN_MAX,
        Math.max(0, Math.round((prev.proteinIntake + delta) * 10) / 10)
      ),
    }));
  };

  const adjustSleep = (delta: number) => {
    setForm((prev) => ({
      ...prev,
      sleepHours: Math.min(
        BLUEPRINT_LIMITS.SLEEP_MAX,
        Math.max(0, Math.round((prev.sleepHours + delta) * 10) / 10)
      ),
    }));
  };

  const adjustWeight = (delta: number) => {
    const current = weightText.trim() !== '' ? Number(weightText) : lastRecordedWeight ?? 75;
    if (!Number.isFinite(current)) return;
    const next = Math.min(
      BLUEPRINT_LIMITS.WEIGHT_MAX,
      Math.max(BLUEPRINT_LIMITS.WEIGHT_MIN, Math.round((current + delta) * 10) / 10)
    );
    setWeightText(next.toFixed(1));
  };

  const habitItems: {
    key: 'gymAttended' | 'cardioCompleted' | 'typingClass' | 'impulseControl';
    label: string;
    goal: string;
  }[] = [
    { key: 'gymAttended', label: 'Gym Attended', goal: '4x / week' },
    { key: 'cardioCompleted', label: 'Cardio (20–30m)', goal: '3x / week' },
    { key: 'typingClass', label: 'Typing Class', goal: '6x / week' },
    { key: 'impulseControl', label: 'Impulse Control', goal: '7x / week' },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: AI Quick Box + Fast Tap Manual Form */}
      <div className="lg:col-span-7 space-y-6">
        {/* Natural-Language AI Quick Box */}
        <section className="bg-white border border-[#D4E2D9] rounded-xl overflow-hidden">
          <div className="bg-[#14533C] px-5 py-3.5 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-white">
                Natural-Language AI Log
              </h2>
              <p className="text-xs text-[#C7E0D3] mt-0.5">
                Type your day in one sentence; Gemini fills and saves every metric.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#D8EDE1] whitespace-nowrap shrink-0">
              {selectedDate}
            </span>
          </div>

          <form onSubmit={handleAiParse} className="p-5 space-y-3.5">
            <div>
              <label htmlFor="ai-checkin-input" className="sr-only">
                Describe your daily habits and fitness metrics
              </label>
              <textarea
                id="ai-checkin-input"
                rows={3}
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                placeholder="110g protein, legs at gym, slept 8.5 hrs, impulse control yes, 95.5 kg"
                maxLength={1500}
                className="w-full rounded-lg border border-[#C6D8CD] bg-[#FAFDFB] px-3.5 py-2.5 text-sm text-[#111C17] placeholder:text-[#789084] focus:outline-none focus:ring-2 focus:ring-[#14533C] focus:border-[#14533C] resize-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#546B60] font-medium">Examples:</span>
              {SAMPLE_SENTENCES.map((sample, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setAiInput(sample)}
                  className="text-left px-2.5 py-1.5 rounded-md bg-[#F1F6F3] hover:bg-[#E2EFE7] text-[#14533C] transition-colors truncate max-w-full sm:max-w-[260px] cursor-pointer"
                  title={sample}
                >
                  “{sample}”
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2.5 text-xs text-[#31473C] select-none cursor-pointer min-h-[36px]">
                <input
                  type="checkbox"
                  checked={autoSaveAi}
                  onChange={(e) => setAutoSaveAi(e.target.checked)}
                  className="w-4 h-4 rounded border-[#B5CBBE] text-[#14533C] focus:ring-[#14533C] accent-[#14533C]"
                />
                <span>Auto-save immediately after Gemini fills fields</span>
              </label>

              <button
                type="submit"
                disabled={aiParsing}
                className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#14533C] hover:bg-[#0E3F2D] active:scale-[0.99] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {aiParsing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Parsing...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>{autoSaveAi ? 'Parse & Save' : 'Fill Form'}</span>
                  </>
                )}
              </button>
            </div>

            {aiMessage && (
              <div
                role="status"
                className={`p-3 rounded-lg text-xs font-medium flex items-start gap-2 ${
                  aiMessage.type === 'success'
                    ? 'bg-[#E5F3EC] text-[#0E4A34] border border-[#B9DEC9]'
                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}
              >
                {aiMessage.type === 'success' ? (
                  <Check className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <X className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{aiMessage.text}</span>
              </div>
            )}
          </form>
        </section>

        {/* Fast Tap-Button Manual Entry Form */}
        <section className="bg-white border border-[#D4E2D9] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E3ECE6] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#111C17]">
                Manual Quick Entry
              </h2>
              <p className="text-xs text-[#546B60] mt-0.5">
                {existingForDate
                  ? `Editing saved entry for ${selectedDate} (${getWeekdayShort(selectedDate)})`
                  : `New entry for ${selectedDate} (${getWeekdayShort(selectedDate)})`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="manual-date-picker" className="sr-only">
                Select log date
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-[#14533C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="manual-date-picker"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    if (e.target.value) {
                      onSelectDate(e.target.value);
                      setSaveFeedback(null);
                    }
                  }}
                  className="min-h-[40px] pl-9 pr-3 py-1.5 rounded-lg border border-[#C6D8CD] bg-white text-xs font-mono tabular-nums text-[#111C17] focus:outline-none focus:ring-2 focus:ring-[#14533C]"
                />
              </div>
            </div>
          </div>

          {/* 7-Day Thumb Date Scroller */}
          <div className="px-5 pt-4 pb-2">
            <div className="grid grid-cols-7 gap-1.5">
              {dateStrip.map((d) => {
                const isSelected = d === selectedDate;
                const hasEntry = loggedDatesSet.has(d);
                const dayNum = d.slice(8, 10);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      onSelectDate(d);
                      setSaveFeedback(null);
                    }}
                    className={`min-h-[52px] rounded-lg flex flex-col items-center justify-center transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#14533C] text-white'
                        : hasEntry
                          ? 'bg-[#E6F1EA] text-[#14533C] hover:bg-[#D5E7DC]'
                          : 'bg-[#F5F8F6] text-[#4C6257] hover:bg-[#EAF1EC]'
                    }`}
                  >
                    <span className="text-[11px] opacity-85 leading-none">
                      {getWeekdayShort(d).slice(0, 2)}
                    </span>
                    <span className="text-sm font-semibold font-mono tabular-nums mt-1 leading-none">
                      {dayNum}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <form onSubmit={handleManualSave} className="p-5 space-y-5">
            {/* Protein Intake */}
            <div>
              <div className="flex items-baseline justify-between mb-2">
                <label
                  htmlFor="protein-input"
                  className="text-sm font-semibold text-[#111C17]"
                >
                  Protein Intake (g)
                </label>
                <span className="text-xs text-[#546B60] tabular-nums">
                  Target: 100 g/day
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => adjustProtein(-10)}
                  aria-label="Decrease protein by 10g"
                  className="min-h-[44px] min-w-[44px] rounded-lg border border-[#C6D8CD] bg-white hover:bg-[#F2F7F4] flex items-center justify-center text-[#14533C] cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  id="protein-input"
                  type="number"
                  min={0}
                  max={1000}
                  step={1}
                  value={form.proteinIntake}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      proteinIntake: e.target.value === '' ? 0 : Number(e.target.value),
                    }))
                  }
                  className="flex-1 min-h-[44px] rounded-lg border border-[#C6D8CD] px-3.5 text-base font-mono font-semibold tabular-nums text-[#111C17] focus:outline-none focus:ring-2 focus:ring-[#14533C]"
                />
                <button
                  type="button"
                  onClick={() => adjustProtein(25)}
                  className="min-h-[44px] px-3.5 rounded-lg border border-[#C6D8CD] bg-[#E8F2EC] hover:bg-[#D7E8DC] text-xs font-semibold font-mono text-[#14533C] whitespace-nowrap cursor-pointer"
                >
                  +25g
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2 mt-2">
                {[80, 100, 120, 150].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, proteinIntake: val }))}
                    className={`min-h-[40px] rounded-lg text-xs font-mono font-medium tabular-nums transition-colors cursor-pointer ${
                      form.proteinIntake === val
                        ? 'bg-[#14533C] text-white'
                        : 'bg-[#F3F7F4] text-[#284035] hover:bg-[#E4EFE8]'
                    }`}
                  >
                    {val} g
                  </button>
                ))}
              </div>
            </div>

            {/* 4 Core Yes/No Habit Tap Buttons */}
            <div>
              <p className="text-sm font-semibold text-[#111C17] mb-2">
                Daily Habits
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {habitItems.map((item) => {
                  const active = form[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                      }
                      aria-pressed={active}
                      className={`min-h-[58px] px-4 py-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                        active
                          ? 'bg-[#14533C] border-[#14533C] text-white'
                          : 'bg-white border-[#C9DBD0] text-[#111C17] hover:bg-[#F5F9F6]'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold leading-tight">{item.label}</p>
                        <p
                          className={`text-xs mt-0.5 ${
                            active ? 'text-[#C7E0D3]' : 'text-[#5A7065]'
                          }`}
                        >
                          Goal: {item.goal}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-md whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-white/15 text-white'
                            : 'bg-rose-50 text-rose-800 border border-rose-200/80'
                        }`}
                      >
                        {active ? 'Yes' : 'No'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sleep & Body Weight */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-baseline justify-between mb-2">
                  <label htmlFor="sleep-input" className="text-sm font-semibold text-[#111C17]">
                    Sleep (hrs)
                  </label>
                  <span className="text-xs text-[#546B60] tabular-nums">Target: 8.0 hrs</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => adjustSleep(-0.5)}
                    aria-label="Decrease sleep by 0.5 hours"
                    className="min-h-[44px] min-w-[44px] rounded-lg border border-[#C6D8CD] bg-white hover:bg-[#F2F7F4] flex items-center justify-center text-[#14533C] cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    id="sleep-input"
                    type="number"
                    min={0}
                    max={24}
                    step={0.5}
                    value={form.sleepHours}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        sleepHours: e.target.value === '' ? 0 : Number(e.target.value),
                      }))
                    }
                    className="flex-1 min-h-[44px] rounded-lg border border-[#C6D8CD] px-3 text-base font-mono font-semibold tabular-nums text-[#111C17] focus:outline-none focus:ring-2 focus:ring-[#14533C]"
                  />
                  <button
                    type="button"
                    onClick={() => adjustSleep(0.5)}
                    aria-label="Increase sleep by 0.5 hours"
                    className="min-h-[44px] min-w-[44px] rounded-lg border border-[#C6D8CD] bg-white hover:bg-[#F2F7F4] flex items-center justify-center text-[#14533C] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-1.5 mt-2">
                  {[7.0, 8.0, 8.5, 9.0].map((hrs) => (
                    <button
                      key={hrs}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, sleepHours: hrs }))}
                      className={`min-h-[36px] rounded-md text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                        form.sleepHours === hrs
                          ? 'bg-[#14533C] text-white'
                          : 'bg-[#F3F7F4] text-[#284035] hover:bg-[#E4EFE8]'
                      }`}
                    >
                      {hrs.toFixed(1)}h
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-baseline justify-between mb-2">
                  <label htmlFor="weight-input" className="text-sm font-semibold text-[#111C17]">
                    Body Weight (kg)
                  </label>
                  {lastRecordedWeight !== null ? (
                    <button
                      type="button"
                      onClick={() => setWeightText(lastRecordedWeight.toFixed(1))}
                      className="text-xs font-medium text-[#14533C] hover:underline cursor-pointer tabular-nums"
                    >
                      Use last ({lastRecordedWeight.toFixed(1)} kg)
                    </button>
                  ) : (
                    <span className="text-xs text-[#546B60]">Optional</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => adjustWeight(-0.1)}
                    aria-label="Decrease weight by 0.1 kg"
                    className="min-h-[44px] min-w-[44px] rounded-lg border border-[#C6D8CD] bg-white hover:bg-[#F2F7F4] flex items-center justify-center text-[#14533C] cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    id="weight-input"
                    type="number"
                    min={20}
                    max={350}
                    step={0.1}
                    placeholder="e.g. 95.5"
                    value={weightText}
                    onChange={(e) => setWeightText(e.target.value)}
                    className="flex-1 min-h-[44px] rounded-lg border border-[#C6D8CD] px-3 text-base font-mono font-semibold tabular-nums text-[#111C17] placeholder:text-[#89A094] placeholder:font-normal focus:outline-none focus:ring-2 focus:ring-[#14533C]"
                  />
                  <button
                    type="button"
                    onClick={() => adjustWeight(0.1)}
                    aria-label="Increase weight by 0.1 kg"
                    className="min-h-[44px] min-w-[44px] rounded-lg border border-[#C6D8CD] bg-white hover:bg-[#F2F7F4] flex items-center justify-center text-[#14533C] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Notes Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label htmlFor="gym-notes" className="block text-xs font-semibold text-[#2A3F35] mb-1.5">
                  Gym Notes / Workout
                </label>
                <input
                  id="gym-notes"
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.GYM_NOTES_MAX}
                  value={form.gymNotes}
                  onChange={(e) => setForm((prev) => ({ ...prev, gymNotes: e.target.value }))}
                  placeholder="e.g. Legs, Push day, or Rest day"
                  className="w-full min-h-[42px] rounded-lg border border-[#C6D8CD] px-3 text-sm text-[#111C17] placeholder:text-[#89A094] focus:outline-none focus:ring-2 focus:ring-[#14533C]"
                />
              </div>

              <div>
                <label htmlFor="typing-notes" className="block text-xs font-semibold text-[#2A3F35] mb-1.5">
                  Typing WPM / Notes
                </label>
                <input
                  id="typing-notes"
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.TYPING_NOTES_MAX}
                  value={form.typingNotes}
                  onChange={(e) => setForm((prev) => ({ ...prev, typingNotes: e.target.value }))}
                  placeholder="e.g. 40 WPM English test, 89%"
                  className="w-full min-h-[42px] rounded-lg border border-[#C6D8CD] px-3 text-sm text-[#111C17] placeholder:text-[#89A094] focus:outline-none focus:ring-2 focus:ring-[#14533C]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="general-notes" className="block text-xs font-semibold text-[#2A3F35] mb-1.5">
                General Notes / Other Habits
              </label>
              <input
                id="general-notes"
                type="text"
                maxLength={BLUEPRINT_LIMITS.GENERAL_NOTES_MAX}
                value={form.generalNotes}
                onChange={(e) => setForm((prev) => ({ ...prev, generalNotes: e.target.value }))}
                placeholder="Workshops, travel, recovery notes, or reflections"
                className="w-full min-h-[42px] rounded-lg border border-[#C6D8CD] px-3 text-sm text-[#111C17] placeholder:text-[#89A094] focus:outline-none focus:ring-2 focus:ring-[#14533C]"
              />
            </div>

            {saveFeedback && (
              <div
                role="status"
                className={`p-3 rounded-lg text-xs font-medium flex items-center gap-2 ${
                  saveFeedback.type === 'success'
                    ? 'bg-[#E5F3EC] text-[#0E4A34] border border-[#B9DEC9]'
                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}
              >
                {saveFeedback.type === 'success' ? (
                  <Check className="w-4 h-4 shrink-0" />
                ) : (
                  <X className="w-4 h-4 shrink-0" />
                )}
                <span>{saveFeedback.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#14533C] hover:bg-[#0E3F2D] active:scale-[0.99] text-white text-sm font-semibold transition-all disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>
                  {existingForDate
                    ? `Update Log (${formatShortDate(selectedDate)})`
                    : `Save Daily Log (${formatShortDate(selectedDate)})`}
                </span>
              )}
            </button>
          </form>
        </section>
      </div>

      {/* Right Column: Recent Entries & Optional Spreadsheet Import */}
      <aside className="lg:col-span-5 space-y-6">
        {/* Optional One-Click Spreadsheet History Import when DB is empty */}
        {!dataLoading && dailyLogs.length === 0 && (
          <section className="bg-[#E5F0E9] border border-[#BBD4C4] rounded-xl p-5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#14533C] text-white flex items-center justify-center shrink-0">
                <Database className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-bold text-[#0E3F2D]">
                  Import Your Spreadsheet Baseline
                </h3>
                <p className="text-xs text-[#2E4D3E] mt-1 leading-relaxed">
                  Bring in your 15 days of logs (Nov 14 – Nov 28, 2026) and your Nov 15 baseline body measurements with one click, or start logging fresh today.
                </p>
                <button
                  type="button"
                  onClick={handleImportClick}
                  disabled={importing}
                  className="mt-3.5 min-h-[42px] px-4 py-2 rounded-lg bg-[#14533C] hover:bg-[#0E3F2D] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {importing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Importing 15 Days...</span>
                    </>
                  ) : (
                    <span>Import 15-Day Sheet History</span>
                  )}
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Recent Saved Entries */}
        <section className="bg-white border border-[#D4E2D9] rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E3ECE6] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#111C17]">Recent Entries</h3>
            <span className="text-xs text-[#546B60] tabular-nums">
              {dailyLogs.length} {dailyLogs.length === 1 ? 'day' : 'days'} saved
            </span>
          </div>

          {dataLoading ? (
            <div className="p-5 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 rounded-lg bg-[#F1F6F3] animate-pulse" />
              ))}
            </div>
          ) : dailyLogs.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-sm font-medium text-[#2A3F35]">No daily logs yet</p>
              <p className="text-xs text-[#5A7065] mt-1">
                Use the AI box or tap buttons to record your first entry.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#EBF1ED]">
              {dailyLogs.slice(0, 6).map((log) => {
                const isSelected = log.date === selectedDate;
                return (
                  <li key={log.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectDate(log.date);
                        setSaveFeedback(null);
                      }}
                      className={`w-full px-5 py-3.5 text-left transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                        isSelected ? 'bg-[#EEF6F1]' : 'hover:bg-[#F7FAF8]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm font-semibold text-[#111C17]">
                          <span className="font-mono tabular-nums">{log.date}</span>
                          <span className="text-xs font-normal text-[#5A7065]">
                            {getWeekdayShort(log.date)}
                          </span>
                        </div>
                        <p className="text-xs text-[#4C6257] mt-1 tabular-nums truncate">
                          {log.proteinIntake}g protein · {log.sleepHours.toFixed(1)}h sleep
                          {log.bodyWeight !== null ? ` · ${log.bodyWeight.toFixed(1)} kg` : ''}
                        </p>
                        <p className="text-xs text-[#647B70] mt-0.5 truncate">
                          Gym: {log.gymAttended ? 'Yes' : 'No'} · Cardio:{' '}
                          {log.cardioCompleted ? 'Yes' : 'No'} · Impulse:{' '}
                          {log.impulseControl ? 'Yes' : 'No'}
                        </p>
                      </div>
                      <span className="min-w-[36px] min-h-[36px] rounded-lg border border-[#D4E2D9] bg-white flex items-center justify-center text-[#14533C] shrink-0">
                        <Pencil className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </aside>
    </div>
  );
};
