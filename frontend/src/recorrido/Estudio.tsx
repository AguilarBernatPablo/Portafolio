import { useEffect, useMemo } from "react";
import { useLoader, useThree } from "@react-three/fiber";
import {
  BoxGeometry,
  AdditiveBlending,
  BufferAttribute,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  EquirectangularReflectionMapping,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PMREMGenerator,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type Material,
  type Texture,
} from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { conMeshopt } from "./cargar";
import PisoReflejante from "./PisoReflejante";
import { images } from "../data";

// Estudio low poly con luz de noche: muebles de Quaternius, Kenney y otros autores de Poly Pizza
// (CC0 / CC-BY, ver CREDITOS.md), tiras LED violetas, lámparas cálidas y piso que refleja.
// Los modelos se bajan y convierten con `npm run recursos`.

const OZ = -72; // el cuarto se arma en coordenadas propias y se corre a su lugar en el camino
const RUTA = "/modelos/estudio/";
const MUEBLES = {
  escritorio: `${RUTA}escritorio.glb`,
  silla: `${RUTA}silla.glb`,
  libros: `${RUTA}libros.glb`,
  monstera: `${RUTA}monstera.glb`,
  planta: `${RUTA}planta.glb`,
  sansevieria: `${RUTA}sansevieria.glb`,
  plantita: `${RUTA}plantita.glb`,
  lamparaPie: `${RUTA}lampara-pie.glb`,
  colgante: `${RUTA}colgante.glb`,
  lamparaEscritorio: `${RUTA}lampara-escritorio.glb`,
  alfombra: `${RUTA}alfombra.glb`,
  puf: `${RUTA}puf.glb`,
  auriculares: `${RUTA}auriculares.glb`,
};
// Fotos de los cuadros: las mismas del sitio (data.ts), nada inventado.
const CUADROS = [images.atardecer.src, images.levoPromo.src];
const RUTAS = Object.values(MUEBLES);
const TEXTURAS = ["painted_plaster_wall", "laminate_floor_02"].flatMap((id) =>
  ["color", "normal", "rugosidad"].map((m) => `/texturas/${id}-${m}.webp`),
);
const HDRI = "/entornos/studio_small_09.hdr";

// Piso: el laminado mide 1.6 m por repetición; el reflejo usa la misma cuenta para la rugosidad.
const PISO = { ancho: 9, largo: 19, metros: 1.6 };
const PISO_POSICION: [number, number, number] = [0, 0.003, -0.5 + -72];
const PISO_REPETIR: [number, number] = [PISO.ancho / PISO.metros, PISO.largo / PISO.metros];

/** Altura de la tapa del escritorio: el cuarto es un poco más grande que uno real para que la cámara pase cómoda. */
const TAPA = 0.956;
/** El escritorio mide 0.92 de alto: se estira a lo ancho y se ajusta a la altura de la tapa. */
const ESCRITORIO: [number, number, number] = [1.25, TAPA / 0.92, 1.05];

/** Recalcula las UV de una caja para que la textura mida `metros` en el mundo, sin estirarse por cara. */
function uvEnMetros(geo: BoxGeometry, metros: number) {
  const { width: w, height: h, depth: d } = geo.parameters;
  const caras: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  const uv = geo.getAttribute("uv") as BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    const [a, b] = caras[Math.floor(i / 4)];
    uv.setXY(i, (uv.getX(i) * a) / metros, (uv.getY(i) * b) / metros);
  }
  return geo;
}

function Caja({ s, p, material, metros = 2.5, sombra = true }: { s: [number, number, number]; p: [number, number, number]; material: Material; metros?: number; sombra?: boolean }) {
  const geo = useMemo(() => uvEnMetros(new BoxGeometry(...s), metros), [s, metros]);
  return <mesh geometry={geo} material={material} position={[p[0], p[1], p[2] + OZ]} receiveShadow castShadow={sombra} />;
}

/** Clona la escena de un glTF con sombras y el entorno del estudio. `tinte` multiplica el color (oscurece sin perder los detalles). */
function usarMueble(gltf: GLTF, entorno: Texture, intensidad = 0.35, tinte?: string) {
  return useMemo(() => {
    const g = gltf.scene.clone(true);
    g.traverse((o) => {
      if (o instanceof Mesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        let m = o.material as MeshStandardMaterial;
        if (tinte && m.isMeshStandardMaterial) {
          m = m.clone();
          m.color.multiply(new Color(tinte));
          o.material = m;
        }
        if (m.isMeshStandardMaterial) {
          m.envMap = entorno;
          m.envMapIntensity = intensidad;
        }
      }
    });
    return g;
  }, [gltf, entorno, intensidad, tinte]);
}

