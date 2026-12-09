import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Activity,
  BarChart3,
  ClipboardPenLine,
  Globe,
  LogOut,
  Moon,
  Sun,
  Target,
} from 'lucide-react';
import { AnalyticsTab } from './components/AnalyticsTab';
import {
  IOS_EASE,
  IOS_SPRING,
  LiquidGlassDefs,
} from './components/AppleUI';
import { AuthGate } from './components/AuthGate';
import { DashboardTab } from './components/DashboardTab';
import { ProductWebsite } from './components/ProductWebsite';
import { QuickLogTab } from './components/QuickLogTab';
import { useTrackerData } from './hooks/useTrackerData';
import { computeAnalytics } from './lib/analytics';
import { getLocalTodayISO, type ActiveTab } from './types/tracker';

const NAV_TABS: {
  id: ActiveTab;
  label: string;
  shortLabel: string;
  largeTitle: string;
  eyebrow: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'quick-log',
    label: 'Summary & Log',
    shortLabel: 'Summary',
    largeTitle: 'Summary',
    eyebrow: 'DAILY CHECK-IN',
    icon: ClipboardPenLine,
  },
  {
    id: 'analytics',
    label: 'Trends & Pacing',
    shortLabel: 'Trends',
    largeTitle: 'Trends & Pacing',
    eyebrow: 'WEEKLY BENCHMARKS',
    icon: Target,
  },
  {
    id: 'dashboard',
    label: 'Body Atlas & History',
    shortLabel: 'Body Atlas',
    largeTitle: 'Body Atlas',
    eyebrow: 'CHARTS & ANTHROPOMETRICS',
    icon: BarChart3,
  },
];

function formatAppleHeaderDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt
    .toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    })
    .toUpperCase();
}

