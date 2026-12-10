import { credits, me } from "../data";

const wrap = "mx-auto w-full max-w-[1400px] px-5 sm:px-10";

// Pie con los datos de contacto y los créditos de las fotos. Lo usan las dos versiones del sitio.
export default function Footer({ showCredits = true }: { showCredits?: boolean }) {
  return (
    <footer className="px-3 pb-3">
      <div className="rounded-[var(--radius-card)] bg-surface">
        <div className={`${wrap} py-14`}>
          <p className="m-0 text-[clamp(2.5rem,0.5rem+8.4vw,9.5rem)] font-semibold leading-[0.9] tracking-[-0.04em]" translate="no">
            {me.name}
          </p>
          <div className="mt-10 grid gap-8 text-body sm:grid-cols-3">
            <ul className="m-0 list-none space-y-1 p-0">
              <li><a className="link" href={`mailto:${me.email}`}>{me.email}</a></li>
              <li><a className="link" href={me.phoneHref}>{me.phoneLabel}</a></li>
              <li className="text-muted">{me.place}</li>
            </ul>
            <ul className="m-0 list-none space-y-1 p-0">
              <li><a className="link" href={me.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></li>
              <li><a className="link" href={me.github} target="_blank" rel="noreferrer">GitHub</a></li>
              <li><a className="link" href={me.whatsapp} target="_blank" rel="noreferrer">WhatsApp</a></li>
            </ul>
            {showCredits && (
              <p className="m-0 text-small text-muted">
                Fotos de Paraná en Wikimedia Commons:{" "}
                {credits.map((c, i) => (
                  <span key={c.source}>
                    <a className="link" href={c.source} target="_blank" rel="noreferrer">{c.what}</a> ({c.author},{" "}
                    <a className="link" href={c.licenseUrl} target="_blank" rel="noreferrer">{c.license}</a>){i < credits.length - 1 ? "; " : "."}
                  </span>
                ))}
              </p>
            )}
          </div>
          <p className="mt-10 text-small text-muted">© {new Date().getFullYear()} {me.name}</p>
        </div>
      </div>
    </footer>
  );
}
