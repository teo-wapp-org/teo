import type { MetadataRoute } from "next";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://soyteo.app").replace(/\/$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/ayuda", "/privacidad", "/terminos", "/registro", "/login"],
        disallow: ["/app/", "/admin/", "/onboarding", "/cuenta", "/auth/", "/invitacion/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
