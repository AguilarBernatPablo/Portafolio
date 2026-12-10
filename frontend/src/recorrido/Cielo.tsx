import { useMemo } from "react";
import { BackSide, BufferAttribute, BufferGeometry, Color, DoubleSide, MeshBasicMaterial, ShaderMaterial } from "three";

// Cielo nocturno hecho con código (sin imágenes): degradé, Vía Láctea, nubes de color y estrellas,
// más tres capas de montañas lejanas que se aclaran con la distancia, como si hubiera bruma.
// Todo está centrado en el mismo punto y solo se ve desde afuera de la cueva.

const CENTRO: [number, number, number] = [0, 0, 20];
export const HORIZONTE = "#243049";

const ruidoGLSL = /* glsl */ `
  float hash3(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float ruido(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  float fbm(vec3 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * ruido(p); p *= 2.03; a *= 0.5; }
    return v;
  }
`;

function Boveda() {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          horizonte: { value: new Color(HORIZONTE) },
          cenit: { value: new Color("#05070f") },
          violeta: { value: new Color("#6a4fa3") },
          turquesa: { value: new Color("#2f7f8f") },
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: /* glsl */ `
          varying vec3 vDir;
          uniform vec3 horizonte, cenit, violeta, turquesa;
          ${ruidoGLSL}
          void main() {
            vec3 d = normalize(vDir);
            float h = clamp(d.y, 0.0, 1.0);
            vec3 c = mix(horizonte, cenit, pow(h, 0.5));

            // Vía Láctea: una franja inclinada con nubes de polvo oscuro adentro.
            vec3 n = normalize(vec3(0.55, 0.35, 0.75));
            float lejos = abs(dot(d, n));
            float franja = exp(-lejos * lejos * 22.0);
            float nubes = fbm(d * 5.0);
            float polvo = smoothstep(0.45, 0.75, fbm(d * 9.0 + 3.1));
            float brillo = franja * (0.35 + 0.9 * nubes) * (1.0 - 0.6 * polvo);
            vec3 tinte = mix(violeta, turquesa, smoothstep(0.35, 0.7, fbm(d * 2.5 + 7.0)));
            c += tinte * brillo * 0.55 * smoothstep(0.0, 0.25, d.y);
            c += vec3(0.9, 0.85, 1.0) * pow(franja, 3.0) * nubes * 0.18 * smoothstep(0.0, 0.25, d.y);

            // Estrellas chicas: celdas en la esfera, pocas encendidas; más densas dentro de la franja.
            vec3 p = d * 320.0;
            vec3 celda = floor(p);
            float h1 = hash3(celda);
            float umbral = 0.985 - franja * 0.02;
            if (h1 > umbral) {
              vec3 centro = celda + 0.5 + (vec3(hash3(celda + 1.7), hash3(celda + 4.3), hash3(celda + 9.1)) - 0.5) * 0.6;
              float punto = smoothstep(0.45, 0.0, length(p - centro));
              float tono = hash3(celda + 2.9);
              vec3 color = mix(vec3(0.75, 0.82, 1.0), vec3(1.0, 0.9, 0.75), tono);
              c += color * punto * (0.4 + 1.4 * (h1 - umbral) / (1.0 - umbral)) * smoothstep(0.0, 0.12, d.y);
            }
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    [],
  );
  return (
    <mesh position={CENTRO} material={material} renderOrder={-2}>
      <sphereGeometry args={[150, 48, 24]} />
    </mesh>
  );
}

// Montañas lejanas: siluetas facetadas en tres capas, de la más cercana (oscura) a la más lejana (clara).
function Montanas() {
  const capas = useMemo(() => {
    const horizonte = new Color(HORIZONTE);
    const defs = [
      { radio: 138, alto: 30, base: "#2b3754", semilla: 3 },
      { radio: 122, alto: 22, base: "#1b2338", semilla: 7 },
      { radio: 106, alto: 15, base: "#111726", semilla: 13 },
    ];
    return defs.map(({ radio, alto, base, semilla }) => {
      let s = semilla;
      const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
      // Picos: alturas al azar, suavizadas con el vecino para que formen cordones.
      const pasos = 110;
      const desde = -Math.PI * 0.95; // cubre el frente y los costados (la cámara mira hacia -z)
      const hasta = Math.PI * 0.95;
      const alturas: number[] = [];
      for (let i = 0; i <= pasos; i++) {
        const cordon = Math.sin(i * 0.17 + semilla) * 0.35 + Math.sin(i * 0.05 + semilla * 2) * 0.35 + 0.55;
        alturas.push(alto * Math.max(0.15, cordon) * (0.55 + rnd() * 0.45));
      }
      const pos: number[] = [];
      const col: number[] = [];
      const cimas = new Color(base).lerp(horizonte, 0.25);
      const pie = new Color(base).lerp(horizonte, 0.6);
      const punto = (a: number, y: number) => {
        // ángulo 0 = hacia -z
        pos.push(CENTRO[0] + Math.sin(a) * radio, y, CENTRO[2] - Math.cos(a) * radio);
      };
      for (let i = 0; i < pasos; i++) {
        const a0 = desde + ((hasta - desde) * i) / pasos;
        const a1 = desde + ((hasta - desde) * (i + 1)) / pasos;
        const y0 = alturas[i], y1 = alturas[i + 1];
        const abajo = -8;
        // dos triángulos por tramo
        punto(a0, abajo); punto(a1, abajo); punto(a1, y1);
        punto(a0, abajo); punto(a1, y1); punto(a0, y0);
        for (const c of [pie, pie, cimas, pie, cimas, cimas]) col.push(c.r, c.g, c.b);
      }
      const g = new BufferGeometry();
      g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
      return { g, m: new MeshBasicMaterial({ vertexColors: true, fog: false, side: DoubleSide }) };
    });
  }, []);
  return (
    <>
      {capas.map(({ g, m }, i) => (
        <mesh key={i} geometry={g} material={m} renderOrder={-1} />
      ))}
    </>
  );
}

export default function Cielo() {
  return (
    <>
      <Boveda />
      <Montanas />
    </>
  );
}
