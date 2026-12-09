import React from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'success' | 'error';
}

export const Toast: React.FC<{ toast: ToastMessage | null }> = ({ toast }) => {
  if (!toast) return null;
  const isError = toast.tone === 'error';

  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-sm pointer-events-none animate-fade-in">
      <div
        className="flex items-center gap-2.5 px-4 py-3 rounded-2xl text-sm font-semibold shadow-lg border"
        style={{
          backgroundColor: isError ? 'var(--danger)' : 'var(--text-primary)',
          color: isError ? '#ffffff' : 'var(--bg-surface)',
          borderColor: 'transparent',
        }}
      >
        {isError ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}
        <span className="truncate">{toast.text}</span>
      </div>
    </div>
  );
};
