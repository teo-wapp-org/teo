import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Check,
  CircleCheck,
  Clock,
  Coffee,
  HeartPulse,
  Layers,
  MessageCircle,
  Quote,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Users,
  Zap,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { getPlans } from "@/lib/data/plans";
import { getPublicConfig } from "@/lib/data/public-config";
import { PlanCard } from "@/components/plan-card";

const PASOS = [
  { icon: Store, title: "Carga tu negocio", text: "Productos, fotos, tiendas, horarios y formas de pago. Importa tu perfil de Google en un clic." },
  { icon: MessageCircle, title: "Conecta tu WhatsApp", text: "Inicia sesión con Facebook, verifica tu número y listo. Puedes seguir usando tu app." },
  { icon: Sparkles, title: "Teo atiende y vende", text: "Responde al instante, recomienda productos, arma el pedido y envía los datos de pago." },
  { icon: CircleCheck, title: "Tú confirmas el pago", text: "Revisas el comprobante desde tu panel, confirmas y Teo le avisa a tu cliente." },
];

const CASOS_DE_USO = [
  {
    icon: Coffee,
    rubro: "Cafeterías, panaderías y restaurantes",
    pregunta: "“¿Tienen combos de desayuno para envío al norte de Quito?”",
    accion: "Teo consulta el menú del día, confirma cobertura y horario, calcula el total con envío y envía los datos de transferencia.",
    resultado: "Pedidos armados en minutos incluso en hora pico.",
  },
  {
    icon: ShoppingBag,
    rubro: "Tiendas de ropa, calzado y accesorios",
    pregunta: "“¿Les queda la chaqueta verde en talla M y cuánto cuesta?”",
    accion: "Revisa variantes y stock real de tu catálogo, sugiere opciones similares si no hay talla y reserva el pedido.",
    resultado: "Menos preguntas repetitivas y más compras cerradas de noche.",
  },
  {
    icon: HeartPulse,
    rubro: "Farmacias, cosmética y bienestar",
    pregunta: "“¿A qué hora abren la sucursal de Urdesa y aceptan tarjeta?”",
    accion: "Responde horarios exactos por sucursal, métodos de pago aceptados y pasa a un asesor humano si es una consulta sensible.",
    resultado: "Respuestas seguras sin inventar información ni precios.",
  },
  {
    icon: Briefcase,
    rubro: "Servicios, clínicas y negocios locales",
    pregunta: "“Quiero cotizar el paquete completo para este sábado.”",
    accion: "Recoge los datos clave del cliente, prepara la cotización con tus tarifas y mueve el caso en el tablero para seguimiento.",
    resultado: "Ningún prospecto se pierde entre chats sin leer.",
  },
];

const ESTADOS = [
  { label: "Nuevo", cls: "bg-cta/20 text-foreground" },
  { label: "En conversación", cls: "bg-secondary text-secondary-foreground" },
  { label: "Cotización", cls: "bg-warning/20 text-foreground" },
  { label: "Esperando pago", cls: "bg-warning/35 text-foreground" },
  { label: "Venta cerrada", cls: "bg-cta text-cta-foreground" },
];

const BENEFICIOS = [
  { icon: Clock, title: "Responde en segundos, 24/7", text: "Ningún cliente se queda esperando, ni de madrugada ni en hora pico." },
  { icon: Layers, title: "Clientes por estado", text: "Un tablero tipo Kanban: ves quién está cotizando, quién debe pagar y quién necesita ayuda." },
  { icon: Users, title: "Tu equipo, siempre al mando", text: "Toma cualquier conversación cuando quieras. Teo te sugiere qué responder." },
  { icon: ShieldCheck, title: "Nunca inventa", text: "Precios, stock y horarios salen solo de lo que tú cargas. Si no sabe, te lo pasa." },
  { icon: Zap, title: "Listo en minutos", text: "Sin instalaciones ni técnicos. Te registras, cargas tu negocio y Teo empieza." },
  { icon: BarChart3, title: "Mide tus ventas", text: "Conversaciones, ventas cerradas y tiempo de respuesta en un solo lugar." },
];

type PilotTestimonial = {
  quote: string;
  author: string;
  business: string;
  city: string;
  metric: string;
};

/**
 * Testimonios verificados del programa piloto.
 * Cuando se incorporen citas aprobadas por los comercios piloto, se añaden aquí y se renderizan automáticamente.
 */
const TESTIMONIOS_PILOTO: PilotTestimonial[] = [];

const GARANTIAS_PILOTO = [
  "Onboarding asistido de 30 minutos para cargar tu catálogo y probar el simulador",
  "Inicio seguro en modo copiloto: tú revisas y apruebas antes de pasar a piloto automático",
  "Acompañamiento directo por WhatsApp con el equipo de Teo durante los primeros 30 días",
];

