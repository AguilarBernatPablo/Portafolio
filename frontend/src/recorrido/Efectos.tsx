import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";

// Efectos sobre la imagen final: resplandor en lo que emite luz, viñeta y grano de película.
// En pantallas chicas se usa una versión más liviana (sin grano y con menos resolución de resplandor).
export default function Efectos({ liviano }: { liviano: boolean }) {
  return (
    <EffectComposer multisampling={liviano ? 0 : 4}>
      <Bloom mipmapBlur luminanceThreshold={0.75} luminanceSmoothing={0.2} intensity={liviano ? 0.9 : 1.15} radius={0.75} resolutionScale={liviano ? 0.5 : 1} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.28} darkness={0.72} />
      {liviano ? <></> : <Noise blendFunction={BlendFunction.OVERLAY} opacity={0.1} />}
    </EffectComposer>
  );
}
