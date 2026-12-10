// El guion del recorrido: qué escena se ve, con qué zoom, y qué texto aparece en cada momento del scroll.
// Todo se mide en "pantallas" de scroll (1 = el alto de la ventana).

import cueva from "../assets/escenas/cueva.webp";
import pasillo from "../assets/escenas/pasillo.webp";
import puerta from "../assets/escenas/puerta.webp";
import abierta from "../assets/escenas/abierta.webp";
import estudio from "../assets/escenas/estudio.webp";
import escritorio from "../assets/escenas/escritorio.webp";

/** Un punto del guion: en la pantalla `en`, la escena tiene este zoom y esta opacidad. */
type Clave = [en: number, zoom: number, opacidad: number];

export interface Escena {
  id: string;
  src: string;
  alt: string;
  /** Punto de fuga (0 a 1): hacia dónde se acerca la cámara y qué parte queda a la vista en pantallas angostas. */
  foco: [x: number, y: number];
  claves: Clave[];
}

const ENTRA = 1.04; // zoom con el que aparece una escena (un poco más que 1 para que el parallax no muestre bordes)
const QUIETA = 1.1; // zoom mientras se lee el texto

export const escenas: Escena[] = [
  {
    id: "cueva",
    src: cueva,
    alt: "Entrada a una cueva de noche: un muelle de madera sobre el agua, faroles y cristales violetas que brillan",
    foco: [0.62, 0.4],
    claves: [[0, ENTRA, 1], [1, QUIETA, 1], [1.7, 1.9, 1], [2, 2.4, 0]],
  },
  {
    id: "pasillo",
    src: pasillo,
    alt: "Pasillo dentro de la cueva que termina en una puerta metálica con luces violetas",
    foco: [0.68, 0.43],
    claves: [[1.7, ENTRA, 0], [2, 1.08, 1], [2.1, QUIETA, 1], [3.1, 1.16, 1], [3.8, 2, 1], [4.1, 2.4, 0]],
  },
  {
    id: "puerta",
    src: puerta,
    alt: "La puerta metálica de cerca, con un triángulo de luz violeta en el centro",
    foco: [0.68, 0.4],
    claves: [[3.8, ENTRA, 0], [4.1, 1.08, 1], [4.2, QUIETA, 1], [5.2, 1.16, 1], [5.5, 1.2, 1], [5.8, 1.22, 0]],
  },
  {
    id: "abierta",
    src: abierta,
    alt: "La puerta abierta: del otro lado se ve un estudio con un escritorio y una computadora",
    foco: [0.505, 0.5],
    // Aparece ya acercada, del tamaño de la puerta de la escena anterior: se siente como si la puerta se abriera.
    claves: [[5.5, 1.45, 0], [5.8, 1.5, 1], [6.4, 3, 1], [6.7, 3.6, 0]],
  },
  {
    id: "estudio",
    src: estudio,
    alt: "Un estudio de noche con luces LED violetas, bibliotecas, plantas y un escritorio con monitor",
    foco: [0.49, 0.43],
    claves: [[6.4, ENTRA, 0], [6.7, 1.08, 1], [6.8, QUIETA, 1], [7.8, 1.16, 1], [8.5, 1.9, 1], [8.8, 2.3, 0]],
  },
  {
    id: "escritorio",
    src: escritorio,
    alt: "El escritorio de cerca: un monitor grande encendido, un teclado y estantes con plantas y libros",
    foco: [0.75, 0.44],
    // Al final la cámara entra en la pantalla del monitor.
    claves: [[8.5, ENTRA, 0], [8.8, 1.08, 1], [8.9, QUIETA, 1], [10.1, 1.15, 1], [10.9, 3.4, 1]],
  },
];

const suave = (t: number) => t * t * (3 - 2 * t);

/** Zoom y opacidad de una escena en la pantalla `s` del scroll. */
export function estadoEscena(e: Escena, s: number): { zoom: number; opacidad: number } {
  const c = e.claves;
  if (s <= c[0][0]) return { zoom: c[0][1], opacidad: c[0][2] };
  for (let i = 1; i < c.length; i++) {
    if (s <= c[i][0]) {
      const [a, za, oa] = c[i - 1];
      const [b, zb, ob] = c[i];
      const t = (s - a) / (b - a);
      // El zoom avanza parejo (se siente como caminar); la opacidad, con curva suave.
      return { zoom: za + (zb - za) * t, opacidad: oa + (ob - oa) * suave(t) };
    }
  }
  const u = c[c.length - 1];
  return { zoom: u[1], opacidad: u[2] };
}

export type EstacionId = "cueva" | "tunel" | "portal" | "estudio" | "monitor";

export interface Estacion {
  id: EstacionId;
  /** Pantallas del scroll en las que el texto se lee completo. */
  desde: number;
  hasta: number;
}

// Dónde se para el recorrido para mostrar cada texto (coincide con las escenas quietas).
export const estaciones: Estacion[] = [
  { id: "cueva", desde: 0, hasta: 0.9 },
  { id: "tunel", desde: 2.1, hasta: 3.1 },
  { id: "portal", desde: 4.2, hasta: 5.1 },
  { id: "estudio", desde: 6.8, hasta: 7.8 },
  { id: "monitor", desde: 8.9, hasta: 10 },
];

const BORDE = 0.22; // cuánto tarda un texto en aparecer o irse

/** Qué tan visible es el texto de una estación (0 a 1). */
export function visibilidad(e: Estacion, s: number) {
  const entra = e.desde === 0 ? 1 : (s - (e.desde - BORDE)) / BORDE;
  const sale = (e.hasta + BORDE - s) / BORDE;
  return Math.min(1, Math.max(0, Math.min(entra, sale)));
}

/** El final: la pantalla del monitor se funde con el fondo de la página y aparece el cierre. */
export const FUNDIDO: [number, number] = [10.45, 10.95];
export const CIERRE: [number, number] = [10.8, 11.1];

/** Pantallas de scroll en total (el alto de la pista es una pantalla más). */
export const PANTALLAS = 11.8;
export const LARGO = PANTALLAS + 1;

/** Pasa del avance de la pista (0 a 1) a pantallas. */
export const aPantallas = (total: number) => total * PANTALLAS;

/** Punto de la pista (0 a 1) adonde lleva cada enlace: el medio de cada parada y del cierre. */
export const anclaDeEstacion = (e: Estacion) => (e.desde === 0 ? 0 : (e.desde + e.hasta) / 2 / PANTALLAS);
export const anclaDeCierre = (CIERRE[1] + 0.3) / PANTALLAS;
/** Desde qué punto de la pista se considera que se está en el cierre. */
export const inicioDelCierre = (FUNDIDO[0] + 0.25) / PANTALLAS;
