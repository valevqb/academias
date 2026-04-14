import type { CreateClassRequestDto } from "@gym-platform/types";
import { Button } from "@gym-platform/ui";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import * as classesApi from "@/api/endpoints/classes";
import * as storesApi from "@/api/endpoints/stores";
import * as usersApi from "@/api/endpoints/users";
import { appToast } from "@/components/toast";
import { getAxiosErrorMessage } from "@/lib/axios-error";

const schema = z.object({
  storeId: z.string().min(1, "Selecciona una tienda"),
  instructorId: z.string().min(1, "Selecciona instructor/a"),
  name: z.string().min(1, "Nombre requerido"),
  description: z.string().optional(),
  capacity: z.coerce.number().int().min(1),
  durationMinutes: z.coerce.number().int().min(1),
});

type IValues = z.infer<typeof schema>;

export interface IClassFormProps {
  merchantQuery?: { merchantId?: string };
  onSuccess: () => void;
  onCancel: () => void;
}

export function ClassForm({
  merchantQuery,
  onSuccess,
  onCancel,
}: IClassFormProps) {
  const [stores, setStores] = useState<{ id: string; name: string }[]>([]);
  const [instructors, setInstructors] = useState<{ id: string; name: string }[]>(
    [],
  );

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<IValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      storeId: "",
      instructorId: "",
      name: "",
      description: "",
      capacity: 10,
      durationMinutes: 60,
    },
  });

  const storeId = watch("storeId");

  const loadStores = useCallback(async () => {
    try {
      const list = await storesApi.listStores(
        merchantQuery?.merchantId != null
          ? { merchantId: merchantQuery.merchantId }
          : undefined,
      );
      setStores(list.map((s) => ({ id: s.id, name: s.name })));
    } catch (e: unknown) {
      appToast.error(getAxiosErrorMessage(e, "No se pudieron cargar tiendas"));
    }
  }, [merchantQuery?.merchantId]);

  const loadInstructors = useCallback(async () => {
    if (storeId == null || storeId === "") {
      setInstructors([]);
      return;
    }
    try {
      const res = await usersApi.listUsers({
        role: "INSTRUCTOR",
        storeId,
        limit: 100,
        merchantId: merchantQuery?.merchantId,
      });
      setInstructors(res.data.map((u) => ({ id: u.id, name: u.name })));
    } catch (e: unknown) {
      appToast.error(getAxiosErrorMessage(e, "No se pudieron cargar instructores"));
      setInstructors([]);
    }
  }, [storeId, merchantQuery?.merchantId]);

  useEffect(() => {
    void loadStores();
  }, [loadStores]);

  useEffect(() => {
    setValue("instructorId", "");
    void loadInstructors();
  }, [storeId, loadInstructors, setValue]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      const body: CreateClassRequestDto = {
        storeId: values.storeId,
        instructorId: values.instructorId,
        name: values.name.trim(),
        description: values.description?.trim() ?? "",
        capacity: values.capacity,
        durationMinutes: values.durationMinutes,
      };
      await classesApi.createClass(body, merchantQuery);
      onSuccess();
    } catch (e: unknown) {
      appToast.error(getAxiosErrorMessage(e, "No se pudo crear la clase"));
    }
  });

  return (
    <form className="space-y-4" onSubmit={onSubmit} noValidate>
      <div>
        <label htmlFor="cf-store" className="block text-sm font-medium text-slate-300">
          Tienda
        </label>
        <select
          id="cf-store"
          className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
          {...register("storeId")}
        >
          <option value="">Selecciona…</option>
          {stores.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        {errors.storeId != null && (
          <p className="mt-1 text-sm text-red-400">{errors.storeId.message}</p>
        )}
      </div>
      <div>
        <label
          htmlFor="cf-instructor"
          className="block text-sm font-medium text-slate-300"
        >
          Instructor/a
        </label>
        <select
          id="cf-instructor"
          className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
          {...register("instructorId")}
          disabled={storeId === ""}
        >
          <option value="">Selecciona…</option>
          {instructors.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
        {errors.instructorId != null && (
          <p className="mt-1 text-sm text-red-400">{errors.instructorId.message}</p>
        )}
      </div>
      <div>
        <label htmlFor="cf-name" className="block text-sm font-medium text-slate-300">
          Nombre
        </label>
        <input
          id="cf-name"
          className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
          {...register("name")}
        />
        {errors.name != null && (
          <p className="mt-1 text-sm text-red-400">{errors.name.message}</p>
        )}
      </div>
      <div>
        <label htmlFor="cf-desc" className="block text-sm font-medium text-slate-300">
          Descripción
        </label>
        <textarea
          id="cf-desc"
          rows={3}
          className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
          {...register("description")}
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="cf-cap" className="block text-sm font-medium text-slate-300">
            Cupo
          </label>
          <input
            id="cf-cap"
            type="number"
            min={1}
            className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
            {...register("capacity")}
          />
        </div>
        <div>
          <label htmlFor="cf-dur" className="block text-sm font-medium text-slate-300">
            Duración (min)
          </label>
          <input
            id="cf-dur"
            type="number"
            min={1}
            className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
            {...register("durationMinutes")}
          />
        </div>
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
          {isSubmitting ? "Creando…" : "Crear"}
        </Button>
      </div>
    </form>
  );
}
