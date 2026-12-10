import { useMemo } from "react";
import { useLoader } from "@react-three/fiber";
import { CanvasTexture, Color, Mesh, MeshStandardMaterial, Raycaster, RepeatWrapping, Vector3, type Material, type Object3D } from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { curvaPosicion } from "./camino";
import { conMeshopt } from "./cargar";
import PisoReflejante from "./PisoReflejante";

// Lo que se suma a la montaña y al túnel de scripts/modelos.ts: agua con reflejo y una pasarela de tablas
// hasta la boca, faroles cálidos, cristales violetas que brillan, helechos, rocas y enredaderas.
// Modelos low poly de Poly Pizza (CC0 / CC-BY, ver CREDITOS.md), bajados con `npm run recursos`.

const MODELOS = {
  cristalGrande: "/modelos/cueva/cristal-grande.glb",
  cristalMedio: "/modelos/cueva/cristal-medio.glb",
  cristalAlto: "/modelos/cueva/cristal-alto.glb",
  farol: "/modelos/cueva/farol.glb",
  helecho: "/modelos/cueva/helecho.glb",
  roca: "/modelos/cueva/roca.glb",
  enredadera: "/modelos/portal/enredadera.glb",
};
const RUTAS = Object.values(MODELOS);
useLoader.preload(GLTFLoader, RUTAS, conMeshopt);

export const VIOLETA = "#7f3dff";
const CALIDO = "#ffb066";

/** Clona un modelo con sombras; `material` reemplaza todos sus materiales (los cristales brillan con uno propio). */
function usarModelo(gltf: GLTF, material?: Material, tinte?: string) {
  return useMemo(() => {
    const g = gltf.scene.clone(true);
    g.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      o.castShadow = o.receiveShadow = !material;
      if (material) o.material = material;
      else if (tinte) {
        o.material = (o.material as MeshStandardMaterial).clone();
        (o.material as MeshStandardMaterial).color.multiply(new Color(tinte));
      }
    });
    return g;
  }, [gltf, material, tinte]);
}

function Pieza({ gltf, p, r = 0, s = 1, material, tinte, rx = 0 }: { gltf: GLTF; p: Vector3 | [number, number, number]; r?: number; s?: number; material?: Material; tinte?: string; rx?: number }) {
  const objeto = usarModelo(gltf, material, tinte);
  const pos: [number, number, number] = Array.isArray(p) ? p : [p.x, p.y, p.z];
  return <primitive object={objeto} position={pos} rotation={[rx, r, 0]} scale={s} />;
}

/** Ondas suaves para cortar el reflejo del agua (la usa el reflejo como "rugosidad"). */
function texturaOndas() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#555";
  g.fillRect(0, 0, 256, 256);
  let s = 3;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 260; i++) {
    const y = rnd() * 256;
    const x = rnd() * 256;
    const w = 20 + rnd() * 60;
    g.strokeStyle = `rgba(${rnd() < 0.5 ? "0,0,0" : "255,255,255"},${0.15 + rnd() * 0.25})`;
    g.lineWidth = 1 + rnd() * 2;
    g.beginPath();
    g.moveTo(x, y);
    g.bezierCurveTo(x + w / 3, y - 2, x + (2 * w) / 3, y + 2, x + w, y);
    g.stroke();
  }
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

/** Punto del camino a la profundidad `z`, corrido `lado` metros a la izquierda (-) o derecha (+), a la altura del piso. */
function alCostado(z: number, lado: number) {
  let u = 0;
  for (let i = 0, mejor = Infinity; i <= 600; i++) {
    const d = Math.abs(curvaPosicion.getPoint(i / 600).z - z);
    if (d < mejor) [mejor, u] = [d, i / 600];
  }
  const p = curvaPosicion.getPoint(u);
  const t = curvaPosicion.getTangent(u);
  const n = new Vector3(-t.z, 0, t.x).normalize();
  return new Vector3(p.x + n.x * lado, 0, p.z + n.z * lado);
}

