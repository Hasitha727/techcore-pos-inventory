'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';
import { cx } from '@/lib/format';

export type ToastTone = 'green' | 'red' | 'amber' | 'blue';

interface ToastItem {
  id: string;
  msg: string;
  tone: ToastTone;
}

interface ToastCtx {
  toast: (msg: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastCtx>({ toast: () => {} });

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const toast = useCallback((msg: string, tone: ToastTone = 'green') => {
    const id = Math.random().toString(36).slice(2, 9);
    setItems((prev) => [...prev, { id, msg, tone }]);
    setTimeout(() => setItems((prev) => prev.filter((x) => x.id !== id)), 4000);
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="no-print pointer-events-none fixed bottom-4 right-4 z-[70] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2">
        {items.map((item) => (
          <div
            key={item.id}
            className="toast-in pointer-events-auto flex items-start gap-2.5 rounded-xl bg-ink px-4 py-3 text-sm text-white shadow-xl"
          >
            <span
              className={cx(
                'mt-1 h-2 w-2 shrink-0 rounded-full',
                item.tone === 'green' && 'bg-ok',
                item.tone === 'red' && 'bg-bad',
                item.tone === 'amber' && 'bg-warn',
                item.tone === 'blue' && 'bg-blue-400'
              )}
            />
            <span className="leading-snug">{item.msg}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
