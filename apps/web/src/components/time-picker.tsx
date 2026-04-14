export interface ITimePickerProps {
  id: string;
  label: string;
  value: string;
  onChange: (time: string) => void;
  disabled?: boolean;
}

/** Entrada `HH:mm` (24h). */
export function TimePicker({
  id,
  label,
  value,
  onChange,
  disabled = false,
}: ITimePickerProps) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-300">
        {label}
      </label>
      <input
        id={id}
        type="time"
        value={/^\d{2}:\d{2}$/.test(value) ? value : "09:00"}
        disabled={disabled}
        onChange={(e) => {
          onChange(e.target.value.slice(0, 5));
        }}
        className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-slate-100 outline-none ring-indigo-500 focus:ring-2 disabled:opacity-50"
      />
    </div>
  );
}
