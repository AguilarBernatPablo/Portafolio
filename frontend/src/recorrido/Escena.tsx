import { useEffect, useMemo, useRef } from "react";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Fog,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  Points,
  PointsMaterial,
  ShaderMaterial,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  type HemisphereLight,
} from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { images, projects } from "../data";
import { curvaMirada, curvaPosicion, scrollACurva } from "./camino";
import Efectos from "./Efectos";
import Cielo from "./Cielo";

// Modelos low poly generados con scripts/modelos.ts (glTF comprimido con meshopt).
const MODELOS = ["/modelos/cueva.glb", "/modelos/portal.glb", "/modelos/estudio.glb"];
const conMeshopt = (loader: GLTFLoader) => {
  loader.setMeshoptDecoder(MeshoptDecoder);
};
useLoader.preload(GLTFLoader, MODELOS, conMeshopt);

// Ambiente según el punto del camino (u de 0 a 1): color de la niebla, hasta dónde se ve y cuánta luz general hay.
const AMBIENTES = [
  { u: 0, color: "#243049", cerca: 18, lejos: 95, luz: 1.6 },
  { u: 0.16, color: "#11131c", cerca: 6, lejos: 40, luz: 0.6 },
  { u: 0.26, color: "#0b0a0d", cerca: 3, lejos: 26, luz: 0.25 },
  { u: 0.5, color: "#1a120d", cerca: 4, lejos: 30, luz: 0.3 },
  { u: 0.58, color: "#3a2616", cerca: 2, lejos: 22, luz: 0.5 },
  { u: 0.68, color: "#100d10", cerca: 4, lejos: 26, luz: 0.3 },
  { u: 0.8, color: "#130f13", cerca: 7, lejos: 32, luz: 0.35 },
  { u: 1, color: "#130f13", cerca: 7, lejos: 32, luz: 0.35 },
].map((a) => ({ ...a, c: new Color(a.color) }));

function ambienteEn(u: number, color: Color) {
  let i = 0;
  while (i < AMBIENTES.length - 2 && u > AMBIENTES[i + 1].u) i++;
  const a = AMBIENTES[i], b = AMBIENTES[i + 1];
  const t = Math.min(1, Math.max(0, (u - a.u) / (b.u - a.u)));
  color.lerpColors(a.c, b.c, t);
  return { cerca: a.cerca + (b.cerca - a.cerca) * t, lejos: a.lejos + (b.lejos - a.lejos) * t, luz: a.luz + (b.luz - a.luz) * t };
}

export type Avance = { p: number; z: number };

// Centro de la pantalla del monitor y el punto, justo delante, donde termina el acercamiento.
const PANTALLA = new Vector3(0, 1.33, -80.31);
const ULTIMO_PASO = new Vector3(0, 1.33, -79.62);
const suave = (t: number) => t * t * (3 - 2 * t);

// Cámara, niebla y luz general: todo depende solo del avance del scroll.
function Camara({ avance }: { avance: Avance }) {
  const { camera, scene } = useThree();
  const mirada = useMemo(() => new Vector3(), []);
  const hemi = useRef<HemisphereLight>(null);
  useFrame(() => {
    const u = scrollACurva(avance.p);
    curvaPosicion.getPoint(u, camera.position);
    curvaMirada.getPoint(u, mirada);
    // Final: la cámara se acerca a la pantalla hasta que la llena.
    if (avance.z > 0) {
      const k = suave(avance.z);
      camera.position.lerp(ULTIMO_PASO, k);
      mirada.lerp(PANTALLA, Math.min(1, k * 1.6));
    }
    camera.lookAt(mirada);
    const fog = scene.fog as Fog;
    const a = ambienteEn(u, fog.color);
    fog.near = a.cerca;
    fog.far = a.lejos;
    (scene.background as Color).copy(fog.color);
    if (hemi.current) hemi.current.intensity = 1.1 * a.luz;
  });
  return <hemisphereLight ref={hemi} args={["#9fb3d9", "#1a1410", 1.1]} />;
}

