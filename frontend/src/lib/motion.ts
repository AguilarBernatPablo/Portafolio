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
