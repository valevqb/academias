import { type ReactNode,useEffect, useRef } from "react";

export interface IFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function FormModal({
  open,
  onOpenChange,
  title,
  children,
  footer,
}: IFormModalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (el == null) {
      return;
    }
    if (open) {
      if (!el.open) {
        el.showModal();
      }
    } else if (el.open) {
      el.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-lg border border-slate-800 bg-slate-900 p-0 text-slate-100 shadow-xl backdrop:bg-black/60"
      onClose={() => {
        onOpenChange(false);
      }}
    >
      <div className="flex max-h-[85vh] flex-col">
        <div className="border-b border-slate-800 px-4 py-3 text-base font-semibold">
          {title}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
        {footer != null && (
          <div className="border-t border-slate-800 px-4 py-3">{footer}</div>
        )}
      </div>
    </dialog>
  );
}
