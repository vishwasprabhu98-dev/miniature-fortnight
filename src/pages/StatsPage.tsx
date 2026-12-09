import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Sliders,
  BarChart3,
  Check,
  Copy,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { MonthSelector } from '../components/MonthSelector';
import { CategoryIcon } from '../components/CategoryIcon';
import { CURRENCIES } from '../lib/constants';
import {
  formatCurrency,
  formatMonthLabel,
  formatSpentFor,
  shiftMonthKey,
} from '../lib/format';
import type { BudgetPeriodType } from '../types';

interface StatsPageProps {
  selectedMonth: string;
  onMonthChange: (monthKey: string) => void;
  onNotify: (text: string, tone?: 'success' | 'error') => void;
}

const MONTH_SHORT_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function sliderBackground(value: number, max: number, color = 'var(--accent)'): string {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return `linear-gradient(to right, ${color} 0%, ${color} ${pct}%, var(--bg-subtle) ${pct}%, var(--bg-subtle) 100%)`;
}

export const StatsPage: React.FC<StatsPageProps> = ({
  selectedMonth,
  onMonthChange,
  onNotify,
}) => {
  const { expenses, categories, budgets, currency, saveBudget } = useData();

  const [periodType, setPeriodType] = useState<BudgetPeriodType>('monthly');
  const [selectedYear, setSelectedYear] = useState<number>(() =>
    Number(selectedMonth.slice(0, 4))
  );
  const [subView, setSubView] = useState<'overview' | 'budget'>('overview');
  const [breakdownTab, setBreakdownTab] = useState<'category' | 'person'>('category');

  // Keep selectedYear synced when user changes month
  useEffect(() => {
    setSelectedYear(Number(selectedMonth.slice(0, 4)));
  }, [selectedMonth]);

  const periodKey = periodType === 'monthly' ? selectedMonth : String(selectedYear);
  const periodLabel =
    periodType === 'monthly' ? formatMonthLabel(selectedMonth) : `Year ${selectedYear}`;

  const currentBudget = budgets[periodKey];

  // Draft state for draggable budget editor
  const [draftMaster, setDraftMaster] = useState<number>(0);
  const [draftCategories, setDraftCategories] = useState<Record<string, number>>({});
  const [savingBudget, setSavingBudget] = useState(false);

  useEffect(() => {
    if (currentBudget) {
      setDraftMaster(currentBudget.masterAmount);
      setDraftCategories({ ...currentBudget.categoryBudgets });
    } else {
      setDraftMaster(periodType === 'monthly' ? 30000 : 360000);
      setDraftCategories({});
    }
  }, [currentBudget, periodKey, periodType]);

  const currencySymbol =
    CURRENCIES.find((c) => c.code === currency)?.symbol ?? currency;

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  // Filter entries for selected month or year
  const periodEntries = useMemo(() => {
    if (periodType === 'monthly') {
      return expenses.filter((e) => e.monthKey === selectedMonth);
    }
    const yearPrefix = `${selectedYear}-`;
    return expenses.filter((e) => e.monthKey.startsWith(yearPrefix));
  }, [expenses, periodType, selectedMonth, selectedYear]);

  const periodDebits = useMemo(
    () => periodEntries.filter((e) => e.type !== 'credit'),
    [periodEntries]
  );

  const periodCredits = useMemo(
    () => periodEntries.filter((e) => e.type === 'credit'),
    [periodEntries]
  );

  const totalSpent = useMemo(
    () => periodDebits.reduce((sum, e) => sum + e.amount, 0),
    [periodDebits]
  );

  const totalCredit = useMemo(
    () => periodCredits.reduce((sum, e) => sum + e.amount, 0),
    [periodCredits]
  );

  const netSavings = totalCredit - totalSpent;

  const spentByCategoryMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of periodDebits) {
      map.set(e.categoryId, (map.get(e.categoryId) || 0) + e.amount);
    }
    return map;
  }, [periodDebits]);

  const categoryBreakdown = useMemo(() => {
    return Array.from(spentByCategoryMap.entries())
      .map(([catId, amount]) => ({
        id: catId,
        category: categoryMap.get(catId),
        amount,
        pct: totalSpent > 0 ? (amount / totalSpent) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [spentByCategoryMap, categoryMap, totalSpent]);

  const personBreakdown = useMemo(() => {
    const totals = new Map<string, number>();
    for (const e of periodDebits) {
      const label = formatSpentFor(e.spentFor, e.spentForOtherName);
      totals.set(label, (totals.get(label) || 0) + e.amount);
    }
    return Array.from(totals.entries())
      .map(([label, amount]) => ({
        label,
        amount,
        pct: totalSpent > 0 ? (amount / totalSpent) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [periodDebits, totalSpent]);

  // Category budget remaining rows
  const categoryBudgetRows = useMemo(() => {
    const budgetMap = currentBudget?.categoryBudgets || {};
    const ids = new Set<string>([
      ...Object.keys(budgetMap).filter((id) => (budgetMap[id] || 0) > 0),
      ...Array.from(spentByCategoryMap.keys()),
    ]);

    return Array.from(ids)
      .map((catId) => {
        const allocated = budgetMap[catId] || 0;
        const spent = spentByCategoryMap.get(catId) || 0;
        const remaining = allocated - spent;
        const usedPct = allocated > 0 ? (spent / allocated) * 100 : spent > 0 ? 100 : 0;
        return {
          id: catId,
          category: categoryMap.get(catId),
          allocated,
          spent,
          remaining,
          usedPct,
        };
      })
      .sort((a, b) => b.allocated - a.allocated || b.spent - a.spent);
  }, [currentBudget, spentByCategoryMap, categoryMap]);

  // Yearly 12-month breakdown
  const yearlyMonthlyBars = useMemo(() => {
    if (periodType !== 'yearly') return [];
    const totals = new Array<number>(12).fill(0);
    for (const e of periodDebits) {
      const mIdx = Number(e.monthKey.slice(5, 7)) - 1;
      if (mIdx >= 0 && mIdx < 12) {
        totals[mIdx] += e.amount;
      }
    }
    const maxVal = Math.max(...totals, 1);
    return totals.map((amount, idx) => ({
      label: MONTH_SHORT_NAMES[idx],
      amount,
      heightPct: amount > 0 ? Math.max(8, (amount / maxVal) * 100) : 0,
      monthKey: `${selectedYear}-${String(idx + 1).padStart(2, '0')}`,
    }));
  }, [periodType, periodDebits, selectedYear]);

  // Draft editor calculations
  const totalAllocated = useMemo(
    () =>
      categories.reduce((sum, cat) => sum + (draftCategories[cat.id] || 0), 0),
    [categories, draftCategories]
  );

  const unallocated = draftMaster - totalAllocated;
  const masterSliderStep = periodType === 'monthly' ? 500 : 5000;
  const masterSliderMax = useMemo(() => {
    const baseMax = periodType === 'monthly' ? 150000 : 1800000;
    return Math.max(baseMax, Math.ceil((draftMaster * 1.4) / masterSliderStep) * masterSliderStep);
  }, [periodType, draftMaster, masterSliderStep]);

  const categorySliderStep = periodType === 'monthly' ? 100 : 1000;
  const categorySliderMax = Math.max(
    draftMaster,
    periodType === 'monthly' ? 20000 : 240000
  );

  const masterBudgetAmount = currentBudget?.masterAmount || 0;
  const masterRemaining = masterBudgetAmount - totalSpent;
  const masterUsedPct =
    masterBudgetAmount > 0 ? Math.round((totalSpent / masterBudgetAmount) * 100) : 0;

  const prevMonthKey = shiftMonthKey(selectedMonth, -1);
  const prevMonthBudget = budgets[prevMonthKey];
  const currentMonthBudget = budgets[selectedMonth];

  const handleSaveBudget = async () => {
    setSavingBudget(true);
    try {
      const cleanedCategories: Record<string, number> = {};
      for (const cat of categories) {
        const val = Math.max(0, Math.round(draftCategories[cat.id] || 0));
        if (val > 0) cleanedCategories[cat.id] = val;
      }

      await saveBudget({
        periodType,
        periodKey,
        masterAmount: Math.max(0, Math.round(draftMaster)),
        categoryBudgets: cleanedCategories,
      });
      onNotify(
        `${periodType === 'monthly' ? 'Monthly' : 'Yearly'} budget saved for ${periodLabel}`
      );
      setSubView('overview');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Failed to save budget',
        'error'
      );
    } finally {
      setSavingBudget(false);
    }
  };

  const handleCopyPreviousMonth = () => {
    if (!prevMonthBudget) return;
    setDraftMaster(prevMonthBudget.masterAmount);
    setDraftCategories({ ...prevMonthBudget.categoryBudgets });
    onNotify(`Copied budget from ${formatMonthLabel(prevMonthKey)}`);
  };

  const handleAutoFillYearlyFromMonthly = () => {
    if (!currentMonthBudget) return;
    setDraftMaster(currentMonthBudget.masterAmount * 12);
    const scaled: Record<string, number> = {};
    for (const [k, v] of Object.entries(currentMonthBudget.categoryBudgets)) {
      scaled[k] = v * 12;
    }
    setDraftCategories(scaled);
    onNotify('Filled yearly budget as 12× monthly budget');
  };

  const currentYearNum = new Date().getFullYear();

  return (
    <div className="space-y-4">
      {/* Monthly vs Yearly Segmented Control */}
      <div
        className="grid grid-cols-2 p-1 rounded-[14px]"
        style={{ backgroundColor: 'var(--bg-subtle)' }}
      >
        <button
          type="button"
          onClick={() => setPeriodType('monthly')}
          className="py-2 rounded-[11px] text-[13px] font-semibold transition-all cursor-pointer"
          style={{
            backgroundColor:
              periodType === 'monthly' ? 'var(--bg-surface)' : 'transparent',
            color:
              periodType === 'monthly' ? 'var(--text-primary)' : 'var(--text-secondary)',
            boxShadow:
              periodType === 'monthly' ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
          }}
        >
          Monthly
        </button>
        <button
          type="button"
          onClick={() => setPeriodType('yearly')}
          className="py-2 rounded-[11px] text-[13px] font-semibold transition-all cursor-pointer"
          style={{
            backgroundColor:
              periodType === 'yearly' ? 'var(--bg-surface)' : 'transparent',
            color:
              periodType === 'yearly' ? 'var(--text-primary)' : 'var(--text-secondary)',
            boxShadow:
              periodType === 'yearly' ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
          }}
        >
          Yearly
        </button>
      </div>

      {/* Period Selector */}
      {periodType === 'monthly' ? (
        <MonthSelector monthKey={selectedMonth} onChange={onMonthChange} />
      ) : (
        <div className="flex items-center justify-between rounded-full px-2.5 h-12 ios-card">
          <button
            type="button"
            onClick={() => setSelectedYear((y) => y - 1)}
            aria-label="Previous year"
            className="h-9 w-9 rounded-full flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
            style={{ color: 'var(--accent)' }}
          >
            <ChevronLeft size={20} strokeWidth={2.4} />
          </button>

          <div className="flex items-center gap-2">
            <span
              className="text-[16px] font-semibold tracking-tight tabular-nums"
              style={{ color: 'var(--text-primary)' }}
            >
              {selectedYear}
            </span>
            {selectedYear !== currentYearNum && (
              <button
                type="button"
                onClick={() => setSelectedYear(currentYearNum)}
                className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-text)',
                }}
              >
                This Year
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setSelectedYear((y) => y + 1)}
            aria-label="Next year"
            className="h-9 w-9 rounded-full flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
            style={{ color: 'var(--accent)' }}
          >
            <ChevronRight size={20} strokeWidth={2.4} />
          </button>
        </div>
      )}

      {/* Sub-view Switcher: Overview vs Set Budget */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => setSubView('overview')}
          className="h-10 rounded-full flex items-center justify-center gap-1.5 text-[13px] font-semibold cursor-pointer transition-all"
          style={{
            backgroundColor:
              subView === 'overview' ? 'var(--accent)' : 'var(--bg-surface)',
            color: subView === 'overview' ? '#ffffff' : 'var(--text-secondary)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <BarChart3 size={15} />
          <span>Overview</span>
        </button>
        <button
          type="button"
          onClick={() => setSubView('budget')}
          className="h-10 rounded-full flex items-center justify-center gap-1.5 text-[13px] font-semibold cursor-pointer transition-all"
          style={{
            backgroundColor:
              subView === 'budget' ? 'var(--accent)' : 'var(--bg-surface)',
            color: subView === 'budget' ? '#ffffff' : 'var(--text-secondary)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <Sliders size={15} />
          <span>{currentBudget ? 'Adjust Budget' : 'Set Budget'}</span>
        </button>
      </div>

      {subView === 'overview' ? (
        <div className="space-y-4">
          {/* Budget Overview Hero Card */}
          <div
            className="rounded-[26px] p-5 text-white relative overflow-hidden"
            style={{
              background:
                'linear-gradient(135deg, #6B64FF 0%, #5046F2 55%, #3A31E0 100%)',
              boxShadow: 'var(--shadow-float)',
            }}
          >
            <div
              className="absolute -right-12 -top-12 h-44 w-44 rounded-full pointer-events-none"
              style={{ background: 'rgba(255, 255, 255, 0.12)' }}
            />

            <div className="relative z-10">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[14px] font-medium text-white/85">
                  {masterBudgetAmount > 0
                    ? `${periodType === 'monthly' ? 'Monthly' : 'Yearly'} Budget Remaining`
                    : `${periodType === 'monthly' ? 'Monthly' : 'Yearly'} Total Spent`}
                </span>
                {masterBudgetAmount > 0 && (
                  <span
                    className="text-[12px] font-semibold px-3 py-1 rounded-full tabular-nums"
                    style={{
                      backgroundColor:
                        masterUsedPct > 100
                          ? 'rgba(255, 69, 58, 0.35)'
                          : 'rgba(255, 255, 255, 0.2)',
                    }}
                  >
                    {masterUsedPct}% used
                  </span>
                )}
              </div>

              <div className="mt-1.5 text-[36px] font-bold tracking-tight leading-none tabular-nums">
                {masterBudgetAmount > 0 ? (
                  <>
                    {masterRemaining < 0 ? '-' : ''}
                    {formatCurrency(Math.abs(masterRemaining), currency)}
                  </>
                ) : (
                  formatCurrency(totalSpent, currency)
                )}
              </div>

              {masterBudgetAmount > 0 ? (
                <div className="mt-3.5 space-y-1.5">
                  <div className="h-2 rounded-full overflow-hidden bg-white/20">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, masterUsedPct)}%`,
                        backgroundColor:
                          masterUsedPct > 100
                            ? '#FF6B6B'
                            : masterUsedPct >= 80
                              ? '#FDE047'
                              : '#86EFAC',
                      }}
                    />
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setSubView('budget')}
                  className="mt-3.5 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/18 active:bg-white/25 text-[13px] font-semibold cursor-pointer"
                >
                  <Sliders size={14} />
                  Set {periodType === 'monthly' ? 'Monthly' : 'Yearly'} Budget
                </button>
              )}

              <div className="mt-4 pt-3.5 border-t border-white/15 grid grid-cols-3 gap-2">
                <div>
                  <span className="text-[12px] text-white/75 block">Master Budget</span>
                  <span className="text-[15px] font-bold tabular-nums mt-0.5 block">
                    {masterBudgetAmount > 0
                      ? formatCurrency(masterBudgetAmount, currency)
                      : 'Not set'}
                  </span>
                </div>
                <div className="text-center">
                  <span className="text-[12px] text-white/75 block">Spent</span>
                  <span className="text-[15px] font-bold tabular-nums mt-0.5 block">
                    {formatCurrency(totalSpent, currency)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[12px] text-white/75 block">Savings</span>
                  <span className="text-[15px] font-bold text-emerald-300 tabular-nums mt-0.5 block">
                    {netSavings > 0 ? '+' : netSavings < 0 ? '-' : ''}
                    {formatCurrency(Math.abs(netSavings), currency)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Yearly 12-Month Trend Chart */}
          {periodType === 'yearly' && (
            <div className="ios-card rounded-[22px] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2
                  className="text-[14px] font-bold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Monthly Spending · {selectedYear}
                </h2>
                <span
                  className="text-[12px] font-semibold tabular-nums"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Avg {formatCurrency(totalSpent / 12, currency)}/mo
                </span>
              </div>

              <div className="grid grid-cols-12 gap-1.5 items-end h-28 pt-2">
                {yearlyMonthlyBars.map((bar) => (
                  <button
                    key={bar.monthKey}
                    type="button"
                    onClick={() => {
                      onMonthChange(bar.monthKey);
                      setPeriodType('monthly');
                    }}
                    title={`${bar.label}: ${formatCurrency(bar.amount, currency)}`}
                    className="flex flex-col items-center justify-end gap-1.5 h-full cursor-pointer group"
                  >
                    <div
                      className="w-full rounded-t-md transition-all"
                      style={{
                        height: `${bar.heightPct}%`,
                        minHeight: bar.amount > 0 ? '6px' : '2px',
                        backgroundColor:
                          bar.amount > 0 ? 'var(--accent)' : 'var(--bg-subtle)',
                      }}
                    />
                    <span
                      className="text-[10px] font-semibold"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {bar.label.slice(0, 1)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Category Budget Remaining Card */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <h2 className="ios-section-label">Category Budget Remaining</h2>
              <button
                type="button"
                onClick={() => setSubView('budget')}
                className="text-[12px] font-semibold cursor-pointer"
                style={{ color: 'var(--accent)' }}
              >
                Edit
              </button>
            </div>

            {categoryBudgetRows.length === 0 ? (
              <div className="ios-card rounded-[22px] p-6 text-center space-y-2">
                <p
                  className="text-[14px] font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  No category budgets or spending yet
                </p>
                <p className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                  Tap Set Budget to allocate your {periodType} master budget across categories.
                </p>
              </div>
            ) : (
              <div className="ios-card rounded-[22px] overflow-hidden">
                {categoryBudgetRows.map((row, idx) => {
                  const isLast = idx === categoryBudgetRows.length - 1;
                  const isOver = row.allocated > 0 && row.remaining < 0;
                  const isNear = row.allocated > 0 && row.usedPct >= 80 && !isOver;
                  const barColor = isOver
                    ? 'var(--danger)'
                    : isNear
                      ? 'var(--warning)'
                      : row.category?.color || 'var(--accent)';

                  return (
                    <div
                      key={row.id}
                      className={`p-3.5 space-y-2 ${!isLast ? 'ios-hairline-b' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="h-8 w-8 rounded-[10px] flex items-center justify-center text-white shrink-0"
                            style={{ backgroundColor: row.category?.color || '#5649F2' }}
                          >
                            <CategoryIcon
                              name={row.category?.icon || 'wallet'}
                              size={15}
                            />
                          </span>
                          <div className="min-w-0">
                            <div
                              className="text-[14px] font-bold truncate"
                              style={{ color: 'var(--text-primary)' }}
                            >
                              {row.category?.name || 'Uncategorized'}
                            </div>
                            <div
                              className="text-[12px] tabular-nums"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {formatCurrency(row.spent, currency)} spent
                              {row.allocated > 0
                                ? ` of ${formatCurrency(row.allocated, currency)}`
                                : ''}
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          {row.allocated > 0 ? (
                            <span
                              className="inline-block text-[12px] font-bold px-2.5 py-1 rounded-full tabular-nums"
                              style={{
                                backgroundColor: isOver
                                  ? 'var(--danger-soft)'
                                  : 'var(--success-soft)',
                                color: isOver ? 'var(--danger)' : 'var(--success)',
                              }}
                            >
                              {isOver
                                ? `Over ${formatCurrency(Math.abs(row.remaining), currency)}`
                                : `${formatCurrency(row.remaining, currency)} left`}
                            </span>
                          ) : (
                            <span
                              className="inline-block text-[11px] font-semibold px-2.5 py-1 rounded-full"
                              style={{
                                backgroundColor: 'var(--bg-subtle)',
                                color: 'var(--text-muted)',
                              }}
                            >
                              No limit
                            </span>
                          )}
                        </div>
                      </div>

                      {row.allocated > 0 && (
                        <div
                          className="h-1.5 rounded-full overflow-hidden"
                          style={{ backgroundColor: 'var(--bg-subtle)' }}
                        >
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${Math.min(100, Math.max(row.spent > 0 ? 4 : 0, row.usedPct))}%`,
                              backgroundColor: barColor,
                            }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Spending Breakdown: By Category / By Spent For */}
          <div className="space-y-2">
            <h2 className="ios-section-label">Spending Breakdown</h2>

            <div className="ios-card rounded-[22px] p-4 space-y-3.5">
              <div
                className="grid grid-cols-2 p-0.5 rounded-[11px]"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              >
                <button
                  type="button"
                  onClick={() => setBreakdownTab('category')}
                  className="py-1.5 rounded-[9px] text-[13px] font-semibold transition-all cursor-pointer"
                  style={{
                    backgroundColor:
                      breakdownTab === 'category' ? 'var(--bg-surface)' : 'transparent',
                    color:
                      breakdownTab === 'category'
                        ? 'var(--text-primary)'
                        : 'var(--text-secondary)',
                    boxShadow:
                      breakdownTab === 'category'
                        ? '0 1px 3px rgba(0,0,0,0.08)'
                        : 'none',
                  }}
                >
                  By Category
                </button>
                <button
                  type="button"
                  onClick={() => setBreakdownTab('person')}
                  className="py-1.5 rounded-[9px] text-[13px] font-semibold transition-all cursor-pointer"
                  style={{
                    backgroundColor:
                      breakdownTab === 'person' ? 'var(--bg-surface)' : 'transparent',
                    color:
                      breakdownTab === 'person'
                        ? 'var(--text-primary)'
                        : 'var(--text-secondary)',
                    boxShadow:
                      breakdownTab === 'person'
                        ? '0 1px 3px rgba(0,0,0,0.08)'
                        : 'none',
                  }}
                >
                  By Spent For
                </button>
              </div>

              {periodDebits.length === 0 ? (
                <p
                  className="text-center text-[13px] py-4"
                  style={{ color: 'var(--text-muted)' }}
                >
                  No expenses recorded for {periodLabel}.
                </p>
              ) : breakdownTab === 'category' ? (
                <div className="space-y-3">
                  {categoryBreakdown.map((item) => (
                    <div key={item.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-[13px]">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-6 w-6 rounded-[7px] flex items-center justify-center text-white"
                            style={{ backgroundColor: item.category?.color || '#5649F2' }}
                          >
                            <CategoryIcon
                              name={item.category?.icon || 'wallet'}
                              size={13}
                            />
                          </span>
                          <span
                            className="font-semibold"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {item.category?.name || 'Uncategorized'}
                          </span>
                        </div>
                        <div
                          className="font-bold tabular-nums"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {formatCurrency(item.amount, currency)}{' '}
                          <span
                            className="font-normal text-[12px]"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {Math.round(item.pct)}%
                          </span>
                        </div>
                      </div>
                      <div
                        className="h-1.5 rounded-full overflow-hidden"
                        style={{ backgroundColor: 'var(--bg-subtle)' }}
                      >
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.max(4, item.pct)}%`,
                            backgroundColor: item.category?.color || 'var(--accent)',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  {personBreakdown.map((item) => (
                    <div key={item.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-[13px]">
                        <span
                          className="font-semibold"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {item.label}
                        </span>
                        <div
                          className="font-bold tabular-nums"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {formatCurrency(item.amount, currency)}{' '}
                          <span
                            className="font-normal text-[12px]"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {Math.round(item.pct)}%
                          </span>
                        </div>
                      </div>
                      <div
                        className="h-1.5 rounded-full overflow-hidden"
                        style={{ backgroundColor: 'var(--bg-subtle)' }}
                      >
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.max(4, item.pct)}%`,
                            backgroundColor: 'var(--accent)',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* SET BUDGET VIEW WITH DRAGGABLE AMOUNT SELECTORS */
        <div className="space-y-4">
          {/* Quick Helper Actions */}
          {periodType === 'monthly' && prevMonthBudget && (
            <button
              type="button"
              onClick={handleCopyPreviousMonth}
              className="w-full py-2.5 px-4 rounded-full ios-card flex items-center justify-center gap-2 text-[13px] font-semibold cursor-pointer active:opacity-75"
              style={{ color: 'var(--accent)' }}
            >
              <Copy size={14} />
              Copy from {formatMonthLabel(prevMonthKey)}
            </button>
          )}

          {periodType === 'yearly' && currentMonthBudget && (
            <button
              type="button"
              onClick={handleAutoFillYearlyFromMonthly}
              className="w-full py-2.5 px-4 rounded-full ios-card flex items-center justify-center gap-2 text-[13px] font-semibold cursor-pointer active:opacity-75"
              style={{ color: 'var(--accent)' }}
            >
              <Sparkles size={14} />
              Auto-fill as 12× {formatMonthLabel(selectedMonth)} Budget
            </button>
          )}

          {/* Master Budget Draggable Selector */}
          <div className="ios-card rounded-[22px] p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span
                  className="text-[12px] font-semibold uppercase tracking-wide block"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {periodType === 'monthly' ? 'Monthly' : 'Yearly'} Master Budget
                </span>
                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Drag slider or type exact amount
                </span>
              </div>

              <div
                className="flex items-center gap-1 rounded-[12px] px-3 py-1.5"
                style={{ backgroundColor: 'var(--bg-input)' }}
              >
                <span
                  className="text-[16px] font-bold shrink-0"
                  style={{ color: 'var(--accent)' }}
                >
                  {currencySymbol}
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  value={draftMaster || ''}
                  onChange={(e) =>
                    setDraftMaster(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-24 bg-transparent text-[18px] font-bold text-right outline-none tabular-nums"
                  style={{ color: 'var(--text-primary)' }}
                />
              </div>
            </div>

            <div className="pt-1">
              <input
                type="range"
                min={0}
                max={masterSliderMax}
                step={masterSliderStep}
                value={Math.min(draftMaster, masterSliderMax)}
                onChange={(e) => setDraftMaster(Number(e.target.value))}
                className="ios-slider"
                style={{
                  background: sliderBackground(draftMaster, masterSliderMax),
                }}
              />
              <div
                className="flex justify-between text-[11px] font-medium mt-1.5 tabular-nums"
                style={{ color: 'var(--text-muted)' }}
              >
                <span>{formatCurrency(0, currency)}</span>
                <span>{formatCurrency(masterSliderMax, currency)}</span>
              </div>
            </div>

            {/* Allocation summary */}
            <div
              className="rounded-[14px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-[12px]"
              style={{
                backgroundColor:
                  unallocated < 0 ? 'var(--danger-soft)' : 'var(--accent-soft)',
                color: unallocated < 0 ? 'var(--danger)' : 'var(--accent-text)',
              }}
            >
              <span className="font-semibold flex items-center gap-1.5 tabular-nums">
                {unallocated < 0 && <AlertTriangle size={14} />}
                Allocated: {formatCurrency(totalAllocated, currency)}
              </span>
              <span className="font-bold tabular-nums">
                {unallocated < 0
                  ? `Over by ${formatCurrency(Math.abs(unallocated), currency)}`
                  : `${formatCurrency(unallocated, currency)} unallocated`}
              </span>
            </div>
          </div>

          {/* Per-Category Draggable Sliders */}
          <div className="space-y-2">
            <h2 className="ios-section-label">Category Budgets</h2>

            <div className="ios-card rounded-[22px] overflow-hidden">
              {categories.map((cat, idx) => {
                const val = draftCategories[cat.id] || 0;
                const isLast = idx === categories.length - 1;
                const pctOfMaster =
                  draftMaster > 0 ? Math.round((val / draftMaster) * 100) : 0;

                return (
                  <div
                    key={cat.id}
                    className={`p-4 space-y-2.5 ${!isLast ? 'ios-hairline-b' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="h-8 w-8 rounded-[10px] flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: cat.color }}
                        >
                          <CategoryIcon name={cat.icon} size={15} />
                        </span>
                        <div className="min-w-0">
                          <div
                            className="text-[14px] font-bold truncate"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {cat.name}
                          </div>
                          <div
                            className="text-[11px] tabular-nums"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {pctOfMaster}% of master
                          </div>
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-1 rounded-[10px] px-2.5 py-1"
                        style={{ backgroundColor: 'var(--bg-input)' }}
                      >
                        <span
                          className="text-[13px] font-bold"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {currencySymbol}
                        </span>
                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          value={val || ''}
                          placeholder="0"
                          onChange={(e) => {
                            const nextVal = Math.max(0, Number(e.target.value) || 0);
                            setDraftCategories((prev) => ({
                              ...prev,
                              [cat.id]: nextVal,
                            }));
                          }}
                          className="w-20 bg-transparent text-[14px] font-bold text-right outline-none tabular-nums"
                          style={{ color: 'var(--text-primary)' }}
                        />
                      </div>
                    </div>

                    <input
                      type="range"
                      min={0}
                      max={categorySliderMax}
                      step={categorySliderStep}
                      value={Math.min(val, categorySliderMax)}
                      onChange={(e) => {
                        const nextVal = Number(e.target.value);
                        setDraftCategories((prev) => ({
                          ...prev,
                          [cat.id]: nextVal,
                        }));
                      }}
                      className="ios-slider"
                      style={{
                        background: sliderBackground(val, categorySliderMax, cat.color),
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Save Button */}
          <button
            type="button"
            onClick={handleSaveBudget}
            disabled={savingBudget}
            className="w-full h-12 rounded-full font-semibold text-[15px] text-white flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.98] disabled:opacity-50"
            style={{
              background: 'linear-gradient(135deg, #6B63FF 0%, #483CEB 100%)',
              boxShadow: 'var(--shadow-float)',
            }}
          >
            <Check size={18} strokeWidth={2.5} />
            <span>
              {savingBudget
                ? 'Saving...'
                : `Save ${periodType === 'monthly' ? 'Monthly' : 'Yearly'} Budget`}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
