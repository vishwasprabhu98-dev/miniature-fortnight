import type { SpentForOption } from '../types';
import { SPENT_FOR_OPTIONS } from './constants';

export function getMonthKey(date: Date | string): string {
  if (typeof date === 'string') {
    return date.slice(0, 7);
  }
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getTodayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getDateForMonth(monthKey: string, preferredDay?: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr);
  const month = Number(mStr); // 1-12
  const today = new Date();
  const isCurrentMonth =
    today.getFullYear() === year && today.getMonth() + 1 === month;

  const daysInMonth = new Date(year, month, 0).getDate();
  const targetDay = preferredDay
    ? Math.min(Math.max(1, preferredDay), daysInMonth)
    : isCurrentMonth
      ? today.getDate()
      : 1;

  return `${yStr}-${mStr}-${String(targetDay).padStart(2, '0')}`;
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const d = new Date(Number(yStr), Number(mStr) - 1 + delta, 1);
  return getMonthKey(d);
}

export function formatMonthLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const d = new Date(Number(yStr), Number(mStr) - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function formatShortMonth(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const d = new Date(Number(yStr), Number(mStr) - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

export function formatDateHeader(isoDate: string): string {
  const today = getTodayISO();
  const yest = new Date();
  yest.setDate(yest.getDate() - 1);
  const yestIso = `${yest.getFullYear()}-${String(yest.getMonth() + 1).padStart(2, '0')}-${String(yest.getDate()).padStart(2, '0')}`;

  const [y, m, d] = isoDate.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  const formatted = dateObj.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  if (isoDate === today) return `Today · ${formatted}`;
  if (isoDate === yestIso) return `Yesterday · ${formatted}`;
  return formatted;
}

export function formatCurrency(amount: number, currencyCode = 'INR'): string {
  try {
    return new Intl.NumberFormat(currencyCode === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: currencyCode,
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currencyCode} ${amount.toFixed(2)}`;
  }
}

export function formatSpentFor(
  spentFor: SpentForOption,
  otherName?: string
): string {
  if (spentFor === 'other') {
    const trimmed = otherName?.trim();
    return trimmed ? trimmed : 'Other';
  }
  return SPENT_FOR_OPTIONS.find((o) => o.value === spentFor)?.label ?? 'Myself';
}
