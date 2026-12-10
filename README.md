# Portafolio · Pablo Aguilar Bernat

Mi portafolio personal, pensado para que un reclutador entienda en un minuto quién soy, vea mis proyectos y me pueda contactar.

Es una sola página: portada, proyectos, sobre mí, cómo trabajo, herramientas y contacto. Modo oscuro por defecto, con modo claro, y apariciones suaves que se desactivan con "reducir movimiento".

## Estructura

```
frontend/   Sitio en React 19 + TypeScript + Vite + Tailwind CSS 4
```

Todo el contenido (textos, proyectos, tecnologías) está en `frontend/src/data.ts`.

## Cómo correrlo

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173
npm run build    # revisa tipos y arma dist/
```

## Publicar en Vercel

Un proyecto de Vercel con Root Directory `frontend`. No necesita variables de entorno: el contacto es por mail, WhatsApp, LinkedIn y GitHub.

## Ramas

- `main`: lo publicado.
- `develop`: integración.
- `feature/*`: una rama por cambio.
