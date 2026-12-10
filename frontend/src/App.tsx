import { useEffect, type CSSProperties } from "react";
import Nav from "./components/Nav";
import ProjectCard from "./components/ProjectCard";
import { images, me, projects, stack, sunsetCredit, workflow } from "./data";
import { observeReveals } from "./lib/motion";

const d = (i: number) => ({ "--i": i }) as CSSProperties;
const wrap = "mx-auto w-full max-w-[1400px] px-5 sm:px-10";
const newTab = { target: "_blank", rel: "noreferrer" } as const;

function SectionTitle({ id, children, lead }: { id: string; children: React.ReactNode; lead?: string }) {
  return (
    <div className="mb-8 lg:mb-10">
      <h2 id={id} className="m-0 text-head" data-reveal>{children}</h2>
      {lead && <p className="mt-4 max-w-[46ch] text-lead leading-snug text-muted" data-reveal style={d(1)}>{lead}</p>}
    </div>
  );
}

export default function App() {
  useEffect(() => observeReveals(), []);

  const photo = images.pablo;
  const sunset = images.atardecer;

  return (
    <>
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-full focus:bg-accent focus:px-5 focus:py-3 focus:text-on-accent">
        Saltar al contenido
      </a>
      <Nav />

      <main id="contenido">
        {/* Portada: quién soy, en una pantalla */}
        <section id="inicio" aria-labelledby="titulo" className={`${wrap} pb-10 pt-28 lg:pb-16 lg:pt-36`}>
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-7">
              <p className="m-0 text-small font-semibold uppercase tracking-[0.1em] text-accent-ink">Desarrollo web con IA</p>
              <h1 id="titulo" className="mt-4 text-[clamp(2.75rem,1.4rem+5.2vw,6rem)] leading-[0.95]">{me.name}</h1>
              <p className="mt-6 max-w-[34ch] text-lead leading-snug">
                Estudiante avanzado de Analista en Sistemas. Hago páginas y aplicaciones web apoyándome en IA.
              </p>
              <p className="mt-3 max-w-[44ch] text-body text-muted">
                {me.place}. Busco mi primera experiencia en un equipo.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="#proyectos" className="btn btn-accent">Ver proyectos</a>
                <a href="#contacto" className="btn btn-soft">Contacto</a>
                <a href={me.github} {...newTab} className="btn btn-soft">
                  GitHub <span aria-hidden="true">↗</span>
                  <span className="sr-only">(se abre en otra pestaña)</span>
                </a>
              </div>
            </div>
            <figure className="m-0 w-[min(64vw,260px)] lg:col-span-4 lg:col-start-9 lg:w-full lg:max-w-[380px] lg:justify-self-end">
              <img
                src={photo.src}
                width={photo.width}
                height={photo.height}
                alt={photo.alt}
                fetchPriority="high"
                decoding="async"
                className="block h-auto w-full rounded-[var(--radius-card)] bg-surface"
              />
            </figure>
          </div>
        </section>

        {/* Proyectos */}
        <section id="proyectos" aria-labelledby="proyectos-titulo" className={`${wrap} py-12 lg:py-16`}>
          <SectionTitle id="proyectos-titulo" lead="Dos proyectos reales y online: uno para un cliente y uno propio.">Proyectos</SectionTitle>
          <div className="space-y-8 lg:space-y-10">
            {projects.map((p) => <ProjectCard key={p.id} p={p} />)}
          </div>
        </section>

        {/* Sobre mí */}
        <section id="sobre-mi" aria-labelledby="sobre-titulo" className={`${wrap} py-12 lg:py-16`}>
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-7">
              <SectionTitle id="sobre-titulo">Sobre mí</SectionTitle>
              <div className="max-w-[58ch] space-y-4 text-lead leading-snug">
                <p data-reveal>Soy Pablo y vivo en Oro Verde, Entre Ríos, al lado de Paraná.</p>
                <p data-reveal style={d(1)}>
                  Estudio Analista en Sistemas en la Universidad Adventista del Plata, en Libertador San Martín. Empecé en 2023 y me faltan 4 finales para recibirme.
                </p>
                <p data-reveal style={d(2)}>
                  Hago páginas y aplicaciones web apoyándome en IA, con Claude Code y GitHub Copilot.
                </p>
                <p className="text-muted" data-reveal style={d(3)}>
                  Busco mi primera experiencia en un equipo donde pueda construir con IA y seguir aprendiendo.
                </p>
              </div>
            </div>
            <figure className="m-0 w-full max-w-[200px] sm:max-w-[260px] lg:max-w-[300px] lg:col-span-4 lg:col-start-9 lg:justify-self-end lg:self-end" data-reveal style={d(2)}>
              <img src={sunset.src} width={sunset.width} height={sunset.height} alt={sunset.alt} loading="lazy" decoding="async" className="block h-auto w-full rounded-[22px] bg-surface" />
              <figcaption className="mt-3 text-small text-muted">
                Atardecer en la costanera de Paraná. Foto:{" "}
                <a className="link" href={sunsetCredit.source} {...newTab}>{sunsetCredit.author}</a>,{" "}
                <a className="link" href={sunsetCredit.licenseUrl} {...newTab}>{sunsetCredit.license}</a>.
              </figcaption>
            </figure>
          </div>
        </section>

        {/* Cómo trabajo */}
        <section id="como-trabajo" aria-labelledby="trabajo-titulo" className={`${wrap} py-12 lg:py-16`}>
          <SectionTitle id="trabajo-titulo" lead="Construyo con IA, pero cada cambio pasa por mí antes de llegar a producción.">Cómo trabajo</SectionTitle>
          <ol className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
            {workflow.map((s, i) => (
              <li key={s.title} className="rounded-[22px] bg-surface p-6" data-reveal style={d(i)}>
                <span className="text-small font-semibold text-accent-ink">0{i + 1}</span>
                <h3 className="mt-3 text-lead leading-tight tracking-tight">{s.title}</h3>
                <p className="mt-2 text-body text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Herramientas */}
        <section id="herramientas" aria-labelledby="herramientas-titulo" className={`${wrap} py-12 lg:py-16`}>
          <SectionTitle id="herramientas-titulo">Herramientas</SectionTitle>
          <dl className="m-0 divide-y divide-line border-y border-line">
            {stack.map((g, i) => (
              <div key={g.area} className="grid gap-3 py-5 lg:grid-cols-12" data-reveal style={d(i)}>
                <dt className="text-body font-semibold text-muted lg:col-span-3">{g.area}</dt>
                <dd className="m-0 lg:col-span-9">
                  <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                    {g.items.map((t) => (
                      <li key={t} className="rounded-full bg-raised px-3.5 py-1.5 text-small sm:px-4 sm:py-2 sm:text-body">{t}</li>
                    ))}
                  </ul>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Contacto */}
        <section id="contacto" aria-labelledby="contacto-titulo" className="px-3 pb-3 pt-6 lg:pt-8">
          <div className="rounded-[var(--radius-card)] bg-surface">
            <div className={`${wrap} py-14 lg:py-20`}>
              <div className="grid gap-10 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <h2 id="contacto-titulo" className="m-0 text-head" data-reveal>Contacto</h2>
                  <p className="mt-5 max-w-[40ch] text-lead leading-snug" data-reveal style={d(1)}>
                    Busco mi primera experiencia en un equipo donde pueda construir con IA y seguir aprendiendo. Escribime y te respondo.
                  </p>
                  <div className="mt-8 flex flex-wrap gap-3" data-reveal style={d(2)}>
                    <a className="btn btn-accent" href={`mailto:${me.email}`}>Escribime un mail</a>
                    <a className="btn btn-soft" href={me.whatsapp} {...newTab}>WhatsApp</a>
                    <a className="btn btn-soft" href={me.linkedin} {...newTab}>LinkedIn</a>
                    <a className="btn btn-soft" href={me.github} {...newTab}>GitHub</a>
                  </div>
                </div>
                <dl className="m-0 space-y-4 text-body lg:col-span-4 lg:col-start-9 lg:self-end" data-reveal style={d(3)}>
                  <div>
                    <dt className="text-small text-muted">Mail</dt>
                    <dd className="m-0"><a className="link break-all" href={`mailto:${me.email}`}>{me.email}</a></dd>
                  </div>
                  <div>
                    <dt className="text-small text-muted">Teléfono y WhatsApp</dt>
                    <dd className="m-0"><a className="link" href={me.phoneHref}>{me.phoneLabel}</a></dd>
                  </div>
                  <div>
                    <dt className="text-small text-muted">Dónde</dt>
                    <dd className="m-0">{me.place}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className={`${wrap} flex flex-wrap justify-between gap-2 py-8 text-small text-muted`}>
        <p className="m-0">© {new Date().getFullYear()} {me.name}</p>
        <a href="#inicio" className="link">Volver arriba</a>
      </footer>
    </>
  );
}