type Escala = number | [number, number, number];

function Mueble({ gltf, entorno, p, r = 0, s = 1, reflejo, tinte }: { gltf: GLTF; entorno: Texture; p: [number, number, number]; r?: number; s?: Escala; reflejo?: number; tinte?: string }) {
  const objeto = usarMueble(gltf, entorno, reflejo, tinte);
  return <primitive object={objeto} position={[p[0], p[1], p[2] + OZ]} rotation={[0, r, 0]} scale={s} />;
}

/** Monitor hecho en código: plástico mate, pie de aluminio y la pantalla con los proyectos. */
function Monitor({ pantalla, plastico, aluminio }: { pantalla: Material; plastico: Material; aluminio: Material }) {
  const geos = useMemo(
    () => ({
      marco: new RoundedBoxGeometry(1.32, 0.82, 0.045, 4, 0.018),
      cuello: new RoundedBoxGeometry(0.09, 0.36, 0.035, 3, 0.012),
      base: new RoundedBoxGeometry(0.42, 0.018, 0.24, 3, 0.008),
    }),
    [],
  );
  const z = -8.34 + OZ;
  return (
    <group>
      <mesh geometry={geos.marco} material={plastico} position={[0, 1.33, z]} castShadow receiveShadow />
      <mesh geometry={geos.cuello} material={aluminio} position={[0, 1.0, z - 0.06]} castShadow />
      <mesh geometry={geos.base} material={aluminio} position={[0, TAPA + 0.009, z - 0.02]} castShadow receiveShadow />
      {/* Pantalla: la busca Escena por nombre para el acercamiento final. */}
      <mesh name="pantalla" material={pantalla} position={[0, 1.33, -8.31 + OZ]}>
        <planeGeometry args={[1.2, 0.75]} />
      </mesh>
    </group>
  );
}

/** Degradé radial para el resplandor detrás del monitor. */
function texturaRadial() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  d.addColorStop(0, "rgba(255,255,255,1)");
  d.addColorStop(0.4, "rgba(255,255,255,0.5)");
  d.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = d;
  g.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
}

/** Luz violeta detrás del monitor, sobre la pared, como una tira LED pegada atrás de la pantalla. */
function BrilloMonitor() {
  const material = useMemo(
    () => new MeshBasicMaterial({ map: texturaRadial(), color: new Color("#6a1fff").multiplyScalar(1.6), transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false }),
    [],
  );
  return (
    <>
      <mesh material={material} position={[0, 1.4, -9.885 + OZ]}>
        <planeGeometry args={[3.4, 2.2]} />
      </mesh>
      <pointLight position={[0, 1.35, -8.6 + OZ]} intensity={1.6} distance={2.6} color="#8f4dff" />
    </>
  );
}

/** Teclado con teclas, mouse y taza: objetos chicos hechos en código. */
function Perifericos({ plastico, teclas, ceramica, luz }: { plastico: Material; teclas: Material; ceramica: Material; luz: Material }) {
  const { cuerpo, tecla, mouse, taza } = useMemo(
    () => ({
      cuerpo: new RoundedBoxGeometry(0.78, 0.025, 0.25, 3, 0.008),
      tecla: new RoundedBoxGeometry(0.038, 0.012, 0.038, 2, 0.005),
      mouse: new RoundedBoxGeometry(0.065, 0.03, 0.11, 4, 0.03),
      taza: new CylinderGeometry(0.048, 0.042, 0.11, 24),
    }),
    [],
  );
  const filas = [14, 14, 13, 12, 8];
  const y = TAPA + 0.013;
  return (
    <group position={[-0.05, 0, -7.82 + OZ]}>
      <mesh geometry={cuerpo} material={plastico} position={[0, y, 0]} castShadow receiveShadow />
      {filas.flatMap((n, f) =>
        Array.from({ length: n }, (_, k) => (
          <mesh key={`${f}-${k}`} geometry={tecla} material={teclas} position={[(k - (n - 1) / 2) * 0.047, y + 0.016, (f - 2) * 0.046]} castShadow />
        )),
      )}
      {/* Luz violeta que se escapa por debajo del teclado */}
      <mesh material={luz} position={[0, y - 0.011, 0]}>
        <boxGeometry args={[0.8, 0.004, 0.27]} />
      </mesh>
      <mesh geometry={mouse} material={plastico} position={[0.6, y + 0.002, 0.02]} castShadow />
      <mesh geometry={taza} material={ceramica} position={[-0.72, TAPA + 0.055, -0.04]} castShadow />
    </group>
  );
}

