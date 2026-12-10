// Genera los modelos low poly del recorrido como glTF comprimido (meshopt) en public/modelos/.
// Correr con: npm run modelos
//
// Los modelos se arman con geometrías de Three.js y colores por vértice (sin texturas),
// se juntan por material para tener pocas llamadas de dibujo y se comprimen con meshopt.
// Las luces van adentro de cada archivo (KHR_lights_punctual).

import { mkdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Euler,
  IcosahedronGeometry,
  Matrix4,
  OctahedronGeometry,
  PlaneGeometry,
  Quaternion,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Document, NodeIO, type Material, type Node } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRLightsPunctual, KHRMaterialsEmissiveStrength } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, quantize, weld } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import { curvaPosicion } from "../src/recorrido/camino.ts";

const SALIDA = fileURLToPath(new URL("../public/modelos/", import.meta.url));

// ---------- utilidades ----------

function azar(semilla: number) {
  let s = semilla;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Ruido que depende solo de la posición: dos vértices en el mismo lugar se mueven igual (no se abren grietas).
function ruido(x: number, y: number, z: number, semilla: number) {
  const r = (n: number) => Math.round(n * 1e4) / 1e4;
  const h = Math.sin(r(x) * 12.9898 + r(y) * 78.233 + r(z) * 37.719 + semilla * 19.19) * 43758.5453;
  return h - Math.floor(h) - 0.5;
}

type V3 = [number, number, number];

interface Opciones {
  color: string;
  p?: V3;
  r?: V3;
  s?: V3 | number;
  /** Cuánto se deforman los vértices (en unidades locales). */
  rugosidad?: number;
  /** Variación de color entre caras (0 a 1). */
  variacion?: number;
  /** Invierte las caras: para ver la geometría desde adentro (el túnel). */
  adentro?: boolean;
  /** Ningún vértice queda por debajo de esta altura (piso plano). */
  piso?: number;
  conUV?: boolean;
}

function pieza(geo: BufferGeometry, o: Opciones): BufferGeometry {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!o.conUV) g.deleteAttribute("uv");
  g.deleteAttribute("normal");
  const pos = g.getAttribute("position") as BufferAttribute;

  if (o.rugosidad) {
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      pos.setXYZ(i, x + ruido(x, y, z, 1) * o.rugosidad, y + ruido(x, y, z, 2) * o.rugosidad, z + ruido(x, y, z, 3) * o.rugosidad);
    }
  }

  const s = o.s === undefined ? [1, 1, 1] : typeof o.s === "number" ? [o.s, o.s, o.s] : o.s;
  const m = new Matrix4().compose(
    new Vector3(...(o.p ?? [0, 0, 0])),
    new Quaternion().setFromEuler(new Euler(...(o.r ?? [0, 0, 0]))),
    new Vector3(s[0], s[1], s[2]),
  );
  g.applyMatrix4(m);

  if (o.piso !== undefined) {
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) < o.piso) pos.setY(i, o.piso);
  }

  if (o.adentro) {
    for (let i = 0; i < pos.count; i += 3) {
      const x = pos.getX(i + 1), y = pos.getY(i + 1), z = pos.getZ(i + 1);
      pos.setXYZ(i + 1, pos.getX(i + 2), pos.getY(i + 2), pos.getZ(i + 2));
      pos.setXYZ(i + 2, x, y, z);
    }
    const uv = g.getAttribute("uv");
    if (uv) g.deleteAttribute("uv");
  }

  // Sin normales: el visor calcula una por cara (flat shading), así los vértices se comparten
  // entre caras y el archivo pesa mucho menos. Solo la pantalla, que lleva imagen, tiene normales.
  if (o.conUV) g.computeVertexNormals();

  // Color por vértice con una variación leve que depende de la posición: aspecto low poly
  // y los vértices compartidos tienen el mismo color.
  const base = new Color(o.color);
  const colores = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const k = 1 + ruido(pos.getX(i), pos.getY(i), pos.getZ(i), 9) * 2 * (o.variacion ?? 0.12);
    colores[i * 3] = base.r * k;
    colores[i * 3 + 1] = base.g * k;
    colores[i * 3 + 2] = base.b * k;
  }
  g.setAttribute("color", new BufferAttribute(colores, 3));
  return g;
}

// Un modelo: grupos de piezas que comparten material, más luces.
interface Luz { nombre: string; p: V3; color: string; intensidad: number; alcance: number }
interface MatLuz { color: string; fuerza: number }

class Modelo {
  grupos = new Map<string, { piezas: BufferGeometry[]; luz?: MatLuz }>();
  luces: Luz[] = [];