// Lugares del túnel (profundidad z) con un grupo de cristales; el signo dice de qué lado.
const GRUPOS_TUNEL: [number, number][] = [
  [-3, -1.35],
  [-7.5, 1.4],
  [-12, -1.3],
  [-16, 1.35],
  [-20.5, -1.4],
  [-25, 1.3],
  [-29.5, -1.35],
  [-34, 1.4],
  [-38.5, -1.3],
  [-43, 1.35],
];

export default function Cueva({ liviano }: { liviano: boolean }) {
  const gltfs = useLoader(GLTFLoader, RUTAS, conMeshopt) as GLTF[];
  const m = Object.fromEntries(Object.keys(MODELOS).map((k, i) => [k, gltfs[i]])) as Record<keyof typeof MODELOS, GLTF>;

  const mat = useMemo(() => {
    const ondas = texturaOndas();
    return {
      ondas,
      // Cristal: violeta con brillo propio (pasa el umbral del resplandor) y algo de reflejo.
      cristal: new MeshStandardMaterial({ color: "#7b56ff", emissive: new Color(VIOLETA), emissiveIntensity: 2.6, roughness: 0.15, metalness: 0.1, flatShading: true }),
      // Agua quieta y oscura: casi negra, lo que se ve son los reflejos.
      agua: new MeshStandardMaterial({ color: "#0d0b1c", roughness: 0.18, metalness: 0.2 }),
      madera: new MeshStandardMaterial({ color: "#5a3d2c", roughness: 0.85, flatShading: true }),
      maderaOscura: new MeshStandardMaterial({ color: "#3a281f", roughness: 0.9, flatShading: true }),
    };
  }, []);

  // Tablas de la pasarela, con un leve desorden (que no parezca de regla).
  const tablas = useMemo(() => {
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    const lista: { z: number; x: number; r: number; y: number }[] = [];
    for (let z = 27; z > 1.2; z -= 0.42) lista.push({ z, x: (rnd() - 0.5) * 0.08, r: (rnd() - 0.5) * 0.05, y: 0.16 + rnd() * 0.02 });
    return lista;
  }, []);

  // El piso del túnel es irregular: cada grupo se apoya donde está el piso de verdad (rayo hacia abajo).
  const cueva = (useLoader(GLTFLoader, "/modelos/cueva.glb", conMeshopt) as GLTF).scene;
  const grupos = useMemo(() => {
    const rayo = new Raycaster();
    const abajo = new Vector3(0, -1, 0);
    const piso = (p: Vector3) => {
      rayo.set(new Vector3(p.x, 1.6, p.z), abajo);
      const toque = rayo.intersectObject(cueva as Object3D, true)[0];
      return toque ? toque.point.y - 0.05 : 0;
    };
    cueva.updateMatrixWorld(true);
    return GRUPOS_TUNEL.map(([z, lado]) => {
      const base = alCostado(z, lado);
      base.y = piso(base);
      const chico = base.clone().add(new Vector3(0.15, 0, 0.8));
      chico.y = piso(chico);
      const helecho = base.clone().add(new Vector3(0, 0, -0.9));
      helecho.y = piso(helecho);
      return { z, lado, base, chico, helecho };
    });
  }, [cueva]);

  return (
    <group>
      {/* Agua: desde afuera hasta el portal, cubre el camino y el piso del túnel (que queda mojado) */}
      <mesh material={mat.agua} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -11]} receiveShadow>
        <planeGeometry args={[24, 78]} />
      </mesh>
      {!liviano && (
        <PisoReflejante ancho={24} largo={78} posicion={[0, 0.025, -11]} rugosidad={mat.ondas} repetir={[6, 20]} zona={[-56, 60]} fuerza={0.55} />
      )}

      {/* Pasarela de tablas sobre el agua hasta la boca de la cueva */}
      {tablas.map((t) => (
        <mesh key={t.z} material={mat.madera} position={[t.x, t.y, t.z]} rotation={[0, t.r, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.3, 0.07, 0.36]} />
        </mesh>
      ))}
      {[26, 20, 14, 8, 2].flatMap((z) =>
        [-1.1, 1.1].map((x) => (
          <mesh key={`${z}${x}`} material={mat.maderaOscura} position={[x, 0.05, z]}>
            <boxGeometry args={[0.14, 0.3, 0.14]} />
          </mesh>
        )),
      )}

      {/* Faroles a los dos lados de la boca, con la luz colgando hacia el camino */}
      {[-1, 1].map((lado) => (
        <group key={lado} position={[lado * 2.1, 0, 3.4]}>
          <Pieza gltf={m.farol} p={[0, 0, 0]} r={(-lado * Math.PI) / 2} s={0.95} />
          <pointLight position={[-lado * 1.05, 2.45, 0]} intensity={9} distance={11} color={CALIDO} castShadow={false} />
        </group>
      ))}

      {/* Cristales en la boca de la cueva y sobre la orilla */}
      <Pieza gltf={m.cristalGrande} p={[-4.2, 0, 2.2]} r={0.4} s={0.16} material={mat.cristal} />
      <Pieza gltf={m.cristalMedio} p={[-3.3, 0, 3.4]} r={1.4} s={0.12} material={mat.cristal} />
      <Pieza gltf={m.cristalAlto} p={[4.3, 0, 2.0]} r={-0.5} s={0.18} material={mat.cristal} />
      <Pieza gltf={m.cristalMedio} p={[3.3, 0, 3.6]} r={2.2} s={0.1} material={mat.cristal} />
      <Pieza gltf={m.cristalMedio} p={[-6.5, 0, 9]} r={0.8} s={0.14} material={mat.cristal} />
      <Pieza gltf={m.cristalAlto} p={[7, 0, 12]} r={2} s={0.13} material={mat.cristal} />
      <pointLight position={[-3.6, 0.9, 3.8]} intensity={5} distance={7} color={VIOLETA} />
      <pointLight position={[3.7, 0.9, 3.8]} intensity={5} distance={7} color={VIOLETA} />

      {/* Helechos y rocas en la orilla */}
      {(
        [
          [-2.6, 6, 0.13, 0.3],
          [2.7, 7.5, 0.12, 2.1],
          [-3.4, 13, 0.15, 1],
          [3.2, 16, 0.14, 4],
          [-2.9, 21, 0.12, 2.6],
          [-5.1, 3.6, 0.15, 0.2],
          [5.2, 4.1, 0.14, 1.7],
        ] as const
      ).map(([x, z, s, r]) => (
        <Pieza key={`h${x}${z}`} gltf={m.helecho} p={[x, 0, z]} r={r} s={s} />
      ))}
      {(
        [
          [-2.0, 9, 1.4, 0.5],
          [2.2, 11, 1.8, 2],
          [-2.3, 17, 1.2, 1.2],
          [2.0, 23, 1.6, 3],
          [-4.6, 5.5, 2.2, 0.8],
          [4.8, 6.5, 2.4, 2.4],
        ] as const
      ).map(([x, z, s, r]) => (
        <Pieza key={`r${x}${z}`} gltf={m.roca} p={[x, -0.05, z]} r={r} s={s} tinte="#6c5f9a" />
      ))}

      {/* Enredaderas colgando del borde de la boca */}
      {(
        [
          [-2.2, 4.9, 1.4],
          [-0.6, 5.2, 1.6],
          [1.3, 5.0, 1.3],
          [2.6, 4.6, 1.5],
        ] as const
      ).map(([x, y, s], i) => (
        <Pieza key={`e${x}`} gltf={m.enredadera} p={[x, y, 1.2]} rx={Math.PI / 2} r={i * 0.7} s={s} />
      ))}

      {/* Túnel: grupos de cristales a los costados, con helechos al pie y una luz cada dos */}
      {grupos.map(({ z, lado, base, chico, helecho }, i) => (
        <group key={z}>
          <Pieza gltf={i % 3 === 0 ? m.cristalGrande : i % 3 === 1 ? m.cristalAlto : m.cristalMedio} p={base} r={i * 1.3} s={0.13 + (i % 2) * 0.04} material={mat.cristal} />
          <Pieza gltf={m.cristalMedio} p={chico} r={i} s={0.08} material={mat.cristal} />
          <Pieza gltf={m.helecho} p={helecho} r={i * 2} s={0.1} />
          {i % 2 === 0 && <pointLight position={[base.x - Math.sign(lado) * 0.5, base.y + 1.1, base.z]} intensity={9} distance={11} color={VIOLETA} />}
        </group>
      ))}
    </group>
  );
}