const VIOLETA = "#7f3dff";

/** Degradé vertical (opaco abajo, transparente arriba) para simular la luz que tira una tira LED sobre la pared. */
function texturaDegrade() {
  const c = document.createElement("canvas");
  c.width = 2;
  c.height = 128;
  const g = c.getContext("2d")!;
  const d = g.createLinearGradient(0, 128, 0, 0);
  d.addColorStop(0, "rgba(255,255,255,1)");
  d.addColorStop(0.12, "rgba(255,255,255,0.55)");
  d.addColorStop(0.45, "rgba(255,255,255,0.12)");
  d.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = d;
  g.fillRect(0, 0, 2, 128);
  return new CanvasTexture(c);
}

/**
 * Luz LED violeta en el borde del techo y en los zócalos, como en la referencia.
 * Las tiras son emisivas (el resplandor las hace brillar) y el baño de luz sobre la pared es un degradé
 * aditivo: se ve igual que una luz real sobre la pared y no suma luces a la escena (que encarecen todo).
 */
function Led({ liviano }: { liviano: boolean }) {
  const { tira, banio } = useMemo(() => {
    const t = texturaDegrade();
    return {
      tira: new MeshBasicMaterial({ color: new Color(VIOLETA).multiplyScalar(7), toneMapped: false }),
      banio: new MeshBasicMaterial({ map: t, color: new Color("#6a1fff").multiplyScalar(1.05), transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false, side: DoubleSide }),
    };
  }, []);
  // Paredes: [centro x, centro z, largo, giro] (el degradé mira hacia adentro del cuarto)
  const paredes: [number, number, number, number][] = [
    [-4.39, -0.5, 19, Math.PI / 2],
    [4.39, -0.5, 19, -Math.PI / 2],
    [0, -9.89, 9, 0],
  ];
  return (
    <group>
      {paredes.map(([x, z, largo, giro], i) => (
        <group key={i} position={[x, 0, z + OZ]} rotation={[0, giro, 0]}>
          {/* Tira del techo y su luz hacia abajo */}
          <mesh material={tira} position={[0, 3.27, 0.02]}>
            <boxGeometry args={[largo, 0.025, 0.025]} />
          </mesh>
          <mesh material={banio} position={[0, 2.75, 0.012]} rotation={[0, 0, Math.PI]}>
            <planeGeometry args={[largo, 1.1]} />
          </mesh>
          {/* La misma luz rebota en el techo, cerca de la pared */}
          <mesh material={banio} position={[0, 3.293, 0.6]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[largo, 1.2]} />
          </mesh>
          {/* Tira del zócalo y su luz hacia arriba */}
          <mesh material={tira} position={[0, 0.15, 0.035]}>
            <boxGeometry args={[largo, 0.018, 0.018]} />
          </mesh>
          <mesh material={banio} position={[0, 0.55, 0.012]}>
            <planeGeometry args={[largo, 0.8]} />
          </mesh>
          {/* Luz de área de la tira del techo: tiñe de violeta el piso y los muebles cercanos */}
          {!liviano && <rectAreaLight args={[VIOLETA, 2.2, largo, 0.25]} position={[0, 3.2, 0.25]} rotation={[-Math.PI / 2 - 0.5, 0, 0]} />}
        </group>
      ))}
    </group>
  );
}

/** Luces empotradas en el techo: discos que brillan (sin luz real, la luz la dan las lámparas). */
function Empotradas() {
  const material = useMemo(() => new MeshBasicMaterial({ color: new Color("#fff1dc").multiplyScalar(3), toneMapped: false }), []);
  const puntos: [number, number][] = [];
  for (const z of [6, 2, -2, -6]) for (const x of [-3.2, 3.2]) puntos.push([x, z]);
  return (
    <group>
      {puntos.map(([x, z]) => (
        <mesh key={`${x}${z}`} material={material} position={[x, 3.296, z + OZ]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.07, 24]} />
        </mesh>
      ))}
    </group>
  );
}

