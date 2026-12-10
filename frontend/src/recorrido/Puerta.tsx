import { useMemo, useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import { CanvasTexture, Color, ExtrudeGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, Path, Shape, SRGBColorSpace, type Group } from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { scrollACurva, estaciones } from "./camino";
import { conMeshopt } from "./cargar";
import type { Avance } from "./Escena";

// Puerta futurista al final del túnel, en lugar del portal de luz: marco octogonal de metal con tiras
// violetas, dos hojas con un triángulo luminoso y franjas de peligro, y enredaderas colgando de la roca.
// Se abre sola cuando la cámara deja la estación del portal y avanza hacia el estudio.

const Z = -50;
const CY = 2.6;
const R_AFUERA = 3.25;
const R_ADENTRO = 2.55;

/** Octógono con dos lados planos arriba y abajo (como la puerta de la referencia). */
function octogono<T extends Shape | Path>(r: number, forma: T): T {
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI / 8 + (i * Math.PI) / 4;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) forma.moveTo(x, y);
    else forma.lineTo(x, y);
  }
  return forma;
}

/** Media hoja: la mitad del octógono interior, del lado -1 (izquierda) o 1 (derecha). */
function mediaHoja(lado: -1 | 1, r: number) {
  const s = new Shape();
  const k = Math.cos(Math.PI / 8) * r; // apotema
  const t = Math.tan(Math.PI / 8) * k; // mitad de un lado
  s.moveTo(0, k);
  s.lineTo(lado * t, k);
  s.lineTo(lado * k, t);
  s.lineTo(lado * k, -t);
  s.lineTo(lado * t, -k);
  s.lineTo(0, -k);
  s.lineTo(0, k);
  return s;
}

