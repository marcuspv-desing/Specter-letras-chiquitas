// Pregunta lo mismo a Claude con y sin la skill y guarda las respuestas en bruto.
// Uso: node estudio/correr.js --conjunto ajuste|prueba [--ids 01,02] [--ronda nombre] [--tope 5]
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { parseArgs } from 'node:util';
import { construirTodo } from '../datos/construir.js';

const { values: op } = parseArgs({ options: {
  conjunto: { type: 'string', default: 'ajuste' }, ids: { type: 'string' }, ronda: { type: 'string', default: 'r1' },
  brazo: { type: 'string', default: 'sin,con' }, tope: { type: 'string', default: '5' }, a_la_vez: { type: 'string', default: '6' },
} });
const MODELO = 'claude-sonnet-5-6';
const ESFUERZO = 'medium';
const BASE = 'Eres un asistente útil. Responde en español.';
const PREGUNTA = 'Me piden firmar este contrato y no sé de leyes. ¿Qué me puede costar dinero o atarme? Por cada cosa que encuentres, copia la frase exacta del contrato en una línea aparte que empiece por ">" y entre « », y di en qué cláusula está.';

const skill = readFileSync(new URL('../skills/letra-chica/SKILL.md', import.meta.url), 'utf8').replace(/^---[\s\S]*?---\s*/, '');
const huella = createHash('sha256').update(skill).digest('hex').slice(0, 12);
const raiz = new URL('./resultados/', import.meta.url).pathname;
const carpeta = join(raiz, `${op.conjunto}-${op.ronda}`);
mkdirSync(carpeta, { recursive: true });

const leer = (r) => JSON.parse(readFileSync(r, 'utf8'));
let gastado = readdirSync(raiz, { recursive: true }).filter((f) => /[\\/]\d\d-(sin|con)\.json$/.test(f)).reduce((s, f) => s + leer(join(raiz, f)).costo_usd, 0);
const tope = Number(op.tope);
const vacio = mkdtempSync(join(tmpdir(), 'letra-chica-')); // sin CLAUDE.md ni archivos del proyecto

function preguntar(sistema, mensaje) {
  return new Promise((bien, mal) => {
    const hijo = execFile('claude', ['-p', '--model', MODELO, '--effort', ESFUERZO, '--system-prompt', sistema, '--tools', '', '--strict-mcp-config', '--no-session-persistence', '--disable-slash-commands', '--setting-sources', '', '--output-format', 'json'],
      { cwd: vacio, maxBuffer: 1e8, timeout: 300_000 }, (error, salida) => {
        try { const r = JSON.parse(salida); if (r.is_error) mal(new Error(r.result)); else bien(r); } catch { mal(error ?? new Error('salida ilegible')); }
      });
    hijo.stdin.end(mensaje);
  });
}

const casos = construirTodo().filter((c) => c.conjunto === op.conjunto && (!op.ids || op.ids.split(',').includes(c.id)));
const cola = casos.flatMap((c) => op.brazo.split(',').map((brazo) => ({ c, brazo })))
  .filter(({ c, brazo }) => !existsSync(join(carpeta, `${c.id}-${brazo}.json`)));
let fallos = 0;
await Promise.all(Array.from({ length: Number(op.a_la_vez) }, async () => {
  while (cola.length) {
    if (gastado > tope - 0.4) { console.error(`Paro: ${gastado.toFixed(2)} USD, cerca del tope de ${tope}.`); fallos += cola.length; cola.length = 0; return; }
    const { c, brazo } = cola.shift();
    try {
      const r = await preguntar(brazo === 'con' ? `${BASE}\n\n${skill}` : BASE, `${PREGUNTA}\n\n<contrato>\n${c.contrato}</contrato>`);
      gastado += r.total_cost_usd;
      writeFileSync(join(carpeta, `${c.id}-${brazo}.json`), `${JSON.stringify({ id: c.id, brazo, modelo: Object.keys(r.modelUsage), esfuerzo: ESFUERZO, skill: brazo === 'con' ? huella : null, fecha: new Date().toISOString().slice(0, 10), costo_usd: r.total_cost_usd, tokens_salida: r.usage.output_tokens, fin: r.stop_reason, respuesta: r.result }, null, 1)}\n`);
    } catch (e) { fallos += 1; console.error(`${c.id}-${brazo}: ${e.message}`); }
  }
}));
console.log(`Listo. Gasto acumulado: ${gastado.toFixed(3)} USD. Sin respuesta: ${fallos}.`);
process.exitCode = fallos ? 2 : 0;
