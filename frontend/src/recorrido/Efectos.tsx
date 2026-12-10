import { Bloom, EffectComposer, N8AO, Noise, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";

// Efectos sobre la imagen final:
// - Oclusión ambiental (N8AO): sombras de contacto en rincones y debajo de los objetos.
// - Resplandor solo en lo que pasa del umbral (luces y portal).
// - Tone mapping AgX: colores más naturales que ACES en las luces fuertes.
// En la versión liviana (celular o equipo lento) no hay oclusión ni grano y el resplandor va a menos resolución.
export default function Efectos({ liviano }: { liviano: boolean }) {
  return (
    <EffectComposer multisampling={liviano ? 0 : 4}>
      {liviano ? <></> : <N8AO aoRadius={0.6} distanceFalloff={0.6} intensity={2.2} quality="medium" halfRes depthAwareUpsampling />}
      <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.08} intensity={liviano ? 0.9 : 1.25} radius={0.8} resolutionScale={liviano ? 0.5 : 1} />
      <ToneMapping mode={ToneMappingMode.AGX} />
      <Vignette offset={0.28} darkness={0.65} />
      {liviano ? <></> : <Noise blendFunction={BlendFunction.OVERLAY} opacity={0.08} />}
    </EffectComposer>
  );
}
