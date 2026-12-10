// Baja los recursos libres del recorrido 3D y los prepara para la web:
// - Modelos low poly de Poly Pizza (Quaternius, Kenney y otros; CC0 o CC-BY 3.0).
// - Texturas y entornos HDRI de Poly Haven (CC0).
// Correr con: npm run recursos
//
// - Modelos: glTF a 1K → texturas WebP (1K, o 2K en lo que se ve de cerca), geometría con meshopt.
// - Texturas sueltas: color, normal (OpenGL) y rugosidad en WebP.
// - HDRI: se baja a 1K y se reduce a 256 × 128 (alcanza para iluminar y reflejar; pesa ~130 KB).
// - Escribe CREDITOS.md en la raíz del repo con autor, licencia y link de cada recurso.
//
// Lo bajado queda en scripts/.cache (no va al repo).

import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, getBounds, meshopt, prune, simplify, textureCompress, weld } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";
import { FloatType } from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";

const raiz = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const CACHE = raiz("./.cache/");
const PUBLICO = raiz("../public/");
const CREDITOS = raiz("../../CREDITOS.md");
const API = "https://api.polyhaven.com";
const CABECERA = { "User-Agent": "portafolio-recursos/1.0" };

// ---------- lista de recursos ----------

type Uso = "estudio" | "cueva" | "portal";

/** Modelos de Poly Haven (fotoescaneados). Hoy no se usa ninguno: el recorrido es low poly. */
const MODELOS: { id: string; uso: Uso; tam: number; simplificar?: number; error?: number }[] = [];

/** Modelos low poly de Poly Pizza: `id` es el de la URL poly.pizza/m/<id>; `archivo` el nombre con que se guarda. */
const POLY: { id: string; archivo: string; uso: Uso }[] = [
  { id: "V86Go2rlnq", archivo: "escritorio", uso: "estudio" },
  { id: "UfKvrZBK6C", archivo: "silla", uso: "estudio" },
  { id: "dxt7dETAy9", archivo: "libros", uso: "estudio" },
  { id: "pkmHvN1O2V", archivo: "monstera", uso: "estudio" },
  { id: "bfLOqIV5uP", archivo: "planta", uso: "estudio" },
  { id: "VtJh4Irl4w", archivo: "sansevieria", uso: "estudio" },
  { id: "GJ3Bm5FDE4", archivo: "plantita", uso: "estudio" },
  { id: "8LiDIfXVLi", archivo: "lampara-pie", uso: "estudio" },
  { id: "sRNcgQFbLB", archivo: "colgante", uso: "estudio" },
  { id: "uJDWrSJGVH", archivo: "lampara-escritorio", uso: "estudio" },
  { id: "7H5qKjuxVY", archivo: "alfombra", uso: "estudio" },
  { id: "nMZz79A5ru", archivo: "puf", uso: "estudio" },
  { id: "PSsWSIAYIL", archivo: "auriculares", uso: "estudio" },
  { id: "WzWPKHFMkL", archivo: "cristal-grande", uso: "cueva" },
  { id: "dxCmHfpqc5", archivo: "cristal-medio", uso: "cueva" },
  { id: "3saqXqoOti", archivo: "cristal-alto", uso: "cueva" },
  { id: "ZSQ65S4lEu", archivo: "farol", uso: "cueva" },
  { id: "jqcanvH7D6", archivo: "helecho", uso: "cueva" },
  { id: "RtLRqYjfMs", archivo: "roca", uso: "cueva" },
  { id: "3SiwWmWJ2WW", archivo: "enredadera", uso: "portal" },
];

/** Texturas para superficies grandes (piso, paredes). */
const TEXTURAS: { id: string; uso: Uso; tam: number }[] = [
  { id: "painted_plaster_wall", uso: "estudio", tam: 1024 },
  { id: "laminate_floor_02", uso: "estudio", tam: 1024 },
];

const HDRIS: { id: string; uso: Uso }[] = [{ id: "studio_small_09", uso: "estudio" }];

// ---------- utilidades ----------

async function json(ruta: string) {
  const r = await fetch(API + ruta, { headers: CABECERA });
  if (!r.ok) throw new Error(`${ruta}: ${r.status}`);
  return r.json();
}

async function bajar(url: string, destino: string) {
  if (existsSync(destino)) return destino;
  mkdirSync(dirname(destino), { recursive: true });
  const r = await fetch(url, { headers: CABECERA });
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  writeFileSync(destino, Buffer.from(await r.arrayBuffer()));
  return destino;
}

const kb = (ruta: string) => `${(statSync(ruta).size / 1024).toFixed(0)} KB`;

const creditos: { nombre: string; link: string; tipo: string; autores: string[]; licencia: string; uso: Uso }[] = [];

const CC0 = "[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)";
const CCBY = "[CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/)";

