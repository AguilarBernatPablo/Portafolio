// Decide qué versión del sitio mostrar: el recorrido 3D o la página simple.

export type Modo = "3d" | "simple";

const CLAVE = "version";

function hayWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

const reduceMovimiento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Señales de un equipo o una conexión que no van a aguantar bien una escena 3D.
function equipoLento() {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return true;
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 4) return true;
  if (nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency < 4) return true;
  return false;
}

/** ¿Se puede mostrar el 3D en este equipo? (sin mirar lo que eligió la persona) */
export function puede3D() {
  return hayWebGL() && !reduceMovimiento();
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
  return equipoLento() ? "simple" : "3d";
}

export function guardarModo(m: Modo) {
  try {
    localStorage.setItem(CLAVE, m);
  } catch {
    // Sin almacenamiento: dura hasta recargar.
  }
}
