import React, { useMemo, useState } from 'react';
import {
  Plus,
  CheckCircle2,
  CalendarClock,
  Pencil,
  Trash2,
  User,
  Lock,
  Calendar,
  ChevronRight,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { MonthSelector } from '../components/MonthSelector';
import { CategoryIcon } from '../components/CategoryIcon';
import { BottomSheet } from '../components/BottomSheet';
import { SpentForSelector } from '../components/SpentForSelector';
import { CURRENCIES } from '../lib/constants';
import { DuplicateFixedExpenseError } from '../services/dataService';
import {
  formatCurrency,
  formatMonthLabel,
  formatShortMonth,
  formatSpentFor,
  getDateForMonth,
} from '../lib/format';
import type { FixedExpense, SpentForOption } from '../types';

interface FixedExpensesPageProps {
  selectedMonth: string;
  onMonthChange: (monthKey: string) => void;
  onNotify: (text: string, tone?: 'success' | 'error') => void;
}

export const FixedExpensesPage: React.FC<FixedExpensesPageProps> = ({
  selectedMonth,
  onMonthChange,
  onNotify,
}) => {
  const {
    fixedExpenses,
    categories,
    currency,
    addFixedExpense,
    updateFixedExpense,
    deleteFixedExpense,
    addFixedExpenseToLedger,
    getFixedExpenseLedgerEntry,
    deleteExpense,
  } = useData();

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const currencySymbol =
    CURRENCIES.find((c) => c.code === currency)?.symbol ?? currency;

  // Create / Edit Fixed Expense Template Sheet state
  const [formOpen, setFormOpen] = useState(false);
  const [editingFixed, setEditingFixed] = useState<FixedExpense | null>(null);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [spentFor, setSpentFor] = useState<SpentForOption>('myself');
  const [spentForOtherName, setSpentForOtherName] = useState('');
  const [dueDay, setDueDay] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [otherError, setOtherError] = useState('');
  const [savingTemplate, setSavingTemplate] = useState(false);

  // Selected Fixed Expense for "Add to Ledger" action sheet
  const [activeFixed, setActiveFixed] = useState<FixedExpense | null>(null);
  const [confirmAmount, setConfirmAmount] = useState('');
  const [confirmDate, setConfirmDate] = useState('');
  const [addingToLedger, setAddingToLedger] = useState(false);

  const stats = useMemo(() => {
    let totalBudget = 0;
    let addedAmount = 0;
    let addedCount = 0;
    for (const f of fixedExpenses) {
      totalBudget += f.amount;
      const entry = getFixedExpenseLedgerEntry(f.id, selectedMonth);
      if (entry) {
        addedAmount += entry.amount;
        addedCount += 1;
      }
    }
    return {
      totalBudget,
      addedAmount,
      addedCount,
      remainingAmount: Math.max(0, totalBudget - addedAmount),
      pct: totalBudget > 0 ? Math.min(100, (addedAmount / totalBudget) * 100) : 0,
    };
  }, [fixedExpenses, getFixedExpenseLedgerEntry, selectedMonth]);

  const openCreateForm = () => {
    setEditingFixed(null);
    setTitle('');
    setAmount('');
    setCategoryId(categories[0]?.id || '');
    setSpentFor('myself');
    setSpentForOtherName('');
    setDueDay('');
    setNotes('');
    setFormError('');
    setOtherError('');
    setFormOpen(true);
  };

  const openEditForm = (item: FixedExpense) => {
    setEditingFixed(item);
    setTitle(item.title);
    setAmount(String(item.amount));
    setCategoryId(item.categoryId);
    setSpentFor(item.spentFor);
    setSpentForOtherName(item.spentForOtherName || '');
    setDueDay(item.dueDay ? String(item.dueDay) : '');
    setNotes(item.notes || '');
    setFormError('');
    setOtherError('');
    setActiveFixed(null);
    setFormOpen(true);
  };

  const openActionSheet = (item: FixedExpense) => {
    setActiveFixed(item);
    setConfirmAmount(String(item.amount));
    setConfirmDate(getDateForMonth(selectedMonth, item.dueDay));
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setOtherError('');

    const parsedAmount = parseFloat(amount);
    if (!title.trim()) {
      setFormError('Please enter a name for this fixed expense.');
      return;
    }
    if (!parsedAmount || parsedAmount <= 0) {
      setFormError('Please enter a valid monthly amount.');
      return;
    }
    if (!categoryId) {
      setFormError('Please select a category.');
      return;
    }
    if (spentFor === 'other' && !spentForOtherName.trim()) {
      setOtherError('Please enter the person name for "Other".');
      return;
    }
    const parsedDueDay = dueDay ? parseInt(dueDay, 10) : undefined;
    if (parsedDueDay !== undefined && (parsedDueDay < 1 || parsedDueDay > 31)) {
      setFormError('Due day must be between 1 and 31.');
      return;
    }

    setSavingTemplate(true);
    try {
      const payload = {
        title: title.trim(),
        amount: Math.round(parsedAmount * 100) / 100,
        categoryId,
        spentFor,
        spentForOtherName: spentFor === 'other' ? spentForOtherName.trim() : undefined,
        dueDay: parsedDueDay,
        notes: notes.trim() || undefined,
      };
      if (editingFixed) {
        await updateFixedExpense(editingFixed.id, payload);
        onNotify('Fixed expense updated');
      } else {
        await addFixedExpense(payload);
        onNotify('Fixed monthly expense created');
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSavingTemplate(false);
    }
  };

  const handleDeleteTemplate = async () => {
    if (!editingFixed) return;
    setSavingTemplate(true);
    try {
      await deleteFixedExpense(editingFixed.id);
      onNotify('Fixed expense deleted');
      setFormOpen(false);
    } finally {
      setSavingTemplate(false);
    }
  };

  const handleConfirmAddToLedger = async () => {
    if (!activeFixed) return;
    const parsed = parseFloat(confirmAmount);
    if (!parsed || parsed <= 0) {
      onNotify('Enter a valid amount', 'error');
      return;
    }

    setAddingToLedger(true);
    try {
      await addFixedExpenseToLedger(activeFixed, selectedMonth, {
        amount: Math.round(parsed * 100) / 100,
        date: confirmDate,
      });
      onNotify(`Added "${activeFixed.title}" to ${formatShortMonth(selectedMonth)} ledger`);
      setActiveFixed(null);
    } catch (err) {
      if (err instanceof DuplicateFixedExpenseError) {
        onNotify(
          `Already added for ${formatShortMonth(selectedMonth)} (once per month limit)`,
          'error'
        );
      } else {
        onNotify(
          err instanceof Error ? err.message : 'Could not add to ledger',
          'error'
        );
      }
    } finally {
      setAddingToLedger(false);
    }
  };

  const activeLedgerEntry = activeFixed
    ? getFixedExpenseLedgerEntry(activeFixed.id, selectedMonth)
    : undefined;

  return (
    <div className="space-y-4">
      <MonthSelector monthKey={selectedMonth} onChange={onMonthChange} />

      {/* iOS Summary Card */}
      <div className="ios-card rounded-[20px] p-4 space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span
              className="text-[12px] font-semibold uppercase tracking-wide"
              style={{ color: 'var(--text-secondary)' }}
            >
              Fixed Monthly Total
            </span>
            <div
              className="text-[28px] font-bold tracking-tight mt-0.5 tabular-nums leading-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              {formatCurrency(stats.totalBudget, currency)}
            </div>
          </div>
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full text-[13px] font-semibold text-white cursor-pointer shrink-0 transition-transform active:scale-95"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            <Plus size={15} strokeWidth={2.5} />
            New
          </button>
        </div>

        {/* Thin iOS Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[12px] tabular-nums">
            <span className="font-semibold" style={{ color: 'var(--success)' }}>
              Added {formatCurrency(stats.addedAmount, currency)} ({stats.addedCount}/
              {fixedExpenses.length})
            </span>
            <span className="font-medium" style={{ color: 'var(--text-muted)' }}>
              Left {formatCurrency(stats.remainingAmount, currency)}
            </span>
          </div>
          <div
            className="h-1.5 rounded-full overflow-hidden"
            style={{ backgroundColor: 'var(--bg-subtle)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${stats.pct}%`,
                backgroundColor: 'var(--accent)',
              }}
            />
          </div>
        </div>
      </div>

      {/* iOS InsetGrouped Fixed Expenses List */}
      {fixedExpenses.length === 0 ? (
        <div className="ios-card rounded-[20px] p-8 text-center space-y-3">
          <div
            className="h-12 w-12 rounded-[14px] mx-auto flex items-center justify-center"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent)',
            }}
          >
            <CalendarClock size={24} />
          </div>
          <div>
            <h3
              className="text-[16px] font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              No Fixed Bills Yet
            </h3>
            <p
              className="text-[13px] mt-1 max-w-xs mx-auto leading-snug"
              style={{ color: 'var(--text-secondary)' }}
            >
              Add recurring bills like Rent, Wi-Fi, Subscriptions, or EMIs. Tap any
              bill to add it once per month to your ledger.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-[14px] font-semibold text-white cursor-pointer transition-transform active:scale-95"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            <Plus size={16} strokeWidth={2.5} />
            Add Fixed Bill
          </button>
        </div>
      ) : (
        <div className="space-y-1.5">
          <div className="ios-section-label">
            Bills for {formatShortMonth(selectedMonth)}
          </div>

          <div className="ios-card rounded-[18px] overflow-hidden">
            {fixedExpenses.map((item, idx) => {
              const cat = categoryMap.get(item.categoryId);
              const ledgerEntry = getFixedExpenseLedgerEntry(item.id, selectedMonth);
              const isAdded = Boolean(ledgerEntry);
              const spentForLabel = formatSpentFor(
                item.spentFor,
                item.spentForOtherName
              );
              const isLast = idx === fixedExpenses.length - 1;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openActionSheet(item)}
                  className="w-full flex items-center gap-3 pl-3.5 pr-3 text-left cursor-pointer transition-opacity active:opacity-70"
                >
                  <div
                    className="h-10 w-10 rounded-[11px] flex items-center justify-center shrink-0 text-white my-2.5"
                    style={{ backgroundColor: cat?.color || '#7C5CFF' }}
                  >
                    <CategoryIcon name={cat?.icon || 'repeat'} size={18} />
                  </div>

                  <div
                    className={`min-w-0 flex-1 flex items-center gap-2 py-2.5 ${
                      !isLast ? 'ios-hairline-b' : ''
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="text-[15px] font-semibold truncate"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {item.title}
                        </span>
                        {item.dueDay && (
                          <span
                            className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md shrink-0 tabular-nums"
                            style={{
                              backgroundColor: 'var(--bg-subtle)',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            Day {item.dueDay}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center flex-wrap gap-1.5 mt-0.5">
                        <span
                          className="text-[13px] font-semibold tabular-nums"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {formatCurrency(item.amount, currency)}
                        </span>
                        <span style={{ color: 'var(--border-strong)' }}>·</span>
                        <span
                          className="inline-flex items-center gap-0.5 text-[12px]"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <User size={11} />
                          {spentForLabel}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {isAdded ? (
                        <span
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[12px] font-semibold"
                          style={{
                            backgroundColor: 'var(--success-soft)',
                            color: 'var(--success)',
                          }}
                        >
                          <CheckCircle2 size={13} strokeWidth={2.4} />
                          Added
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center px-3 py-1 rounded-full text-[12px] font-semibold"
                          style={{
                            backgroundColor: 'var(--accent-soft)',
                            color: 'var(--accent-text)',
                          }}
                        >
                          Add
                        </span>
                      )}
                      <ChevronRight
                        size={15}
                        style={{ color: 'var(--text-muted)', opacity: 0.6 }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <p className="ios-section-footer pt-1">
            Tap any bill to add it to your monthly ledger. Each bill can only be added once per month.
          </p>
        </div>
      )}

      {/* Action Sheet: Click Fixed Expense -> Add to Monthly Ledger */}
      <BottomSheet
        open={Boolean(activeFixed)}
        onClose={() => setActiveFixed(null)}
        title={activeFixed?.title || 'Fixed Expense'}
        subtitle={formatMonthLabel(selectedMonth)}
      >
        {activeFixed && (
          <div className="space-y-4">
            {activeLedgerEntry ? (
              <div
                className="rounded-[18px] p-4 space-y-1.5"
                style={{
                  backgroundColor: 'var(--success-soft)',
                }}
              >
                <div
                  className="flex items-center gap-2 text-[15px] font-semibold"
                  style={{ color: 'var(--success)' }}
                >
                  <CheckCircle2 size={18} />
                  <span>Added to {formatMonthLabel(selectedMonth)}</span>
                </div>
                <p
                  className="text-[13px] leading-snug tabular-nums"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Logged on <strong>{activeLedgerEntry.date}</strong> for{' '}
                  <strong>{formatCurrency(activeLedgerEntry.amount, currency)}</strong>.
                  Fixed expenses can only be added once per month.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div
                  className="ios-card rounded-[16px] p-4 flex items-center gap-2"
                >
                  <span
                    className="text-2xl font-bold shrink-0 whitespace-nowrap"
                    style={{ color: 'var(--accent)' }}
                  >
                    {currencySymbol}
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    value={confirmAmount}
                    onChange={(e) => setConfirmAmount(e.target.value)}
                    className="w-full bg-transparent text-[28px] font-bold outline-none tabular-nums"
                    style={{ color: 'var(--text-primary)' }}
                  />
                </div>

                <div className="ios-card rounded-[16px] overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 ios-hairline-b">
                    <span
                      className="inline-flex items-center gap-1.5 text-[14px]"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <Calendar size={15} /> Date
                    </span>
                    <input
                      type="date"
                      value={confirmDate}
                      min={`${selectedMonth}-01`}
                      max={`${selectedMonth}-31`}
                      onChange={(e) => setConfirmDate(e.target.value)}
                      className="bg-transparent text-[14px] font-semibold outline-none text-right"
                      style={{ color: 'var(--text-primary)' }}
                    />
                  </div>
                  <div className="flex items-center justify-between px-4 py-3">
                    <span
                      className="text-[14px]"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Spent For
                    </span>
                    <span
                      className="text-[14px] font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {formatSpentFor(
                        activeFixed.spentFor,
                        activeFixed.spentForOtherName
                      )}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="space-y-2.5 pt-1">
              {activeLedgerEntry ? (
                <button
                  type="button"
                  disabled
                  className="w-full h-12 rounded-[14px] font-semibold text-[15px] flex items-center justify-center gap-2 opacity-65 cursor-not-allowed"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <Lock size={15} />
                  Added Once for {formatShortMonth(selectedMonth)}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleConfirmAddToLedger}
                  disabled={addingToLedger}
                  className="w-full h-12 rounded-[14px] font-semibold text-[15px] text-white cursor-pointer transition-transform active:scale-[0.98] disabled:opacity-50"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  {addingToLedger
                    ? 'Adding...'
                    : `Add to ${formatShortMonth(selectedMonth)} Ledger`}
                </button>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditForm(activeFixed)}
                  className="flex-1 h-11 rounded-[14px] font-semibold text-[14px] flex items-center justify-center gap-1.5 cursor-pointer ios-card active:opacity-70"
                  style={{ color: 'var(--accent)' }}
                >
                  <Pencil size={14} />
                  Edit Template
                </button>

                {activeLedgerEntry && (
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteExpense(activeLedgerEntry.id);
                      onNotify(`Removed from ${formatShortMonth(selectedMonth)} ledger`);
                      setActiveFixed(null);
                    }}
                    className="h-11 px-4 rounded-[14px] font-semibold text-[14px] flex items-center justify-center gap-1.5 cursor-pointer active:opacity-70"
                    style={{
                      backgroundColor: 'var(--danger-soft)',
                      color: 'var(--danger)',
                    }}
                  >
                    <Trash2 size={14} />
                    Undo
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </BottomSheet>

      {/* Create / Edit Fixed Expense Template Sheet */}
      <BottomSheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingFixed ? 'Edit Fixed Bill' : 'New Fixed Bill'}
        subtitle="Add recurring bills in one tap each month"
      >
        <form onSubmit={handleSaveTemplate} className="space-y-4">
          <div className="ios-card rounded-[16px] p-4 flex items-center gap-2">
            <span
              className="text-2xl font-bold shrink-0 whitespace-nowrap"
              style={{ color: 'var(--accent)' }}
            >
              {currencySymbol}
            </span>
            <input
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full bg-transparent text-[30px] font-bold outline-none tabular-nums"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>

          <div className="ios-card rounded-[16px] overflow-hidden">
            <div className="px-4 py-3 ios-hairline-b">
              <label
                className="block text-[11px] font-semibold uppercase tracking-wide mb-1"
                style={{ color: 'var(--text-muted)' }}
              >
                Bill Name
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Home Rent, Fiber Wi-Fi"
                maxLength={50}
                className="w-full bg-transparent text-[15px] outline-none"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>

            <div className="px-4 py-3 ios-hairline-b flex items-center justify-between">
              <label
                className="text-[14px]"
                style={{ color: 'var(--text-secondary)' }}
              >
                Due Day (1–31)
              </label>
              <input
                type="number"
                inputMode="numeric"
                min="1"
                max="31"
                value={dueDay}
                onChange={(e) => setDueDay(e.target.value)}
                placeholder="Optional"
                className="w-24 bg-transparent text-[15px] font-semibold text-right outline-none tabular-nums"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>

            <div className="px-4 py-3">
              <label
                className="block text-[11px] font-semibold uppercase tracking-wide mb-1"
                style={{ color: 'var(--text-muted)' }}
              >
                Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Account number, reminder..."
                maxLength={100}
                className="w-full bg-transparent text-[15px] outline-none"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>
          </div>

          <div className="ios-card rounded-[16px] p-3.5 space-y-2.5">
            <label
              className="block text-[11px] font-semibold uppercase tracking-wide"
              style={{ color: 'var(--text-secondary)' }}
            >
              Category
            </label>
            <div className="grid grid-cols-3 gap-2 max-h-36 overflow-y-auto pr-0.5">
              {categories.map((cat) => {
                const selected = cat.id === categoryId;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryId(cat.id)}
                    className="flex items-center gap-2 p-2 rounded-[12px] border text-left cursor-pointer transition-all"
                    style={{
                      backgroundColor: selected ? 'var(--accent-soft)' : 'var(--bg-input)',
                      borderColor: selected ? 'var(--accent)' : 'transparent',
                    }}
                  >
                    <span
                      className="h-6 w-6 rounded-[7px] flex items-center justify-center shrink-0 text-white"
                      style={{ backgroundColor: cat.color }}
                    >
                      <CategoryIcon name={cat.icon} size={13} />
                    </span>
                    <span
                      className="text-[12px] font-medium truncate"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {cat.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="ios-card rounded-[16px] p-3.5">
            <SpentForSelector
              value={spentFor}
              otherName={spentForOtherName}
              onChange={(v) => {
                setSpentFor(v);
                if (v !== 'other') setOtherError('');
              }}
              onOtherNameChange={(name) => {
                setSpentForOtherName(name);
                if (name.trim()) setOtherError('');
              }}
              error={otherError}
            />
          </div>

          {formError && (
            <div
              className="rounded-[12px] px-3.5 py-2.5 text-[13px] font-medium"
              style={{
                backgroundColor: 'var(--danger-soft)',
                color: 'var(--danger)',
              }}
            >
              {formError}
            </div>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            {editingFixed && (
              <button
                type="button"
                onClick={handleDeleteTemplate}
                disabled={savingTemplate}
                className="h-12 px-4 rounded-[14px] font-semibold text-[15px] flex items-center justify-center gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: 'var(--danger-soft)',
                  color: 'var(--danger)',
                }}
              >
                <Trash2 size={16} />
                Delete
              </button>
            )}
            <button
              type="submit"
              disabled={savingTemplate}
              className="flex-1 h-12 rounded-[14px] font-semibold text-[15px] text-white cursor-pointer disabled:opacity-50"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              {savingTemplate
                ? 'Saving...'
                : editingFixed
                  ? 'Save Changes'
                  : 'Create Fixed Bill'}
            </button>
          </div>
        </form>
      </BottomSheet>
    </div>
  );
};