/** Dibujo de la cara de la puerta: paneles, franjas de peligro y el triángulo. `luz` dibuja solo lo que brilla. */
function caraPuerta(luz: boolean) {
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d")!;
  g.fillStyle = luz ? "#000" : "#3a3846";
  g.fillRect(0, 0, 1024, 1024);
  if (!luz) {
    // Paneles y juntas
    g.strokeStyle = "#24222d";
    g.lineWidth = 10;
    g.strokeRect(150, 150, 724, 724);
    g.strokeRect(250, 250, 524, 524);
    g.beginPath();
    g.moveTo(512, 0);
    g.lineTo(512, 1024);
    g.stroke();
    // Franjas de peligro en las esquinas de abajo
    for (const [x0, dir] of [[150, 1], [874, -1]] as const) {
      g.save();
      g.beginPath();
      g.rect(dir === 1 ? x0 : x0 - 170, 720, 170, 150);
      g.clip();
      for (let i = -6; i < 10; i++) {
        g.fillStyle = i % 2 ? "#e0a23a" : "#1b1a20";
        g.beginPath();
        const x = x0 + dir * i * 34;
        g.moveTo(x, 870);
        g.lineTo(x + dir * 34, 870);
        g.lineTo(x + dir * 184, 720);
        g.lineTo(x + dir * 150, 720);
        g.fill();
      }
      g.restore();
    }
  }
  // Triángulo luminoso (apunta hacia abajo) con una estrella chica adentro
  g.strokeStyle = luz ? "#fff" : "#8b6bff";
  g.lineWidth = luz ? 16 : 20;
  g.lineJoin = "round";
  g.beginPath();
  g.moveTo(352, 380);
  g.lineTo(672, 380);
  g.lineTo(512, 640);
  g.closePath();
  g.stroke();
  g.lineWidth = luz ? 8 : 10;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 22 : 48;
    const x = 512 + Math.cos(a) * r, y = 470 + Math.sin(a) * r;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
  g.stroke();
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

const suave = (t: number) => t * t * (3 - 2 * t);

export default function Puerta({ avance }: { avance: Avance }) {
  const enredadera = useLoader(GLTFLoader, "/modelos/portal/enredadera.glb", conMeshopt) as GLTF;
  const izq = useRef<Group>(null);
  const der = useRef<Group>(null);

  const { marco, tiras, hojas, mat } = useMemo(() => {
    const anillo = octogono(R_AFUERA, new Shape());
    anillo.holes.push(octogono(R_ADENTRO, new Path()));
    const tira = octogono(R_ADENTRO + 0.12, new Shape());
    tira.holes.push(octogono(R_ADENTRO + 0.04, new Path()));
    const hoja = (lado: -1 | 1) => {
      const geo = new ExtrudeGeometry(mediaHoja(lado, R_ADENTRO), { depth: 0.18, bevelEnabled: false });
      // UV: la cara de la puerta entera va de 0 a 1 entre las dos hojas
      const uv = geo.getAttribute("uv");
      const pos = geo.getAttribute("position");
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + R_ADENTRO) / (2 * R_ADENTRO), (pos.getY(i) + R_ADENTRO) / (2 * R_ADENTRO));
      return geo;
    };
    const cara = caraPuerta(false);
    const brillo = caraPuerta(true);
    return {
      marco: new ExtrudeGeometry(anillo, { depth: 0.7, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 }),
      tiras: new ExtrudeGeometry(tira, { depth: 0.04, bevelEnabled: false }),
      hojas: [hoja(-1), hoja(1)] as const,
      mat: {
        metal: new MeshStandardMaterial({ color: "#3c3a48", roughness: 0.45, metalness: 0.7, flatShading: true }),
        cara: new MeshStandardMaterial({ map: cara, emissiveMap: brillo, emissive: new Color("#a07bff"), emissiveIntensity: 3, roughness: 0.5, metalness: 0.5 }),
        led: new MeshBasicMaterial({ color: new Color("#7f3dff").multiplyScalar(5), toneMapped: false }),
      },
    };
  }, []);

  // La puerta se abre al salir de la estación del portal (antes de que la cámara llegue).
  const portal = estaciones.find((e) => e.id === "portal")!;
  useFrame(() => {
    const u = scrollACurva(avance.p);
    const abierta = suave(Math.min(1, Math.max(0, (u - portal.u - 0.002) / 0.022)));
    if (izq.current) izq.current.position.x = -abierta * (R_ADENTRO + 0.1);
    if (der.current) der.current.position.x = abierta * (R_ADENTRO + 0.1);
  });

  // Barras de luz a los costados (verticales, en las caras del octógono)
  const barras = [-1, 1].map((lado) => ({ x: lado * (R_ADENTRO + 0.38), lado }));

  return (
    <group position={[0, CY, Z]}>
      <mesh geometry={marco} material={mat.metal} position={[0, 0, -0.45]} castShadow receiveShadow />
      <mesh geometry={tiras} material={mat.led} position={[0, 0, 0.26]} />
      {barras.map(({ x }) => (
        <mesh key={x} material={mat.led} position={[x, 0, 0.32]}>
          <boxGeometry args={[0.08, 1.7, 0.04]} />
        </mesh>
      ))}
      {/* Luz de arriba */}
      <mesh material={mat.metal} position={[0, R_AFUERA + 0.25, 0.1]}>
        <boxGeometry args={[1.7, 0.36, 0.4]} />
      </mesh>
      <mesh material={mat.led} position={[0, R_AFUERA + 0.25, 0.31]}>
        <boxGeometry args={[1.35, 0.14, 0.02]} />
      </mesh>
      {/* Hojas */}
      <group ref={izq}>
        <mesh geometry={hojas[0]} material={mat.cara} position={[0, 0, -0.15]} castShadow />
      </group>
      <group ref={der}>
        <mesh geometry={hojas[1]} material={mat.cara} position={[0, 0, -0.15]} castShadow />
      </group>
      {/* Umbral con línea de luz */}
      <mesh material={mat.metal} position={[0, -CY + 0.06, 0.1]}>
        <boxGeometry args={[4.4, 0.12, 1]} />
      </mesh>
      <mesh material={mat.led} position={[0, -CY + 0.125, 0.45]}>
        <boxGeometry args={[3.2, 0.01, 0.05]} />
      </mesh>
      {/* Enredaderas que caen de la roca a los costados */}
      {[
        [-3.4, 2.6, 1.6, 0.2],
        [-2.6, 3.4, 1.4, 1.4],
        [2.8, 3.1, 1.7, 2.6],
        [3.5, 2.2, 1.3, 0.9],
      ].map(([x, y, s, r]) => (
        <Enredadera key={x} gltf={enredadera} p={[x, y, 0.6]} s={s} r={r} />
      ))}
      {/* Luz violeta que sale de la puerta hacia el túnel */}
      <pointLight position={[0, 0.4, 2.6]} intensity={14} distance={16} color="#8a55ff" />
    </group>
  );
}

function Enredadera({ gltf, p, s, r }: { gltf: GLTF; p: [number, number, number]; s: number; r: number }) {
  const objeto = useMemo(() => {
    const g = gltf.scene.clone(true);
    g.traverse((o) => {
      if (o instanceof Mesh) o.castShadow = true;
    });
    return g;
  }, [gltf]);
  return <primitive object={objeto} position={p} rotation={[Math.PI / 2, r, 0]} scale={s} />;
}

