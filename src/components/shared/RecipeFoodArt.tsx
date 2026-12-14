"use client";

import { useId } from "react";
import type { IconVariant } from "@/lib/schemas";

export type FoodArtKind =
  | "omelette-huevos"
  | "waffles-crepes"
  | "muffins"
  | "pudding-bowl"
  | "pan-molde"
  | "pan-plano"
  | "empanada-dobladita"
  | "focaccia"
  | "kuchen-tartaleta"
  | "queque"
  | "postre-cacao-galleta"
  | "sopa-crema"
  | "plato-proteina"
  | "guiso-ensalada"
  | "snack-dip"
  | "batido";

interface DishVisualSpec {
  kind: FoodArtKind;
  primary: string;
  secondary: string;
  accent: string;
}

export function resolveDishVisualSpec(
  title: string,
  iconVariant: IconVariant
): DishVisualSpec {
  const t = title.toLowerCase();

  // 1. Batidos & bebidas
  if (iconVariant === "batido" || t.includes("batido") || t.includes("limonada")) {
    if (t.includes("cacao") || t.includes("café")) {
      return { kind: "batido", primary: "#6f4228", secondary: "#3e2213", accent: "#f3e5d0" };
    }
    if (t.includes("arándano") || t.includes("frambuesa")) {
      return { kind: "batido", primary: "#6d28d9", secondary: "#4c1d95", accent: "#ddd6fe" };
    }
    if (t.includes("zanahoria") || t.includes("naranja") || t.includes("zapallo")) {
      return { kind: "batido", primary: "#ea580c", secondary: "#c2410c", accent: "#fed7aa" };
    }
    if (t.includes("piña")) {
      return { kind: "batido", primary: "#eab308", secondary: "#ca8a04", accent: "#fef9c3" };
    }
    if (t.includes("manzana")) {
      return { kind: "batido", primary: "#e7d3b0", secondary: "#c4a373", accent: "#dc2626" };
    }
    if (t.includes("limonada")) {
      return { kind: "batido", primary: "#bef264", secondary: "#65a30d", accent: "#ecfccb" };
    }
    // Palta, espinaca, pera
    return { kind: "batido", primary: "#4d7c0f", secondary: "#365314", accent: "#d9f99d" };
  }

  // 2. Sopas, cremas & caldos
  if (t.includes("crema") || t.includes("sopa") || t.includes("pantruca") || t.includes("postre tibio de maicena")) {
    if (t.includes("zanahoria") || t.includes("zapallo")) {
      return { kind: "sopa-crema", primary: "#ea580c", secondary: "#c2410c", accent: "#fef3c7" };
    }
    if (t.includes("brócoli") || t.includes("espinaca")) {
      return { kind: "sopa-crema", primary: "#15803d", secondary: "#14532d", accent: "#ecfccb" };
    }
    if (t.includes("coliflor") || t.includes("maicena")) {
      return { kind: "sopa-crema", primary: "#f5efe0", secondary: "#e2d4ba", accent: "#dc2626" };
    }
    return { kind: "sopa-crema", primary: "#eab308", secondary: "#a16207", accent: "#15803d" };
  }

  // 3. Desayunos específicos
  if (t.includes("waffle") || t.includes("crepe")) {
    return {
      kind: "waffles-crepes",
      primary: "#d99b43",
      secondary: "#92400e",
      accent: t.includes("frambuesa") ? "#be123c" : "#3730a3",
    };
  }
  if (t.includes("muffin") || t.includes("quequitos")) {
    return {
      kind: "muffins",
      primary: "#d49a55",
      secondary: "#9a5d22",
      accent: t.includes("arándano") ? "#4338ca" : "#15803d",
    };
  }
  if (t.includes("pudding") || t.includes("granola") || (t.includes("bowl") && !t.includes("salmón"))) {
    return {
      kind: "pudding-bowl",
      primary: t.includes("chía") ? "#f8fafc" : "#e6c796",
      secondary: "#d6b078",
      accent: t.includes("frutilla") ? "#dc2626" : "#65a30d",
    };
  }
  if (
    t.includes("omelette") ||
    t.includes("tortilla") ||
    t.includes("huevos") ||
    t.includes("revoltijo")
  ) {
    if (t.includes("camote")) {
      return { kind: "pan-plano", primary: "#ea580c", secondary: "#c2410c", accent: "#65a30d" };
    }
    return {
      kind: "omelette-huevos",
      primary: t.includes("salsa de tomate") ? "#dc2626" : "#facc15",
      secondary: t.includes("acelga") || t.includes("porotos verdes") ? "#15803d" : "#ca8a04",
      accent: "#15803d",
    };
  }

  // 4. Panadería & Queques
  if (t.includes("focaccia")) {
    return { kind: "focaccia", primary: "#e0b673", secondary: "#a16207", accent: "#15803d" };
  }
  if (t.includes("pan de molde")) {
    return { kind: "pan-molde", primary: "#d49448", secondary: "#78350f", accent: "#fef3c7" };
  }
  if (t.includes("empanad") || t.includes("dobladita") || t.includes("calzones rotos")) {
    return { kind: "empanada-dobladita", primary: "#dfa356", secondary: "#92400e", accent: "#fef3c7" };
  }
  if (t.includes("hallulla") || t.includes("arepita") || t.includes("churrasca") || t.includes("pancitos") || t.includes("crackers")) {
    return { kind: "pan-plano", primary: "#dfaa5e", secondary: "#92400e", accent: "#57534e" };
  }
  if (t.includes("kuchen") || t.includes("tartaleta")) {
    return {
      kind: "kuchen-tartaleta",
      primary: t.includes("frutilla") ? "#dc2626" : "#d97706",
      secondary: "#b45309",
      accent: "#fef3c7",
    };
  }
  if (t.includes("queque")) {
    return {
      kind: "queque",
      primary: t.includes("limón") ? "#fde047" : "#d99b52",
      secondary: "#92400e",
      accent: t.includes("manzana") ? "#b91c1c" : "#1f2937",
    };
  }

  // 5. Postres & dulces / Snacks
  if (
    t.includes("mousse") ||
    t.includes("brownie") ||
    t.includes("trufa") ||
    t.includes("galleta") ||
    t.includes("barrita") ||
    t.includes("bocadito")
  ) {
    return {
      kind: "postre-cacao-galleta",
      primary: t.includes("galleta") || t.includes("barrita") ? "#c88a45" : "#451a03",
      secondary: "#78350f",
      accent: t.includes("limón") ? "#bef264" : "#f5deb3",
    };
  }
  if (
    t.includes("hummus") ||
    t.includes("dip") ||
    t.includes("garbanzos crocantes") ||
    t.includes("almendras tostadas") ||
    t.includes("láminas crocantes") ||
    t.includes("tostadas de camote")
  ) {
    return {
      kind: "snack-dip",
      primary: t.includes("betarraga") ? "#be185d" : t.includes("palta") ? "#84cc16" : "#d97706",
      secondary: "#92400e",
      accent: "#15803d",
    };
  }

  // 6. Pastas de verduras, legumbres & Almuerzos / Cenas diferenciados
  if (t.includes("espagueti")) {
    return { kind: "guiso-ensalada", primary: "#84cc16", secondary: "#dc2626", accent: "#fef3c7" };
  }
  if (t.includes("ceviche")) {
    return { kind: "guiso-ensalada", primary: "#f8fafc", secondary: "#be185d", accent: "#a3e635" };
  }
  if (t.includes("salmón") || t.includes("reineta") || t.includes("merluza")) {
    return {
      kind: "plato-proteina",
      primary: t.includes("salmón") ? "#fb7185" : "#f1f5f9",
      secondary: "#15803d",
      accent: "#eab308",
    };
  }
  if (
    t.includes("pollo") ||
    t.includes("pavo") ||
    t.includes("carne") ||
    t.includes("albóndiga") ||
    t.includes("budín") ||
    t.includes("pastel") ||
    t.includes("zapallos") ||
    t.includes("salteado")
  ) {
    return {
      kind: "plato-proteina",
      primary: t.includes("carne") ? "#92400e" : "#d97706",
      secondary: t.includes("albóndiga") ? "#dc2626" : "#15803d",
      accent: t.includes("arroz") ? "#22c55e" : "#eab308",
    };
  }
  if (
    iconVariant === "almuerzo" ||
    iconVariant === "cena" ||
    t.includes("lenteja") ||
    t.includes("garbanzo") ||
    t.includes("ensalada") ||
    t.includes("arroz verde") ||
    t.includes("tomates rellenos") ||
    t.includes("rollitos")
  ) {
    return {
      kind: "guiso-ensalada",
      primary: t.includes("tomates") ? "#dc2626" : t.includes("lenteja") ? "#b45309" : "#16a34a",
      secondary: t.includes("lenteja") ? "#92400e" : "#ea580c",
      accent: "#facc15",
    };
  }

  return { kind: "pan-plano", primary: "#dfaa5e", secondary: "#92400e", accent: "#15803d" };
}

