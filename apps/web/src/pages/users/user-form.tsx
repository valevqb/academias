import type { CreateUserRequestDto, IUser, UserRole } from "@gym-platform/types";
import { Button } from "@gym-platform/ui";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import * as usersApi from "@/api/endpoints/users";
import { MultiSelect } from "@/components/multi-select";
import { appToast } from "@/components/toast";
import { getAxiosErrorMessage } from "@/lib/axios-error";
import { ROLE_LABELS } from "@/lib/role-labels";

const userFormSchema = z.object({
  email: z.string().email("Correo inválido"),
  name: z.string().min(1, "Nombre requerido"),
  password: z.string().min(8).optional().or(z.literal("")),
  role: z.enum([
    "SUPER_ADMIN",
    "MERCHANT_ADMIN",
    "CO_ADMIN",
    "INSTRUCTOR",
    "CLIENT",
  ]),
  storeIds: z.array(z.string()),
});

type IUserFormValues = z.infer<typeof userFormSchema>;

const ALL_ROLES: UserRole[] = [
  "SUPER_ADMIN",
  "MERCHANT_ADMIN",
  "CO_ADMIN",
  "INSTRUCTOR",
  "CLIENT",
];

export interface IUserFormProps {
  mode: "create" | "edit";
  user?: IUser | null;
  storeOptions: { value: string; label: string }[];
  actorRole: UserRole;
  merchantQuery?: { merchantId?: string };
  onSuccess: () => void;
  onCancel: () => void;
}

function rolesCreatableBy(actor: UserRole): UserRole[] {
  if (actor === "SUPER_ADMIN") {
    return ALL_ROLES.filter((r) => r !== "SUPER_ADMIN");
  }
  if (actor === "MERCHANT_ADMIN") {
    return ["CO_ADMIN", "INSTRUCTOR", "CLIENT"];
  }
  return [];
}

export function UserForm({
  mode,
  user,
  storeOptions,
  actorRole,
  merchantQuery,
  onSuccess,
  onCancel,
}: IUserFormProps) {
  const allowedRoles = useMemo(() => rolesCreatableBy(actorRole), [actorRole]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<IUserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      email: "",
      name: "",
      password: "",
      role: "CLIENT",
      storeIds: [],
    },
  });

  const role = watch("role");
  const storeIds = watch("storeIds");

  useEffect(() => {
    if (mode === "edit" && user != null) {
      reset({
        email: user.email,
        name: user.name,
        password: "",
        role: user.role,
        storeIds: [...user.storeIds],
      });
    } else {
      reset({
        email: "",
        name: "",
        password: "",
        role: allowedRoles[0] ?? "CLIENT",
        storeIds: [],
      });
    }
  }, [mode, user, reset, allowedRoles]);

  useEffect(() => {
    if (role === "CLIENT" || role === "MERCHANT_ADMIN" || role === "SUPER_ADMIN") {
      setValue("storeIds", []);
    }
  }, [role, setValue]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (mode === "create") {
        const pwd = values.password?.trim() ?? "";
        if (pwd.length < 8) {
          appToast.error("La contraseña debe tener al menos 8 caracteres");
          return;
        }
        const body: CreateUserRequestDto = {
          email: values.email.trim(),
          password: pwd,
          name: values.name.trim(),
          role: values.role,
          storeIds:
            values.role === "CO_ADMIN" || values.role === "INSTRUCTOR"
              ? values.storeIds
              : undefined,
        };
        await usersApi.createUser(body, merchantQuery);
        onSuccess();
        return;
      }
      if (user == null) {
        return;
      }
      await usersApi.updateUser(
        user.id,
        {
          email: values.email.trim(),
          name: values.name.trim(),
          role: values.role,
        },
        merchantQuery,
      );
      if (
        values.role === "CO_ADMIN" ||
        values.role === "INSTRUCTOR"
      ) {
        await usersApi.assignUserStores(
          user.id,
          { storeIds: values.storeIds },
          merchantQuery,
        );
      }
      onSuccess();
    } catch (e: unknown) {
      appToast.error(getAxiosErrorMessage(e, "No se pudo guardar el usuario"));
    }
  });

  const showStores =
    role === "CO_ADMIN" || role === "INSTRUCTOR";

  return (
    <form className="space-y-4" onSubmit={onSubmit} noValidate>
      <div>
        <label htmlFor="uf-email" className="block text-sm font-medium text-slate-300">
          Correo electrónico
        </label>
        <input
          id="uf-email"
          type="email"
          className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none ring-indigo-500 focus:ring-2"
          {...register("email")}
        />
        {errors.email != null && (
          <p className="mt-1 text-sm text-red-400">{errors.email.message}</p>
        )}
      </div>
      <div>
        <label htmlFor="uf-name" className="block text-sm font-medium text-slate-300">
          Nombre
        </label>
        <input
          id="uf-name"
          className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none ring-indigo-500 focus:ring-2"
          {...register("name")}
        />
        {errors.name != null && (
          <p className="mt-1 text-sm text-red-400">{errors.name.message}</p>
        )}
      </div>
      {mode === "create" ? (
        <div>
          <label
            htmlFor="uf-password"
            className="block text-sm font-medium text-slate-300"
          >
            Contraseña
          </label>
          <input
            id="uf-password"
            type="password"
            autoComplete="new-password"
            className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none ring-indigo-500 focus:ring-2"
            {...register("password")}
          />
          {errors.password != null && (
            <p className="mt-1 text-sm text-red-400">{errors.password.message}</p>
          )}
        </div>
      ) : null}
      <div>
        <label htmlFor="uf-role" className="block text-sm font-medium text-slate-300">
          Rol
        </label>
        <select
          id="uf-role"
          className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none ring-indigo-500 focus:ring-2"
          {...register("role")}
        >
          {(mode === "edit" && user != null && !allowedRoles.includes(user.role)
            ? [...allowedRoles, user.role]
            : allowedRoles
          ).map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </select>
      </div>
      {showStores ? (
        <MultiSelect
          label="Tiendas asignadas"
          options={storeOptions}
          value={storeIds}
          onChange={(next) => {
            setValue("storeIds", next, { shouldValidate: true });
          }}
          hint="Solo aplica a CO_ADMIN e INSTRUCTOR."
        />
      ) : null}
      <div className="flex justify-end gap-2 pt-2">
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
