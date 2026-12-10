import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, PlaneGeometry, Vector2, type Texture } from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";

// Reflejo del piso laqueado: un espejo de baja resolución, desenfocado, que se suma sobre la madera.
// Lo brillante (tiras LED, lámparas, pantalla) se refleja fuerte y lo oscuro casi no aporta,
// como en un piso laminado de verdad. La rugosidad de la textura del piso apaga el reflejo
// en las vetas y uniones, así no parece un espejo.
//
// Cuesta un render extra de la escena (a baja resolución) solo cuando el piso está a la vista:
// por eso no se usa en la versión liviana.

const SHADER = {
  name: "ReflejoPiso",
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    tRugosidad: { value: null as Texture | null },
    repetir: { value: new Vector2(1, 1) },
    paso: { value: 1 / 512 },
    fuerza: { value: 0.3 },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vProy;
    varying vec2 vUv;
    void main() {
      vUv = uv;
      vProy = textureMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform sampler2D tRugosidad;
    uniform vec2 repetir;
    uniform float paso;
    uniform float fuerza;
    varying vec4 vProy;
    varying vec2 vUv;
    void main() {
      vec2 p = vProy.xy / vProy.w;
      // Desenfoque en dos anillos: el reflejo queda suave, como en un laqueado satinado.
      vec3 c = texture2D(tDiffuse, p).rgb * 0.2;
      for (int i = 0; i < 8; i++) {
        float a = float(i) * 0.785398;
        vec2 d = vec2(cos(a), sin(a));
        c += texture2D(tDiffuse, p + d * paso * 3.0).rgb * 0.06;
        c += texture2D(tDiffuse, p + d * paso * 7.0).rgb * 0.04;
      }
      // Solo se reflejan con fuerza las cosas brillantes (luces, LED, pantalla).
      float brillo = max(c.r, max(c.g, c.b));
      c *= smoothstep(0.15, 0.9, brillo);
      float rugosidad = texture2D(tRugosidad, vUv * repetir).g;
      gl_FragColor = vec4(c * fuerza * (1.0 - rugosidad * 0.85), 1.0);
    }`,
};

/**
 * `zona`: entre qué z de la cámara está activo. Fuera de ahí no se dibuja (y no cuesta el render extra):
 * así la cueva y el estudio no pagan cada uno el reflejo del otro.
 */
export default function PisoReflejante({
  ancho,
  largo,
  posicion,
  rugosidad,
  repetir,
  zona,
  fuerza = 0.3,
}: {
  ancho: number;
  largo: number;
  posicion: [number, number, number];
  rugosidad: Texture;
  repetir: [number, number];
  zona?: [number, number];
  fuerza?: number;
}) {
  const espejo = useMemo(() => {
    const r = new Reflector(new PlaneGeometry(ancho, largo), {
      shader: SHADER,
      textureWidth: 512,
      textureHeight: 1024,
      clipBias: 0.003,
    });
    const m = r.material as unknown as { uniforms: typeof SHADER.uniforms; blending: number; transparent: boolean; depthWrite: boolean };
    m.uniforms.tRugosidad.value = rugosidad;
    m.uniforms.repetir.value.set(...repetir);
    m.uniforms.paso.value = 1.2 / 512;
    m.uniforms.fuerza.value = fuerza;
    m.blending = AdditiveBlending;
    m.transparent = true;
    m.depthWrite = false;
    r.rotation.x = -Math.PI / 2;
    r.position.set(...posicion);
    return r;
  }, [ancho, largo, posicion, rugosidad, repetir, fuerza]);
  useEffect(() => () => espejo.dispose(), [espejo]);
  useFrame(({ camera }) => {
    if (zona) espejo.visible = camera.position.z >= zona[0] && camera.position.z <= zona[1];
  });
  return <primitive object={espejo} />;
}
