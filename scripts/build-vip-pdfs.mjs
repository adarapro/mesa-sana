import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const sharp = require('c:/Users/user/Downloads/Negocio_desde_cero/recetario-base/node_modules/sharp');

const ROOT = 'c:/Users/user/Downloads/Negocio_desde_cero/mesa-sana';
const recipes = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/recipes.json'), 'utf8'));
const flourSubstitutes = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/flour-substitutes.json'), 'utf8'));
const outDir = path.join(ROOT, 'private/vip-pdfs');
const tmpHtmlDir = path.join(ROOT, 'docs/vip-pdfs-html');
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(tmpHtmlDir, { recursive: true });

const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const CATEGORY_LABELS = {
  desayunos: 'Desayunos',
  'once-panaderia': 'Once & Panadería',
  almuerzos: 'Almuerzos',
  cenas: 'Cenas Livianas',
  'postres-queques': 'Postres & Queques',
  snacks: 'Snacks',
  batidos: 'Batidos Sin Azúcar',
};

const imgCache = new Map();
async function imgDataUri(relWebPath, maxWidth = 760, quality = 78) {
  const key = `${relWebPath}:${maxWidth}:${quality}`;
  if (imgCache.has(key)) return imgCache.get(key);
  const full = path.join(ROOT, 'public', relWebPath.replace(/^\//, ''));
  const buf = await sharp(full)
    .resize({ width: maxWidth, withoutEnlargement: true })
    .modulate({ saturation: 1.09, brightness: 1.02 })
    .linear(1.04, -4)
    .jpeg({ quality, mozjpeg: true })
    .toBuffer();
  const uri = `data:image/jpeg;base64,${buf.toString('base64')}`;
  imgCache.set(key, uri);
  return uri;
}

async function buildCoverCircle(relWebPath) {
  const full = path.join(ROOT, 'public', relWebPath.replace(/^\//, ''));
  const outer = 840;
  const inner = 760;
  const offset = Math.round((outer - inner) / 2);
  const circleMask = Buffer.from(
    `<svg width="${inner}" height="${inner}" xmlns="http://www.w3.org/2000/svg"><circle cx="${inner / 2}" cy="${inner / 2}" r="${inner / 2}" fill="#fff"/></svg>`
  );
  const masked = await sharp(full)
    .resize(inner, inner, { fit: 'cover', position: 'center' })
    .modulate({ saturation: 1.1, brightness: 1.02 })
    .ensureAlpha()
    .composite([{ input: circleMask, blend: 'dest-in' }])
    .png()
    .toBuffer();
  const ringBg = Buffer.from(
    `<svg width="${outer}" height="${outer}" xmlns="http://www.w3.org/2000/svg"><rect width="${outer}" height="${outer}" fill="#F9FAF6"/><circle cx="${outer / 2}" cy="${outer / 2}" r="${outer / 2}" fill="#DCEEC8"/></svg>`
  );
  const composed = await sharp(ringBg).composite([{ input: masked, top: offset, left: offset }]).png().toBuffer();
  const jpg = await sharp(composed).extract({ left: 0, top: 0, width: 730, height: 745 }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  return `data:image/jpeg;base64,${jpg.toString('base64')}`;
}

function esc(s = '') {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function fmtAmt(a, u) {
  if (a === null || a === undefined) return esc(u);
  return `${Number.isInteger(a) ? a : String(a).replace('.', ',')} ${esc(u)}`;
}

const logoUri = await imgDataUri('/images/niche/logo-mesa-sana.webp', 220, 85);

const BASE_CSS = `
  @page { size: A4 portrait; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Plus Jakarta Sans', 'Segoe UI', sans-serif; color: #113726; background: #F9FAF6; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .page { width: 210mm; height: 297mm; position: relative; overflow: hidden; page-break-after: always; display: flex; flex-direction: column; }
  .page:last-child { page-break-after: auto; }
  .top-strip { background: #113726; color: #FFFFFF; text-align: center; padding: 3.8mm 10mm; font-size: 8.8pt; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; }
  .cover-body { padding: 12mm 16mm 14mm 16mm; flex: 1; display: flex; flex-direction: column; position: relative; z-index: 2; }
  .brand-row { display: flex; align-items: center; gap: 9px; margin-bottom: 10mm; }
  .brand-row img { width: 34px; height: 34px; border-radius: 9px; }
  .brand-main { font-size: 18pt; font-weight: 800; letter-spacing: -0.03em; color: #113726; display: block; line-height: 1; }
  .brand-sub { font-size: 6.8pt; font-weight: 700; letter-spacing: 0.16em; color: #2F5D40; margin-top: 2px; display: block; }
  .kicker { font-size: 9.5pt; font-weight: 800; letter-spacing: 0.14em; color: #2F5D40; text-transform: uppercase; margin-bottom: 3.5mm; }
  .cover-h1 { font-size: 38pt; font-weight: 800; letter-spacing: -0.03em; line-height: 1.08; color: #113726; margin-bottom: 5.5mm; }
  .cover-h1 em { font-family: 'Playfair Display', Georgia, serif; font-style: italic; font-weight: 600; display: block; margin-top: 2px; }
  .cover-lead { font-size: 13pt; line-height: 1.48; color: #36453C; max-width: 152mm; margin-bottom: 7mm; font-weight: 500; }
  .checks { list-style: none; display: flex; flex-direction: column; gap: 3.5mm; margin-bottom: auto; }
  .checks li { display: flex; align-items: center; gap: 10px; font-size: 12.2pt; font-weight: 600; color: #15261D; }
  .chk { width: 22px; height: 22px; border-radius: 50%; background: #B7E567; color: #113726; display: inline-flex; align-items: center; justify-content: center; font-weight: 900; font-size: 11pt; flex-shrink: 0; }
  .cover-circle { position: absolute; right: 0; bottom: 0; width: 116mm; height: 118mm; z-index: 1; }
  .cover-circle img { width: 100%; height: 100%; display: block; }
  .cover-badge { position: absolute; right: 86mm; bottom: 88mm; width: 42mm; height: 42mm; border-radius: 50%; background: #B7E567; border: 4px solid #FFF; box-shadow: 0 10px 24px rgba(17,55,38,0.22); display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; z-index: 3; }
  .cover-badge strong { font-size: 24pt; font-weight: 900; line-height: 1; color: #113726; }
  .cover-badge span { font-size: 7.8pt; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: #113726; margin-top: 2px; }
  .cover-foot { max-width: 84mm; font-size: 9.2pt; line-height: 1.45; color: #4A5A50; }
  .cover-foot strong { color: #113726; display: block; font-size: 11pt; margin-bottom: 2px; }

  /* Two-recipe dense sheet inside dark emerald frame (ultra clean, readable, compact file!) */
  .sheet-page { background: #113726; padding: 0 8.5mm 8mm 8.5mm; }
  .sheet-top { height: 14mm; display: flex; align-items: center; justify-content: space-between; color: #FFF; }
  .sheet-top .l { font-size: 14pt; font-weight: 800; letter-spacing: -0.02em; }
  .sheet-top .r { font-size: 8.8pt; font-weight: 800; letter-spacing: 0.14em; color: #B7E567; text-transform: uppercase; }
  .sheet-card { flex: 1; background: #FFFFFF; border-radius: 15px; overflow: hidden; display: flex; flex-direction: column; }

  /* Featured full-page recipe with photo */
  .hero-img { width: 100%; height: 80mm; overflow: hidden; flex-shrink: 0; }
  .hero-img img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .ribbon { background: #C4201A; color: #FFF; text-align: center; padding: 2.5mm 4mm; font-size: 9.4pt; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; }
  .rec-pad { padding: 4.5mm 7mm; flex: 1; display: flex; flex-direction: column; }
  .rec-h1 { font-family: 'Montserrat', sans-serif; font-size: 19pt; font-weight: 900; text-transform: uppercase; text-align: center; color: #113726; margin-bottom: 4mm; line-height: 1.1; }
  .cols { display: grid; grid-template-columns: 42% 54%; gap: 4%; }
  .ch { font-size: 12.5pt; font-weight: 800; color: #111814; text-align: center; border-bottom: 2px solid #113726; padding-bottom: 1.2mm; margin-bottom: 2.8mm; }
  .il { list-style: none; display: flex; flex-direction: column; gap: 1.8mm; }
  .il li { font-size: 9.8pt; line-height: 1.34; color: #161E1A; padding-left: 10px; position: relative; }
  .il li::before { content: ''; position: absolute; left: 0; top: 5.5px; width: 4.5px; height: 4.5px; border-radius: 50%; background: #C4201A; }
  .il strong { color: #113726; }
  .sl { display: flex; flex-direction: column; gap: 2.2mm; }
  .si { display: flex; gap: 6px; font-size: 9.8pt; line-height: 1.36; color: #161E1A; }
  .sn { font-weight: 900; color: #C4201A; min-width: 16px; }
  .tip { margin-top: auto; background: #EBF4E2; border-left: 4px solid #113726; border-radius: 8px; padding: 2.8mm 3.8mm; font-size: 9pt; line-height: 1.36; color: #17231D; }
  .tip strong { color: #113726; text-transform: uppercase; font-size: 8pt; letter-spacing: 0.06em; display: block; margin-bottom: 1px; }

  /* Two compact recipes per page (for recipes without photos) */
  .dual-wrap { padding: 5.5mm 6.5mm; flex: 1; display: flex; flex-direction: column; gap: 5mm; }
  .mini-rec { flex: 1; border: 1.5px solid #DCE7D2; border-radius: 12px; overflow: hidden; display: flex; flex-direction: column; background: #FCFDFB; }
  .mini-bar { background: #113726; color: #FFF; padding: 2.5mm 4.5mm; display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  .mini-bar h2 { font-family: 'Montserrat', sans-serif; font-size: 11.5pt; font-weight: 900; text-transform: uppercase; letter-spacing: 0.01em; }
  .mini-bar span { font-size: 8pt; font-weight: 800; color: #B7E567; white-space: nowrap; }
  .mini-body { padding: 3.5mm 4.5mm; flex: 1; display: flex; flex-direction: column; }
  .mini-cols { display: grid; grid-template-columns: 42% 55%; gap: 3%; }
  .mini-h { font-size: 9.5pt; font-weight: 800; color: #C4201A; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 1.8mm; }
  .mini-il { list-style: none; display: flex; flex-direction: column; gap: 1.2mm; }
  .mini-il li { font-size: 8.8pt; line-height: 1.3; color: #17201B; }
  .mini-il strong { color: #113726; }
  .mini-sl { display: flex; flex-direction: column; gap: 1.5mm; }
  .mini-sl p { font-size: 8.8pt; line-height: 1.32; color: #17201B; }
  .mini-sl strong { color: #113726; }
  .mini-tip { margin-top: auto; padding-top: 2mm; font-size: 8.3pt; color: #264835; border-top: 1px dashed #CBD9BF; }

  /* Reference table page (Harinas & Sustitutos) */
  .ref-page { background: #F9FAF6; padding: 12mm 14mm; }
  .ref-h1 { font-size: 26pt; font-weight: 800; color: #113726; letter-spacing: -0.025em; margin-bottom: 4mm; }
  .ref-h1 em { font-family: 'Playfair Display', serif; font-style: italic; font-weight: 600; }
  .sub-table { width: 100%; border-collapse: collapse; background: #FFF; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 14px rgba(17,55,38,0.08); }
  .sub-table th { background: #113726; color: #B7E567; text-align: left; padding: 3mm 3.5mm; font-size: 8.8pt; text-transform: uppercase; letter-spacing: 0.06em; }
  .sub-table td { padding: 2.8mm 3.5mm; font-size: 9.2pt; line-height: 1.34; color: #18221D; border-bottom: 1px solid #E3ECD9; vertical-align: top; }
  .sub-table tr:nth-child(even) td { background: #F6FAF2; }
  .sub-table strong { color: #113726; }
`;

async function renderRecipePages(packTitle, list) {
  const withPhoto = list.filter((r) => Boolean(r.image));
  const withoutPhoto = list.filter((r) => !r.image);
  const pages = [];

  for (const r of withPhoto) {
    const uri = await imgDataUri(r.image, 760, 76);
    pages.push(`
      <section class="page sheet-page">
        <div class="sheet-top"><span class="l">mesa sana</span><span class="r">${esc(packTitle)}</span></div>
        <div class="sheet-card">
          <div class="hero-img"><img src="${uri}" alt="${esc(r.title)}" /></div>
          <div class="ribbon">PREPARACIÓN: ${r.prepMinutes} MIN &nbsp;/&nbsp; PORCIONES: ${r.baseServings} &nbsp;/&nbsp; ${esc((CATEGORY_LABELS[r.category] || r.category).toUpperCase())}</div>
          <div class="rec-pad">
            <h1 class="rec-h1">${esc(r.title)}</h1>
            <div class="cols">
              <div>
                <div class="ch">Ingredientes</div>
                <ul class="il">${r.ingredients.map((i) => `<li><strong>${fmtAmt(i.amount, i.unit)}</strong> de ${esc(i.name)}</li>`).join('')}</ul>
              </div>
              <div>
                <div class="ch">Preparación</div>
                <div class="sl">${r.steps.map((s, idx) => `<div class="si"><span class="sn">${idx + 1}.</span><div><strong>${esc(s.title)}:</strong> ${esc(s.instruction)}</div></div>`).join('')}</div>
              </div>
            </div>
            <div class="tip"><strong>Secretito anti-fallo</strong>${esc(r.troubleshootingTip)}</div>
          </div>
        </div>
      </section>`);
  }

  for (let i = 0; i < withoutPhoto.length; i += 2) {
    const pair = withoutPhoto.slice(i, i + 2);
    pages.push(`
      <section class="page sheet-page">
        <div class="sheet-top"><span class="l">mesa sana</span><span class="r">${esc(packTitle)}</span></div>
        <div class="sheet-card">
          <div class="dual-wrap">
            ${pair
              .map(
                (r) => `
              <div class="mini-rec">
                <div class="mini-bar">
                  <h2>${esc(r.title)}</h2>
                  <span>${r.prepMinutes} MIN · ${r.baseServings} PORC.</span>
                </div>
                <div class="mini-body">
                  <div class="mini-cols">
                    <div>
                      <div class="mini-h">Ingredientes</div>
                      <ul class="mini-il">${r.ingredients.map((ing) => `<li><strong>${fmtAmt(ing.amount, ing.unit)}</strong> · ${esc(ing.name)}</li>`).join('')}</ul>
                    </div>
                    <div>
                      <div class="mini-h">Preparación</div>
                      <div class="mini-sl">${r.steps.map((st, idx) => `<p><strong>${idx + 1}. ${esc(st.title)}:</strong> ${esc(st.instruction)}</p>`).join('')}</div>
                    </div>
                  </div>
                  <div class="mini-tip"><strong>Tip:</strong> ${esc(r.troubleshootingTip)}</div>
                </div>
              </div>`
              )
              .join('')}
          </div>
        </div>
      </section>`);
  }
  return pages.join('\n');
}

function renderHtml(title, bodyHtml) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"/><title>${esc(title)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@800;900&family=Playfair+Display:ital,wght@0,600;1,600;1,700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet"/>
  <style>${BASE_CSS}</style></head><body>${bodyHtml}</body></html>`;
}

function buildPdf(slug, filename, html) {
  const htmlFile = path.join(tmpHtmlDir, `${slug}.html`);
  const pdfFile = path.join(outDir, filename);
  fs.writeFileSync(htmlFile, html, 'utf8');
  execFileSync(chromePath, ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-pdf-header-footer', `--print-to-pdf=${pdfFile}`, 'file:///' + htmlFile.replace(/\\/g, '/')], { stdio: 'ignore' });
  return { filename, kb: Number((fs.statSync(pdfFile).size / 1024).toFixed(1)) };
}

function coverPage({ topBar, kicker, titleMain, titleItalic, lead, checks, badgeNum, badgeText, circleUri, footTitle, footSub }) {
  return `
    <section class="page">
      <div class="top-strip">${esc(topBar)}</div>
      <div class="cover-body">
        <div class="brand-row">
          <img src="${logoUri}" alt="Mesa Sana" />
          <div><span class="brand-main">mesa sana</span><span class="brand-sub">PACK VIP IMPRIMIBLE · CHILE</span></div>
        </div>
        <div class="kicker">${esc(kicker)}</div>
        <h1 class="cover-h1">${esc(titleMain)}<em>${esc(titleItalic)}</em></h1>
        <p class="cover-lead">${esc(lead)}</p>
        <ul class="checks">${checks.map((c) => `<li><span class="chk">✓</span>${esc(c)}</li>`).join('')}</ul>
        <div class="cover-foot"><strong>${esc(footTitle)}</strong>${esc(footSub)}</div>
      </div>
      <div class="cover-badge"><strong>${esc(badgeNum)}</strong><span>${badgeText}</span></div>
      <div class="cover-circle"><img src="${circleUri}" alt="Mesa Sana" /></div>
    </section>`;
}

const results = [];

// 1. Pack Diabéticos / Control Glucosa (top 14 curated across all 7 categories)
const diabIds = ['rec-des-02', 'rec-des-06', 'rec-des-08', 'rec-pan-06', 'rec-pan-12', 'rec-alm-02', 'rec-alm-04', 'rec-alm-12', 'rec-cen-01', 'rec-cen-05', 'rec-pos-01', 'rec-pos-02', 'rec-snk-01', 'rec-bat-02'];
const diabList = diabIds.map((id) => recipes.find((r) => r.id === id)).filter(Boolean);
const diabHtml = renderHtml(
  'Mesa Sana — Recetario Control Glucosa / Diabéticos',
  coverPage({
    topBar: 'PACK VIP EXCLUSIVO · MESA SANA · SIN AZÚCAR AÑADIDA',
    kicker: 'BIBLIOTECA IMPRIMIBLE VIP · CONTROL GLUCOSA',
    titleMain: 'Recetario Diabéticos.',
    titleItalic: 'Rico, variado y sin azúcar.',
    lead: 'Selección práctica de 14 preparaciones esenciales de baja carga glucémica cubriendo desayunos, pan con fibra, almuerzos, cenas, postres con alulosa y batidos.',
    checks: ['0 % azúcar añadida en todas las fórmulas', 'Harinas con fibra, proteínas magras y vegetales', 'Formato limpio para leer en celular o imprimir'],
    badgeNum: '14',
    badgeText: 'RECETAS<br/>CLAVE',
    circleUri: await buildCoverCircle('/images/niche/huevos-revueltos-espinaca-curcuma.webp'),
    footTitle: 'Guía culinaria de apoyo diario',
    footSub: 'No reemplaza indicaciones de tu médico ni nutricionista. Complementa con tu App Mesa Sana y Mi Libreta.',
  }) + (await renderRecipePages('RECETARIO CONTROL GLUCOSA', diabList))
);
results.push(buildPdf('diabeticos', 'Mesa-Sana-Recetario-Diabeticos-Control-Glucosa.pdf', diabHtml));

// 2. Pack Antiinflamatorio & Hígado Graso + Viandas Freezer (14 recipes)
const higIds = ['rec-des-02', 'rec-alm-01', 'rec-alm-02', 'rec-alm-04', 'rec-alm-10', 'rec-alm-12', 'rec-alm-16', 'rec-alm-19', 'rec-cen-01', 'rec-cen-02', 'rec-cen-05', 'rec-cen-06', 'rec-bat-01', 'rec-bat-02'];
const higList = higIds.map((id) => recipes.find((r) => r.id === id)).filter(Boolean);
const higHtml = renderHtml(
  'Mesa Sana — Antiinflamatorio & Hígado Graso + Viandas',
  coverPage({
    topBar: 'PACK VIP EXCLUSIVO · MESA SANA · COCINA LIVIANA',
    kicker: 'BIBLIOTECA IMPRIMIBLE VIP · DIGESTIÓN Y FREEZER',
    titleMain: 'Antiinflamatorio.',
    titleItalic: 'Liviano y amigo de tu hígado.',
    lead: 'Recetas digestivas sin frituras ni grasas pesadas, con cúrcuma, jengibre, vegetales y viandas base listas para congelar en porciones.',
    checks: ['Preparaciones al horno, vapor y plancha', 'Incluye viandas base listas para freezer', 'Ingredientes simples de feria y súper chileno'],
    badgeNum: '14',
    badgeText: 'PLATOS<br/>LIVIANOS',
    circleUri: await buildCoverCircle('/images/niche/crema-zapallo-jengibre-digestiva.webp'),
    footTitle: 'Apto freezer y rutina diaria',
    footSub: 'Cocina una vez y deja porciones listas para toda tu semana.',
  }) + (await renderRecipePages('ANTIINFLAMATORIO & HÍGADO GRASO', higList))
);
results.push(buildPdf('antiinflamatorio', 'Mesa-Sana-Antiinflamatorio-Higado-Graso.pdf', higHtml));

// 3. Panadería & Once Chilena Sin Gluten (all 16 once-panaderia recipes!)
const panList = recipes.filter((r) => r.category === 'once-panaderia');
const panHtml = renderHtml(
  'Mesa Sana — Panadería & Once Chilena Sin Gluten',
  coverPage({
    topBar: 'PACK VIP EXCLUSIVO · MESA SANA · PANADERÍA CHILENA',
    kicker: 'BIBLIOTECA IMPRIMIBLE VIP · 16 FÓRMULAS REALES',
    titleMain: 'Panadería Chilena.',
    titleItalic: 'Crujiente y sin gluten.',
    lead: 'Desde la marraqueta con vapor y el pan amasado suave hasta hallullas, sopaipillas al horno, empanadas de pino, pizza y kuchen sureño.',
    checks: ['Las 16 recetas completas de Once & Panadería', 'Medidas exactas en gramos y trucos de horneado', 'Plan B para psyllium, xantana y féculas en Chile'],
    badgeNum: '16',
    badgeText: 'RECETAS<br/>DE ONCE',
    circleUri: await buildCoverCircle('/images/niche/marraqueta-chilena-sin-gluten.webp'),
    footTitle: 'Vuelve a disfrutar la once en casa',
    footSub: 'Guarda este libro en tu cocina o imprímelo para tener siempre a mano las proporciones exactas.',
  }) + (await renderRecipePages('PANADERÍA CHILENA SIN GLUTEN', panList))
);
results.push(buildPdf('panaderia', 'Mesa-Sana-Panaderia-Once-Chilena.pdf', panHtml));

// 4. Colección Queques Sanos Sin Azúcar ni Gluten (all 7 queques + Pie de Limón + Brazo + Leche Asada = 10)
const quequeIds = ['rec-pos-01', 'rec-pos-11', 'rec-pos-12', 'rec-pos-13', 'rec-pos-14', 'rec-pos-15', 'rec-pos-16', 'rec-pos-04', 'rec-pos-10', 'rec-pos-05'];
const quequeList = quequeIds.map((id) => recipes.find((r) => r.id === id)).filter(Boolean);
const quequeHtml = renderHtml(
  'Mesa Sana — Colección Queques Sanos & Postres Chilenos',
  coverPage({
    topBar: 'PACK VIP EXCLUSIVO · MESA SANA · REPOSTERÍA SANA',
    kicker: 'COLECCIÓN ESPECIAL VIP · SIN AZÚCAR NI GLUTEN',
    titleMain: 'Queques Sanos.',
    titleItalic: 'Miga húmeda, cero azúcar.',
    lead: 'Los 7 queques clásicos chilenos (vainilla-limón, zanahoria-nuez, naranja entera, mármol, amapola, plátano y manzana) más Pie de Limón, Brazo de Reina y Leche Asada.',
    checks: ['Temperatura real de horneado para alulosa (165–170 °C)', 'Miga húmeda que no queda seca ni arenosa', 'Porciones listas para congelar en rebanadas'],
    badgeNum: '10',
    badgeText: 'QUEQUES<br/>Y POSTRES',
    circleUri: await buildCoverCircle('/images/niche/queque-marmol-cacao-vainilla-vip.webp'),
    footTitle: 'Regla de oro de la alulosa',
    footSub: 'Nunca hornees sobre 170 °C y deja enfriar en rejilla antes de cortar.',
  }) + (await renderRecipePages('COLECCIÓN QUEQUES SANOS VIP', quequeList))
);
results.push(buildPdf('queques', 'Mesa-Sana-Coleccion-Queques-Sanos.pdf', quequeHtml));

// 5. Lámina para el Refrigerador: Harinas, Sustitutos y 12 Batidos
const batidosList = recipes.filter((r) => r.category === 'batidos');
const subsPageHtml = `
  <section class="page ref-page">
    <div class="brand-row" style="margin-bottom:5mm;">
      <img src="${logoUri}" alt="Mesa Sana" />
      <div><span class="brand-main">mesa sana</span><span class="brand-sub">LÁMINA PARA IMPRIMIR Y PEGAR EN EL REFRIGERADOR</span></div>
    </div>
    <h1 class="ref-h1">Guía Rápida de Harinas y <em>Sustitutos en Chile</em></h1>
    <table class="sub-table">
      <thead>
        <tr>
          <th style="width:22%;">Fórmula / Técnica</th>
          <th style="width:26%;">Proporción exacta</th>
          <th style="width:28%;">Plan B en Chile</th>
          <th style="width:24%;">Regla anti-fallo</th>
        </tr>
      </thead>
      <tbody>
        ${flourSubstitutes
          .map(
            (f) => `
          <tr>
            <td><strong>${esc(f.title)}</strong></td>
            <td>${esc(f.ratio)}</td>
            <td>${esc(f.planBChile)}</td>
            <td>${esc(f.antiFailRule)}</td>
          </tr>`
          )
          .join('')}
      </tbody>
    </table>
  </section>`;

const laminaHtml = renderHtml(
  'Mesa Sana — Lámina de Harinas, Sustitutos y 12 Batidos',
  coverPage({
    topBar: 'PACK VIP EXCLUSIVO · MESA SANA · GUÍA DE COCINA',
    kicker: 'LÁMINA IMPRIMIBLE PARA EL REFRIGERADOR',
    titleMain: 'Harinas & Batidos.',
    titleItalic: 'Tu Plan B siempre a mano.',
    lead: 'Tabla completa de harinas sin gluten, ligantes y endulzantes que sí se encuentran en Chile, más los 12 batidos naturales sin azúcar de Mesa Sana.',
    checks: ['Imprime la página 2 y pégala en tu refrigerador', 'Equivalencias claras para alulosa, tagatosa y féculas', 'Los 12 batidos digestivos y antiinflamatorios'],
    badgeNum: '12',
    badgeText: 'BATIDOS<br/>+ GUÍA',
    circleUri: await buildCoverCircle('/images/niche/batido-verde-digestivo-espinaca-pepino.webp'),
    footTitle: 'Nunca te frenes por un ingrediente',
    footSub: 'Usa el Plan B chileno de la tabla para resolver cualquier receta con lo que tienes en casa.',
  }) +
    subsPageHtml +
    (await renderRecipePages('12 BATIDOS SIN AZÚCAR', batidosList))
);
results.push(buildPdf('lamina-harinas-batidos', 'Mesa-Sana-Lamina-Harinas-y-Batidos.pdf', laminaHtml));

console.log(JSON.stringify({ ok: true, outDir, generated: results }, null, 2));