  add(grupo: string, geo: BufferGeometry, o: Opciones, luz?: MatLuz) {
    if (!this.grupos.has(grupo)) this.grupos.set(grupo, { piezas: [], luz });
    this.grupos.get(grupo)!.piezas.push(pieza(geo, o));
  }

  luz(l: Luz) {
    this.luces.push(l);
  }

  async guardar(nombre: string) {
    const doc = new Document();
    const buffer = doc.createBuffer();
    const escena = doc.createScene(nombre);
    const fuerza = doc.createExtension(KHRMaterialsEmissiveStrength);
    const luces = doc.createExtension(KHRLightsPunctual);

    const materialBase = doc.createMaterial("base").setBaseColorFactor([1, 1, 1, 1]).setRoughnessFactor(0.92).setMetallicFactor(0);

    for (const [grupo, { piezas, luz }] of this.grupos) {
      const geo = mergeGeometries(piezas);
      if (!geo) throw new Error(`No se pudo juntar ${grupo}`);
      let material: Material = materialBase;
      if (luz) {
        const c = new Color(luz.color);
        material = doc
          .createMaterial(grupo)
          .setBaseColorFactor([c.r, c.g, c.b, 1])
          .setEmissiveFactor([c.r, c.g, c.b])
          .setRoughnessFactor(0.6)
          .setMetallicFactor(0)
          .setExtension("KHR_materials_emissive_strength", fuerza.createEmissiveStrength().setEmissiveStrength(luz.fuerza));
      }
      const prim = doc.createPrimitive().setMaterial(material);
      const attrs: [string, string, "VEC2" | "VEC3"][] = [
        ["POSITION", "position", "VEC3"],
        ["NORMAL", "normal", "VEC3"],
        ["COLOR_0", "color", "VEC3"],
        ["TEXCOORD_0", "uv", "VEC2"],
      ];
      for (const [gl, three, tipo] of attrs) {
        const a = geo.getAttribute(three);
        if (!a) continue;
        prim.setAttribute(gl, doc.createAccessor().setType(tipo).setArray(new Float32Array(a.array)).setBuffer(buffer));
      }
      const mesh = doc.createMesh(grupo).addPrimitive(prim);
      escena.addChild(doc.createNode(grupo).setMesh(mesh));
    }

    for (const l of this.luces) {
      const c = new Color(l.color);
      const luz = luces.createLight(l.nombre).setType("point").setColor([c.r, c.g, c.b]).setIntensity(l.intensidad).setRange(l.alcance);
      const nodo: Node = doc.createNode(l.nombre).setTranslation(l.p).setExtension("KHR_lights_punctual", luz);
      escena.addChild(nodo);
    }

    await MeshoptEncoder.ready;
    await doc.transform(dedup(), weld(), prune({ keepAttributes: true }), quantize(), meshopt({ encoder: MeshoptEncoder, level: "high" }));

    const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
    const ruta = `${SALIDA}${nombre}.glb`;
    await io.write(ruta, doc);
    const tris = [...this.grupos.values()].reduce((n, g) => n + g.piezas.reduce((m, p) => m + p.getAttribute("position").count / 3, 0), 0);
    console.log(`${nombre}.glb  ${(statSync(ruta).size / 1024).toFixed(1)} KB  ${tris} triángulos  ${this.luces.length} luces`);
  }
}

// ---------- paleta ----------

const C = {
  roca: "#4a4750",
  rocaClara: "#6a6570",
  tierra: "#2c2a2a",
  pasto: "#25302c",
  camino: "#4a4038",
  pino: "#1f3836",
  pinoClaro: "#2a4a44",
  tronco: "#3b2a22",
  piedra: "#a39c92",
  ambar: "#ffb066",
  acento: "#ff7a2f",
  frio: "#9fd0ff",
  madera: "#8a6446",
  maderaOscura: "#5e4330",
  piso1: "#6b4a32",
  piso2: "#77553b",
  pared: "#3d3842",
  techo: "#29252b",
  oscuro: "#1c1c20",
  alfombra: "#5a2f2a",
  hoja: "#3f6b4a",
};

// Eje del túnel: sigue el camino de la cámara, un poco más arriba.
const muestras = curvaPosicion.getPoints(800);
const ejeTunel = new CatmullRomCurve3([
  ...muestras.filter((p, i) => i % 12 === 0 && p.z < 2 && p.z > -42).map((p) => new Vector3(p.x, p.y + 0.7, p.z)),
  new Vector3(0, 2.4, -46),
  new Vector3(0, 2.4, -49.6),
]);
const RADIO_TUNEL = 3.2;

