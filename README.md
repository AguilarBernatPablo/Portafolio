# Portafolio · Pablo Aguilar Bernat

Mi portafolio personal: quién soy, cómo trabajo, mis proyectos y con qué tecnologías trabajo.

Es una sola página con scroll lento. Cada parte arranca con una imagen en una ventana chica que se abre hasta ocupar la pantalla mientras bajás, y la información aparece de a poco encima.

## Estructura

```
frontend/   Sitio en React 19 + TypeScript + Vite + Tailwind CSS 4 (Lenis para el scroll suave)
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
