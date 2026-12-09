import React, { useMemo, useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  Plus,
  ChevronUp,
  ChevronRight,
  Receipt,
  ArrowDownLeft,
  BarChart2,
  X,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { MonthSelector } from '../components/MonthSelector';
import { CategoryIcon } from '../components/CategoryIcon';
import { SPENT_FOR_OPTIONS } from '../lib/constants';
import {
  formatCurrency,
  formatDateHeader,
  formatMonthLabel,
  formatSpentFor,
} from '../lib/format';
import type { Expense, SpentForOption, TransactionType } from '../types';

interface LedgerPageProps {
  selectedMonth: string;
  onMonthChange: (monthKey: string) => void;
  onAddExpense: () => void;
  onEditExpense: (expense: Expense) => void;
}

export const LedgerPage: React.FC<LedgerPageProps> = ({
  selectedMonth,
  onMonthChange,
  onAddExpense,
  onEditExpense,
}) => {
  const { expenses, categories, currency } = useData();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<TransactionType | 'all'>('all');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [selectedSpentFor, setSelectedSpentFor] = useState<SpentForOption | 'all'>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [breakdownTab, setBreakdownTab] = useState<'category' | 'person'>('category');

  const categoryMap = useMemo(() => {
    return new Map(categories.map((c) => [c.id, c]));
  }, [categories]);

  const monthEntries = useMemo(
    () => expenses.filter((e) => e.monthKey === selectedMonth),
    [expenses, selectedMonth]
  );

  const monthDebits = useMemo(
    () => monthEntries.filter((e) => e.type !== 'credit'),
    [monthEntries]
  );

  const monthCredits = useMemo(
    () => monthEntries.filter((e) => e.type === 'credit'),
    [monthEntries]
  );

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return monthEntries.filter((e) => {
      const entryType: TransactionType = e.type === 'credit' ? 'credit' : 'debit';
      if (selectedType !== 'all' && entryType !== selectedType) {
        return false;
      }
      if (selectedCategoryId !== 'all') {
        if (entryType === 'credit' || e.categoryId !== selectedCategoryId) {
          return false;
        }
      }
      if (selectedSpentFor !== 'all') {
        if (entryType === 'credit' || e.spentFor !== selectedSpentFor) {
          return false;
        }
      }
      if (q) {
        const catName =
          entryType === 'credit'
            ? (e.creditSource || 'credit').toLowerCase()
            : categoryMap.get(e.categoryId)?.name.toLowerCase() || '';
        const person =
          entryType === 'credit'
            ? 'credit income'
            : formatSpentFor(e.spentFor, e.spentForOtherName).toLowerCase();
        const matches =
          e.title.toLowerCase().includes(q) ||
          (e.notes?.toLowerCase().includes(q) ?? false) ||
          catName.includes(q) ||
          person.includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [
    monthEntries,
    selectedType,
    selectedCategoryId,
    selectedSpentFor,
    searchQuery,
    categoryMap,
  ]);

  const totalSpent = useMemo(
    () => monthDebits.reduce((sum, e) => sum + e.amount, 0),
    [monthDebits]
  );

  const totalCredit = useMemo(
    () => monthCredits.reduce((sum, e) => sum + e.amount, 0),
    [monthCredits]
  );

  const monthlySavings = totalCredit - totalSpent;
  const savingsRate =
    totalCredit > 0 ? Math.round((monthlySavings / totalCredit) * 100) : null;

  const filteredNet = useMemo(
    () =>
      filteredEntries.reduce(
        (sum, e) => sum + (e.type === 'credit' ? e.amount : -e.amount),
        0
      ),
    [filteredEntries]
  );

  const fixedSpent = useMemo(
    () =>
      monthDebits
        .filter((e) => Boolean(e.fixedExpenseId))
        .reduce((sum, e) => sum + e.amount, 0),
    [monthDebits]
  );

  const categoryBreakdown = useMemo(() => {
    const totals = new Map<string, number>();
    for (const e of monthDebits) {
      totals.set(e.categoryId, (totals.get(e.categoryId) || 0) + e.amount);
    }
    return Array.from(totals.entries())
      .map(([catId, amount]) => ({
        id: catId,
        category: categoryMap.get(catId),
        amount,
        pct: totalSpent > 0 ? (amount / totalSpent) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [monthDebits, categoryMap, totalSpent]);

  const personBreakdown = useMemo(() => {
    const totals = new Map<string, number>();
    for (const e of monthDebits) {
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
  }, [monthDebits, totalSpent]);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, Expense[]>();
    for (const e of filteredEntries) {
      const arr = map.get(e.date) || [];
      arr.push(e);
      map.set(e.date, arr);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([date, items]) => ({
        date,
        items,
        netSubtotal: items.reduce(
          (sum, item) => sum + (item.type === 'credit' ? item.amount : -item.amount),
          0
        ),
      }));
  }, [filteredEntries]);

  const hasActiveFilters =
    selectedType !== 'all' ||
    selectedCategoryId !== 'all' ||
    selectedSpentFor !== 'all' ||
    searchQuery.trim().length > 0;

  return (
    <div className="space-y-4">
      <MonthSelector monthKey={selectedMonth} onChange={onMonthChange} />

      {/* Vibrant Indigo-Lavender Monthly Savings Card */}
      <div
        className="rounded-[26px] p-5 text-white relative overflow-hidden"
        style={{
          background:
            'linear-gradient(135deg, #6B64FF 0%, #5046F2 55%, #3A31E0 100%)',
          boxShadow: 'var(--shadow-float)',
        }}
      >
        {/* Subtle decorative corner arc */}
        <div
          className="absolute -right-12 -top-12 h-44 w-44 rounded-full pointer-events-none"
          style={{ background: 'rgba(255, 255, 255, 0.12)' }}
        />
        <div
          className="absolute -left-12 -bottom-16 h-40 w-40 rounded-full pointer-events-none"
          style={{ background: 'rgba(180, 170, 255, 0.1)' }}
        />

        <div className="relative z-10">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[15px] font-medium text-white/85">
              Monthly Savings
            </span>
            {savingsRate !== null ? (
              <span className="text-[13px] font-semibold px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm tabular-nums">
                {savingsRate >= 0
                  ? `${savingsRate}% saved`
                  : `${Math.abs(savingsRate)}% over`}
              </span>
            ) : (
              <span className="text-[13px] font-semibold px-3 py-1 rounded-full bg-white/20 tabular-nums">
                {monthEntries.length} {monthEntries.length === 1 ? 'entry' : 'entries'}
              </span>
            )}
          </div>

          <div className="mt-1.5 text-[38px] font-bold tracking-tight leading-none tabular-nums">
            {monthlySavings > 0 ? '+' : monthlySavings < 0 ? '-' : ''}
            {formatCurrency(Math.abs(monthlySavings), currency)}
          </div>

          <div className="mt-4 pt-3.5 border-t border-white/15 grid grid-cols-3 gap-2">
            <div>
              <span className="text-[13px] text-white/75 block">Credit</span>
              <span className="text-[16px] font-bold text-emerald-300 tabular-nums mt-0.5 block">
                +{formatCurrency(totalCredit, currency)}
              </span>
            </div>
            <div className="text-center">
              <span className="text-[13px] text-white/75 block">Spent</span>
              <span className="text-[16px] font-bold tabular-nums mt-0.5 block">
                -{formatCurrency(totalSpent, currency)}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[13px] text-white/75 block">Fixed</span>
              <span className="text-[16px] font-bold tabular-nums mt-0.5 block">
                {formatCurrency(fixedSpent, currency)}
              </span>
            </div>
          </div>

          {monthDebits.length > 0 && (
            <button
              type="button"
              onClick={() => setShowBreakdown((v) => !v)}
              className="mt-4 w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-white/16 active:bg-white/25 text-[14px] font-semibold transition-colors cursor-pointer"
            >
              <BarChart2 size={16} />
              <span>
                {showBreakdown ? 'Hide Breakdown' : 'Spending Breakdown'}
              </span>
              {showBreakdown ? <ChevronUp size={16} /> : <ChevronRight size={16} />}
            </button>
          )}
        </div>
      </div>

      {/* Expandable Breakdown Card */}
      {showBreakdown && monthDebits.length > 0 && (
        <div className="ios-card rounded-[22px] p-4 space-y-3.5 animate-fade-in">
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

          {breakdownTab === 'category' ? (
            <div className="space-y-3">
              {categoryBreakdown.map((item) => (
                <div key={item.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[13px]">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-6 w-6 rounded-[8px] flex items-center justify-center text-white"
                        style={{ backgroundColor: item.category?.color || '#5649F2' }}
                      >
                        <CategoryIcon name={item.category?.icon || 'wallet'} size={13} />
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
                        className="font-normal text-[11px]"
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
                        className="font-normal text-[11px]"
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
      )}

      {/* Pill Search Bar & Circular Filter Button */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2.5">
          <div
            className="flex-1 flex items-center gap-2.5 rounded-full px-4 h-11"
            style={{ backgroundColor: 'var(--bg-input)' }}
          >
            <Search size={17} style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search transactions..."
              className="w-full bg-transparent text-[15px] outline-none"
              style={{ color: 'var(--text-primary)' }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="h-4 w-4 rounded-full flex items-center justify-center cursor-pointer"
                style={{
                  backgroundColor: 'var(--text-muted)',
                  color: 'var(--bg-surface)',
                }}
              >
                <X size={11} strokeWidth={3} />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            aria-label="Toggle filters"
            className="h-11 w-11 rounded-full flex items-center justify-center transition-transform active:scale-90 cursor-pointer shrink-0"
            style={{
              backgroundColor:
                showFilters || hasActiveFilters ? 'var(--accent)' : 'var(--bg-input)',
              color:
                showFilters || hasActiveFilters ? '#ffffff' : 'var(--accent)',
            }}
          >
            <SlidersHorizontal size={18} />
          </button>
        </div>

        {showFilters && (
          <div className="ios-card rounded-[22px] p-4 space-y-3 animate-fade-in">
            <div>
              <span
                className="block text-[11px] font-semibold uppercase tracking-wider mb-1.5"
                style={{ color: 'var(--text-muted)' }}
              >
                Entry Type
              </span>
              <div
                className="grid grid-cols-3 p-0.5 rounded-[11px]"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              >
                {(
                  [
                    { value: 'all', label: 'All' },
                    { value: 'debit', label: 'Expenses' },
                    { value: 'credit', label: 'Credits' },
                  ] as const
                ).map((opt) => {
                  const active = selectedType === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setSelectedType(opt.value)}
                      className="py-1.5 rounded-[9px] text-[12px] font-semibold cursor-pointer transition-all"
                      style={{
                        backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                        color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                        boxShadow: active ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span
                className="block text-[11px] font-semibold uppercase tracking-wider mb-1.5"
                style={{ color: 'var(--text-muted)' }}
              >
                Category
              </span>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId('all')}
                  className="px-3 py-1 rounded-full text-[12px] font-semibold shrink-0 cursor-pointer"
                  style={{
                    backgroundColor:
                      selectedCategoryId === 'all' ? 'var(--accent)' : 'var(--bg-input)',
                    color:
                      selectedCategoryId === 'all' ? '#ffffff' : 'var(--text-secondary)',
                  }}
                >
                  All
                </button>
                {categories.map((cat) => {
                  const active = selectedCategoryId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategoryId(cat.id)}
                      className="px-3 py-1 rounded-full text-[12px] font-semibold shrink-0 cursor-pointer"
                      style={{
                        backgroundColor: active ? 'var(--accent)' : 'var(--bg-input)',
                        color: active ? '#ffffff' : 'var(--text-secondary)',
                      }}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span
                className="block text-[11px] font-semibold uppercase tracking-wider mb-1.5"
                style={{ color: 'var(--text-muted)' }}
              >
                Spent For
              </span>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                <button
                  type="button"
                  onClick={() => setSelectedSpentFor('all')}
                  className="px-3 py-1 rounded-full text-[12px] font-semibold shrink-0 cursor-pointer"
                  style={{
                    backgroundColor:
                      selectedSpentFor === 'all' ? 'var(--accent)' : 'var(--bg-input)',
                    color:
                      selectedSpentFor === 'all' ? '#ffffff' : 'var(--text-secondary)',
                  }}
                >
                  Everyone
                </button>
                {SPENT_FOR_OPTIONS.map((opt) => {
                  const active = selectedSpentFor === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setSelectedSpentFor(opt.value)}
                      className="px-3 py-1 rounded-full text-[12px] font-semibold shrink-0 cursor-pointer"
                      style={{
                        backgroundColor: active ? 'var(--accent)' : 'var(--bg-input)',
                        color: active ? '#ffffff' : 'var(--text-secondary)',
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {hasActiveFilters && (
              <div className="flex items-center justify-between pt-2 ios-hairline-t">
                <span
                  className="text-[12px] font-medium tabular-nums"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {filteredEntries.length} matching · Net{' '}
                  <strong>
                    {filteredNet > 0 ? '+' : filteredNet < 0 ? '-' : ''}
                    {formatCurrency(Math.abs(filteredNet), currency)}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedType('all');
                    setSelectedCategoryId('all');
                    setSelectedSpentFor('all');
                    setSearchQuery('');
                  }}
                  className="text-[12px] font-semibold cursor-pointer"
                  style={{ color: 'var(--accent)' }}
                >
                  Reset
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Date-Grouped Transaction Cards */}
      {groupedByDate.length === 0 ? (
        <div className="ios-card rounded-[22px] p-8 text-center space-y-3">
          <div
            className="h-12 w-12 rounded-[14px] mx-auto flex items-center justify-center"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent)',
            }}
          >
            <Receipt size={24} />
          </div>
          <div>
            <h3
              className="text-[16px] font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              {hasActiveFilters
                ? 'No Matching Entries'
                : `No Entries in ${formatMonthLabel(selectedMonth)}`}
            </h3>
            <p
              className="text-[13px] mt-1 max-w-xs mx-auto leading-snug"
              style={{ color: 'var(--text-secondary)' }}
            >
              {hasActiveFilters
                ? 'Try clearing your search or filter criteria.'
                : 'Tap + to log your salary, credits, or expenses to track your monthly savings.'}
            </p>
          </div>
          {!hasActiveFilters && (
            <button
              type="button"
              onClick={onAddExpense}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-[14px] font-semibold text-white cursor-pointer transition-transform active:scale-95"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <Plus size={16} strokeWidth={2.5} />
              Add Entry
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {groupedByDate.map((group) => (
            <div key={group.date} className="space-y-2">
              <div className="flex items-center justify-between px-1.5">
                <span
                  className="text-[13px] font-semibold uppercase tracking-wide"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {formatDateHeader(group.date)}
                </span>
                <span
                  className="text-[14px] font-bold tabular-nums"
                  style={{
                    color:
                      group.netSubtotal > 0 ? 'var(--success)' : 'var(--text-muted)',
                  }}
                >
                  {group.netSubtotal > 0 ? '+' : group.netSubtotal < 0 ? '-' : ''}
                  {formatCurrency(Math.abs(group.netSubtotal), currency)}
                </span>
              </div>

              <div className="ios-card rounded-[22px] overflow-hidden">
                {group.items.map((exp, idx) => {
                  const isCredit = exp.type === 'credit';
                  const cat = categoryMap.get(exp.categoryId);
                  const spentForLabel = formatSpentFor(
                    exp.spentFor,
                    exp.spentForOtherName
                  );
                  const isLast = idx === group.items.length - 1;

                  return (
                    <button
                      key={exp.id}
                      type="button"
                      onClick={() => onEditExpense(exp)}
                      className="w-full flex items-center gap-3.5 pl-4 pr-3.5 text-left transition-colors cursor-pointer active:opacity-70"
                    >
                      {isCredit ? (
                        <div
                          className="h-11 w-11 rounded-[14px] flex items-center justify-center shrink-0 my-3"
                          style={{
                            backgroundColor: 'var(--success-soft)',
                            color: 'var(--success)',
                          }}
                        >
                          <ArrowDownLeft size={21} strokeWidth={2.4} />
                        </div>
                      ) : (
                        <div
                          className="h-11 w-11 rounded-[14px] flex items-center justify-center shrink-0 text-white my-3"
                          style={{ backgroundColor: cat?.color || '#5649F2' }}
                        >
                          <CategoryIcon name={cat?.icon || 'wallet'} size={20} />
                        </div>
                      )}

                      <div
                        className={`min-w-0 flex-1 flex items-center gap-2 py-3 ${
                          !isLast ? 'ios-hairline-b' : ''
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span
                              className="text-[16px] font-bold truncate leading-snug"
                              style={{ color: 'var(--text-primary)' }}
                            >
                              {exp.title}
                            </span>
                            {isCredit ? (
                              <span
                                className="inline-flex items-center text-[11px] font-semibold px-2.5 py-0.5 rounded-full shrink-0"
                                style={{
                                  backgroundColor: 'var(--success-soft)',
                                  color: 'var(--success)',
                                }}
                              >
                                Credit
                              </span>
                            ) : (
                              exp.fixedExpenseId && (
                                <span
                                  className="inline-flex items-center text-[11px] font-semibold px-2.5 py-0.5 rounded-full shrink-0"
                                  style={{
                                    backgroundColor: 'var(--accent-soft)',
                                    color: 'var(--accent-text)',
                                  }}
                                >
                                  Fixed
                                </span>
                              )
                            )}
                          </div>

                          <div
                            className="text-[13px] mt-0.5 truncate"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {isCredit
                              ? exp.creditSource || 'Income'
                              : `${cat?.name || 'Uncategorized'} · ${spentForLabel}`}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className="text-[16px] font-bold tabular-nums"
                            style={{
                              color: isCredit
                                ? 'var(--success)'
                                : 'var(--text-primary)',
                            }}
                          >
                            {isCredit ? '+' : '-'}
                            {formatCurrency(exp.amount, currency)}
                          </span>
                          <ChevronRight
                            size={16}
                            style={{ color: 'var(--text-muted)', opacity: 0.55 }}
                          />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
