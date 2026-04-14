import type { ReactNode } from "react";

export interface IMultiSelectOption {
  value: string;
  label: string;
}

export interface IMultiSelectProps {
  id?: string;
  label: string;
  options: IMultiSelectOption[];
  value: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
  hint?: ReactNode;
}

export function MultiSelect({
  id,
  label,
  options,
  value,
  onChange,
  disabled = false,
  hint,
}: IMultiSelectProps) {
  const toggle = (v: string) => {
    if (disabled) {
      return;
    }
    if (value.includes(v)) {
      onChange(value.filter((x) => x !== v));
    } else {
      onChange([...value, v]);
    }
  };

  return (
    <fieldset className="space-y-2" disabled={disabled}>
      <legend className="text-sm font-medium text-slate-300">{label}</legend>
      {hint != null && <p className="text-xs text-slate-500">{hint}</p>}
      <div
        id={id}
        className="max-h-48 space-y-2 overflow-y-auto rounded-md border border-slate-700 bg-slate-950 p-3"
        role="group"
        aria-label={label}
      >
        {options.length === 0 ? (
          <p className="text-sm text-slate-500">Sin opciones.</p>
        ) : (
          options.map((opt) => (
            <label
              key={opt.value}
              className="flex cursor-pointer items-center gap-2 text-sm text-slate-200"
            >
              <input
                type="checkbox"
                className="rounded border-slate-600"
                checked={value.includes(opt.value)}
                onChange={() => {
                  toggle(opt.value);
                }}
              />
              {opt.label}
            </label>
          ))
        )}
      </div>
    </fieldset>
  );
}
