import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTheme } from '../../context/ThemeContext';
import { CloseIcon } from '../Icons';

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** What Tab can actually reach: unselected radios in a group carry tabindex="-1". */
const tabStops = (panel) =>
  [...(panel?.querySelectorAll(FOCUSABLE) || [])].filter((el) => el.tabIndex >= 0);

/**
 * Accessible modal base.
 *
 * Every dialog in the app previously rendered as a bare div with no `role`, no focus trap, no
 * Escape handling, and no focus restoration — keyboard focus stayed behind the overlay and screen
 * readers were never told a dialog had opened. It also hardcoded `bg-slate-800`, so the Light theme
 * rendered dark, low-contrast dialogs.
 *
 * This component provides: dialog semantics, a focus trap, Escape-to-close, focus restoration to
 * the triggering element, scroll locking, and theme-aware surfaces.
 */
export function Modal({
  title,
  description,
  onClose,
  children,
  footer,
  size = 'max-w-sm',
  dismissible = true,
  labelledBy,
}) {
  const theme = useTheme();
  const panelRef = useRef(null);
  const previouslyFocused = useRef(null);
  // Read through a ref so the focus effect below runs once per opening. Callers pass inline
  // callbacks, and the app re-renders on every timer tick: depending on `onClose` directly made each
  // tick send focus back to the first field, mid-typing.
  const latest = useRef({ onClose, dismissible });
  latest.current = { onClose, dismissible };
  const generatedId = useId();
  const titleId = labelledBy || `${generatedId}-title`;
  const descriptionId = description ? `${generatedId}-desc` : undefined;

  useEffect(() => {
    previouslyFocused.current = document.activeElement;

    const panel = panelRef.current;

    // Focus the first control the user is actually likely to want — skipping the close button,
    // which sits first in DOM order only because it lives in the header. Landing there would mean
    // a keyboard user's first Enter dismisses the dialog.
    const candidates = tabStops(panel);
    const preferred = candidates.find((el) => !el.hasAttribute('data-modal-close'));
    (preferred || candidates[0] || panel)?.focus();

    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event) => {
      if (event.key === 'Escape' && latest.current.dismissible) {
        event.stopPropagation();
        latest.current.onClose?.();
        return;
      }

      if (event.key !== 'Tab' || !panel) return;

      // Trap Tab within the dialog. The selector already excludes disabled controls; deliberately
      // no `offsetParent` visibility filter, which is null both in jsdom and for fixed-positioned
      // subtrees, and would collapse the trap to a single element.
      const focusable = tabStops(panel);
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const firstEl = focusable[0];
      const lastEl = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === firstEl) {
        event.preventDefault();
        lastEl.focus();
      } else if (!event.shiftKey && document.activeElement === lastEl) {
        event.preventDefault();
        firstEl.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown, true);

    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      document.body.style.overflow = overflow;
      // Return focus where the user left it.
      previouslyFocused.current?.focus?.();
    };
  }, []);

  const content = (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4 animate-fade-in"
      onMouseDown={(event) => {
        // Only a click that both starts and ends on the backdrop dismisses — otherwise dragging a
        // text selection out of an input closes the dialog.
        if (dismissible && event.target === event.currentTarget) onClose?.();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        className={`flex max-h-full w-full flex-col ${size} rounded-2xl border p-6 shadow-2xl outline-none animate-slide-up ${theme.surfaceSolid} ${theme.border} ${theme.text}`}
      >
        <div className="mb-4 flex shrink-0 items-start justify-between gap-4">
          <h2 id={titleId} className={`text-xl font-bold ${theme.textPrimary}`}>
            {title}
          </h2>
          {dismissible && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              data-modal-close=""
              className={`-mr-1 -mt-1 rounded-lg p-1 ${theme.textMuted} ${theme.hoverSurface} ${theme.hoverText} transition-colors`}
            >
              <CloseIcon size={20} />
            </button>
          )}
        </div>

        {/* Only the body scrolls, so the title and the buttons stay reachable on short screens. The
            negative margin leaves room for focus rings, which overflow would otherwise clip. */}
        <div className="-mx-6 min-h-0 overflow-y-auto overscroll-contain px-6 py-1">
          {description && (
            <p id={descriptionId} className={`mb-5 text-sm ${theme.textSecondary}`}>
              {description}
            </p>
          )}
          {children}
        </div>

        {footer && <div className="mt-5 flex shrink-0 justify-end gap-3">{footer}</div>}
      </div>
    </div>
  );

  // Portalled to body so the dialog is never clipped by a transformed or overflow-hidden ancestor.
  return createPortal(content, document.body);
}

/** Shared button styles, so dialogs don't each reinvent them. */
export function ModalButton({ variant = 'ghost', className = '', ...props }) {
  const theme = useTheme();

  const variants = {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-700',
    danger: 'bg-red-600 text-white hover:bg-red-700',
    ghost: `${theme.textSecondary} ${theme.hoverSurface} ${theme.hoverText}`,
  };

  return (
    <button
      type="button"
      className={`rounded-lg px-4 py-2 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
