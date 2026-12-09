import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center animate-fade-in"
      role="dialog"
      aria-modal="true"
    >
      {/* iOS Dimmed Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-[3px]"
        onClick={onClose}
      />

      {/* iOS Presentation Sheet */}
      <div
        className="relative z-10 w-full max-w-lg rounded-t-[28px] sm:rounded-[28px] max-h-[92dvh] flex flex-col animate-sheet-up overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-canvas)',
          border: '0.5px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-float)',
        }}
      >
        {/* iOS Grabber */}
        <div className="flex justify-center pt-2 pb-0.5 sm:hidden">
          <div
            className="h-[5px] w-9 rounded-full"
            style={{ backgroundColor: 'var(--border-strong)' }}
          />
        </div>

        {/* iOS Centered Sheet Header */}
        <div
          className="relative flex items-center justify-center px-12 pt-3 pb-3.5 ios-hairline-b"
          style={{ backgroundColor: 'var(--bg-canvas)' }}
        >
          <div className="text-center">
            <h2
              className="text-[17px] font-semibold tracking-tight leading-snug"
              style={{ color: 'var(--text-primary)' }}
            >
              {title}
            </h2>
            {subtitle && (
              <p
                className="text-[12px] mt-0.5 leading-tight"
                style={{ color: 'var(--text-secondary)' }}
              >
                {subtitle}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-4 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <X size={16} strokeWidth={2.5} />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto px-4 py-4 pb-safe">{children}</div>
      </div>
    </div>
  );
};
