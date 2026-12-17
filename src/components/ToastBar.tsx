import React from 'react';
import { RotateCcw, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'neutral' | 'success' | 'error';
  undoLabel?: string;
  onUndo?: () => void;
}

interface ToastBarProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export const ToastBar: React.FC<ToastBarProps> = ({ toast, onDismiss }) => {
  if (!toast) return null;

  const toneBorder =
    toast.tone === 'error'
      ? 'border-[#DF8075]/45'
      : toast.tone === 'success'
        ? 'border-[#5A8F7B]/35'
        : 'border-[#DCE2EB] dark:border-[#2C3548]';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 px-4 w-full max-w-md pointer-events-none"
    >
      <div
        className={`animate-toast pointer-events-auto flex items-center justify-between gap-3 rounded-2xl border ${toneBorder} bg-[#1E2534] dark:bg-[#242D3F] px-4 py-3 text-sm text-[#F1F4F8] shadow-lg`}
      >
        <span className="leading-snug">{toast.text}</span>
        <div className="flex items-center gap-1.5 shrink-0">
          {toast.onUndo && (
            <button
              type="button"
              onClick={() => {
                toast.onUndo?.();
                onDismiss();
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-white/12 hover:bg-white/20 px-2.5 py-1 text-xs font-medium text-white transition-colors whitespace-nowrap"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>{toast.undoLabel ?? '撤销'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="关闭提示"
            className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-[#9BA6B8] hover:text-white transition-colors"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
