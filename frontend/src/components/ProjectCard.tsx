import type { CSSProperties } from "react";
import { images, type Project } from "../data";

const d = (i: number) => ({ "--i": i }) as CSSProperties;

// Etiqueta con el estado real del proyecto: punto verde si está online, ámbar si está en desarrollo.
export function EstadoProyecto({ status }: { status: Project["status"] }) {
  return (
    <p className="m-0 inline-flex items-center gap-2 rounded-full bg-raised px-3 py-1 text-small font-semibold">
      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${status.tone === "online" ? "bg-[#22c55e]" : "bg-[#f59e0b]"}`} />
      {status.label}
    </p>
  );
}

export default function ProjectCard({ p }: { p: Project }) {
  const shot = images[p.image];
  return (
    <article aria-labelledby={`${p.id}-titulo`} className="rounded-[var(--radius-card)] bg-surface p-3 sm:p-4" data-reveal>
      <div className="grid gap-6 lg:grid-cols-12 lg:gap-10">
        {/* Captura completa: se muestra entera, en su proporción original */}
        <figure className="m-0 overflow-hidden rounded-[20px] bg-bg lg:col-span-7 lg:self-center">
          <img src={shot.src} width={shot.width} height={shot.height} alt={shot.alt} loading="lazy" decoding="async" className="block h-auto w-full" />
        </figure>

        <div className="px-2 pb-2 sm:px-3 lg:col-span-5 lg:py-4 lg:pr-6">
          <EstadoProyecto status={p.status} />
          <h3 id={`${p.id}-titulo`} className="m-0 mt-4 text-[clamp(1.75rem,1.3rem+1.6vw,2.5rem)]">{p.name}</h3>
          <p className="mt-2 text-small text-muted">{p.kind} · {p.dates}</p>
          <p className="mt-5 text-body leading-relaxed">{p.summary}</p>

          <h4 className="mt-6 text-small font-semibold uppercase tracking-[0.08em] text-muted">Mi rol</h4>
          <p className="mt-1.5 text-body">{p.role}</p>

          <h4 className="mt-6 text-small font-semibold uppercase tracking-[0.08em] text-muted">Puntos clave</h4>
          <ul className="m-0 mt-2 list-none space-y-2 p-0">
            {p.highlights.map((h) => (
              <li key={h} className="flex gap-3 text-body">
                <span aria-hidden="true" className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                <span>{h}</span>
              </li>
            ))}
          </ul>

          <h4 className="sr-only">Tecnologías</h4>
          <ul className="m-0 mt-6 flex list-none flex-wrap gap-2 p-0">
            {p.stack.map((t) => (
              <li key={t} className="rounded-full bg-raised px-3.5 py-1.5 text-small">{t}</li>
            ))}
          </ul>

          <div className="mt-7 flex flex-wrap gap-3">
            {p.links.map((l) => (
              <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="btn btn-accent">
                {l.label}
                <span aria-hidden="true">↗</span>
                <span className="sr-only">(se abre en otra pestaña)</span>
              </a>
            ))}
          </div>
        </div>
      </div>

      <details className="mt-3 rounded-[20px] bg-bg/60">
        <summary className="flex min-h-14 items-center justify-between gap-4 rounded-[20px] px-5 font-semibold hover:bg-raised">
          Ver más sobre {p.name}
          <svg className="chevron shrink-0" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </summary>
        <div className="px-5 pb-6 pt-2">
          <div className="grid gap-8 md:grid-cols-2">
            {p.more.map((g) => (
              <div key={g.title}>
                <h4 className="m-0 text-body font-semibold">{g.title}</h4>
                <ul className="m-0 mt-3 list-disc space-y-2 pl-5 text-body text-muted marker:text-accent">
                  {g.items.map((it) => <li key={it}>{it}</li>)}
                </ul>
              </div>
            ))}
          </div>

          {p.gallery?.map((k) => {
            const g = images[k];
            return (
              <figure key={k} className="m-0 mt-8 overflow-hidden rounded-[18px]">
                <img src={g.src} width={g.width} height={g.height} alt={g.alt} loading="lazy" decoding="async" className="block h-auto w-full" />
              </figure>
            );
          })}

          {p.screens && (
            <ul className="m-0 mt-8 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3 lg:grid-cols-6">
              {p.screens.map((k, i) => {
                const s = images[k];
                return (
                  <li key={k} style={d(i)}>
                    <img src={s.src} width={s.width} height={s.height} alt={s.alt} loading="lazy" decoding="async" className="mx-auto block h-auto w-full max-w-[195px] rounded-[16px]" />
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </details>
    </article>
  );
}
