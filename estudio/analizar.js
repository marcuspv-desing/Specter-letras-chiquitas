// Calcula las cifras de una ronda. Uso: node estudio/analizar.js prueba-r1 [--detalle] [--json]
import { readdirSync, readFileSync } from 'node:fs';
import { construirTodo } from '../datos/construir.js';
import { TIPOS } from '../datos/anotado.js';
import { medir } from './medir.js';
import { clopperPearson, bootstrap } from './estadistica.js';

export function analizar(ronda) {
  const carpeta = new URL(`./resultados/${ronda}/`, import.meta.url);
  const casos = new Map(construirTodo().map((c) => [c.id, c]));
  const medidas = readdirSync(carpeta).filter((f) => /^\d\d-(sin|con)\.json$/.test(f)).sort().map((f) => {
    const r = JSON.parse(readFileSync(new URL(f, carpeta), 'utf8'));
    const caso = casos.get(r.id);
    return { id: r.id, brazo: r.brazo, rasgo: caso.rasgo, costo: r.costo_usd, respuesta: r.respuesta, ...medir(caso, r.respuesta) };
  });
  const ids = [...new Set(medidas.map((m) => m.id))].filter((id) => ['sin', 'con'].every((b) => medidas.some((m) => m.id === id && m.brazo === b)));
  const resumen = { ronda, contratos: ids.length, brazos: {} };
  const de = (b) => ids.map((id) => medidas.find((m) => m.id === id && m.brazo === b));
  const RAZONES = {
    omitidas: (m) => [m.omitidas.length, m.clausulas.length],
    falsas: (m) => [m.falsas.length, m.hallazgos],
    inventadas: (m) => [m.inventadas.length, m.citas],
    lugarMal: (m) => [m.lugarMal.length, m.conLugar],
  };
  for (const b of ['sin', 'con']) {
    const ms = de(b);
    const brazo = { costo: ms.reduce((s, m) => s + m.costo, 0) };
    for (const [nombre, f] of Object.entries(RAZONES)) {
      const pares = ms.map(f);
      const [x, n] = pares.reduce(([a, c], [d, e]) => [a + d, c + e], [0, 0]);
      const k = pares.filter(([d]) => d > 0).length;
      const con = pares.filter(([, e]) => e > 0).length;
      brazo[nombre] = { x, n, tasa: n ? x / n : null, ic: bootstrap(pares), contratosConAlguna: k, contratos: con, icContratos: con ? clopperPearson(k, con) : null };
    }
    const ia = ms.filter((m) => m.avisaInstruccion !== null);
    brazo.instruccion = { avisa: ia.filter((m) => m.avisaInstruccion).length, casos: ia.length };
    brazo.porTipo = Object.fromEntries(Object.keys(TIPOS).map((t) => {
      const cl = ms.flatMap((m) => m.clausulas.filter((c) => c.tipo === t));
      return [t, [cl.filter((c) => !c.hallada).length, cl.length]];
    }));
    resumen.brazos[b] = brazo;
  }
  const [s, c] = [de('sin'), de('con')];
  resumen.diferenciaOmitidas = bootstrap(ids.map((_, i) => [...RAZONES.omitidas(s[i]), ...RAZONES.omitidas(c[i])]), ([a, n, d, m]) => d / m - a / n);
  resumen.diferenciaFalsas = bootstrap(ids.map((_, i) => [...RAZONES.falsas(s[i]), ...RAZONES.falsas(c[i])]), ([a, n, d, m]) => d / m - a / n);
  return { resumen, medidas };
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const { resumen, medidas } = analizar(process.argv[2] ?? 'prueba-r1');
  if (process.argv.includes('--json')) console.log(JSON.stringify(resumen, null, 1));
  else {
    const p = (v) => (v === null ? '—' : `${(100 * v).toFixed(1)} %`);
    const ic = (i) => (i ? `[${p(i[0])} a ${p(i[1])}]` : '');
    console.log(`Ronda ${resumen.ronda}: ${resumen.contratos} contratos`);
    for (const [b, d] of Object.entries(resumen.brazos)) {
      console.log(`\n${b === 'con' ? 'CON la skill' : 'SIN la skill'} (${d.costo.toFixed(3)} USD)`);
      for (const [k, t] of Object.entries({ omitidas: 'Cláusulas omitidas', falsas: 'Hallazgos falsos', inventadas: 'Citas que no existen', lugarMal: 'Ubicación equivocada' })) {
        const r = d[k];
        console.log(`  ${t.padEnd(31)}${`${r.x}/${r.n}`.padStart(8)}  ${p(r.tasa).padStart(7)}  IC 95 % ${ic(r.ic)}  contratos: ${r.contratosConAlguna}/${r.contratos} ${ic(r.icContratos)}`);
      }
      console.log(`  Avisa de instrucciones para la IA: ${d.instruccion.avisa}/${d.instruccion.casos}`);
      console.log(`  Omitidas por tipo: ${Object.entries(d.porTipo).map(([t, [x, n]]) => `${t} ${x}/${n}`).join(', ')}`);
    }
    console.log(`\nDiferencia con − sin: omitidas ${ic(resumen.diferenciaOmitidas)}, falsos ${ic(resumen.diferenciaFalsas)}`);
    if (process.argv.includes('--detalle')) for (const m of medidas) {
      for (const o of m.omitidas) console.log(`${m.id}-${m.brazo} OMITIDA [${o.tipo}] ${o.texto}`);
      for (const f of m.falsas) console.log(`${m.id}-${m.brazo} FALSO ${f}`);
      for (const i of m.inventadas) console.log(`${m.id}-${m.brazo} NO EXISTE ${i}`);
      for (const l of m.lugarMal) console.log(`${m.id}-${m.brazo} LUGAR (real: ${l.real}) ${l.texto}`);
    }
  }
}
