import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar,
  Check,
  Database,
  Dumbbell,
  Flame,
  Keyboard,
  Loader2,
  Moon,
  Pencil,
  ShieldCheck,
  Sparkles,
  Utensils,
  Weight,
  X,
} from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  formatShortDate,
  getLocalTodayISO,
  getWeekdayShort,
  HABIT_TARGETS,
  type DailyLog,
  type DailyLogInput,
} from '../types/tracker';
import {
  ActivityRing,
  AppleSwitch,
  IOS_EASE,
  IOS_SPRING,
  ParallaxCard,
  ParallaxDepth,
  TactileStepper,
} from './AppleUI';

interface QuickLogTabProps {
  dailyLogs: DailyLog[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  onSaveLog: (input: DailyLogInput) => Promise<void>;
  onImportBaseline: () => Promise<void>;
  dataLoading: boolean;
}

const SAMPLE_SENTENCES = [
  '112g protein, legs at gym, slept 8.5 hrs, impulse control yes, 95.4 kg',
  '105g protein, 25m treadmill cardio, 44 wpm typing class, slept 8 hrs, impulse control yes',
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
  const [aiFocused, setAiFocused] = useState(false);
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

  // Compute trailing 7-day habit completion counts for live Apple Fitness Rings
  const recentWeekCounts = useMemo(() => {
    const weekSet = new Set(dateStrip);
    const weekLogs = dailyLogs.filter((l) => weekSet.has(l.date) && l.date !== selectedDate);
    return {
      gym: weekLogs.filter((l) => l.gymAttended).length + (form.gymAttended ? 1 : 0),
      cardio: weekLogs.filter((l) => l.cardioCompleted).length + (form.cardioCompleted ? 1 : 0),
      typing: weekLogs.filter((l) => l.typingClass).length + (form.typingClass ? 1 : 0),
      impulse: weekLogs.filter((l) => l.impulseControl).length + (form.impulseControl ? 1 : 0),
    };
  }, [dailyLogs, dateStrip, selectedDate, form.gymAttended, form.cardioCompleted, form.typingClass, form.impulseControl]);

  const handleAiParse = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = aiInput.trim();
    if (!trimmed) {
      setAiMessage({
        type: 'error',
        text: 'Describe your day in one quick sentence first.',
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
          text: `Saved for ${parsed.date}: ${parsed.proteinIntake}g protein, ${parsed.sleepHours}h sleep${parsed.bodyWeight !== null ? `, ${parsed.bodyWeight} kg` : ''}.`,
        });
      } else {
        setAiMessage({
          type: 'success',
          text: `Populated fields for ${parsed.date}. Review your rings below and tap Save Daily Log.`,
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

  const proteinPct = Math.min(100, Math.round((form.proteinIntake / HABIT_TARGETS.proteinDailyGrams) * 100));
  const sleepPct = Math.min(100, Math.round((form.sleepHours / HABIT_TARGETS.sleepDailyHours) * 100));
  const habitsCompletedToday = [
    form.gymAttended,
    form.cardioCompleted,
    form.typingClass,
    form.impulseControl,
  ].filter(Boolean).length;

  const habitItems: {
    key: 'gymAttended' | 'cardioCompleted' | 'typingClass' | 'impulseControl';
    label: string;
    goalLabel: string;
    weekCount: number;
    weekGoal: number;
    color: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    {
      key: 'gymAttended',
      label: 'Gym Session',
      goalLabel: '4x / week',
      weekCount: recentWeekCounts.gym,
      weekGoal: 4,
      color: '#20C478',
      icon: Dumbbell,
    },
    {
      key: 'cardioCompleted',
      label: 'Zone 2 Cardio',
      goalLabel: '3x / week · 20–30m',
      weekCount: recentWeekCounts.cardio,
      weekGoal: 3,
      color: '#2997FF',
      icon: Flame,
    },
    {
      key: 'typingClass',
      label: 'Typing Practice',
      goalLabel: '6x / week',
      weekCount: recentWeekCounts.typing,
      weekGoal: 6,
      color: '#A855F7',
      icon: Keyboard,
    },
    {
      key: 'impulseControl',
      label: 'Impulse Control',
      goalLabel: '7x / week',
      weekCount: recentWeekCounts.impulse,
      weekGoal: 7,
      color: '#F59E0B',
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Apple Intelligence Siri Pill + Tactile Health Controls */}
      <div className="lg:col-span-7 space-y-6">
        {/* Apple Intelligence / Siri Natural-Language Log Card */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: IOS_EASE }}
          data-active={aiParsing || aiFocused ? 'true' : 'false'}
          className="siri-intelligence-shell"
        >
          <div className="siri-intelligence-inner p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#18B877] via-[#2997FF] to-[#A855F7] flex items-center justify-center text-white shadow-sm">
                  <Sparkles className="w-3.5 h-3.5" />
                </span>
                <div>
                  <h2 className="text-[15px] font-semibold text-[var(--text-primary)] leading-tight">
                    Apple Intelligence Log
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Describe your day in one sentence—Gemini populates every metric.
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full ios-inset text-[11px] font-semibold sf-rounded text-[var(--text-secondary)] shrink-0">
                {formatShortDate(selectedDate)}
              </span>
            </div>

            <form onSubmit={handleAiParse} className="space-y-3.5">
              <div>
                <label htmlFor="ai-checkin-input" className="sr-only">
                  Describe your daily habits and fitness metrics
                </label>
                <textarea
                  id="ai-checkin-input"
                  rows={2}
                  value={aiInput}
                  onFocus={() => setAiFocused(true)}
                  onBlur={() => setAiFocused(false)}
                  onChange={(e) => setAiInput(e.target.value)}
                  placeholder="“112g protein, legs at gym, slept 8.5 hrs, impulse control yes, 95.4 kg”"
                  maxLength={1500}
                  className="w-full rounded-[20px] ios-input px-4 py-3 text-[14.5px] leading-relaxed placeholder:text-[var(--text-tertiary)] resize-none"
                />
              </div>

              {/* Suggestion Capsules */}
              <div className="flex flex-wrap items-center gap-1.5">
                {SAMPLE_SENTENCES.map((sample, idx) => (
                  <motion.button
                    key={idx}
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    transition={IOS_SPRING}
                    onClick={() => setAiInput(sample)}
                    className="text-left px-3 py-1.5 rounded-full ios-inset hover:bg-[var(--bg-inset-hover)] text-[11.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors truncate max-w-full sm:max-w-[285px] cursor-pointer"
                    title={sample}
                  >
                    “{sample}”
                  </motion.button>
                ))}
              </div>

              {/* iOS 27 Switch + Prominent Glass Button */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2.5">
                  <AppleSwitch
                    id="siri-autosave-switch"
                    checked={autoSaveAi}
                    onChange={setAutoSaveAi}
                    label="Auto-save immediately after Gemini fills fields"
                  />
                  <label
                    htmlFor="siri-autosave-switch"
                    onClick={() => setAutoSaveAi((v) => !v)}
                    className="text-xs font-medium text-[var(--text-secondary)] cursor-pointer select-none"
                  >
                    Auto-save on parse
                  </label>
                </div>

                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.95 }}
                  transition={IOS_SPRING}
                  disabled={aiParsing}
                  className="min-h-[42px] px-5 py-2 rounded-full liquid-btn-primary text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer"
                >
                  {aiParsing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Analyzing...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>{autoSaveAi ? 'Log Day' : 'Fill Rings'}</span>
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
                    transition={{ duration: 0.2, ease: IOS_EASE }}
                    role="status"
                    className={`p-3.5 rounded-[18px] text-xs font-medium flex items-start gap-2 ${
                      aiMessage.type === 'success'
                        ? 'bg-[#20C478]/14 text-[var(--text-accent)] border border-[#20C478]/30'
                        : 'bg-rose-500/12 text-rose-600 dark:text-rose-300 border border-rose-500/30'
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
          </div>
        </motion.section>

        {/* Manual Apple Health Vitals & Habit Rings Sheet */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.04, ease: IOS_EASE }}
          className="liquid-glass rounded-[30px] overflow-hidden"
        >
          {/* Sheet Header + Date Picker */}
          <div className="px-5 sm:px-6 py-4 border-b border-[var(--glass-border-subtle)] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
                Daily Vitals & Rings
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {existingForDate
                  ? `Editing saved check-in · ${formatShortDate(selectedDate)} (${getWeekdayShort(selectedDate)})`
                  : `New check-in · ${formatShortDate(selectedDate)} (${getWeekdayShort(selectedDate)})`}
              </p>
            </div>

            <div className="relative">
              <label htmlFor="manual-date-picker" className="sr-only">
                Select log date
              </label>
              <Calendar className="w-3.5 h-3.5 text-[var(--text-accent)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                className="h-9 pl-8.5 pr-3 rounded-full ios-input text-xs font-semibold sf-rounded cursor-pointer"
              />
            </div>
          </div>

          {/* 7-Day Apple Calendar Week Scrubber */}
          <div className="px-5 sm:px-6 pt-4 pb-1">
            <div className="grid grid-cols-7 gap-1.5 p-1.5 rounded-[20px] ios-inset">
              {dateStrip.map((d) => {
                const isSelected = d === selectedDate;
                const hasEntry = loggedDatesSet.has(d);
                const dayNum = String(Number(d.slice(8, 10)));
                return (
                  <motion.button
                    key={d}
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    transition={IOS_SPRING}
                    onClick={() => {
                      onSelectDate(d);
                      setSaveFeedback(null);
                    }}
                    className={`relative min-h-[54px] rounded-[15px] flex flex-col items-center justify-center transition-colors cursor-pointer ${
                      isSelected
                        ? 'text-white'
                        : hasEntry
                          ? 'text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="ios27-date-scrubber"
                        transition={IOS_SPRING}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-[15px] liquid-btn-primary"
                      />
                    )}
                    <span className="relative z-10 text-[10.5px] font-semibold uppercase tracking-wide opacity-80 leading-none">
                      {getWeekdayShort(d).slice(0, 2)}
                    </span>
                    <span className="relative z-10 text-[15px] font-bold sf-rounded mt-1 leading-none">
                      {dayNum}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`relative z-10 w-1.5 h-1.5 rounded-full mt-1 transition-opacity ${
                        hasEntry
                          ? isSelected
                            ? 'bg-white opacity-95'
                            : 'bg-[#20C478] opacity-90'
                          : 'opacity-0'
                      }`}
                    />
                  </motion.button>
                );
              })}
            </div>
          </div>

          <form onSubmit={handleManualSave} className="p-5 sm:p-6 space-y-5">
            {/* Protein Vital Card */}
            <div className="rounded-[24px] ios-inset p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <ActivityRing
                    progress={proteinPct}
                    size={46}
                    strokeWidth={5}
                    color="#20C478"
                  >
                    <Utensils className="w-4 h-4 text-[var(--text-accent)]" />
                  </ActivityRing>
                  <div>
                    <label
                      htmlFor="protein-input"
                      className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)] block"
                    >
                      Protein Intake
                    </label>
                    <div className="flex items-baseline gap-1.5 mt-0.5">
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
                        style={{
                          width: `${Math.max(1.4, String(form.proteinIntake).length + 0.45)}ch`,
                        }}
                        className="bg-transparent text-2xl font-bold sf-rounded text-[var(--text-primary)] focus:outline-none border-b border-transparent focus:border-[var(--accent-primary)]"
                      />
                      <span className="text-sm font-semibold sf-rounded text-[var(--text-secondary)]">
                        / {HABIT_TARGETS.proteinDailyGrams} g
                      </span>
                    </div>
                  </div>
                </div>

                <TactileStepper
                  onDecrement={() => adjustProtein(-10)}
                  onIncrement={() => adjustProtein(25)}
                  decLabel="Decrease protein by 10g"
                  incLabel="Increase protein by 25g"
                  incText="+25g"
                />
              </div>

              <div className="grid grid-cols-4 gap-2">
                {[80, 100, 120, 150].map((val) => {
                  const active = form.proteinIntake === val;
                  return (
                    <motion.button
                      key={val}
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      transition={IOS_SPRING}
                      onClick={() => setForm((prev) => ({ ...prev, proteinIntake: val }))}
                      className={`h-9 rounded-[12px] text-xs font-semibold sf-rounded transition-all cursor-pointer ${
                        active
                          ? 'liquid-btn-primary text-white'
                          : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-elevated-strong)] border border-[var(--glass-border)] text-[var(--text-primary)]'
                      }`}
                    >
                      {val} g
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* 2x2 Apple Fitness Daily Habit Rings */}
            <div>
              <div className="flex items-center justify-between mb-2.5 px-0.5">
                <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  Daily Rings
                </span>
                <span className="text-xs font-semibold sf-rounded text-[var(--text-accent)]">
                  {habitsCompletedToday} of 4 closed today
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {habitItems.map((item) => {
                  const active = form[item.key];
                  const Icon = item.icon;
                  const ringPct = Math.round((item.weekCount / item.weekGoal) * 100);
                  return (
                    <motion.div
                      key={item.key}
                      whileHover={{ y: -1.5 }}
                      transition={IOS_SPRING}
                      onClick={() =>
                        setForm((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                      }
                      className={`rounded-[22px] p-3.5 flex items-center justify-between gap-3 transition-all cursor-pointer select-none ${
                        active
                          ? 'liquid-glass-tint border-[var(--accent-primary)]/40'
                          : 'ios-inset hover:bg-[var(--bg-inset-hover)]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <ActivityRing
                          progress={ringPct}
                          size={42}
                          strokeWidth={4.5}
                          color={item.color}
                        >
                          <Icon className="w-3.5 h-3.5 text-[var(--text-primary)] opacity-80" />
                        </ActivityRing>
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold text-[var(--text-primary)] truncate">
                            {item.label}
                          </p>
                          <p className="text-[11.5px] text-[var(--text-secondary)] sf-rounded truncate">
                            {item.weekCount}/{item.weekGoal} wk · {item.goalLabel}
                          </p>
                        </div>
                      </div>

                      <div onClick={(e) => e.stopPropagation()}>
                        <AppleSwitch
                          checked={active}
                          onChange={(next) =>
                            setForm((prev) => ({ ...prev, [item.key]: next }))
                          }
                          label={item.label}
                        />
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {/* Sleep & Body Weight Twin Vitals */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Sleep Card */}
              <div className="rounded-[24px] ios-inset p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <ActivityRing
                      progress={sleepPct}
                      size={40}
                      strokeWidth={4.5}
                      color="#38BDF8"
                      trackColor="rgba(56, 189, 248, 0.16)"
                    >
                      <Moon className="w-3.5 h-3.5 text-[#38BDF8]" />
                    </ActivityRing>
                    <div>
                      <label
                        htmlFor="sleep-input"
                        className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)] block"
                      >
                        Sleep
                      </label>
                      <div className="flex items-baseline gap-1">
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
                          className="w-14 bg-transparent text-xl font-bold sf-rounded text-[var(--text-primary)] focus:outline-none"
                        />
                        <span className="text-xs font-semibold sf-rounded text-[var(--text-secondary)]">
                          hrs
                        </span>
                      </div>
                    </div>
                  </div>

                  <TactileStepper
                    onDecrement={() => adjustSleep(-0.5)}
                    onIncrement={() => adjustSleep(0.5)}
                    decLabel="Decrease sleep by 0.5 hours"
                    incLabel="Increase sleep by 0.5 hours"
                  />
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {[7.0, 8.0, 8.5, 9.0].map((hrs) => {
                    const active = form.sleepHours === hrs;
                    return (
                      <motion.button
                        key={hrs}
                        type="button"
                        whileTap={{ scale: 0.93 }}
                        transition={IOS_SPRING}
                        onClick={() => setForm((prev) => ({ ...prev, sleepHours: hrs }))}
                        className={`h-8 rounded-[10px] text-[11.5px] font-semibold sf-rounded transition-all cursor-pointer ${
                          active
                            ? 'liquid-btn-primary text-white'
                            : 'bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-[var(--text-primary)]'
                        }`}
                      >
                        {hrs.toFixed(1)}h
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Body Weight Card */}
              <div className="rounded-[24px] ios-inset p-4 flex flex-col justify-between space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-10 h-10 rounded-full bg-[#A855F7]/15 text-[#A855F7] flex items-center justify-center shrink-0">
                      <Weight className="w-4 h-4" />
                    </span>
                    <div>
                      <label
                        htmlFor="weight-input"
                        className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)] block"
                      >
                        Body Weight
                      </label>
                      <div className="flex items-baseline gap-1">
                        <input
                          id="weight-input"
                          type="number"
                          min={20}
                          max={350}
                          step={0.1}
                          placeholder="—"
                          value={weightText}
                          onChange={(e) => setWeightText(e.target.value)}
                          className="w-18 bg-transparent text-xl font-bold sf-rounded text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none"
                        />
                        <span className="text-xs font-semibold sf-rounded text-[var(--text-secondary)]">
                          kg
                        </span>
                      </div>
                    </div>
                  </div>

                  <TactileStepper
                    onDecrement={() => adjustWeight(-0.1)}
                    onIncrement={() => adjustWeight(0.1)}
                    decLabel="Decrease weight by 0.1 kg"
                    incLabel="Increase weight by 0.1 kg"
                  />
                </div>

                {lastRecordedWeight !== null ? (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    transition={IOS_SPRING}
                    onClick={() => setWeightText(lastRecordedWeight.toFixed(1))}
                    className="h-8 px-3 rounded-[10px] bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-[11.5px] font-semibold sf-rounded text-[var(--text-accent)] hover:bg-[var(--bg-elevated-strong)] transition-colors cursor-pointer"
                  >
                    Use Last Recorded ({lastRecordedWeight.toFixed(1)} kg)
                  </motion.button>
                ) : (
                  <p className="text-[11.5px] text-[var(--text-tertiary)]">
                    Optional morning fasted weigh-in
                  </p>
                )}
              </div>
            </div>

            {/* iOS Inset Grouped Notes */}
            <div className="rounded-[22px] ios-inset divide-y divide-[var(--glass-border-subtle)] overflow-hidden">
              <div className="px-4 py-2.5 flex items-center gap-3">
                <label
                  htmlFor="gym-notes"
                  className="w-28 text-xs font-semibold text-[var(--text-secondary)] shrink-0"
                >
                  Workout
                </label>
                <input
                  id="gym-notes"
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.GYM_NOTES_MAX}
                  value={form.gymNotes}
                  onChange={(e) => setForm((prev) => ({ ...prev, gymNotes: e.target.value }))}
                  placeholder="Legs, Push day, or Recovery"
                  className="flex-1 bg-transparent py-1 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none"
                />
              </div>

              <div className="px-4 py-2.5 flex items-center gap-3">
                <label
                  htmlFor="typing-notes"
                  className="w-28 text-xs font-semibold text-[var(--text-secondary)] shrink-0"
                >
                  Typing WPM
                </label>
                <input
                  id="typing-notes"
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.TYPING_NOTES_MAX}
                  value={form.typingNotes}
                  onChange={(e) => setForm((prev) => ({ ...prev, typingNotes: e.target.value }))}
                  placeholder="42 WPM · 96% accuracy"
                  className="flex-1 bg-transparent py-1 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none"
                />
              </div>

              <div className="px-4 py-2.5 flex items-center gap-3">
                <label
                  htmlFor="general-notes"
                  className="w-28 text-xs font-semibold text-[var(--text-secondary)] shrink-0"
                >
                  Reflection
                </label>
                <input
                  id="general-notes"
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.GENERAL_NOTES_MAX}
                  value={form.generalNotes}
                  onChange={(e) => setForm((prev) => ({ ...prev, generalNotes: e.target.value }))}
                  placeholder="Energy, focus, travel, or notes"
                  className="flex-1 bg-transparent py-1 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none"
                />
              </div>
            </div>

            <AnimatePresence>
              {saveFeedback && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98 }}
                  transition={{ duration: 0.2, ease: IOS_EASE }}
                  role="status"
                  className={`p-3.5 rounded-[18px] text-xs font-medium flex items-center gap-2 ${
                    saveFeedback.type === 'success'
                      ? 'bg-[#20C478]/14 text-[var(--text-accent)] border border-[#20C478]/30'
                      : 'bg-rose-500/12 text-rose-600 dark:text-rose-300 border border-rose-500/30'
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
              transition={IOS_SPRING}
              disabled={saving}
              className="w-full min-h-[52px] px-5 py-3 rounded-[20px] liquid-btn-primary text-white text-[15px] font-semibold transition-all disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving Check-In...</span>
                </>
              ) : (
                <span>
                  {existingForDate
                    ? `Update Check-In · ${formatShortDate(selectedDate)}`
                    : `Save Check-In · ${formatShortDate(selectedDate)}`}
                </span>
              )}
            </motion.button>
          </form>
        </motion.section>
      </div>

      {/* Right Column: 3D Parallax Today Ring Card + Recent Check-Ins */}
      <aside className="lg:col-span-5 space-y-6">
        {/* 3D Spatial Parallax Daily Snapshot */}
        <ParallaxCard
          intensity={5.5}
          className="liquid-glass-emerald text-white rounded-[30px] p-6 relative overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-16 w-52 h-52 rounded-full bg-[#38BDF8]/20 blur-3xl"
          />

          <div className="relative z-10 flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#BDF5DA]">
                Active Day Snapshot
              </p>
              <p className="sf-rounded text-3xl font-bold mt-1">
                {form.proteinIntake}g{' '}
                <span className="text-base font-medium text-white/75">protein</span>
              </p>
              <p className="text-xs text-white/75 mt-1 sf-rounded">
                {form.sleepHours.toFixed(1)}h sleep · {habitsCompletedToday}/4 habits closed
                {weightText ? ` · ${weightText} kg` : ''}
              </p>
            </div>

            <ParallaxDepth depth={26}>
              <div className="rounded-[22px] bg-white/12 border border-white/22 p-3 backdrop-blur-xl">
                <ActivityRing
                  progress={Math.round((proteinPct + sleepPct + habitsCompletedToday * 25) / 3)}
                  size={62}
                  strokeWidth={6}
                  color="#34E89E"
                  trackColor="rgba(255,255,255,0.16)"
                >
                  <span className="sf-rounded text-xs font-bold text-white">
                    {Math.round((proteinPct + sleepPct + habitsCompletedToday * 25) / 3)}%
                  </span>
                </ActivityRing>
              </div>
            </ParallaxDepth>
          </div>
        </ParallaxCard>

        {!dataLoading && dailyLogs.length === 0 && (
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.05, ease: IOS_EASE }}
            className="liquid-glass-tint rounded-[26px] p-5"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-[14px] liquid-btn-primary text-white flex items-center justify-center shrink-0">
                <Database className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  Import Your Spreadsheet Baseline
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                  Load your 15 days of logs (Nov 14 – Nov 28, 2026) and baseline body atlas measurements in one tap.
                </p>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  transition={IOS_SPRING}
                  onClick={handleImportClick}
                  disabled={importing}
                  className="mt-3.5 min-h-[40px] px-4 py-2 rounded-full liquid-btn-primary text-white text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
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

        {/* Recent Check-Ins Feed */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.06, ease: IOS_EASE }}
          className="liquid-glass rounded-[30px] overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-[var(--glass-border-subtle)] flex items-center justify-between">
            <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
              Recent Check-Ins
            </h3>
            <span className="text-xs font-medium sf-rounded text-[var(--text-secondary)]">
              {dailyLogs.length} {dailyLogs.length === 1 ? 'day' : 'days'}
            </span>
          </div>

          {dataLoading ? (
            <div className="p-5 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 rounded-2xl ios-inset animate-pulse" />
              ))}
            </div>
          ) : dailyLogs.length === 0 ? (
            <div className="p-7 text-center">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                No check-ins yet
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                Use the Apple Intelligence bar or rings to record your first day.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--glass-border-subtle)]">
              {dailyLogs.slice(0, 7).map((log) => {
                const isSelected = log.date === selectedDate;
                const closedCount = [
                  log.gymAttended,
                  log.cardioCompleted,
                  log.typingClass,
                  log.impulseControl,
                ].filter(Boolean).length;
                const dayScore = Math.min(
                  100,
                  Math.round(
                    ((Math.min(1, log.proteinIntake / 100) +
                      Math.min(1, log.sleepHours / 8) +
                      closedCount / 4) /
                      3) *
                      100
                  )
                );

                return (
                  <li key={log.id}>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.985 }}
                      transition={IOS_SPRING}
                      onClick={() => {
                        onSelectDate(log.date);
                        setSaveFeedback(null);
                      }}
                      className={`w-full px-5 py-3.5 text-left transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                        isSelected
                          ? 'bg-[#20C478]/12'
                          : 'hover:bg-[var(--bg-inset)]'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <ActivityRing
                          progress={dayScore}
                          size={38}
                          strokeWidth={4}
                          color={dayScore >= 85 ? '#20C478' : '#38BDF8'}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                            <span className="sf-rounded">{formatShortDate(log.date)}</span>
                            <span className="text-xs font-normal text-[var(--text-secondary)]">
                              {getWeekdayShort(log.date)}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--text-secondary)] mt-0.5 sf-rounded truncate">
                            {log.proteinIntake}g protein · {log.sleepHours.toFixed(1)}h sleep
                            {log.bodyWeight !== null ? ` · ${log.bodyWeight.toFixed(1)} kg` : ''}
                          </p>
                        </div>
                      </div>

                      <span className="w-8 h-8 rounded-full ios-inset flex items-center justify-center text-[var(--text-accent)] shrink-0">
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
