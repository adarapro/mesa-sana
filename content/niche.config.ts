export const nicheConfig = {
  id: "mesa-sana",
  brandName: "Mesa Sana",
  tagline: "Sin Gluten, Sin Azúcar y Antiinflamatoria con sabor chileno real",
  locale: "es-CL",
  currency: {
    code: "CLP",
    symbol: "$",
    decimals: 0,
  },
  theme: {
    bgCanvas: "#FAF8F5",
    bgSurface: "#FFFFFF",
    borderWarm: "#E8E0D5",
    primary: "#3D6B2C",
    primaryDark: "#2D5A43",
    primarySoft: "#EEF4EA",
    accentWarm: "#C86D44",
    textPrimary: "#1F2922",
    textSecondary: "#5A655D",
  },
  plans: {
    esencial: {
      name: "Recetario Inicial",
      price: 4700,
      compareAtPrice: 14900,
      recipeCountLabel: "40 recetas en las 7 categorías",
      highlights: [
        "40 recetas reales (Desayuno, Almuerzo, Once, Cena, Postres, Snacks y Batidos)",
        "Incluye Marraqueta, Hallulla y Pan Amasado sin gluten + Queque sano",
        "Buscador «¿Qué tengo en mi cocina?» + Plan B de harinas en Chile",
        "Lista de Súper automática + Temporizador + Descargar/Imprimir receta",
      ],
    },
    completo: {
      name: "Recetario Completo",
      price: 7700,
      compareAtPrice: 22900,
      recipeCountLabel: "75 recetas + Menú Semanal + Mi Libreta",
      highlights: [
        "Todo lo del Recetario Inicial + 35 recetas extra de Panadería, Almuerzos y Queques",
        "Menú Semanal Completo (Desayuno, Almuerzo, Once, Cena y Postre)",
        "Mi Libreta de Control Diario (fecha, hora, Baja/Normal/Alta y notas)",
        "Guía completa de harinas chilenas + Imprimir Menú Semanal",
      ],
    },
    vip: {
      name: "Recetario Familiar VIP",
      price: 11700,
      compareAtPrice: 34900,
      recipeCountLabel: "105 recetas + Colección Queques + Pack PDFs",
      highlights: [
        "Acceso total a las 105 recetas en las 7 categorías",
        "Colección Especial de Queques Sanos Sin Azúcar ni Gluten",
        "Módulo de Comidas Listas para Congelar / Viandas + más Batidos",
        "Pack completo de PDFs imprimibles + Exportar resumen de Mi Libreta por WhatsApp",
        "Ideal para compartir en familia",
      ],
    },
  },
  categories: [
    { id: "desayunos", label: "Desayunos", iconVariant: "desayuno", countTarget: 15 },
    { id: "once-panaderia", label: "Once & Panadería", iconVariant: "marraqueta", countTarget: 16 },
    { id: "almuerzos", label: "Almuerzos", iconVariant: "almuerzo", countTarget: 20 },
    { id: "cenas", label: "Cenas Livianas", iconVariant: "cena", countTarget: 14 },
    { id: "postres-queques", label: "Postres & Queques", iconVariant: "queque", countTarget: 16 },
    { id: "snacks", label: "Snacks", iconVariant: "snack", countTarget: 12 },
    { id: "batidos", label: "Batidos Sin Azúcar", iconVariant: "batido", countTarget: 12 },
  ],
  funnel: {
    mode: "whatsapp",
    whatsappNumber: "56961354898",
    whatsappMessageLanding:
      "¡Hola! Vi Mesa Sana y me gustaría recibir las 8 recetas de regalo en PDF y conocer las versiones del recetario.",
    whatsappMessageUpgradeCompleto:
      "¡Hola! Tengo el Recetario Inicial de Mesa Sana y quiero subir al Recetario Completo ($7.700) con Menú Semanal y Mi Libreta.",
    whatsappMessageUpgradeVip:
      "¡Hola! Quiero subir al Recetario Familiar VIP ($11.700) de Mesa Sana con la Colección de Queques Sanos y el Pack PDF.",
  },
  landing: {
    eyebrow: "Sin Gluten · Sin Azúcar · Antiinflamatoria · Ingredientes de Chile",
    heroTitle: "Vuelve a disfrutar marraqueta, queque y comidas ricas sin hinchazón",
    heroSubtitle:
      "105 recetas reales pensadas para el súper chileno, Menú Semanal completo y Mi Libreta de Control en tu celular — sin harinas imposibles ni ingredientes caros.",
    heroImage: "/images/niche/hero-mesa-sana.webp",
  },
  codePrefix: "MSA",
  internalDeviceLimits: {
    trial: 1,
    esencial: 2,
    completo: 2,
    vip: 5,
  },
} as const;
