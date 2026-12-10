import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { DefaultLoadingManager } from "three";
import Escena, { type Avance } from "./Escena";
import Cargando from "./Cargando";
import Footer from "../components/Footer";
import Contacto from "../components/Contacto";
import ProjectCard, { EstadoProyecto } from "../components/ProjectCard";
import SelectorVersion, { type Version } from "../components/SelectorVersion";
import { ThemeToggle } from "../components/Nav";
import { images, intro, me, origin, projects, projectsLead, stack, workflow, workflowLead } from "../data";
import { observeReveals, startMotion } from "../lib/motion";
import {
  anclaDeCierre,
  anclaDeEstacion,
  estaciones,
  inicioDelCierre,
  LARGO,
  partesDelScroll,
  visibilidad,
  type EstacionId,
} from "./camino";

const wrap = "mx-auto w-full max-w-[1400px] px-5 sm:px-10";
const newTab = { target: "_blank", rel: "noreferrer" } as const;
const entre = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Adónde lleva cada enlace interno y cómo se llama cada capítulo del índice.
const capitulos: { id: string; label: string; ancla: number; estacion?: EstacionId }[] = [
  ...estaciones.map((e) => ({
    id: { cueva: "inicio", tunel: "sobre-mi", portal: "como-trabajo", estudio: "herramientas", monitor: "proyectos" }[e.id],
    label: { cueva: "Inicio", tunel: "Sobre mí", portal: "Cómo trabajo", estudio: "Herramientas", monitor: "Proyectos" }[e.id],
    ancla: anclaDeEstacion(e),
    estacion: e.id,
  })),
  { id: "cierre", label: "Cierre", ancla: anclaDeCierre },
];

// Panel de texto de una estación: abajo a la izquierda, sobre la escena.
function Panel({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className={`${wrap} flex h-full items-end pb-5 sm:pb-10`}>
      <div className="panel max-h-[calc(100svh-10rem)] w-full max-w-[640px] overflow-y-auto p-6 sm:p-9 lg:max-h-[calc(100svh-6.5rem)]" aria-label={label} role="group">
        {children}
      </div>
    </div>
  );
}

