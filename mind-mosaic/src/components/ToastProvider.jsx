import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { AlertIcon, CloseIcon } from './Icons';

const ToastContext = createContext({ notify: () => {}, error: () => {}, success: () => {}, undo: () => {} });

const STYLES = {
  error: 'bg-red-900 border-red-700 text-red-50',
  success: 'bg-emerald-900 border-emerald-700 text-emerald-50',
  info: 'bg-slate-800 border-slate-600 text-slate-50',
};

/**
 * Toast notifications.
 *
 * Every Firestore failure path used to be a bare `console.error` — a save could fail from a dropped
 * connection or a rules rejection and the user would see nothing at all, with no indication their
 * session had not been recorded. These surface it.
 *
 * The live region is `role="status"` / `aria-live="polite"` so screen readers announce messages
 * without interrupting whatever the user is doing.
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message, variant = 'info', timeout = 5000, action = null) => {
      const id = nextId.current++;
      setToasts((prev) => [...prev, { id, message, variant, action }]);
      if (timeout > 0) setTimeout(() => dismiss(id), timeout);
      return id;
    },
    [dismiss]
  );

  const api = useMemo(
    () => ({
      notify,
      error: (message) => notify(message, 'error', 8000),
      success: (message) => notify(message, 'success', 4000),
      /** A message with an Undo button, kept up long enough to reach it. */
      undo: (message, onUndo) =>
        notify(message, 'info', 10000, { label: 'Undo', onClick: onUndo }),
    }),
    [notify]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed bottom-20 left-1/2 md:bottom-4 z-50 flex w-full max-w-sm -translate-x-1/2 flex-col gap-2 px-4"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-lg border px-4 py-3 text-sm shadow-lg animate-slide-up ${STYLES[toast.variant]}`}
          >
            {toast.variant === 'error' && (
              <span className="mt-0.5 shrink-0">
                <AlertIcon />
              </span>
            )}
            <span className="min-w-0 flex-1 break-words">{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  dismiss(toast.id);
                  toast.action.onClick();
                }}
                className="shrink-0 rounded font-semibold underline underline-offset-4"
              >
                {toast.action.label}
              </button>
            )}
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss notification"
              className="shrink-0 opacity-70 transition-opacity hover:opacity-100"
            >
              <CloseIcon size={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
