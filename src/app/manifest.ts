import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mesa Sana — Recetario Interactivo",
    short_name: "Mesa Sana",
    description:
      "Recetario chileno Sin Gluten, Sin Azúcar y Antiinflamatorio con Menú Semanal y Mi Libreta de Control.",
    start_url: "/app",
    display: "standalone",
    background_color: "#f7f9f4",
    theme_color: "#113726",
    lang: "es-CL",
    icons: [
      {
        src: "/icons/app-icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/app-icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
