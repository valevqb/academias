import type { SelectHTMLAttributes } from "react";
import { forwardRef, useId } from "react";

import { cn } from "../lib/cn";

export interface ISelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface ISelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  options: readonly ISelectOption[];
  label?: string;
  helperText?: string;
  error?: string;
  placeholder?: string;
  /** Contenido opcional antes de las opciones (ej. placeholder deshabilitado). */
  placeholderDisabled?: boolean;
}

export const Select = forwardRef<HTMLSelectElement, ISelectProps>(
  (
    {
      className,
      id: idProp,
      label,
      helperText,
      error,
      options,
      placeholder,
      placeholderDisabled = true,
      disabled,
      "aria-describedby": ariaDescribedBy,
      "aria-invalid": ariaInvalid,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const selectId = idProp ?? generatedId;
    const helperId = helperText ? `${selectId}-helper` : undefined;
    const errorId = error ? `${selectId}-error` : undefined;
    const describedBy = [ariaDescribedBy, error ? errorId : helperId]
      .filter(Boolean)
      .join(" ") || undefined;

    return (
      <div className={cn("w-full", className)}>
        {label ? (
          <label
            htmlFor={selectId}
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
          >
            {label}
          </label>
        ) : null}
        <select
          ref={ref}
          id={selectId}
          disabled={disabled}
          aria-invalid={ariaInvalid ?? (error ? true : undefined)}
          aria-describedby={describedBy}
          className={cn(
            "block w-full appearance-none rounded-md border bg-white px-3 py-2 pr-10 text-sm text-slate-900 shadow-sm transition-colors",
            "focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary",
            "disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500",
            "dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100",
            error
              ? "border-red-500 focus:border-red-500 focus:ring-red-500"
              : "border-slate-300",
            "bg-[length:1.25rem] bg-[right_0.5rem_center] bg-no-repeat",
            "bg-[url('data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20fill%3D%22none%22%20viewBox%3D%220%200%2024%2024%22%20stroke%3D%22%2364748b%22%3E%3Cpath%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20stroke-width%3D%222%22%20d%3D%22M19%209l-7%207-7-7%22%2F%3E%3C%2Fsvg%3E')]",
          )}
          {...props}
        >
          {placeholder !== undefined ? (
            <option value="" disabled={placeholderDisabled}>
              {placeholder}
            </option>
          ) : null}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
        </select>
        {error ? (
          <p id={errorId} className="mt-1.5 text-sm text-red-600" role="alert">
            {error}
          </p>
        ) : helperText ? (
          <p id={helperId} className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {helperText}
          </p>
        ) : null}
      </div>
    );
  },
);

Select.displayName = "Select";
