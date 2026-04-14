import type {
  CreateMerchantRequestDto,
  IMerchant,
  MerchantStatus,
} from "@gym-platform/types";
import { Button } from "@gym-platform/ui";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import * as merchantsApi from "@/api/endpoints/merchants";
import { StatusBadge } from "@/components/status-badge";
import { appToast } from "@/components/toast";
import { getAxiosErrorMessage } from "@/lib/axios-error";
import { formatShortDate } from "@/lib/format-date";
import { MERCHANT_PLAN_OPTIONS } from "@/lib/merchant-plans";
import { MERCHANT_STATUS_FORM_OPTIONS } from "@/lib/merchant-status-options";

const merchantStatusSchema = z.enum(["TRIAL", "ACTIVE", "SUSPENDED"]);

const merchantFormSchema = z
  .object({
    name: z.string().min(1, "Nombre requerido"),
    plan: z.string().min(1, "Plan requerido"),
    status: merchantStatusSchema,
    settingsText: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    const t = data.settingsText?.trim();
    if (t != null && t !== "") {
      let parsed: unknown;
      try {
        parsed = JSON.parse(t);
      } catch {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "JSON inválido en la configuración",
          path: ["settingsText"],
        });
        return;
      }
      if (
        parsed === null ||
        typeof parsed !== "object" ||
        Array.isArray(parsed)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "La configuración avanzada debe ser un objeto JSON (por ejemplo: {}), no un array ni null",
          path: ["settingsText"],
        });
      }
    }
  });

type IMerchantFormValues = z.infer<typeof merchantFormSchema>;

export interface IMerchantFormProps {
  mode: "create" | "edit";
  merchant?: IMerchant | null;
  onSuccess: (merchant: IMerchant) => void;
  onCancel: () => void;
}

function parseSettings(text: string | undefined): Record<string, unknown> {
  const t = text?.trim();
  if (t == null || t === "") {
    return {};
  }
  const parsed: unknown = JSON.parse(t);
  if (
    parsed === null ||
    typeof parsed !== "object" ||
    Array.isArray(parsed)
  ) {
    throw new Error(
      "La configuración avanzada debe ser un objeto JSON (por ejemplo: {})",
    );
  }
  return parsed as Record<string, unknown>;
}

