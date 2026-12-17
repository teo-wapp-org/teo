/**
 * Artículos del Centro de Ayuda de Teo (#73).
 * 16 guías concisas en español (Venezuela) cubriendo WhatsApp, catálogo, operación, planes y buenas prácticas.
 */

export type HelpCategoryId = "whatsapp" | "catalogo" | "operacion" | "planes" | "buenas-practicas";

export type HelpCategory = {
  id: HelpCategoryId;
  label: string;
  description: string;
};

export type HelpSection = {
  heading: string;
  body?: string;
  bullets?: string[];
};

export type HelpArticle = {
  slug: string;
  category: HelpCategoryId;
  title: string;
  summary: string;
  readTime: string;
  keywords: string[];
  sections: HelpSection[];
};

export const HELP_CATEGORIES: HelpCategory[] = [
  { id: "whatsapp", label: "WhatsApp", description: "Conexión oficial, Embedded Signup y solución de errores." },
  { id: "catalogo", label: "Catálogo y negocio", description: "Productos, CSV/Excel, tiendas, horarios y formas de pago." },
  { id: "operacion", label: "Kanban y operación", description: "Casos, chat en vivo, sugerencias y confirmación de pagos." },
  { id: "planes", label: "Planes y cupos", description: "Cómo se cuentan los mensajes, cambios de plan y cancelación." },
  { id: "buenas-practicas", label: "Buenas prácticas", description: "Calidad del número, ventana de 24 h y políticas de Meta." },
];

