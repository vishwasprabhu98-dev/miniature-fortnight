import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  BarChart3,
  Settings,
  Plus,
  Sun,
  Moon,
  Wallet,
  RefreshCw,
} from 'lucide-react';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider, useData } from './context/DataContext';
import { LedgerPage } from './pages/LedgerPage';
import { FixedExpensesPage } from './pages/FixedExpensesPage';
import { StatsPage } from './pages/StatsPage';
import { SettingsPage } from './pages/SettingsPage';
import { ExpenseFormSheet } from './components/ExpenseFormSheet';
import { AuthScreen } from './components/AuthScreen';
import { Toast, type ToastMessage } from './components/Toast';
import { getDateForMonth, getMonthKey } from './lib/format';
import type { Expense, TabKey } from './types';

const AppShell: React.FC = () => {
  const { resolvedTheme, toggleTheme } = useTheme();
  const { user, loading, isFirebaseEnabled, useLocalMode } = useAuth();
  const { isCloudSynced } = useData();

  const [activeTab, setActiveTab] = useState<TabKey>('ledger');
  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    getMonthKey(new Date())
  );
  const [expenseSheetOpen, setExpenseSheetOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    setScrolled(false);
  }, [activeTab]);

  const notify = useCallback((text: string, tone: 'success' | 'error' = 'success') => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), text, tone });
    toastTimer.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  if (loading) {
    return (
      <div
        className="min-h-dvh flex flex-col items-center justify-center gap-3"
        style={{ backgroundColor: 'var(--bg-canvas)' }}
      >
        <div
          className="h-14 w-14 rounded-[18px] flex items-center justify-center text-white animate-pulse"
          style={{
            background: 'linear-gradient(135deg, #6B63FF 0%, #483CEB 100%)',
            boxShadow: 'var(--shadow-float)',
          }}
        >
          <Wallet size={26} />
        </div>
        <span
          className="text-[13px] font-medium"
          style={{ color: 'var(--text-secondary)' }}
        >
          Loading Ledgerly...
        </span>
      </div>
    );
  }

  if (isFirebaseEnabled && !user && !useLocalMode) {
    return <AuthScreen />;
  }

  const openNewExpense = () => {
    setEditingExpense(null);
    setExpenseSheetOpen(true);
  };

  const openEditExpense = (expense: Expense) => {
    setEditingExpense(expense);
    setExpenseSheetOpen(true);
  };

  const pageTitle =
    activeTab === 'ledger'
      ? 'Ledger'
      : activeTab === 'fixed'
        ? 'Fixed Bills'
        : activeTab === 'stats'
          ? 'Statistics'
          : 'Settings';

  return (
    <div
      className="min-h-dvh flex flex-col"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      {/* Top Bar */}
      <header
        className={`sticky top-0 z-30 pt-safe transition-colors duration-200 ${
          scrolled ? 'ios-bar ios-hairline-b' : ''
        }`}
        style={{
          backgroundColor: scrolled ? undefined : 'var(--bg-canvas)',
        }}
      >
        <div className="max-w-lg mx-auto px-4 h-12 flex items-center justify-between relative">
          {/* Leading Synced Pill */}
          <div className="flex items-center z-10">
            <span
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold px-3 py-1 rounded-full"
              style={{
                backgroundColor: isCloudSynced
                  ? 'var(--success-soft)'
                  : 'var(--accent-soft)',
                color: isCloudSynced ? 'var(--success)' : 'var(--accent-text)',
              }}
            >
              {isCloudSynced ? (
                <>
                  <RefreshCw size={12} strokeWidth={2.5} />
                  <span>Synced</span>
                </>
              ) : (
                <span>Local</span>
              )}
            </span>
          </div>

          {/* Centered Inline Title on scroll */}
          <span
            className={`absolute left-1/2 -translate-x-1/2 text-[17px] font-semibold tracking-tight transition-opacity duration-200 pointer-events-none ${
              scrolled ? 'opacity-100' : 'opacity-0'
            }`}
            style={{ color: 'var(--text-primary)' }}
          >
            {pageTitle}
          </span>

          {/* Trailing White Circular Theme Button */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle light and dark theme"
            className="h-10 w-10 rounded-full ios-card flex items-center justify-center transition-transform active:scale-90 cursor-pointer z-10"
            style={{ color: 'var(--accent)' }}
          >
            {resolvedTheme === 'dark' ? (
              <Sun size={18} strokeWidth={2.2} />
            ) : (
              <Moon size={18} strokeWidth={2.2} />
            )}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-lg mx-auto px-4 pt-1 pb-nav-safe">
        <div className="mb-3.5 px-0.5">
          <h1
            className="text-[34px] font-extrabold tracking-tight leading-[1.12]"
            style={{ color: 'var(--text-primary)' }}
          >
            {pageTitle}
          </h1>
        </div>

        {activeTab === 'ledger' && (
          <LedgerPage
            selectedMonth={selectedMonth}
            onMonthChange={setSelectedMonth}
            onAddExpense={openNewExpense}
            onEditExpense={openEditExpense}
          />
        )}

        {activeTab === 'fixed' && (
          <FixedExpensesPage
            selectedMonth={selectedMonth}
            onMonthChange={setSelectedMonth}
            onNotify={notify}
          />
        )}

        {activeTab === 'stats' && (
          <StatsPage
            selectedMonth={selectedMonth}
            onMonthChange={setSelectedMonth}
            onNotify={notify}
          />
        )}

        {activeTab === 'settings' && <SettingsPage onNotify={notify} />}
      </main>

      {/* Bottom Tab Bar with Circular + Button on the Right */}
      <nav
        aria-label="Primary Navigation"
        className="fixed bottom-0 inset-x-0 z-40 ios-tabbar ios-hairline-t pb-safe"
      >
        <div className="max-w-lg mx-auto px-2 pt-2 pb-1 grid grid-cols-5 items-center">
          <button
            type="button"
            onClick={() => setActiveTab('ledger')}
            className="flex flex-col items-center justify-center gap-1 py-1 cursor-pointer transition-opacity active:opacity-60"
            style={{
              color: activeTab === 'ledger' ? 'var(--accent)' : 'var(--text-muted)',
            }}
          >
            <BookOpen size={21} strokeWidth={activeTab === 'ledger' ? 2.2 : 1.75} />
            <span className="text-[10px] font-semibold tracking-tight">Ledger</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('fixed')}
            className="flex flex-col items-center justify-center gap-1 py-1 cursor-pointer transition-opacity active:opacity-60"
            style={{
              color: activeTab === 'fixed' ? 'var(--accent)' : 'var(--text-muted)',
            }}
          >
            <CalendarClock size={21} strokeWidth={activeTab === 'fixed' ? 2.2 : 1.75} />
            <span className="text-[10px] font-semibold tracking-tight">Fixed</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('stats')}
            className="flex flex-col items-center justify-center gap-1 py-1 cursor-pointer transition-opacity active:opacity-60"
            style={{
              color: activeTab === 'stats' ? 'var(--accent)' : 'var(--text-muted)',
            }}
          >
            <BarChart3 size={21} strokeWidth={activeTab === 'stats' ? 2.2 : 1.75} />
            <span className="text-[10px] font-semibold tracking-tight">Stats</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className="flex flex-col items-center justify-center gap-1 py-1 cursor-pointer transition-opacity active:opacity-60"
            style={{
              color: activeTab === 'settings' ? 'var(--accent)' : 'var(--text-muted)',
            }}
          >
            <Settings size={21} strokeWidth={activeTab === 'settings' ? 2.2 : 1.75} />
            <span className="text-[10px] font-semibold tracking-tight">Settings</span>
          </button>

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={openNewExpense}
              aria-label="Add new entry"
              className="h-11 w-11 rounded-full flex items-center justify-center text-white cursor-pointer transition-transform active:scale-92"
              style={{
                background: 'linear-gradient(135deg, #6B63FF 0%, #483CEB 100%)',
                boxShadow: '0 6px 18px -2px rgba(72, 60, 235, 0.45)',
              }}
            >
              <Plus size={22} strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </nav>

      {/* Add / Edit Entry Sheet */}
      <ExpenseFormSheet
        open={expenseSheetOpen}
        onClose={() => setExpenseSheetOpen(false)}
        editingExpense={editingExpense}
        defaultDate={getDateForMonth(selectedMonth)}
        onSaved={(msg) => notify(msg)}
      />

      {/* Toast Feedback */}
      <Toast toast={toast} />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <DataProvider>
          <AppShell />
        </DataProvider>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
