import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"], weight: ["500", "600", "700", "800"] });

export const viewport: Viewport = {
  viewportFit: "cover",
  // Android/Chrome: el teclado redimensiona el contenido en lugar de taparlo
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F5F8FC" },
    { media: "(prefers-color-scheme: dark)", color: "#07152A" },
  ],
};

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://soyteo.app").replace(/\/$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Teo · Convierte tus conversaciones en ventas", template: "%s · Teo" },
  description: "Teo es el asistente inteligente que atiende el WhatsApp de tu negocio 24/7, arma pedidos, organiza a tus clientes por estado y te ayuda a vender más.",
  keywords: [
    "asistente WhatsApp IA",
    "ventas por WhatsApp Venezuela",
    "bot WhatsApp comercios",
    "CRM WhatsApp Kanban",
    "automatizar pedidos WhatsApp",
    "Teo",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "es_VE",
    url: "/",
    siteName: "Teo",
    title: "Teo · Convierte tus conversaciones en ventas",
    description: "Atiende el WhatsApp de tu negocio al instante 24/7, recomienda productos, arma el pedido y organiza a tus clientes por estado.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Teo · Convierte tus conversaciones en ventas",
    description: "Asistente inteligente para ventas por WhatsApp. Responde 24/7, arma pedidos y organiza a tus clientes.",
  },
  robots: {
    index: true,
    follow: true,
  },
  appleWebApp: {
    capable: true,
    title: "Teo",
    statusBarStyle: "black-translucent",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" suppressHydrationWarning className={`${inter.variable} ${jakarta.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          {children}
          <Toaster richColors position="top-right" />
        </ThemeProvider>
      </body>
    </html>
  );
}
