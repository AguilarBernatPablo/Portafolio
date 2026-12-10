// Pantalla de carga del recorrido: primero mientras baja el código 3D y después
// con el progreso real de los modelos y texturas.
export default function Cargando({ saliendo = false, progreso }: { saliendo?: boolean; progreso?: number }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-0 z-[70] flex flex-col items-center justify-center gap-5 bg-bg text-ink transition-opacity duration-700 ${saliendo ? "pointer-events-none opacity-0" : "opacity-100"}`}
    >
      <div className="h-[2px] w-40 overflow-hidden rounded-full bg-raised">
        <div
          className={`h-full bg-accent transition-[width] duration-300 ${progreso === undefined ? "w-1/3 animate-pulse" : ""}`}
          style={progreso !== undefined ? { width: `${Math.round(progreso * 100)}%` } : undefined}
        />
      </div>
      <p className="m-0 text-small text-muted">{saliendo ? "Listo" : progreso ? `Cargando la escena… ${Math.round(progreso * 100)}%` : "Preparando el recorrido…"}</p>
    </div>
  );
}
