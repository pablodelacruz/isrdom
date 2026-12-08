// Compara los montos de src/lib/isr.ts con las fuentes oficiales y escribe un informe Markdown.
// Salida: 0 todo coincide, 1 hay algo que revisar, 2 fallo inesperado.
import { pathToFileURL } from 'node:url';
import { MONTOS_TSS, TAX_CONFIG, escalaIsr, montosTss, periodoActual } from '../src/lib/isr.ts';

const URL_DGII = 'https://ayuda.dgii.gov.do/conversations/impuesto-sobre-la-renta-isr/ca333-cul-es-la-exencin-contributiva-anual-del-impuesto-sobre-la-renta-isr/5f3c175e8cd858ce8799a314';
const URL_FAQ = 'https://tss.gob.do/preguntas-frecuentes/';
const urlPosts = (busqueda) =>
  `https://tss.gob.do/wp-json/wp/v2/posts?search=${encodeURIComponent(busqueda)}&per_page=5&_fields=date,link,title,content`;

const ENTIDADES = {
  nbsp: ' ', amp: '&', quot: '"', lt: '<', gt: '>', ndash: '–', mdash: '—', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’',
  aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú',
  ntilde: 'ñ', Ntilde: 'Ñ', iquest: '¿', iexcl: '¡',
};

// Quita etiquetas (por un espacio, para no pegar celdas), decodifica entidades y colapsa espacios
export function limpiarHtml(html) {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(?:#(\d+)|#x([0-9a-f]+)|(\w+));/gi, (m, d, h, n) =>
      d ? String.fromCodePoint(+d) : h ? String.fromCodePoint(parseInt(h, 16)) : (ENTIDADES[n] ?? m))
    .replace(/\s+/g, ' ')
    .trim();
}

const numero = (s) => Number(s.replace(/,/g, ''));
// Tope SFS de una fila de MONTOS_TSS (redondeado: 21674.8 * 10 no es exacto en coma flotante)
const topeSfs = (fila) => Math.round(fila.salarioMinimoCotizable * TAX_CONFIG.topeSfsMultiplier * 100) / 100;
const fmt = (v) => (v == null ? 'no se pudo leer' : String(v));

// oficial null = no se pudo leer (nunca cuenta como coincidencia)
function fila(monto, app, oficial, fuente, coincide = oficial === app) {
  return { monto, app: fmt(app), oficial: fmt(oficial), fuente, estado: oficial == null ? 'no se pudo leer' : coincide ? 'ok' : 'cambió' };
}

export function revisarExencion(html) {
  const m = limpiarHtml(html).match(/para el año (\d{4}) es de RD\$\s*([\d,]+\.\d{2})/);
  if (!m) return fila('Exención ISR', escalaIsr(Number(periodoActual().slice(0, 4))).tramos[0].hasta, null, URL_DGII);
  return fila(`Exención ISR ${m[1]}`, escalaIsr(+m[1]).tramos[0].hasta, numero(m[2]), URL_DGII);
}

export function revisarFaq(html, periodo = periodoActual()) {
  const t = limpiarHtml(html);
  const tope = t.match(/10 SMN RD\$\s*([\d,]+\.\d{2})/);
  const pct = t.match(/Trabajador (\d+(?:\.\d+)?)% (\d+(?:\.\d+)?)%/); // SFS y luego AFP
  return [
    fila('Tope SFS (10 SMN)', topeSfs(montosTss(periodo)), tope && numero(tope[1]), URL_FAQ),
    fila('% SFS trabajador', TAX_CONFIG.sfsPorciento, pct && Number(pct[1]), URL_FAQ),
    fila('% AFP trabajador', TAX_CONFIG.afpPorciento, pct && Number(pct[2]), URL_FAQ),
  ];
}

