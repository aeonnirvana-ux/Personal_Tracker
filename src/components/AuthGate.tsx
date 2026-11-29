import React from 'react';
import { BarChart3, CheckCircle2, Cloud, MessageSquareText } from 'lucide-react';

interface AuthGateProps {
  onSignIn: () => Promise<void>;
  error: string | null;
}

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
    <div className="min-h-screen bg-[#F6F9F7] flex flex-col">
      <header className="h-14 border-b border-[#DCE7DF] bg-white px-6 flex items-center justify-between">
        <span className="text-base font-bold tracking-tight text-[#14533C] whitespace-nowrap">
          Daily Habit & Fitness Tracker
        </span>
        <span className="text-xs text-[#546B60] whitespace-nowrap">
          Cloud Sync
        </span>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <section className="lg:col-span-7 bg-[#14533C] text-white rounded-2xl p-8 sm:p-10 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-[#B8D8C6] mb-3">
                Personal Performance Ledger
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight text-balance mb-4">
                Your daily fitness & habit spreadsheet, rebuilt for phone and laptop.
              </h1>
              <p className="text-sm sm:text-base text-[#D7EAE0] leading-relaxed max-w-xl">
                Log your day in one sentence with Gemini, track weekly benchmarks against your exact nutrition and training targets, and export clean CSV snapshots anytime.
              </p>
            </div>

            <div className="mt-8 pt-6 border-t border-white/15 grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="flex items-start gap-3">
                <MessageSquareText className="w-5 h-5 text-[#A4D4BA] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold">Natural-Language Log</p>
                  <p className="text-xs text-[#C7E0D3] mt-0.5">
                    Type one line; Gemini fills and saves every column.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <BarChart3 className="w-5 h-5 text-[#A4D4BA] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold">Live Target Pacing</p>
                  <p className="text-xs text-[#C7E0D3] mt-0.5">
                    100g protein, 4x gym, 3x cardio, 6x typing, 8h sleep.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Cloud className="w-5 h-5 text-[#A4D4BA] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold">Cross-Device Sync</p>
                  <p className="text-xs text-[#C7E0D3] mt-0.5">
                    Private cloud database tied to your Google account.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="lg:col-span-5 bg-white border border-[#D4E2D9] rounded-2xl p-8 flex flex-col justify-between">
            <div>
              <h2 className="text-xl font-bold text-[#111C17] mb-2">
                Sign in to your tracker
              </h2>
              <p className="text-sm text-[#4F645A] leading-relaxed mb-6">
                Connect your Google account so your daily logs and bi-weekly body measurements stay synced across your phone and laptop.
              </p>

              <ul className="space-y-3 text-sm text-[#2A3D34] mb-8">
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
                  className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800"
                >
                  {error}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleClick}
              disabled={signingIn}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#14533C] hover:bg-[#0E3F2D] active:scale-[0.99] text-white text-sm font-semibold transition-all flex items-center justify-center gap-3 disabled:opacity-60 cursor-pointer"
            >
              <svg className="w-5 h-5 bg-white rounded-full p-0.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
            </button>
          </section>
        </div>
      </main>
    </div>
  );
};
