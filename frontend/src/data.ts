import pablo from "./assets/pablo.webp";
import atardecer from "./assets/atardecer.webp";
import noche from "./assets/noche.webp";
import inmoPortada from "./assets/inmo-portada.webp";
import inmoCatalogo from "./assets/inmo-catalogo.webp";
import levoApp from "./assets/levo-app.webp";
import levoInicio from "./assets/levo-inicio.webp";
import levoComida from "./assets/levo-comida.webp";
import levoProgreso from "./assets/levo-progreso.webp";
import levoEntrenador from "./assets/levo-entrenador.webp";
import levoEjercicio from "./assets/levo-ejercicio.webp";
import levoPerfil from "./assets/levo-perfil.webp";

// Todo lo que dice el sitio sobre mí está acá: para actualizarlo, se cambia este archivo.

export const me = {
  name: "Pablo Aguilar Bernat",
  headline: "Estudiante avanzado de Analista en Sistemas · Desarrollo web con IA",
  place: "Oro Verde, Entre Ríos, Argentina",
  email: "pablobernat25@gmail.com",
  phoneLabel: "+54 343 506-1712",
  phoneHref: "tel:+543435061712",
  whatsapp: "https://wa.me/5493435061712",
  linkedin: "https://www.linkedin.com/in/pablo-aguilar-bernat-a546a7452",
  github: "https://github.com/AguilarBernatPablo",
};

// Textos que usan las dos versiones del sitio (la simple y el recorrido 3D).
export const intro = {
  short: "Estudiante avanzado de Analista en Sistemas. Hago páginas y aplicaciones web con IA.",
  hello: "Hola, soy Pablo.",
  lines: [
    "Estudio Analista en Sistemas y me faltan 4 finales para recibirme.",
    "Hago páginas y aplicaciones web apoyándome en IA.",
    "Y busco mi primera experiencia en un equipo.",
  ],
};

export const origin = {
  title: "De Entre Ríos",
  lines: [
    "Vivo en Oro Verde, Entre Ríos, al lado de Paraná y del río.",
    "Estudio Analista en Sistemas en la Universidad Adventista del Plata, en Libertador San Martín.",
    "Empecé en 2023 y estoy terminando la carrera.",
  ],
};

export const workflowLead = "Construyo con IA, pero cada cambio pasa por mí antes de llegar a producción.";
export const projectsLead = "Dos proyectos reales y online: uno para un cliente y uno propio.";
export const contactLead = "Busco mi primera experiencia en un equipo donde pueda construir con IA y seguir aprendiendo.";

export const images = {
  pablo: { src: pablo, width: 1086, height: 1448, alt: "Retrato de Pablo Aguilar Bernat con remera negra" },
  atardecer: { src: atardecer, width: 960, height: 1280, alt: "Atardecer sobre el río Paraná desde la costanera de Paraná, Entre Ríos" },
  noche: { src: noche, width: 1600, height: 967, alt: "La costanera de Paraná de noche, con las luces reflejadas en el río" },
  inmoPortada: { src: inmoPortada, width: 1440, height: 900, alt: "Portada del sitio de Araceli Balbuena Negocios Inmobiliarios: «Tu lugar en el centro de Entre Ríos»" },
  inmoCatalogo: { src: inmoCatalogo, width: 1440, height: 900, alt: "Catálogo de propiedades con filtros por operación, zona, tipo y precio" },
  levoApp: { src: levoApp, width: 2006, height: 1254, alt: "Tres pantallas de Levo en el celular: inicio con la rutina del día, una sesión de piernas publicada y el perfil en la comunidad" },
  levoInicio: { src: levoInicio, width: 195, height: 422, alt: "Inicio de Levo con la rutina del día y el botón para empezar a entrenar" },
  levoComida: { src: levoComida, width: 195, height: 422, alt: "Pantalla de comida con las calorías del día y el registro por foto" },
  levoProgreso: { src: levoProgreso, width: 195, height: 422, alt: "Pantalla de progreso con peso actual, tendencia e IMC" },
  levoEntrenador: { src: levoEntrenador, width: 195, height: 422, alt: "Entrenador con IA que responde con tu historial de entrenamientos y comidas" },
  levoEjercicio: { src: levoEjercicio, width: 195, height: 422, alt: "Ejercicio en curso con video, músculos que trabaja y series" },
  levoPerfil: { src: levoPerfil, width: 195, height: 422, alt: "Perfil en la comunidad con publicaciones, seguidores y seguidos" },
};

export type ImageKey = keyof typeof images;

// Fotos de Wikimedia Commons: la licencia pide nombrar autor y licencia.
export const credits = [
  {
    what: "Atardecer en la costanera de Paraná",
    author: "Mariposa de madera",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    source: "https://commons.wikimedia.org/wiki/File:Atardecer_en_la_costanera_de_Paran%C3%A1,_Entre_R%C3%ADos.jpg",
  },
  {
    what: "La costanera de Paraná de noche",
    author: "Jorge Suarez Verdier",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    source: "https://commons.wikimedia.org/wiki/File:Ciudad_de_Paran%C3%A1,_Vista_Nocturna_de_la_Costanera,_Enero_2010.jpg",
  },
];

export interface Project {
  id: string;
  name: string;
  kind: string;
  dates: string;
  image: ImageKey;
  second?: ImageKey;
  screens?: ImageKey[];
  lines: string[];
  summary: string;
  groups: { title: string; items: string[] }[];
  role: string;
  stack: string[];
  links: { label: string; href: string }[];
}

