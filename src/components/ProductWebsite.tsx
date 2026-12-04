import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  ClipboardPenLine,
  Cloud,
  Download,
  Ruler,
  SlidersHorizontal,
  Target,
} from 'lucide-react';

interface ProductWebsiteProps {
  isSignedIn: boolean;
  userName?: string | null;
  authError: string | null;
  onSignIn: () => Promise<void>;
  onOpenApp: () => void;
}

const HERO_IMG = '/src/assets/images/hero_fitness_showcase_1795944133507.jpg';
const AD_BANNER_IMG = '/src/assets/images/promo_ad_banner_1795944134177.jpg';
const WELLNESS_IMG = '/src/assets/images/bento_recovery_wellness_1795944134413.jpg';

const APPLE_SPRING = {
  type: 'spring' as const,
  stiffness: 440,
  damping: 32,
  mass: 0.85,
};

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

interface LiveDemoPreset {
  id: string;
  label: string;
  sentence: string;
  parsed: {
    protein: string;
    gym: string;
    cardio: string;
    sleep: string;
    impulse: string;
    weight: string;
  };
}

const LIVE_DEMO_PRESETS: LiveDemoPreset[] = [
  {
    id: 'legs',
    label: 'Leg Day',
    sentence: '110g protein, legs at gym, slept 8.5 hrs, impulse control yes, 95.5 kg',
    parsed: {
      protein: '110 g',
      gym: 'Yes · Legs',
      cardio: 'No',
      sleep: '8.5 hrs',
      impulse: 'Yes',
      weight: '95.5 kg',
    },
  },
  {
    id: 'cardio',
    label: 'Cardio & Typing',
    sentence: '105g protein, 25m treadmill cardio, 42 WPM typing class, slept 8.0 hrs, impulse control yes',
    parsed: {
      protein: '105 g',
      gym: 'No · Rest',
      cardio: 'Yes · 25m',
      sleep: '8.0 hrs',
      impulse: 'Yes',
      weight: 'Unchanged',
    },
  },
  {
    id: 'upper',
    label: 'Full Session',
    sentence: '132g protein, upper body gym, 20m incline walk, slept 9.0 hrs, impulse control yes, 94.8 kg',
    parsed: {
      protein: '132 g',
      gym: 'Yes · Upper',
      cardio: 'Yes · 20m',
      sleep: '9.0 hrs',
      impulse: 'Yes',
      weight: '94.8 kg',
    },
  },
];

const TARGET_SPECS = [
  {
    metric: 'Protein Intake',
    target: '100 g / day',
    cadence: 'Daily · 7 days/wk',
    sampleProgress: 108,
    status: 'Exceeding Target' as const,
    detail: 'Supports lean muscle synthesis and daily recovery.',
  },
  {
    metric: 'Gym Workouts',
    target: '4x / week',
    cadence: '4 sessions / wk',
    sampleProgress: 100,
    status: 'Exceeding Target' as const,
    detail: 'Structured resistance training with workout notes.',
  },
  {
    metric: 'Cardio (Treadmill)',
    target: '3x / week',
    cadence: '20–30 min / session',
    sampleProgress: 74,
    status: 'Needs Focus' as const,
    detail: 'Aerobic conditioning and steady caloric expenditure.',
  },
  {
    metric: 'Typing Class',
    target: '6x / week',
    cadence: 'Mon–Sat · Sun off',
    sampleProgress: 86,
    status: 'Needs Focus' as const,
    detail: 'Track WPM tests, accuracy scores, and daily drills.',
  },
  {
    metric: 'Impulse Control',
    target: '7x / week',
    cadence: 'Daily · 100% focus',
    sampleProgress: 100,
    status: 'Exceeding Target' as const,
    detail: 'Daily discipline check-in tracked alongside streaks.',
  },
  {
    metric: 'Sleep Duration',
    target: '8.0 hrs / day',
    cadence: 'Nightly baseline',
    sampleProgress: 112,
    status: 'Exceeding Target' as const,
    detail: 'Restorative nightly recovery measured in 0.5h steps.',
  },
];

type TourTabId = 'quick-log' | 'analytics' | 'dashboard';

