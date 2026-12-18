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
      name: "Pack1 Premium",
      price: 4700,
      compareAtPrice: 14900,
      recipeCountLabel: "75 recetas + 12 de panadería + Menú Semanal",
      highlights: [
        "75 recetas reales distribuidas en 7 categorías",
        "12 recetas de panadería chilena sin gluten (Marraqueta, Hallulla, Pan Amasado)",
        "Menú Semanal organizado con 5 comidas al día + Lista de Súper automática",
        "Mi Libreta de Control Diario + Guía completa de harinas y reemplazos",
        "App Interactiva Mesa Sana + Fichas imprimibles paso a paso",
      ],
    },
    completo: {
      name: "Pack1 Premium",
      price: 4700,
      compareAtPrice: 14900,
      recipeCountLabel: "75 recetas + 12 de panadería + Menú Semanal",
      highlights: [
        "75 recetas reales distribuidas en 7 categorías",
        "12 recetas de panadería chilena sin gluten (Marraqueta, Hallulla, Pan Amasado)",
        "Menú Semanal organizado con 5 comidas al día + Lista de Súper automática",
        "Mi Libreta de Control Diario + Guía completa de harinas y reemplazos",
        "App Interactiva Mesa Sana + Fichas imprimibles paso a paso",
      ],
    },
    vip: {
      name: "Pack2 Full VIP",
      price: 7700,
      compareAtPrice: 24900,
      recipeCountLabel: "105 recetas + 39 viandas + 5 PDFs",
      highlights: [
        "Incluye TODO el Pack1 Premium + biblioteca ampliada de 105 recetas",
        "16 recetas de panadería y once chilena sin gluten",
        "Colección Especial de Queques Sanos Sin Azúcar ni Gluten",
        "39 Viandas listas para congelar y organizar tu semana",
        "5 PDFs completos imprimibles + Resumen exportable de Mi Libreta por WhatsApp",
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
      "¡Hola! Vi Mesa Sana y quiero conocer el Pack1 Premium ($4.700) y el Pack2 Full VIP ($7.700).",
    whatsappMessageUpgradeCompleto:
      "¡Hola! Ya probé Mesa Sana y quiero activar el Pack1 Premium ($4.700 CLP) con 75 recetas, Menú Semanal y Mi Libreta.",
    whatsappMessageUpgradeVip:
      "¡Hola! Quiero subir al Pack2 Full VIP ($7.700 CLP) de Mesa Sana con las 105 recetas, 39 viandas y los 5 PDFs.",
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
