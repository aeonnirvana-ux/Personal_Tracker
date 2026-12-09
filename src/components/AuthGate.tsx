import React from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  Check,
  Cloud,
  Globe,
  Moon,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  ActivityRing,
  IOS_EASE,
  IOS_SPRING,
  LiquidGlassDefs,
  ParallaxCard,
  ParallaxDepth,
} from './AppleUI';

interface AuthGateProps {
  onSignIn: () => Promise<void>;
  onEnterDemo: () => void;
  onOpenWebsite?: () => void;
  error: string | null;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  onSignIn,
  onEnterDemo,
  onOpenWebsite,
  error,
  theme,
  onToggleTheme,
}) => {
  const [signingIn, setSigningIn] = React.useState(false);

  const handleClick = async () => {
    setSigningIn(true);
    try {
      await onSignIn();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen liquid-canvas flex flex-col relative overflow-x-clip">
      <LiquidGlassDefs />

      {/* Ambient luminous iOS 27 mesh fields */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <motion.div
          animate={{ x: [0, 34, -18, 0], y: [0, 22, -12, 0], scale: [1, 1.08, 0.96, 1] }}
          transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-28 -left-24 w-[500px] h-[500px] rounded-full bg-[#19B875]/20 blur-[90px]"
        />
        <motion.div
          animate={{ x: [0, -28, 18, 0], y: [0, -20, 24, 0], scale: [1, 0.94, 1.06, 1] }}
          transition={{ duration: 24, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-1/4 -right-24 w-[440px] h-[440px] rounded-full bg-[#2997FF]/18 blur-[95px]"
        />
        <motion.div
          animate={{ x: [0, 20, -22, 0], y: [0, -16, 12, 0] }}
          transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-24 left-1/3 w-[420px] h-[420px] rounded-full bg-[#8B5CF6]/15 blur-[100px]"
        />
      </div>

      <header className="sticky top-0 z-20 h-[54px] liquid-header">
        <div className="max-w-6xl mx-auto h-full px-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-[9px] liquid-btn-primary flex items-center justify-center shadow-sm">
              <Activity className="w-4 h-4 text-white" />
            </span>
            <span className="text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">
              Personal Tracker
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {onOpenWebsite && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                transition={IOS_SPRING}
                onClick={onOpenWebsite}
                className="h-8 px-3 rounded-full liquid-glass text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-[var(--text-accent)]" />
                <span>Website</span>
              </motion.button>
            )}
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full ios-inset text-[11px] font-medium text-[var(--text-secondary)]">
              <Cloud className="w-3.5 h-3.5 text-[var(--text-accent)]" />
              iCloud-Grade Sync
            </span>
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              transition={IOS_SPRING}
              onClick={onToggleTheme}
              aria-label="Toggle Light and Dark appearance"
              className="w-9 h-9 rounded-full liquid-glass flex items-center justify-center text-[var(--text-primary)] cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </motion.button>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-10 sm:py-14">
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: 3D Spatial Parallax Hero Showcase */}
          <div className="lg:col-span-7 flex">
            <ParallaxCard
              intensity={6}
              className="w-full h-full liquid-glass-emerald text-white rounded-[34px] p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[#38BDF8]/20 blur-3xl"
              />

              <div className="relative z-10">
                <ParallaxDepth depth={16}>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/14 border border-white/22 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#BDF5DA] mb-4 backdrop-blur-md">
                    <Sparkles className="w-3.5 h-3.5" />
                    Apple Health & Intelligence Inspired
                  </span>
                </ParallaxDepth>

                <ParallaxDepth depth={24}>
                  <h1 className="sf-large-title text-3xl sm:text-[42px] font-bold text-white text-balance mb-4">
                    Daily vitals, rings, and body composition. Effortlessly fluid.
                  </h1>
                </ParallaxDepth>

                <p className="text-[15px] text-white/80 leading-relaxed max-w-xl">
                  Speak or type your day in a single sentence to log nutrition, workouts, sleep, and body weight—rendered with optical Liquid Glass, tactile spring physics, and live weekly pacing.
                </p>
              </div>

              {/* Floating Z-Depth Ring Cards */}
              <ParallaxDepth depth={32} className="relative z-10 mt-8 pt-6 border-t border-white/15">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {[
                    {
                      title: '114 g',
                      sub: 'Daily Protein',
                      pct: 100,
                      color: '#34E89E',
                    },
                    {
                      title: '8.2 hr',
                      sub: 'Restorative Sleep',
                      pct: 94,
                      color: '#38BDF8',
                    },
                    {
                      title: '14 Days',
                      sub: 'Clean Streak',
                      pct: 100,
                      color: '#C084FC',
                    },
                  ].map((item) => (
                    <div
                      key={item.sub}
                      className="rounded-[22px] bg-white/10 border border-white/18 p-3.5 backdrop-blur-xl flex items-center gap-3 shadow-[0_10px_24px_-10px_rgba(0,0,0,0.35)]"
                    >
                      <ActivityRing
                        progress={item.pct}
                        size={40}
                        strokeWidth={4.5}
                        color={item.color}
                        trackColor="rgba(255,255,255,0.16)"
                      />
                      <div>
                        <p className="sf-rounded text-lg font-bold text-white leading-tight">
                          {item.title}
                        </p>
                        <p className="text-[11.5px] text-white/75 font-medium">{item.sub}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </ParallaxDepth>
            </ParallaxCard>
          </div>

          {/* Right: Spatial Sign-In Sheet */}
          <motion.section
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.06, ease: IOS_EASE }}
            className="lg:col-span-5 liquid-glass-optical rounded-[34px] p-8 sm:p-9 flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-[16px] liquid-btn-primary flex items-center justify-center mb-5 shadow-md">
                <Activity className="w-6 h-6 text-white" />
              </div>

              <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] mb-2">
                Welcome back
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-6">
                Sign in with your Google account to sync daily logs, Siri natural-language check-ins, and bi-weekly body atlas measurements across every device.
              </p>

              <ul className="space-y-3 text-[13.5px] text-[var(--text-primary)] mb-7">
                {[
                  'One-sentence Gemini AI daily check-in bar',
                  'Live weekly benchmark rings & body atlas deltas',
                  'Private cloud sync + instant CSV snapshot export',
                ].map((feature) => (
                  <li key={feature} className="flex items-center gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#20C478]/18 text-[var(--text-accent)] flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3 stroke-[2.6]" />
                    </span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              {error && (
                <div
                  role="alert"
                  className="mb-4 p-3.5 rounded-2xl bg-rose-500/12 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300"
                >
                  {error}
                </div>
              )}
            </div>

            <div className="space-y-3">
              <motion.button
                type="button"
                whileHover={{ scale: 1.012 }}
                whileTap={{ scale: 0.97 }}
                transition={IOS_SPRING}
                onClick={handleClick}
                disabled={signingIn}
                className="w-full min-h-[52px] px-5 py-3 rounded-[18px] liquid-btn-primary text-white text-[14.5px] font-semibold transition-all flex items-center justify-center gap-3 disabled:opacity-60 cursor-pointer"
              >
                <svg
                  className="w-5 h-5 bg-white rounded-full p-0.5 shrink-0"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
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
                <span>{signingIn ? 'Connecting...' : 'Continue with Google'}</span>
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.97 }}
                transition={IOS_SPRING}
                onClick={onEnterDemo}
                className="w-full min-h-[46px] px-5 py-2.5 rounded-[18px] ios-inset hover:bg-[var(--bg-inset-hover)] text-[var(--text-primary)] text-[13px] font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[var(--text-accent)]" />
                <span>Explore Interactive Preview</span>
              </motion.button>
            </div>
          </motion.section>
        </div>
      </main>
    </div>
  );
};
