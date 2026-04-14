import type { HTMLAttributes, MutableRefObject, ReactNode } from "react";
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
} from "react";
import { createPortal } from "react-dom";

import { cn } from "../lib/cn";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface IModalProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "title" | "ref"> {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  /** Título visible y referencia para `aria-labelledby`. */
  title?: ReactNode;
  /** Etiqueta accesible si no hay título visible. */
  "aria-label"?: string;
  /** Mostrar panel de cierre (botón). */
  showCloseButton?: boolean;
  classNames?: {
    overlay?: string;
    panel?: string;
  };
}

export const Modal = forwardRef<HTMLDivElement, IModalProps>(
  (
    {
      isOpen,
      onClose,
      children,
      title,
      className,
      classNames,
      showCloseButton = true,
      "aria-label": ariaLabelProp,
      id: idProp,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const titleId = `${generatedId}-title`;
    const panelRef = useRef<HTMLDivElement>(null);
    const previousFocusRef = useRef<HTMLElement | null>(null);

    const setRefs = useCallback(
      (node: HTMLDivElement | null) => {
        (panelRef as MutableRefObject<HTMLDivElement | null>).current = node;
        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          (ref as MutableRefObject<HTMLDivElement | null>).current = node;
        }
      },
      [ref],
    );

    useEffect(() => {
      if (!isOpen || typeof document === "undefined") {
        return;
      }

      previousFocusRef.current = document.activeElement as HTMLElement | null;

      const panel = panelRef.current;
      if (!panel) {
        return;
      }

      const focusables = panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (first) {
        first.focus();
      } else {
        panel.setAttribute("tabindex", "-1");
        panel.focus();
      }

      const onKeyDown = (event: KeyboardEvent): void => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onClose();
          return;
        }

        if (event.key !== "Tab" || focusables.length === 0) {
          return;
        }

        if (event.shiftKey) {
          if (document.activeElement === first) {
            event.preventDefault();
            last?.focus();
          }
        } else if (document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      };

      document.addEventListener("keydown", onKeyDown);

      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";

      return () => {
        document.removeEventListener("keydown", onKeyDown);
        document.body.style.overflow = originalOverflow;
        panel.removeAttribute("tabindex");
        previousFocusRef.current?.focus?.();
      };
    }, [isOpen, onClose]);

    const handleBackdropPointerDown = useCallback(
      (event: { target: EventTarget | null; currentTarget: EventTarget | null }) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      },
      [onClose],
    );

    if (!isOpen || typeof document === "undefined") {
      return null;
    }

    const labelledBy = title ? titleId : undefined;
    const ariaLabel = ariaLabelProp ?? (title ? undefined : "Diálogo");

    return createPortal(
      <div
        className={cn("fixed inset-0 z-50 flex items-center justify-center p-4", className)}
        {...props}
      >
        <div
          role="presentation"
          className={cn("fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]", classNames?.overlay)}
          onPointerDown={handleBackdropPointerDown}
          aria-hidden
        />
        <div
          ref={setRefs}
          role="dialog"
          aria-modal="true"
          aria-labelledby={labelledBy}
          aria-label={ariaLabel}
          id={idProp}
          className={cn(
            "relative z-10 w-full max-w-lg rounded-lg border border-slate-200 bg-white p-4 shadow-lg dark:border-slate-700 dark:bg-slate-900",
            !title && showCloseButton && "pt-10",
            classNames?.panel,
          )}
        >
          {title ? (
            <div className="mb-3 flex items-start justify-between gap-3">
              <h2 id={titleId} className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {title}
              </h2>
              {showCloseButton ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  aria-label="Cerrar diálogo"
                >
                  <span aria-hidden className="block text-xl leading-none">
                    ×
                  </span>
                </button>
              ) : null}
            </div>
          ) : showCloseButton ? (
            <div className="absolute right-2 top-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label="Cerrar diálogo"
              >
                <span aria-hidden className="block text-xl leading-none">
                  ×
                </span>
              </button>
            </div>
          ) : null}
          {children}
        </div>
      </div>,
      document.body,
    );
  },
);

Modal.displayName = "Modal";