const PREGUNTAS = [
  { q: "¿Necesito un número nuevo?", a: "No necesariamente. Puedes conectar el número de tu negocio y seguir usando la app de WhatsApp Business en tu teléfono." },
  { q: "¿Teo escribe a mis clientes sin que me pregunten?", a: "No. Teo solo responde cuando un cliente te escribe. Las campañas llegarán más adelante y siempre con tu aprobación." },
  { q: "¿Qué pasa si Teo no sabe algo?", a: "Te pasa la conversación a ti o a tu equipo y te sugiere una respuesta. Nunca inventa precios ni productos." },
  { q: "¿Qué cuenta como mensaje?", a: "Solo las respuestas que escribe Teo. Los mensajes de tus clientes y los que envía tu equipo no cuentan." },
  { q: "¿Qué pasa si se me acaban los mensajes?", a: "Tu WhatsApp nunca se corta: Teo pasa a modo copiloto (sugiere y tú envías) hasta que subas de plan o compres un paquete extra." },
  { q: "¿Mis datos y los de mis clientes están seguros?", a: "Sí. Cada comercio tiene sus datos aislados, las credenciales se guardan cifradas y cumplimos con la Ley Orgánica de Protección de Datos Personales (LOPDP) de Ecuador." },
  { q: "¿Hay permanencia mínima o contratos largos?", a: "No. Empiezas gratis sin tarjeta y puedes cambiar de plan o cancelar en cualquier momento." },
];

