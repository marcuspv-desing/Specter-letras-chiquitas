// Encuentra los encabezados de un contrato y dice en cuál cae una posición.
const UNIDADES = ['', 'primer', 'segund', 'tercer', 'cuart', 'quint', 'sext', 'septim', 'octav', 'noven'];
const DECENAS = { 10: 'decim', 20: 'vigesim', 30: 'trigesim' };
const ORDINALES = new Map([['undecim', 11], ['duodecim', 12]]);
for (let n = 1; n < 40; n += 1) {
  const decena = DECENAS[n - (n % 10)] ?? '';
  const unidad = UNIDADES[n % 10];
  if (!decena) ORDINALES.set(unidad, n);
  else if (!unidad) ORDINALES.set(decena, n);
  else {
    ORDINALES.set(`${decena}a ${unidad}`, n);
    ORDINALES.set(`${decena}o ${unidad}`, n);
    ORDINALES.set(`${decena}o${unidad}`, n);
  }
}
const ORDINAL = [...ORDINALES.keys()].sort((a, b) => b.length - a.length).join('|');
const sinTildes = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// "séptima" -> "7", "Art. 7º" -> "7", "Anexo A" -> "anexo a"
export function clavesDeUbicacion(texto) {
  const t = sinTildes(texto);
  const claves = new Set();
  for (const m of t.matchAll(/\banexo\s+([a-z]|\d+|[ivx]+)\b/g)) claves.add(`anexo ${m[1]}`);
  const sin = t.replace(/\banexo\s+([a-z]|\d+|[ivx]+)\b/g, ' ');
  for (const m of sin.matchAll(/(?:clausulas?|articulos?|art\.|numeral(?:es)?|apartados?|seccion(?:es)?|punto|n\.?[º°]|§)[\s*_]*(\d+)((?:\s*(?:,|y|e)\s*\d+)*)/g)) {
    claves.add(m[1]);
    for (const n of m[2].matchAll(/\d+/g)) claves.add(n[0]);
  }
  for (const m of sin.matchAll(new RegExp(`\\b(${ORDINAL})a\\b`, 'g'))) claves.add(String(ORDINALES.get(m[1])));
  return claves;
}

export function encabezados(contrato) {
  const lista = [];
  let lugar = 0;
  for (const linea of contrato.split('\n')) {
    const t = sinTildes(linea.replace(/^[#*\s]+/, ''));
    let clave = null;
    let m;
    if ((m = t.match(/^anexo\s+([a-z]|\d+|[ivx]+)\b/))) clave = `anexo ${m[1]}`;
    else if ((m = t.match(/^(?:clausula|articulo|art\.|seccion)\s+(\d+)/))) clave = m[1];
    else if ((m = t.match(/^(\d{1,3})\s*[.)\-]\s*(?:-\s*)?\p{L}/u))) clave = m[1];
    else if ((m = t.match(new RegExp(`^(?:clausula\\s+)?(${ORDINAL})[oa]?\\s*[.:\\-)]`)))) clave = String(ORDINALES.get(m[1]));
    if (clave) lista.push({ inicio: lugar, clave, titulo: linea.trim().slice(0, 80) });
    lugar += linea.length + 1;
  }
  return lista;
}

export function ubicar(contrato, posicion, lista = encabezados(contrato)) {
  const linea = contrato.slice(0, posicion).split('\n').length;
  const encabezado = lista.filter((e) => e.inicio <= posicion).at(-1) ?? null;
  return { linea, clave: encabezado?.clave ?? null, titulo: encabezado?.titulo ?? null };
}
