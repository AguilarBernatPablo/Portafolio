import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// WhatsApp y LinkedIn necesitan la dirección completa de la imagen de vista previa.
// En Vercel se arma sola con el dominio de producción; en local queda relativa.
const site = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "";

const siteUrl = {
  name: "site-url",
  transformIndexHtml: (html) => html.replaceAll("%SITE%", site),
};

export default defineConfig({
  plugins: [react(), tailwindcss(), siteUrl],
});
