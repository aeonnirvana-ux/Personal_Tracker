import React from 'react';
import { motion } from 'motion/react';
import { BarChart3, CheckCircle2, Cloud, MessageSquareText } from 'lucide-react';

interface AuthGateProps {
  onSignIn: () => Promise<void>;
  error: string | null;
}

const APPLE_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 32,
};

export const AuthGate: React.FC<AuthGateProps> = ({ onSignIn, error }) => {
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
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <motion.div
          animate={{ x: [0, 30, -15, 0], y: [0, 20, -10, 0] }}
          transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-24 -left-24 w-[460px] h-[460px] rounded-full bg-[#1C7C59]/15 blur-3xl"
        />
        <motion.div
          animate={{ x: [0, -25, 15, 0], y: [0, -18, 22, 0] }}
          transition={{ duration: 24, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-0 right-0 w-[420px] h-[420px] rounded-full bg-[#3DA37A]/14 blur-3xl"
        />
      </div>

      <header className="sticky top-0 z-20 h-14 liquid-header px-6 flex items-center justify-between">
        <span className="text-base font-bold tracking-tight text-[#0F4934] whitespace-nowrap">
          Daily Habit & Fitness Tracker
        </span>
        <span className="text-xs font-medium text-[#4A6558] whitespace-nowrap">
          Cloud Sync
        </span>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-12">
        <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <motion.section
            initial={{ opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 liquid-glass-emerald text-white rounded-[28px] p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-white/10 blur-3xl"
            />
            <div className="relative z-10">
              <p className="text-xs font-medium text-[#B8DFC9] mb-3">
                Personal Performance Ledger
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight text-balance mb-4">
                Your daily fitness & habit spreadsheet, rebuilt for phone and laptop.
              </h1>
              <p className="text-sm sm:text-base text-[#D7ECE1] leading-relaxed max-w-xl">
                Log your day in one sentence with Gemini, track weekly benchmarks against your exact nutrition and training targets, and export clean CSV snapshots anytime.
              </p>
            </div>

            <div className="relative z-10 mt-8 pt-6 border-t border-white/15 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-white/8 border border-white/12 p-3.5 backdrop-blur-md">
                <MessageSquareText className="w-5 h-5 text-[#A8DEC1] mb-2" />
                <p className="text-sm font-semibold">Natural-Language Log</p>
                <p className="text-xs text-[#C7E3D5] mt-0.5 leading-snug">
                  Type one line; Gemini fills and saves every column.
                </p>
              </div>
              <div className="rounded-2xl bg-white/8 border border-white/12 p-3.5 backdrop-blur-md">
                <BarChart3 className="w-5 h-5 text-[#A8DEC1] mb-2" />
                <p className="text-sm font-semibold">Live Target Pacing</p>
                <p className="text-xs text-[#C7E3D5] mt-0.5 leading-snug">
                  100g protein, 4x gym, 3x cardio, 6x typing, 8h sleep.
                </p>
              </div>
              <div className="rounded-2xl bg-white/8 border border-white/12 p-3.5 backdrop-blur-md">
                <Cloud className="w-5 h-5 text-[#A8DEC1] mb-2" />
                <p className="text-sm font-semibold">Cross-Device Sync</p>
                <p className="text-xs text-[#C7E3D5] mt-0.5 leading-snug">
                  Private cloud database tied to your Google account.
                </p>
              </div>
            </div>
          </motion.section>

          <motion.section
            initial={{ opacity: 0, y: 22, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 liquid-glass rounded-[28px] p-8 flex flex-col justify-between"
          >
            <div>
              <h2 className="text-xl font-bold text-[#0E1F18] mb-2">
                Sign in to your tracker
              </h2>
              <p className="text-sm text-[#4A6458] leading-relaxed mb-6">
                Connect your Google account so your daily logs and bi-weekly body measurements stay synced across your phone and laptop.
              </p>

              <ul className="space-y-3 text-sm text-[#1E362B] mb-8">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#14533C] shrink-0" />
                  <span>Private per-account database storage</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#14533C] shrink-0" />
                  <span>One-click import for your Nov 14–28 sheet history</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#14533C] shrink-0" />
                  <span>Download full CSV backups anytime</span>
                </li>
              </ul>

              {error && (
                <div
                  role="alert"
                  className="mb-4 p-3 rounded-xl bg-rose-50/90 border border-rose-200 text-xs text-rose-800"
                >
                  {error}
                </div>
              )}
            </div>

            <motion.button
              type="button"
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.97 }}
              transition={APPLE_SPRING}
              onClick={handleClick}
              disabled={signingIn}
              className="w-full min-h-[50px] px-5 py-3 rounded-2xl liquid-btn-primary text-white text-sm font-semibold transition-all flex items-center justify-center gap-3 disabled:opacity-60 cursor-pointer"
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
              <span>{signingIn ? 'Signing in...' : 'Continue with Google'}</span>
            </motion.button>
          </motion.section>
        </div>
      </main>
    </div>
  );
};