/** Cartel de neón con el nombre de Levo (proyecto real del portafolio) en la pared derecha. */
function Neon() {
  const material = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const g = c.getContext("2d")!;
    g.font = '600 150px "Geist Variable", system-ui, sans-serif';
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.shadowColor = "rgba(160,110,255,1)";
    g.shadowBlur = 28;
    g.lineWidth = 7;
    g.strokeStyle = "#ffffff";
    g.strokeText("LEVO", 256, 132);
    g.shadowBlur = 0;
    g.strokeText("LEVO", 256, 132);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    return new MeshBasicMaterial({ map: t, color: new Color("#b48cff").multiplyScalar(2.6), transparent: true, depthWrite: false, toneMapped: false });
  }, []);
  return (
    <mesh material={material} position={[4.38, 2.1, -6.6 + OZ]} rotation={[0, -Math.PI / 2, 0]}>
      <planeGeometry args={[1.3, 0.65]} />
    </mesh>
  );
}

/**
 * Biblioteca negra con fondo violeta encendido, como en la referencia: hecha en código (cajas) porque
 * ningún modelo libre tenía ese estilo. Mide 1 m de ancho, 0.4 de fondo y 2.2 de alto; mira hacia -x.
 */
const ESTANTES = [0.06, 0.5, 0.94, 1.38, 1.82];
function Biblioteca({ z, marco, fondo, tira }: { z: number; marco: Material; fondo: Material; tira: Material }) {
  const x = 4.18;
  return (
    <group>
      <Caja s={[0.4, 2.2, 0.04]} p={[x, 1.1, z - 0.48]} material={marco} metros={1} />
      <Caja s={[0.4, 2.2, 0.04]} p={[x, 1.1, z + 0.48]} material={marco} metros={1} />
      <Caja s={[0.4, 0.04, 1]} p={[x, 2.18, z]} material={marco} metros={1} />
      {ESTANTES.map((y) => (
        <group key={y}>
          <Caja s={[0.4, 0.035, 0.92]} p={[x, y, z]} material={marco} metros={1} />
          {/* Tira LED escondida bajo el borde del estante de arriba */}
          {y > 0.1 && (
            <mesh material={tira} position={[x - 0.17, y - 0.022, z + OZ]}>
              <boxGeometry args={[0.012, 0.008, 0.9]} />
            </mesh>
          )}
        </group>
      ))}
      {/* Fondo que brilla */}
      <mesh material={fondo} position={[x + 0.19, 1.1, z + OZ]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[0.92, 2.15]} />
      </mesh>
    </group>
  );
}