const TOUR_TABS: {
  id: TourTabId;
  index: string;
  label: string;
  headline: string;
  summary: string;
  bullets: string[];
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'quick-log',
    index: '01',
    label: 'Quick Log',
    headline: 'Log your entire day in five seconds.',
    summary:
      'Write a single natural-language sentence and Gemini extracts protein, workouts, cardio, typing notes, impulse control, sleep, and body weight—or use large thumb-friendly tap controls.',
    bullets: [
      'Server-side Gemini structured parser with optional instant auto-save',
      '7-day horizontal date strip that loads existing entries for one-tap editing',
      'Fast protein presets (+25g, 80g, 100g, 120g, 150g) and 0.5h sleep steppers',
      'One-click import for your 15-day spreadsheet history and baseline check-in',
    ],
    icon: ClipboardPenLine,
  },
  {
    id: 'analytics',
    index: '02',
    label: 'Analytics & Targets',
    headline: 'Live averages scored against your exact goals.',
    summary:
      'Every daily check-in recalculates your weekly pacing, adherence percentages, tracking streaks, and clear Exceeding Target or Needs Focus status indicators.',
    bullets: [
      'Filter live performance across All Time, Last 30d, Last 14d, or Last 7d',
      '8 executive KPI tiles covering protein, sleep, streaks, and all 4 habits',
      'Body weight delta summary from starting weight to latest weigh-in',
      'Weekly Monday–Sunday aggregation table with cumulative totals',
    ],
    icon: Target,
  },
  {
    id: 'dashboard',
    index: '03',
    label: 'Dashboard & History',
    headline: 'Executive charts, body composition, and full data ownership.',
    summary:
      'Visualize multi-week trends across four dedicated charts, record bi-weekly anthropometric measurements across 8 sites, and export clean CSV files whenever you want.',
    bullets: [
      'Protein intake bar chart (100g reference), Body Weight trend line, Sleep area chart, and Habit Adherence breakdown',
      'Bi-weekly body measurements tracker with automatic Waist Δ and 14-day due date',
      'Searchable, filterable Daily Log history with inline edit and delete',
      'One-click Export to CSV for both Daily Logs and Body Measurements',
    ],
    icon: BarChart3,
  },
];