// ---------- 1 · cueva: afuera, montaña y túnel ----------

function cueva() {
  const m = new Modelo();
  const rnd = azar(11);

  // Terreno: ondulado afuera, con lomas a los costados; plano donde va el camino.
  const t = new PlaneGeometry(170, 110, 56, 36);
  t.rotateX(-Math.PI / 2);
  t.translate(0, 0, 22);
  const tp = t.getAttribute("position") as BufferAttribute;
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), z = tp.getZ(i);
    let y = ruido(x, 0, z, 5) * 0.9;
    const lado = Math.min(1, Math.max(0, (Math.abs(x) - 22) / 45));
    y += lado * lado * 16;
    if (Math.abs(x) < 3 && z > 0) y = -0.04;
    if (z < 2 && Math.abs(x) < 8) y = Math.min(y, -0.3);
    tp.setY(i, y);
  }
  m.add("terreno", t, { color: C.pasto, variacion: 0.25 });

  // Camino de tierra hasta la boca.
  for (let z = 1; z < 30; z += 2) {
    m.add("terreno", new BoxGeometry(2.4, 0.05, 2.1), { color: C.camino, p: [ruido(z, 1, 1, 1) * 0.6, -0.01, z], r: [0, ruido(z, 2, 2, 2) * 0.3, 0], variacion: 0.3 });
  }

  // Túnel: un tubo rugoso visto desde adentro, con piso plano.
  const tubo = new TubeGeometry(ejeTunel, 90, RADIO_TUNEL, 9, false);
  m.add("roca", tubo, { color: C.roca, rugosidad: 0.7, adentro: true, piso: 0, variacion: 0.3 });

  // Montaña: rocas grandes que nunca se meten en el túnel.
  const libre = (x: number, y: number, z: number, r: number) => {
    let d = Infinity;
    for (const q of ejeTunel.getPoints(120)) d = Math.min(d, Math.hypot(q.x - x, q.y - y, q.z - z));
    return d > r + RADIO_TUNEL + 0.45;
  };
  const roca = (x: number, y: number, z: number, r: number, color = C.roca) => {
    if (!libre(x, y, z, r)) return false;
    m.add("roca", new IcosahedronGeometry(1, 1), { color, p: [x, y, z], s: [r, r * (0.8 + rnd() * 0.4), r], r: [rnd() * 3, rnd() * 3, rnd() * 3], rugosidad: 0.28, variacion: 0.25 });
    return true;
  };
  for (const q of ejeTunel.getPoints(14)) {
    for (const lado of [-1, 1]) {
      const r = 4 + rnd() * 3;
      roca(q.x + lado * (RADIO_TUNEL + r + 0.6 + rnd()), q.y + rnd() * 2, q.z, r);
    }
    const r = 4 + rnd() * 2.5;
    roca(q.x + (rnd() - 0.5) * 5, q.y + RADIO_TUNEL + r + 0.7 + rnd(), q.z, r);
  }
  // Frente de la cueva: un acantilado ancho con la boca en el medio.
  let puestas = 0;
  for (let i = 0; i < 400 && puestas < 46; i++) {
    const r = 1.6 + rnd() * 4.5;
    const x = (rnd() - 0.5) * 60;
    const y = rnd() * 9;
    const z = 0.8 - rnd() * 7;
    if (roca(x, y, z, r, rnd() < 0.3 ? C.rocaClara : C.roca)) puestas++;
  }

  // Pinos afuera.
  for (let i = 0, n = 0; i < 200 && n < 55; i++) {
    const x = (rnd() - 0.5) * 100;
    const z = 6 + rnd() * 60;
    if (Math.abs(x) < 7) continue;
    const s = 0.9 + rnd() * 1.1;
    const y = -0.2;
    m.add("terreno", new CylinderGeometry(0.12, 0.18, 1, 5), { color: C.tronco, p: [x, y + 0.5 * s, z], s });
    [1.25, 1, 0.72].forEach((rad, k) => {
      m.add("terreno", new ConeGeometry(rad, 1.5, 6), { color: k === 1 ? C.pinoClaro : C.pino, p: [x, y + (1.4 + k * 0.85) * s, z], s, r: [0, rnd() * 3, 0], variacion: 0.2 });
    });
    n++;
  }

  // Piedras sueltas.
  for (let i = 0; i < 40; i++) {
    const x = (rnd() - 0.5) * 70;
    const z = 3 + rnd() * 45;
    if (Math.abs(x) < 3.5) continue;
    const r = 0.3 + rnd() * 0.9;
    m.add("roca", new DodecahedronGeometry(1, 0), { color: C.rocaClara, p: [x, r * 0.4, z], s: [r, r * 0.7, r], r: [rnd(), rnd() * 3, rnd()], variacion: 0.2 });
  }

  // Cristales que brillan en las paredes del túnel.
  const cristales = [0.14, 0.27, 0.4, 0.53, 0.66, 0.8, 0.92];
  cristales.forEach((u, i) => {
    const c = ejeTunel.getPointAt(u);
    const tg = ejeTunel.getTangentAt(u);
    const costado = new Vector3(-tg.z, 0, tg.x).normalize().multiplyScalar(i % 2 ? 1 : -1);
    const base = c.clone().addScaledVector(costado, 2.2);
    const color = i === 3 ? C.frio : i % 2 ? C.ambar : C.acento;
    const grupo = `cristal-${color.slice(1)}`;
    for (let k = 0; k < 5; k++) {
      const h = 0.5 + rnd() * 0.9;
      m.add(
        grupo,
        new OctahedronGeometry(1, 0),
        { color, p: [base.x + (rnd() - 0.5) * 0.7, 0.15 + h * 0.4, base.z + (rnd() - 0.5) * 0.9], s: [0.14, h, 0.14], r: [(rnd() - 0.5) * 0.7, rnd() * 3, (rnd() - 0.5) * 0.7 + costado.x * -0.4], variacion: 0.1 },
        { color, fuerza: 3 },
      );
    }
    if (i % 2 === 0) m.luz({ nombre: `luz-cristal-${i}`, p: [base.x - costado.x * 0.6, 1.0, base.z], color, intensidad: 6, alcance: 11 });
  });

  return m.guardar("cueva");
}

