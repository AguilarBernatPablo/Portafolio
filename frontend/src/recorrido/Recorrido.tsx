import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { DefaultLoadingManager } from "three";
import Escena from "./Escena";
import Cargando from "./Cargando";
import Footer from "../components/Footer";
import ProjectDetails from "../components/ProjectDetails";
import { contactLead, intro, me, origin, projects, projectsLead, stack, workflow, workflowLead } from "../data";
import { observeReveals, startMotion } from "../lib/motion";
import { centro, estaciones, LARGO, visibilidad, type EstacionId } from "./camino";

const wrap = "mx-auto w-full max-w-[1400px] px-5 sm:px-10";

// Adónde lleva cada enlace interno: al medio de la parada de esa estación.
const anclas: Record<EstacionId, string> = {
  cueva: "inicio",
  tunel: "sobre-mi",
  portal: "como-trabajo",
  estudio: "con-que-trabajo",
  monitor: "proyectos",
};

// Panel de texto de una estación: abajo a la izquierda, sobre la escena.
function Panel({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className={`${wrap} flex h-full items-end pb-5 sm:pb-10`}>
      <div className="panel max-h-[calc(100svh-6.5rem)] w-full max-w-[640px] overflow-y-auto p-6 sm:p-9" aria-label={label} role="group">
        {children}
      </div>
    </div>
  );
}