export const ProductWebsite: React.FC<ProductWebsiteProps> = ({
  isSignedIn,
  userName,
  authError,
  onSignIn,
  onOpenApp,
}) => {
  const [signingIn, setSigningIn] = useState(false);
  const [activePresetId, setActivePresetId] = useState<string>(LIVE_DEMO_PRESETS[0].id);
  const [activeTourTab, setActiveTourTab] = useState<TourTabId>('quick-log');
  const [demoHabits, setDemoHabits] = useState({
    gym: true,
    cardio: false,
    typing: true,
    impulse: true,
  });
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});

  const activePreset =
    LIVE_DEMO_PRESETS.find((p) => p.id === activePresetId) ?? LIVE_DEMO_PRESETS[0];
  const activeTour = TOUR_TABS.find((t) => t.id === activeTourTab) ?? TOUR_TABS[0];

  const handlePrimaryAction = async () => {
    if (isSignedIn) {
      onOpenApp();
      return;
    }
    setSigningIn(true);
    try {
      await onSignIn();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen liquid-canvas text-[#0E1F18] relative overflow-x-clip">
      {/* Subtle ambient luminous orbs for authentic Liquid Glass refraction */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <motion.div
          animate={{ x: [0, 32, -16, 0], y: [0, 22, -14, 0] }}
          transition={{ duration: 24, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-28 -left-24 w-[480px] h-[480px] rounded-full bg-[#1C7C59]/14 blur-3xl"
        />
        <motion.div
          animate={{ x: [0, -28, 16, 0], y: [0, -20, 18, 0] }}
          transition={{ duration: 28, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-[38%] -right-28 w-[440px] h-[440px] rounded-full bg-[#3DA37A]/12 blur-3xl"
        />
      </div>

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 h-16 liquid-header">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          <a
            href="#overview"
            className="text-base font-bold tracking-tight text-[#0F4934] whitespace-nowrap shrink-0"
          >
            Daily Habit & Fitness Tracker
          </a>

          <nav
            aria-label="Website sections"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#375246]"
          >
            <a
              href="#overview"
              className="hover:text-[#0E3F2D] transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </a>
            <a
              href="#capabilities"
              className="hover:text-[#0E3F2D] transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#targets"
              className="hover:text-[#0E3F2D] transition-colors whitespace-nowrap shrink-0"
            >
              Targets
            </a>
            <a
              href="#showcase"
              className="hover:text-[#0E3F2D] transition-colors whitespace-nowrap shrink-0"
            >
              App Tour
            </a>
          </nav>

          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            transition={APPLE_SPRING}
            onClick={handlePrimaryAction}
            disabled={signingIn}
            className="min-h-[40px] px-4 py-2 rounded-full liquid-btn-primary text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
          >
            <span>
              {isSignedIn
                ? 'Open Tracker'
                : signingIn
                  ? 'Signing in...'
                  : 'Sign in with Google'}
            </span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </motion.button>
        </div>
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-16 pb-24 space-y-20 sm:space-y-28">
        {/* SECTION 1: Hero Proposition & Live Interactive Liquid Glass Preview */}
        <section id="overview" className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE_OUT }}
            className="lg:col-span-6 flex flex-col justify-center"
          >
            <p className="text-xs font-semibold text-[#14533C] tracking-wide mb-3">
              Personal Performance System · Phone & Laptop Sync
            </p>
            <h1
              className="font-bold tracking-tight text-[#0A1E16] leading-[1.06] text-balance"
              style={{ fontSize: 'clamp(2.35rem, 4.3vw, 3.85rem)' }}
            >
              One sentence a day. Every habit, benchmark, and body metric in sync.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#3D574B] leading-relaxed max-w-xl">
              Engineered in a dark emerald and frost-white Liquid Glass interface. Type your daily check-in for Gemini to file automatically, monitor six exact nutrition and training targets live, and export clean CSV backups anytime.
            </p>

            {authError && (
              <div
                role="alert"
                className="mt-5 p-3.5 rounded-2xl bg-rose-50/90 border border-rose-200 text-xs text-rose-800 max-w-lg"
              >
                {authError}
              </div>
            )}

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                transition={APPLE_SPRING}
                onClick={handlePrimaryAction}
                disabled={signingIn}
                className="min-h-[52px] px-7 py-3.5 rounded-2xl liquid-btn-primary text-white text-sm font-semibold inline-flex items-center gap-2.5 whitespace-nowrap disabled:opacity-60 cursor-pointer"
              >
                <span>
                  {isSignedIn
                    ? `Open Your Tracker${userName ? ` (${userName.split(' ')[0]})` : ''}`
                    : signingIn
                      ? 'Connecting Google...'
                      : 'Continue with Google'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>

              <a
                href="#capabilities"
                className="min-h-[52px] px-5 py-3.5 rounded-2xl liquid-glass text-sm font-semibold text-[#14533C] hover:bg-white transition-colors inline-flex items-center whitespace-nowrap"
              >
                Explore Capabilities
              </a>
            </div>

            <div className="mt-8 pt-6 border-t border-[#14533C]/12 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#4C675B]">
              <span>Private Cloud Database</span>
              <span aria-hidden="true">·</span>
              <span>Gemini Natural-Language Entry</span>
              <span aria-hidden="true">·</span>
              <span>Zero Spreadsheets Needed</span>
            </div>
          </motion.div>

          {/* Right Column: Studio Hero Photo + Live Interactive Liquid Glass Parser Overlay */}
          <motion.div
            initial={{ opacity: 0, y: 22, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.08, ease: EASE_OUT }}
            className="lg:col-span-6 relative rounded-[32px] overflow-hidden liquid-glass p-2.5 flex flex-col"
          >
            <div className="relative rounded-[24px] overflow-hidden flex-1 min-h-[420px] flex flex-col justify-end">
              {!imgFailed.hero ? (
                <img
                  src={HERO_IMG}
                  alt="Minimalist titanium smartphone and laptop on a white marble desk beside dark green foliage"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed((prev) => ({ ...prev, hero: true }))}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-[#14533C] via-[#1C6B4E] to-[#0B3022]" />
              )}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#08251A]/85 via-[#0B3324]/30 to-transparent"
              />

              {/* Floating Interactive Liquid Glass Simulator Card */}
              <div className="relative z-10 p-4 sm:p-5">
                <div className="rounded-[22px] bg-white/86 backdrop-blur-2xl border border-white/95 p-4 sm:p-5 shadow-2xl space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#14533C]">
                      Live Natural-Language Preview
                    </span>
                    <div className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-[#E4F0E8]">
                      {LIVE_DEMO_PRESETS.map((preset) => {
                        const active = preset.id === activePreset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => setActivePresetId(preset.id)}
                            className={`relative px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                              active ? 'text-white' : 'text-[#284739] hover:text-[#0E3F2D]'
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="hero-preset-pill"
                                transition={APPLE_SPRING}
                                aria-hidden="true"
                                className="absolute inset-0 rounded-lg liquid-btn-primary"
                              />
                            )}
                            <span className="relative z-10">{preset.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm font-medium text-[#0E1F18] bg-[#F3F8F5] rounded-xl px-3.5 py-2.5 border border-[#D4E4DA]">
                    “{activePreset.sentence}”
                  </p>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activePreset.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: EASE_OUT }}
                      className="grid grid-cols-3 gap-2 font-mono tabular-nums"
                    >
                      <div className="rounded-xl bg-[#E6F2EB] px-3 py-2">
                        <p className="text-[10px] font-sans font-semibold text-[#14533C]">Protein</p>
                        <p className="text-xs font-bold text-[#0C2218] mt-0.5">
                          {activePreset.parsed.protein}
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#E6F2EB] px-3 py-2">
                        <p className="text-[10px] font-sans font-semibold text-[#14533C]">Gym</p>
                        <p className="text-xs font-bold text-[#0C2218] mt-0.5 truncate">
                          {activePreset.parsed.gym}
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#E6F2EB] px-3 py-2">
                        <p className="text-[10px] font-sans font-semibold text-[#14533C]">Sleep</p>
                        <p className="text-xs font-bold text-[#0C2218] mt-0.5">
                          {activePreset.parsed.sleep}
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#F4F9F6] border border-[#DCE9E1] px-3 py-2">
                        <p className="text-[10px] font-sans font-semibold text-[#4B665A]">Cardio</p>
                        <p className="text-xs font-bold text-[#0C2218] mt-0.5 truncate">
                          {activePreset.parsed.cardio}
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#F4F9F6] border border-[#DCE9E1] px-3 py-2">
                        <p className="text-[10px] font-sans font-semibold text-[#4B665A]">Impulse</p>
                        <p className="text-xs font-bold text-[#14533C] mt-0.5">
                          {activePreset.parsed.impulse}
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#F4F9F6] border border-[#DCE9E1] px-3 py-2">
                        <p className="text-[10px] font-sans font-semibold text-[#4B665A]">Weight</p>
                        <p className="text-xs font-bold text-[#0C2218] mt-0.5">
                          {activePreset.parsed.weight}
                        </p>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        {/* SECTION 2: Cinematic Advertisement / Product Campaign Spotlight */}
        <section aria-label="Product Campaign Spotlight">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: EASE_OUT }}
            className="relative rounded-[32px] overflow-hidden border border-white/60 shadow-2xl min-h-[420px] flex items-center"
          >
            {!imgFailed.ad ? (
              <img
                src={AD_BANNER_IMG}
                alt="Minimalist forest green personal training studio bathed in warm morning sunlight"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed((prev) => ({ ...prev, ad: true }))}
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-[#0B3526] to-[#14533C]" />
            )}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#072117]/94 via-[#0C3626]/82 to-[#072117]/38"
            />

            <div className="relative z-10 w-full p-7 sm:p-12 lg:p-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 text-white">
                <p className="text-xs font-semibold text-[#A9DFC2] mb-3">
                  Built for Everyday Consistency
                </p>
                <h2 className="text-2xl sm:text-4xl font-bold tracking-tight leading-tight text-balance">
                  Stop pinching spreadsheet cells on your phone after a workout.
                </h2>
                <p className="mt-4 text-sm sm:text-base text-[#D4EAE0] leading-relaxed max-w-xl">
                  Traditional fitness trackers bury your data behind noisy social feeds, while raw spreadsheets slow you down on mobile. Daily Habit & Fitness Tracker merges spreadsheet-grade precision with instant voice-style AI entry and Apple-fluid ergonomics.
                </p>

                <div className="mt-7">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.96 }}
                    transition={APPLE_SPRING}
                    onClick={handlePrimaryAction}
                    className="min-h-[48px] px-6 py-3 rounded-2xl bg-white hover:bg-[#EEF7F2] text-[#0E3F2D] text-sm font-bold inline-flex items-center gap-2 shadow-lg transition-colors cursor-pointer"
                  >
                    <span>{isSignedIn ? 'Jump to Live Tracker' : 'Start Tracking Free'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </motion.button>
                </div>
              </div>

              <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3.5">
                {[
                  {
                    stat: '11 Fields',
                    title: 'Filled from one sentence',
                    desc: 'Protein, gym, cardio, typing WPM, impulse control, sleep, weight, and notes.',
                  },
                  {
                    stat: '6 Exact Goals',
                    title: 'Live weekly pacing math',
                    desc: 'Automatic Exceeding Target and Needs Focus benchmarks on every check-in.',
                  },
                  {
                    stat: '2-Way Sync',
                    title: 'Phone & laptop ready',
                    desc: 'Private Google Sign-In cloud database with instant CSV downloads anytime.',
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="rounded-2xl bg-white/12 backdrop-blur-xl border border-white/20 p-4 text-white"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold">{item.title}</span>
                      <span className="text-xs font-mono font-bold text-[#B3E5CA] whitespace-nowrap">
                        {item.stat}
                      </span>
                    </div>
                    <p className="text-xs text-[#D3E8DD] mt-1 leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </section>

        {/* SECTION 3: Asymmetric Apple Bento Feature Cards */}
        <section id="capabilities" className="space-y-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#14533C] mb-2">
              Core Engineering & Capabilities
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#0A1E16] text-balance">
              Every detail of your spreadsheet, engineered into tactile glass cards.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Bento 01: Natural-Language Gemini Engine (col-span-7) */}
            <motion.article
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, ease: EASE_OUT }}
              className="md:col-span-7 liquid-glass rounded-[28px] p-6 sm:p-8 flex flex-col justify-between gap-6"
            >
              <div>
                <p className="text-xs font-mono font-semibold text-[#14533C]">01. Natural-Language AI</p>
                <h3 className="text-xl sm:text-2xl font-bold text-[#0E1F18] mt-1.5">
                  Type naturally. Gemini writes the clean structured row.
                </h3>
                <p className="text-sm text-[#435E52] mt-2 leading-relaxed">
                  Powered server-side by Gemini with strict JSON schema validation, the Quick Log composer parses dates, converts units if needed, separates gym notes from typing WPM, and saves directly to your private cloud database.
                </p>
              </div>

              <div className="rounded-2xl bg-[#EEF6F1]/90 border border-white p-4 space-y-3">
                <div className="flex items-center justify-between text-xs text-[#486357]">
                  <span className="font-semibold text-[#14533C]">Auto-Save Pipeline</span>
                  <span className="font-mono">Server-Side · Validated</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono tabular-nums">
                  <div className="rounded-xl bg-white px-3 py-2 border border-[#DCE8E0]">
                    <span className="block text-[10px] font-sans text-[#546E62]">Protein</span>
                    <strong className="text-[#0E3F2D]">0–1000 g</strong>
                  </div>
                  <div className="rounded-xl bg-white px-3 py-2 border border-[#DCE8E0]">
                    <span className="block text-[10px] font-sans text-[#546E62]">Sleep</span>
                    <strong className="text-[#0E3F2D]">0.5h Steps</strong>
                  </div>
                  <div className="rounded-xl bg-white px-3 py-2 border border-[#DCE8E0]">
                    <span className="block text-[10px] font-sans text-[#546E62]">Weight</span>
                    <strong className="text-[#0E3F2D]">kg Auto-Unit</strong>
                  </div>
                  <div className="rounded-xl bg-white px-3 py-2 border border-[#DCE8E0]">
                    <span className="block text-[10px] font-sans text-[#546E62]">Notes</span>
                    <strong className="text-[#0E3F2D]">3 Columns</strong>
                  </div>
                </div>
              </div>
            </motion.article>

            {/* Bento 02: Interactive Tactile Thumb Toggles (col-span-5) */}
            <motion.article
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: 0.05, ease: EASE_OUT }}
              className="md:col-span-5 liquid-glass-tint rounded-[28px] p-6 sm:p-8 flex flex-col justify-between gap-5"
            >
              <div>
                <p className="text-xs font-mono font-semibold text-[#14533C]">02. Thumb-Zone Ergonomics</p>
                <h3 className="text-xl font-bold text-[#0E1F18] mt-1.5">
                  Try the live spring habit toggles.
                </h3>
                <p className="text-sm text-[#415C50] mt-2 leading-relaxed">
                  Every manual control meets a 44–60px touch target with Apple spring physics for effortless one-handed logging.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {(
                  [
                    { key: 'gym', label: 'Gym Attended', goal: '4x/wk' },
                    { key: 'cardio', label: 'Cardio 20–30m', goal: '3x/wk' },
                    { key: 'typing', label: 'Typing Class', goal: '6x/wk' },
                    { key: 'impulse', label: 'Impulse Control', goal: '7x/wk' },
                  ] as const
                ).map((item) => {
                  const active = demoHabits[item.key];
                  return (
                    <motion.button
                      key={item.key}
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      transition={APPLE_SPRING}
                      onClick={() =>
                        setDemoHabits((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                      }
                      aria-pressed={active}
                      className={`min-h-[60px] p-3 rounded-2xl text-left flex flex-col justify-between transition-all cursor-pointer ${
                        active
                          ? 'liquid-glass-emerald text-white'
                          : 'bg-white/85 hover:bg-white border border-white text-[#0E1F18]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold leading-tight">{item.label}</span>
                        {active && <Check className="w-3.5 h-3.5 text-[#AEE3C6] shrink-0" />}
                      </div>
                      <span
                        className={`text-[11px] font-mono mt-1 ${
                          active ? 'text-[#C8E6D6]' : 'text-[#5A7467]'
                        }`}
                      >
                        {active ? 'Yes' : 'No'} · {item.goal}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </motion.article>

            {/* Bento 03: Charts & CSV Data Portability (col-span-5) */}
            <motion.article
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, ease: EASE_OUT }}
              className="md:col-span-5 liquid-glass rounded-[28px] p-6 sm:p-8 flex flex-col justify-between gap-6"
            >
              <div>
                <p className="text-xs font-mono font-semibold text-[#14533C]">03. Visual Intelligence & CSV</p>
                <h3 className="text-xl font-bold text-[#0E1F18] mt-1.5">
                  Four live charts plus instant CSV ownership.
                </h3>
                <p className="text-sm text-[#435E52] mt-2 leading-relaxed">
                  Track daily protein against your 100g threshold, watch body weight changes clearly on an auto-scaled axis, monitor sleep area trends, and download spreadsheet-ready CSV files anytime.
                </p>
              </div>

              {/* Clean Custom Inline SVG Mini Chart Preview */}
              <div className="rounded-2xl bg-[#F4F9F6] border border-[#DCE9E1] p-4">
                <div className="flex items-center justify-between text-xs mb-3">
                  <span className="font-semibold text-[#14533C]">Daily Protein Intake (g)</span>
                  <span className="font-mono text-[#526D61]">100g Target</span>
                </div>
                <div className="relative h-24 flex items-end justify-between gap-1.5 pt-3">
                  <div
                    aria-hidden="true"
                    className="absolute left-0 right-0 bottom-[62%] border-t border-dashed border-[#14533C]/45"
                  />
                  {[78, 96, 65, 48, 66, 68, 52, 66, 40, 56, 44, 58, 72, 84].map((h, i) => (
                    <motion.div
                      key={i}
                      initial={{ scaleY: 0 }}
                      whileInView={{ scaleY: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.45, delay: i * 0.025, ease: EASE_OUT }}
                      style={{ height: `${h}%`, originY: 1 }}
                      className="flex-1 rounded-t-md bg-gradient-to-t from-[#0E4431] to-[#1E7B5A]"
                    />
                  ))}
                </div>
                <div className="mt-3 pt-2.5 border-t border-[#E0ECE4] flex items-center justify-between text-xs text-[#435E52]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#14533C]">
                    <Download className="w-3.5 h-3.5" />
                    RFC-4180 CSV Export
                  </span>
                  <span className="font-mono">Logs + Measurements</span>
                </div>
              </div>
            </motion.article>

            {/* Bento 04: Bi-Weekly Body Measurements with Studio Visual (col-span-7) */}
            <motion.article
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: 0.05, ease: EASE_OUT }}
              className="md:col-span-7 liquid-glass rounded-[28px] overflow-hidden grid grid-cols-1 sm:grid-cols-12 items-stretch"
            >
              <div className="sm:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
                <div>
                  <p className="text-xs font-mono font-semibold text-[#14533C]">
                    04. Bi-Weekly Body Composition
                  </p>
                  <h3 className="text-xl sm:text-2xl font-bold text-[#0E1F18] mt-1.5">
                    Anthropometric precision every 14 days.
                  </h3>
                  <p className="text-sm text-[#435E52] mt-2 leading-relaxed">
                    Record morning fasted check-ins across all 8 circumference sites. Waist change delta and your next due check-in date update automatically.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-[#223B30] pt-2 border-t border-[#14533C]/10">
                  {[
                    'Body Weight (kg)',
                    'Waist & Waist Δ (in)',
                    'Biceps Flexed (in)',
                    'Chest & Shoulders (in)',
                    'Thighs & Calves (in)',
                    'Neck Circumference (in)',
                  ].map((site) => (
                    <div key={site} className="flex items-center gap-2">
                      <Ruler className="w-3.5 h-3.5 text-[#14533C] shrink-0" />
                      <span>{site}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-5 relative min-h-[220px]">
                {!imgFailed.wellness ? (
                  <img
                    src={WELLNESS_IMG}
                    alt="Minimalist frosted carafe, ceramic bowl, and brushed stainless measuring tape in soft morning daylight"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed((prev) => ({ ...prev, wellness: true }))}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#DCEBE2] to-[#B7D6C4]" />
                )}
              </div>
            </motion.article>
          </div>
        </section>

        {/* SECTION 4: Exact Live Targets Matrix */}
        <section id="targets" className="space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#14533C] mb-2">
                Benchmark Engine
              </p>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#0A1E16] text-balance">
                Six exact goals, paced in real time.
              </h2>
            </div>
            <p className="text-sm text-[#486357] max-w-sm">
              Normalized to your logged days so you always know whether you are Exceeding Target or Need Focus.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {TARGET_SPECS.map((item, idx) => {
              const exceeding = item.status === 'Exceeding Target';
              const ratio = Math.min(1, item.sampleProgress / 100);
              return (
                <motion.div
                  key={item.metric}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  whileHover={{ y: -2 }}
                  transition={{ duration: 0.35, delay: idx * 0.04, ease: EASE_OUT }}
                  className="liquid-glass rounded-[24px] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-[#0E1F18]">{item.metric}</h3>
                      <p className="text-xs text-[#526D61] mt-0.5">{item.cadence}</p>
                    </div>
                    <span className="text-sm font-mono font-bold tabular-nums text-[#14533C] whitespace-nowrap">
                      {item.target}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="h-2 rounded-full bg-[#DCEBE2] overflow-hidden">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        whileInView={{ scaleX: ratio }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6, delay: 0.1 + idx * 0.04, ease: EASE_OUT }}
                        style={{ originX: 0 }}
                        className={`h-full w-full rounded-full ${
                          exceeding ? 'bg-[#15804A]' : 'bg-[#D6455D]'
                        }`}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span
                        className={`font-semibold ${
                          exceeding ? 'text-[#146C40]' : 'text-[#C2364E]'
                        }`}
                      >
                        {item.status}
                      </span>
                      <span className="text-[#4B665A] truncate max-w-[60%] text-right">
                        {item.detail}
                      </span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* SECTION 5: Interactive 3-Tab Product Walkthrough */}
        <section id="showcase" className="liquid-glass rounded-[32px] p-6 sm:p-10 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div>
              <p className="text-xs font-semibold text-[#14533C] mb-1.5">
                Inside the Application
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1E16]">
                Three bottom tabs. Zero friction.
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Application tabs tour"
              className="inline-flex items-center gap-1 p-1.5 rounded-2xl bg-[#DCEBE2]/75 border border-white/80 self-start"
            >
              {TOUR_TABS.map((tab) => {
                const active = tab.id === activeTourTab;
                const Icon = tab.icon;
                return (
                  <motion.button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    whileTap={{ scale: 0.96 }}
                    transition={APPLE_SPRING}
                    onClick={() => setActiveTourTab(tab.id)}
                    className={`relative min-h-[42px] px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                      active ? 'text-white' : 'text-[#284537] hover:text-[#0E3F2D]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="tour-tab-pill"
                        transition={APPLE_SPRING}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-xl liquid-btn-primary"
                      />
                    )}
                    <Icon className="w-4 h-4 relative z-10 shrink-0" />
                    <span className="relative z-10">{tab.label}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTour.id}
              initial={{ opacity: 0, y: 10, filter: 'blur(3px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -6, filter: 'blur(2px)' }}
              transition={{ duration: 0.24, ease: EASE_OUT }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pt-2"
            >
              <div className="lg:col-span-6 space-y-4">
                <p className="text-xs font-mono font-semibold text-[#14533C]">
                  Tab {activeTour.index} · {activeTour.label}
                </p>
                <h3 className="text-xl sm:text-2xl font-bold text-[#0E1F18]">
                  {activeTour.headline}
                </h3>
                <p className="text-sm sm:text-base text-[#435E52] leading-relaxed">
                  {activeTour.summary}
                </p>

                <ul className="space-y-3 pt-2">
                  {activeTour.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2.5 text-sm text-[#1D352A]">
                      <CheckCircle2 className="w-4 h-4 text-[#14533C] shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-6">
                <div className="liquid-glass-emerald rounded-[26px] p-6 text-white space-y-5">
                  <div className="flex items-center justify-between border-b border-white/15 pb-4">
                    <div>
                      <p className="text-xs text-[#B6DFC9]">Live Architecture</p>
                      <p className="text-base font-bold mt-0.5">{activeTour.label} Workspace</p>
                    </div>
                    <SlidersHorizontal className="w-5 h-5 text-[#A8DEC1]" />
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5">
                      <Cloud className="w-4 h-4 text-[#B1E4C8] mb-2" />
                      <p className="font-semibold">Instant Cloud Sync</p>
                      <p className="text-[#CCE5D8] mt-0.5">
                        Changes appear across your phone and laptop in real time.
                      </p>
                    </div>
                    <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5">
                      <Download className="w-4 h-4 text-[#B1E4C8] mb-2" />
                      <p className="font-semibold">Spreadsheet Heritage</p>
                      <p className="text-[#CCE5D8] mt-0.5">
                        Import your Nov 14–28 baseline or export full CSVs anytime.
                      </p>
                    </div>
                  </div>

                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.015 }}
                    whileTap={{ scale: 0.97 }}
                    transition={APPLE_SPRING}
                    onClick={handlePrimaryAction}
                    className="w-full min-h-[46px] rounded-xl bg-white hover:bg-[#EFF8F3] text-[#0E3F2D] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>
                      {isSignedIn ? `Open ${activeTour.label}` : 'Sign in with Google to Launch'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </section>

        {/* SECTION 6: Final Executive CTA Card */}
        <section className="liquid-glass-emerald rounded-[32px] p-8 sm:p-12 text-white text-center relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-96 h-48 rounded-full bg-white/12 blur-3xl"
          />
          <div className="relative z-10 max-w-2xl mx-auto">
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-balance">
              Ready to replace manual cells with five-second daily check-ins?
            </h2>
            <p className="mt-4 text-sm sm:text-base text-[#D4EAE0] leading-relaxed">
              Sign in with Google to activate your private Firestore database across phone and laptop. Your Nov 14–28 spreadsheet baseline is ready for optional one-click import right inside the app.
            </p>
            <div className="mt-8 flex justify-center">
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                transition={APPLE_SPRING}
                onClick={handlePrimaryAction}
                disabled={signingIn}
                className="min-h-[52px] px-7 py-3.5 rounded-2xl bg-white hover:bg-[#EEF7F2] text-[#0E3F2D] text-sm font-bold inline-flex items-center gap-3 shadow-xl disabled:opacity-60 cursor-pointer"
              >
                {!isSignedIn && (
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                    />
                  </svg>
                )}
                <span>
                  {isSignedIn
                    ? 'Open Your Live Tracker'
                    : signingIn
                      ? 'Signing in...'
                      : 'Continue with Google'}
                </span>
              </motion.button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="relative z-10 border-t border-[#14533C]/10 bg-white/55 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#4C675B]">
          <span className="font-semibold text-[#0F4934]">
            Daily Habit & Fitness Tracker
          </span>
          <div className="flex items-center gap-6">
            <a href="#overview" className="hover:text-[#0E3F2D] transition-colors">
              Overview
            </a>
            <a href="#capabilities" className="hover:text-[#0E3F2D] transition-colors">
              Capabilities
            </a>
            <a href="#targets" className="hover:text-[#0E3F2D] transition-colors">
              Targets
            </a>
            <a href="#showcase" className="hover:text-[#0E3F2D] transition-colors">
              App Tour
            </a>
          </div>
          <span>Private Cloud Sync · CSV Portable</span>
        </div>
      </footer>
    </div>
  );
};
