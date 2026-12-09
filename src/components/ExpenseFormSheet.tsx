import React, { useEffect, useState } from 'react';
import { Trash2, Calendar, FileText, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import { CategoryIcon } from './CategoryIcon';
import { SpentForSelector } from './SpentForSelector';
import { useData } from '../context/DataContext';
import { CREDIT_SOURCES, CURRENCIES } from '../lib/constants';
import { getTodayISO } from '../lib/format';
import type { Expense, SpentForOption, TransactionType } from '../types';

interface ExpenseFormSheetProps {
  open: boolean;
  onClose: () => void;
  editingExpense?: Expense | null;
  defaultDate?: string;
  onSaved?: (message: string) => void;
}

export const ExpenseFormSheet: React.FC<ExpenseFormSheetProps> = ({
  open,
  onClose,
  editingExpense,
  defaultDate,
  onSaved,
}) => {
  const { categories, currency, addExpense, updateExpense, deleteExpense } = useData();

  const [txType, setTxType] = useState<TransactionType>('debit');
  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [creditSource, setCreditSource] = useState<string>(CREDIT_SOURCES[0]);
  const [spentFor, setSpentFor] = useState<SpentForOption>('myself');
  const [spentForOtherName, setSpentForOtherName] = useState('');
  const [date, setDate] = useState(defaultDate || getTodayISO());
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [otherError, setOtherError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const currencySymbol =
    CURRENCIES.find((c) => c.code === currency)?.symbol ?? currency;

  const isCredit = txType === 'credit';

  useEffect(() => {
    if (!open) return;
    setError('');
    setOtherError('');
    if (editingExpense) {
      setTxType(editingExpense.type === 'credit' ? 'credit' : 'debit');
      setAmount(String(editingExpense.amount));
      setTitle(editingExpense.title);
      setCategoryId(editingExpense.categoryId || categories[0]?.id || '');
      setCreditSource(editingExpense.creditSource || CREDIT_SOURCES[0]);
      setSpentFor(editingExpense.spentFor || 'myself');
      setSpentForOtherName(editingExpense.spentForOtherName || '');
      setDate(editingExpense.date);
      setNotes(editingExpense.notes || '');
    } else {
      setTxType('debit');
      setAmount('');
      setTitle('');
      setCategoryId(categories[0]?.id || '');
      setCreditSource(CREDIT_SOURCES[0]);
      setSpentFor('myself');
      setSpentForOtherName('');
      setDate(defaultDate || getTodayISO());
      setNotes('');
    }
  }, [open, editingExpense, categories, defaultDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setOtherError('');

    const parsedAmount = parseFloat(amount);
    if (!parsedAmount || parsedAmount <= 0) {
      setError('Please enter a valid amount greater than 0.');
      return;
    }
    if (!title.trim()) {
      setError(
        isCredit
          ? 'Please enter a credit description (e.g., Monthly Salary).'
          : 'Please enter a short description or merchant name.'
      );
      return;
    }
    if (!isCredit && !categoryId) {
      setError('Please choose a category.');
      return;
    }
    if (!isCredit && spentFor === 'other' && !spentForOtherName.trim()) {
      setOtherError('Please enter the name for "Other".');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        type: txType,
        title: title.trim(),
        amount: Math.round(parsedAmount * 100) / 100,
        categoryId: isCredit ? 'credit' : categoryId,
        creditSource: isCredit ? creditSource : undefined,
        spentFor: isCredit ? ('myself' as SpentForOption) : spentFor,
        spentForOtherName:
          !isCredit && spentFor === 'other' ? spentForOtherName.trim() : undefined,
        date,
        notes: notes.trim() || undefined,
        fixedExpenseId: isCredit ? undefined : editingExpense?.fixedExpenseId,
      };

      if (editingExpense) {
        await updateExpense(editingExpense.id, payload);
        onSaved?.(isCredit ? 'Credit updated' : 'Expense updated');
      } else {
        await addExpense(payload);
        onSaved?.(isCredit ? 'Credit added to ledger' : 'Expense added to ledger');
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save entry');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!editingExpense) return;
    setSubmitting(true);
    try {
      await deleteExpense(editingExpense.id);
      onSaved?.(isCredit ? 'Credit removed from ledger' : 'Expense removed from ledger');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={
        editingExpense
          ? isCredit
            ? 'Edit Credit'
            : 'Edit Expense'
          : isCredit
            ? 'New Credit'
            : 'New Expense'
      }
      subtitle={
        editingExpense?.fixedExpenseId
          ? 'Linked to Fixed Monthly Bill'
          : undefined
      }
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {/* iOS Segmented Control: Debit / Credit */}
        {!editingExpense?.fixedExpenseId && (
          <div
            className="grid grid-cols-2 p-0.5 rounded-[11px]"
            style={{ backgroundColor: 'var(--bg-subtle)' }}
          >
            <button
              type="button"
              onClick={() => setTxType('debit')}
              className="flex items-center justify-center gap-1.5 py-2 rounded-[9px] text-[13px] font-semibold transition-all cursor-pointer"
              style={{
                backgroundColor: !isCredit ? 'var(--bg-surface)' : 'transparent',
                color: !isCredit ? 'var(--text-primary)' : 'var(--text-secondary)',
                boxShadow: !isCredit ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              }}
            >
              <ArrowUpRight size={14} />
              <span>Expense</span>
            </button>
            <button
              type="button"
              onClick={() => setTxType('credit')}
              className="flex items-center justify-center gap-1.5 py-2 rounded-[9px] text-[13px] font-semibold transition-all cursor-pointer"
              style={{
                backgroundColor: isCredit ? 'var(--bg-surface)' : 'transparent',
                color: isCredit ? 'var(--success)' : 'var(--text-secondary)',
                boxShadow: isCredit ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              }}
            >
              <ArrowDownLeft size={14} />
              <span>Credit</span>
            </button>
          </div>
        )}

        {/* Amount Card */}
        <div
          className="ios-card rounded-[16px] px-4 py-3.5 flex items-center gap-2"
          style={{
            borderColor: isCredit ? 'var(--success)' : 'var(--border-subtle)',
          }}
        >
          <span
            className="text-2xl font-bold shrink-0 whitespace-nowrap"
            style={{ color: isCredit ? 'var(--success)' : 'var(--accent)' }}
          >
            {isCredit ? `+${currencySymbol}` : currencySymbol}
          </span>
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            autoFocus={!editingExpense}
            className="w-full bg-transparent text-[30px] font-bold outline-none tracking-tight tabular-nums"
            style={{ color: 'var(--text-primary)' }}
          />
        </div>

        {/* Grouped Description, Date, Notes */}
        <div className="ios-card rounded-[16px] overflow-hidden">
          <div className="px-4 py-3 ios-hairline-b">
            <label
              className="block text-[11px] font-semibold uppercase tracking-wide mb-1"
              style={{ color: 'var(--text-muted)' }}
            >
              Description
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                isCredit
                  ? 'e.g., Monthly Salary, Bonus, Refund'
                  : 'e.g., Groceries, Fuel, Netflix'
              }
              maxLength={60}
              className="w-full bg-transparent text-[15px] outline-none"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>

          <div className="px-4 py-3 ios-hairline-b flex items-center justify-between gap-2">
            <label
              className="inline-flex items-center gap-1.5 text-[14px]"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Calendar size={15} /> Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              disabled={Boolean(editingExpense?.fixedExpenseId)}
              className="bg-transparent text-[14px] font-medium outline-none text-right disabled:opacity-60"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>

          <div className="px-4 py-3 flex items-center gap-2.5">
            <FileText size={15} style={{ color: 'var(--text-muted)' }} className="shrink-0" />
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notes (optional)"
              maxLength={120}
              className="w-full bg-transparent text-[14px] outline-none"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>
        </div>

        {isCredit ? (
          <div className="ios-card rounded-[16px] p-3.5 space-y-2.5">
            <label
              className="block text-[11px] font-semibold uppercase tracking-wide"
              style={{ color: 'var(--text-secondary)' }}
            >
              Credit Source
            </label>
            <div className="flex flex-wrap gap-2">
              {CREDIT_SOURCES.map((src) => {
                const active = creditSource === src;
                return (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setCreditSource(src)}
                    className="px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-all cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--success)' : 'var(--bg-input)',
                      color: active ? '#ffffff' : 'var(--text-primary)',
                    }}
                  >
                    {src}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <>
            <div className="ios-card rounded-[16px] p-3.5 space-y-2.5">
              <label
                className="block text-[11px] font-semibold uppercase tracking-wide"
                style={{ color: 'var(--text-secondary)' }}
              >
                Category
              </label>
              <div className="grid grid-cols-3 gap-2 max-h-40 overflow-y-auto pr-0.5">
                {categories.map((cat) => {
                  const selected = cat.id === categoryId;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryId(cat.id)}
                      className="flex items-center gap-2 p-2 rounded-[12px] border text-left transition-all cursor-pointer"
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
          </>
        )}

        {error && (
          <div
            className="rounded-[12px] px-3.5 py-2.5 text-[13px] font-medium"
            style={{
              backgroundColor: 'var(--danger-soft)',
              color: 'var(--danger)',
            }}
          >
            {error}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2.5 pt-1">
          {editingExpense && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={submitting}
              className="h-12 px-4 rounded-[14px] font-semibold text-[15px] flex items-center justify-center gap-1.5 cursor-pointer transition-opacity disabled:opacity-50"
              style={{
                backgroundColor: 'var(--danger-soft)',
                color: 'var(--danger)',
              }}
            >
              <Trash2 size={16} />
              <span>Delete</span>
            </button>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 h-12 rounded-[14px] font-semibold text-[15px] text-white cursor-pointer transition-transform active:scale-[0.98] disabled:opacity-50"
            style={{
              backgroundColor: isCredit ? 'var(--success)' : 'var(--accent)',
            }}
          >
            {submitting
              ? 'Saving...'
              : editingExpense
                ? 'Save Changes'
                : isCredit
                  ? 'Add Credit'
                  : 'Add Expense'}
          </button>
        </div>
      </form>
    </BottomSheet>
  );
};
