import { useId } from "react";
import type { Modo } from "../lib/modo";

export interface Version {
  /** Versión que se está viendo. */
  actual: Modo;
  /** Si se puede mostrar el recorrido (no está pedido "reducir movimiento"). */
  puede3D: boolean;
  cambiar: (m: Modo) => void;
}

const AVISO = "No disponible: el equipo tiene activado “reducir movimiento”.";

// Botones "Clásica / Recorrido". Están en el menú, en el menú del celular y en el pie.
export default function SelectorVersion({ actual, puede3D, cambiar, corto = false, conNota = false }: Version & { corto?: boolean; conNota?: boolean }) {
  const nota = useId();
  const opciones: { modo: Modo; label: string }[] = [
    { modo: "simple", label: "Clásica" },
    { modo: "3d", label: "Recorrido" },
  ];
  return (
    <div>
      <div role="group" aria-label="Versión del sitio" className="inline-flex shrink-0 rounded-full bg-raised p-1 shadow-[inset_0_0_0_1px_var(--line)]">
        {opciones.map((o) => {
          const activa = actual === o.modo;
          const bloqueada = o.modo === "3d" && !puede3D;
          return (
            <button
              key={o.modo}
              type="button"
              aria-pressed={activa}
              aria-describedby={bloqueada ? nota : undefined}
              disabled={bloqueada}
              title={bloqueada ? AVISO : undefined}
              onClick={() => !activa && cambiar(o.modo)}
              className={`min-h-11 cursor-pointer rounded-full lg:min-h-9 ${corto ? "px-2.5" : "px-3.5"} text-small font-semibold transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50 sm:px-4 ${
                activa ? "bg-accent text-on-accent" : "bg-transparent text-ink hover:enabled:bg-bg"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
      {!puede3D && (
        <p id={nota} className={conNota ? "mb-0 mt-2 max-w-[34ch] text-small text-muted" : "sr-only"}>
          {AVISO}
        </p>
      )}
    </div>
  );
}