async function anotar(id: string, tipo: string, uso: Uso) {
  const info = await json(`/info/${id}`);
  creditos.push({ nombre: info.name, link: `https://polyhaven.com/a/${id}`, tipo, autores: Object.keys(info.authors ?? {}), licencia: CC0, uso });
}

// ---------- modelos ----------

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });

async function modelo({ id, uso, tam, simplificar, error }: (typeof MODELOS)[number]) {
  const archivos = await json(`/files/${id}`);
  const gltf = archivos.gltf["1k"].gltf;
  const carpeta = join(CACHE, id);
  const principal = await bajar(gltf.url, join(carpeta, `${id}.gltf`));
  for (const [ruta, extra] of Object.entries(gltf.include as Record<string, { url: string }>)) {
    await bajar(extra.url, join(carpeta, ruta));
  }

  const doc = await io.read(principal);
  await MeshoptEncoder.ready;
  await MeshoptSimplifier.ready;
  await doc.transform(
    dedup(),
    prune(),
    weld(),
    ...(simplificar ? [simplify({ simplifier: MeshoptSimplifier, ratio: simplificar, error: error ?? 0.01 })] : []),
    textureCompress({ encoder: sharp, targetFormat: "webp", resize: [tam, tam], quality: 82 }),
    meshopt({ encoder: MeshoptEncoder, level: "high" }),
  );
  const salida = join(PUBLICO, "modelos", uso, `${id}.glb`);
  mkdirSync(dirname(salida), { recursive: true });
  await io.write(salida, doc);

  const caja = getBounds(doc.getRoot().getDefaultScene() ?? doc.getRoot().listScenes()[0]);
  const medida = caja.max.map((v, i) => (v - caja.min[i]).toFixed(2)).join(" × ");
  console.log(`modelo  ${uso}/${id}.glb  ${kb(salida)}  medida ${medida}  mínimo y ${caja.min[1].toFixed(2)}`);
  await anotar(id, "Modelo", uso);
}

// ---------- modelos de Poly Pizza ----------

const decodificar = (t: string) => t.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"');

