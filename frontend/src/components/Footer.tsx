import { me, sections, sunsetCredit } from "../data";
import SelectorVersion, { type Version } from "./SelectorVersion";

const wrap = "mx-auto w-full max-w-[1400px] px-5 sm:px-10";
const newTab = { target: "_blank", rel: "noreferrer" } as const;
const titulo = "m-0 mb-3 text-small font-semibold uppercase tracking-[0.08em] text-muted";
const enlace = "link inline-flex min-h-11 items-center lg:min-h-0 lg:py-0.5";

// Pie de las dos versiones: menú, contacto, redes y cambio de versión.
export default function Footer({ version, showCredits = true }: { version: Version; showCredits?: boolean }) {
  return (
    <footer className="relative z-10 bg-bg px-3 pb-3 pt-3">
      <div className="rounded-[var(--radius-card)] bg-surface">
        <div className={`${wrap} py-14`}>
          <p className="m-0 text-[clamp(2.5rem,0.5rem+8.4vw,9.5rem)] font-semibold leading-[0.9] tracking-[-0.04em]" translate="no">
            {me.name}
          </p>
          <div className="mt-10 grid gap-8 text-body sm:grid-cols-2 lg:grid-cols-4">
            <nav aria-label="Pie">
              <h2 className={titulo}>Menú</h2>
              <ul className="m-0 list-none p-0">
                {sections.map((s) => <li key={s.href}><a className={enlace} href={s.href}>{s.label}</a></li>)}
              </ul>
            </nav>
            <div>
              <h2 className={titulo}>Contacto</h2>
              <ul className="m-0 list-none p-0">
                <li><a className={`${enlace} break-all`} href={`mailto:${me.email}`}>{me.email}</a></li>
                <li><a className={enlace} href={me.phoneHref}>{me.phoneLabel}</a></li>
                <li className="py-0.5 text-muted">{me.place}</li>
              </ul>
            </div>
            <div>
              <h2 className={titulo}>Redes</h2>
              <ul className="m-0 list-none p-0">
                <li><a className={enlace} href={me.linkedin} {...newTab}>LinkedIn</a></li>
                <li><a className={enlace} href={me.github} {...newTab}>GitHub</a></li>
                <li><a className={enlace} href={me.whatsapp} {...newTab}>WhatsApp</a></li>
              </ul>
            </div>
            <div>
              <h2 className={titulo}>Versión del sitio</h2>
              <SelectorVersion {...version} conNota />
            </div>
          </div>
          {showCredits && (
            <p className="mb-0 mt-10 text-small text-muted">
              Foto de Paraná:{" "}
              <a className="link" href={sunsetCredit.source} {...newTab}>{sunsetCredit.author}</a>,{" "}
              <a className="link" href={sunsetCredit.licenseUrl} {...newTab}>{sunsetCredit.license}</a>.
            </p>
          )}
          <div className="mt-10 flex flex-wrap items-center justify-between gap-2 text-small text-muted">
            <p className="m-0">© {new Date().getFullYear()} {me.name}</p>
            <a href="#inicio" className={enlace}>Volver arriba ↑</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
