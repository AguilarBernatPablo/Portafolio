import { lazy, Suspense, useState } from "react";
import SitioSimple from "./SitioSimple";
import Cargando from "./recorrido/Cargando";
import { guardarModo, modoInicial, puede3D, type Modo } from "./lib/modo";

// El recorrido 3D se descarga aparte: quien ve la versión simple no baja Three.js.
const Recorrido = lazy(() => import("./recorrido/Recorrido"));

export default function App() {
  const [modo, setModo] = useState<Modo>(modoInicial);

  const cambiar = (m: Modo) => {
    guardarModo(m);
    window.scrollTo(0, 0);
    setModo(m);
  };

  if (modo === "3d") {
    return (
      <Suspense fallback={<Cargando />}>
        <Recorrido onVerSimple={() => cambiar("simple")} />
      </Suspense>
    );
  }
  return <SitioSimple onVer3D={puede3D() ? () => cambiar("3d") : undefined} />;
}
