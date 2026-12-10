// Decide qué versión del sitio mostrar: el recorrido por escenas o la página clásica.

export type Modo = "3d" | "simple";

const CLAVE = "version";

const reduceMovimiento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Si la persona pidió ahorrar datos, arrancamos por la versión clásica (el recorrido baja ~650 KB de imágenes).
function ahorraDatos() {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  return !!nav.connection?.saveData;
}

/** ¿Se puede mostrar el recorrido? Con "reducir movimiento" no, porque está hecho de movimiento. */
export function puede3D() {
  return !reduceMovimiento();
}

export function modoInicial(): Modo {
  if (!puede3D()) return "simple";
  // ?version=simple o ?version=3d fuerzan una versión (sirve para probar).
  const pedido = new URLSearchParams(location.search).get(CLAVE);
  if (pedido === "simple" || pedido === "3d") return pedido;
  try {
    const guardado = localStorage.getItem(CLAVE);
    if (guardado === "simple" || guardado === "3d") return guardado;
  } catch {
    // Sin almacenamiento: se decide solo con el equipo.
  }
  return ahorraDatos() ? "simple" : "3d";
}

export function guardarModo(m: Modo) {
  try {
    localStorage.setItem(CLAVE, m);
  } catch {
    // Sin almacenamiento: dura hasta recargar.
  }
}