async function poly({ id, archivo, uso }: (typeof POLY)[number]) {
  const link = `https://poly.pizza/m/${id}`;
  const pagina = join(CACHE, "poly", `${id}.html`);
  await bajar(link, pagina);
  const html = readFileSync(pagina, "utf8");
  const glb = html.match(/https:\/\/static\.poly\.pizza\/[^"]+\.glb/)?.[0];
  const titulo = html.match(/property="og:title" content="([^"]*)"/)?.[1];
  if (!glb || !titulo) throw new Error(`${link}: no encontré el modelo`);
  const [nombre, autor] = decodificar(titulo).split(" - Free Model By ");
  // La primera licencia que aparece es la del modelo (más abajo la página lista otros modelos).
  const licencia = html.match(/CC-BY 3\.0|Public Domain|CC0/)?.[0] === "CC-BY 3.0" ? CCBY : CC0;

  const local = await bajar(glb, join(CACHE, "poly", `${id}.glb`));
  const doc = await io.read(local);
  await MeshoptEncoder.ready;
  await doc.transform(
    dedup(),
    prune(),
    weld(),
    textureCompress({ encoder: sharp, targetFormat: "webp", resize: [512, 512], quality: 82 }),
    meshopt({ encoder: MeshoptEncoder, level: "high" }),
  );
  const salida = join(PUBLICO, "modelos", uso, `${archivo}.glb`);
  mkdirSync(dirname(salida), { recursive: true });
  await io.write(salida, doc);
  const caja = getBounds(doc.getRoot().getDefaultScene() ?? doc.getRoot().listScenes()[0]);
  const medida = caja.max.map((v, i) => (v - caja.min[i]).toFixed(2)).join(" × ");
  console.log(`modelo  ${uso}/${archivo}.glb  ${kb(salida)}  medida ${medida}  mínimo y ${caja.min[1].toFixed(2)}`);
  creditos.push({ nombre, link, tipo: "Modelo", autores: [autor], licencia, uso });
}

// ---------- texturas ----------

async function textura({ id, uso, tam }: (typeof TEXTURAS)[number]) {
  const archivos = await json(`/files/${id}`);
  const mapas: [string, string, number][] = [
    ["Diffuse", "color", 80],
    ["nor_gl", "normal", 75],
    ["Rough", "rugosidad", 80],
  ];
  for (const [clave, nombre, calidad] of mapas) {
    const fuente = archivos[clave]?.["1k"]?.jpg ?? archivos[clave]?.["1k"]?.png;
    if (!fuente) throw new Error(`${id} no tiene ${clave}`);
    const local = await bajar(fuente.url, join(CACHE, id, `${nombre}.${fuente.url.split(".").pop()}`));
    const salida = join(PUBLICO, "texturas", `${id}-${nombre}.webp`);
    mkdirSync(dirname(salida), { recursive: true });
    await sharp(local).resize(tam, tam, { fit: "inside" }).webp({ quality: calidad }).toFile(salida);
    console.log(`textura texturas/${id}-${nombre}.webp  ${kb(salida)}`);
  }
  await anotar(id, "Textura", uso);
}

// ---------- HDRI ----------

/** Lee un .hdr, lo achica a 256 × 128 promediando y lo guarda como RGBE sin comprimir. */
async function hdri({ id, uso }: (typeof HDRIS)[number]) {
  const archivos = await json(`/files/${id}`);
  const local = await bajar(archivos.hdri["1k"].hdr.url, join(CACHE, id, `${id}_1k.hdr`));
  const fuente = readFileSync(local);
  const lector = new HDRLoader().setDataType(FloatType);
  const img = lector.parse(fuente.buffer.slice(fuente.byteOffset, fuente.byteOffset + fuente.byteLength)) as {
    width: number;
    height: number;
    data: Float32Array;
  };
  const W = 256, H = 128;
  const fx = img.width / W, fy = img.height / H;
  const pixeles = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let r = 0, g = 0, b = 0, n = 0;
      for (let sy = Math.floor(y * fy); sy < Math.floor((y + 1) * fy); sy++) {
        for (let sx = Math.floor(x * fx); sx < Math.floor((x + 1) * fx); sx++) {
          const i = (sy * img.width + sx) * 4;
          r += img.data[i];
          g += img.data[i + 1];
          b += img.data[i + 2];
          n++;
        }
      }
      r /= n; g /= n; b /= n;
      // RGBE: mantisa común con exponente compartido.
      const o = (y * W + x) * 4;
      const m = Math.max(r, g, b);
      if (m < 1e-32) continue;
      const e = Math.ceil(Math.log2(m) + 1e-9);
      const f = 256 / 2 ** e;
      pixeles[o] = Math.min(255, Math.floor(r * f));
      pixeles[o + 1] = Math.min(255, Math.floor(g * f));
      pixeles[o + 2] = Math.min(255, Math.floor(b * f));
      pixeles[o + 3] = e + 128;
    }
  }
  // Un renglón que empieza con 2,2 se lee como comprimido: se evita tocando un valor mínimo.
  for (let y = 0; y < H; y++) {
    const o = y * W * 4;
    if (pixeles[o] === 2 && pixeles[o + 1] === 2) pixeles[o + 1] = 3;
  }
  const cabecera = Buffer.from(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${H} +X ${W}\n`, "ascii");
  const salida = join(PUBLICO, "entornos", `${id}.hdr`);
  mkdirSync(dirname(salida), { recursive: true });
  writeFileSync(salida, Buffer.concat([cabecera, pixeles]));
  console.log(`hdri    entornos/${id}.hdr  ${kb(salida)}`);
  await anotar(id, "HDRI", uso);
}

// ---------- créditos ----------

function escribirCreditos() {
  const titulos: Record<Uso, string> = { estudio: "Estudio", cueva: "Cueva", portal: "Portal" };
  const lineas = [
    "# Créditos de los recursos 3D",
    "",
    "Todos los recursos del recorrido 3D tienen licencia libre:",
    "",
    "- **CC0 1.0** (dominio público): se pueden usar, modificar y publicar sin pedir permiso ni pagar. Igual se nombra a quienes los hicieron.",
    "- **CC-BY 3.0**: se pueden usar y modificar nombrando al autor, como se hace acá.",
    "",
    "Los modelos low poly vienen de [Poly Pizza](https://poly.pizza) y las texturas y entornos de [Poly Haven](https://polyhaven.com).",
    "Se bajan y convierten con `npm run recursos` (scripts/recursos.ts), que también escribe este archivo.",
    "El monitor, el teclado, el mouse, las bibliotecas, los cuadros y las tiras de luz del estudio están hechos en código.",
    "",
  ];
  for (const uso of Object.keys(titulos) as Uso[]) {
    const lista = creditos.filter((c) => c.uso === uso);
    if (!lista.length) continue;
    lineas.push(`## ${titulos[uso]}`, "", "| Recurso | Tipo | Autor | Licencia |", "|---|---|---|---|");
    for (const c of lista) lineas.push(`| [${c.nombre}](${c.link}) | ${c.tipo} | ${c.autores.join(", ")} | ${c.licencia} |`);
    lineas.push("");
  }
  writeFileSync(CREDITOS, lineas.join("\n"));
  console.log("créditos CREDITOS.md");
}

mkdirSync(CACHE, { recursive: true });
for (const m of MODELOS) await modelo(m);
for (const m of POLY) await poly(m);
for (const t of TEXTURAS) await textura(t);
for (const h of HDRIS) await hdri(h);
escribirCreditos();
