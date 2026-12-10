import { CatmullRomCurve3, Vector3 } from "three";

// El camino de la cámara: dónde está y hacia dónde mira en cada punto.
// Las dos curvas tienen la misma cantidad de puntos: el punto k de una va con el punto k de la otra.
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

const posiciones = [
  v(0, 2.4, 32), //   0 · afuera, frente a la boca de la cueva
  v(0, 1.7, 10),
  v(0, 1.6, -4),
  v(-2.5, 1.6, -18), // 3 · adentro del túnel
  v(0.5, 1.6, -32),
  v(0, 1.7, -42), //  5 · frente al portal de luz
  v(0, 1.7, -56),
  v(0, 1.8, -64), //  7 · entrando al estudio
  v(0.6, 1.45, -74),
  v(0, 1.33, -79.1), // 9 · frente al monitor
];

const miradas = [
  v(0, 4.6, 0),
  v(0, 1.8, -5),
  v(-2, 1.6, -18),
  v(0, 1.6, -34),
  v(0, 1.8, -48),
  v(0, 2.2, -50),
  v(0, 1.6, -75),
  v(1.5, 1.1, -78),
  v(-0.3, 1.3, -80),
  v(-0.55, 1.33, -80.3),
];

export const curvaPosicion = new CatmullRomCurve3(posiciones, false, "catmullrom", 0.5);
export const curvaMirada = new CatmullRomCurve3(miradas, false, "catmullrom", 0.5);

const ultimo = posiciones.length - 1;

export type EstacionId = "cueva" | "tunel" | "portal" | "estudio" | "monitor";

// Cada estación es un punto de la curva (u, de 0 a 1) donde la cámara se detiene.
const puntos: { id: EstacionId; nodo: number }[] = [
  { id: "cueva", nodo: 0 },
  { id: "tunel", nodo: 3 },
  { id: "portal", nodo: 5 },
  { id: "estudio", nodo: 7 },
  { id: "monitor", nodo: ultimo },
];

// Reparto del scroll: una parada en cada estación y un viaje entre estaciones.
const PARADA = 0.1;
const VIAJE = (1 - PARADA * puntos.length) / (puntos.length - 1);

export interface Estacion {
  id: EstacionId;
  u: number;
  /** Tramo del scroll (0 a 1) en el que la cámara está quieta en esta estación. */
  desde: number;
  hasta: number;
}

export const estaciones: Estacion[] = puntos.map((p, i) => {
  const desde = i * (PARADA + VIAJE);
  return { id: p.id, u: p.nodo / ultimo, desde, hasta: desde + PARADA };
});

const suave = (t: number) => t * t * (3 - 2 * t);

/**
 * Pasa del avance del scroll (0 a 1) al punto de la curva (0 a 1).
 * Depende solo del scroll: al subir, la cámara vuelve exactamente por el mismo camino.
 */
export function scrollACurva(p: number) {
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  for (let i = 0; i < estaciones.length; i++) {
    const e = estaciones[i];
    if (p <= e.hasta) return e.u;
    const sig = estaciones[i + 1];
    if (sig && p < sig.desde) {
      const t = (p - e.hasta) / (sig.desde - e.hasta);
      return e.u + (sig.u - e.u) * suave(t);
    }
  }
  return 1;
}

/** Qué tan visible es el texto de una estación (0 a 1) según el scroll. */
export function visibilidad(e: Estacion, p: number) {
  const borde = VIAJE * 0.35;
  const entra = e.desde === 0 ? 1 : (p - (e.desde - borde)) / borde;
  const sale = e.hasta >= 1 ? 1 : (e.hasta + borde - p) / borde;
  return Math.min(1, Math.max(0, Math.min(entra, sale)));
}

/** Punto medio de la parada: adonde llevan los enlaces y el botón de saltar. */
export const centro = (e: Estacion) => (e.desde + e.hasta) / 2;

/**
 * Alto de la pista en pantallas. Las primeras 9 son el recorrido por las estaciones;
 * después viene el final: 1 pantalla de acercamiento a la pantalla del monitor y 1 de cierre.
 */
const PANTALLAS_RECORRIDO = 9;
const PANTALLAS_ACERCAMIENTO = 1;
const PANTALLAS_CIERRE = 1;
export const LARGO = PANTALLAS_RECORRIDO + PANTALLAS_ACERCAMIENTO + PANTALLAS_CIERRE;
const FIN_RECORRIDO = PANTALLAS_RECORRIDO / LARGO;
const FIN_ACERCAMIENTO = (PANTALLAS_RECORRIDO + PANTALLAS_ACERCAMIENTO) / LARGO;

/**
 * Parte el avance de toda la pista (0 a 1) en dos:
 * p: avance por las estaciones (0 a 1), z: acercamiento al monitor (0 a 1).
 */
export function partesDelScroll(total: number) {
  const p = Math.min(1, Math.max(0, total / FIN_RECORRIDO));
  const z = Math.min(1, Math.max(0, (total - FIN_RECORRIDO) / (FIN_ACERCAMIENTO - FIN_RECORRIDO)));
  return { p, z };
}

/** Punto de la pista (0 a 1) adonde lleva cada enlace: el medio de cada parada y del cierre. */
export const anclaDeEstacion = (e: Estacion) => centro(e) * FIN_RECORRIDO;
export const anclaDeCierre = (FIN_ACERCAMIENTO + 1) / 2;
/** Desde qué punto de la pista se considera que se está en el cierre. */
export const inicioDelCierre = FIN_RECORRIDO + (FIN_ACERCAMIENTO - FIN_RECORRIDO) * 0.6;
