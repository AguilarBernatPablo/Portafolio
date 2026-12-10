import { useState } from "react";

const CLAVE = "aviso-3d";

function yaSeCerro() {
  try {
    return localStorage.getItem(CLAVE) === "cerrado";
  } catch {
    return false;
  }
}

// Aviso chico, abajo, que invita al recorrido. Al cerrarlo o entrar no vuelve a aparecer.
export default function AvisoRecorrido({ onEntrar }: { onEntrar: () => void }) {
  const [visible, setVisible] = useState(() => !yaSeCerro());
  if (!visible) return null;

  const cerrar = () => {
    try {
      localStorage.setItem(CLAVE, "cerrado");
    } catch {
      // Sin almacenamiento: se oculta hasta recargar.
    }
    setVisible(false);
  };

  return (
    <aside
      aria-label="Recorrido"
      className="fixed inset-x-3 bottom-3 z-40 rounded-[22px] bg-raised p-4 text-ink shadow-[inset_0_0_0_1px_var(--line),0_12px_40px_rgb(0_0_0/0.35)] sm:inset-x-auto sm:right-4 sm:bottom-4 sm:max-w-[360px] sm:p-5"
    >
      <p className="m-0 text-body leading-snug">Este portafolio también se puede ver como un recorrido: de una cueva hasta mi escritorio.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-accent min-h-11 px-5"
          onClick={() => {
            cerrar();
            onEntrar();
          }}
        >
          Entrar al recorrido
        </button>
        <button type="button" className="btn btn-soft min-h-11 px-5" onClick={cerrar}>
          Más tarde
        </button>
      </div>
    </aside>
  );
}
