import { useEffect, useRef, useState } from "react";
import { me, sections } from "../data";
import SelectorVersion, { type Version } from "./SelectorVersion";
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
      className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-raised text-ink transition-colors duration-200 hover:bg-accent hover:text-on-accent"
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

export default function Nav({ version }: { version: Version }) {
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3">
      <nav ref={navRef} aria-label="Principal" className="mx-auto max-w-[1400px] rounded-[26px] bg-bg/90 shadow-[inset_0_0_0_1px_var(--line)] backdrop-blur-md">
        <div className="flex items-center gap-3 py-1.5 pl-5 pr-1.5">
          <a href="#inicio" className="mr-auto inline-flex min-h-11 items-center whitespace-nowrap font-semibold tracking-tight text-ink no-underline" onClick={() => setOpen(false)}>
            {me.name}
          </a>
          <ul className="m-0 hidden list-none items-center gap-6 p-0 text-small lg:flex">
            {sections.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="link decoration-transparent">{l.label}</a>
              </li>
            ))}
          </ul>
          <div className="hidden sm:block">
            <SelectorVersion {...version} />
          </div>
          <ThemeToggle />
          <button
            ref={buttonRef}
            type="button"
            className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-raised px-4 text-small font-semibold text-ink lg:hidden"
            aria-expanded={open}
            aria-controls="menu-celular"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? "Cerrar" : "Menú"}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 8h16M4 16h16" />}
            </svg>
          </button>
        </div>
        <div id="menu-celular" hidden={!open} className="px-3 pb-3 pt-1 lg:hidden">
        <ul className="m-0 list-none p-0">
          {sections.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                onClick={() => setOpen(false)}
                className="flex min-h-12 items-center rounded-2xl px-3 text-lead font-semibold text-ink no-underline hover:bg-raised"
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="mt-2 border-t border-line px-3 pt-4">
          <p className="m-0 mb-2 text-small text-muted">Versión del sitio</p>
          <SelectorVersion {...version} conNota />
        </div>
        </div>
      </nav>
    </header>
  );
}
