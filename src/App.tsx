import React, { useState } from 'react';
import { BarChart3, ClipboardPenLine, LogOut, Target } from 'lucide-react';
import { AnalyticsTab } from './components/AnalyticsTab';
import { AuthGate } from './components/AuthGate';
import { DashboardTab } from './components/DashboardTab';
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

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6F9F7] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-[#14533C] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-medium text-[#4F645A]">Loading your tracker...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthGate onSignIn={signIn} error={authError} />;
  }

  const handleEditDailyLog = (date: string) => {
    setSelectedDate(date);
    setActiveTab('quick-log');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#F6F9F7] text-[#111C17] flex flex-col">
      {/* Compact Top App Bar (52px) */}
      <header className="sticky top-0 z-30 h-[52px] bg-white/95 backdrop-blur-md border-b border-[#D8E5DD]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <span className="text-sm sm:text-base font-bold tracking-tight text-[#14533C] whitespace-nowrap shrink-0">
            Daily Habit & Fitness Tracker
          </span>

          <span className="hidden md:inline text-xs text-[#546B60] truncate">
            {user.displayName || user.email}
          </span>

          <button
            type="button"
            onClick={signOut}
            className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#D4E2D9] hover:bg-[#F2F7F4] text-xs font-semibold text-[#1F3A2E] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 text-[#14533C]" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-24">
        {syncError && (
          <div
            role="alert"
            className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800"
          >
            {syncError.includes('Quota exceeded')
              ? 'Firestore daily free-tier quota exceeded. Quota resets tomorrow.'
              : `Sync notice: ${syncError}`}
          </div>
        )}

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
      </main>

      {/* Fixed 3-Tab Bottom Navigation Bar */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#D4E2D9] pb-safe"
      >
        <div className="max-w-3xl mx-auto grid grid-cols-3 h-16">
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center min-h-[48px] px-2 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#14533C]'
                    : 'text-[#5A7065] hover:text-[#111C17]'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 left-6 right-6 h-[2.5px] bg-[#14533C] rounded-b-full"
                  />
                )}
                <Icon className="w-5 h-5 shrink-0" />
                <span className="text-[11px] sm:text-xs font-semibold mt-1 whitespace-nowrap truncate max-w-full">
                  <span className="sm:hidden">{tab.shortLabel}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