// Imagen de la pantalla del monitor: los proyectos reales, con su captura, nombre y estado.
function dibujarProyectos(capturas: HTMLImageElement[]) {
  const W = 1440, H = 900;
  const lienzo = document.createElement("canvas");
  lienzo.width = W;
  lienzo.height = H;
  const c = lienzo.getContext("2d")!;
  const fuente = (peso: number, px: number) => `${peso} ${px}px "Geist Variable", system-ui, sans-serif`;
  c.fillStyle = "#0b0b0d";
  c.fillRect(0, 0, W, H);
  // Margen de seguridad: el marco del monitor tapa un poco los bordes.
  c.translate(W * 0.06, H * 0.07);
  c.scale(0.88, 0.86);
  c.fillStyle = "#f2efe9";
  c.font = fuente(600, 76);
  c.fillText("Proyectos", 72, 136);
  const ancho = 612, alto = 382, y = 196;
  projects.forEach((p, i) => {
    const x = 72 + i * (ancho + 72);
    c.fillStyle = "#141417";
    c.beginPath();
    c.roundRect(x - 16, y - 16, ancho + 32, alto + 250, 28);
    c.fill();
    // Captura recortada para llenar el cuadro, sin deformarla.
    const img = capturas[i];
    const escala = Math.max(ancho / img.naturalWidth, alto / img.naturalHeight);
    const sw = ancho / escala, sh = alto / escala;
    c.save();
    c.beginPath();
    c.roundRect(x, y, ancho, alto, 18);
    c.clip();
    c.drawImage(img, (img.naturalWidth - sw) / 2, 0, sw, sh, x, y, ancho, alto);
    c.restore();
    c.fillStyle = "#f2efe9";
    c.font = fuente(600, 46);
    c.fillText(p.name, x, y + alto + 76);
    c.fillStyle = p.status.tone === "online" ? "#3ddc84" : "#f5b544";
    c.beginPath();
    c.arc(x + 10, y + alto + 130, 9, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#c9c7cf";
    c.font = fuente(500, 32);
    c.fillText(p.status.label, x + 32, y + alto + 141);
  });
  return lienzo;
}

// Los tres modelos. La pantalla del monitor muestra los proyectos.
function Modelos({ liviano }: { liviano: boolean }) {
  const gltfs = useLoader(GLTFLoader, MODELOS, conMeshopt) as GLTF[];
  const capturas = useLoader(TextureLoader, projects.map((p) => images[p.image].src));

  useEffect(() => {
    const textura = new CanvasTexture(dibujarProyectos(capturas.map((t) => t.image as HTMLImageElement)));
    textura.colorSpace = SRGBColorSpace;
    textura.anisotropy = 4;
    // Cuando termina de cargar la tipografía se vuelve a dibujar con Geist.
    let vigente = true;
    document.fonts?.load('600 46px "Geist Variable"').then(() => {
      if (!vigente) return;
      textura.image = dibujarProyectos(capturas.map((t) => t.image as HTMLImageElement));
      textura.needsUpdate = true;
    });
    for (const g of gltfs) {
      g.scene.traverse((o) => {
        if (o instanceof Mesh && o.name === "pantalla") {
          o.material = new MeshBasicMaterial({ map: textura, toneMapped: false });
        }
      });
    }
    // Sombras solo en el estudio: es donde se notan y el costo queda acotado.
    gltfs[2].scene.traverse((o) => {
      if (o instanceof Mesh && o.name !== "pantalla") {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    return () => {
      vigente = false;
      textura.dispose();
    };
  }, [gltfs, capturas]);

  return (
    <>
      {gltfs.map((g, i) => (
        <primitive key={MODELOS[i]} object={g.scene} />
      ))}
      {/* Luz de techo del estudio que proyecta sombras sobre el escritorio y el piso */}
      <spotLight
        position={[0.4, 3.6, -76.5]}
        angle={0.75}
        penumbra={0.7}
        intensity={18}
        distance={14}
        color="#ffe2bd"
        castShadow
        shadow-mapSize={liviano ? [512, 512] : [1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      >
        <object3D attach="target" position={[0, 0.9, -80]} />
      </spotLight>
    </>
  );
}

// Disco de luz del portal: un remolino suave que se mueve solo.
function DiscoPortal() {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { tiempo: { value: 0 } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: /* glsl */ `
          varying vec2 vUv;
          uniform float tiempo;
          void main() {
            vec2 p = vUv * 2.0 - 1.0;
            float r = length(p);
            float a = atan(p.y, p.x);
            float remolino = sin(a * 3.0 + r * 6.0 - tiempo * 0.8) * 0.5 + 0.5;
            float borde = smoothstep(1.0, 0.82, r);
            vec3 centro = vec3(1.0, 0.95, 0.86);
            vec3 afuera = vec3(1.0, 0.55, 0.22);
            vec3 c = mix(centro, afuera, smoothstep(0.1, 0.95, r));
            float alfa = borde * (0.6 + 0.12 * remolino * r + 0.4 * (1.0 - r));
            gl_FragColor = vec4(c * alfa, alfa);
          }`,
      }),
    [],
  );
  useFrame((_, dt) => {
    material.uniforms.tiempo.value += dt;
  });
  return (
    <mesh position={[0, 2.6, -50]} material={material}>
      <circleGeometry args={[2.42, 40]} />
    </mesh>
  );
}

// Luna: brilla lo suficiente para que el resplandor la rodee.
function Luna() {
  const material = useMemo(() => new MeshBasicMaterial({ color: new Color("#fff1d6").multiplyScalar(2.2), toneMapped: false, fog: false }), []);
  return (
    // Lejos, entre el cielo y las montañas, para que no quede delante de ellas.
    <mesh position={[-47, 59, -98]} material={material}>
      <icosahedronGeometry args={[6, 2]} />
    </mesh>
  );
}

// Estrellas: solo se ven afuera (la niebla no las tapa, el túnel sí).
function Estrellas() {
  const puntos = useMemo(() => {
    const n = 700;
    const pos = new Float32Array(n * 3);
    let s = 5;
    const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2;
      const h = 0.08 + rnd() * 0.9;
      const r = 120;
      pos.set([Math.cos(a) * r * Math.sqrt(1 - h * h), h * r, Math.sin(a) * r * Math.sqrt(1 - h * h) + 20], i * 3);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3));
    return new Points(g, new PointsMaterial({ color: "#dfe6ff", size: 0.6, sizeAttenuation: true, fog: false, transparent: true, opacity: 0.8 }));
  }, []);
  return <primitive object={puntos} />;
}

// Punto redondo y difuso para el polvo (sin esto los puntos se ven cuadrados).
function texturaPunto() {
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const g = c.getContext("2d")!;
  const d = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  d.addColorStop(0, "rgba(255,255,255,1)");
  d.addColorStop(0.4, "rgba(255,255,255,0.5)");
  d.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = d;
  g.fillRect(0, 0, 32, 32);
  return new CanvasTexture(c);
}

// Polvo que flota cerca del camino.
function Polvo() {
  const puntos = useMemo(() => {
    const n = 500;
    const pos = new Float32Array(n * 3);
    let s = 9;
    const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < n; i++) {
      const q = curvaPosicion.getPoint(0.12 + rnd() * 0.88);
      pos.set([q.x + (rnd() - 0.5) * 5, 0.2 + rnd() * 3.4, q.z + (rnd() - 0.5) * 5], i * 3);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3));
    return new Points(g, new PointsMaterial({ color: "#ffd2a0", size: 0.06, map: texturaPunto(), transparent: true, opacity: 0.5, depthWrite: false, blending: AdditiveBlending }));
  }, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    puntos.position.set(Math.sin(t * 0.13) * 0.15, Math.sin(t * 0.21) * 0.12, Math.cos(t * 0.11) * 0.15);
  });
  return <primitive object={puntos} />;
}

