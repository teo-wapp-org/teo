import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/app",
    name: "Teo · Asistente de ventas por WhatsApp",
    short_name: "Teo",
    description: "Asistente inteligente que atiende el WhatsApp de tu negocio, arma pedidos y organiza a tus clientes por estado.",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#F5F8FC",
    theme_color: "#0B1F3A",
    lang: "es-VE",
    categories: ["business", "productivity"],
    icons: [
      {
        src: "/brand/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/brand/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/brand/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Abrir panel",
        short_name: "Panel",
        url: "/app",
      },
      {
        name: "Centro de ayuda",
        short_name: "Ayuda",
        url: "/ayuda",
      },
    ],
  };
}