// Solo enlaces de la TSS llegan al informe
const enlace = (p, respaldo) => (typeof p.link === 'string' && p.link.startsWith('https://tss.gob.do/') ? p.link : respaldo);
const masNuevoPrimero = (posts) => [...posts].sort((a, b) => new Date(b.date) - new Date(a.date));

// Un aviso vale si coincide con la fila vigente o con una posterior ya cargada
const desdeVigente = (periodo) => MONTOS_TSS.filter((m) => m.desde >= montosTss(periodo).desde);

export function revisarTopes(posts, periodo = periodoActual()) {
  const app = topeSfs(montosTss(periodo));
  const validos = desdeVigente(periodo).map(topeSfs);
  for (const p of masNuevoPrimero(posts)) {
    const montos = [...limpiarHtml(p.content?.rendered ?? '').matchAll(/Seguro Familiar de Salud[,:] RD\$\s*([\d,]+(?:\.\d+)?)/g)].map((m) => numero(m[1]));
    if (montos.length) {
      const bueno = montos.find((m) => validos.includes(m));
      return fila('Tope SFS anunciado', app, bueno ?? montos.join(' / '), enlace(p, urlPosts('topes de cotización')), bueno !== undefined);
    }
  }
  return fila('Tope SFS anunciado', app, null, urlPosts('topes de cotización'));
}

export function revisarPerCapita(posts, periodo = periodoActual()) {
  const app = montosTss(periodo).descuentoPorDependiente;
  const validos = desdeVigente(periodo).map((m) => m.descuentoPorDependiente);
  for (const p of masNuevoPrimero(posts)) {
    const t = limpiarHtml(p.content?.rendered ?? '');
    const m = /dependientes adicionales/i.test(t) && t.match(/para un total de RD\$\s*([\d,]+\.\d{2})/);
    if (m) return fila('Per cápita dependiente adicional', app, numero(m[1]), enlace(p, urlPosts('dependientes adicionales')), validos.includes(numero(m[1])));
  }
  return fila('Per cápita dependiente adicional', app, null, urlPosts('dependientes adicionales'));
}

export function informe(filas) {
  const celda = (s) => String(s).replace(/\|/g, '/');
  return [
    '| Monto | Valor en la app | Valor oficial | Estado | Fuente |',
    '|---|---|---|---|---|',
    ...filas.map((f) => `| ${celda(f.monto)} | ${celda(f.app)} | ${celda(f.oficial)} | ${f.estado} | ${f.fuente} |`),
  ].join('\n');
}

async function obtener(url) {
  let error;
  for (let intento = 1; intento <= 3; intento++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.text();
    } catch (e) {
      error = e;
      if (intento < 3) await new Promise((ok) => setTimeout(ok, 2000 * intento));
    }
  }
  throw error;
}

// Cada revisión es independiente: un fallo se informa como "no se pudo leer"
async function aislar(nombres, fn) {
  try {
    return await fn();
  } catch (e) {
    console.error(`${nombres[0]}: ${e.message}`);
    return nombres.map((n) => fila(n, '-', null, '-'));
  }
}

export async function revisarTodo() {
  const posts = async (b) => JSON.parse(await obtener(urlPosts(b)));
  const grupos = await Promise.all([
    aislar(['Exención ISR'], async () => [revisarExencion(await obtener(URL_DGII))]),
    aislar(['Tope SFS (10 SMN)', '% SFS trabajador', '% AFP trabajador'], async () => revisarFaq(await obtener(URL_FAQ))),
    aislar(['Tope SFS anunciado'], async () => [revisarTopes(await posts('topes de cotización'))]),
    aislar(['Per cápita dependiente adicional'], async () => [revisarPerCapita(await posts('dependientes adicionales'))]),
  ]);
  return grupos.flat();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const filas = await revisarTodo();
    console.log(informe(filas));
    process.exit(filas.every((f) => f.estado === 'ok') ? 0 : 1);
  } catch (e) {
    console.error(e);
    process.exit(2);
  }
}
