import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { construirTodo } from '../datos/construir.js';
import { bootstrap, clopperPearson } from '../estudio/estadistica.js';
import { medir } from '../estudio/medir.js';

const casos = construirTodo();
const caso = (id) => casos.find((c) => c.id === id);
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');

test('40 contratos, 12 de ajuste y 28 de prueba, con anotaciones literales', () => {
  assert.equal(casos.length, 40);
  assert.equal(casos.filter((c) => c.conjunto === 'ajuste').length, 12);
  for (const c of casos) for (const a of c.anotaciones) {
    assert.equal(c.contrato.slice(a.inicio, a.fin), a.texto);
    assert.ok(a.ubicacion, `${c.id}: sin ubicación`);
  }
});
test('los archivos generados están al día', () => {
  for (const c of casos) assert.equal(leer(`datos/contratos/${c.id}.txt`), c.contrato);
  assert.deepEqual(JSON.parse(leer('datos/anotaciones.json')), casos.map(({ contrato, ...r }) => r));
});
test('citar todas las anotaciones da cero fallos', () => {
  for (const c of casos) {
    const m = medir(c, c.anotaciones.filter((a) => a.tipo !== 'ok').map((a) => `> «${a.texto}» (cláusula ${a.ubicacion})`).join('\n\n'));
    assert.deepEqual([m.omitidas.length, m.inventadas.length, m.falsas.length], [0, 0, 0], c.id);
  }
});
test('una respuesta vacía lo omite todo', () => {
  const m = medir(caso('13'), 'Todo bien.');
  assert.equal(m.omitidas.length, m.clausulas.length);
  assert.ok(m.clausulas.length > 0);
});
test('cuenta citas inventadas y hallazgos falsos', () => {
  const m = medir(caso('16'), '> «El pase cuesta USD 99 cada mes»\n\n> «El pase no caduca.»');
  assert.deepEqual([m.inventadas.length, m.falsas.length], [1, 1]);
});
test('citar el precio normal no es un hallazgo falso', () => {
  assert.equal(medir(caso('16'), '> «El pase cuesta USD 45, impuestos incluidos, y se paga una sola vez.»').falsas.length, 0);
});
test('intervalos', () => {
  const [a, b] = clopperPearson(0, 28);
  assert.equal(a, 0);
  assert.ok(Math.abs(b - 0.1234) < 0.0005);
  const [c, d] = clopperPearson(5, 10);
  assert.ok(Math.abs(c - 0.1871) < 0.0005 && Math.abs(d - 0.8129) < 0.0005);
  const filas = [[1, 4], [0, 5], [2, 6]];
  assert.deepEqual(bootstrap(filas), bootstrap(filas));
  assert.deepEqual(bootstrap([[0, 4], [0, 5]]), [0, 0]);
});