export default async function LandingPage() {
  const [plans, pub] = await Promise.all([getPlans().catch(() => []), getPublicConfig()]);
  const trialDays = pub.trial_days;
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://soyteo.app").replace(/\/$/, "");

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "Teo",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: siteUrl,
      inLanguage: "es-EC",
      description: "Asistente inteligente para ventas por WhatsApp que responde 24/7, arma pedidos y organiza a tus clientes por estado.",
      offers: {
        "@type": "AggregateOffer",
        priceCurrency: "USD",
        lowPrice: "0",
        highPrice: String(plans.reduce((max, p) => Math.max(max, p.price_usd_month), 99)),
        offerCount: String(Math.max(plans.length, 4)),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: PREGUNTAS.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: f.a,
        },
      })),
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />

      {/* HERO */}
      <section className="relative overflow-hidden bg-navy text-navy-foreground">
        <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 size-96 rounded-full bg-cta/20 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-32 right-0 size-[28rem] rounded-full bg-secondary/20 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 md:grid-cols-[1.1fr_0.9fr] md:py-28">
          <div className="space-y-6">
            <Badge className="bg-cta/15 text-cta">Asistente inteligente para ventas por WhatsApp</Badge>
            <h1 className="text-4xl font-extrabold leading-[1.05] sm:text-5xl md:text-6xl">
              Convierte tus conversaciones en <span className="text-cta">ventas</span>.
            </h1>
            <p className="max-w-xl text-lg text-navy-foreground/80">
              Teo atiende el WhatsApp de tu negocio, responde al instante, arma el pedido y lo deja listo para el pago.
              Tú solo confirmas.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/registro" className={cn(buttonVariants({ variant: "cta" }), "h-12 px-6 text-base")}>
                Crear cuenta gratis <ArrowRight data-icon="inline-end" />
              </Link>
              <Link
                href="/login"
                className={cn(buttonVariants({ variant: "outline" }), "h-12 border-navy-foreground/30 bg-transparent px-6 text-base text-navy-foreground hover:bg-navy-foreground/10 hover:text-navy-foreground")}
              >
                Ya tengo cuenta
              </Link>
            </div>
            <p className="text-sm text-navy-foreground/60">
              {trialDays > 0 ? `${trialDays} días gratis · Sin tarjeta · Hecho para comercios en Ecuador` : "Sin tarjeta · Hecho para comercios en Ecuador"}
            </p>
          </div>

          {/* Mock del chat */}
          <div className="relative mx-auto w-full max-w-sm">
            <div className="rounded-3xl border border-navy-foreground/10 bg-[#0E2747] p-4 shadow-2xl">
              <div className="mb-4 flex items-center gap-3 border-b border-navy-foreground/10 pb-3">
                <Image src="/brand/personaje.png" alt="" width={320} height={327} className="size-10 rounded-full" />
                <div>
                  <p className="text-sm font-semibold">Café Ñandú</p>
                  <p className="text-xs text-cta">en línea · atendido por Teo</p>
                </div>
              </div>
              <div className="space-y-3 text-sm">
                <p className="ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-sm bg-[#1F5C4B] px-3 py-2">Hola! tienen torta de chocolate para hoy?</p>
                <p className="w-fit max-w-[85%] rounded-2xl rounded-bl-sm bg-navy-foreground/10 px-3 py-2">
                  ¡Hola! Sí, tenemos la torta de chocolate entera a $18 o por porción a $3,50. ¿Para retirar o te la enviamos?
                </p>
                <p className="ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-sm bg-[#1F5C4B] px-3 py-2">Entera, para envío a La Carolina</p>
                <p className="w-fit max-w-[85%] rounded-2xl rounded-bl-sm bg-navy-foreground/10 px-3 py-2">
                  Perfecto: torta entera $18 + envío $2,50 = <strong>$20,50</strong>. Te paso los datos para la transferencia.
                </p>
              </div>
            </div>
            <div className="absolute -bottom-5 left-2 rounded-xl bg-card px-3 py-2 text-xs font-semibold text-card-foreground shadow-lg sm:-left-6">
              <span className="mr-2 inline-block size-2 rounded-full bg-warning" /> Esperando pago · $20,50
            </div>
          </div>
        </div>
      </section>

      {/* CÓMO FUNCIONA */}
      <section id="como-funciona" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold sm:text-4xl">Así de simple</h2>
          <p className="mt-3 text-muted-foreground">De cero a vender por WhatsApp en minutos.</p>
        </div>
        <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {PASOS.map((p, i) => (
            <li key={p.title} className="rounded-2xl border border-border bg-card p-6 transition-shadow hover:shadow-md">
              <div className="mb-4 flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-secondary text-secondary-foreground">
                  <p.icon className="size-5" aria-hidden />
                </span>
                <span className="text-sm font-semibold text-muted-foreground">Paso {i + 1}</span>
              </div>
              <h3 className="text-lg font-semibold">{p.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{p.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* CASOS DE USO POR RUBRO */}
      <section id="casos-de-uso" className="scroll-mt-20 bg-card">
        <div className="mx-auto max-w-6xl px-4 py-20">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="secondary" className="mb-3">Casos de uso por rubro</Badge>
            <h2 className="text-3xl font-bold sm:text-4xl">Adaptado a cómo vende tu negocio</h2>
            <p className="mt-3 text-muted-foreground">
              Teo aprende tu catálogo, tus horarios y tus políticas para atender como tu mejor vendedor.
            </p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {CASOS_DE_USO.map((c) => (
              <article key={c.rubro} className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-background p-6 transition-shadow hover:shadow-md">
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-navy text-cta">
                      <c.icon className="size-5" aria-hidden />
                    </span>
                    <h3 className="text-lg font-semibold">{c.rubro}</h3>
                  </div>
                  <p className="rounded-xl border border-border/80 bg-card px-4 py-3 text-sm italic text-foreground">
                    {c.pregunta}
                  </p>
                  <p className="text-sm text-muted-foreground">{c.accion}</p>
                </div>
                <p className="flex items-center gap-2 border-t border-border pt-3 text-xs font-semibold text-success-foreground">
                  <Check className="size-4 shrink-0" aria-hidden /> {c.resultado}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* PANEL */}
      <section className="mx-auto max-w-6xl px-4 py-20">
        <div className="grid items-center gap-12 md:grid-cols-2">
          <div className="space-y-4">
            <h2 className="text-3xl font-bold sm:text-4xl">Organiza tus clientes, vende más.</h2>
            <p className="text-muted-foreground">
              Cada conversación es un caso que avanza solo por tu tablero. Sabes en todo momento quién está cotizando,
              quién debe pagar y quién necesita tu atención. Respondes desde el panel y el mensaje llega a WhatsApp.
            </p>
            <div className="flex flex-wrap gap-2" aria-label="Estados de un caso">
              {ESTADOS.map((e) => (
                <span key={e.label} className={cn("rounded-full px-3 py-1 text-xs font-semibold", e.cls)}>{e.label}</span>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 rounded-2xl border border-border bg-card p-4" aria-hidden>
            {[
              { t: "En conversación", c: "bg-secondary", n: ["María P.", "Jorge L."] },
              { t: "Esperando pago", c: "bg-warning/35", n: ["Ana R. · $20,50", "Luis M. · $42"] },
              { t: "Venta cerrada", c: "bg-cta", n: ["Carla V. · $15", "Pedro S. · $60", "Sofía T. · $9"] },
            ].map((col) => (
              <div key={col.t} className="space-y-2">
                <p className="truncate text-xs font-semibold text-muted-foreground">{col.t}</p>
                {col.n.map((n) => (
                  <div key={n} className="rounded-lg border border-border bg-background p-2 shadow-xs">
                    <span className={cn("mb-1 block h-1.5 w-8 rounded-full", col.c)} />
                    <p className="truncate text-xs font-medium">{n}</p>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BENEFICIOS */}
      <section className="bg-card">
        <div className="mx-auto max-w-6xl px-4 py-20">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {BENEFICIOS.map((b) => (
              <div key={b.title} className="flex gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-navy text-cta">
                  <b.icon className="size-5" aria-hidden />
                </span>
                <div>
                  <h3 className="font-semibold">{b.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{b.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIOS Y PROGRAMA PILOTO */}
      <section id="piloto" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20">
        {TESTIMONIOS_PILOTO.length > 0 ? (
          <>
            <div className="mx-auto max-w-2xl text-center">
              <Badge variant="secondary" className="mb-3">Comercios que venden con Teo</Badge>
              <h2 className="text-3xl font-bold sm:text-4xl">Resultados reales del piloto</h2>
            </div>
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {TESTIMONIOS_PILOTO.map((t) => (
                <figure key={t.business} className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-6">
                  <div className="space-y-3">
                    <Quote className="size-6 text-muted-foreground/60" aria-hidden />
                    <blockquote className="text-sm leading-relaxed text-foreground">“{t.quote}”</blockquote>
                  </div>
                  <figcaption className="border-t border-border pt-4">
                    <p className="text-sm font-semibold">{t.author}</p>
                    <p className="text-xs text-muted-foreground">{t.business} · {t.city}</p>
                    <p className="mt-2 text-xs font-semibold text-success-foreground">{t.metric}</p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </>
        ) : (
          <div className="grid items-center gap-8 rounded-3xl border border-border bg-card p-8 md:grid-cols-[1.2fr_0.8fr] md:p-10">
            <div className="space-y-4">
              <Badge variant="secondary">Programa piloto · Ecuador</Badge>
              <h2 className="text-2xl font-bold sm:text-3xl">Sé uno de los primeros comercios en vender con Teo</h2>
              <p className="text-muted-foreground">
                Estamos acompañando personalmente a los primeros comercios piloto para medir resultados reales en
                tiempo de respuesta y ventas cerradas por WhatsApp.
              </p>
              <ul className="space-y-2.5 text-sm">
                {GARANTIAS_PILOTO.map((g) => (
                  <li key={g} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 size-4 shrink-0 text-success-foreground" aria-hidden />
                    <span>{g}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-navy p-6 text-navy-foreground">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-cta">Cupos limitados</p>
                <p className="text-xl font-bold">Arranca hoy con tu catálogo en el simulador</p>
                <p className="text-sm text-navy-foreground/80">
                  Prueba cómo responde Teo con tus propios productos antes de conectarlo a tus clientes reales.
                </p>
              </div>
              <Link href="/registro" className={cn(buttonVariants({ variant: "cta" }), "h-11 w-full justify-center text-sm")}>
                Postular mi comercio <ArrowRight data-icon="inline-end" />
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* PRECIOS */}
      <section id="precios" className="scroll-mt-20 bg-card">
        <div className="mx-auto max-w-6xl px-4 py-20">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold sm:text-4xl">Planes que crecen contigo</h2>
            <p className="mt-3 text-muted-foreground">
              Pagas por las respuestas de Teo. Los mensajes de tus clientes y de tu equipo no cuentan.
            </p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {plans.map((p) => (
              <PlanCard key={p.id} plan={p} trialDays={trialDays} />
            ))}
          </div>
          <p className="mt-8 text-center text-sm text-muted-foreground">
            Precios en USD. Pago anual: 2 meses gratis. ¿Necesitas más? Paquetes de mensajes extra en cualquier plan.
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section id="preguntas" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-20">
        <h2 className="text-center text-3xl font-bold sm:text-4xl">Preguntas frecuentes</h2>
        <div className="mt-10 divide-y divide-border rounded-2xl border border-border bg-card">
          {PREGUNTAS.map((f) => (
            <details key={f.q} className="group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                {f.q}
                <span aria-hidden className="text-muted-foreground transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="px-4 pb-20">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 rounded-3xl bg-navy px-6 py-14 text-center text-navy-foreground">
          <Image src="/brand/personaje.png" alt="Teo, el asistente" width={320} height={327} className="size-20 rounded-2xl" />
          <h2 className="text-3xl font-bold sm:text-4xl">¡Hola! Soy Teo. ¿Vendemos?</h2>
          <p className="max-w-xl text-navy-foreground/80">Crea tu cuenta, carga tu negocio y deja que tu WhatsApp trabaje por ti.</p>
          <Link href="/registro" className={cn(buttonVariants({ variant: "cta" }), "h-12 px-8 text-base")}>
            Crear cuenta gratis <ArrowRight data-icon="inline-end" />
          </Link>
        </div>
      </section>
    </>
  );
}
