import React, { useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { BarChart3, ClipboardPenLine, Globe, LogOut, Target } from 'lucide-react';
import { AnalyticsTab } from './components/AnalyticsTab';
import { DashboardTab } from './components/DashboardTab';
import { ProductWebsite } from './components/ProductWebsite';
import { QuickLogTab } from './components/QuickLogTab';
import { useTrackerData } from './hooks/useTrackerData';
import { getLocalTodayISO, type ActiveTab } from './types/tracker';

const NAV_TABS: {
  id: ActiveTab;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'quick-log',
    label: 'Quick Log',
    shortLabel: 'Quick Log',
    icon: ClipboardPenLine,
  },
  {
    id: 'analytics',
    label: 'Analytics & Targets',
    shortLabel: 'Analytics',
    icon: Target,
  },
  {
    id: 'dashboard',
    label: 'Dashboard & History',
    shortLabel: 'Dashboard',
    icon: BarChart3,
  },
];

const APPLE_SPRING = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 34,
  mass: 0.85,
};

const TAB_TRANSITION = {
  duration: 0.22,
  ease: [0.16, 1, 0.3, 1] as const,
};

export default function App() {
  const {
    user,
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

  if (!authReady) {
    return (
      <div className="min-h-screen liquid-canvas flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={TAB_TRANSITION}
          className="liquid-glass rounded-2xl px-8 py-6 text-center space-y-3"
        >
          <div className="w-8 h-8 border-2 border-[#14533C] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-medium text-[#3F594D]">Loading your tracker...</p>
        </motion.div>
      </div>
    );
  }

  if (!user || showWebsite) {
    return (
      <MotionConfig reducedMotion="user">
        <ProductWebsite
          isSignedIn={Boolean(user)}
          userName={user?.displayName}
          authError={authError}
          onSignIn={async () => {
            await signIn();
            setShowWebsite(false);
          }}
          onOpenApp={() => {
            setShowWebsite(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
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
      <div className="min-h-screen liquid-canvas text-[#0E1F18] flex flex-col relative overflow-x-clip">
        {/* Subtle ambient refractive light orbs behind the glass layers */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 overflow-hidden z-0"
        >
          <motion.div
            animate={{
              x: [0, 28, -14, 0],
              y: [0, 18, -12, 0],
              scale: [1, 1.06, 0.97, 1],
            }}
            transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -top-24 -left-24 w-[420px] h-[420px] rounded-full bg-[#1C7C59]/12 blur-3xl"
          />
          <motion.div
            animate={{
              x: [0, -26, 18, 0],
              y: [0, -22, 16, 0],
              scale: [1, 0.95, 1.05, 1],
            }}
            transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute top-1/3 -right-28 w-[380px] h-[380px] rounded-full bg-[#48A881]/12 blur-3xl"
          />
        </div>

        {/* Compact Frosted Liquid Glass Top Header (52px) */}
        <header className="sticky top-0 z-30 h-[52px] liquid-header">
          <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
            <span className="text-sm sm:text-base font-bold tracking-tight text-[#0F4934] whitespace-nowrap shrink-0">
              Daily Habit & Fitness Tracker
            </span>

            <button
              type="button"
              onClick={() => {
                setShowWebsite(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-xs font-medium text-[#3C594C] hover:text-[#0E3F2D] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-[#14533C]" />
              <span>Website</span>
            </button>

            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              transition={APPLE_SPRING}
              onClick={signOut}
              className="min-h-[36px] px-3 py-1.5 rounded-full bg-white/75 hover:bg-white border border-white/90 shadow-xs text-xs font-semibold text-[#143D2D] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 text-[#14533C]" />
              <span>Sign Out</span>
            </motion.button>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-28">
          <AnimatePresence>
            {syncError && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={TAB_TRANSITION}
                role="alert"
                className="mb-5 p-3.5 rounded-2xl bg-rose-50/90 backdrop-blur-md border border-rose-200/80 text-xs text-rose-800 shadow-sm"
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
              initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -6, filter: 'blur(3px)' }}
              transition={TAB_TRANSITION}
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
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Floating iPhone-Style Liquid Glass 3-Tab Bottom Dock */}
        <div className="fixed bottom-3 left-0 right-0 z-40 px-3 sm:px-6 pointer-events-none pb-safe">
          <nav
            aria-label="Primary navigation"
            className="pointer-events-auto max-w-md sm:max-w-lg mx-auto liquid-dock rounded-[26px] p-1.5"
          >
            <div className="grid grid-cols-3 gap-1">
              {NAV_TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <motion.button
                    key={tab.id}
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    transition={APPLE_SPRING}
                    onClick={() => {
                      setActiveTab(tab.id);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative flex flex-col items-center justify-center min-h-[50px] py-1.5 px-2 rounded-[20px] transition-colors cursor-pointer ${
                      isActive
                        ? 'text-white'
                        : 'text-[#395548] hover:text-[#0E3F2D]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="active-nav-glass"
                        transition={APPLE_SPRING}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-[20px] liquid-btn-primary"
                      />
                    )}
                    <motion.span
                      animate={{ scale: isActive ? 1.06 : 1 }}
                      transition={APPLE_SPRING}
                      className="relative z-10 flex flex-col items-center"
                    >
                      <Icon className="w-[19px] h-[19px] shrink-0" />
                      <span className="text-[10.5px] sm:text-[11px] font-semibold mt-0.5 whitespace-nowrap truncate max-w-full">
                        <span className="sm:hidden">{tab.shortLabel}</span>
                        <span className="hidden sm:inline">{tab.label}</span>
                      </span>
                    </motion.span>
                  </motion.button>
                );
              })}
            </div>
          </nav>
        </div>
      </div>
    </MotionConfig>
  );
}
