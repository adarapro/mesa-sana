import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const sharp = require('c:/Users/user/Downloads/Negocio_desde_cero/recetario-base/node_modules/sharp');

const ROOT = 'c:/Users/user/Downloads/Negocio_desde_cero/mesa-sana';
const recipes = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/recipes.json'), 'utf8'));
const giftRecipes = recipes.filter((r) => r.isGiftRecipe);

if (giftRecipes.length !== 8) {
  throw new Error(`Expected 8 gift recipes, found ${giftRecipes.length}`);
}

async function imgDataUri(relWebPath, maxWidth = 860, quality = 80, squareSize = null) {
  const clean = relWebPath.replace(/^\//, '');
  const full = path.join(ROOT, 'public', clean);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing image asset: ${full}`);
  }
  let pipeline = sharp(full);
  if (squareSize) {
    pipeline = pipeline.resize(squareSize, squareSize, { fit: 'cover', position: 'center' });
  } else {
    pipeline = pipeline.resize({ width: maxWidth, withoutEnlargement: true });
  }
  const jpgBuf = await pipeline
    .modulate({ saturation: 1.1, brightness: 1.02 })
    .linear(1.04, -4)
    .jpeg({ quality, mozjpeg: true })
    .toBuffer();
  return `data:image/jpeg;base64,${jpgBuf.toString('base64')}`;
}

const CL_FLAG_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 16" width="18" height="12" style="display:inline-block;vertical-align:-1.5px;border-radius:2px;margin-left:3px;box-shadow:0 0 0 0.5px rgba(0,0,0,0.15);"><rect width="24" height="8" fill="#FFFFFF"/><rect y="8" width="24" height="8" fill="#D52B1E"/><rect width="8" height="8" fill="#0039A6"/><polygon points="4,1.6 4.65,3.5 6.6,3.5 5.05,4.65 5.65,6.5 4,5.35 2.35,6.5 2.95,4.65 1.4,3.5 3.35,3.5" fill="#FFFFFF"/></svg>`;

function esc(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatAmount(amount, unit) {
  if (amount === null || amount === undefined) return esc(unit);
  const formatted = Number.isInteger(amount) ? String(amount) : String(amount).replace('.', ',');
  return `${formatted} ${esc(unit)}`;
}

function estimateSingleUnitGrams(name = '') {
  const n = name.toLowerCase();
  if (/huevo|clara|yema/.test(n)) return 55;
  if (/limón|limon/.test(n)) return 35;
  if (/diente|ajo/.test(n)) return 5;
  if (/palta|plátano|platano|manzana|naranja|pera|papa|zapallo|camote|tomate|cebolla/.test(n)) return 140;
  if (/rebanada|tostada|tortilla|fajita/.test(n)) return 35;
  return 90;
}

function parseCompoundExtrasGrams(name = '') {
  const cleaned = name.replace(/\([^)]*\)/g, '');
  const plusIdx = cleaned.indexOf('+');
  if (plusIdx === -1) return 0;
  const tail = cleaned.slice(plusIdx + 1);
  let extra = 0;
  for (const m of tail.matchAll(/(\d+(?:[.,]\d+)?)\s*(g|gr|ml)\b/gi)) {
    const v = Number(m[1].replace(',', '.'));
    if (!Number.isNaN(v)) extra += v;
  }
  for (const m of tail.matchAll(/(\d+(?:[.,]\d+)?)\s*cdas?\b/gi)) {
    const v = Number(m[1].replace(',', '.'));
    if (!Number.isNaN(v)) extra += v * 15;
  }
  for (const m of tail.matchAll(/(\d+(?:[.,]\d+)?)\s*cdtas?\b/gi)) {
    const v = Number(m[1].replace(',', '.'));
    if (!Number.isNaN(v)) extra += v * 5;
  }
  for (const m of tail.matchAll(/(\d+(?:[.,]\d+)?)\s*(?:huevos?|claras?|yemas?)\b/gi)) {
    const v = Number(m[1].replace(',', '.'));
    if (!Number.isNaN(v)) extra += v * 55;
  }
  return extra;
}

function computeGiftYield(r) {
  let g = r.yieldWeightGrams || 0;
  if (!g) {
    for (const ing of r.ingredients) {
      const amt = ing.amount ?? 0;
      const u = (ing.unit || '').toLowerCase().trim();
      if (amt > 0) {
        if (u === 'g' || u === 'ml') g += amt;
        else if (u.startsWith('unidad')) g += amt * estimateSingleUnitGrams(ing.name);
        else if (u.startsWith('cda')) g += amt * 15;
        else if (u.startsWith('cdta')) g += amt * 5;
      }
      g += parseCompoundExtrasGrams(ing.name);
    }
    g = Math.max(150, Math.round(g));
  }
  const t = r.title.toLowerCase();
  let unit = '1 receta';
  if (t.includes('queque') && !t.includes('panqueque')) unit = '1 queque';
  else if (t.includes('pizza')) unit = '1 pizza';
  else if (t.includes('alfajor')) unit = '1 tanda';
  const weightShort =
    g >= 995
      ? `~${String(Math.round((g / 1000) * 10) / 10).replace('.', ',')} kg`
      : `~${(Math.round(g / 10) / 100).toFixed(2).replace('.', ',')} kg`;
  return { unit, weightShort, label: `${unit} · ${weightShort}` };
}

const CATEGORY_LABELS = {
  desayunos: 'DESAYUNOS',
  'once-panaderia': 'ONCE & PANADERÍA',
  almuerzos: 'ALMUERZOS CASEROS',
  cenas: 'CENAS LIVIANAS',
  'postres-queques': 'POSTRES & QUEQUES',
  snacks: 'SNACKS & ONCE DULCE',
  batidos: 'BATIDOS SIN AZÚCAR',
};

// Cover circular photo baked cleanly with Sharp (100% bulletproof in all PDF viewers)
async function buildCoverCircleDataUri(relWebPath) {
  const clean = relWebPath.replace(/^\//, '');
  const full = path.join(ROOT, 'public', clean);
  const outer = 480;
  const inner = 435;
  const offset = Math.round((outer - inner) / 2);

  const circleMask = Buffer.from(
    `<svg width="${inner}" height="${inner}" xmlns="http://www.w3.org/2000/svg"><circle cx="${inner / 2}" cy="${inner / 2}" r="${inner / 2}" fill="#ffffff"/></svg>`
  );
  const maskedDish = await sharp(full)
    .resize(inner, inner, { fit: 'cover', position: 'center' })
    .modulate({ saturation: 1.12, brightness: 1.03 })
    .linear(1.05, -5)
    .ensureAlpha()
    .composite([{ input: circleMask, blend: 'dest-in' }])
    .png()
    .toBuffer();

  const ringBgSvg = Buffer.from(
    `<svg width="${outer}" height="${outer}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${outer}" height="${outer}" fill="#F9FAF6"/>
      <circle cx="${outer / 2}" cy="${outer / 2}" r="${outer / 2}" fill="#DCEEC8"/>
    </svg>`
  );

  const composedPng = await sharp(ringBgSvg)
    .composite([{ input: maskedDish, top: offset, left: offset }])
    .png()
    .toBuffer();

  const finalJpg = await sharp(composedPng)
    .extract({ left: 0, top: 0, width: 417, height: 424 })
    .jpeg({ quality: 58, mozjpeg: true })
    .toBuffer();

  return `data:image/jpeg;base64,${finalJpg.toString('base64')}`;
}

const coverCircleUri = await buildCoverCircleDataUri('/images/niche/pastel-choclo-casero-sin-azucar.webp');
const logoUri = await imgDataUri('/images/niche/logo-mesa-sana.webp', 160, 65);

// Page 2: 9-card visual showcase grid (exact Reference Page 2 visual energy)
const categoryCards = await Promise.all([
  {
    topLabel: 'MESA SANA',
    title: 'DESAYUNOS',
    bigWord: 'SANOS',
    pill: '15 RECETAS · DÍA A DÍA',
    path: '/images/niche/huevos-revueltos-espinaca-curcuma.webp',
  },
  {
    topLabel: 'BONO INCLUIDO',
    title: 'PANADERÍA',
    bigWord: 'CHILENA',
    pill: 'MARRAQUETA · HALLULLA · AMASADO',
    path: '/images/niche/marraqueta-chilena-sin-gluten.webp',
  },
  {
    topLabel: 'MESA SANA',
    title: 'ALMUERZOS',
    bigWord: 'CASEROS',
    pill: '20 RECETAS · CAZUELA · CHARQUICÁN',
    path: '/images/niche/cazuela-vacuno-liviana-sin-fideos.webp',
  },
  {
    topLabel: 'MESA SANA',
    title: 'CENAS',
    bigWord: 'LIVIANAS',
    pill: '14 RECETAS · DIGESTIVAS',
    path: '/images/niche/crema-zapallo-jengibre-digestiva.webp',
  },
  {
    topLabel: 'MESA SANA',
    title: 'EMPANADAS',
    bigWord: 'Y MASAS',
    pill: 'PIZZA · ÑOQUIS · SOPAIPILLAS',
    path: '/images/niche/empanadas-pino-horno-sin-gluten.webp',
  },
  {
    topLabel: 'MESA SANA',
    title: 'POSTRES',
    bigWord: 'SIN AZÚCAR',
    pill: 'PIE DE LIMÓN · KUCHEN · BRAZO',
    path: '/images/niche/pie-limon-sin-azucar-sin-gluten.webp',
  },
  {
    topLabel: 'MESA SANA',
    title: 'QUEQUES',
    bigWord: 'HÚMEDOS',
    pill: 'COLECCIÓN ESPECIAL · SIN GLUTEN',
    path: '/images/niche/queque-marmol-cacao-vainilla-vip.webp',
  },
  {
    topLabel: 'MESA SANA',
    title: 'SNACKS',
    bigWord: 'Y ONCE',
    pill: '12 RECETAS · ALFAJORES · KUCHEN',
    path: '/images/niche/kuchen-frambuesa-sin-azucar-chile.webp',
  },
  {
    topLabel: 'MESA SANA',
    title: 'BATIDOS',
    bigWord: 'NATURALES',
    pill: '12 RECETAS · CERO AZÚCAR',
    path: '/images/niche/batido-verde-digestivo-espinaca-pepino.webp',
  },
].map(async (c) => ({ ...c, uri: await imgDataUri(c.path, 190, 50) })));

// Page 11: 4 App Modules / Tools (Reference Page 3 layout)
const appTools = await Promise.all([
  {
    kicker: 'HERRAMIENTA 1',
    coverTop: 'MESA SANA',
    coverTitle: 'MENÚ\nSEMANAL',
    coverPill: '5 COMIDAS AL DÍA',
    title: 'Menú semanal automático + Lista del súper',
    desc: 'Organiza tu desayuno, almuerzo, once, cena y postre de toda la semana en un toque y envía todos los ingredientes a tu lista de compras.',
    path: '/images/niche/pastel-choclo-casero-sin-azucar.webp',
  },
  {
    kicker: 'HERRAMIENTA 2',
    coverTop: 'MESA SANA',
    coverTitle: 'BUSCADOR\nDE COCINA',
    coverPill: 'SUSTITUTOS CHILE',
    title: '«¿Qué tengo en mi cocina?» + Reemplazos',
    desc: 'Toca los ingredientes que tienes hoy en tu casa (pollo, avena, zapallo, maicena) y ve qué preparar al instante con reemplazos chilenos.',
    path: '/images/niche/noquis-papa-sin-gluten-maicena.webp',
  },
  {
    kicker: 'HERRAMIENTA 3',
    coverTop: 'MESA SANA',
    coverTitle: 'MI\nLIBRETA',
    coverPill: 'CONTROL DIARIO',
    title: 'Mi Libreta de Control Diario (Personal)',
    desc: 'Registra tus mediciones por fecha y hora (Baja / Normal / Alta) con tus notas en el celular, y exporta el resumen por WhatsApp en Pack2 Full VIP.',
    path: '/images/niche/queque-naranja-entera-vip.webp',
  },
  {
    kicker: 'HERRAMIENTA 4',
    coverTop: 'MESA SANA',
    coverTitle: 'PACK\nPDFS VIP',
    coverPill: 'DESCARGA E IMPRIME',
    title: 'Recetas descargables + Colección Queques Sanos',
    desc: 'Imprime tus recetas favoritas cuando quieras y desbloquea la Colección Especial de Queques Sanos, Viandas para Congelar y 12 Batidos.',
    path: '/images/niche/flan-leche-asada-sin-azucar.webp',
  },
].map(async (t) => ({ ...t, uri: await imgDataUri(t.path, 220, 54) })));

// Pages 3..10: 8 Real Gift Recipes (Exact Reference Pages 4–7 energy!)
const recipePagesHtml = (await Promise.all(
  giftRecipes.map(async (r, idx) => {
    const recNum = String(idx + 1).padStart(2, '0');
    const photoUri = await imgDataUri(r.image, 390, 50);
    const substitutes = r.ingredients.filter((ing) => ing.substitute);

    // Scale title font smoothly so long titles fit crisp on 1-2 lines without crowding
    const titleSizePt = r.title.length > 52 ? 19.5 : r.title.length > 42 ? 21 : 23;
    const isDenseRecipe = r.ingredients.length >= 8 || r.steps.length >= 4;

    const ingredientsHtml = r.ingredients
      .map(
        (ing) => `
          <li>
            <strong>${formatAmount(ing.amount, ing.unit)}</strong> de ${esc(ing.name)}
          </li>`
      )
      .join('');

    const stepsHtml = r.steps
      .map(
        (st, sIdx) => `
          <div class="step-item">
            <span class="step-num">${sIdx + 1}.</span>
            <div class="step-text">
              <strong>${esc(st.title)}:</strong> ${esc(st.instruction)}
            </div>
          </div>`
      )
      .join('');

    const badgesRibbon = r.badges.slice(0, 2).map((b) => esc(b.toUpperCase())).join(' · ');
    const yieldMeta = computeGiftYield(r);

    const bottomNotesHtml =
      substitutes.length > 0
        ? `<div class="notes-grid two-col">
             <div class="note-card tip-card">
               <div class="note-kicker green">Secretito anti-fallo</div>
               <p>${esc(r.troubleshootingTip)}</p>
             </div>
             <div class="note-card planb-card">
               <div class="note-kicker red">Reemplazos en Chile (Sustitutos)</div>
               ${substitutes
                 .map(
                   (s) =>
                     `<p><strong>${esc(s.name.split('(')[0].trim())}:</strong> ${esc(s.substitute.replacement)}.</p>`
                 )
                 .join('')}
             </div>
           </div>`
        : `<div class="notes-grid one-col">
             <div class="note-card tip-card">
               <div class="note-kicker green">Secretito anti-fallo para que te quede increíble</div>
               <p>${esc(r.troubleshootingTip)}</p>
             </div>
           </div>`;

    return `
      <section class="page recipe-frame">
        <div class="frame-header">
          <div class="brand-white">
            <span class="brand-main">mesa sana</span>
            <span class="brand-sub">SIN GLUTEN / SIN AZÚCAR</span>
          </div>
          <div class="frame-right-kicker">MUESTRA REAL · RECETA ${recNum} DE 08</div>
        </div>

        <div class="recipe-sheet ${isDenseRecipe ? 'dense' : ''}">
          <div class="recipe-hero-photo">
            <img src="${photoUri}" alt="${esc(r.title)}" />
            <div class="photo-watermark">OFERTA PACK</div>
          </div>

          <div class="crimson-ribbon">
            PREPARACIÓN: ${r.prepMinutes} MIN &nbsp;/&nbsp; ${r.baseServings} PORC. (${esc(yieldMeta.label.toUpperCase())}) &nbsp;/&nbsp; ${badgesRibbon}
          </div>

          <div class="sheet-body">
            <div class="sheet-content-z">
              <h1 class="recipe-big-title" style="font-size:${titleSizePt}pt;">${esc(r.title)}</h1>

              <div class="recipe-cols">
                <div class="col-ing">
                  <div class="col-heading">Ingredientes</div>
                  <ul class="ing-list">${ingredientsHtml}</ul>
                </div>

                <div class="col-prep">
                  <div class="col-heading">Preparación</div>
                  <div class="steps-wrap">${stepsHtml}</div>
                </div>
              </div>
            </div>

            <div class="blank-space-watermark" aria-hidden="true">OFERTA PACK</div>

            <div class="sheet-bottom">
              <div class="facts-section">
                <div class="facts-title">Resumen práctico de esta receta</div>
                <div class="facts-strip">
                  <div class="fact-cell">
                    <span class="fact-label">Categoría</span>
                    <strong class="fact-val">${esc(CATEGORY_LABELS[r.category] || r.category)}</strong>
                  </div>
                  <div class="fact-cell">
                    <span class="fact-label">Tiempo</span>
                    <strong class="fact-val">${r.prepMinutes} min</strong>
                  </div>
                  <div class="fact-cell">
                    <span class="fact-label">Rinde aprox.</span>
                    <strong class="fact-val">${esc(yieldMeta.label)}</strong>
                  </div>
                  <div class="fact-cell">
                    <span class="fact-label">Dificultad</span>
                    <strong class="fact-val">${esc(r.difficulty)}</strong>
                  </div>
                  <div class="fact-cell">
                    <span class="fact-label">Congelado</span>
                    <strong class="fact-val">${r.freezerFriendly ? 'Apto freezer' : 'Del día'}</strong>
                  </div>
                </div>
              </div>

              ${bottomNotesHtml}

              <div class="recipe-num-footer">${recNum}</div>
            </div>
          </div>
        </div>
      </section>
    `;
  })
)).join('\n');

const categoryCardsHtml = categoryCards
  .map(
    (c) => `
      <div class="cat-card">
        <img src="${c.uri}" alt="${esc(c.title)}" />
        <div class="cat-overlay">
          <div class="cat-top">${esc(c.topLabel)}</div>
          <div class="cat-title">${esc(c.title)}</div>
          <div class="cat-big">${esc(c.bigWord)}</div>
          <div class="cat-pill">${esc(c.pill)}</div>
        </div>
      </div>`
  )
  .join('');

const appToolsHtml = appTools
  .map(
    (t) => `
      <div class="tool-row">
        <div class="tool-thumb">
          <img src="${t.uri}" alt="${esc(t.title)}" />
          <div class="tool-thumb-overlay">
            <span class="tool-thumb-top">${esc(t.coverTop)}</span>
            <span class="tool-thumb-title">${esc(t.coverTitle).replace(/\n/g, '<br/>')}</span>
            <span class="tool-thumb-pill">${esc(t.coverPill)}</span>
          </div>
        </div>
        <div class="tool-copy">
          <div class="tool-kicker">${esc(t.kicker)}</div>
          <h2 class="tool-title">${esc(t.title)}</h2>
          <p class="tool-desc">${esc(t.desc)}</p>
        </div>
      </div>`
  )
  .join('');

const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Mesa Sana — Selección de 8 Recetas Reales</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: 'Segoe UI', Arial, Helvetica, sans-serif;
      color: #113726;
      background: #F8FAF5;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .page {
      width: 210mm;
      height: 297mm;
      position: relative;
      overflow: hidden;
      page-break-after: always;
      display: flex;
      flex-direction: column;
    }
    .page:last-child {
      page-break-after: auto;
    }

    /* Shared Brand Lockup (Dark on Light) */
    .top-nav {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8mm;
    }
    .brand-dark {
      display: flex;
      align-items: center;
      gap: 9px;
    }
    .brand-dark img {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      object-fit: cover;
    }
    .brand-text-col {
      display: flex;
      flex-direction: column;
      line-height: 1;
    }
    .brand-dark .brand-main {
      font-family: 'Segoe UI', Arial, sans-serif;
      font-size: 18pt;
      font-weight: 800;
      letter-spacing: -0.03em;
      color: #113726;
    }
    .brand-dark .brand-sub {
      font-size: 6.8pt;
      font-weight: 700;
      letter-spacing: 0.16em;
      color: #2F5D40;
      margin-top: 2px;
    }
    .nav-right {
      font-size: 9.5pt;
      font-weight: 800;
      letter-spacing: 0.14em;
      color: #2F5D40;
      text-transform: uppercase;
    }

    /* Shared Mixed Sans + Serif Italic Headline */
    .kicker {
      font-size: 9.5pt;
      font-weight: 800;
      letter-spacing: 0.14em;
      color: #2F5D40;
      text-transform: uppercase;
      margin-bottom: 3mm;
    }
    .hero-headline {
      font-family: 'Segoe UI', Arial, sans-serif;
      font-weight: 800;
      color: #113726;
      letter-spacing: -0.03em;
      line-height: 1.08;
    }
    .hero-headline .italic-accent {
      font-family: Georgia, 'Times New Roman', serif;
      font-style: italic;
      font-weight: 600;
      letter-spacing: -0.01em;
      margin-left: 3px;
    }

    /* ==============================================================
       PAGE 1: COVER (Exact visual punch of Reference Page 1)
       ============================================================== */
    .cover-page {
      background: #F9FAF6;
    }
    .cover-top-strip {
      background: #113726;
      color: #FFFFFF;
      text-align: center;
      padding: 4mm 10mm;
      font-size: 9pt;
      font-weight: 800;
      letter-spacing: 0.14em;
      text-transform: uppercase;
    }
    .cover-content {
      padding: 11mm 16mm 14mm 16mm;
      flex: 1;
      display: flex;
      flex-direction: column;
      position: relative;
      z-index: 2;
    }
    .cover-h1 {
      font-size: 42pt;
      margin-bottom: 5.5mm;
    }
    .cover-lead {
      font-size: 13.8pt;
      line-height: 1.48;
      color: #36453C;
      max-width: 155mm;
      margin-bottom: 7mm;
      font-weight: 500;
    }
    .cover-checks {
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 3.8mm;
      margin-bottom: auto;
    }
    .cover-checks li {
      display: flex;
      align-items: center;
      gap: 11px;
      font-size: 13pt;
      font-weight: 600;
      color: #15261D;
    }
    .check-circle {
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background: #B7E567;
      color: #113726;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 12pt;
      font-weight: 900;
      flex-shrink: 0;
    }
    .cover-price-anchor {
      margin-top: auto;
      max-width: 90mm;
    }
    .cover-price-kicker {
      font-size: 9.5pt;
      font-weight: 800;
      letter-spacing: 0.13em;
      color: #2F5D40;
      text-transform: uppercase;
      margin-bottom: 1.5mm;
    }
    .cover-price-num {
      font-size: 40pt;
      font-weight: 800;
      color: #113726;
      letter-spacing: -0.03em;
      line-height: 1;
    }
    .cover-price-num span {
      font-size: 16pt;
      font-weight: 800;
      letter-spacing: 0.02em;
      margin-left: 2px;
    }
    .cover-price-sub {
      font-size: 11.2pt;
      color: #46544B;
      margin-top: 2.5mm;
      font-weight: 500;
    }

    /* Big bleeding circular food photo + floating lime badge */
    .cover-photo-ring {
      position: absolute;
      right: 0;
      bottom: 0;
      width: 120mm;
      height: 122mm;
      z-index: 1;
      pointer-events: none;
    }
    .cover-photo-ring img {
      width: 100%;
      height: 100%;
      display: block;
    }
    .cover-floating-badge {
      position: absolute;
      right: 92mm;
      bottom: 92mm;
      width: 44mm;
      height: 44mm;
      border-radius: 50%;
      background: #B7E567;
      border: 4.5px solid #FFFFFF;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      z-index: 3;
      color: #113726;
    }
    .badge-big-num {
      font-size: 32pt;
      font-weight: 900;
      line-height: 0.95;
      letter-spacing: -0.03em;
    }
    .badge-small-text {
      font-size: 8.5pt;
      font-weight: 800;
      letter-spacing: 0.06em;
      line-height: 1.2;
      margin-top: 2px;
      text-transform: uppercase;
    }

    /* ==============================================================
       PAGE 2: 3x3 VISUAL CATEGORY SHOWCASE (Exact Reference Page 2)
       ============================================================== */
    .showcase-page {
      background: #F9FAF6;
      padding: 13mm 15mm 11mm 15mm;
    }
    .page2-h1 {
      font-size: 30pt;
      margin-bottom: 6.5mm;
    }
    .cat-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      grid-template-rows: repeat(3, 1fr);
      gap: 4.5mm;
      flex: 1;
    }
    .cat-card {
      position: relative;
      border-radius: 11px;
      overflow: hidden;
      border: 1px solid #C8D6BE;
      background: #142219;
    }
    .cat-card img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .cat-overlay {
      position: absolute;
      inset: 0;
      background: linear-gradient(
        180deg,
        rgba(10, 26, 18, 0.35) 0%,
        rgba(10, 26, 18, 0.62) 50%,
        rgba(10, 26, 18, 0.78) 100%
      );
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 4mm;
    }
    .cat-top {
      font-size: 7pt;
      font-weight: 800;
      letter-spacing: 0.18em;
      color: #E5F5D3;
      margin-bottom: 1.5mm;
      text-transform: uppercase;
      border-top: 1px solid rgba(255, 255, 255, 0.45);
      border-bottom: 1px solid rgba(255, 255, 255, 0.45);
      padding: 1.5px 6px;
    }
    .cat-title {
      font-family: Arial, 'Segoe UI', sans-serif;
      font-size: 13pt;
      font-weight: 900;
      color: #FFFFFF;
      line-height: 1.05;
      letter-spacing: 0.02em;
    }
    .cat-big {
      font-family: Arial, 'Segoe UI', sans-serif;
      font-size: 17.5pt;
      font-weight: 900;
      color: #FFFFFF;
      line-height: 1.02;
      margin-bottom: 2.5mm;
    }
    .cat-pill {
      font-size: 6.7pt;
      font-weight: 800;
      letter-spacing: 0.05em;
      color: #113726;
      background: #F5C542;
      padding: 2.5px 8px;
      border-radius: 999px;
      text-transform: uppercase;
    }
    .showcase-note {
      margin-top: 4.5mm;
      background: #113726;
      color: #FFFFFF;
      border-radius: 10px;
      padding: 3.2mm 5mm;
      text-align: center;
      font-size: 9.8pt;
      font-weight: 600;
    }
    .showcase-note strong {
      color: #B7E567;
    }

    /* ==============================================================
       PAGES 3..10: RECIPE CARDS (Exact Reference Pages 4–7 energy!)
       ============================================================== */
    .recipe-frame {
      background: #113726;
      padding: 0 9mm 8.5mm 9mm;
    }
    .frame-header {
      height: 15.5mm;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 1mm;
    }
    .brand-white {
      display: flex;
      flex-direction: column;
      line-height: 1;
    }
    .brand-white .brand-main {
      font-size: 16pt;
      font-weight: 800;
      letter-spacing: -0.03em;
      color: #FFFFFF;
    }
    .brand-white .brand-sub {
      font-size: 6.6pt;
      font-weight: 700;
      letter-spacing: 0.16em;
      color: #B7E567;
      margin-top: 2px;
    }
    .frame-right-kicker {
      font-size: 9.5pt;
      font-weight: 800;
      letter-spacing: 0.14em;
      color: #DDF3BE;
      text-transform: uppercase;
    }
    .recipe-sheet {
      flex: 1;
      background: #FFFFFF;
      border-radius: 16px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      border: 1.5px solid #2A1618;
    }
    .recipe-hero-photo {
      width: 100%;
      height: 86mm;
      overflow: hidden;
      flex-shrink: 0;
      position: relative;
    }
    .photo-watermark {
      position: absolute;
      right: 4mm;
      bottom: 3mm;
      background: rgba(17, 55, 38, 0.56);
      color: rgba(255, 255, 255, 0.92);
      font-size: 6.5pt;
      font-weight: 800;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      padding: 2px 8px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.25);
      pointer-events: none;
    }
    .recipe-sheet.dense .recipe-hero-photo {
      height: 79mm;
    }
    .recipe-hero-photo img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center;
      display: block;
    }
    .crimson-ribbon {
      background: #C4201A;
      color: #FFFFFF;
      text-align: center;
      padding: 2.8mm 4mm;
      font-size: 9pt;
      font-weight: 800;
      letter-spacing: 0.045em;
      text-transform: uppercase;
      flex-shrink: 0;
    }
    .sheet-body {
      padding: 4.5mm 7mm 3.5mm 7mm;
      flex: 1;
      display: flex;
      flex-direction: column;
      position: relative;
      overflow: hidden;
    }
    .blank-space-watermark {
      margin: auto 0;
      text-align: center;
      font-family: Arial, 'Segoe UI', sans-serif;
      font-size: 13pt;
      font-weight: 800;
      letter-spacing: 0.28em;
      color: rgba(17, 55, 38, 0.16);
      text-transform: uppercase;
      user-select: none;
      pointer-events: none;
      padding: 1.5mm 0;
    }
    .sheet-content-z {
      position: relative;
      z-index: 2;
    }
    .recipe-big-title {
      font-family: Arial, 'Segoe UI', sans-serif;
      font-weight: 900;
      text-transform: uppercase;
      text-align: center;
      color: #113726;
      line-height: 1.08;
      letter-spacing: -0.015em;
      margin-bottom: 4.5mm;
    }
    .recipe-cols {
      display: grid;
      grid-template-columns: 42% 54%;
      gap: 4%;
      align-items: start;
      margin-bottom: 4mm;
    }
    .col-heading {
      font-size: 13.5pt;
      font-weight: 800;
      color: #111814;
      text-align: center;
      border-bottom: 2.2px solid #113726;
      padding-bottom: 1.5mm;
      margin-bottom: 3.2mm;
    }
    .ing-list {
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 2.2mm;
    }
    .ing-list li {
      font-size: 10.7pt;
      line-height: 1.38;
      color: #161E1A;
      padding-left: 11px;
      position: relative;
    }
    .ing-list li::before {
      content: '';
      position: absolute;
      left: 0;
      top: 6px;
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: #C4201A;
    }
    .ing-list strong {
      color: #113726;
      font-weight: 800;
    }
    .recipe-sheet.dense .ing-list {
      gap: 1.7mm;
    }
    .recipe-sheet.dense .ing-list li {
      font-size: 10pt;
      line-height: 1.33;
    }
    .steps-wrap {
      display: flex;
      flex-direction: column;
      gap: 3mm;
    }
    .step-item {
      display: flex;
      align-items: flex-start;
      gap: 7px;
      font-size: 10.7pt;
      line-height: 1.4;
      color: #161E1A;
    }
    .step-num {
      font-weight: 900;
      color: #C4201A;
      font-size: 11.2pt;
      min-width: 18px;
      flex-shrink: 0;
    }
    .step-text strong {
      color: #113726;
      font-weight: 800;
    }
    .recipe-sheet.dense .steps-wrap {
      gap: 2.1mm;
    }
    .recipe-sheet.dense .step-item {
      font-size: 10pt;
      line-height: 1.34;
    }

    /* Bottom facts strip + notes inside white card */
    .sheet-bottom {
      margin-top: auto;
      position: relative;
      z-index: 2;
    }
    .facts-section {
      margin-bottom: 3.5mm;
    }
    .facts-title {
      font-size: 11pt;
      font-weight: 800;
      color: #111814;
      text-align: center;
      border-bottom: 2px solid #113726;
      padding-bottom: 1.2mm;
      margin-bottom: 2.5mm;
    }
    .facts-strip {
      display: grid;
      grid-template-columns: 1.15fr 0.7fr 1.25fr 0.75fr 0.95fr;
      text-align: center;
    }
    .fact-cell {
      padding: 0 3px;
      border-right: 1.5px solid #113726;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }
    .fact-cell:last-child {
      border-right: none;
    }
    .fact-label {
      font-size: 8.2pt;
      font-weight: 700;
      color: #46544B;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .fact-val {
      font-size: 10.2pt;
      font-weight: 900;
      color: #113726;
      margin-top: 1px;
    }
    .notes-grid {
      display: grid;
      gap: 3mm;
      margin-bottom: 2.5mm;
    }
    .notes-grid.two-col {
      grid-template-columns: 1fr 1fr;
    }
    .notes-grid.one-col {
      grid-template-columns: 1fr;
    }
    .note-card {
      border-radius: 9px;
      padding: 2.8mm 3.6mm;
    }
    .tip-card {
      background: #EBF4E2;
      border-left: 4px solid #113726;
    }
    .planb-card {
      background: #FDF2EE;
      border-left: 4px solid #C4201A;
    }
    .note-kicker {
      font-size: 8.2pt;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      margin-bottom: 1mm;
    }
    .note-kicker.green {
      color: #113726;
    }
    .note-kicker.red {
      color: #B91C1C;
    }
    .note-card p {
      font-size: 9pt;
      line-height: 1.36;
      color: #1B251F;
    }
    .note-card p + p {
      margin-top: 1mm;
    }
    .recipe-footer-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 1mm;
    }
    .recipe-brand-mark {
      font-size: 7.4pt;
      font-weight: 700;
      color: #6B7C71;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    .recipe-num-footer {
      text-align: center;
      font-size: 11.5pt;
      font-weight: 900;
      color: #113726;
      letter-spacing: 0.05em;
    }

    /* ==============================================================
       PAGE 11: APP MODULES (Exact Reference Page 3 fresh sage look!)
       ============================================================== */
    .tools-page {
      background: #EBF3E3;
      padding: 14mm 16mm 12mm 16mm;
    }
    .page11-h1 {
      font-size: 30pt;
      margin-bottom: 8mm;
    }
    .tools-stack {
      display: flex;
      flex-direction: column;
      gap: 6.5mm;
      flex: 1;
    }
    .tool-row {
      display: grid;
      grid-template-columns: 44mm 1fr;
      gap: 7mm;
      align-items: center;
    }
    .tool-thumb {
      width: 44mm;
      height: 50mm;
      border-radius: 12px;
      overflow: hidden;
      position: relative;
      border: 1px solid #C8D6BE;
      background: #113726;
    }
    .tool-thumb img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .tool-thumb-overlay {
      position: absolute;
      inset: 0;
      background: linear-gradient(180deg, rgba(10, 26, 18, 0.38) 0%, rgba(10, 26, 18, 0.72) 100%);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 3mm;
    }
    .tool-thumb-top {
      font-size: 6.5pt;
      font-weight: 800;
      letter-spacing: 0.16em;
      color: #E2F5CC;
      margin-bottom: 1.5mm;
    }
    .tool-thumb-title {
      font-family: Arial, 'Segoe UI', sans-serif;
      font-size: 13.5pt;
      font-weight: 900;
      color: #FFFFFF;
      line-height: 1.05;
      margin-bottom: 2.5mm;
    }
    .tool-thumb-pill {
      font-size: 6.5pt;
      font-weight: 800;
      background: #F5C542;
      color: #113726;
      padding: 2px 7px;
      border-radius: 999px;
      letter-spacing: 0.04em;
    }
    .tool-kicker {
      font-size: 9.5pt;
      font-weight: 800;
      letter-spacing: 0.14em;
      color: #2F5D40;
      margin-bottom: 1.5mm;
    }
    .tool-title {
      font-size: 17.5pt;
      font-weight: 800;
      color: #113726;
      line-height: 1.18;
      margin-bottom: 2mm;
      letter-spacing: -0.02em;
    }
    .tool-desc {
      font-size: 11.2pt;
      line-height: 1.48;
      color: #36453C;
      font-weight: 500;
    }

    /* ==============================================================
       PAGE 12: 3 CLEAR PLANS (Big, Crisp, Zero Cramping)
       ============================================================== */
    .plans-page {
      background: #F9FAF6;
      padding: 14mm 16mm 13mm 16mm;
    }
    .page12-h1 {
      font-size: 30pt;
      margin-bottom: 7mm;
    }
    .plans-list {
      display: flex;
      flex-direction: column;
      gap: 6mm;
      flex: 1;
    }
    .plan-box {
      background: #FFFFFF;
      border: 2px solid #D9E5CE;
      border-radius: 16px;
      padding: 6.5mm 7mm;
      display: flex;
      flex-direction: column;
      gap: 3.5mm;
    }
    .plan-box.featured {
      border: 3px solid #113726;
      background: #F1F8E9;
    }
    .plan-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
    }
    .plan-pill {
      display: inline-block;
      background: #B7E567;
      color: #113726;
      font-size: 8.5pt;
      font-weight: 800;
      letter-spacing: 0.09em;
      text-transform: uppercase;
      padding: 3.5px 11px;
      border-radius: 999px;
      margin-bottom: 2mm;
    }
    .plan-pill.dark {
      background: #113726;
      color: #B7E567;
    }
    .plan-title {
      font-size: 19pt;
      font-weight: 800;
      color: #113726;
      letter-spacing: -0.02em;
    }
    .plan-price-wrap {
      text-align: right;
      flex-shrink: 0;
    }
    .plan-price {
      font-size: 27pt;
      font-weight: 900;
      color: #113726;
      letter-spacing: -0.03em;
      line-height: 1;
    }
    .plan-price span {
      font-size: 11.5pt;
      font-weight: 800;
    }
    .plan-once {
      font-size: 9pt;
      font-weight: 700;
      color: #2F5D40;
      margin-top: 2px;
    }
    .plan-bullets {
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 2mm;
    }
    .plan-bullets li {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      font-size: 10.6pt;
      line-height: 1.4;
      color: #1E2B23;
      font-weight: 500;
    }
    .mini-check {
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: #B7E567;
      color: #113726;
      font-size: 9.5pt;
      font-weight: 900;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      margin-top: 1px;
    }
    .next-page-banner {
      margin-top: auto;
      background: #113726;
      color: #FFFFFF;
      border-radius: 12px;
      padding: 4.5mm 6mm;
      text-align: center;
      font-size: 11pt;
      font-weight: 600;
    }
    .next-page-banner strong {
      color: #B7E567;
    }

    /* ==============================================================
       PAGE 13: PAYMENT PAGE (Exact 1:1 DNA of Reference Page 9!)
       ============================================================== */
    .pay-page {
      background: #F6F9F2;
      padding: 12mm 15mm 10mm 15mm;
    }
    .pay-hero {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 5mm;
    }
    .pay-price-big {
      font-size: 36pt;
      font-weight: 900;
      color: #113726;
      letter-spacing: -0.03em;
      line-height: 1;
      margin-bottom: 1.5mm;
    }
    .pay-price-big span {
      font-size: 15pt;
      font-weight: 800;
    }
    .pay-price-sub {
      font-size: 11pt;
      color: #3F4E44;
      font-weight: 600;
    }
    .pay-badge-card {
      width: 32mm;
      height: 32mm;
      border-radius: 14px;
      background: #113726;
      padding: 2.5mm;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      flex-shrink: 0;
    }
    .pay-badge-card img {
      width: 15mm;
      height: 15mm;
      border-radius: 10px;
      margin-bottom: 1.5mm;
    }
    .pay-badge-card span {
      font-size: 7pt;
      font-weight: 800;
      color: #B7E567;
      letter-spacing: 0.06em;
      line-height: 1.15;
    }
    .pay-card {
      background: #FFFFFF;
      border: 1.5px solid #D9E5CE;
      border-radius: 16px;
      padding: 4mm 6mm;
      margin-bottom: 3.5mm;
    }
    .option-pill {
      display: inline-block;
      background: #B7E567;
      color: #113726;
      font-size: 8.5pt;
      font-weight: 900;
      letter-spacing: 0.08em;
      padding: 3px 11px;
      border-radius: 999px;
      margin-bottom: 1.8mm;
    }
    .pay-card-title {
      font-size: 15.5pt;
      font-weight: 800;
      color: #113726;
      letter-spacing: -0.02em;
      margin-bottom: 2.2mm;
    }
    .bank-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 2.5mm;
    }
    .bank-table tr {
      border-bottom: 1px solid #E5ECE0;
    }
    .bank-table td {
      padding: 1.4mm 0;
      font-size: 10.6pt;
      vertical-align: middle;
    }
    .bank-table td.bank-key {
      width: 34%;
      color: #55635A;
      font-weight: 500;
    }
    .bank-table td.bank-val {
      color: #113726;
      font-weight: 800;
    }
    .sage-note-box {
      background: #EAF3E2;
      border-radius: 10px;
      padding: 3.4mm 4.5mm;
      font-size: 10.6pt;
      line-height: 1.42;
      color: #182920;
      margin-bottom: 4mm;
      font-weight: 500;
    }
    .sage-note-box strong {
      color: #113726;
      font-weight: 800;
    }
    .btn-wa {
      display: block;
      width: 100%;
      text-align: center;
      background: #22C55E;
      color: #FFFFFF;
      text-decoration: none;
      font-size: 13.5pt;
      font-weight: 800;
      padding: 3.8mm 6mm;
      border-radius: 11px;
      letter-spacing: 0.01em;
    }
    .btn-mp {
      display: block;
      width: 100%;
      text-align: center;
      background: #009EE3;
      color: #FFFFFF;
      text-decoration: none;
      font-size: 13.5pt;
      font-weight: 800;
      padding: 3.8mm 6mm;
      border-radius: 11px;
      letter-spacing: 0.02em;
    }
    .legal-footer {
      margin-top: auto;
      font-size: 8.6pt;
      line-height: 1.42;
      color: #5A685E;
      text-align: left;
    }
  </style>
