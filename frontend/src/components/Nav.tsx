import { me } from "../data";
import { useTheme } from "../lib/theme";

export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
      aria-pressed={!dark}
      className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-raised text-ink transition-colors duration-200 hover:bg-accent hover:text-on-accent"
    >
      {dark ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4.5" />
          <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
        </svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
        </svg>
      )}
    </button>
  );
}

const links = [
  { href: "#sobre-mi", label: "Sobre mí", wide: true },
  { href: "#como-trabajo", label: "Cómo trabajo", wide: true },
  { href: "#proyectos", label: "Proyectos", wide: false },
  { href: "#contacto", label: "Contacto", wide: false },
];

export default function Nav({ onVer3D }: { onVer3D?: () => void }) {
  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3">
      <nav aria-label="Principal" className="mx-auto flex max-w-[1400px] items-center gap-4 rounded-full bg-bg/90 py-2 pl-5 pr-2">
        <a href="#inicio" className="mr-auto font-semibold tracking-tight text-ink no-underline">
          {me.name}
        </a>
        <ul className="m-0 flex list-none items-center gap-5 p-0 text-small">
          {links.map((l) => (
            <li key={l.href} className={l.wide ? "hidden md:block" : "hidden sm:block"}>
              <a href={l.href} className="link decoration-transparent">{l.label}</a>
            </li>
          ))}
        </ul>
        {onVer3D && (
          <button type="button" onClick={onVer3D} className="hidden cursor-pointer rounded-full bg-raised px-4 py-2 text-small text-ink transition-colors duration-200 hover:bg-accent hover:text-on-accent sm:block">
            Ver recorrido 3D
          </button>
        )}
        <ThemeToggle />
      </nav>
    </header>
  );
}