export const HELP_ARTICLES: HelpArticle[] = [
  // ── 1. WHATSAPP (4 artículos) ──────────────────────────────────────────────
  {
    slug: "conectar-whatsapp-embedded-signup",
    category: "whatsapp",
    title: "Cómo conectar tu WhatsApp con Embedded Signup",
    summary: "Vincula tu número de negocio con la API oficial de Meta en menos de 5 minutos.",
    readTime: "3 min",
    keywords: ["whatsapp", "embedded signup", "facebook", "meta", "conectar", "numero"],
    sections: [
      {
        heading: "Antes de empezar",
        bullets: [
          "Ten acceso de administrador a tu cuenta de Facebook / Meta Business Portfolio.",
          "Ten a mano el teléfono donde recibirás el código de verificación por SMS o llamada.",
          "Asegúrate de haber completado los datos básicos de tu comercio en Configuración.",
        ],
      },
      {
        heading: "Pasos desde tu panel",
        bullets: [
          "Entra a Configuración → WhatsApp y haz clic en Conectar con Facebook.",
          "Selecciona o crea tu portafolio comercial y tu cuenta de WhatsApp Business (WABA).",
          "Confirma el número de teléfono e ingresa el código de 6 dígitos que envía Meta.",
          "Al terminar, Teo guardará tus credenciales cifradas y verás el estado Conectado.",
        ],
      },
      {
        heading: "Prueba rápida",
        body: "Envía un mensaje desde otro teléfono a tu número conectado. En segundos debería aparecer un caso nuevo en tu tablero Kanban.",
      },
    ],
  },
  {
    slug: "conexion-manual-whatsapp-cloud-api",
    category: "whatsapp",
    title: "Conexión manual con WhatsApp Cloud API",
    summary: "Usa tus credenciales de Meta for Developers si conectas tu número de prueba o cuenta propia.",
    readTime: "3 min",
    keywords: ["manual", "phone number id", "waba", "token", "cloud api", "developers"],
    sections: [
      {
        heading: "Datos que necesitas de Meta for Developers",
        bullets: [
          "Phone Number ID (identificador del número).",
          "WhatsApp Business Account ID (WABA ID).",
          "Token de acceso permanente de usuario del sistema con permisos whatsapp_business_messaging y whatsapp_business_management.",
        ],
      },
      {
        heading: "Cómo cargarlos en Teo",
        bullets: [
          "Ve a Configuración → WhatsApp → Conexión manual.",
          "Pega el Phone Number ID, el WABA ID y el token (se almacena cifrado en Vault).",
          "Guarda y verifica que aparezca el número conectado.",
        ],
      },
    ],
  },
  {
    slug: "errores-comunes-whatsapp",
    category: "whatsapp",
    title: "Errores comunes al conectar o enviar mensajes por WhatsApp",
    summary: "Diagnóstico rápido si el webhook no recibe mensajes o falla un envío.",
    readTime: "4 min",
    keywords: ["error", "no responde", "token expirado", "ventana", "webhook", "desconectado"],
    sections: [
      {
        heading: "Teo no responde cuando escribo al número",
        bullets: [
          "Revisa en Configuración → Teo que el asistente esté activo (modo automático) y no en pausa.",
          "Verifica en el detalle del caso que no esté tomado en modo Humano.",
          "Confirma en Configuración → WhatsApp que el estado sea Conectado.",
        ],
      },
      {
        heading: "Error de token expirado o permisos",
        body: "Los tokens temporales de Meta for Developers vencen a las 24 horas. Genera un token de usuario del sistema en Meta Business Manager o reconecta mediante Embedded Signup.",
      },
      {
        heading: "El número ya está en uso en otro proveedor",
        body: "Si tu número estaba conectado a otro BSP, primero desconéctalo allá o migra el número desde Meta Business antes de enlazarlo a Teo.",
      },
    ],
  },
  {
    slug: "usar-app-whatsapp-business-coexistencia",
    category: "whatsapp",
    title: "¿Puedo seguir usando la app de WhatsApp Business en mi teléfono?",
    summary: "Qué esperar al usar tu número con Teo y cómo evitar respuestas duplicadas.",
    readTime: "2 min",
    keywords: ["telefono", "coexistencia", "app", "numero actual", "duplicado"],
    sections: [
      {
        heading: "Cómo funciona",
        body: "Con la modalidad de coexistencia de Meta (disponible mediante Embedded Signup en números elegibles), puedes mantener tu número en la app de WhatsApp Business mientras Teo atiende desde la Cloud API.",
      },
      {
        heading: "Recomendación para tu equipo",
        bullets: [
          "Usa el panel de Teo para responder y confirmar pagos: así todo el equipo ve el historial completo y el estado del Kanban.",
          "Si decides responder manualmente a un cliente, cambia primero el caso a modo Humano para que Teo no responda encima.",
        ],
      },
    ],
  },

  // ── 2. CATÁLOGO Y NEGOCIO (4 artículos) ────────────────────────────────────
  {
    slug: "cargar-productos-y-variantes",
    category: "catalogo",
    title: "Cómo cargar productos, fotos y variantes en tu catálogo",
    summary: "Crea fichas claras para que Teo recomiende y cotice sin errores.",
    readTime: "3 min",
    keywords: ["catalogo", "productos", "variantes", "tallas", "fotos", "precio", "stock"],
    sections: [
      {
        heading: "Qué información usa Teo para vender",
        bullets: [
          "Nombre claro y categoría (ej. Tortas, Camisetas, Servicios).",
          "Precio exacto en USD y estado de disponibilidad / stock.",
          "Variantes (tallas, colores, sabores o tamaños) con su precio si cambia.",
          "Descripción corta con ingredientes, medidas o condiciones clave.",
        ],
      },
      {
        heading: "Buenas prácticas",
        body: "Mantén activos solo los productos que realmente vendes hoy. Si un producto se agota, márcalo sin stock en lugar de borrarlo: Teo informará con claridad y podrá sugerir alternativas.",
      },
    ],
  },
  {
    slug: "importar-catalogo-csv-excel",
    category: "catalogo",
    title: "Importar tu catálogo masivamente desde Excel o CSV",
    summary: "Sube decenas o cientos de productos en minutos desde una hoja de cálculo.",
    readTime: "3 min",
    keywords: ["excel", "csv", "importar", "masivo", "plantilla", "productos"],
    sections: [
      {
        heading: "Pasos para importar",
        bullets: [
          "Entra a Catálogo → Importar.",
          "Sube tu archivo .xlsx o .csv con columnas de nombre, precio, categoría y descripción.",
          "Revisa la vista previa antes de confirmar: Teo valida precios, duplicados y el límite de tu plan.",
          "Confirma la importación y agrega fotos a tus productos más vendidos.",
        ],
      },
      {
        heading: "Consejo de formato",
        body: "Usa precios numéricos en USD (p. ej. 18.50 o 18,50 sin texto extra) y evita filas vacías con subtítulos en medio de la tabla.",
      },
    ],
  },
  {
    slug: "tiendas-horarios-y-google-places",
    category: "catalogo",
    title: "Configurar tiendas, horarios e importar desde Google",
    summary: "Indica a Teo tus sucursales, dirección exacta y horarios de atención.",
    readTime: "2 min",
    keywords: ["tiendas", "sucursales", "horarios", "google places", "direccion", "mapa"],
    sections: [
      {
        heading: "Importar en un clic desde Google",
        body: "En Tiendas → Nueva tienda puedes buscar tu negocio en Google Places para prellenar nombre, dirección, teléfono y horario semanal. Revisa los datos antes de guardar.",
      },
      {
        heading: "Múltiples sucursales",
        body: "Si tienes más de un local, agrega cada sucursal con su propio horario y zona. Cuando un cliente pregunte dónde retirar o a qué hora cierran, Teo responderá con precisión según la sucursal.",
      },
    ],
  },
  {
    slug: "formas-de-pago-y-envios",
    category: "catalogo",
    title: "Configurar formas de pago, transferencias y políticas de envío",
    summary: "Define los datos bancarios y reglas de entrega que Teo compartirá al cerrar pedidos.",
    readTime: "3 min",
    keywords: ["pagos", "transferencia", "banco", "pichincha", "envio", "delivery", "efectivo"],
    sections: [
      {
        heading: "Formas de pago",
        bullets: [
          "Ve a Configuración → Formas de pago.",
          "Agrega transferencia bancaria (banco, tipo y número de cuenta, titular y cédula/RIF), efectivo, tarjeta o billeteras locales.",
          "Teo solo compartirá los datos de pago cuando el cliente confirme su pedido.",
        ],
      },
      {
        heading: "Envíos y políticas",
        body: "Detalla en Configuración → Negocio y en Configuración → Teo tus zonas de cobertura, costo de envío, tiempo estimado y políticas de cambios o devoluciones.",
      },
    ],
  },

  // ── 3. OPERACIÓN Y KANBAN (4 artículos) ────────────────────────────────────
  {
    slug: "coexistencia-whatsapp-business",
    category: "whatsapp",
    title: "Coexistencia: usar Teo y la app de WhatsApp Business en el mismo número",
    summary: "Cómo funciona la coexistencia oficial de Meta, la pausa automática cuando respondes desde el celular y cómo mantenerla activa.",
    readTime: "3 min",
    keywords: ["coexistencia", "celular", "app", "whatsapp business", "ecos", "pausa", "desinstalar"],
    sections: [
      {
        heading: "Qué es la coexistencia",
        body: "Con el modo coexistencia de Meta puedes seguir usando la app de WhatsApp Business en tu celular mientras Teo atiende tus ventas por la Cloud API oficial en el mismo número.",
      },
      {
        heading: "Qué pasa cuando respondes desde tu celular",
        bullets: [
          "Todo mensaje que escribes desde la app de WhatsApp Business aparece en el chat de Teo con la etiqueta Comercio (app), sin duplicados.",
          "Para no pisarse contigo, Teo pausa automáticamente sus respuestas en esa conversación apenas detecta tu mensaje.",
          "En Configuración → Teo puedes elegir si Teo se reactiva solo después de N horas sin mensajes tuyos (por ejemplo 4 horas) o únicamente cuando tú lo reactivas manualmente.",
        ],
      },
      {
        heading: "Límites y cuidado para que no se desconecte",
        bullets: [
          "Abre la app de WhatsApp Business en tu celular al menos una vez cada 14 días para que Meta mantenga la coexistencia activa.",
          "Si desinstalas la app o cambias el número a WhatsApp personal, la coexistencia se desconecta y deberás volver a vincular desde Configuración → WhatsApp.",
          "Los mensajes enviados desde la app no consumen tu cupo mensual de mensajes de Teo.",
        ],
      },
    ],
  },
  {
    slug: "tablero-kanban-de-casos",
    category: "operacion",
    title: "Cómo funciona el tablero Kanban de casos",
    summary: "Organiza automáticamente cada conversación desde el primer saludo hasta la venta cerrada.",
    readTime: "3 min",
    keywords: ["kanban", "casos", "estados", "esperando pago", "venta cerrada", "cotizacion"],
    sections: [
      {
        heading: "Estados de un caso",
        bullets: [
          "Nuevo: conversación recién llegada.",
          "En conversación: Teo o tu equipo están resolviendo dudas.",
          "Cotización: el cliente pidió precios o armó un posible pedido.",
          "Esperando pago: pedido confirmado; falta validar el comprobante.",
          "Venta cerrada: pago confirmado y pedido listo para despacho.",
        ],
      },
      {
        heading: "Mover tarjetas",
        body: "Teo actualiza el estado automáticamente según avanza el chat, y tú puedes arrastrar cualquier tarjeta entre columnas en cualquier momento.",
      },
    ],
  },
  {
    slug: "chat-en-vivo-y-control-humano",
    category: "operacion",
    title: "Usar el chat en vivo y tomar el control humano",
    summary: "Responde desde el panel a WhatsApp y decide cuándo interviene tu equipo.",
    readTime: "2 min",
    keywords: ["chat", "humano", "pausar teo", "operador", "asignar", "tiempo real"],
    sections: [
      {
        heading: "Tomar una conversación",
        bullets: [
          "Abre cualquier caso desde Casos o Conversaciones.",
          "Cambia el interruptor de Teo a Humano para atender directamente.",
          "Todo mensaje que envíes desde el panel sale por tu WhatsApp oficial al instante.",
          "Cuando termines, puedes devolver el caso a Teo o cerrarlo.",
        ],
      },
      {
        heading: "Escalamiento automático",
        body: "Si un cliente hace un reclamo complejo o pregunta algo que no está en tu configuración, Teo marca el caso como Requiere atención para que tu equipo actúe rápido.",
      },
    ],
  },
  {
    slug: "modo-copiloto-y-respuestas-sugeridas",
    category: "operacion",
    title: "Modo copiloto y respuestas sugeridas por Teo",
    summary: "Deja que Teo redacte las respuestas mientras tú revisas y decides qué enviar.",
    readTime: "2 min",
    keywords: ["copiloto", "sugerencias", "borrador", "ia", "revisar"],
    sections: [
      {
        heading: "Cuándo usar modo copiloto",
        bullets: [
          "Durante tus primeros días, para ganar confianza en el tono y las respuestas de Teo.",
          "En casos sensibles donde prefieres aprobar cada mensaje manualmente.",
          "Automáticamente si agotas tu cupo mensual de mensajes (así tu WhatsApp nunca se detiene).",
        ],
      },
      {
        heading: "Cómo usar las sugerencias",
        body: "Dentro del chat del caso haz clic en Sugerir respuesta. Teo redacta un mensaje basado en el historial y tu catálogo; puedes editarlo y enviarlo en un clic.",
      },
    ],
  },
  {
    slug: "revisar-comprobantes-y-confirmar-pagos",
    category: "operacion",
    title: "Revisar comprobantes de transferencia y confirmar pagos",
    summary: "Valida el pago en tu banco y cierra la venta desde el panel del caso.",
    readTime: "2 min",
    keywords: ["comprobante", "pago", "transferencia", "confirmar", "cerrar venta"],
    sections: [
      {
        heading: "Flujo recomendado",
        bullets: [
          "Revisa la columna Esperando pago en tu tablero Kanban.",
          "Abre el caso y verifica el monto y la imagen del comprobante enviada por el cliente contra tu banca móvil.",
          "Haz clic en Confirmar pago: el caso pasa a Venta cerrada y queda registrado en tus métricas.",
          "Envía confirmación al cliente con el horario de retiro o despacho.",
        ],
      },
      {
        heading: "Vencimiento automático",
        body: "Si un cliente deja un pedido en Esperando pago sin enviar comprobante tras el plazo configurado, Teo marca el caso automáticamente para que tu tablero siga limpio.",
      },
    ],
  },

  // ── 4. PLANES Y CUPOS (2 artículos) ────────────────────────────────────────
  {
    slug: "planes-mensajes-y-cupos",
    category: "planes",
    title: "Planes, qué cuenta como mensaje y qué pasa si agotas tu cupo",
    summary: "Entiende exactamente cómo se mide tu consumo mensual en Teo.",
    readTime: "3 min",
    keywords: ["planes", "mensajes", "cupo", "limite", "gratis", "emprende", "negocio", "pro"],
    sections: [
      {
        heading: "Qué cuenta como mensaje",
        bullets: [
          "Solo cuentan las respuestas que envía automáticamente Teo.",
          "Los mensajes que escriben tus clientes NO cuentan.",
          "Los mensajes que envía tu equipo desde el panel NO cuentan.",
        ],
      },
      {
        heading: "¿Qué pasa si llego al 100 % del cupo?",
        body: "Tu WhatsApp nunca se desconecta ni pierdes mensajes. Teo pasa automáticamente a modo copiloto (te sugiere qué responder y tú envías) hasta el siguiente ciclo, o hasta que subas de plan o agregues un paquete extra.",
      },
    ],
  },
  {
    slug: "facturacion-cambios-y-cancelacion",
    category: "planes",
    title: "Facturación en USD, cambios de plan y cancelación",
    summary: "Sin contratos largos ni permanencia mínima: cambia o cancela cuando lo necesites.",
    readTime: "2 min",
    keywords: ["facturacion", "usd", "anual", "cancelar", "cambiar plan", "sri"],
    sections: [
      {
        heading: "Pagos y ciclos",
        bullets: [
          "Todos los precios están en dólares estadounidenses (USD).",
          "Puedes pagar mensual o anual (el plan anual incluye 2 meses gratis).",
          "Si subes de plan, los nuevos límites de mensajes, productos, tiendas y usuarios se aplican de inmediato.",
        ],
      },
      {
        heading: "Cancelación",
        body: "Puedes cancelar en cualquier momento sin penalidades. Mantienes acceso a tu plan hasta el final del período ya pagado y puedes exportar tus datos cuando lo necesites.",
      },
    ],
  },

  // ── 5. BUENAS PRÁCTICAS (2 artículos) ──────────────────────────────────────
  {
    slug: "cuidar-calidad-numero-whatsapp",
    category: "buenas-practicas",
    title: "Calidad de tu número y límites de mensajería en WhatsApp",
    summary: "Mantén tu calificación en Alta (verde), entiende los niveles diarios de Meta y evita restricciones.",
    readTime: "4 min",
    keywords: ["calidad", "limite", "tier", "bloqueo", "spam", "meta", "politicas", "numero", "opt-in", "250", "1k"],
    sections: [
      {
        heading: "Qué significan la calidad y el límite de mensajería",
        bullets: [
          "Calidad Alta (verde), Media (amarilla) o Baja (roja): Meta la calcula según si tus clientes bloquean o reportan tu número en los últimos 7 días.",
          "Límite de mensajería (tiers): tope de conversaciones iniciadas por tu negocio en 24 horas (250 → 1.000 → 10.000 → 100.000 → Ilimitado).",
          "Los mensajes que responden a clientes que te escribieron primero (ventana de 24 h) son los más seguros y no suelen disparar restricciones.",
        ],
      },
      {
        heading: "Cómo subir tu límite automáticamente",
        bullets: [
          "Verifica tu negocio en Meta Business Portfolio (esto habilita pasar de 250 a 1.000 clientes/día).",
          "Mantén la calidad en Alta (verde) y un volumen constante de conversaciones saludables durante 7 días: Meta sube tu tier automáticamente.",
        ],
      },
      {
        heading: "Reglas clave para mantener calidad Alta",
        bullets: [
          "Nunca envíes mensajes masivos no solicitados: Teo solo responde a clientes que te escriben primero.",
          "No vendas productos prohibidos por la Política de Comercio de Meta (armas, medicamentos controlados sin receta, tabaco, etc.).",
          "Mantén tu catálogo y precios actualizados para evitar frustración y reportes de usuarios.",
          "Responde rápido los casos escalados a humano para que el cliente no marque el chat como spam.",
        ],
      },
      {
        heading: "Qué hacer si baja a Media (amarilla) o Baja (roja)",
        body: "Si tu panel muestra calidad Media o Baja, pausa cualquier envío proactivo, revisa los chats recientes con reclamos, corrige tu información de catálogo o tiempos de entrega y escríbenos a soporte para ayudarte a recuperarla antes de que Meta reduzca tu límite.",
      },
    ],
  },
  {
    slug: "ventana-24-horas-whatsapp",
    category: "buenas-practicas",
    title: "Cómo funciona la ventana de 24 horas de WhatsApp",
    summary: "Por qué Meta limita los mensajes libres tras 24 horas sin respuesta del cliente.",
    readTime: "2 min",
    keywords: ["ventana", "24 horas", "plantillas", "meta", "no puedo responder"],
    sections: [
      {
        heading: "La regla de las 24 horas",
        body: "En WhatsApp Cloud API, cada vez que un cliente te escribe se abre una ventana de atención al cliente de 24 horas. Durante ese lapso puedes enviar respuestas libres (tanto Teo como tu equipo) sin restricciones.",
      },
      {
        heading: "¿Qué pasa después de 24 horas?",
        body: "Si pasaron más de 24 horas desde el último mensaje del cliente, Meta bloquea los mensajes de texto libre para evitar spam. Teo te avisa en el panel cuando la ventana expiró para que no intentes envíos que fallarán; en cuanto el cliente vuelva a escribir, la ventana se reabre automáticamente.",
      },
    ],
  },
];

export function getHelpArticle(slug: string): HelpArticle | undefined {
  return HELP_ARTICLES.find((a) => a.slug === slug);
}

export function searchHelpArticles(query: string, category: HelpCategoryId | "all" = "all"): HelpArticle[] {
  const q = query.trim().toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
  return HELP_ARTICLES.filter((a) => {
    if (category !== "all" && a.category !== category) return false;
    if (!q) return true;
    const haystack = [a.title, a.summary, ...a.keywords, ...a.sections.map((s) => `${s.heading} ${s.body ?? ""} ${(s.bullets ?? []).join(" ")}`)]
      .join(" ")
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "");
    return haystack.includes(q);
  });
}