function Textos() {
  return {
    cueva: (
      <div className={`${wrap} flex h-full flex-col justify-center pt-20`}>
        <h1 id="titulo" className="m-0 text-[clamp(2.75rem,0.4rem+7.2vw,8.5rem)] leading-[0.9] [text-shadow:0_2px_30px_rgb(0_0_0/0.6)]">
          {me.name}
        </h1>
        <p className="mt-6 max-w-[32ch] text-lead leading-snug [text-shadow:0_1px_16px_rgb(0_0_0/0.8)]">{intro.short}</p>
        <p className="mt-10 text-small text-muted">Bajá despacio ↓</p>
      </div>
    ),
    tunel: (
      <Panel label={origin.title}>
        <h2 className="m-0 text-head">{origin.title}</h2>
        {origin.lines.map((l, i) => (
          <p key={l} className={`${i === 0 ? "mt-6" : "mt-3"} mb-0 text-lead leading-snug`}>{l}</p>
        ))}
      </Panel>
    ),
    portal: (
      <Panel label="Cómo trabajo">
        <h2 className="m-0 text-head">Cómo trabajo</h2>
        <p className="mb-0 mt-5 text-lead leading-snug">{workflowLead}</p>
        <ol className="m-0 mt-6 grid list-none gap-3 p-0 sm:grid-cols-2">
          {workflow.map((s, i) => (
            <li key={s.title} className="text-body leading-snug">
              <span className="text-accent">{i + 1}.</span> {s.title}
            </li>
          ))}
        </ol>
      </Panel>
    ),
    estudio: (
      <Panel label="Con qué trabajo">
        <h2 className="m-0 text-head">Con qué trabajo</h2>
        <div className="mt-6 space-y-3">
          {stack.map((g) => (
            <div key={g.area}>
              <h3 className="m-0 text-small font-semibold tracking-normal text-muted">{g.area}</h3>
              <ul className="m-0 mt-1.5 flex list-none flex-wrap gap-1.5 p-0">
                {g.items.map((t) => (
                  <li key={t} className="rounded-full bg-raised px-3 py-1 text-small">{t}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Panel>
    ),
    monitor: (
      <Panel label="Proyectos">
        <h2 className="m-0 text-head">Proyectos</h2>
        <p className="mb-0 mt-4 hidden text-body text-muted sm:block">{projectsLead}</p>
        <ul className="m-0 mt-5 grid list-none gap-3 p-0 sm:mt-6">
          {projects.map((p) => (
            <li key={p.id} className="rounded-[20px] bg-raised p-5">
              <h3 className="m-0 text-lead leading-tight">{p.name}</h3>
              <p className="mb-0 mt-1 text-small text-muted">{p.kind} · {p.dates}</p>
              <p className="mb-0 mt-3 hidden text-body leading-snug sm:block">{p.lines[0]}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <a className="btn btn-soft min-h-[42px] px-5 text-small" href={`#${p.id}`}>Ver detalle</a>
                {p.links.map((l) => (
                  <a key={l.href} className="btn btn-accent min-h-[42px] px-5 text-small" href={l.href} target="_blank" rel="noreferrer">
                    {l.label} <span aria-hidden="true">↗</span>
                  </a>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    ),
  } satisfies Record<EstacionId, ReactNode>;
}

export default function Recorrido({ onVerSimple }: { onVerSimple: () => void }) {
  const pista = useRef<HTMLElement>(null);
  const capas = useRef<(HTMLDivElement | null)[]>([]);
  const lectura = useRef<HTMLParagraphElement>(null);
  const avance = useMemo(() => ({ p: 0 }), []);
  const debug = useMemo(() => new URLSearchParams(location.search).has("debug"), []);
  // Pantallas chicas o equipos con pocos núcleos: efectos y sombras más livianos.
  const liviano = useMemo(() => matchMedia("(max-width: 767px)").matches || (navigator.hardwareConcurrency ?? 8) <= 4, []);
  const [listo, setListo] = useState(false);
  const [progreso, setProgreso] = useState(0);
  const alCargar = useCallback(() => setListo(true), []);
  const [sinCarga, setSinCarga] = useState(false);
  const textos = Textos();

  useEffect(() => {
    const stop = startMotion();
    const stopReveals = observeReveals();
    let frame = 0;

    // En cada cuadro: cuánto se recorrió la pista (0 a 1) y qué texto se ve.
    const tick = () => {
      const el = pista.current;
      if (el) {
        const r = el.getBoundingClientRect();
        const recorrido = Math.max(1, r.height - window.innerHeight);
        const p = Math.min(1, Math.max(0, -r.top / recorrido));
        avance.p = p;
        estaciones.forEach((e, i) => {
          const capa = capas.current[i];
          if (!capa) return;
          const k = visibilidad(e, p);
          capa.style.opacity = k.toFixed(3);
          capa.style.transform = `translateY(${((1 - k) * 24).toFixed(1)}px)`;
          capa.inert = k < 0.02;
          capa.style.visibility = k < 0.02 ? "hidden" : "visible";
        });
        if (lectura.current) {
          const actual = estaciones.find((e) => visibilidad(e, p) > 0.5);
          lectura.current.textContent = `scroll ${p.toFixed(3)} · ${actual?.id ?? "viajando"}`;
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      stop();
      stopReveals();
    };
  }, [avance]);

  // Progreso real de la descarga de modelos y texturas para la pantalla de carga.
  useEffect(() => {
    DefaultLoadingManager.onProgress = (_, cargados, total) => setProgreso(total ? cargados / total : 0);
    return () => {
      DefaultLoadingManager.onProgress = () => {};
    };
  }, []);

  useEffect(() => {
    if (!listo) return;
    const t = setTimeout(() => setSinCarga(true), 800);
    return () => clearTimeout(t);
  }, [listo]);

  return (
    <>
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[80] focus:rounded-full focus:bg-accent focus:px-5 focus:py-3 focus:text-on-accent">
        Saltar al contenido
      </a>
      {!sinCarga && <Cargando saliendo={listo} progreso={progreso} />}

      <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3">
        <nav aria-label="Principal" className="mx-auto flex max-w-[1400px] items-center gap-3 rounded-full bg-bg/80 py-2 pl-5 pr-2 backdrop-blur">
          <a href="#inicio" className="mr-auto truncate font-semibold tracking-tight text-ink no-underline">
            {me.name}
          </a>
          <button type="button" onClick={onVerSimple} className="hidden cursor-pointer rounded-full bg-raised px-4 py-2 text-small text-ink transition-colors duration-200 hover:bg-accent hover:text-on-accent sm:block">
            Versión simple
          </button>
          <a href="#proyectos" className="btn btn-accent min-h-[40px] shrink-0 px-5 text-small">
            Saltar a proyectos
          </a>
        </nav>
      </header>

      <main id="contenido">
        <section ref={pista} aria-label="Recorrido" className="relative" style={{ height: `${LARGO * 100}svh` }}>
          {estaciones.map((e) => (
            <div
              key={e.id}
              id={anclas[e.id]}
              aria-hidden="true"
              className="absolute left-0 h-px w-px"
              style={{ top: `calc(${centro(e)} * (100% - 100svh))` }}
            />
          ))}

          <div className="sticky top-0 h-svh overflow-hidden">
            <Canvas
              className="!absolute inset-0"
              dpr={liviano ? [1, 1.5] : [1, 1.75]}
              shadows="percentage"
              camera={{ fov: 55, near: 0.1, far: 200, position: [0, 2.4, 32] }}
              gl={{ antialias: false, powerPreference: "high-performance" }}
              aria-hidden="true"
            >
              <Suspense fallback={null}>
                <Escena avance={avance} debug={debug} liviano={liviano} onListo={alCargar} />
              </Suspense>
            </Canvas>

            {estaciones.map((e, i) => (
              <div
                key={e.id}
                ref={(el) => {
                  capas.current[i] = el;
                }}
                className="absolute inset-0"
                style={{ opacity: i === 0 ? 1 : 0, willChange: "opacity, transform" } as CSSProperties}
              >
                {textos[e.id]}
              </div>
            ))}

            {debug && (
              <p ref={lectura} className="absolute bottom-3 right-3 m-0 rounded-full bg-bg/80 px-3 py-1 font-mono text-small" />
            )}
          </div>
        </section>

        {/* Después del monitor: el detalle de cada proyecto y el contacto, en HTML normal */}
        <section aria-label="Detalle de los proyectos" className="relative z-10 bg-bg">
          {projects.map((p) => (
            <article key={p.id} id={p.id} aria-labelledby={`${p.id}-titulo`} className="pt-24 lg:pt-32">
              <div className={wrap}>
                <h2 id={`${p.id}-titulo`} className="m-0 text-head" data-reveal>{p.name}</h2>
                <p className="mt-3 text-body text-muted" data-reveal>{p.kind} · {p.dates}</p>
              </div>
              <ProjectDetails p={p} />
            </article>
          ))}
        </section>

        <section id="contacto" aria-labelledby="contacto-titulo" className="relative z-10 bg-bg">
          <div className={`${wrap} pb-24 pt-8 lg:pb-36`}>
            <h2 id="contacto-titulo" className="m-0 text-head" data-reveal>Hablemos</h2>
            <p className="mt-6 max-w-[40ch] text-lead leading-snug" data-reveal>{contactLead}</p>
            <div className="mt-8 flex flex-wrap gap-3" data-reveal>
              <a className="btn btn-accent" href={`mailto:${me.email}`}>Escribime un mail</a>
              <a className="btn btn-soft" href={me.whatsapp} target="_blank" rel="noreferrer">WhatsApp</a>
              <a className="btn btn-soft" href={me.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
              <a className="btn btn-soft" href={me.github} target="_blank" rel="noreferrer">GitHub</a>
            </div>
            <button type="button" onClick={onVerSimple} className="link mt-10 cursor-pointer border-0 bg-transparent p-0 text-small text-muted">
              Ver la versión simple del sitio
            </button>
          </div>
        </section>
      </main>

      <Footer showCredits={false} />
    </>
  );
}
