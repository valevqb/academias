export interface IWeekPickerProps {
  id?: string;
  label: string;
  value: string;
  onChange: (week: string) => void;
  disabled?: boolean;
}

export function WeekPicker({
  id = "week-picker",
  label,
  value,
  onChange,
  disabled = false,
}: IWeekPickerProps) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-300">
        {label}
      </label>
      <input
        id={id}
        type="week"
        value={value}
        disabled={disabled}
        onChange={(e) => {
          onChange(e.target.value);
        }}
        className="mt-1 rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none ring-indigo-500 focus:ring-2 disabled:opacity-50"
      />
    </div>
  );
}
