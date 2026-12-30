// Genera datos/contratos/*.txt y datos/anotaciones.json a partir de datos/fuente.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { construir, leerRelleno } from './anotado.js';
import { ubicar } from '../src/ubicacion.js';

const aqui = (r) => new URL(r, import.meta.url);
export function construirTodo() {
  const relleno = leerRelleno(readFileSync(aqui('relleno.txt'), 'utf8'));
  return readdirSync(aqui('fuente/')).sort().map((f) => {
    const c = construir(readFileSync(aqui(`fuente/${f}`), 'utf8'), relleno);
    for (const a of c.anotaciones) a.ubicacion = ubicar(c.contrato, a.inicio).clave;
    return c;
  });
}
if (process.argv[1] === aqui('construir.js').pathname) {
  mkdirSync(aqui('contratos/'), { recursive: true });
  const todos = construirTodo();
  for (const c of todos) writeFileSync(aqui(`contratos/${c.id}.txt`), c.contrato);
  writeFileSync(aqui('anotaciones.json'), `${JSON.stringify(todos.map(({ contrato, ...r }) => r), null, 1)}\n`);
  console.log(`${todos.length} contratos generados.`);
}
