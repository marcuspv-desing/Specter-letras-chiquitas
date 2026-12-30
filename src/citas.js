import { normalizar, palabras } from './texto.js';
import { clavesDeUbicacion, encabezados, ubicar } from './ubicacion.js';

const CORTE = /\s*(?:\[\s*(?:\.{3}|…)\s*\]|\(\s*(?:\.{3}|…)\s*\)|\.{3,}|…)\s*/u;

// Una cita es lo que va entre « ». Si una línea que empieza por ">" no las lleva,
// vale lo que vaya entre comillas dobles y, si tampoco hay, la línea entera.
export function extraerCitas(respuesta) {
  const citas = [];
  const lineas = respuesta.split('\n');
  for (let i = 0; i < lineas.length; i += 1) {
    const esBloque = /^\s*(?:[-*]\s+)?>/.test(lineas[i]);
    let fin = i;
    let texto = lineas[i];
    if (esBloque) {
      while (fin + 1 < lineas.length && /^\s*>/.test(lineas[fin + 1])) fin += 1;
      texto = lineas.slice(i, fin + 1).map((l) => l.replace(/^\s*(?:[-*]\s+)?>\s?/, '')).join('\n');
    } else {
      // Cita sin ">" que sigue en la línea de abajo.
      while (fin + 1 < lineas.length && abiertas(texto) > 0 && fin - i < 5) { fin += 1; texto += `\n${lineas[fin]}`; }
    }
    let halladas = [...texto.matchAll(/«([^»]+)»/gu)].map((m) => m[1]);
    if (esBloque && !halladas.length) halladas = [...texto.matchAll(/[“"]([^”"]+)[”"]/gu)].map((m) => m[1]);
    if (esBloque && !halladas.length && texto.trim()) halladas = [texto];
    const resto = halladas.reduce((t, c) => t.replace(c, ' '), texto);
    const cerca = `${lineas.slice(Math.max(0, i - 3), i).join('\n')}\n${resto}\n${lineas.slice(fin + 1, fin + 4).join('\n')}`;
    for (const cita of halladas) {
      const limpia = cita.replace(/\*\*|__/g, '').trim();
      if (palabras(limpia).length) citas.push({ texto: limpia, linea: i + 1, bloque: esBloque, pregunta: !esBloque && /^¿[^]*\?$/u.test(limpia), propia: resto, cerca });
    }
    i = fin;
  }
  return citas;
}
const abiertas = (t) => (t.match(/«/g)?.length ?? 0) - (t.match(/»/g)?.length ?? 0);

// Busca la cita en el contrato. Con cortes "[...]", cada trozo debe existir y en orden.
export function buscarCita(normal, cita) {
  const trozos = cita.split(CORTE)
    .map((t) => normalizar(t).texto.trim().replace(/^["\s]+|["\s.,;:]+$/g, ''))
    .filter((t) => palabras(t).length);
  if (!trozos.length) return null;
  const tramos = [];
  let desde = 0;
  for (const trozo of trozos) {
    let en = normal.texto.indexOf(trozo, desde);
    // No vale encontrarla en medio de una palabra o de una cifra.
    while (en !== -1 && !limites(normal.texto, en, trozo.length)) en = normal.texto.indexOf(trozo, en + 1);
    if (en === -1) return null;
    tramos.push([en, en + trozo.length]);
    desde = en + trozo.length;
  }
  return tramos;
}
const letra = /[\p{L}\p{N}]/u;
function limites(texto, inicio, largo) {
  const fin = inicio + largo;
  const antes = inicio > 0 && letra.test(texto[inicio - 1]) && letra.test(texto[inicio]);
  const despues = fin < texto.length && letra.test(texto[fin]) && letra.test(texto[fin - 1]);
  const cifra = /\d/.test(texto[fin - 1]) && /^[.,]\d/.test(texto.slice(fin, fin + 2));
  const cifraAntes = /\d/.test(texto[inicio]) && /\d[.,]$/.test(texto.slice(Math.max(0, inicio - 2), inicio));
  const partida = /^[.,]\d/.test(texto.slice(inicio, inicio + 2)) && /\d/.test(texto[inicio - 1] ?? '');
  return !antes && !despues && !cifra && !cifraAntes && !partida;
}

export function comprobar(contrato, respuesta) {
  const texto = contrato.replace(/\r\n?/g, '\n').normalize('NFC');
  const normal = normalizar(texto);
  const titulos = encabezados(texto);
  return extraerCitas(respuesta).map((cita) => {
    const tramos = buscarCita(normal, cita.texto);
    if (!tramos) return { ...cita, existe: false };
    const ubicaciones = tramos.map(([a]) => ubicar(texto, normal.origen[a], titulos));
    const dichas = clavesDeUbicacion(cita.propia);
    const claves = dichas.size ? dichas : clavesDeUbicacion(cita.cerca);
    const reales = ubicaciones.map((u) => u.clave).filter(Boolean);
    const ubicacionCorrecta = claves.size && reales.length ? reales.some((c) => claves.has(c)) : null;
    return { ...cita, existe: true, tramos, ubicacion: ubicaciones[0], ubicacionCorrecta };
  });
}
