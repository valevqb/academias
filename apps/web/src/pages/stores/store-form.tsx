import type {
  CreateStoreRequestDto,
  IStore,
  IStoreLandingConfig,
  UpdateStoreRequestDto,
} from "@gym-platform/types";
import { Button } from "@gym-platform/ui";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import * as storesApi from "@/api/endpoints/stores";
import { appToast } from "@/components/toast";
import { getAxiosErrorMessage } from "@/lib/axios-error";

const storeFormSchema = z.object({
  name: z.string().min(1, "Nombre requerido"),
  address: z.string().min(1, "Dirección requerida"),
  phone: z.string().min(1, "Teléfono requerido"),
  email: z.string().email("Correo inválido"),
  timezone: z.string().min(1, "Zona horaria requerida"),
  heroImageUrl: z.string().optional(),
  tagline: z.string().optional(),
  description: z.string().optional(),
  primaryColor: z.string().optional(),
  secondaryColor: z.string().optional(),
  logo: z.string().optional(),
  socialInstagram: z.string().optional(),
  socialFacebook: z.string().optional(),
  socialWhatsapp: z.string().optional(),
  contactPhone: z.string().optional(),
  contactEmail: z.string().optional(),
  showSchedule: z.boolean(),
  showInstructors: z.boolean(),
});

type IStoreFormValues = z.infer<typeof storeFormSchema>;

function valuesFromStore(store: IStore | null): IStoreFormValues {
  const lc = store?.landingConfig ?? {};
  const social = lc.socialLinks ?? {};
  return {
    name: store?.name ?? "",
    address: store?.address ?? "",
    phone: store?.phone ?? "",
    email: store?.email ?? "",
    timezone: store?.timezone ?? "America/Mexico_City",
    heroImageUrl: lc.heroImageUrl ?? "",
    tagline: lc.tagline ?? "",
    description: lc.description ?? "",
    primaryColor: lc.primaryColor ?? "#6366f1",
    secondaryColor: lc.secondaryColor ?? "#0f172a",
    logo: lc.logo ?? "",
    socialInstagram: social.instagram ?? "",
    socialFacebook: social.facebook ?? "",
    socialWhatsapp: social.whatsapp ?? "",
    contactPhone: lc.contactPhone ?? "",
    contactEmail: lc.contactEmail ?? "",
    showSchedule: lc.showSchedule ?? true,
    showInstructors: lc.showInstructors ?? true,
  };
}

function buildLandingConfig(values: IStoreFormValues): IStoreLandingConfig {
  const social: NonNullable<IStoreLandingConfig["socialLinks"]> = {};
  const si = values.socialInstagram?.trim();
  const sf = values.socialFacebook?.trim();
  const sw = values.socialWhatsapp?.trim();
  if (si != null && si !== "") {
    social.instagram = si;
  }
  if (sf != null && sf !== "") {
    social.facebook = sf;
  }
  if (sw != null && sw !== "") {
    social.whatsapp = sw;
  }

  const out: IStoreLandingConfig = {};
  const hero = values.heroImageUrl?.trim();
  const tag = values.tagline?.trim();
  const desc = values.description?.trim();
  const primary = values.primaryColor?.trim();
  const secondary = values.secondaryColor?.trim();
  const logo = values.logo?.trim();
  const cPhone = values.contactPhone?.trim();
  const cEmail = values.contactEmail?.trim();

  if (hero != null && hero !== "") {
    out.heroImageUrl = hero;
  }
  if (tag != null && tag !== "") {
    out.tagline = tag;
  }
  if (desc != null && desc !== "") {
    out.description = desc;
  }
  if (primary != null && primary !== "") {
    out.primaryColor = primary;
  }
  if (secondary != null && secondary !== "") {
    out.secondaryColor = secondary;
  }
  if (logo != null && logo !== "") {
    out.logo = logo;
  }
  if (Object.keys(social).length > 0) {
    out.socialLinks = social;
  }
  if (cPhone != null && cPhone !== "") {
    out.contactPhone = cPhone;
  }
  if (cEmail != null && cEmail !== "") {
    out.contactEmail = cEmail;
  }
  out.showSchedule = values.showSchedule;
  out.showInstructors = values.showInstructors;
  return out;
}

export interface IStoreFormProps {
  mode: "create" | "edit";
  store?: IStore | null;
  merchantId?: string;
  onSuccess: (store: IStore) => void;
  onCancel: () => void;
}