export const projects: Project[] = [
  {
    id: "inmobiliaria",
    name: "Negocios Inmobiliarios",
    kind: "Sitio web y sistema de gestión · cliente real",
    dates: "2026 – actualidad",
    image: "inmoPortada",
    second: "inmoCatalogo",
    lines: [
      "Un sitio y un sistema de gestión para una inmobiliaria real de Libertador San Martín.",
      "Lideré un equipo de 5 estudiantes durante 5 sprints de Scrum.",
      "Diseñé las interfaces y desarrollé el backend.",
    ],
    summary:
      "Proyecto universitario para Araceli Balbuena Negocios Inmobiliarios: venta, alquiler y estadías por día, con un panel para que la inmobiliaria maneje todo su trabajo.",
    groups: [
      {
        title: "Para los clientes",
        items: [
          "Catálogo con filtros, mapa, comparador y avisos por mail cuando entra una propiedad que coincide con su búsqueda.",
          "Agenda de visitas con horarios libres y recordatorio automático.",
          "Reserva de estadías por día con seña o pago total por Mercado Pago o transferencia.",
          "Solicitudes de alquiler o compra con carga de documentación cifrada, y publicación de propiedades por parte de los dueños.",
        ],
      },
      {
        title: "Para la inmobiliaria",
        items: [
          "Panel con propiedades, visitas, reservas, solicitudes, contratos generados a partir de las solicitudes y cobro mensual de alquileres con recibo.",
          "Estadísticas, exportación a Excel y empleados con permisos por sección.",
        ],
      },
    ],
    role: "Líder del equipo: repartí las tareas, revisé los pull requests e integré en develop y main. Además fui desarrollador full stack.",
    stack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Node.js", "Express", "MongoDB Atlas", "Vercel", "Git y GitHub", "+250 pruebas automáticas"],
    links: [{ label: "Ver el sitio", href: "https://negocios-inmobiliarios.vercel.app" }],
  },
  {
    id: "levo",
    name: "Levo",
    kind: "App web de entrenamiento, nutrición y progreso",
    dates: "2026 – actualidad",
    image: "levoApp",
    screens: ["levoInicio", "levoEjercicio", "levoComida", "levoProgreso", "levoEntrenador", "levoPerfil"],
    lines: [
      "Una app para entrenar, comer mejor y ver el progreso, pensada para el celular.",
      "La diseñé y la desarrollé de punta a punta.",
      "Ya funciona online, con una versión de prueba abierta.",
    ],
    summary:
      "Levo junta entrenamiento, nutrición y comunidad en una sola app instalable. Está en desarrollo y la construyo con agentes de IA: defino cada funcionalidad, reviso cada cambio por pull request y decido qué entra a producción.",
    groups: [
      {
        title: "Qué hace",
        items: [
          "Rutinas y registro de entrenamientos a pantalla completa: series, pesos y descansos con temporizador.",
          "Comidas por foto: la IA (Gemini) reconoce los alimentos y los valores nutricionales salen de bases confiables (USDA y Open Food Facts).",
          "Escaneo de código de barras, con guardado de los productos propios.",
          "Objetivos de calorías y macros con fórmulas validadas (Mifflin-St Jeor).",
          "Progreso: peso, medidas, fotos y récords personales.",
          "Entrenador con IA que responde con los datos reales del usuario.",
          "Comunidad: mural, comentarios, mensajes directos y notificaciones push.",
          "Misiones diarias, rachas y niveles para sostener el hábito.",
        ],
      },
      {
        title: "Cómo está hecha",
        items: [
          "Backend en Node.js con Express y MongoDB Atlas; frontend en JavaScript como app instalable (PWA).",
          "Validación de datos en el servidor, aislamiento entre usuarios y migraciones seguras.",
          "Pruebas unitarias, de integración y de punta a punta con navegador real, en GitHub Actions antes de cada cambio.",
          "Versión de prueba en Render, con despliegue automático desde GitHub.",
        ],
      },
    ],
    role: "Proyecto propio: diseño, desarrollo y decisiones de producto.",
    stack: ["JavaScript", "Node.js", "Express", "MongoDB Atlas", "PWA", "Gemini API", "GitHub Actions", "Render"],
    links: [{ label: "Probar Levo", href: "https://levo-2pst.onrender.com/" }],
  },
];

export const stack = [
  { area: "Frontend", items: ["Next.js", "React", "TypeScript", "JavaScript", "Tailwind CSS", "PWA"] },
  { area: "Backend y datos", items: ["Node.js", "Express", "MongoDB Atlas"] },
  { area: "Calidad y despliegue", items: ["Pruebas automáticas", "GitHub Actions", "Git y GitHub", "Vercel", "Render"] },
  { area: "Con IA", items: ["Claude Code", "GitHub Copilot", "Gemini API"] },
  { area: "Diseño", items: ["Experiencia de usuario (UX)", "Diseño de interfaces"] },
];

export const workflow = [
  { title: "Defino qué hay que construir", text: "Cada funcionalidad empieza escrita: qué tiene que hacer, para quién y cómo sé que está bien." },
  { title: "Construyo con IA", text: "Uso Claude Code y GitHub Copilot para avanzar rápido, cada cambio en su propia rama." },
  { title: "Reviso antes de integrar", text: "Leo cada cambio en un pull request, corro las pruebas y recién después lo integro en develop y en main." },
  { title: "Lo publico", text: "Despliegue automático en Vercel o Render, para que lo que está en GitHub sea lo que se ve online." },
];
