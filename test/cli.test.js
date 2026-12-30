import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const correr = (...args) => spawnSync(process.execPath, ['bin/specter-letra-chica.js', ...args], { cwd: raiz, encoding: 'utf8' });

test('códigos de salida', () => {
  assert.equal(correr('verificar', 'ejemplos/contrato.txt', 'ejemplos/respuesta.md').status, 0);
  assert.equal(correr('verificar', 'ejemplos/contrato.txt', 'ejemplos/respuesta-con-errores.md').status, 1);
  assert.equal(correr('verificar', 'no-esta.txt', 'ejemplos/respuesta.md').status, 2);
  assert.equal(correr('verificar', 'ejemplos/contrato.txt').status, 2);
  assert.equal(correr('--raro').status, 2);
  assert.equal(correr('--ayuda').status, 0);
});
test('--json', () => {
  const r = JSON.parse(correr('verificar', 'ejemplos/contrato.txt', 'ejemplos/respuesta-con-errores.md', '--json').stdout);
  assert.deepEqual([r.citas.length, r.noExisten, r.ubicacionEquivocada], [3, 1, 1]);
});
test('las salidas del README son las reales', () => {
  const readme = ['README.md', 'estudio/README.md'].map((f) => readFileSync(`${raiz}/${f}`, 'utf8')).join('\n');
  const bloques = [...readme.matchAll(/```console\n\$ (.+)\n([\s\S]*?)```/g)];
  assert.ok(bloques.length >= 2);
  for (const [, orden, salida] of bloques) {
    const partes = orden.split(' ');
    const r = partes[0] === 'node' ? spawnSync(process.execPath, partes.slice(1), { cwd: raiz, encoding: 'utf8' }) : correr(...partes.slice(1));
    assert.equal(r.stdout.trim(), salida.trim(), orden);
  }
});
