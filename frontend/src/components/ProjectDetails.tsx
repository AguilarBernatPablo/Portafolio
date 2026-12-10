import type { CSSProperties } from "react";
import { images, type Project } from "../data";

const d = (i: number) => ({ "--i": i }) as CSSProperties;

// Lo que viene después de "entrar" en el proyecto: qué hace, mi rol, con qué está hecho.
export default function ProjectDetails({ p }: { p: Project }) {
  const second = p.second ? images[p.second] : null;
  return (
    <div className="mx-auto max-w-[1400px] px-5 pb-32 pt-16 sm:px-10 lg:pb-44 lg:pt-24">
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-5">
          <p className="m-0 text-lead leading-snug" data-reveal>{p.summary}</p>
          <h3 className="mt-10 text-body font-semibold tracking-normal" data-reveal style={d(1)}>Mi rol</h3>
          <p className="mt-2 text-body text-muted" data-reveal style={d(2)}>{p.role}</p>
          <div className="mt-10 flex flex-wrap gap-3" data-reveal style={d(3)}>
            {p.links.map((l) => (
              <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="btn btn-accent">
                {l.label}
                <span aria-hidden="true">↗</span>
              </a>
            ))}
          </div>
        </div>

        <div className="space-y-12 lg:col-span-6 lg:col-start-7">
          {p.groups.map((g, gi) => (
            <div key={g.title} data-reveal style={d(gi + 1)}>
              <h3 className="text-body font-semibold tracking-normal">{g.title}</h3>
              <ul className="mt-4 space-y-3 pl-5 text-body marker:text-accent">
                {g.items.map((it) => (
                  <li key={it}>{it}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <ul className="mt-16 flex list-none flex-wrap gap-2 p-0" aria-label={`Tecnologías de ${p.name}`} data-reveal>
        {p.stack.map((s) => (
          <li key={s} className="rounded-full bg-raised px-4 py-2 text-small">{s}</li>
        ))}
      </ul>

      {p.screens && (
        <ul className="m-0 mt-16 flex list-none gap-4 overflow-x-auto p-0 pb-2 lg:grid lg:grid-cols-6 lg:overflow-visible">
          {p.screens.map((k, i) => {
            const s = images[k];
            return (
              <li key={k} className="w-[46%] shrink-0 sm:w-[30%] lg:w-auto" data-reveal style={d(i)}>
                <img src={s.src} width={s.width} height={s.height} alt={s.alt} loading="lazy" className="block h-auto w-full rounded-[22px] bg-surface" />
              </li>
            );
          })}
        </ul>
      )}
      {second && (
        <figure className="mt-16 overflow-hidden rounded-[var(--radius-card)] bg-surface" data-reveal>
          <img src={second.src} width={second.width} height={second.height} alt={second.alt} loading="lazy" className="block h-auto w-full" />
        </figure>
      )}
    </div>
  );
}