// ---------- 2 · portal de luz y el pasillo que sigue ----------

function portal() {
  const m = new Modelo();
  const rnd = azar(23);
  const Z = -50;
  const CY = 2.6;

  // Pared de bloques con el hueco del portal.
  for (let x = -11; x <= 11; x += 1.25) {
    for (let y = 0.5; y <= 11; y += 1.1) {
      const fila = Math.round(y / 1.1) % 2 ? 0.6 : 0;
      const bx = x + fila;
      if (Math.hypot(bx, y - CY) < 3.35) continue;
      m.add("roca", new BoxGeometry(1.2, 1.05, 1.2), { color: rnd() < 0.2 ? C.rocaClara : C.roca, p: [bx, y, Z - 0.2 + rnd() * 0.3], r: [0, 0, (rnd() - 0.5) * 0.1], rugosidad: 0.12, variacion: 0.25 });
    }
  }

  // Arco de piedra clara.
  const N = 18;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const y = CY + Math.sin(a) * 2.85;
    if (y < 0.2) continue;
    m.add("piedra", new BoxGeometry(1.05, 0.7, 1.1), { color: C.piedra, p: [Math.cos(a) * 2.85, y, Z], r: [0, 0, a + Math.PI / 2], rugosidad: 0.06, variacion: 0.15 });
  }
  // Borde que brilla.
  m.add("borde", new TorusGeometry(2.42, 0.07, 6, 40), { color: C.ambar, p: [0, CY, Z + 0.1] }, { color: C.ambar, fuerza: 6 });
  // Escalón.
  m.add("piedra", new BoxGeometry(5, 0.25, 1.8), { color: C.piedra, p: [0, 0.12, Z + 0.4], variacion: 0.1 });

  // Pasillo del otro lado, hasta la puerta del estudio.
  const pasillo = new CatmullRomCurve3([new Vector3(0, 2.3, Z - 0.3), new Vector3(0, 2.3, -57), new Vector3(0, 2.3, -63.4)]);
  m.add("roca", new TubeGeometry(pasillo, 14, 3, 9, false), { color: C.roca, rugosidad: 0.5, adentro: true, piso: 0, variacion: 0.3 });

  m.luz({ nombre: "luz-portal-frente", p: [0, CY, Z + 2.5], color: C.ambar, intensidad: 40, alcance: 22 });
  m.luz({ nombre: "luz-portal-atras", p: [0, CY, Z - 3], color: "#ffd6a8", intensidad: 22, alcance: 16 });
  return m.guardar("portal");
}

// El estudio ya no se genera acá: se arma en src/recorrido/Estudio.tsx con recursos de Poly Haven (npm run recursos).

mkdirSync(SALIDA, { recursive: true });
await cueva();
await portal();
