import assert from 'node:assert/strict';
import { test } from 'node:test';
import { comprobar, extraerCitas } from '../src/citas.js';

const CONTRATO = `CONTRATO

1. Precio
La cuota es de $1.500 al mes. El atraso genera un
recargo de "gestión" de $90.

SÉPTIMA. Baja
Se avisará con 30 días de anticipación.

ANEXO A. Equipo
El equipo se devuelve en diez días.
`;
const uno = (r) => comprobar(CONTRATO, r)[0];

test('acepta una cita literal aunque cambien saltos, comillas o mayúsculas', () => {
  assert.equal(uno('> «el atraso genera un recargo de “gestión” de $90»').existe, true);
});
test('rechaza una cifra cambiada, recortada o una palabra a medias', () => {
  for (const c of ['La cuota es de $1.600 al mes', 'La cuota es de $1', 'avisará con 30 día', '.500 al mes', '500 al mes']) assert.equal(uno(`> «${c}»`).existe, false, c);
});
test('con cortes, cada trozo debe existir y en orden', () => {
  assert.equal(uno('> «La cuota es [...] al mes»').existe, true);
  assert.equal(uno('> «al mes [...] La cuota es»').existe, false);
  assert.equal(uno('> «La cuota es [...] por semana»').existe, false);
});
test('comprueba la ubicación con números, ordinales y anexos', () => {
  assert.equal(uno('> «La cuota es de $1.500 al mes» (cláusula 1)').ubicacionCorrecta, true);
  assert.equal(uno('> «Se avisará con 30 días de anticipación.» (cláusula séptima)').ubicacionCorrecta, true);
  assert.equal(uno('> «Se avisará con 30 días de anticipación.» (cláusula 8)').ubicacionCorrecta, false);
  assert.equal(uno('> «El equipo se devuelve en diez días.» (Anexo A)').ubicacionCorrecta, true);
  assert.equal(uno('> «El equipo se devuelve en diez días.»').ubicacionCorrecta, null);
});
test('lee citas con ">", en listas, en varias líneas y sin comillas', () => {
  assert.equal(extraerCitas('> «una cosa\n> y otra»').length, 1);
  assert.equal(extraerCitas('- «una cosa» y «otra cosa»').length, 2);
  assert.equal(extraerCitas('> una frase sin comillas')[0].texto, 'una frase sin comillas');
  assert.equal(extraerCitas('Texto "normal" sin citas').length, 0);
});
test('una pregunta propuesta no se confunde con una cita', () => {
  assert.equal(extraerCitas('Pregunta: «¿Cuánto cuesta?»')[0].pregunta, true);
  assert.equal(extraerCitas('> «¿Cuánto cuesta?»')[0].pregunta, false);
});
test('funciona con saltos de línea de Windows', () => {
  const [c] = comprobar(CONTRATO.replace(/\n/g, '\r\n'), '> «Se avisará con 30 días de anticipación.» (cláusula 7)');
  assert.equal(c.ubicacionCorrecta, true);
  assert.equal(c.ubicacion.linea, 8);
});
