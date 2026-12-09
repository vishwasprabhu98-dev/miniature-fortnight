import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatMonthLabel, getMonthKey, shiftMonthKey } from '../lib/format';

interface MonthSelectorProps {
  monthKey: string;
  onChange: (nextMonthKey: string) => void;
}

export const MonthSelector: React.FC<MonthSelectorProps> = ({
  monthKey,
  onChange,
}) => {
  const currentMonthKey = getMonthKey(new Date());
  const isCurrentMonth = monthKey === currentMonthKey;

  return (
    <div className="flex items-center justify-between rounded-full px-2.5 h-12 ios-card">
      <button
        type="button"
        onClick={() => onChange(shiftMonthKey(monthKey, -1))}
        aria-label="Previous month"
        className="h-9 w-9 rounded-full flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
        style={{ color: 'var(--accent)' }}
      >
        <ChevronLeft size={20} strokeWidth={2.4} />
      </button>

      <div className="flex items-center gap-2">
        <span
          className="text-[16px] font-semibold tracking-tight"
          style={{ color: 'var(--text-primary)' }}
        >
          {formatMonthLabel(monthKey)}
        </span>
        {!isCurrentMonth && (
          <button
            type="button"
            onClick={() => onChange(currentMonthKey)}
            className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full cursor-pointer transition-opacity active:opacity-70"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent-text)',
            }}
          >
            Today
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => onChange(shiftMonthKey(monthKey, 1))}
        aria-label="Next month"
        className="h-9 w-9 rounded-full flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
        style={{ color: 'var(--accent)' }}
      >
        <ChevronRight size={20} strokeWidth={2.4} />
      </button>
    </div>
  );
};
