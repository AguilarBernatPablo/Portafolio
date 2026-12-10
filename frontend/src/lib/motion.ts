import Lenis from "lenis";

const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Para cada escena calcula cuánto se recorrió (0 al entrar, 1 al salir) y lo deja en --p.
function updateScenes() {
  const vh = window.innerHeight;
  document.querySelectorAll<HTMLElement>(".scene").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.bottom < -vh || r.top > vh * 2) return;
    const travel = Math.max(1, r.height - vh);
    const p = Math.min(1, Math.max(0, -r.top / travel));
    el.style.setProperty("--p", p.toFixed(4));
  });
}

// Scroll lento y suave; las escenas se actualizan en cada cuadro del scroll.
export function startMotion() {
  let lenis: Lenis | null = null;
  let frame = 0;

  if (!reducedMotion()) {
    lenis = new Lenis({ lerp: 0.07, wheelMultiplier: 0.8, smoothWheel: true });
    lenis.on("scroll", updateScenes);
    if (import.meta.env.DEV) (window as unknown as { __lenis: Lenis }).__lenis = lenis;
    const raf = (t: number) => {
      lenis!.raf(t);
      frame = requestAnimationFrame(raf);
    };
    frame = requestAnimationFrame(raf);
  } else {
    window.addEventListener("scroll", updateScenes, { passive: true });
  }

  window.addEventListener("resize", updateScenes);
  updateScenes();

  // Los enlaces internos (#proyectos, #contacto) bajan con el mismo scroll suave.
  const onClick = (e: MouseEvent) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a || !lenis) return;
    const target = document.querySelector(a.getAttribute("href")!);
    if (!target) return;
    e.preventDefault();
    // Posición absoluta: no depende de que Lenis sepa dónde quedó el scroll (por ejemplo, al recargar).
    const y = (target as HTMLElement).getBoundingClientRect().top + window.scrollY - 72;
    lenis.scrollTo(y, { duration: 2.2 });
    history.replaceState(null, "", a.getAttribute("href"));
  };
  document.addEventListener("click", onClick);

  return () => {
    cancelAnimationFrame(frame);
    lenis?.destroy();
    window.removeEventListener("scroll", updateScenes);
    window.removeEventListener("resize", updateScenes);
    document.removeEventListener("click", onClick);
  };
}

// Los bloques marcados con data-reveal aparecen una vez, suave, al entrar en pantalla.
// Con "reducir movimiento" el CSS no los esconde, así que se ven directamente.
export function observeReveals() {
  const items = document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-in)");
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      }
    },
    { rootMargin: "0px 0px -5% 0px", threshold: 0 },
  );
  items.forEach((el) => io.observe(el));
  return () => io.disconnect();
}
