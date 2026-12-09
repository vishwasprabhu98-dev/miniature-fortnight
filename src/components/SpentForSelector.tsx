import React from 'react';
import { User, Users, Heart, UserCheck, Sparkles } from 'lucide-react';
import { SPENT_FOR_OPTIONS } from '../lib/constants';
import type { SpentForOption } from '../types';

interface SpentForSelectorProps {
  value: SpentForOption;
  otherName: string;
  onChange: (value: SpentForOption) => void;
  onOtherNameChange: (name: string) => void;
  error?: string;
}

function getOptionIcon(opt: SpentForOption) {
  switch (opt) {
    case 'myself':
      return <User size={14} />;
    case 'family':
      return <Users size={14} />;
    case 'father':
    case 'mother':
      return <Heart size={14} />;
    case 'friend':
      return <UserCheck size={14} />;
    case 'other':
      return <Sparkles size={14} />;
  }
}

export const SpentForSelector: React.FC<SpentForSelectorProps> = ({
  value,
  otherName,
  onChange,
  onOtherNameChange,
  error,
}) => {
  return (
    <div className="space-y-2.5">
      <label
        className="block text-xs font-semibold uppercase tracking-wider"
        style={{ color: 'var(--text-secondary)' }}
      >
        Spent For
      </label>

      <div className="grid grid-cols-3 gap-2">
        {SPENT_FOR_OPTIONS.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className="flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-semibold transition-all cursor-pointer border"
              style={{
                backgroundColor: active ? 'var(--accent)' : 'var(--bg-input)',
                borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                color: active ? '#ffffff' : 'var(--text-primary)',
              }}
            >
              {getOptionIcon(opt.value)}
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>

      {value === 'other' && (
        <div className="pt-1 animate-fade-in">
          <input
            type="text"
            value={otherName}
            onChange={(e) => onOtherNameChange(e.target.value)}
            placeholder="Enter person's name (e.g., Sister, Colleague)"
            maxLength={40}
            className="w-full rounded-xl px-3.5 py-2.5 text-sm outline-none transition-all border"
            style={{
              backgroundColor: 'var(--bg-input)',
              borderColor: error ? 'var(--danger)' : 'var(--accent)',
              color: 'var(--text-primary)',
            }}
          />
          {error && (
            <p className="text-xs mt-1 font-medium" style={{ color: 'var(--danger)' }}>
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