// Línea del camino (solo con ?debug).
function LineaCamino() {
  const linea = useMemo(
    () => new Line(new BufferGeometry().setFromPoints(curvaPosicion.getPoints(300)), new LineBasicMaterial({ color: "#ff7a2f" })),
    [],
  );
  return <primitive object={linea} />;
}

export default function Escena({ avance, debug, liviano, onListo }: { avance: Avance; debug: boolean; liviano: boolean; onListo: () => void }) {
  // Se llama cuando los modelos ya cargaron (el Suspense de afuera dejó de esperar).
  useEffect(() => {
    const f = requestAnimationFrame(onListo);
    return () => cancelAnimationFrame(f);
  }, [onListo]);

  return (
    <>
      <color attach="background" args={["#243049"]} />
      <fog attach="fog" args={["#243049", 18, 95]} />
      <Camara avance={avance} />
      {/* Luna: luz fría que entra desde arriba a la izquierda */}
      <directionalLight position={[-30, 40, 40]} intensity={1.6} color="#b9c8ff" />
      <Modelos liviano={liviano} />
      <DiscoPortal />
      <Cielo />
      <Luna />
      <Estrellas />
      <Polvo />
      {debug && <LineaCamino />}
      <Efectos liviano={liviano} />
    </>
  );
}