export default function Estudio({ pantalla, liviano }: { pantalla: Material; liviano: boolean }) {
  const gl = useThree((s) => s.gl);
  const gltfs = useLoader(GLTFLoader, RUTAS, conMeshopt) as GLTF[];
  const mapas = useLoader(TextureLoader, TEXTURAS);
  const hdr = useLoader(HDRLoader, HDRI);
  const fotos = useLoader(TextureLoader, CUADROS);
  const m = Object.fromEntries(Object.keys(MUEBLES).map((k, i) => [k, gltfs[i]])) as Record<keyof typeof MUEBLES, GLTF>;

  // Entorno: el HDRI prefiltrado para reflejos e iluminación difusa de los materiales del estudio.
  // Se aplica material por material (no a toda la escena) para no iluminar la cueva con luz de interior.
  const entorno = useMemo(() => {
    hdr.mapping = EquirectangularReflectionMapping;
    const pmrem = new PMREMGenerator(gl);
    const t = pmrem.fromEquirectangular(hdr).texture;
    pmrem.dispose();
    return t;
  }, [gl, hdr]);
  useEffect(() => () => entorno.dispose(), [entorno]);

  const mat = useMemo(() => {
    const [parC, parN, parR, lamC, lamN, lamR] = mapas;
    for (const t of mapas) {
      t.wrapS = t.wrapT = RepeatWrapping;
      t.anisotropy = liviano ? 2 : 8;
    }
    parC.colorSpace = lamC.colorSpace = SRGBColorSpace;
    const base = { envMap: entorno, envMapIntensity: 0.35 };
    return {
      piso: new MeshStandardMaterial({ ...base, envMapIntensity: 0.08, map: lamC, normalMap: lamN, roughnessMap: lamR, roughness: 0.9, color: "#7d5a42" }),
      pared: new MeshStandardMaterial({ ...base, envMapIntensity: 0.2, map: parC, normalMap: parN, roughnessMap: parR, color: "#b3a7b4" }),
      techo: new MeshStandardMaterial({ ...base, envMapIntensity: 0.25, color: "#3d3344", roughness: 0.95 }),
      oscuro: new MeshStandardMaterial({ ...base, color: "#1c1820", roughness: 0.7 }),
      plastico: new MeshStandardMaterial({ ...base, color: "#141418", roughness: 0.42 }),
      teclas: new MeshStandardMaterial({ ...base, color: "#202026", roughness: 0.6, emissive: new Color(VIOLETA), emissiveIntensity: 0.12 }),
      aluminio: new MeshStandardMaterial({ ...base, color: "#9a9ca3", roughness: 0.32, metalness: 1, envMapIntensity: 1 }),
      ceramica: new MeshStandardMaterial({ ...base, color: "#ece6f2", roughness: 0.3, envMapIntensity: 0.8 }),
      noche: new MeshStandardMaterial({ color: "#1d2c4c", emissive: new Color("#1a2450"), emissiveIntensity: 1.1, roughness: 0.1, side: DoubleSide }),
      fondoEstante: new MeshBasicMaterial({ color: new Color(VIOLETA).multiplyScalar(1.5), toneMapped: false }),
      ledEstante: new MeshBasicMaterial({ color: new Color(VIOLETA).multiplyScalar(1.6), toneMapped: false, side: DoubleSide }),
      calido: new MeshBasicMaterial({ color: new Color("#ffcf96").multiplyScalar(2.4), toneMapped: false }),
      paspartu: new MeshStandardMaterial({ ...base, color: "#e8e1d6", roughness: 0.95 }),
      fotos: fotos.map((t) => {
        t.colorSpace = SRGBColorSpace;
        t.anisotropy = liviano ? 2 : 8;
        return new MeshStandardMaterial({ ...base, map: t, roughness: 0.55, envMapIntensity: 0.25 });
      }),
    };
  }, [mapas, fotos, entorno, liviano]);

  // Tiras LED del techo: RectAreaLight (luz de área real, solo con materiales estándar) en la versión completa.
  useMemo(() => RectAreaLightUniformsLib.init(), []);

  return (
    <group>
      {/* Cuarto: x de -4.5 a 4.5, z de 9 a -10, 3.3 de alto (la pared de la puerta sube hasta el pasillo). */}
      <Caja s={[PISO.ancho, 0.1, PISO.largo]} p={[0, -0.05, -0.5]} material={mat.piso} metros={PISO.metros} sombra={false} />
      {!liviano && <PisoReflejante ancho={PISO.ancho} largo={PISO.largo} posicion={PISO_POSICION} rugosidad={mapas[5]} repetir={PISO_REPETIR} zona={[-200, -56]} />}
      <Caja s={[9, 0.1, 19]} p={[0, 3.35, -0.5]} material={mat.techo} sombra={false} />
      <Caja s={[0.2, 3.3, 19]} p={[-4.5, 1.65, -0.5]} material={mat.pared} sombra={false} />
      <Caja s={[0.2, 3.3, 19]} p={[4.5, 1.65, -0.5]} material={mat.pared} sombra={false} />
      <Caja s={[9, 3.3, 0.2]} p={[0, 1.65, -10]} material={mat.pared} sombra={false} />
      <Caja s={[3.1, 3.8, 0.2]} p={[-2.95, 1.9, 9]} material={mat.pared} sombra={false} />
      <Caja s={[3.1, 3.8, 0.2]} p={[2.95, 1.9, 9]} material={mat.pared} sombra={false} />
      <Caja s={[2.8, 0.8, 0.2]} p={[0, 3.4, 9]} material={mat.pared} sombra={false} />
      {/* Marco de la puerta y zócalos */}
      <Caja s={[0.15, 3, 0.35]} p={[-1.45, 1.5, 9]} material={mat.oscuro} metros={1} />
      <Caja s={[0.15, 3, 0.35]} p={[1.45, 1.5, 9]} material={mat.oscuro} metros={1} />
      <Caja s={[3.05, 0.15, 0.35]} p={[0, 3.05, 9]} material={mat.oscuro} metros={1} />
      <Caja s={[0.05, 0.14, 19]} p={[-4.38, 0.07, -0.5]} material={mat.oscuro} metros={1} sombra={false} />
      <Caja s={[0.05, 0.14, 19]} p={[4.38, 0.07, -0.5]} material={mat.oscuro} metros={1} sombra={false} />
      <Caja s={[9, 0.14, 0.05]} p={[0, 0.07, -9.88]} material={mat.oscuro} metros={1} sombra={false} />

      {/* Alfombra bajo el escritorio */}
      <Mueble gltf={m.alfombra} entorno={entorno} p={[0, 0.005, -7.2]} r={Math.PI / 2} s={[1.9, 1, 1.5]} tinte="#2a2433" />

      {/* Ventanal en la pared izquierda, con la noche afuera */}
      <mesh material={mat.noche} position={[-4.38, 1.4, -5.6 + OZ]}>
        <boxGeometry args={[0.04, 2.6, 2.4]} />
      </mesh>
      <Caja s={[0.12, 0.1, 2.6]} p={[-4.34, 2.75, -5.6]} material={mat.oscuro} metros={1} />
      <Caja s={[0.12, 2.7, 0.1]} p={[-4.34, 1.4, -6.85]} material={mat.oscuro} metros={1} />
      <Caja s={[0.12, 2.7, 0.1]} p={[-4.34, 1.4, -4.35]} material={mat.oscuro} metros={1} />
      <Caja s={[0.1, 2.6, 0.06]} p={[-4.34, 1.4, -5.6]} material={mat.oscuro} metros={1} />

      {/* Cuadros en la pared del fondo: el atardecer en Paraná (vertical) y la promo de Levo (horizontal) */}
      {([[-2.3, 0.75, 1.0, 0], [2.6, 1.5, 0.784, 1]] as const).map(([x, w, h, i]) => (
        <group key={x}>
          <Caja s={[w + 0.36, h + 0.36, 0.05]} p={[x, 2.05, -9.87]} material={mat.oscuro} metros={1} />
          <Caja s={[w + 0.24, h + 0.24, 0.02]} p={[x, 2.05, -9.84]} material={mat.paspartu} />
          <mesh material={mat.fotos[i]} position={[x, 2.05, -9.825 + OZ]}>
            <planeGeometry args={[w, h]} />
          </mesh>
        </group>
      ))}

      {/* Escritorio con sus cosas */}
      <Mueble gltf={m.escritorio} entorno={entorno} p={[0, 0, -8.15]} s={ESCRITORIO} tinte="#8a7f8c" />
      <Perifericos plastico={mat.plastico} teclas={mat.teclas} ceramica={mat.ceramica} luz={mat.ledEstante} />
      <Mueble gltf={m.auriculares} entorno={entorno} p={[-0.85, TAPA, -8.45]} r={0.4} s={1.3} />
      <Mueble gltf={m.plantita} entorno={entorno} p={[-1.0, TAPA, -7.95]} s={1.3} />
      <Mueble gltf={m.lamparaEscritorio} entorno={entorno} p={[0.95, TAPA, -8.45]} r={-0.5} s={0.95} />
      <Monitor pantalla={pantalla} plastico={mat.plastico} aluminio={mat.aluminio} />
      <BrilloMonitor />

      {/* Silla, corrida a un costado para que la cámara pase y no tape el monitor */}
      <Mueble gltf={m.silla} entorno={entorno} p={[1.7, 0, -7.1]} r={Math.PI - 0.9} s={1.1} tinte="#3a3540" />

      {/* Puf junto al ventanal, lámpara de pie y la monstera grande en la esquina */}
      <Mueble gltf={m.puf} entorno={entorno} p={[-2.7, 0.07, -8.4]} r={0.5} s={1.2} tinte="#4b3f52" />
      <Mueble gltf={m.lamparaPie} entorno={entorno} p={[-3.75, 0, -8.9]} s={1.9} />
      <pointLight position={[-3.75, 1.45, -8.7 + OZ]} intensity={6} distance={7} color="#ffc98a" />
      <Mueble gltf={m.monstera} entorno={entorno} p={[-3.7, 0, -2.2]} r={0.8} s={0.6} />
      <Mueble gltf={m.planta} entorno={entorno} p={[-3.9, 0, -9.2]} s={1.1} />

      {/* Dos bibliotecas negras contra la pared derecha, con libros y plantas en los estantes */}
      {[-5.4, -2.9].map((z) => (
        <group key={z}>
          <Biblioteca z={z} marco={mat.oscuro} fondo={mat.fondoEstante} tira={mat.ledEstante} />
          <Mueble gltf={m.libros} entorno={entorno} p={[4.1, ESTANTES[0] + 0.02, z + 0.05]} r={-Math.PI / 2} s={2} />
          <Mueble gltf={m.libros} entorno={entorno} p={[4.1, ESTANTES[1] + 0.02, z - 0.4]} r={-Math.PI / 2} s={1.8} />
          <Mueble gltf={m.plantita} entorno={entorno} p={[4.15, ESTANTES[1] + 0.02, z + 0.25]} s={1.2} />
          <Mueble gltf={m.libros} entorno={entorno} p={[4.1, ESTANTES[2] + 0.02, z - 0.1]} r={-Math.PI / 2} s={1.8} />
          <Mueble gltf={m.libros} entorno={entorno} p={[4.1, ESTANTES[3] + 0.02, z - 0.38]} r={-Math.PI / 2} s={1.6} />
          <Mueble gltf={m.plantita} entorno={entorno} p={[4.15, ESTANTES[3] + 0.02, z + 0.22]} s={1.1} />
          <Mueble gltf={m.libros} entorno={entorno} p={[4.1, ESTANTES[4] + 0.02, z + 0.0]} r={-Math.PI / 2} s={1.7} />
          <pointLight position={[3.7, 1.2, z + OZ]} intensity={1.6} distance={3} color={VIOLETA} />
        </group>
      ))}
      <Mueble gltf={m.planta} entorno={entorno} p={[4.15, 2.2, -5.4]} s={0.4} />
      <Mueble gltf={m.sansevieria} entorno={entorno} p={[4.15, 2.2, -2.9]} s={0.5} />
      <Mueble gltf={m.sansevieria} entorno={entorno} p={[3.9, 0, -1.6]} s={1.3} />
      <Mueble gltf={m.monstera} entorno={entorno} p={[3.8, 0, -9.2]} r={2.4} s={0.5} />
      <Mueble gltf={m.sansevieria} entorno={entorno} p={[1.6, 0, -9.4]} s={1.1} />

      {/* Repisa flotante arriba del escritorio, con luz violeta abajo, libros y plantas */}
      <Caja s={[1.5, 0.045, 0.28]} p={[0.75, 2.45, -9.76]} material={mat.oscuro} metros={1} />
      <mesh material={mat.ledEstante} position={[0.75, 2.425, -9.66 + OZ]}>
        <boxGeometry args={[1.45, 0.008, 0.02]} />
      </mesh>
      <Mueble gltf={m.libros} entorno={entorno} p={[0.3, 2.473, -9.75]} s={1.5} />
      <Mueble gltf={m.plantita} entorno={entorno} p={[1.15, 2.473, -9.75]} s={1.5} />

      {/* Lámpara colgante sobre el escritorio */}
      <Mueble gltf={m.colgante} entorno={entorno} p={[0, 3.3, -7.9]} s={0.9} tinte="#555" />
      <pointLight position={[0, 2.25, -7.9 + OZ]} intensity={1.6} distance={6} color="#ffd9b0" />

      <Led liviano={liviano} />
      <Empotradas />
      <Neon />

      {/* Luces: techo con sombras suaves, brillo del monitor y la noche por el ventanal */}
      <spotLight
        position={[0.4, 3.15, -4.5 + OZ]}
        angle={0.8}
        penumbra={0.85}
        intensity={6}
        distance={16}
        color="#ffd3a0"
        castShadow
        shadow-mapSize={liviano ? [512, 512] : [2048, 2048]}
        shadow-radius={liviano ? 1 : 6}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      >
        <object3D attach="target" position={[0, 0.9, -8 + OZ]} />
      </spotLight>
      <pointLight position={[0, 2.9, -3 + OZ]} intensity={0.8} distance={12} color="#ffd9b0" />
      <pointLight position={[0.95, TAPA + 0.4, -8.1 + OZ]} intensity={1.6} distance={3} color="#ffcf96" />
      <pointLight position={[0, 1.35, -7.7 + OZ]} intensity={1.2} distance={3.5} color="#dfe8ff" />
      <pointLight position={[-3.8, 1.6, -5.6 + OZ]} intensity={1.4} distance={6} color="#7f8fe8" />
    </group>
  );
}
