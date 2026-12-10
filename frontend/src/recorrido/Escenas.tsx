import { useEffect, useRef } from "react";
import { escenas, estadoEscena, PANTALLAS } from "./camino";

export interface Avance {
  /** Pantallas recorridas desde el principio de la pista. */
  s: number;
}

const finoMouse = () => matchMedia("(pointer: fine)").matches;

/**
 * Las escenas del recorrido: imágenes apiladas que se acercan hacia su punto de fuga y se funden con la siguiente.
 * Encima, partículas de luz y un leve movimiento con el mouse para que se sienta vivo.
 */
export default function Escenas({ avance, onProgreso }: { avance: Avance; onProgreso: (cargadas: number, total: number) => void }) {
  const imgs = useRef<(HTMLImageElement | null)[]>([]);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const progreso = useRef(onProgreso);
  progreso.current = onProgreso;

  // Aviso de carga: cuántas escenas ya están listas para mostrarse.
  useEffect(() => {
    let cargadas = 0;
    let vivo = true;
    imgs.current.forEach((img) => {
      if (!img) return;
      const listo = () => {
        if (!vivo) return;
        cargadas++;
        progreso.current(cargadas, escenas.length);
      };
      if (img.complete && img.naturalWidth) listo();
      else img.decode().then(listo, listo);
    });
    return () => {
      vivo = false;
    };
  }, []);

  useEffect(() => {
    const mouse = { x: 0, y: 0, ax: 0, ay: 0 };
    const conMouse = finoMouse();
    const onMove = (e: PointerEvent) => {
      mouse.x = (e.clientX / innerWidth) * 2 - 1;
      mouse.y = (e.clientY / innerHeight) * 2 - 1;
    };
    if (conMouse) window.addEventListener("pointermove", onMove, { passive: true });

    // Partículas: motas de luz que suben despacio.
    const canvas = lienzo.current!;
    const ctx = canvas.getContext("2d")!;
    const cantidad = innerWidth < 768 ? 26 : 48;
    const motas = Array.from({ length: cantidad }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.6 + Math.random() * 1.8,
      v: 0.008 + Math.random() * 0.02,
      fase: Math.random() * Math.PI * 2,
      calida: Math.random() < 0.25,
    }));
    const medir = () => {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    medir();
    window.addEventListener("resize", medir);

    let frame = 0;
    let antes = performance.now();
    let ultimoS = -1;
    const tick = (ahora: number) => {
      const dt = Math.min(0.05, (ahora - antes) / 1000);
      antes = ahora;
      const s = avance.s;

      // Movimiento con el mouse, amortiguado.
      mouse.ax += (mouse.x - mouse.ax) * 0.06;
      mouse.ay += (mouse.y - mouse.ay) * 0.06;
      const dx = (-mouse.ax * 14).toFixed(1);
      const dy = (-mouse.ay * 9).toFixed(1);

      escenas.forEach((e, i) => {
        const img = imgs.current[i];
        if (!img) return;
        const { zoom, opacidad } = estadoEscena(e, s);
        const visible = opacidad > 0.002;
        img.style.visibility = visible ? "visible" : "hidden";
        if (!visible) return;
        img.style.opacity = opacidad.toFixed(3);
        img.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${zoom.toFixed(4)})`;
      });

      // Las partículas solo se dibujan mientras el recorrido está en pantalla.
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (s < PANTALLAS) {
        ctx.clearRect(0, 0, w, h);
        // Al avanzar con el scroll, las motas pasan más rápido: refuerza la sensación de ir hacia adelante.
        const empuje = ultimoS < 0 ? 0 : Math.min(2, Math.abs(s - ultimoS) * 60);
        for (const m of motas) {
          m.y -= (m.v + empuje * 0.01) * dt * 6;
          m.fase += dt * 0.8;
          if (m.y < -0.02) {
            m.y = 1.02;
            m.x = Math.random();
          }
          const x = (m.x + Math.sin(m.fase) * 0.01) * w + mouse.ax * -24 * m.r;
          const y = m.y * h + mouse.ay * -16 * m.r;
          const brillo = 0.35 + 0.35 * Math.sin(m.fase * 1.7);
          const g = ctx.createRadialGradient(x, y, 0, x, y, m.r * 5);
          const color = m.calida ? "255, 190, 120" : "190, 150, 255";
          g.addColorStop(0, `rgba(${color}, ${brillo})`);
          g.addColorStop(1, `rgba(${color}, 0)`);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, m.r * 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ultimoS = s;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", medir);
    };
  }, [avance]);

  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden bg-[#08070d]">
      {escenas.map((e, i) => (
        <img
          key={e.id}
          ref={(el) => {
            imgs.current[i] = el;
          }}
          src={e.src}
          alt=""
          width={1672}
          height={941}
          decoding="async"
          fetchPriority={i === 0 ? "high" : "low"}
          draggable={false}
          className="absolute inset-0 h-full w-full select-none object-cover"
          style={{
            objectPosition: `${e.foco[0] * 100}% ${e.foco[1] * 100}%`,
            transformOrigin: `${e.foco[0] * 100}% ${e.foco[1] * 100}%`,
            opacity: i === 0 ? 1 : 0,
            visibility: i === 0 ? "visible" : "hidden",
            willChange: "transform, opacity",
          }}
        />
      ))}
      {/* Sombra a la izquierda y abajo para que los textos se lean sobre cualquier escena */}
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(6_5_12/0.72)_0%,rgb(6_5_12/0.35)_38%,transparent_62%),linear-gradient(0deg,rgb(6_5_12/0.55)_0%,transparent_30%)]" />
      <canvas ref={lienzo} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