</head>
<body>

  <!-- ==================== PAGE 1: COVER ==================== -->
  <section class="page cover-page">
    <div class="cover-top-strip">
      SELECCIÓN DE MUESTRA · MESA SANA BY PACK DIGITAL PRO · 100% PARA TU CELULAR
    </div>

    <div class="cover-content">
      <div class="top-nav">
        <div class="brand-dark">
          <img src="${logoUri}" alt="Mesa Sana" />
          <div class="brand-text-col">
            <span class="brand-main">mesa sana</span>
            <span class="brand-sub">SIN GLUTEN / SIN AZÚCAR</span>
          </div>
        </div>
      </div>

      <div class="kicker">8 RECETAS REALES DE MUESTRA · EDICIÓN CHILE</div>

      <h1 class="hero-headline cover-h1">
        8 recetas reales.<br/>
        <span class="italic-accent">Más sabor, sin hinchazón.</span>
      </h1>

      <p class="cover-lead">
        Desayunos rápidos, almuerzos contundentes, cenas livianas, postres sin azúcar y batidos con ingredientes de cualquier supermercado de Chile ${CL_FLAG_SVG}
      </p>

      <ul class="cover-checks">
        <li><span class="check-circle">✓</span> Paso a paso claro y sin enredos</li>
        <li><span class="check-circle">✓</span> Ingredientes conocidos del súper chileno</li>
        <li><span class="check-circle">✓</span> Pensado para leer cómodo en tu celular</li>
      </ul>

      <div class="cover-price-anchor">
        <div class="cover-price-kicker">COLECCIÓN COMPLETA DESDE</div>
        <div class="cover-price-num">$4.700<span>CLP</span></div>
        <div class="cover-price-sub">Pago único · Hasta 105 recetas + herramientas</div>
      </div>
    </div>

    <div class="cover-floating-badge">
      <div class="badge-big-num">8</div>
      <div class="badge-small-text">RECETAS<br/>DE MUESTRA</div>
    </div>

    <div class="cover-photo-ring">
      <img src="${coverCircleUri}" alt="Mesa Sana comida chilena saludable" />
    </div>
  </section>

  <!-- ==================== PAGE 2: 9-CARD CATEGORY SHOWCASE ==================== -->
  <section class="page showcase-page">
    <div class="top-nav" style="margin-bottom: 5mm;">
      <div class="brand-dark">
        <img src="${logoUri}" alt="Mesa Sana" />
        <div class="brand-text-col">
          <span class="brand-main">mesa sana</span>
          <span class="brand-sub">SIN GLUTEN / SIN AZÚCAR</span>
        </div>
      </div>
      <div class="nav-right">QUÉ INCLUYE LA APP</div>
    </div>

    <div class="kicker">TODO EN UNA MINI APP EN TU CELULAR</div>
    <h1 class="hero-headline page2-h1">
      7 categorías y colecciones,<br/><span class="italic-accent">105 recetas chilenas.</span>
    </h1>

    <div class="cat-grid">
      ${categoryCardsHtml}
    </div>

    <div class="showcase-note">
      En las próximas 8 páginas te compartimos <strong>8 recetas reales</strong> de estas categorías (Huevos con Espinaca y Cúrcuma, Cazuela Liviana, Pastel de Choclo, Charquicán, Crema de Zapallo y Jengibre, Queque de Vainilla y Limón, Leche Asada Sin Azúcar y Batido Verde).
    </div>
  </section>

  <!-- ==================== PAGES 3..10: 8 REAL GIFT RECIPES ==================== -->
  ${recipePagesHtml}

  <!-- ==================== PAGE 11: APP TOOLS (FRESH SAGE) ==================== -->
  <section class="page tools-page">
    <div class="top-nav" style="margin-bottom: 6mm;">
      <div class="brand-dark">
        <img src="${logoUri}" alt="Mesa Sana" />
        <div class="brand-text-col">
          <span class="brand-main">mesa sana</span>
          <span class="brand-sub">SIN GLUTEN / SIN AZÚCAR</span>
        </div>
      </div>
      <div class="nav-right">HERRAMIENTAS</div>
    </div>

    <div class="kicker">MUCHO MÁS QUE UN PDF SUELTO</div>
    <h1 class="hero-headline page11-h1">
      Tu App viene <span class="italic-accent">con estas herramientas.</span>
    </h1>

    <div class="tools-stack">
      ${appToolsHtml}
    </div>
  </section>

  <!-- ==================== PAGE 12: 2 UNIFIED PACKS ==================== -->
  <section class="page plans-page">
    <div class="top-nav" style="margin-bottom: 5.5mm;">
      <div class="brand-dark">
        <img src="${logoUri}" alt="Mesa Sana" />
        <div class="brand-text-col">
          <span class="brand-main">mesa sana</span>
          <span class="brand-sub">SIN GLUTEN / SIN AZÚCAR</span>
        </div>
      </div>
      <div class="nav-right">ELIGE TU PACK</div>
    </div>

    <div class="kicker">PAGO ÚNICO DE POR VIDA · SIN MENSUALIDADES</div>
    <h1 class="hero-headline page12-h1">
      Elige tu colección <span class="italic-accent">y empieza hoy.</span>
    </h1>

    <div class="plans-list" style="gap: 7mm;">
      <div class="plan-box featured" style="padding: 8mm 8mm; gap: 4.5mm;">
        <div class="plan-head">
          <div>
            <span class="plan-pill dark">OPCIÓN 1 · MÁS ELEGIDA</span>
            <h2 class="plan-title" style="font-size: 21pt;">PACK1 PREMIUM</h2>
          </div>
          <div class="plan-price-wrap">
            <div class="plan-price" style="font-size: 29pt;">$4.700 <span>CLP</span></div>
            <div class="plan-once">Pago único</div>
          </div>
        </div>
        <ul class="plan-bullets" style="gap: 2.8mm;">
          <li style="font-size: 11.2pt;"><span class="mini-check">✓</span><span><strong>75 recetas distribuidas en 7 categorías</strong> (Desayunos, Almuerzos, Once, Cenas, Postres, Snacks y Batidos).</span></li>
          <li style="font-size: 11.2pt;"><span class="mini-check">✓</span><span><strong>12 recetas de panadería chilena sin gluten</strong> (Marraqueta, Hallulla, Pan Amasado y más).</span></li>
          <li style="font-size: 11.2pt;"><span class="mini-check">✓</span><span><strong>Menú semanal organizado</strong> con 5 comidas al día + Lista del súper automática.</span></li>
          <li style="font-size: 11.2pt;"><span class="mini-check">✓</span><span><strong>Libreta de control diario</strong> + Guía de harinas y reemplazos en supermercados de Chile.</span></li>
          <li style="font-size: 11.2pt;"><span class="mini-check">✓</span><span><strong>App Interactiva Mesa Sana</strong> + Fichas imprimibles paso a paso.</span></li>
        </ul>
      </div>

      <div class="plan-box" style="padding: 8mm 8mm; gap: 4.5mm;">
        <div class="plan-head">
          <div>
            <span class="plan-pill">OPCIÓN 2 · COLECCIÓN COMPLETA</span>
            <h2 class="plan-title" style="font-size: 21pt;">PACK2 FULL VIP</h2>
          </div>
          <div class="plan-price-wrap">
            <div class="plan-price" style="font-size: 29pt;">$7.700 <span>CLP</span></div>
            <div class="plan-once">Pago único</div>
          </div>
        </div>
        <ul class="plan-bullets" style="gap: 2.8mm;">
          <li style="font-size: 11.2pt;"><span class="mini-check">✓</span><span><strong>Incluye TODO el Pack1 Premium</strong>, más biblioteca ampliada de <strong>105 recetas</strong>.</span></li>
          <li style="font-size: 11.2pt;"><span class="mini-check">✓</span><span><strong>16 recetas de panadería y once chilena</strong> sin gluten.</span></li>
          <li style="font-size: 11.2pt;"><span class="mini-check">✓</span><span><strong>Colección especial de queques sin azúcar</strong> y <strong>39 viandas para congelar</strong>.</span></li>
          <li style="font-size: 11.2pt;"><span class="mini-check">✓</span><span><strong>5 PDFs completos imprimibles</strong> listos para descargar o imprimir.</span></li>
          <li style="font-size: 11.2pt;"><span class="mini-check">✓</span><span><strong>Resumen exportable de tu libreta</strong> por WhatsApp · Ideal para compartir en familia.</span></li>
        </ul>
      </div>
    </div>

    <div class="next-page-banner">
      👉 En la siguiente página tienes los <strong>datos oficiales de pago</strong> (BancoEstado CuentaRUT o Scotiabank) para activar tu acceso hoy mismo.
    </div>
  </section>

  <!-- ==================== PAGE 13: PAYMENT (CuentaRUT + Scotiabank) ==================== -->
  <section class="page pay-page">
    <div class="top-nav" style="margin-bottom: 4mm;">
      <div class="brand-dark">
        <img src="${logoUri}" alt="Mesa Sana" />
        <div class="brand-text-col">
          <span class="brand-main">mesa sana</span>
          <span class="brand-sub">SIN GLUTEN / SIN AZÚCAR</span>
        </div>
      </div>
      <div class="nav-right">CÓMO PAGAR</div>
    </div>

    <div class="pay-hero" style="margin-bottom: 4mm; padding: 4mm 6mm;">
      <div>
        <div class="kicker" style="margin-bottom: 1.2mm;">PAGO ÚNICO · ACCESO DE POR VIDA</div>
        <div class="pay-price-big" style="font-size: 27pt;">Desde $4.700<span>CLP</span></div>
        <div class="pay-price-sub">Pack1 Premium $4.700 · Pack2 Full VIP $7.700</div>
      </div>
      <div class="pay-badge-card">
        <img src="${logoUri}" alt="Mesa Sana" />
        <span>RECETARIO<br/>105 RECETAS</span>
      </div>
    </div>

    <div class="pay-card">
      <div class="option-pill">OPCIÓN 1</div>
      <h2 class="pay-card-title">BancoEstado — CuentaRUT</h2>
      <p style="font-size:9pt;font-weight:700;color:#2F5D40;margin:-1.4mm 0 2mm 0;">
        Transferencia o depósito en CajaVecina / sucursal
      </p>

      <table class="bank-table" style="margin-bottom: 0;">
        <tr>
          <td class="bank-key">Nombre</td>
          <td class="bank-val">Sara Elisabet Rodríguez Veloso</td>
        </tr>
        <tr>
          <td class="bank-key">RUT / N° cuenta</td>
          <td class="bank-val">18116961-3</td>
        </tr>
        <tr>
          <td class="bank-key">Banco</td>
          <td class="bank-val">BancoEstado ${CL_FLAG_SVG}</td>
        </tr>
        <tr>
          <td class="bank-key">Tipo</td>
          <td class="bank-val">CuentaRUT</td>
        </tr>
        <tr style="border-bottom: none;">
          <td class="bank-key">Correo</td>
          <td class="bank-val">contacto@adaradigital.cl</td>
        </tr>
      </table>
    </div>

    <div class="pay-card">
      <div class="option-pill">OPCIÓN 2</div>
      <h2 class="pay-card-title">Scotiabank — Cuenta Empresa</h2>
      <p style="font-size:9pt;font-weight:700;color:#2F5D40;margin:-1.4mm 0 2mm 0;">
        Recaudación oficial <strong>Adara Digital SpA</strong>
      </p>

      <table class="bank-table" style="margin-bottom: 0;">
        <tr>
          <td class="bank-key">Titular</td>
          <td class="bank-val">Adara Digital SpA</td>
        </tr>
        <tr>
          <td class="bank-key">RUT</td>
          <td class="bank-val">78.526.904-7</td>
        </tr>
        <tr>
          <td class="bank-key">Banco</td>
          <td class="bank-val">Scotiabank ${CL_FLAG_SVG}</td>
        </tr>
        <tr>
          <td class="bank-key">Tipo</td>
          <td class="bank-val">Cuenta Corriente</td>
        </tr>
        <tr>
          <td class="bank-key">N° de cuenta</td>
          <td class="bank-val">995010143</td>
        </tr>
        <tr style="border-bottom: none;">
          <td class="bank-key">Correo</td>
          <td class="bank-val">contacto@adaradigital.cl</td>
        </tr>
      </table>
    </div>

    <div class="sage-note-box" style="margin-bottom: 3mm;">
      Al finalizar tu transferencia o depósito, envía la <strong>foto o PDF del comprobante</strong> a nuestro WhatsApp indicando si elegiste <strong>Pack1 Premium ($4.700)</strong> o <strong>Pack2 Full VIP ($7.700)</strong>. Activamos tu acceso tras verificar el pago.
    </div>

    <a class="btn-wa" style="margin-bottom: 3.5mm;" href="https://wa.me/56961354898?text=%C2%A1Hola!%20Ya%20vi%20las%208%20recetas%20de%20Mesa%20Sana%20y%20quiero%20activar%20mi%20acceso.">
      Enviar comprobante por WhatsApp · +56 9 6135 4898
    </a>

    <div class="legal-footer">
      Material digital y Mini App Web para celular, no se envían libros físicos. Recetario informativo: no es una pauta nutricional personalizada ni reemplaza indicaciones médicas.
    </div>
  </section>

</body>
</html>`;

const htmlPath = path.join(ROOT, 'docs/regalo-whatsapp/mesa-sana-8-recetas.html');
const pdfOutDir = path.join(ROOT, 'public/pdfs');
const pdfPath = path.join(pdfOutDir, 'Mesa-Sana-Muestra-8-Recetas.pdf');
fs.mkdirSync(path.dirname(htmlPath), { recursive: true });
fs.mkdirSync(pdfOutDir, { recursive: true });
fs.writeFileSync(htmlPath, html, 'utf8');

const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const fileUrl = 'file:///' + htmlPath.replace(/\\/g, '/');

execFileSync(chromePath, [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--no-pdf-header-footer',
  `--print-to-pdf=${pdfPath}`,
  fileUrl,
], { stdio: 'inherit' });

const pdfSizeKb = Number((fs.statSync(pdfPath).size / 1024).toFixed(1));
console.log(JSON.stringify({ ok: true, htmlPath, pdfPath, pdfSizeKb, giftRecipesCount: giftRecipes.length, totalPages: 13 }, null, 2));
