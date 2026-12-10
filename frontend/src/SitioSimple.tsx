import { useEffect, type CSSProperties } from "react";
import Nav from "./components/Nav";
import Scene, { Line } from "./components/Scene";
import ProjectDetails from "./components/ProjectDetails";
import Footer from "./components/Footer";
import { contactLead, intro, me, origin, projects, projectsLead, stack, workflow, workflowLead } from "./data";
import { observeReveals, startMotion } from "./lib/motion";

const d = (i: number) => ({ "--i": i }) as CSSProperties;
const wrap = "mx-auto w-full max-w-[1400px] px-5 sm:px-10";

// Panel donde aparecen las líneas, abajo a la izquierda de la imagen.
function Panel({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${wrap} flex h-full items-end pb-5 sm:pb-10`}>
      <div className="panel w-full max-w-[640px] p-6 sm:p-10">{children}</div>
    </div>
  );
}

// La versión de siempre: sin WebGL. Es la que ven los celulares lentos y quien pide "reducir movimiento".
export default function SitioSimple({ onVer3D }: { onVer3D?: () => void }) {
  useEffect(() => {
    const stop = startMotion();
    const stopReveals = observeReveals();
    return () => {
      stop();
      stopReveals();
    };
  }, []);

  return (
    <>
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-full focus:bg-accent focus:px-5 focus:py-3 focus:text-on-accent">
        Saltar al contenido
      </a>
      <Nav onVer3D={onVer3D} />

      <main id="contenido">
        {/* 1 · Presentación: la foto arranca chica al lado del nombre y se abre */}
        <Scene
          id="inicio"
          variant="hero"
          image="pablo"
          focus="50% 30%"
          shade={0.1}
          length={2.8}
          labelledBy="titulo"
          intro={
            <div className={`${wrap} flex h-full flex-col pt-28 lg:justify-center lg:pt-0`}>
              <div className="lg:max-w-[56%]">
                <h1 id="titulo" className="m-0 text-[clamp(2.75rem,0.4rem+7.2vw,8.5rem)] leading-[0.9]">
                  {me.name}
                </h1>
                <p className="mt-6 max-w-[32ch] text-lead leading-snug text-muted">
                  {intro.short}
                </p>
                <p className="mt-10 hidden text-small text-muted lg:block">Bajá despacio ↓</p>
              </div>
            </div>
          }
        >
          <Panel>
            <Line at={0.5} as="h2" className="m-0 text-head">{intro.hello}</Line>
            <Line at={0.6} className="mt-6 text-lead leading-snug">{intro.lines[0]}</Line>
            <Line at={0.7} className="mt-3 text-lead leading-snug">{intro.lines[1]}</Line>
            <Line at={0.8} className="mt-3 text-lead leading-snug text-muted">{intro.lines[2]}</Line>
          </Panel>
        </Scene>

        {/* 2 · De dónde soy */}
        <Scene
          id="sobre-mi"
          image="atardecer"
          focus="60% 55%"
          shade={0.25}
          labelledBy="origen-titulo"
          intro={
            <div className={`${wrap} pt-24 lg:pt-28`}>
              <h2 id="origen-titulo" className="m-0 text-head">{origin.title}</h2>
            </div>
          }
        >
          <Panel>
            <Line at={0.5} className="m-0 text-lead leading-snug">{origin.lines[0]}</Line>
            <Line at={0.6} className="mt-3 text-lead leading-snug">{origin.lines[1]}</Line>
            <Line at={0.7} className="mt-3 text-lead leading-snug">{origin.lines[2]}</Line>
            <Line at={0.82} className="mt-6 text-small text-muted">Foto: atardecer en la costanera de Paraná.</Line>
          </Panel>
        </Scene>

        {/* 3 · Cómo trabajo */}
        <section id="como-trabajo" aria-labelledby="trabajo-titulo" className="px-3 py-3">
          <div className="rounded-[var(--radius-card)] bg-surface">
            <div className={`${wrap} py-24 lg:py-36`}>
              <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
                <div className="lg:col-span-5">
                  <h2 id="trabajo-titulo" className="m-0 text-head" data-reveal>Cómo trabajo</h2>
                  <p className="mt-8 max-w-[30ch] text-lead leading-snug" data-reveal style={d(1)}>
                    {workflowLead}
                  </p>
                </div>
                <ol className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:col-span-7">
                  {workflow.map((s, i) => (
                    <li key={s.title} className="rounded-[22px] bg-raised p-7" data-reveal style={d(i + 1)}>
                      <h3 className="m-0 text-lead leading-tight tracking-tight">{s.title}</h3>
                      <p className="mt-3 text-body text-muted">{s.text}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </section>

        {/* 4 · Proyectos */}
        <section id="proyectos" aria-labelledby="proyectos-titulo">
          <div className={`${wrap} pb-16 pt-32 lg:pt-44`}>
            <h2 id="proyectos-titulo" className="m-0 text-[clamp(3rem,1rem+8vw,9rem)] leading-[0.9]" data-reveal>Proyectos</h2>
            <p className="mt-6 max-w-[40ch] text-lead leading-snug text-muted" data-reveal style={d(1)}>
              {projectsLead}
            </p>
          </div>

          {projects.map((p) => (
            <article key={p.id} aria-labelledby={`${p.id}-titulo`}>
              <Scene
                image={p.image}
                focus={p.id === "levo" ? "70% 50%" : "35% 45%"}
                shade={0.3}
                intro={
                  <div className={`${wrap} pt-24 lg:pt-28`}>
                    <h3 id={`${p.id}-titulo`} className="m-0 text-head">{p.name}</h3>
                    <p className="mt-3 text-body text-muted">{p.kind} · {p.dates}</p>
                  </div>
                }
              >
                <Panel>
                  {p.lines.map((l, i) => (
                    <Line key={l} at={0.5 + i * 0.11} className={`${i === 0 ? "m-0" : "mt-3"} text-lead leading-snug`}>{l}</Line>
                  ))}
                </Panel>
              </Scene>
              <ProjectDetails p={p} />
            </article>
          ))}
        </section>

        {/* 5 · Con qué trabajo */}
        <section aria-labelledby="stack-titulo" className="px-3 pb-3">
          <div className="rounded-[var(--radius-card)] bg-surface">
            <div className={`${wrap} py-24 lg:py-36`}>
              <h2 id="stack-titulo" className="m-0 text-head" data-reveal>Con qué trabajo</h2>
              <div className="mt-14 divide-y divide-transparent">
                {stack.map((g, i) => (
                  <div key={g.area} className="grid gap-4 py-5 lg:grid-cols-12" data-reveal style={d(i)}>
                    <h3 className="m-0 text-body font-semibold tracking-normal text-muted lg:col-span-3">{g.area}</h3>
                    <ul className="m-0 flex list-none flex-wrap gap-2 p-0 lg:col-span-9">
                      {g.items.map((t) => (
                        <li key={t} className="rounded-full bg-raised px-5 py-2.5 text-body">{t}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 6 · Contacto: se entra en la costanera de noche */}
        <Scene
          id="contacto"
          image="noche"
          focus="50% 55%"
          shade={0.3}
          length={2.4}
          labelledBy="contacto-titulo"
          intro={
            <div className={`${wrap} pt-24 lg:pt-28`}>
              <h2 id="contacto-titulo" className="m-0 text-head">Hablemos</h2>
            </div>
          }
        >
          <Panel>
            <Line at={0.5} className="m-0 text-lead leading-snug">
              {contactLead}
            </Line>
            <Line at={0.62} as="div" className="mt-8 flex flex-wrap gap-3">
              <a className="btn btn-accent" href={`mailto:${me.email}`}>Escribime un mail</a>
              <a className="btn btn-soft" href={me.whatsapp} target="_blank" rel="noreferrer">WhatsApp</a>
              <a className="btn btn-soft" href={me.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
              <a className="btn btn-soft" href={me.github} target="_blank" rel="noreferrer">GitHub</a>
            </Line>
          </Panel>
        </Scene>
      </main>

      <Footer />
    </>
  );
}