function Textos() {
  return {
    cueva: (
      <div className={`${wrap} flex h-full flex-col justify-center pt-20`}>
        <h1 id="titulo" className="m-0 text-[clamp(2.75rem,0.4rem+7.2vw,8.5rem)] leading-[0.9] text-[#f2efe9] [text-shadow:0_2px_30px_rgb(0_0_0/0.6)]">
          {me.name}
        </h1>
        <p className="mt-6 max-w-[32ch] text-lead leading-snug text-[#f2efe9] [text-shadow:0_1px_16px_rgb(0_0_0/0.8)]">{intro.short}</p>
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
              <span className="font-semibold text-accent-ink">{i + 1}.</span> {s.title}
              <span className="mt-0.5 block text-small text-muted">{s.tools.join(" · ")}</span>
            </li>
          ))}
        </ol>
      </Panel>
    ),
    estudio: (
      <Panel label="Herramientas">
        <h2 className="m-0 text-head">Herramientas</h2>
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
              <EstadoProyecto status={p.status} />
              <h3 className="m-0 mt-3 text-lead leading-tight">{p.name}</h3>
              <p className="mb-0 mt-1 hidden text-small text-muted sm:block">{p.kind} · {p.dates}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <a className="btn btn-soft min-h-11 px-5 text-small" href={`#${p.id}`}>Ver detalle</a>
                {p.links.map((l) => (
                  <a key={l.href} className="btn btn-accent min-h-11 px-5 text-small" href={l.href} {...newTab}>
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

// Pantalla de cierre: aparece cuando la cámara ya entró en la pantalla del monitor.
function Cierre({ onClasica }: { onClasica: () => void }) {
  return (
    <div className={`${wrap} grid h-full content-center items-center gap-8 pt-16 lg:grid-cols-12 lg:pr-36`}>
      <div className="lg:col-span-8">
      <p className="m-0 text-small font-semibold uppercase tracking-[0.1em] text-accent-ink">Fin del recorrido</p>
      <h2 className="mt-4 text-[clamp(2.5rem,1rem+5vw,5.5rem)] leading-[0.95]">Hasta acá el recorrido.</h2>
      <p className="mt-6 max-w-[36ch] text-lead leading-snug">{intro.short}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <a href="#proyectos-detalle" className="btn btn-accent">Ver proyectos en detalle</a>
        <a href="#contacto" className="btn btn-soft">Contacto</a>
        <a href={me.github} {...newTab} className="btn btn-soft">
          GitHub <span aria-hidden="true">↗</span>
          <span className="sr-only">(se abre en otra pestaña)</span>
        </a>
      </div>
      <div className="mt-6 flex flex-wrap gap-x-6 gap-y-1">
        <a href="#inicio" className="link inline-flex min-h-11 items-center text-body">Volver a recorrer ↑</a>
        <button type="button" onClick={onClasica} className="link inline-flex min-h-11 cursor-pointer items-center border-0 bg-transparent p-0 text-body text-ink">
          Ver versión clásica
        </button>
      </div>
      </div>
      <img
        src={images.pablo.src}
        width={images.pablo.width}
        height={images.pablo.height}
        alt={images.pablo.alt}
        loading="lazy"
        decoding="async"
        className="hidden h-auto w-full max-w-[320px] justify-self-end rounded-[var(--radius-card)] bg-surface lg:col-span-4 lg:block"
      />
    </div>
  );
}

export default function Recorrido({ version }: { version: Version }) {
  const pista = useRef<HTMLElement>(null);
  const capas = useRef<(HTMLDivElement | null)[]>([]);
  const fundido = useRef<HTMLDivElement>(null);
  const cierre = useRef<HTMLDivElement>(null);
  const puntos = useRef<(HTMLAnchorElement | null)[]>([]);
  const lectura = useRef<HTMLParagraphElement>(null);
  const avance = useMemo<Avance>(() => ({ p: 0, z: 0 }), []);
  const debug = useMemo(() => new URLSearchParams(location.search).has("debug"), []);
  // Pantallas chicas o equipos con pocos núcleos: efectos y sombras más livianos (?liviano lo fuerza para probar).
  // Si igual la placa de video no llega a 40 fps, Escena avisa y se pasa al modo liviano en el momento.
  const [liviano, setLiviano] = useState(
    () => matchMedia("(max-width: 767px)").matches || (navigator.hardwareConcurrency ?? 8) <= 4 || new URLSearchParams(location.search).has("liviano"),
  );
  const alIrLento = useCallback(() => setLiviano(true), []);
  const [listo, setListo] = useState(false);
  const [progreso, setProgreso] = useState(0);
  const alCargar = useCallback(() => setListo(true), []);
  const [sinCarga, setSinCarga] = useState(false);
  const textos = Textos();

  useEffect(() => {
    const stop = startMotion();
    const stopReveals = observeReveals();
    let frame = 0;
    let activo = -1;

    // En cada cuadro: cuánto se recorrió la pista y qué se ve.
    const tick = () => {
      const el = pista.current;
      if (el) {
        const r = el.getBoundingClientRect();
        const largo = Math.max(1, r.height - window.innerHeight);
        const total = Math.min(1, Math.max(0, -r.top / largo));
        const { p, z } = partesDelScroll(total);
        avance.p = p;
        avance.z = z;
        const salida = 1 - entre(0, 0.4, z); // los paneles se van cuando empieza el acercamiento
        estaciones.forEach((e, i) => {
          const capa = capas.current[i];
          if (!capa) return;
          const k = visibilidad(e, p) * salida;
          capa.style.opacity = k.toFixed(3);
          capa.style.transform = `translateY(${((1 - k) * 24).toFixed(1)}px)`;
          capa.inert = k < 0.02;
          capa.style.visibility = k < 0.02 ? "hidden" : "visible";
        });
        if (fundido.current) fundido.current.style.opacity = entre(0.55, 1, z).toFixed(3);
        if (cierre.current) {
          const k = entre(0.85, 1, z);
          cierre.current.style.opacity = k.toFixed(3);
          cierre.current.style.transform = `translateY(${((1 - k) * 24).toFixed(1)}px)`;
          cierre.current.inert = k < 0.5;
          cierre.current.style.visibility = k < 0.02 ? "hidden" : "visible";
        }
        // Capítulo actual: la parada más cercana; el cierre, desde que empieza el fundido.
        let actual = capitulos.length - 1;
        if (total < inicioDelCierre) {
          let mejor = Infinity;
          capitulos.forEach((c, i) => {
            const d = Math.abs(total - c.ancla);
            if (c.estacion && d < mejor) {
              mejor = d;
              actual = i;
            }
          });
        }
        if (actual !== activo) {
          activo = actual;
          puntos.current.forEach((a, i) => {
            if (!a) return;
            a.dataset.activo = String(i === actual);
            if (i === actual) a.setAttribute("aria-current", "step");
            else a.removeAttribute("aria-current");
          });
        }
        if (lectura.current) lectura.current.textContent = `scroll ${total.toFixed(3)} · p ${p.toFixed(3)} · z ${z.toFixed(2)}`;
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
        <nav aria-label="Principal" className="mx-auto flex max-w-[1400px] items-center gap-2 rounded-[26px] bg-bg/85 py-1.5 pl-4 pr-1.5 shadow-[inset_0_0_0_1px_var(--line)] backdrop-blur sm:gap-3 sm:pl-5">
          <a href="#inicio" className="mr-auto flex min-h-11 min-w-0 items-center truncate font-semibold tracking-tight text-ink no-underline">
            <span className="sm:hidden">Pablo</span>
            <span className="hidden sm:inline">{me.name}</span>
          </a>
          <div className="sm:hidden">
            <SelectorVersion {...version} corto />
          </div>
          <div className="hidden sm:block">
            <SelectorVersion {...version} />
          </div>
          <div className="hidden sm:block">
            <ThemeToggle />
          </div>
          <a href="#proyectos" className="btn btn-accent min-h-11 shrink-0 px-4 text-small sm:px-5">
            <span className="sm:hidden">Proyectos</span>
            <span className="hidden sm:inline">Saltar a proyectos</span>
          </a>
        </nav>
      </header>

      <main id="contenido">
        <section ref={pista} aria-label="Recorrido" className="relative" style={{ height: `${LARGO * 100}svh` }}>
          {capitulos.map((c) => (
            <div
              key={c.id}
              id={c.id}
              aria-hidden="true"
              className="absolute left-0 h-px w-px"
              style={{ top: `calc(${c.ancla} * (100% - 100svh))` }}
            />
          ))}

          <div className="sticky top-0 h-svh overflow-hidden">
            <Canvas
              className="!absolute inset-0"
              dpr={liviano ? 1 : [1, 1.75]}
              shadows="percentage"
              camera={{ fov: 55, near: 0.05, far: 200, position: [0, 2.4, 32] }}
              gl={{ antialias: false, powerPreference: "high-performance" }}
              aria-hidden="true"
            >
              <Suspense fallback={null}>
                <Escena avance={avance} debug={debug} liviano={liviano} onListo={alCargar} onLento={alIrLento} />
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

            {/* Fundido: la pantalla del monitor se convierte en el fondo de la página */}
            <div ref={fundido} aria-hidden="true" className="pointer-events-none absolute inset-0 bg-bg" style={{ opacity: 0 }} />
            <div ref={cierre} className="absolute inset-0" style={{ opacity: 0, visibility: "hidden" }}>
              <Cierre onClasica={() => version.cambiar("simple")} />
            </div>

            {/* Índice de capítulos: arriba en el celular, a la derecha en la computadora */}
            <nav aria-label="Capítulos del recorrido" className="absolute left-1/2 top-[4.25rem] -translate-x-1/2 lg:left-auto lg:right-5 lg:top-1/2 lg:-translate-y-1/2 lg:translate-x-0">
              <ol className="m-0 flex list-none rounded-full bg-bg/75 p-0 shadow-[inset_0_0_0_1px_var(--line)] backdrop-blur lg:flex-col lg:items-end lg:rounded-[22px] lg:py-1">
                {capitulos.map((c, i) => (
                  <li key={c.id}>
                    <a
                      ref={(el) => {
                        puntos.current[i] = el;
                      }}
                      href={`#${c.id}`}
                      aria-label={c.label}
                      data-activo="false"
                      className="group relative flex h-11 min-w-11 items-center justify-center no-underline"
                    >
                      <span className="sr-only whitespace-nowrap rounded-full bg-bg/90 px-3 py-1 text-small font-semibold text-ink opacity-0 shadow-[inset_0_0_0_1px_var(--line)] transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 group-data-[activo=true]:opacity-100 lg:not-sr-only lg:absolute lg:right-full lg:mr-1">
                        {c.label}
                      </span>
                      <span aria-hidden="true" className="block h-2.5 w-2.5 rounded-full bg-ink/45 transition-all duration-200 group-hover:bg-ink group-data-[activo=true]:h-3.5 group-data-[activo=true]:w-3.5 group-data-[activo=true]:bg-accent" />
                    </a>
                  </li>
                ))}
              </ol>
            </nav>

            {debug && (
              <p ref={lectura} className="absolute bottom-3 right-3 m-0 rounded-full bg-bg/80 px-3 py-1 font-mono text-small" />
            )}
          </div>
        </section>

        {/* Después del cierre: el detalle de cada proyecto y el contacto, en HTML normal */}
        <section id="proyectos-detalle" aria-labelledby="detalle-titulo" className={`relative z-10 bg-bg pt-24 lg:pt-32`}>
          <div className={wrap}>
            <h2 id="detalle-titulo" className="m-0 text-head" data-reveal>Proyectos en detalle</h2>
            <p className="mt-4 max-w-[46ch] text-lead leading-snug text-muted" data-reveal>{projectsLead}</p>
          </div>
          <div className={`${wrap} mt-8 space-y-8 pb-16 lg:mt-10 lg:space-y-10`}>
            {projects.map((p) => (
              <div key={p.id} id={p.id}>
                <ProjectCard p={p} />
              </div>
            ))}
          </div>
        </section>

        <Contacto />
      </main>

      <Footer version={version} showCredits={false} />
    </>
  );
}
