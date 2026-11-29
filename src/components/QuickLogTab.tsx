import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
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

const APPLE_SPRING = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 34,
  mass: 0.85,
};

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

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

  const [aiInput, setAiInput] = useState('');
  const [autoSaveAi, setAutoSaveAi] = useState(true);
  const [aiParsing, setAiParsing] = useState(false);
  const [aiMessage, setAiMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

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
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: EASE_OUT }}
          className="liquid-glass rounded-[26px] overflow-hidden"
        >
          <div className="liquid-glass-emerald px-5 py-4 flex items-center justify-between gap-4 relative overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full bg-white/10 blur-2xl"
            />
            <div className="relative z-10">
              <h2 className="text-base font-semibold text-white tracking-tight">
                Natural-Language AI Log
              </h2>
              <p className="text-xs text-[#C7E4D5] mt-0.5">
                Type your day in one sentence; Gemini fills and saves every metric.
              </p>
            </div>
            <span className="relative z-10 text-xs font-mono tabular-nums text-[#E0F2E8] whitespace-nowrap shrink-0">
              {selectedDate}
            </span>
          </div>

          <form onSubmit={handleAiParse} className="p-5 space-y-4">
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
                className="w-full rounded-2xl border border-[#C6DBD0]/90 bg-white/80 backdrop-blur-sm px-4 py-3 text-sm text-[#0E1F18] placeholder:text-[#769083] focus:outline-none focus:ring-2 focus:ring-[#14533C]/40 focus:border-[#14533C] transition-shadow resize-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#4B665A] font-medium">Examples:</span>
              {SAMPLE_SENTENCES.map((sample, idx) => (
                <motion.button
                  key={idx}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  transition={APPLE_SPRING}
                  onClick={() => setAiInput(sample)}
                  className="text-left px-3 py-1.5 rounded-xl bg-white/70 hover:bg-white border border-white/90 shadow-2xs text-[#14533C] transition-colors truncate max-w-full sm:max-w-[260px] cursor-pointer"
                  title={sample}
                >
                  “{sample}”
                </motion.button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2.5 text-xs text-[#2B4338] select-none cursor-pointer min-h-[36px]">
                <input
                  type="checkbox"
                  checked={autoSaveAi}
                  onChange={(e) => setAutoSaveAi(e.target.checked)}
                  className="w-4 h-4 rounded border-[#B5CBBE] text-[#14533C] focus:ring-[#14533C] accent-[#14533C]"
                />
                <span>Auto-save immediately after Gemini fills fields</span>
              </label>

              <motion.button
                type="submit"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                transition={APPLE_SPRING}
                disabled={aiParsing}
                className="min-h-[44px] px-5 py-2.5 rounded-2xl liquid-btn-primary text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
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
              </motion.button>
            </div>

            <AnimatePresence>
              {aiMessage && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98 }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  role="status"
                  className={`p-3.5 rounded-2xl text-xs font-medium flex items-start gap-2 backdrop-blur-md ${
                    aiMessage.type === 'success'
                      ? 'bg-[#E2F4EA]/90 text-[#0E4A34] border border-[#B2DEC5]'
                      : 'bg-rose-50/90 text-rose-800 border border-rose-200'
                  }`}
                >
                  {aiMessage.type === 'success' ? (
                    <Check className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <X className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{aiMessage.text}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </form>
        </motion.section>

        {/* Fast Tap-Button Manual Entry Form */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: 0.05, ease: EASE_OUT }}
          className="liquid-glass rounded-[26px] overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-[#14533C]/10 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#0E1F18]">
                Manual Quick Entry
              </h2>
              <p className="text-xs text-[#4B665A] mt-0.5">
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
                  className="min-h-[40px] pl-9 pr-3 py-1.5 rounded-xl border border-white/90 bg-white/80 text-xs font-mono tabular-nums text-[#0E1F18] shadow-2xs focus:outline-none focus:ring-2 focus:ring-[#14533C]/40"
                />
              </div>
            </div>
          </div>

          {/* 7-Day Liquid Glass Sliding Pill Date Strip */}
          <div className="px-5 pt-4 pb-2">
            <div className="grid grid-cols-7 gap-1.5 p-1 rounded-2xl bg-[#DCEBE2]/55 border border-white/70">
              {dateStrip.map((d) => {
                const isSelected = d === selectedDate;
                const hasEntry = loggedDatesSet.has(d);
                const dayNum = d.slice(8, 10);
                return (
                  <motion.button
                    key={d}
                    type="button"
                    whileTap={{ scale: 0.93 }}
                    transition={APPLE_SPRING}
                    onClick={() => {
                      onSelectDate(d);
                      setSaveFeedback(null);
                    }}
                    className={`relative min-h-[52px] rounded-xl flex flex-col items-center justify-center transition-colors cursor-pointer ${
                      isSelected
                        ? 'text-white'
                        : hasEntry
                          ? 'text-[#0F4934] hover:bg-white/60'
                          : 'text-[#4C6559] hover:bg-white/50'
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="active-date-pill"
                        transition={APPLE_SPRING}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-xl liquid-btn-primary"
                      />
                    )}
                    <span className="relative z-10 text-[11px] opacity-85 leading-none">
                      {getWeekdayShort(d).slice(0, 2)}
                    </span>
                    <span className="relative z-10 text-sm font-semibold font-mono tabular-nums mt-1 leading-none">
                      {dayNum}
                    </span>
                    {hasEntry && !isSelected && (
                      <span
                        aria-hidden="true"
                        className="relative z-10 w-3 h-[2px] rounded-full bg-[#14533C]/55 mt-1"
                      />
                    )}
                  </motion.button>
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
                  className="text-sm font-semibold text-[#0E1F18]"
                >
                  Protein Intake (g)
                </label>
                <span className="text-xs text-[#4B665A] tabular-nums">
                  Target: 100 g/day
                </span>
              </div>
              <div className="flex items-center gap-2">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  transition={APPLE_SPRING}
                  onClick={() => adjustProtein(-10)}
                  aria-label="Decrease protein by 10g"
                  className="min-h-[44px] min-w-[44px] rounded-xl border border-white/90 bg-white/80 hover:bg-white shadow-2xs flex items-center justify-center text-[#14533C] cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </motion.button>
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
                  className="flex-1 min-h-[44px] rounded-xl border border-[#C6DBD0] bg-white/85 px-3.5 text-base font-mono font-semibold tabular-nums text-[#0E1F18] focus:outline-none focus:ring-2 focus:ring-[#14533C]/40"
                />
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  transition={APPLE_SPRING}
                  onClick={() => adjustProtein(25)}
                  className="min-h-[44px] px-3.5 rounded-xl bg-[#E0EFE6]/90 hover:bg-[#D2E7DA] border border-white/80 text-xs font-semibold font-mono text-[#14533C] whitespace-nowrap cursor-pointer"
                >
                  +25g
                </motion.button>
              </div>
              <div className="grid grid-cols-4 gap-2 mt-2">
                {[80, 100, 120, 150].map((val) => {
                  const active = form.proteinIntake === val;
                  return (
                    <motion.button
                      key={val}
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      transition={APPLE_SPRING}
                      onClick={() => setForm((prev) => ({ ...prev, proteinIntake: val }))}
                      className={`min-h-[40px] rounded-xl text-xs font-mono font-semibold tabular-nums transition-all cursor-pointer ${
                        active
                          ? 'liquid-btn-primary text-white'
                          : 'bg-white/70 hover:bg-white border border-white/85 text-[#1E3B2E]'
                      }`}
                    >
                      {val} g
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* 4 Core Yes/No Habit Tap Cards */}
            <div>
              <p className="text-sm font-semibold text-[#0E1F18] mb-2">
                Daily Habits
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {habitItems.map((item) => {
                  const active = form[item.key];
                  return (
                    <motion.button
                      key={item.key}
                      type="button"
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.97 }}
                      transition={APPLE_SPRING}
                      onClick={() =>
                        setForm((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                      }
                      aria-pressed={active}
                      className={`min-h-[60px] px-4 py-3 rounded-2xl text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                        active
                          ? 'liquid-glass-emerald text-white'
                          : 'bg-white/75 hover:bg-white border border-white/90 shadow-2xs text-[#0E1F18]'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold leading-tight">{item.label}</p>
                        <p
                          className={`text-xs mt-0.5 ${
                            active ? 'text-[#C7E4D5]' : 'text-[#526D61]'
                          }`}
                        >
                          Goal: {item.goal}
                        </p>
                      </div>
                      <motion.span
                        key={active ? 'yes' : 'no'}
                        initial={{ scale: 0.85, opacity: 0.7 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={APPLE_SPRING}
                        className={`text-xs font-semibold px-2.5 py-1 rounded-lg whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                          active
                            ? 'bg-white/18 text-white'
                            : 'bg-rose-50/90 text-rose-800 border border-rose-200/80'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                        {active ? 'Yes' : 'No'}
                      </motion.span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Sleep & Body Weight */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-baseline justify-between mb-2">
                  <label htmlFor="sleep-input" className="text-sm font-semibold text-[#0E1F18]">
                    Sleep (hrs)
                  </label>
                  <span className="text-xs text-[#4B665A] tabular-nums">Target: 8.0 hrs</span>
                </div>
                <div className="flex items-center gap-2">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    transition={APPLE_SPRING}
                    onClick={() => adjustSleep(-0.5)}
                    aria-label="Decrease sleep by 0.5 hours"
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-white/90 bg-white/80 hover:bg-white shadow-2xs flex items-center justify-center text-[#14533C] cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </motion.button>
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
                    className="flex-1 min-h-[44px] rounded-xl border border-[#C6DBD0] bg-white/85 px-3 text-base font-mono font-semibold tabular-nums text-[#0E1F18] focus:outline-none focus:ring-2 focus:ring-[#14533C]/40"
                  />
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    transition={APPLE_SPRING}
                    onClick={() => adjustSleep(0.5)}
                    aria-label="Increase sleep by 0.5 hours"
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-white/90 bg-white/80 hover:bg-white shadow-2xs flex items-center justify-center text-[#14533C] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </motion.button>
                </div>
                <div className="grid grid-cols-4 gap-1.5 mt-2">
                  {[7.0, 8.0, 8.5, 9.0].map((hrs) => {
                    const active = form.sleepHours === hrs;
                    return (
                      <motion.button
                        key={hrs}
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        transition={APPLE_SPRING}
                        onClick={() => setForm((prev) => ({ ...prev, sleepHours: hrs }))}
                        className={`min-h-[36px] rounded-xl text-xs font-mono font-semibold tabular-nums transition-all cursor-pointer ${
                          active
                            ? 'liquid-btn-primary text-white'
                            : 'bg-white/70 hover:bg-white border border-white/85 text-[#1E3B2E]'
                        }`}
                      >
                        {hrs.toFixed(1)}h
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-baseline justify-between mb-2">
                  <label htmlFor="weight-input" className="text-sm font-semibold text-[#0E1F18]">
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
                    <span className="text-xs text-[#4B665A]">Optional</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    transition={APPLE_SPRING}
                    onClick={() => adjustWeight(-0.1)}
                    aria-label="Decrease weight by 0.1 kg"
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-white/90 bg-white/80 hover:bg-white shadow-2xs flex items-center justify-center text-[#14533C] cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </motion.button>
                  <input
                    id="weight-input"
                    type="number"
                    min={20}
                    max={350}
                    step={0.1}
                    placeholder="e.g. 95.5"
                    value={weightText}
                    onChange={(e) => setWeightText(e.target.value)}
                    className="flex-1 min-h-[44px] rounded-xl border border-[#C6DBD0] bg-white/85 px-3 text-base font-mono font-semibold tabular-nums text-[#0E1F18] placeholder:text-[#829C8F] placeholder:font-normal focus:outline-none focus:ring-2 focus:ring-[#14533C]/40"
                  />
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    transition={APPLE_SPRING}
                    onClick={() => adjustWeight(0.1)}
                    aria-label="Increase weight by 0.1 kg"
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-white/90 bg-white/80 hover:bg-white shadow-2xs flex items-center justify-center text-[#14533C] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </motion.button>
                </div>
              </div>
            </div>

            {/* Notes Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label htmlFor="gym-notes" className="block text-xs font-semibold text-[#233B30] mb-1.5">
                  Gym Notes / Workout
                </label>
                <input
                  id="gym-notes"
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.GYM_NOTES_MAX}
                  value={form.gymNotes}
                  onChange={(e) => setForm((prev) => ({ ...prev, gymNotes: e.target.value }))}
                  placeholder="e.g. Legs, Push day, or Rest day"
                  className="w-full min-h-[42px] rounded-xl border border-[#C6DBD0] bg-white/85 px-3.5 text-sm text-[#0E1F18] placeholder:text-[#829C8F] focus:outline-none focus:ring-2 focus:ring-[#14533C]/40"
                />
              </div>

              <div>
                <label htmlFor="typing-notes" className="block text-xs font-semibold text-[#233B30] mb-1.5">
                  Typing WPM / Notes
                </label>
                <input
                  id="typing-notes"
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.TYPING_NOTES_MAX}
                  value={form.typingNotes}
                  onChange={(e) => setForm((prev) => ({ ...prev, typingNotes: e.target.value }))}
                  placeholder="e.g. 40 WPM English test, 89%"
                  className="w-full min-h-[42px] rounded-xl border border-[#C6DBD0] bg-white/85 px-3.5 text-sm text-[#0E1F18] placeholder:text-[#829C8F] focus:outline-none focus:ring-2 focus:ring-[#14533C]/40"
                />
              </div>
            </div>

            <div>
              <label htmlFor="general-notes" className="block text-xs font-semibold text-[#233B30] mb-1.5">
                General Notes / Other Habits
              </label>
              <input
                id="general-notes"
                type="text"
                maxLength={BLUEPRINT_LIMITS.GENERAL_NOTES_MAX}
                value={form.generalNotes}
                onChange={(e) => setForm((prev) => ({ ...prev, generalNotes: e.target.value }))}
                placeholder="Workshops, travel, recovery notes, or reflections"
                className="w-full min-h-[42px] rounded-xl border border-[#C6DBD0] bg-white/85 px-3.5 text-sm text-[#0E1F18] placeholder:text-[#829C8F] focus:outline-none focus:ring-2 focus:ring-[#14533C]/40"
              />
            </div>

            <AnimatePresence>
              {saveFeedback && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98 }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  role="status"
                  className={`p-3.5 rounded-2xl text-xs font-medium flex items-center gap-2 ${
                    saveFeedback.type === 'success'
                      ? 'bg-[#E2F4EA]/90 text-[#0E4A34] border border-[#B2DEC5]'
                      : 'bg-rose-50/90 text-rose-800 border border-rose-200'
                  }`}
                >
                  {saveFeedback.type === 'success' ? (
                    <Check className="w-4 h-4 shrink-0" />
                  ) : (
                    <X className="w-4 h-4 shrink-0" />
                  )}
                  <span>{saveFeedback.text}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              type="submit"
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.975 }}
              transition={APPLE_SPRING}
              disabled={saving}
              className="w-full min-h-[50px] px-5 py-3 rounded-2xl liquid-btn-primary text-white text-sm font-semibold transition-all disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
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
            </motion.button>
          </form>
        </motion.section>
      </div>

      {/* Right Column: Recent Entries & Optional Spreadsheet Import */}
      <aside className="lg:col-span-5 space-y-6">
        {!dataLoading && dailyLogs.length === 0 && (
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.06, ease: EASE_OUT }}
            className="liquid-glass-tint rounded-[24px] p-5"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl liquid-btn-primary text-white flex items-center justify-center shrink-0">
                <Database className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-bold text-[#0E3F2D]">
                  Import Your Spreadsheet Baseline
                </h3>
                <p className="text-xs text-[#2B4B3C] mt-1 leading-relaxed">
                  Bring in your 15 days of logs (Nov 14 – Nov 28, 2026) and your Nov 15 baseline body measurements with one click, or start logging fresh today.
                </p>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  transition={APPLE_SPRING}
                  onClick={handleImportClick}
                  disabled={importing}
                  className="mt-3.5 min-h-[42px] px-4 py-2 rounded-xl liquid-btn-primary text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {importing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Importing 15 Days...</span>
                    </>
                  ) : (
                    <span>Import 15-Day Sheet History</span>
                  )}
                </motion.button>
              </div>
            </div>
          </motion.section>
        )}

        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: 0.08, ease: EASE_OUT }}
          className="liquid-glass rounded-[26px] overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-[#14533C]/10 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#0E1F18]">Recent Entries</h3>
            <span className="text-xs text-[#4B665A] tabular-nums">
              {dailyLogs.length} {dailyLogs.length === 1 ? 'day' : 'days'} saved
            </span>
          </div>

          {dataLoading ? (
            <div className="p-5 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 rounded-2xl bg-white/60 animate-pulse" />
              ))}
            </div>
          ) : dailyLogs.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-sm font-medium text-[#223B30]">No daily logs yet</p>
              <p className="text-xs text-[#546E62] mt-1">
                Use the AI box or tap buttons to record your first entry.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#14533C]/8">
              {dailyLogs.slice(0, 6).map((log) => {
                const isSelected = log.date === selectedDate;
                return (
                  <li key={log.id}>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.985 }}
                      transition={APPLE_SPRING}
                      onClick={() => {
                        onSelectDate(log.date);
                        setSaveFeedback(null);
                      }}
                      className={`w-full px-5 py-3.5 text-left transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                        isSelected
                          ? 'bg-[#DFF0E6]/75'
                          : 'hover:bg-white/65'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm font-semibold text-[#0E1F18]">
                          <span className="font-mono tabular-nums">{log.date}</span>
                          <span className="text-xs font-normal text-[#526D61]">
                            {getWeekdayShort(log.date)}
                          </span>
                        </div>
                        <p className="text-xs text-[#435E52] mt-1 tabular-nums truncate">
                          {log.proteinIntake}g protein · {log.sleepHours.toFixed(1)}h sleep
                          {log.bodyWeight !== null ? ` · ${log.bodyWeight.toFixed(1)} kg` : ''}
                        </p>
                        <p className="text-xs text-[#5D766A] mt-0.5 truncate">
                          Gym: {log.gymAttended ? 'Yes' : 'No'} · Cardio:{' '}
                          {log.cardioCompleted ? 'Yes' : 'No'} · Impulse:{' '}
                          {log.impulseControl ? 'Yes' : 'No'}
                        </p>
                      </div>
                      <span className="min-w-[36px] min-h-[36px] rounded-xl border border-white/90 bg-white/80 shadow-2xs flex items-center justify-center text-[#14533C] shrink-0">
                        <Pencil className="w-3.5 h-3.5" />
                      </span>
                    </motion.button>
                  </li>
                );
              })}
            </ul>
          )}
        </motion.section>
      </aside>
    </div>
  );
};
