import { Button } from "@gym-platform/ui";
import { type ReactNode,useEffect, useRef } from "react";

export interface IConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Estilo del botón de confirmación */
  tone?: "danger" | "primary";
  onConfirm: () => void | Promise<void>;
  isConfirming?: boolean;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  tone = "danger",
  onConfirm,
  isConfirming = false,
}: IConfirmDialogProps) {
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

  const confirmClass =
    tone === "danger"
      ? "rounded-md bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
      : "rounded-md bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50";

  return (
    <dialog
      ref={ref}
      className="fixed left-1/2 top-1/2 z-[60] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-lg border border-slate-800 bg-slate-900 p-0 text-slate-100 shadow-xl backdrop:bg-black/60"
      onClose={() => {
        onOpenChange(false);
      }}
    >
      <div className="p-4">
        <h2 className="text-lg font-semibold text-slate-100">{title}</h2>
        {description != null && (
          <div className="mt-2 text-sm text-slate-400">{description}</div>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <Button
            type="button"
            className="rounded-md border border-slate-700 bg-transparent px-3 py-2 text-sm text-slate-200 hover:bg-slate-800"
            onClick={() => {
              onOpenChange(false);
            }}
            disabled={isConfirming}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            className={confirmClass}
            disabled={isConfirming}
            onClick={() => {
              void (async () => {
                await onConfirm();
              })();
            }}
          >
            {isConfirming ? "…" : confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
