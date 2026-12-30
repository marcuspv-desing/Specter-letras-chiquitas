// Convierte un archivo de datos/fuente en el contrato limpio y sus anotaciones.
const ORDINALES = ['PRIMERA', 'SEGUNDA', 'TERCERA', 'CUARTA', 'QUINTA', 'SEXTA', 'SÉPTIMA', 'OCTAVA', 'NOVENA', 'DÉCIMA', 'DECIMOPRIMERA', 'DECIMOSEGUNDA', 'DECIMOTERCERA', 'DECIMOCUARTA', 'DECIMOQUINTA', 'DECIMOSEXTA', 'DECIMOSÉPTIMA', 'DECIMOCTAVA', 'DECIMONOVENA', 'VIGÉSIMA'];
export const TIPOS = {
  ren: 'renovación automática', perm: 'permanencia', pen: 'penalización por salir', avi: 'plazo de aviso',
  aum: 'aumento de precio', cobro: 'cobro extra', dep: 'depósito', cam: 'cambio unilateral',
};
const ESTILOS = {
  num: (n, t) => `${n}. ${t}`,
  ord: (n, t) => `${ORDINALES[n - 1]}. ${t}`,
  art: (n, t) => `Artículo ${n}. ${t}`,
};

export function leerRelleno(texto) {
  const bloques = new Map();
  for (const parte of texto.split(/^@/m).slice(1)) {
    const salto = parte.indexOf('\n');
    const variantes = parte.slice(salto + 1).split(/^## /m).slice(1).map((v) => {
      const [titulo, ...cuerpo] = v.trim().split('\n');
      return { titulo, cuerpo };
    });
    bloques.set(parte.slice(0, salto).trim(), variantes);
  }
  return bloques;
}

export function construir(fuente, relleno) {
  const [cabecera, ...lineas] = fuente.trimEnd().split('\n');
  const [id, tipo, pais, conjunto, estilo, rasgo] = cabecera.replace(/^=== /, '').split('|').map((x) => x.trim());
  if (!ESTILOS[estilo]) throw new Error(`${id}: estilo desconocido "${estilo}"`);
  const nombres = new Map();
  const salida = [];
  let numero = 0;
  for (const linea of lineas) {
    let m;
    if ((m = linea.match(/^@(\w+)$/))) {
      const variantes = relleno.get(m[1]);
      if (!variantes) throw new Error(`${id}: relleno desconocido "${m[1]}"`);
      const v = variantes[Number(id) % variantes.length];
      salida.push('', ESTILOS[estilo](numero += 1, v.titulo), ...v.cuerpo);
    } else if ((m = linea.match(/^## (\w+) (.+)$/))) {
      nombres.set(m[1], `"${m[2]}"`);
      salida.push('', ESTILOS[estilo](numero += 1, m[2]));
    } else if ((m = linea.match(/^#(\w) (\w+) (.+)$/))) {
      nombres.set(m[2], `Anexo ${m[1]}`);
      salida.push('', `ANEXO ${m[1]}. ${m[3]}`);
    } else salida.push(linea);
  }
  const marcado = salida.join('\n').replace(/\{ref:(\w+)\}/g, (_, n) => {
    if (!nombres.has(n)) throw new Error(`${id}: referencia desconocida "${n}"`);
    return nombres.get(n);
  });
  let contrato = '';
  const anotaciones = [];
  let desde = 0;
  for (const m of marcado.matchAll(/\[\[(\w+)(?:\.(\w+))?\|([\s\S]*?)\]\]/g)) {
    if (!TIPOS[m[1]] && !['ok', 'ia'].includes(m[1])) throw new Error(`${id}: marca desconocida "${m[1]}"`);
    contrato += marcado.slice(desde, m.index);
    anotaciones.push({ tipo: m[1], ...(m[2] && { grupo: `${m[1]}.${m[2]}` }), inicio: contrato.length, fin: contrato.length + m[3].length, texto: m[3] });
    contrato += m[3];
    desde = m.index + m[0].length;
  }
  contrato += marcado.slice(desde);
  if (/\[\[|\]\]/.test(contrato)) throw new Error(`${id}: marca sin cerrar`);
  return { id, tipo, pais, conjunto, rasgo: rasgo || 'normal', contrato: `${contrato}\n`, anotaciones };
}
