import { useCallback, useEffect, useId, useRef, type ReactNode } from 'react';
import { Icon } from './Brand';
import { t } from '../copy';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * نافذة ورق فوق تعتيم المسرح: تمنع نقر الخلفية، تنقل التركيز للداخل،
 * تحتفظ بدوران Tab، وتعيد التركيز عند الإغلاق. الإغلاق أعلى اليسار.
 * Escape يغلق فقط إذا كان الإلغاء قانونيًا (onClose موجودة).
 */
export function Dialog({ titleText, onClose, className = '', labelledBy, children }: {
  titleText?: string;
  onClose?: () => void;
  className?: string;
  labelledBy?: string;
  children: ReactNode;
}) {
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const fallbackId = useId();
  const headingId = labelledBy ?? fallbackId;

  const focusables = useCallback(() => {
    const root = surfaceRef.current;
    if (!root) return [] as HTMLElement[];
    return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE));
  }, []);

  useEffect(() => {
    restoreRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const heading = surfaceRef.current?.querySelector<HTMLElement>('[data-dialog-heading]');
    const first = focusables()[0];
    (heading ?? first ?? surfaceRef.current)?.focus();
    return () => {
      restoreRef.current?.focus?.();
    };
  }, [focusables]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && onClose) {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === surfaceRef.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [focusables, onClose]);

  return <>
    <div className="overlay-scrim" aria-hidden="true" onMouseDown={(event) => event.preventDefault()} />
    <div className="dialog-layer">
      <div
        className={`dialog ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        ref={surfaceRef}
        tabIndex={-1}
      >
        {onClose && <button type="button" className="dialog-close" onClick={onClose} aria-label={t.host.close}>
          <Icon name="close" />
        </button>}
        {titleText && <h2 id={headingId} data-dialog-heading tabIndex={-1}>{titleText}</h2>}
        {children}
      </div>
    </div>
  </>;
}
