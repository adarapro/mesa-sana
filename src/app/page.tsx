import Link from "next/link";
import { preload } from "react-dom";
import {
  BookOpen,
  CalendarDays,
  Check,
  ClipboardList,
  Download,
  HeartPulse,
  Leaf,
  MessageCircle,
  Search,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import {
  buildWhatsappUrl,
  formatClp,
  getAllRecipes,
  getNicheConfig,
} from "@/lib/content-loader";
import { resolveAssetUrl, resolveThumbUrl } from "@/lib/assets";

export default function LandingPage() {
  const niche = getNicheConfig();
  if (niche.landing.heroImage) {
    preload(resolveAssetUrl(niche.landing.heroImage), {
      as: "image",
      fetchPriority: "high",
    });
  }
  const recipes = getAllRecipes();
  const diabCount = recipes.filter((r) => r.healthCollections.includes("diabeticos")).length;
  const higadoCount = recipes.filter((r) =>
    r.healthCollections.includes("antiinflamatorio-higado")
  ).length;
  const clasicosCount = recipes.filter((r) =>
    r.healthCollections.includes("clasicos-sin-gluten")
  ).length;

  const waMain = buildWhatsappUrl(niche.funnel.whatsappMessageLanding);

  const showcaseDishes = [
    {
      title: "Marraqueta Crujiente Sin Gluten",
      tag: "Once & Panadería",
      image: "/images/niche/marraqueta-chilena-sin-gluten.webp",
    },
    {
      title: "Charquicán Antiinflamatorio",
      tag: "Hígado Graso · Almuerzo",
      image: "/images/niche/charquican-casero-antiinflamatorio.webp",
    },
    {
      title: "Queque Húmedo Sin Azúcar",
      tag: "Apto Diabéticos · Alulosa",
      image: "/images/niche/queque-sano-vainilla-limon-alulosa.webp",
    },
    {
      title: "Pie de Limón Sin Azúcar",
      tag: "Postre Chileno",
      image: "/images/niche/pie-limon-sin-azucar-sin-gluten.webp",
    },
    {
      title: "Empanadas de Pino al Horno",
      tag: "Clásico Sin Gluten",
      image: "/images/niche/empanadas-pino-horno-sin-gluten.webp",
    },
    {
      title: "Batido Verde Digestivo",
      tag: "0 % Azúcar Añadida",
      image: "/images/niche/batido-verde-digestivo-espinaca-pepino.webp",
    },
  ];

  return (
    <div className="min-h-screen bg-[#f7f9f4] text-[#14221a]">
      {/* Top sticky navbar */}
      <header className="sticky top-0 z-30 border-b border-[#e2ebe0] bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-2.5">
            <img
              src={resolveThumbUrl("/images/niche/logo-mesa-sana.webp")}
              alt="Mesa Sana"
              width={36}
              height={36}
              decoding="async"
              className="h-9 w-9 rounded-xl object-cover"
            />
            <div className="leading-tight">
              <span className="block text-base font-extrabold tracking-tight text-[#113726]">
                mesa sana
              </span>
              <span className="block text-[10px] font-bold tracking-[0.14em] text-[#2f5d40] uppercase">
                Sin Gluten · Sin Azúcar
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/acceso"
              className="rounded-full border border-[#113726]/20 bg-[#ebf4e4] px-3.5 py-2 text-xs font-bold text-[#113726] transition hover:bg-[#dcecc8]"
            >
              Ya tengo código
            </Link>
            <a
              href={waMain}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1.5 rounded-full bg-[#113726] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#1a4c35] sm:inline-flex"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Pedir por WhatsApp
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-5xl px-4 pt-6 pb-10 sm:pt-10">
        <div className="grid items-center gap-7 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#ebf4e4] px-3 py-1 text-[11px] font-extrabold tracking-wider text-[#1f5c35] uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              Edición Chile · 105 recetas en tu celular
            </div>

            <h1 className="mt-3 text-3xl leading-[1.1] font-extrabold tracking-tight text-[#113726] sm:text-4xl">
              Vuelve a disfrutar marraqueta, queque y comidas ricas{" "}
              <span className="font-serif-editorial font-semibold italic text-[#1f5c35]">
                sin hinchazón ni azúcar.
              </span>
            </h1>

            <p className="mt-4 text-sm leading-relaxed text-[#46564c] sm:text-base">
              <strong>Mesa Sana</strong> es una Mini App interactiva para celular con recetarios
              ordenados para <strong>Diabéticos (Control Glucosa)</strong>,{" "}
              <strong>Antiinflamatorio &amp; Hígado Graso</strong> y{" "}
              <strong>Panadería Chilena Sin Gluten</strong>, hecha con ingredientes del súper de
              Chile.
            </p>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <a
                href={waMain}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#113726] px-5 py-3.5 text-sm font-extrabold text-white shadow-md shadow-[#113726]/15 transition hover:bg-[#1a4c35]"
              >
                <MessageCircle className="h-4 w-4 text-[#b7e567]" />
                Recibir 8 recetas de regalo por WhatsApp
              </a>
              <Link
                href="/acceso"
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#d6e3d2] bg-white px-5 py-3.5 text-sm font-bold text-[#113726] transition hover:bg-[#ebf4e4]"
              >
                Ingresar con mi código
              </Link>
            </div>

            <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-[#36493e]">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 rounded-full bg-[#b7e567] p-0.5 text-[#113726]" />
                Pago único desde {formatClp(niche.plans.esencial.price)} CLP
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 rounded-full bg-[#b7e567] p-0.5 text-[#113726]" />
                Sin mensualidades
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 rounded-full bg-[#b7e567] p-0.5 text-[#113726]" />
                Plan B de harinas en Chile
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-3xl border border-[#dce8d7] bg-white p-2 shadow-xl shadow-[#113726]/10">
              <img
                src={resolveAssetUrl(niche.landing.heroImage)}
                alt="Mesa Sana comida chilena sin gluten y sin azúcar"
                width={1200}
                height={675}
                fetchPriority="high"
                decoding="sync"
                className="h-64 w-full rounded-2xl object-cover sm:h-80"
              />
              <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-[#ebf4e4] px-2 py-2">
                  <div className="text-base font-extrabold text-[#113726]">{diabCount}</div>
                  <div className="text-[11px] font-bold text-[#2f5d40]">Control Glucosa</div>
                </div>
                <div className="rounded-xl bg-[#ebf4e4] px-2 py-2">
                  <div className="text-base font-extrabold text-[#113726]">{higadoCount}</div>
                  <div className="text-[11px] font-bold text-[#2f5d40]">Hígado Graso</div>
                </div>
                <div className="rounded-xl bg-[#fdf2ea] px-2 py-2">
                  <div className="text-base font-extrabold text-[#9a4621]">{clasicosCount}</div>
                  <div className="text-[11px] font-bold text-[#9a4621]">Clásicos Chile</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Dedicated Health Recipe Books */}
      <section className="mx-auto max-w-5xl px-4 py-8">
        <div className="text-center">
          <span className="text-xs font-extrabold tracking-[0.14em] text-[#2f5d40] uppercase">
            Ordenado según lo que necesitas hoy
          </span>
          <h2 className="mt-1.5 text-2xl font-extrabold text-[#113726] sm:text-3xl">
            Un solo lugar,{" "}
            <span className="font-serif-editorial font-semibold italic">
              3 recetarios organizados.
            </span>
          </h2>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-[#dfe9dc] bg-white p-5 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ebf4e4] text-[#113726]">
              <HeartPulse className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-base font-extrabold text-[#113726]">
              Recetario Diabéticos ({diabCount} recetas)
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#4f5f55]">
              0 % azúcar añadida y carga glucémica controlada. Excluye automáticamente masas blancas
              de almidón rápido, papa, choclo y frutas muy dulces.
            </p>
          </div>

          <div className="rounded-2xl border border-[#dfe9dc] bg-white p-5 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ebf4e4] text-[#113726]">
              <Leaf className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-base font-extrabold text-[#113726]">
              Antiinflamatorio &amp; Hígado Graso ({higadoCount})
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#4f5f55]">
              Comidas livianas al horno, vapor y plancha con aceite de oliva, cúrcuma, jengibre y
              vegetales, dejando fuera quesos pesados, mantequilla y frituras.
            </p>
          </div>

          <div className="rounded-2xl border border-[#dfe9dc] bg-white p-5 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#fdf2ea] text-[#9a4621]">
              <UtensilsCrossed className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-base font-extrabold text-[#113726]">
              Panadería &amp; Clásicos de Chile ({clasicosCount})
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#4f5f55]">
              Marraqueta, hallullas, pan amasado, sopaipillas al horno, empanadas de pino, pizza,
              pie de limón, brazo de reina, alfajores y queques húmedos sin azúcar.
            </p>
          </div>
        </div>
      </section>

      {/* Real Dishes Gallery */}
      <section className="mx-auto max-w-5xl px-4 py-8">
        <div className="flex items-end justify-between gap-3">
          <div>
            <span className="text-xs font-extrabold tracking-[0.14em] text-[#2f5d40] uppercase">
              Platos reales de Mesa Sana
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-[#113726]">
              Comida chilena que sí dan ganas de cocinar
            </h2>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {showcaseDishes.map((dish) => (
            <div
              key={dish.title}
              className="overflow-hidden rounded-2xl border border-[#e2ebe0] bg-white shadow-sm"
            >
              <img
                src={resolveAssetUrl(dish.image)}
                alt={dish.title}
                width={720}
                height={540}
                loading="lazy"
                fetchPriority="low"
                decoding="async"
                className="h-32 w-full object-cover sm:h-40"
              />
              <div className="p-3">
                <span className="inline-block rounded-full bg-[#ebf4e4] px-2 py-0.5 text-[10px] font-bold text-[#1f5c35]">
                  {dish.tag}
                </span>
                <p className="mt-1.5 text-xs font-extrabold leading-snug text-[#113726] sm:text-sm">
                  {dish.title}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Tools Showcase */}
      <section className="mx-auto max-w-5xl px-4 py-8">
        <div className="rounded-3xl bg-[#113726] p-6 text-white sm:p-8">
          <span className="inline-block rounded-full bg-[#b7e567] px-3 py-1 text-[11px] font-extrabold tracking-wider text-[#113726] uppercase">
            Mucho más que un PDF suelto
          </span>
          <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">
            Herramientas diarias pensadas para tu celular
          </h2>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {[
              {
                icon: Search,
                title: "Buscador «¿Qué tengo en mi cocina?»",
                desc: "Marca los ingredientes que tienes hoy (pollo, zapallo, avena, huevos) y la App te muestra al instante qué preparar y el Plan B chileno.",
              },
              {
                icon: CalendarDays,
                title: "Menú Semanal de 5 Comidas + Lista del Súper",
                desc: "Organiza Desayuno, Almuerzo, Once, Cena y Postre respetando tu recetario (Diabéticos o Hígado Graso) y pasa todo a tu lista de compras en 1 toque.",
              },
              {
                icon: ClipboardList,
                title: "Mi Libreta de Control Diario",
                desc: "Anota fecha, hora, medición (Baja / Normal / Alta) y digestión en tu celular. En Recetario Familiar VIP exportas tu resumen semanal por WhatsApp.",
              },
              {
                icon: Download,
                title: "Descarga / Impresión PDF y Pack VIP",
                desc: "Imprime cualquier receta individual cuando quieras, o descarga los 5 recetarios completos en PDF con el Recetario Familiar VIP.",
              },
            ].map((feat) => (
              <div
                key={feat.title}
                className="rounded-2xl border border-white/10 bg-white/8 p-4 backdrop-blur-sm"
              >
                <feat.icon className="h-5 w-5 text-[#b7e567]" />
                <h3 className="mt-2.5 text-sm font-extrabold text-white sm:text-base">
                  {feat.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#d7e8d8] sm:text-sm">
                  {feat.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Versions ($4.700 / $7.700 / $11.700 — NO device limits mentioned, NO "Plan" word!) */}
      <section id="planes" className="mx-auto max-w-5xl px-4 py-10">
        <div className="text-center">
          <span className="text-xs font-extrabold tracking-[0.14em] text-[#2f5d40] uppercase">
            Pago único de por vida · Sin mensualidades
          </span>
          <h2 className="mt-1.5 text-2xl font-extrabold text-[#113726] sm:text-3xl">
            Elige el recetario que mejor calce con tu casa
          </h2>
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-3">
          {/* Version 1 */}
          <div className="flex flex-col rounded-3xl border border-[#dce8d7] bg-white p-6 shadow-sm">
            <span className="inline-block w-fit rounded-full bg-[#ebf4e4] px-3 py-1 text-[11px] font-extrabold text-[#1f5c35] uppercase">
              Versión 1 · Inicial
            </span>
            <h3 className="mt-3 text-xl font-extrabold text-[#113726]">
              {niche.plans.esencial.name}
            </h3>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-3xl font-extrabold text-[#113726]">
                {formatClp(niche.plans.esencial.price)}
              </span>
              <span className="text-xs font-bold text-[#506056]">CLP · Pago único</span>
            </div>
            <ul className="mt-4 flex-1 space-y-2.5 text-sm text-[#35463b]">
              {niche.plans.esencial.highlights.map((h) => (
                <li key={h} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 rounded-full bg-[#b7e567] p-0.5 text-[#113726]" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
            <a
              href={buildWhatsappUrl(
                "¡Hola! Quiero activar el Recetario Inicial ($4.700 CLP) de Mesa Sana."
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center justify-center rounded-2xl border-2 border-[#113726] px-4 py-3 text-sm font-extrabold text-[#113726] transition hover:bg-[#113726] hover:text-white"
            >
              Elegir Recetario Inicial
            </a>
          </div>

          {/* Version 2 Featured */}
          <div className="flex flex-col rounded-3xl border-2 border-[#113726] bg-[#f1f8ea] p-6 shadow-lg shadow-[#113726]/10">
            <span className="inline-block w-fit rounded-full bg-[#113726] px-3 py-1 text-[11px] font-extrabold text-[#b7e567] uppercase">
              Versión 2 · Más Elegida
            </span>
            <h3 className="mt-3 text-xl font-extrabold text-[#113726]">
              {niche.plans.completo.name}
            </h3>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-3xl font-extrabold text-[#113726]">
                {formatClp(niche.plans.completo.price)}
              </span>
              <span className="text-xs font-bold text-[#2f5d40]">CLP · Pago único</span>
            </div>
            <ul className="mt-4 flex-1 space-y-2.5 text-sm text-[#1c2d23]">
              {niche.plans.completo.highlights.map((h) => (
                <li key={h} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 rounded-full bg-[#113726] p-0.5 text-[#b7e567]" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
            <a
              href={buildWhatsappUrl(
                "¡Hola! Quiero activar el Recetario Completo ($7.700 CLP) de Mesa Sana con Menú Semanal y Mi Libreta."
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center justify-center rounded-2xl bg-[#113726] px-4 py-3.5 text-sm font-extrabold text-white transition hover:bg-[#1a4c35]"
            >
              Elegir Recetario Completo
            </a>
          </div>

          {/* Version 3 VIP */}
          <div className="flex flex-col rounded-3xl border border-[#dce8d7] bg-white p-6 shadow-sm">
            <span className="inline-block w-fit rounded-full bg-[#b7e567] px-3 py-1 text-[11px] font-extrabold text-[#113726] uppercase">
              Versión 3 · Todo Incluido
            </span>
            <h3 className="mt-3 text-xl font-extrabold text-[#113726]">
              {niche.plans.vip.name}
            </h3>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-3xl font-extrabold text-[#113726]">
                {formatClp(niche.plans.vip.price)}
              </span>
              <span className="text-xs font-bold text-[#506056]">CLP · Pago único</span>
            </div>
            <ul className="mt-4 flex-1 space-y-2.5 text-sm text-[#35463b]">
              {niche.plans.vip.highlights.map((h) => (
                <li key={h} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 rounded-full bg-[#b7e567] p-0.5 text-[#113726]" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
            <a
              href={buildWhatsappUrl(
                "¡Hola! Quiero activar el Recetario Familiar VIP ($11.700 CLP) de Mesa Sana con las 105 recetas y el Pack de PDFs."
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center justify-center rounded-2xl border-2 border-[#113726] px-4 py-3 text-sm font-extrabold text-[#113726] transition hover:bg-[#113726] hover:text-white"
            >
              Elegir Recetario Familiar VIP
            </a>
          </div>
        </div>
      </section>

      {/* FAQ & Trust Footer */}
      <footer className="border-t border-[#e2ebe0] bg-white">
        <div className="mx-auto max-w-5xl px-4 py-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-[#1f5c35]" />
              <p className="text-xs leading-relaxed text-[#4f5f55]">
                <strong>Adara Digital SpA · Chile.</strong> Material digital y Mini App Web, no se
                envían libros físicos. Recetario informativo de apoyo diario: no reemplaza
                indicaciones médicas ni calcula dosis de insulina.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3 text-xs font-bold text-[#113726]">
              <Link href="/acceso" className="inline-flex items-center gap-1 hover:underline">
                <BookOpen className="h-3.5 w-3.5" />
                Ingresar a la App
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
