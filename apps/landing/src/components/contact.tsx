import type { IStoreLandingConfig } from "@gym-platform/types";

function normalizeUrl(href: string, fallbackProtocol: "https"): string {
  const t = href.trim();
  if (t === "") {
    return "";
  }
  if (/^https?:\/\//i.test(t)) {
    return t;
  }
  return `${fallbackProtocol}://${t.replace(/^\/+/, "")}`;
}

function buildWhatsAppHref(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits === "") {
    return "";
  }
  return `https://wa.me/${digits}`;
}

export function landingHasContactSection(config: IStoreLandingConfig): boolean {
  const phone = config.contactPhone?.trim() ?? "";
  const email = config.contactEmail?.trim() ?? "";
  const social = config.socialLinks ?? {};
  const ig = social.instagram?.trim() ?? "";
  const fb = social.facebook?.trim() ?? "";
  const wa = social.whatsapp?.trim() ?? "";
  return phone !== "" || email !== "" || ig !== "" || fb !== "" || wa !== "";
}

interface IContactProps {
  config: IStoreLandingConfig;
}

export function Contact({ config }: IContactProps): JSX.Element {
  const phone = config.contactPhone?.trim() ?? "";
  const email = config.contactEmail?.trim() ?? "";
  const social = config.socialLinks ?? {};
  const ig = social.instagram?.trim() ?? "";
  const fb = social.facebook?.trim() ?? "";
  const wa = social.whatsapp?.trim() ?? "";
  const waHref = wa !== "" ? buildWhatsAppHref(wa) : "";

  if (!landingHasContactSection(config)) {
    return <></>;
  }

  return (
    <section className="border-t border-slate-800/80 bg-slate-950 px-4 py-14 sm:py-16" id="contact">
      <div className="mx-auto max-w-3xl text-center sm:text-left">
        <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">Contacto</h2>
        <p className="mt-2 text-slate-400">Escríbenos o síguenos en redes.</p>

        <div className="mt-8 flex flex-col items-center gap-4 sm:items-start">
          {phone !== "" ? (
            <a
              href={`tel:${phone.replace(/\s/g, "")}`}
              className="text-lg font-medium text-[color:var(--primary)] hover:underline"
            >
              {phone}
            </a>
          ) : null}
          {email !== "" ? (
            <a
              href={`mailto:${encodeURIComponent(email)}`}
              className="text-lg font-medium text-[color:var(--primary)] hover:underline break-all"
            >
              {email}
            </a>
          ) : null}

          <div className="flex flex-wrap justify-center gap-3 sm:justify-start">
            {ig !== "" ? (
              <a
                href={normalizeUrl(ig, "https")}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-slate-700 bg-slate-900/60 px-4 py-2 text-sm text-slate-200 hover:border-[color:var(--primary)] hover:text-white"
              >
                Instagram
              </a>
            ) : null}
            {fb !== "" ? (
              <a
                href={normalizeUrl(fb, "https")}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-slate-700 bg-slate-900/60 px-4 py-2 text-sm text-slate-200 hover:border-[color:var(--primary)] hover:text-white"
              >
                Facebook
              </a>
            ) : null}
            {waHref !== "" ? (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg px-4 py-2 text-sm font-medium text-white shadow-sm hover:opacity-95"
                style={{ backgroundColor: "var(--primary)" }}
              >
                WhatsApp
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
