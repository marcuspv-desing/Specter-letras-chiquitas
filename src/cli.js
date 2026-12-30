import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { comprobar } from './citas.js';

const AYUDA = `Uso: specter-letra-chica verificar <contrato.txt> <respuesta.md> [--json]

Comprueba, sin IA, que cada cita de la respuesta exista letra por letra en el
contrato y que la cláusula indicada sea la correcta.

Salida: 0 sin problemas, 1 hay citas o ubicaciones que no cuadran, 2 error.`;

const corta = (t) => { const u = t.replace(/\s+/g, ' '); return u.length > 90 ? `${u.slice(0, 89)}…` : u; };

function leer(ruta) {
  const datos = readFileSync(ruta);
  if (datos.includes(0)) throw new Error(`${ruta} no es texto. Copia el contenido a un archivo .txt.`);
  const texto = datos.toString('utf8');
  if (!texto.trim()) throw new Error(`${ruta} está vacío.`);
  return texto;
}

export function principal(args, escribir = console.log, quejarse = console.error) {
  try {
    const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { json: { type: 'boolean' }, ayuda: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } });
    if (values.ayuda || values.help) { escribir(AYUDA); return 0; }
    const [orden, contrato, respuesta, sobra] = positionals;
    if (orden !== 'verificar' || !contrato || !respuesta || sobra) { quejarse(AYUDA); return 2; }
    const citas = comprobar(leer(contrato), leer(respuesta)).filter((c) => c.existe || !c.pregunta);
    const faltan = citas.filter((c) => !c.existe).length;
    const mal = citas.filter((c) => c.ubicacionCorrecta === false).length;
    if (values.json) {
      escribir(JSON.stringify({ citas: citas.map((c) => ({ cita: c.texto, lineaRespuesta: c.linea, existe: c.existe, ubicacion: c.ubicacion ?? null, ubicacionCorrecta: c.ubicacionCorrecta ?? null })), noExisten: faltan, ubicacionEquivocada: mal }, null, 2));
    } else {
      for (const c of citas) {
        const estado = !c.existe ? 'NO EXISTE' : c.ubicacionCorrecta === false ? 'OTRO LUGAR' : 'BIEN';
        escribir(`${estado.padEnd(10)}  «${corta(c.texto)}»`);
        if (c.existe) escribir(`            Contrato, línea ${c.ubicacion.linea}${c.ubicacion.titulo ? `: ${c.ubicacion.titulo}` : ''}`);
        else escribir(`            Respuesta, línea ${c.linea}. No está así en el contrato.`);
      }
      escribir(citas.length ? `\n${citas.length} ${citas.length === 1 ? 'cita' : 'citas'}: ${faltan} no ${faltan === 1 ? 'existe' : 'existen'}, ${mal} con ubicación equivocada.` : 'La respuesta no contiene citas.');
    }
    return faltan || mal ? 1 : 0;
  } catch (e) {
    quejarse(`Error: ${e.code === 'ENOENT' ? `no se encuentra ${e.path}` : e.message}`);
    return 2;
  }
}
