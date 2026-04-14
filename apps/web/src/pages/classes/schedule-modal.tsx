import { Button } from "@gym-platform/ui";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import * as classesApi from "@/api/endpoints/classes";
import { TimePicker } from "@/components/time-picker";
import { appToast } from "@/components/toast";
import { getAxiosErrorMessage } from "@/lib/axios-error";

const DAY_OPTIONS: { value: number; label: string }[] = [
  { value: 0, label: "Domingo" },
  { value: 1, label: "Lunes" },
  { value: 2, label: "Martes" },
  { value: 3, label: "Miércoles" },
  { value: 4, label: "Jueves" },
  { value: 5, label: "Viernes" },
  { value: 6, label: "Sábado" },
];

const scheduleSchema = z.object({
  dayOfWeek: z.coerce.number().int().min(0).max(6),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  validFrom: z.string().min(1),
  validUntil: z.string().optional(),
});

type IScheduleFormValues = z.infer<typeof scheduleSchema>;

export interface IScheduleModalProps {
  classId: string;
  merchantQuery?: { merchantId?: string };
  onSuccess: () => void;
  onCancel: () => void;
}

function toIsoStartOfDayUtc(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0)).toISOString();
}

export function ScheduleModal({
  classId,
  merchantQuery,
  onSuccess,
  onCancel,
}: IScheduleModalProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch,
  } = useForm<IScheduleFormValues>({
    resolver: zodResolver(scheduleSchema),
    defaultValues: {
      dayOfWeek: 1,
      startTime: "09:00",
      endTime: "10:00",
      validFrom: new Date().toISOString().slice(0, 10),
      validUntil: "",
    },
  });

  const startTime = watch("startTime");
  const endTime = watch("endTime");

  const onSubmit = handleSubmit(async (values) => {
    try {
      await classesApi.createClassSchedule(
        classId,
        {
          dayOfWeek: values.dayOfWeek,
          startTime: values.startTime,
          endTime: values.endTime,
          validFrom: toIsoStartOfDayUtc(values.validFrom),
          validUntil:
            values.validUntil != null && values.validUntil.trim() !== ""
              ? toIsoStartOfDayUtc(values.validUntil.trim())
              : undefined,
        },
        merchantQuery,
      );
      onSuccess();
    } catch (e: unknown) {
      appToast.error(getAxiosErrorMessage(e, "No se pudo crear el horario"));
    }
  });

  return (
    <form className="space-y-4" onSubmit={onSubmit} noValidate>
      <div>
        <label htmlFor="sch-day" className="block text-sm font-medium text-slate-300">
          Día
        </label>
        <select
          id="sch-day"
          className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
          {...register("dayOfWeek", { valueAsNumber: true })}
        >
          {DAY_OPTIONS.map((d) => (
            <option key={d.value} value={d.value}>
              {d.label}
            </option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <TimePicker
          id="sch-start"
          label="Inicio"
          value={startTime}
          onChange={(v) => {
            setValue("startTime", v, { shouldValidate: true });
          }}
        />
        <TimePicker
          id="sch-end"
          label="Fin"
          value={endTime}
          onChange={(v) => {
            setValue("endTime", v, { shouldValidate: true });
          }}
        />
      </div>
      {errors.startTime != null && (
        <p className="text-sm text-red-400">{errors.startTime.message}</p>
      )}
      {errors.endTime != null && (
        <p className="text-sm text-red-400">{errors.endTime.message}</p>
      )}
      <div>
        <label htmlFor="sch-from" className="block text-sm font-medium text-slate-300">
          Válido desde
        </label>
        <input
          id="sch-from"
          type="date"
          className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
          {...register("validFrom")}
        />
      </div>
      <div>
        <label htmlFor="sch-until" className="block text-sm font-medium text-slate-300">
          Válido hasta (opcional)
        </label>
        <input
          id="sch-until"
          type="date"
          className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
          {...register("validUntil")}
        />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button
          type="button"
          className="rounded-md border border-slate-700 bg-transparent px-4 py-2 text-slate-200"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          className="rounded-md bg-indigo-600 px-4 py-2 text-white disabled:opacity-50"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Guardando…" : "Añadir horario"}
        </Button>
      </div>
    </form>
  );
}