export function RecipeFoodArt({
  title,
  iconVariant,
  className = "h-full w-full",
}: {
  title: string;
  iconVariant: IconVariant;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const spec = resolveDishVisualSpec(title, iconVariant);

  return (
    <svg
      viewBox="0 0 160 120"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-table`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#efe9de" />
          <stop offset="55%" stopColor="#e6decf" />
          <stop offset="100%" stopColor="#d8ccb8" />
        </linearGradient>
        <radialGradient id={`${uid}-plate`} cx="42%" cy="38%" r="62%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="76%" stopColor="#f3eee6" />
          <stop offset="100%" stopColor="#dad0c0" />
        </radialGradient>
        <radialGradient id={`${uid}-dishfill`} cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor={spec.primary} />
          <stop offset="100%" stopColor={spec.secondary} />
        </radialGradient>
        <filter id={`${uid}-shadow`} x="-15%" y="-15%" width="140%" height="140%">
          <feDropShadow dx="2.5" dy="4" stdDeviation="3.2" floodColor="#5b462c" floodOpacity="0.22" />
        </filter>
      </defs>

      {/* Studio wooden/linen tabletop backdrop */}
      <rect width="160" height="120" fill={`url(#${uid}-table)`} />
      <path
        d="M0 22H160M0 48H160M0 74H160M0 100H160"
        stroke="#ffffff"
        strokeOpacity="0.24"
        strokeWidth="0.7"
      />

      {renderDishBody(spec, uid)}
    </svg>
  );
}

function renderDishBody(spec: DishVisualSpec, uid: string) {
  switch (spec.kind) {
    case "batido":
      return (
        <g>
          {/* Coaster / napkin */}
          <rect
            x="48"
            y="18"
            width="64"
            height="86"
            rx="10"
            transform="rotate(-4 80 61)"
            fill="#f7f3eb"
            stroke="#dfd5c3"
            strokeWidth="1"
          />
          {/* Cast shadow */}
          <ellipse cx="86" cy="94" rx="24" ry="8" fill="#5b462c" fillOpacity="0.22" />
          {/* Tall frosted glass body */}
          <path
            d="M57 22 H103 L96 96 C95.5 100 64.5 100 64 96 Z"
            fill="#ffffff"
            fillOpacity="0.48"
            stroke="#e5e7eb"
            strokeWidth="1.4"
          />
          {/* Smoothie liquid fill */}
          <path
            d="M59.5 34 H100.5 L94.5 93 C94 96.5 66 96.5 65.5 93 Z"
            fill={`url(#${uid}-dishfill)`}
          />
          {/* Frothy crema top */}
          <ellipse cx="80" cy="34" rx="20.5" ry="5.5" fill={spec.accent} />
          <ellipse cx="78" cy="34" rx="15" ry="3.5" fill="#ffffff" fillOpacity="0.35" />
          {/* Specular glass reflection */}
          <path
            d="M64 30 L68 89"
            stroke="#ffffff"
            strokeOpacity="0.55"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* Garnish mint leaves / straw */}
          <rect
            x="87"
            y="10"
            width="3.2"
            height="34"
            rx="1.6"
            transform="rotate(14 88 26)"
            fill="#ea580c"
          />
          <ellipse cx="72" cy="33" rx="6" ry="3" transform="rotate(-18 72 33)" fill="#15803d" />
          <ellipse cx="78" cy="31" rx="5.5" ry="2.6" transform="rotate(15 78 31)" fill="#22c55e" />
        </g>
      );

    case "sopa-crema":
      return (
        <g>
          {/* Ceramic bowl */}
          <circle
            cx="80"
            cy="60"
            r="46"
            fill={`url(#${uid}-plate)`}
            stroke="#d4c9b8"
            strokeWidth="1"
            filter={`url(#${uid}-shadow)`}
          />
          <circle cx="80" cy="60" r="39" fill={`url(#${uid}-dishfill)`} />
          {/* Coconut/yogurt cream swirl */}
          <path
            d="M56 61 C60 44 83 39 98 51 C109 61 101 81 84 84 C70 86 63 76 68 68"
            fill="none"
            stroke="#ffffff"
            strokeOpacity="0.72"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          {/* Pumpkin seeds & herb garnish */}
          <g fill="#fef3c7">
            <ellipse cx="75" cy="57" rx="3.2" ry="1.6" transform="rotate(-25 75 57)" />
            <ellipse cx="83" cy="63" rx="3.2" ry="1.6" transform="rotate(20 83 63)" />
            <ellipse cx="88" cy="54" rx="2.8" ry="1.4" transform="rotate(-10 88 54)" />
          </g>
          <path d="M77 56 C73 48 84 44 86 52 C82 55 79 56 77 56 Z" fill="#15803d" />
          {/* Metal spoon beside bowl */}
          <g transform="translate(24, 52) rotate(-18)">
            <ellipse cx="8" cy="14" rx="7" ry="10" fill="#d4d4d8" stroke="#a1a1aa" strokeWidth="0.8" />
            <rect x="6.5" y="23" width="3" height="28" rx="1.5" fill="#a1a1aa" />
          </g>
        </g>
      );

    case "omelette-huevos":
      return (
        <g>
          <circle
            cx="80"
            cy="60"
            r="46"
            fill={`url(#${uid}-plate)`}
            stroke="#d4c9b8"
            strokeWidth="1"
            filter={`url(#${uid}-shadow)`}
          />
          <circle cx="80" cy="60" r="39" fill="none" stroke="#eae4d9" strokeWidth="1" />
          {/* Fluffy golden half-moon folded French omelette */}
          <path
            d="M44 58 C46 39 74 33 102 42 C114 46 116 64 103 73 C84 84 52 79 44 58 Z"
            fill={`url(#${uid}-dishfill)`}
          />
          <path
            d="M49 59 C65 65 89 65 106 55"
            fill="none"
            stroke="#b45309"
            strokeOpacity="0.25"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Authentic T-shaped sliced sautéed mushrooms (varied angles, never symmetrical eyes) */}
          <g fill="#78350f">
            <g transform="translate(64, 46) rotate(-30)">
              <path d="M-6 0 A6 4.5 0 0 1 6 0 Z" fill="#a8a29e" />
              <rect x="-2" y="0" width="4" height="5" rx="1.5" fill="#d6d3d1" />
            </g>
            <g transform="translate(86, 52) rotate(24)">
              <path d="M-6 0 A6 4.5 0 0 1 6 0 Z" fill="#a8a29e" />
              <rect x="-2" y="0" width="4" height="5" rx="1.5" fill="#d6d3d1" />
            </g>
            <g transform="translate(75, 42) rotate(8)">
              <path d="M-5.5 0 A5.5 4 0 0 1 5.5 0 Z" fill="#854d0e" />
              <rect x="-1.8" y="0" width="3.6" height="4.5" rx="1.4" fill="#e7e5e4" />
            </g>
          </g>
          {/* Side cherry tomatoes & fresh mixed greens outside the fold */}
          <g>
            <ellipse cx="64" cy="76" rx="10" ry="5.5" transform="rotate(-14 64 76)" fill="#15803d" />
            <ellipse cx="79" cy="79" rx="11" ry="6" transform="rotate(8 79 79)" fill="#16a34a" />
            <ellipse cx="94" cy="75" rx="9" ry="5" transform="rotate(-18 94 75)" fill="#15803d" />
            <circle cx="54" cy="69" r="5" fill="#dc2626" />
            <circle cx="52.5" cy="67.5" r="1.4" fill="#ffffff" fillOpacity="0.65" />
            <circle cx="99" cy="67" r="4.5" fill="#dc2626" />
            <circle cx="97.5" cy="65.5" r="1.3" fill="#ffffff" fillOpacity="0.65" />
          </g>
          {/* Chopped fresh parsley flecks */}
          <g fill="#15803d">
            <circle cx="60" cy="54" r="1.3" />
            <circle cx="78" cy="55" r="1.4" />
            <circle cx="95" cy="49" r="1.3" />
          </g>
        </g>
      );

    case "waffles-crepes":
      return (
        <g>
          <circle
            cx="80"
            cy="60"
            r="46"
            fill={`url(#${uid}-plate)`}
            stroke="#d4c9b8"
            strokeWidth="1"
            filter={`url(#${uid}-shadow)`}
          />
          {/* Crisp waffle circle */}
          <circle cx="80" cy="60" r="35" fill={`url(#${uid}-dishfill)`} />
          {/* Waffle grid indentations */}
          <g fill="#92400e" fillOpacity="0.32">
            {[56, 68, 80, 92].map((x) =>
              [38, 50, 62, 74].map((y) => (
                <rect key={`${x}-${y}`} x={x} y={y} width="7.5" height="7.5" rx="1.8" />
              ))
            )}
          </g>
          {/* Creamy yogurt dollop */}
          <ellipse cx="80" cy="58" rx="14" ry="11" fill="#ffffff" />
          {/* Fresh berries */}
          <circle cx="74" cy="54" r="4.5" fill={spec.accent} />
          <circle cx="84" cy="53" r="4.8" fill={spec.accent} />
          <circle cx="80" cy="61" r="4.5" fill="#dc2626" />
          <circle cx="88" cy="62" r="4.2" fill={spec.accent} />
          <ellipse cx="72" cy="62" rx="5" ry="2.4" transform="rotate(-25 72 62)" fill="#15803d" />
        </g>
      );

    case "muffins":
      return (
        <g>
          <circle
            cx="80"
            cy="60"
            r="46"
            fill={`url(#${uid}-plate)`}
            stroke="#d4c9b8"
            strokeWidth="1"
            filter={`url(#${uid}-shadow)`}
          />
          {/* 3 Muffins top-down in triangle */}
          {[
            { cx: 66, cy: 50 },
            { cx: 95, cy: 51 },
            { cx: 80, cy: 76 },
          ].map((m, idx) => (
            <g key={idx}>
              <circle cx={m.cx} cy={m.cy} r="17" fill="#fef3c7" stroke="#d97706" strokeWidth="1" />
              <circle cx={m.cx} cy={m.cy} r="15" fill={`url(#${uid}-dishfill)`} />
              <circle cx={m.cx - 5} cy={m.cy - 4} r="2.3" fill={spec.accent} />
              <circle cx={m.cx + 4} cy={m.cy - 2} r="2.1" fill={spec.accent} />
              <circle cx={m.cx} cy={m.cy + 5} r="2.2" fill={spec.accent} />
              <ellipse cx={m.cx - 4} cy={m.cy - 6} rx="3.5" ry="1.8" fill="#ffffff" fillOpacity="0.25" />
            </g>
          ))}
        </g>
      );

    case "pudding-bowl":
      return (
        <g>
          <circle
            cx="80"
            cy="60"
            r="45"
            fill={`url(#${uid}-plate)`}
            stroke="#d4c9b8"
            strokeWidth="1"
            filter={`url(#${uid}-shadow)`}
          />
          <circle cx="80" cy="60" r="38" fill={`url(#${uid}-dishfill)`} />
          {/* Chia / granola texture */}
          <g fill="#57534e" fillOpacity="0.5">
            <circle cx="56" cy="52" r="1.2" />
            <circle cx="64" cy="78" r="1.1" />
            <circle cx="96" cy="74" r="1.2" />
            <circle cx="101" cy="52" r="1.1" />
            <circle cx="75" cy="83" r="1.2" />
          </g>
          {/* Berry/fruit slices */}
          <path d="M62 42 C68 32 82 34 81 48 C71 49 65 46 62 42 Z" fill={spec.accent} />
          <path d="M84 40 C93 34 103 43 96 52 C88 50 85 45 84 40 Z" fill={spec.accent} />
          {/* Walnuts & seeds */}
          <ellipse cx="70" cy="64" rx="5.5" ry="3.5" transform="rotate(-15 70 64)" fill="#78350f" />
          <ellipse cx="90" cy="66" rx="5" ry="3.2" transform="rotate(20 90 66)" fill="#92400e" />
          <ellipse cx="79" cy="56" rx="4.5" ry="2.2" fill="#15803d" />
        </g>
      );

    case "pan-molde":
      return (
        <g>
          {/* Wooden board */}
          <rect
            x="28"
            y="24"
            width="104"
            height="72"
            rx="14"
            fill="#d6b084"
            stroke="#b58858"
            strokeWidth="1.2"
            filter={`url(#${uid}-shadow)`}
          />
          {/* Loaf body */}
          <rect x="44" y="34" width="54" height="50" rx="14" fill="#92400e" />
          <rect x="47" y="37" width="48" height="44" rx="11" fill={`url(#${uid}-dishfill)`} />
          {/* Two cut bread slices */}
          <g transform="translate(88, 38) rotate(10)">
            <rect x="0" y="0" width="30" height="42" rx="8" fill="#92400e" />
            <rect x="3" y="3" width="24" height="36" rx="6" fill="#fef3c7" />
          </g>
          {/* Seeds on crust */}
          <g fill="#fef3c7">
            <ellipse cx="58" cy="48" rx="1.6" ry="0.9" />
            <ellipse cx="72" cy="54" rx="1.6" ry="0.9" />
            <ellipse cx="64" cy="67" rx="1.6" ry="0.9" />
          </g>
        </g>
      );

    case "pan-plano":
      return (
        <g>
          <circle
            cx="80"
            cy="60"
            r="46"
            fill={`url(#${uid}-plate)`}
            stroke="#d4c9b8"
            strokeWidth="1"
            filter={`url(#${uid}-shadow)`}
          />
          {/* 3 Golden baked flat rolls / hallullas */}
          {[
            { cx: 63, cy: 49, r: 18 },
            { cx: 97, cy: 52, r: 17 },
            { cx: 79, cy: 76, r: 18 },
          ].map((b, i) => (
            <g key={i}>
              <circle cx={b.cx} cy={b.cy} r={b.r} fill={`url(#${uid}-dishfill)`} stroke="#92400e" strokeWidth="0.9" />
              {/* Fork pinpricks & toasted sear */}
              <g fill="#78350f" fillOpacity="0.55">
                <circle cx={b.cx - 4} cy={b.cy - 3} r="1" />
                <circle cx={b.cx + 4} cy={b.cy - 3} r="1" />
                <circle cx={b.cx - 4} cy={b.cy + 3} r="1" />
                <circle cx={b.cx + 4} cy={b.cy + 3} r="1" />
              </g>
              <ellipse cx={b.cx - 5} cy={b.cy - 6} rx="6" ry="3" fill="#ffffff" fillOpacity="0.22" />
            </g>
          ))}
        </g>
      );

    case "empanada-dobladita":
      return (
        <g>
          <circle
            cx="80"
            cy="60"
            r="46"
            fill={`url(#${uid}-plate)`}
            stroke="#d4c9b8"
            strokeWidth="1"
            filter={`url(#${uid}-shadow)`}
          />
          {/* Two golden baked empanaditas / dobladitas */}
          <g transform="translate(46, 34) rotate(-14)">
            <path d="M4 30 C4 6 58 6 58 30 Z" fill={`url(#${uid}-dishfill)`} stroke="#92400e" strokeWidth="1" />
            <ellipse cx="26" cy="20" rx="12" ry="4" fill="#ffffff" fillOpacity="0.25" />
          </g>
          <g transform="translate(56, 58) rotate(8)">
            <path d="M4 30 C4 6 58 6 58 30 Z" fill={`url(#${uid}-dishfill)`} stroke="#92400e" strokeWidth="1" />
            <ellipse cx="26" cy="20" rx="12" ry="4" fill="#ffffff" fillOpacity="0.25" />
          </g>
        </g>
      );

    case "focaccia":
      return (
        <g>
          <rect
            x="32"
            y="20"
            width="96"
            height="80"
            rx="16"
            fill={`url(#${uid}-dishfill)`}
            stroke="#92400e"
            strokeWidth="1.2"
            filter={`url(#${uid}-shadow)`}
          />
          {/* Olive oil dimples & olives */}
          {[50, 72, 95, 110].map((x, idx) =>
            [38, 60, 82].map((y, j) => (
              <g key={`${x}-${y}`}>
                <circle cx={x} cy={y} r="5.5" fill="#b45309" fillOpacity="0.35" />
                {(idx + j) % 2 === 0 && <circle cx={x} cy={y} r="3.4" fill="#1f2937" />}
              </g>
            ))
          )}
          {/* Rosemary needles */}
          <g stroke="#15803d" strokeWidth="1.6" strokeLinecap="round">
            <path d="M58 46 L68 56" />
            <path d="M84 44 L94 52" />
            <path d="M62 72 L72 78" />
          </g>
        </g>
      );

    case "kuchen-tartaleta":
      return (
        <g>
          <circle
            cx="80"
            cy="60"
            r="46"
            fill={`url(#${uid}-plate)`}
            stroke="#d4c9b8"
            strokeWidth="1"
            filter={`url(#${uid}-shadow)`}
          />
          {/* Fluted crust edge */}
          <circle cx="80" cy="60" r="39" fill="#d99b52" stroke="#92400e" strokeWidth="1.5" />
          <circle cx="80" cy="60" r="33" fill="#fef3c7" />
          {/* Sliced fruit arrangement */}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <ellipse
              key={deg}
              cx="80"
              cy="40"
              rx="8"
              ry="13"
              fill={spec.primary}
              fillOpacity="0.88"
              transform={`rotate(${deg} 80 60)`}
            />
          ))}
          <circle cx="80" cy="60" r="8" fill={spec.primary} />
          <ellipse cx="80" cy="57" rx="4" ry="2" fill="#ffffff" fillOpacity="0.35" />
        </g>
      );

    case "queque":
      return (
        <g>
          <circle
            cx="80"
            cy="60"
            r="46"
            fill={`url(#${uid}-plate)`}
            stroke="#d4c9b8"
            strokeWidth="1"
            filter={`url(#${uid}-shadow)`}
          />
          {/* Cake loaf & 2 slices */}
          <rect x="44" y="34" width="52" height="40" rx="9" fill="#92400e" />
          <rect x="47" y="37" width="46" height="34" rx="7" fill={`url(#${uid}-dishfill)`} />
          <path d="M52 44 Q70 50 88 44" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <g transform="translate(82, 54) rotate(12)">
            <rect x="0" y="0" width="32" height="28" rx="6" fill="#92400e" />
            <rect x="2.5" y="2.5" width="27" height="23" rx="4.5" fill="#fef08a" />
            <circle cx="10" cy="11" r="1.4" fill={spec.accent} />
            <circle cx="19" cy="15" r="1.4" fill={spec.accent} />
          </g>
        </g>
      );

    case "postre-cacao-galleta":
      return (
        <g>
          <circle
            cx="80"
            cy="60"
            r="46"
            fill={`url(#${uid}-plate)`}
            stroke="#d4c9b8"
            strokeWidth="1"
            filter={`url(#${uid}-shadow)`}
          />
          {/* Rich brownie squares / cookies / cacao truffles */}
          <rect x="48" y="34" width="29" height="29" rx="6" fill={`url(#${uid}-dishfill)`} />
          <rect x="83" y="36" width="29" height="29" rx="6" transform="rotate(8 97 50)" fill={`url(#${uid}-dishfill)`} />
          <rect x="64" y="61" width="30" height="30" rx="6" transform="rotate(-6 79 76)" fill={`url(#${uid}-dishfill)`} />
          {/* Cacao sheen & nut accents */}
          <ellipse cx="62" cy="44" rx="8" ry="3" fill="#ffffff" fillOpacity="0.18" />
          <ellipse cx="96" cy="46" rx="7" ry="2.8" fill="#ffffff" fillOpacity="0.18" />
          <circle cx="79" cy="75" r="3.5" fill={spec.accent} />
        </g>
      );

    case "snack-dip":
      return (
        <g>
          <circle
            cx="80"
            cy="60"
            r="46"
            fill={`url(#${uid}-plate)`}
            stroke="#d4c9b8"
            strokeWidth="1"
            filter={`url(#${uid}-shadow)`}
          />
          {/* Center hummus / guacamole dip bowl */}
          <circle cx="80" cy="60" r="24" fill="#ffffff" stroke="#d4d4d8" strokeWidth="1" />
          <circle cx="80" cy="60" r="20" fill={`url(#${uid}-dishfill)`} />
          <circle cx="80" cy="60" r="7" fill="#ffffff" fillOpacity="0.22" />
          {/* Carrot & celery sticks around rim */}
          <rect x="44" y="32" width="18" height="5" rx="2.5" transform="rotate(35 44 32)" fill="#ea580c" />
          <rect x="102" y="36" width="18" height="5" rx="2.5" transform="rotate(-25 102 36)" fill="#22c55e" />
          <rect x="46" y="82" width="18" height="5" rx="2.5" transform="rotate(-25 46 82)" fill="#16a34a" />
          <rect x="98" y="82" width="18" height="5" rx="2.5" transform="rotate(28 98 82)" fill="#f97316" />
        </g>
      );

    case "guiso-ensalada":
      return (
        <g>
          <circle
            cx="80"
            cy="60"
            r="46"
            fill={`url(#${uid}-plate)`}
            stroke="#d4c9b8"
            strokeWidth="1"
            filter={`url(#${uid}-shadow)`}
          />
          <circle cx="80" cy="60" r="39" fill="#f7f4ec" />
          {/* Fresh spinach / greens base */}
          <ellipse cx="64" cy="52" rx="16" ry="12" fill="#15803d" />
          <ellipse cx="95" cy="58" rx="16" ry="12" fill="#16a34a" />
          <ellipse cx="77" cy="74" rx="18" ry="12" fill="#15803d" />
          {/* Warm lentils / squash / avocado / protein cubes */}
          <circle cx="67" cy="62" r="7" fill={spec.secondary} />
          <circle cx="88" cy="48" r="6.5" fill={spec.secondary} />
          <ellipse cx="85" cy="69" rx="12" ry="6.5" transform="rotate(-15 85 69)" fill="#84cc16" />
          <circle cx="62" cy="47" r="4.5" fill="#dc2626" />
          <circle cx="98" cy="63" r="4.5" fill="#dc2626" />
        </g>
      );

    case "plato-proteina":
    default:
      return (
        <g>
          <circle
            cx="80"
            cy="60"
            r="46"
            fill={`url(#${uid}-plate)`}
            stroke="#d4c9b8"
            strokeWidth="1"
            filter={`url(#${uid}-shadow)`}
          />
          <circle cx="80" cy="60" r="39" fill="none" stroke="#eae4d9" strokeWidth="1" />
          {/* Seared salmon / turmeric chicken / white fish fillet */}
          <rect
            x="45"
            y="43"
            width="44"
            height="28"
            rx="11"
            transform="rotate(-12 67 57)"
            fill={`url(#${uid}-dishfill)`}
            stroke="#92400e"
            strokeOpacity="0.25"
            strokeWidth="1"
          />
          {/* Grill / sear lines */}
          <g stroke="#78350f" strokeOpacity="0.32" strokeWidth="2" strokeLinecap="round">
            <path d="M53 47 L66 64" />
            <path d="M64 44 L77 61" />
            <path d="M75 41 L86 56" />
          </g>
          {/* Bright vegetable side: broccoli florets + sweet squash puree + lemon slice */}
          <circle cx="96" cy="52" r="8" fill="#15803d" />
          <circle cx="102" cy="61" r="7.5" fill="#16a34a" />
          <circle cx="88" cy="76" r="10" fill={spec.accent} />
          {/* Lemon wedge */}
          <path d="M52 72 A10 10 0 0 0 70 80 Z" fill="#fef08a" stroke="#eab308" strokeWidth="1" />
        </g>
      );
  }
}
