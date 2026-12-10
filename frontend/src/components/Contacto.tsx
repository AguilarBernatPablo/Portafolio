import type { CSSProperties } from "react";
import { contactLead, me } from "../data";

const d = (i: number) => ({ "--i": i }) as CSSProperties;
const wrap = "mx-auto w-full max-w-[1400px] px-5 sm:px-10";
const newTab = { target: "_blank", rel: "noreferrer" } as const;

// Bloque de contacto: el mismo en la versión clásica y al final del recorrido 3D.
export default function Contacto() {
  return (
    <section id="contacto" aria-labelledby="contacto-titulo" className="relative z-10 bg-bg px-3 pb-3 pt-6 lg:pt-8">
      <div className="rounded-[var(--radius-card)] bg-surface">
        <div className={`${wrap} py-14 lg:py-20`}>
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 id="contacto-titulo" className="m-0 text-head" data-reveal>Contacto</h2>
              <p className="mt-5 max-w-[40ch] text-lead leading-snug" data-reveal style={d(1)}>
                {contactLead} Escribime y te respondo.
              </p>
              <div className="mt-8 flex flex-wrap gap-3" data-reveal style={d(2)}>
                <a className="btn btn-accent" href={`mailto:${me.email}`}>Escribime un mail</a>
                <a className="btn btn-soft" href={me.whatsapp} {...newTab}>WhatsApp</a>
                <a className="btn btn-soft" href={me.linkedin} {...newTab}>LinkedIn</a>
                <a className="btn btn-soft" href={me.github} {...newTab}>GitHub</a>
              </div>
            </div>
            <dl className="m-0 space-y-4 text-body lg:col-span-4 lg:col-start-9 lg:self-end" data-reveal style={d(3)}>
              <div><dt className="text-small text-muted">Mail</dt><dd className="m-0"><a className="link inline-flex min-h-11 items-center break-all lg:min-h-0" href={`mailto:${me.email}`}>{me.email}</a></dd></div>
              <div><dt className="text-small text-muted">Teléfono y WhatsApp</dt><dd className="m-0"><a className="link inline-flex min-h-11 items-center lg:min-h-0" href={me.phoneHref}>{me.phoneLabel}</a></dd></div>
              <div><dt className="text-small text-muted">Dónde</dt><dd className="m-0">{me.place}</dd></div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
