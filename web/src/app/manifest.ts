import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Teo · Asistente de ventas por WhatsApp",
    short_name: "Teo",
    description: "Asistente inteligente que atiende el WhatsApp de tu negocio, arma pedidos y organiza a tus clientes por estado.",
    start_url: "/app",
    display: "standalone",
    background_color: "#F5F8FC",
    theme_color: "#0B1F3A",
    lang: "es-EC",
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
  };
}
