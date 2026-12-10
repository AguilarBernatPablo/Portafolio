import { lazy, Suspense, useState } from "react";
import SitioSimple from "./SitioSimple";
import Cargando from "./recorrido/Cargando";
import { guardarModo, modoInicial, puede3D, type Modo } from "./lib/modo";
import type { Version } from "./components/SelectorVersion";

// El recorrido se descarga aparte: quien ve la versión clásica no baja sus escenas.
const Recorrido = lazy(() => import("./recorrido/Recorrido"));

export default function App() {
  const [modo, setModo] = useState<Modo>(modoInicial);
  const [se3D] = useState(puede3D);

  const version: Version = {
    actual: modo,
    puede3D: se3D,
    cambiar: (m) => {
      guardarModo(m);
      window.scrollTo(0, 0);
      setModo(m);
    },
  };

  if (modo === "3d") {
    return (
      <Suspense fallback={<Cargando />}>
        <Recorrido version={version} />
      </Suspense>
    );
  }
  return <SitioSimple version={version} />;
}
