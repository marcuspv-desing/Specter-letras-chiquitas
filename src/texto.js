// Normaliza un texto para compararlo sin que estorben los saltos de línea,
// las mayúsculas ni el tipo de comillas. Guarda de qué posición viene cada letra.
const IGUALES = new Map([
  ...[...'“”„«»‘’‚´`\''].map((c) => [c, '"']),
  ...[...'‐‑‒–—−'].map((c) => [c, '-']),
]);
const OMITIR = new Set(['\u200b', '\u200c', '\u200d', '\ufeff', '\u00ad']);

export function normalizar(original) {
  let texto = '';
  const origen = [];
  let espacio = true;
  let i = 0;
  for (const caracter of original.normalize('NFC')) {
    const lugar = i;
    i += caracter.length;
    if (OMITIR.has(caracter)) continue;
    if (/\s/u.test(caracter)) {
      if (!espacio) { texto += ' '; origen.push(lugar); espacio = true; }
      continue;
    }
    espacio = false;
    const limpio = (IGUALES.get(caracter) ?? caracter).toLowerCase();
    for (const unidad of limpio.split('')) { texto += unidad; origen.push(lugar); }
  }
  return { texto, origen };
}

export const palabras = (texto) => texto.match(/[\p{L}\p{N}]+/gu) ?? [];
