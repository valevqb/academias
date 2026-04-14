import type { IPublicStoreLandingPayload } from "@gym-platform/types";
import { type CSSProperties, useEffect } from "react";
import { useParams } from "react-router-dom";

import { About } from "@/components/about";
import { Contact, landingHasContactSection } from "@/components/contact";
import { Footer } from "@/components/footer";
import { Hero } from "@/components/hero";
import { Instructors } from "@/components/instructors";
import { LoadingSkeleton } from "@/components/loading-skeleton";
import { Schedule } from "@/components/schedule";
import { useStoreData } from "@/hooks/use-store-data";
import { resolveLandingCssVars } from "@/lib/landing-theme";

import { NotFoundPage } from "./not-found";

function StoreLandingContent({ payload }: { payload: IPublicStoreLandingPayload }): JSX.Element {
  const { merchant, store, classes } = payload;
  const cfg = store.landingConfig;
  const themeVars = resolveLandingCssVars(cfg);
  const showSchedule = cfg.showSchedule !== false;
  const showInstructors = cfg.showInstructors === true;

  useEffect(() => {
    document.title = `${store.name} · ${merchant.name}`;
    const meta = document.querySelector('meta[name="description"]');
    const desc =
      cfg.description != null && cfg.description.trim() !== ""
        ? cfg.description.trim().slice(0, 160)
        : `${store.name} — clases y horarios.`;
    if (meta != null) {
      meta.setAttribute("content", desc);
    }
  }, [merchant.name, store.name, cfg.description]);

  return (
    <div
      className="min-h-screen bg-slate-950 text-slate-100 antialiased"
      style={themeVars as CSSProperties}
    >
      <Hero
        storeName={store.name}
        tagline={cfg.tagline}
        heroImageUrl={cfg.heroImageUrl}
        logoUrl={cfg.logo}
        showContactSection={landingHasContactSection(cfg)}
        showScheduleSection={showSchedule}
      />
      <main>
        <About description={cfg.description} />
        {showSchedule ? <Schedule classes={classes} timezone={store.timezone} /> : null}
        {showInstructors ? <Instructors classes={classes} /> : null}
        <Contact config={cfg} />
      </main>
      <Footer
        storeName={store.name}
        merchantName={merchant.name}
        year={new Date().getFullYear()}
      />
    </div>
  );
}

export function StoreLandingPage(): JSX.Element {
  const { merchantSlug, storeSlug } = useParams<{
    merchantSlug: string;
    storeSlug: string;
  }>();
  const { payload, isLoading, isNotFound, errorMessage } = useStoreData(merchantSlug, storeSlug);

  if (isLoading) {
    return <LoadingSkeleton />;
  }

  if (isNotFound) {
    return <NotFoundPage />;
  }

  if (errorMessage != null) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 text-center">
        <h1 className="text-xl font-semibold text-white">Algo salió mal</h1>
        <p className="mt-3 max-w-md text-slate-400">{errorMessage}</p>
      </div>
    );
  }

  if (payload == null) {
    return <NotFoundPage />;
  }

  return <StoreLandingContent payload={payload} />;
}