export function StoreForm({
  mode,
  store,
  merchantId,
  onSuccess,
  onCancel,
}: IStoreFormProps) {
  const [tab, setTab] = useState<"general" | "landing">("general");
  const query = merchantId != null ? { merchantId } : undefined;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<IStoreFormValues>({
    resolver: zodResolver(storeFormSchema),
    defaultValues: valuesFromStore(null),
  });

  useEffect(() => {
    reset(valuesFromStore(store ?? null));
  }, [store, reset]);

  const primaryColor = watch("primaryColor");
  const secondaryColor = watch("secondaryColor");

  const onSubmit = handleSubmit(async (values) => {
    try {
      const landingConfig = buildLandingConfig(values);
      if (mode === "create") {
        const body: CreateStoreRequestDto = {
          name: values.name.trim(),
          address: values.address.trim(),
          phone: values.phone.trim(),
          email: values.email.trim(),
          timezone: values.timezone.trim(),
          landingConfig,
        };
        const created = await storesApi.createStore(body, query);
        onSuccess(created);
        return;
      }
      if (store == null) {
        return;
      }
      const body: UpdateStoreRequestDto = {
        name: values.name.trim(),
        address: values.address.trim(),
        phone: values.phone.trim(),
        email: values.email.trim(),
        timezone: values.timezone.trim(),
        landingConfig,
      };
      const updated = await storesApi.updateStore(store.id, body, query);
      onSuccess(updated);
    } catch (e: unknown) {
      appToast.error(getAxiosErrorMessage(e, "No se pudo guardar la tienda"));
    }
  });

  const tabBtn = (id: "general" | "landing", label: string) => (
    <button
      key={id}
      type="button"
      className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
        tab === id
          ? "bg-indigo-600 text-white"
          : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
      }`}
      onClick={() => {
        setTab(id);
      }}
    >
      {label}
    </button>
  );

  return (
    <form className="space-y-4" onSubmit={onSubmit} noValidate>
      <div className="flex gap-2 border-b border-slate-800 pb-3">
        {tabBtn("general", "Info general")}
        {tabBtn("landing", "Página pública (landing)")}
      </div>

      {tab === "general" ? (
        <div className="space-y-4">
          <div>
            <label htmlFor="s-name" className="block text-sm font-medium text-slate-300">
              Nombre
            </label>
            <input
              id="s-name"
              className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none ring-indigo-500 focus:ring-2"
              {...register("name")}
            />
            {errors.name != null && (
              <p className="mt-1 text-sm text-red-400">{errors.name.message}</p>
            )}
          </div>
          <div>
            <label
              htmlFor="s-address"
              className="block text-sm font-medium text-slate-300"
            >
              Dirección
            </label>
            <input
              id="s-address"
              className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none ring-indigo-500 focus:ring-2"
              {...register("address")}
            />
            {errors.address != null && (
              <p className="mt-1 text-sm text-red-400">{errors.address.message}</p>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="s-phone"
                className="block text-sm font-medium text-slate-300"
              >
                Teléfono
              </label>
              <input
                id="s-phone"
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none ring-indigo-500 focus:ring-2"
                {...register("phone")}
              />
              {errors.phone != null && (
                <p className="mt-1 text-sm text-red-400">{errors.phone.message}</p>
              )}
            </div>
            <div>
              <label
                htmlFor="s-email"
                className="block text-sm font-medium text-slate-300"
              >
                Correo electrónico
              </label>
              <input
                id="s-email"
                type="email"
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none ring-indigo-500 focus:ring-2"
                {...register("email")}
              />
              {errors.email != null && (
                <p className="mt-1 text-sm text-red-400">{errors.email.message}</p>
              )}
            </div>
          </div>
          <div>
            <label
              htmlFor="s-tz"
              className="block text-sm font-medium text-slate-300"
            >
              Zona horaria
            </label>
            <input
              id="s-tz"
              placeholder="America/Mexico_City"
              className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none ring-indigo-500 focus:ring-2"
              {...register("timezone")}
            />
            {errors.timezone != null && (
              <p className="mt-1 text-sm text-red-400">{errors.timezone.message}</p>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <label
              htmlFor="s-hero"
              className="block text-sm font-medium text-slate-300"
            >
              URL de imagen principal
            </label>
            <input
              id="s-hero"
              className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none ring-indigo-500 focus:ring-2"
              {...register("heroImageUrl")}
            />
          </div>
          <div>
            <label
              htmlFor="s-tag"
              className="block text-sm font-medium text-slate-300"
            >
              Eslogan
            </label>
            <input
              id="s-tag"
              className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none ring-indigo-500 focus:ring-2"
              {...register("tagline")}
            />
          </div>
          <div>
            <label
              htmlFor="s-desc"
              className="block text-sm font-medium text-slate-300"
            >
              Descripción
            </label>
            <textarea
              id="s-desc"
              rows={3}
              className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none ring-indigo-500 focus:ring-2"
              {...register("description")}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="s-primary"
                className="block text-sm font-medium text-slate-300"
              >
                Color primario
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id="s-primary"
                  type="color"
                  className="h-10 w-14 cursor-pointer rounded border border-slate-700 bg-slate-950"
                  value={
                    /^#[0-9A-Fa-f]{6}$/.test(primaryColor ?? "")
                      ? primaryColor
                      : "#6366f1"
                  }
                  onChange={(e) => {
                    setValue("primaryColor", e.target.value, {
                      shouldValidate: true,
                    });
                  }}
                />
                <input
                  type="text"
                  className="flex-1 rounded-md border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-slate-100 outline-none ring-indigo-500 focus:ring-2"
                  {...register("primaryColor")}
                />
              </div>
              <div
                className="mt-2 h-2 rounded"
                style={{ backgroundColor: primaryColor || "#6366f1" }}
              />
            </div>
            <div>
              <label
                htmlFor="s-secondary"
                className="block text-sm font-medium text-slate-300"
              >
                Color secundario
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id="s-secondary"
                  type="color"
                  className="h-10 w-14 cursor-pointer rounded border border-slate-700 bg-slate-950"
                  value={
                    /^#[0-9A-Fa-f]{6}$/.test(secondaryColor ?? "")
                      ? secondaryColor
                      : "#0f172a"
                  }
                  onChange={(e) => {
                    setValue("secondaryColor", e.target.value, {
                      shouldValidate: true,
                    });
                  }}
                />
                <input
                  type="text"
                  className="flex-1 rounded-md border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-slate-100 outline-none ring-indigo-500 focus:ring-2"
                  {...register("secondaryColor")}
                />
              </div>
              <div
                className="mt-2 h-2 rounded"
                style={{ backgroundColor: secondaryColor || "#0f172a" }}
              />
            </div>
          </div>
          <div>
            <label htmlFor="s-logo" className="block text-sm font-medium text-slate-300">
              URL del logo
            </label>
            <input
              id="s-logo"
              className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none ring-indigo-500 focus:ring-2"
              {...register("logo")}
            />
          </div>
          <p className="text-xs font-medium uppercase text-slate-500">
            Redes sociales
          </p>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="s-social-ig"
                className="block text-sm text-slate-400"
              >
                Instagram
              </label>
              <input
                id="s-social-ig"
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none ring-indigo-500 focus:ring-2"
                {...register("socialInstagram")}
              />
            </div>
            <div>
              <label
                htmlFor="s-social-fb"
                className="block text-sm text-slate-400"
              >
                Facebook
              </label>
              <input
                id="s-social-fb"
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none ring-indigo-500 focus:ring-2"
                {...register("socialFacebook")}
              />
            </div>
            <div>
              <label
                htmlFor="s-social-wa"
                className="block text-sm text-slate-400"
              >
                WhatsApp
              </label>
              <input
                id="s-social-wa"
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none ring-indigo-500 focus:ring-2"
                {...register("socialWhatsapp")}
              />
            </div>
          </div>
          <p className="text-xs font-medium uppercase text-slate-500">Contacto</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="s-contact-phone"
                className="block text-sm text-slate-400"
              >
                Teléfono contacto
              </label>
              <input
                id="s-contact-phone"
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none ring-indigo-500 focus:ring-2"
                {...register("contactPhone")}
              />
            </div>
            <div>
              <label
                htmlFor="s-contact-email"
                className="block text-sm text-slate-400"
              >
                Correo de contacto
              </label>
              <input
                id="s-contact-email"
                type="email"
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none ring-indigo-500 focus:ring-2"
                {...register("contactEmail")}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input type="checkbox" className="rounded border-slate-600" {...register("showSchedule")} />
              Mostrar horario en landing
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input type="checkbox" className="rounded border-slate-600" {...register("showInstructors")} />
              Mostrar instructores
            </label>
          </div>
        </div>
      )}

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
