import type { CSSProperties, ReactNode } from "react";
import { images, type ImageKey } from "../data";

interface Props {
  id?: string;
  image: ImageKey;
  /** Alto total de la escena en pantallas: cuanto más alto, más lento se entra. */
  length?: number;
  /** Punto de la imagen hacia el que se hace zoom. */
  focus?: string;
  /** Qué tanto se oscurece la imagen cuando aparece el texto (0 a 1). */
  shade?: number;
  /** Lo que se ve antes de entrar en la imagen. */
  intro?: ReactNode;
  /** Lo que aparece de a poco una vez adentro. */
  children: ReactNode;
  labelledBy?: string;
  fit?: "cover" | "contain";
  backdrop?: string;
  variant?: "hero";
}

// Una escena: la imagen empieza como una ventana chica y al bajar se abre hasta llenar la pantalla.
export default function Scene({ id, image, length = 2.6, focus, shade = 0.35, intro, children, labelledBy, fit = "cover", backdrop, variant }: Props) {
  const img = images[image];
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={`scene ${variant === "hero" ? "scene-hero" : ""}`}
      style={{ height: `${length * 100}svh` }}
    >
      <div className="scene-stage">
        <div
          className="scene-frame"
          style={{ "--focus": focus ?? "50% 40%", "--shade": shade, background: backdrop } as CSSProperties}
        >
          <img
            src={img.src}
            width={img.width}
            height={img.height}
            alt={img.alt}
            loading={variant === "hero" ? "eager" : "lazy"}
            decoding="async"
            style={fit === "contain" ? { objectFit: "contain", padding: "18%" } : undefined}
          />
          <div className="scene-shade" aria-hidden="true" />
        </div>
        {intro && <div className="scene-intro pointer-events-none absolute inset-0">{intro}</div>}
        <div className="absolute inset-0">{children}</div>
      </div>
    </section>
  );
}

// Una línea que aparece en un momento del recorrido de la escena (at: 0 a 1).
export function Line({ at, as: Tag = "p", className = "", children, id }: { at: number; as?: "p" | "h2" | "h3" | "div" | "ul"; className?: string; children: ReactNode; id?: string }) {
  return (
    <Tag id={id} className={`scene-line ${className}`} style={{ "--at": at } as CSSProperties}>
      {children}
    </Tag>
  );
}