function toDateInput(value: string | Date): string {
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) {
    return "—";
  }
  return d.toLocaleString("es", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function MerchantForm({
  mode,
  merchant,
  onSuccess,
  onCancel,
}: IMerchantFormProps) {
  const planOptions = useMemo(() => {
    const base = [...MERCHANT_PLAN_OPTIONS];
    if (
      merchant?.plan != null &&
      merchant.plan !== "" &&
      !base.some((o) => o.value === merchant.plan)
    ) {
      base.unshift({ value: merchant.plan, label: merchant.plan });
    }
    return base;
  }, [merchant?.plan]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<IMerchantFormValues>({
    resolver: zodResolver(merchantFormSchema),
    defaultValues: {
      name: "",
      plan: MERCHANT_PLAN_OPTIONS[0]?.value ?? "starter",
      status: "TRIAL",
      settingsText: "",
    },
  });

  useEffect(() => {
    if (mode === "edit" && merchant != null) {
      reset({
        name: merchant.name,
        plan: merchant.plan,
        status: merchant.status as MerchantStatus,
        settingsText: JSON.stringify(merchant.settings ?? {}, null, 2),
      });
    }
    if (mode === "create") {
      reset({
        name: "",
        plan: MERCHANT_PLAN_OPTIONS[0]?.value ?? "starter",
        status: "TRIAL",
        settingsText: "",
      });
    }
  }, [mode, merchant, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      const settings = parseSettings(values.settingsText);
      if (mode === "create") {
        const body: CreateMerchantRequestDto = {
          name: values.name.trim(),
          plan: values.plan.trim(),
          status: values.status,
          ...(Object.keys(settings).length > 0 ? { settings } : {}),
        };
        const created = await merchantsApi.createMerchant(body);
        onSuccess(created);
        return;
      }
      if (merchant == null) {
        return;
      }
      const updated = await merchantsApi.updateMerchant(merchant.id, {
        name: values.name.trim(),
        plan: values.plan.trim(),
        settings,
      });
      onSuccess(updated);
    } catch (e: unknown) {
      appToast.error(
        getAxiosErrorMessage(e, "No se pudo guardar la organización"),
      );
    }
  });

  return (
    <form className="space-y-4" onSubmit={onSubmit} noValidate>
      {mode === "create" ? (
        <p className="rounded-md border border-slate-700/80 bg-slate-900/50 px-3 py-2 text-xs text-slate-400">
          El identificador público (slug) se genera automáticamente a partir del
          nombre. No hace falta pegar JSON salvo que uses opciones avanzadas.
        </p>
      ) : null}

      {mode === "edit" && merchant != null ? (
        <div className="space-y-3 rounded-md border border-slate-700/80 bg-slate-900/40 px-3 py-3 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-slate-500">Estado</span>
            <StatusBadge kind="merchant" status={merchant.status} />
          </div>
          <dl className="grid gap-2 text-slate-400 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium uppercase text-slate-500">
                Fecha de alta
              </dt>
              <dd className="mt-0.5 text-slate-200">
                {formatShortDate(merchant.createdAt as unknown as string)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase text-slate-500">
                Última actualización
              </dt>
              <dd className="mt-0.5 text-slate-200">
                {toDateInput(merchant.updatedAt as unknown as string)}
              </dd>
            </div>
          </dl>
          <p className="text-xs text-slate-500">
            Para activar o suspender la organización usa los botones de la
            columna <span className="text-slate-400">Acciones</span> en la lista
            de organizaciones.
          </p>
        </div>
      ) : null}

      <div>
        <label htmlFor="m-name" className="block text-sm font-medium text-slate-300">
          Nombre
        </label>
        <input
          id="m-name"
          className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none ring-indigo-500 focus:ring-2"
          {...register("name")}
        />
        {errors.name != null && (
          <p className="mt-1 text-sm text-red-400">{errors.name.message}</p>
        )}
      </div>

      <div>
        <label htmlFor="m-plan" className="block text-sm font-medium text-slate-300">
          Plan
        </label>
        <select
          id="m-plan"
          className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none ring-indigo-500 focus:ring-2"
          {...register("plan")}
        >
          {planOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {errors.plan != null && (
          <p className="mt-1 text-sm text-red-400">{errors.plan.message}</p>
        )}
      </div>

      {mode === "create" ? (
        <div>
          <label
            htmlFor="m-status"
            className="block text-sm font-medium text-slate-300"
          >
            Estado inicial
          </label>
          <select
            id="m-status"
            className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none ring-indigo-500 focus:ring-2"
            {...register("status")}
          >
            {MERCHANT_STATUS_FORM_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {errors.status != null && (
            <p className="mt-1 text-sm text-red-400">{errors.status.message}</p>
          )}
        </div>
      ) : null}

      <details className="rounded-md border border-slate-800 bg-slate-950/40">
        <summary className="cursor-pointer select-none px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800/50">
          Configuración avanzada (JSON opcional)
        </summary>
        <div className="border-t border-slate-800 px-3 pb-3 pt-2">
          <p className="mb-2 text-xs text-slate-500">
            Solo para integraciones o ajustes técnicos. Déjalo vacío si no lo
            necesitas.
          </p>
          <textarea
            id="m-settings"
            rows={5}
            className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-slate-100 outline-none ring-indigo-500 focus:ring-2"
            placeholder="{}"
            {...register("settingsText")}
          />
          {errors.settingsText != null && (
            <p className="mt-1 text-sm text-red-400">{errors.settingsText.message}</p>
          )}
        </div>
      </details>

      <div className="flex justify-end gap-2 border-t border-slate-800 pt-4">
        <Button
          type="button"
          className="rounded-md border border-slate-700 bg-transparent px-4 py-2 text-slate-200 hover:bg-slate-800"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          className="rounded-md bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-500 disabled:opacity-50"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Guardando…" : mode === "create" ? "Crear" : "Guardar"}
        </Button>
      </div>
    </form>
  );
}
