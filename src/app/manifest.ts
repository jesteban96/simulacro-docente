import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Simulacro Docente · práctica independiente",
    short_name: "Simulacro",
    description: "Práctica independiente para el concurso docente. No está vinculada a la CNSC ni garantiza resultados.",
    start_url: "/inicio",
    display: "standalone",
    background_color: "#fafaf9",
    theme_color: "#0f766e",
    lang: "es-CO",
    icons: [
      { src: "/iconos/192", sizes: "192x192", type: "image/png" },
      { src: "/iconos/512", sizes: "512x512", type: "image/png" },
      { src: "/iconos/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