export default function App() {
  const {
    user,
    isDemoMode,
    enterDemoMode,
    authReady,
    dataLoading,
    authError,
    syncError,
    dailyLogs,
    measurements,
    signIn,
    signOut,
    saveDailyLog,
    deleteDailyLog,
    saveMeasurement,
    deleteMeasurement,
    importSpreadsheetBaseline,
  } = useTrackerData();

  const [activeTab, setActiveTab] = useState<ActiveTab>('quick-log');
  const [selectedDate, setSelectedDate] = useState<string>(() => getLocalTodayISO());
  const [showWebsite, setShowWebsite] = useState<boolean>(false);

  // Adaptive iOS 27 Light / Dark Mode
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    const saved = window.localStorage.getItem('pt-ios27-theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem('pt-ios27-theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

  // iOS 27 Scroll-Collapsing Large Title & Auto-Condensing Bottom Tab Dock
  const [headerCollapsed, setHeaderCollapsed] = useState(false);
  const [dockMinimized, setDockMinimized] = useState(false);
  const lastScrollY = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setHeaderCollapsed(y > 46);

      const delta = y - lastScrollY.current;
      if (y < 80) {
        setDockMinimized(false);
      } else if (delta > 12) {
        setDockMinimized(true);
      } else if (delta < -10) {
        setDockMinimized(false);
      }
      lastScrollY.current = y;
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const quickAnalytics = useMemo(() => computeAnalytics(dailyLogs), [dailyLogs]);
  const currentTabMeta = NAV_TABS.find((t) => t.id === activeTab) ?? NAV_TABS[0];

  const userInitials = useMemo(() => {
    if (isDemoMode && !user) return 'AN';
    const raw = user?.displayName || user?.email || 'PT';
    const parts = raw.split(/[\s@._-]+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return raw.slice(0, 2).toUpperCase();
  }, [user, isDemoMode]);

  if (!authReady) {
    return (
      <div className="min-h-screen liquid-canvas flex items-center justify-center p-6">
        <LiquidGlassDefs />
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.28, ease: IOS_EASE }}
          className="liquid-glass-optical rounded-[28px] px-9 py-7 text-center space-y-3"
        >
          <div className="w-8 h-8 border-[2.5px] border-[var(--accent-primary)] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-medium text-[var(--text-secondary)]">
            Initializing Health Ledger...
          </p>
        </motion.div>
      </div>
    );
  }

  if (showWebsite) {
    return (
      <MotionConfig reducedMotion="user">
        <ProductWebsite
          isSignedIn={Boolean(user) || isDemoMode}
          userName={user?.displayName || (isDemoMode ? 'Interactive Preview' : undefined)}
          authError={authError}
          onSignIn={async () => {
            await signIn();
            setShowWebsite(false);
          }}
          onOpenApp={() => {
            if (!user && !isDemoMode) {
              enterDemoMode();
            }
            setShowWebsite(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      </MotionConfig>
    );
  }

  if (!user && !isDemoMode) {
    return (
      <MotionConfig reducedMotion="user">
        <AuthGate
          onSignIn={signIn}
          onEnterDemo={enterDemoMode}
          onOpenWebsite={() => {
            setShowWebsite(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          error={authError}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      </MotionConfig>
    );
  }

  const handleEditDailyLog = (date: string) => {
    setSelectedDate(date);
    setActiveTab('quick-log');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen liquid-canvas text-[var(--text-primary)] flex flex-col relative overflow-x-clip">
        <LiquidGlassDefs />

        {/* Ambient refractive light fields underneath all Liquid Glass surfaces */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 overflow-hidden z-0"
        >
          <motion.div
            animate={{
              x: [0, 32, -16, 0],
              y: [0, 20, -14, 0],
              scale: [1, 1.07, 0.96, 1],
            }}
            transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -top-28 -left-24 w-[480px] h-[480px] rounded-full bg-[#19B875]/18 blur-[90px]"
          />
          <motion.div
            animate={{
              x: [0, -28, 20, 0],
              y: [0, -24, 18, 0],
              scale: [1, 0.94, 1.06, 1],
            }}
            transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute top-1/4 -right-28 w-[430px] h-[430px] rounded-full bg-[#2997FF]/15 blur-[96px]"
          />
          <motion.div
            animate={{
              x: [0, 20, -20, 0],
              y: [0, -18, 14, 0],
            }}
            transition={{ duration: 28, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -bottom-24 left-1/3 w-[400px] h-[400px] rounded-full bg-[#8B5CF6]/12 blur-[100px]"
          />
        </div>

        {/* iOS 27 Translucent Navigation Bar (reveals compact title as Large Title scrolls away) */}
        <header
          className={`sticky top-0 z-30 h-[52px] transition-all duration-200 ${
            headerCollapsed
              ? 'liquid-header'
              : 'bg-transparent border-b border-transparent'
          }`}
        >
          <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
            {/* Leading Brand Mark */}
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-[9px] liquid-btn-primary flex items-center justify-center shrink-0 shadow-xs">
                <Activity className="w-3.5 h-3.5 text-white" />
              </span>
              <span className="hidden sm:inline text-xs font-semibold text-[var(--text-secondary)] truncate">
                Personal Tracker
              </span>
              {isDemoMode && (
                <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-[10.5px] font-semibold text-amber-600 dark:text-amber-300">
                  Preview
                </span>
              )}
            </div>

            {/* Center Scroll-Collapsed iOS Navigation Title */}
            <motion.div
              initial={false}
              animate={{
                opacity: headerCollapsed ? 1 : 0,
                y: headerCollapsed ? 0 : 6,
              }}
              transition={{ duration: 0.2, ease: IOS_EASE }}
              className="pointer-events-none text-[15px] font-semibold tracking-tight text-[var(--text-primary)] truncate"
            >
              {currentTabMeta.largeTitle}
            </motion.div>

            {/* Trailing Controls: Website + Theme Switch + Avatar + Sign Out */}
            <div className="flex items-center gap-2 shrink-0">
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                transition={IOS_SPRING}
                onClick={() => {
                  setShowWebsite(true);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="h-8 px-3 rounded-full liquid-glass text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-[var(--text-accent)]" />
                <span className="hidden sm:inline">Website</span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                transition={IOS_SPRING}
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
                className="w-8 h-8 rounded-full liquid-glass flex items-center justify-center text-[var(--text-primary)] cursor-pointer"
              >
                {theme === 'dark' ? (
                  <Sun className="w-3.5 h-3.5 text-amber-300" />
                ) : (
                  <Moon className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                )}
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.95 }}
                transition={IOS_SPRING}
                onClick={signOut}
                className="h-8 pl-1.5 pr-3 rounded-full liquid-glass text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-2 cursor-pointer"
              >
                <span className="w-5 h-5 rounded-full bg-[#20C478]/20 text-[var(--text-accent)] sf-rounded text-[10.5px] font-bold flex items-center justify-center">
                  {userInitials}
                </span>
                <span className="hidden sm:inline">
                  {isDemoMode ? 'Exit Preview' : 'Sign Out'}
                </span>
                <LogOut className="w-3.5 h-3.5 text-[var(--text-secondary)] sm:hidden" />
              </motion.button>
            </div>
          </div>
        </header>

        {/* Main Content Viewport with Apple Health Large Title */}
        <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-32">
          {/* iOS 27 Large Title Header */}
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.08em] uppercase text-[var(--text-secondary)] sf-rounded">
                {formatAppleHeaderDate(selectedDate)} · {currentTabMeta.eyebrow}
              </p>
              <motion.h1
                key={currentTabMeta.largeTitle}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, ease: IOS_EASE }}
                className="sf-large-title text-[34px] sm:text-[38px] font-bold text-[var(--text-primary)] mt-0.5"
              >
                {currentTabMeta.largeTitle}
              </motion.h1>
            </div>

            {dailyLogs.length > 0 && (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full liquid-glass text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-[#30D158] animate-pulse" />
                <span className="sf-rounded text-[var(--text-primary)]">
                  {quickAnalytics.trackingStreak}d streak
                </span>
                <span className="text-[var(--text-tertiary)]">·</span>
                <span className="sf-rounded text-[var(--text-secondary)]">
                  {Math.round(quickAnalytics.avgProtein)}g avg protein
                </span>
              </div>
            )}
          </div>

          <AnimatePresence>
            {syncError && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: IOS_EASE }}
                role="alert"
                className="mb-5 p-3.5 rounded-2xl bg-rose-500/12 backdrop-blur-md border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300 shadow-sm"
              >
                {syncError.includes('Quota exceeded')
                  ? 'Firestore daily free-tier quota exceeded. Quota resets tomorrow.'
                  : `Sync notice: ${syncError}`}
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8, scale: 0.995 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -5, scale: 0.995 }}
              transition={{ duration: 0.2, ease: IOS_EASE }}
            >
              {activeTab === 'quick-log' && (
                <QuickLogTab
                  dailyLogs={dailyLogs}
                  selectedDate={selectedDate}
                  onSelectDate={setSelectedDate}
                  onSaveLog={saveDailyLog}
                  onImportBaseline={importSpreadsheetBaseline}
                  dataLoading={dataLoading}
                />
              )}

              {activeTab === 'analytics' && (
                <AnalyticsTab
                  dailyLogs={dailyLogs}
                  onGoToQuickLog={() => setActiveTab('quick-log')}
                />
              )}

              {activeTab === 'dashboard' && (
                <DashboardTab
                  dailyLogs={dailyLogs}
                  measurements={measurements}
                  onEditDailyLog={handleEditDailyLog}
                  onDeleteDailyLog={deleteDailyLog}
                  onSaveMeasurement={saveMeasurement}
                  onDeleteMeasurement={deleteMeasurement}
                  onGoToQuickLog={() => setActiveTab('quick-log')}
                  theme={theme}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* iOS 27 Scroll-Condensing Floating Liquid Glass 3-Tab Dock */}
        <div
          onPointerEnter={() => setDockMinimized(false)}
          className="fixed bottom-3.5 left-0 right-0 z-40 px-3 sm:px-6 pointer-events-none pb-safe flex justify-center"
        >
          <motion.nav
            layout
            transition={IOS_SPRING}
            aria-label="Primary navigation"
            className={`pointer-events-auto liquid-dock rounded-full p-1.5 ${
              dockMinimized ? 'w-auto' : 'w-full max-w-[430px]'
            }`}
          >
            <div
              className={`flex items-center ${
                dockMinimized ? 'gap-1' : 'grid grid-cols-3 gap-1'
              }`}
            >
              {NAV_TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <motion.button
                    key={tab.id}
                    layout
                    type="button"
                    whileTap={{ scale: 0.93 }}
                    transition={IOS_SPRING}
                    onClick={() => {
                      if (dockMinimized) {
                        setDockMinimized(false);
                      }
                      setActiveTab(tab.id);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    aria-label={tab.label}
                    title={tab.label}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative flex items-center justify-center rounded-full transition-colors cursor-pointer ${
                      dockMinimized
                        ? 'h-10 px-3.5 gap-1.5'
                        : 'flex-col min-h-[52px] py-1.5 px-3'
                    } ${
                      isActive
                        ? 'text-white'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="ios27-active-nav-pill"
                        transition={IOS_SPRING}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full liquid-btn-primary"
                      />
                    )}
                    <Icon className="relative z-10 w-[18px] h-[18px] shrink-0" />
                    {(!dockMinimized || isActive) && (
                      <motion.span
                        layout
                        className={`relative z-10 font-semibold whitespace-nowrap truncate ${
                          dockMinimized
                            ? 'text-xs'
                            : 'text-[10.5px] sm:text-[11px] mt-0.5 max-w-full'
                        }`}
                      >
                        <span className="sm:hidden">{tab.shortLabel}</span>
                        <span className="hidden sm:inline">
                          {dockMinimized ? tab.shortLabel : tab.label}
                        </span>
                      </motion.span>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </motion.nav>
        </div>
      </div>
    </MotionConfig>
  );
}
