import { useState } from "react";

export type Theme = "dark" | "light";

// El tema guardado se aplica antes de pintar (script en index.html); esto solo lo cambia.
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.dataset.theme === "light" ? "light" : "dark",
  );

  const toggle = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", next === "dark" ? "#0b0a10" : "#f4f2f8");
    try {
      localStorage.setItem("tema", next);
    } catch {
      // Sin almacenamiento (modo privado): el cambio dura hasta recargar.
    }
    setTheme(next);
  };

  return { theme, toggle };
}
