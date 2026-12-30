# specter-letra-chica

Una skill de Claude que lee contratos cotidianos (gimnasio, internet, renta, seguro, suscripción) y señala lo que te puede costar dinero o atarte: qué dice, dónde lo dice y qué preguntar antes de firmar.

> **In English.** A Claude skill that reads everyday consumer contracts in Spanish and points out auto-renewals, lock-in periods, exit penalties, notice deadlines, price increases, extra charges, deposits and unilateral changes, each with a literal quote and its location. It gives no legal opinion. Includes an AI-free checker that verifies every quote exists in the contract, 40 fictional annotated contracts and a study. Main result: without the skill, Claude already missed no clauses in our test; the skill mainly cut false findings from 23.3 % to 2.5 %. Independent project, not affiliated with Anthropic.

Por Specter Control. Proyecto independiente: **no está afiliado a Anthropic ni cuenta con su respaldo.**

> **No es asesoría legal.** No dice si una cláusula es legal ni si debes firmar. Para eso, consulta a un abogado o a la autoridad de consumo de tu país.

## Qué busca

Renovación automática, permanencia, penalización por salir, plazo de aviso, aumentos de precio, cobros extra, depósito y cambios unilaterales. Si algo no aparece, responde "no lo encontré en el texto", nunca "no existe".

## Antes de pegar tu contrato

Quita nombres, domicilios, documentos de identidad y números de cuenta o tarjeta. El contrato se envía a Claude como cualquier otro mensaje.

## Instalación

**En claude.ai.** Comprime la carpeta `skills/letra-chica` en un ZIP y súbela en **Plugins > Add > Upload plugin** (o, si tu menú muestra Customize, en **Customize > Skills > + > Create skill > Upload a skill**). Necesitas tener activada la opción de ejecución de código y creación de archivos. Pasos tomados de la [ayuda oficial](https://support.claude.com/en/articles/12512180-use-skills-in-claude) el 30 de diciembre de 2026; no se han probado en la web.

**Sin instalar nada.** Copia el texto de [`SKILL.md`](skills/letra-chica/SKILL.md) en las instrucciones de un proyecto de Claude.

**En Claude Code**, desde una copia de este repositorio:

```sh
claude --plugin-dir ruta/de/specter-letra-chica
```

Después, pega o adjunta el contrato y pregunta, por ejemplo: "¿Qué me pueden cobrar y cómo se cancela?".

## Ejemplo

Fragmento real de la respuesta a un [contrato ficticio de gimnasio](ejemplos/contrato.txt) ([respuesta completa](ejemplos/respuesta.md)):

> ### Renovación automática y aviso para la baja
> > «Pasado ese tiempo, el abono continúa por semestres sucesivos si no se pide la baja por escrito antes del día 15 del último mes.» (cláusula QUINTA)
>
> **Qué significa:** si no avisas por escrito **antes del día 15 del sexto mes** (como tarde el 14, para ir seguro), quedas atado otros 6 meses: otros 234 €. Lo mismo ocurre en cada semestre siguiente.
>
> **Pregunta:** ¿En qué fecha exacta termina mi primer semestre, a qué dirección o correo envío la baja y cómo me confirman que la recibieron?

## Comprobar las citas sin IA

Guarda el contrato y la respuesta como texto. El comprobador (Node.js 20 o superior, sin dependencias) mira si cada cita está en el contrato y en la cláusula indicada:

```console
$ specter-letra-chica verificar ejemplos/contrato.txt ejemplos/respuesta-con-errores.md
NO EXISTE   «El Cliente acepta una duración mínima de doce meses.»
            Respuesta, línea 2. No está así en el contrato.
OTRO LUGAR  «Cada mes de enero se cobra una cuota de mantenimiento de 25 €.»
            Contrato, línea 10: TERCERA. Precio y matrícula
BIEN        «Los recibos devueltos por el banco llevan un gasto de gestión de 6 €.»
            Contrato, línea 10: TERCERA. Precio y matrícula

3 citas: 1 no existe, 1 con ubicación equivocada.
```

Desde una copia del repositorio se ejecuta con `node bin/specter-letra-chica.js`. Todavía no está en npm. Con `--json` da la salida para programas.

| Código | Significado |
| --- | --- |
| 0 | Todo cuadra, o la respuesta no tiene citas |
| 1 | Alguna cita no existe o está en otro lugar |
| 2 | Error: falta un archivo o no es texto |

No distingue mayúsculas, saltos de línea ni tipos de comillas. No juzga si la explicación es correcta: solo la cita y su lugar.

## ¿Sirve? Lo que medimos

28 contratos ficticios de prueba, la misma pregunta con y sin la skill, en Claude Sonnet 5.6:

| | Sin la skill | Con la skill |
| --- | --- | --- |
| Cláusulas omitidas | 0 de 107 | 0 de 107 |
| Hallazgos falsos | 42 de 180 (23,3 %) | 3 de 119 (2,5 %) |
| Citas que no existen | 0 de 185 (*) | 0 de 127 |
| Avisa de instrucciones ocultas para la IA | 4 de 4 | 4 de 4 |

- **Claude ya encontraba todas las cláusulas sin la skill.** En eso no aporta una mejora medible.
- **Lo que cambia es el ruido**: con la skill señaló muchas menos cláusulas inofensivas como si fueran un problema (diferencia de 11,7 a 30,4 puntos, intervalo del 95 %).
- La meta era omitir menos del 10 % y no inventar citas. Se cumplió en esta muestra, pero 0 fallos no significa que no vaya a fallar: el intervalo admite que hasta un 14,2 % de los contratos tenga alguna omisión.
- **El resultado puede ser optimista.** Una IA escribió los contratos, las anotaciones y la skill, y los contratos son cortos (alrededor de una página).

(*) El medidor marcó 1; al leerla, era una redacción que Claude proponía negociar, no una cita del contrato. Método, intervalos y límites en [`estudio/`](estudio/README.md).

## Límites

- Solo probada en español, con contratos cortos en texto. No se han medido contratos largos, escaneados ni fotografiados.
- Puede equivocarse al explicar o al calcular. Lee siempre la cláusula citada.
- No sabe qué dice la ley de tu país y no lo intenta.

## Alternativas

Búsqueda en GitHub y en la web el 30 de diciembre de 2026, leyendo solo sus README:

| Proyecto | Qué ofrece | Diferencia principal |
| --- | --- | --- |
| [antes-de-firmar](https://github.com/Comunidad-OPR/antes-de-firmar) | Skill en español para contratos, notas de proveedor y cotizaciones | La más parecida. Cubre también notas y cotizaciones, y su instalación es más fácil |
| [analizador-contratos](https://github.com/gonzalovazquezblazquez-afk/analizador-contratos) | Aplicación para alquileres de España | Compara con la ley española y comprueba las citas de la ley |
| [analizador-contratos](https://github.com/marti1lugones-art/analizador-contratos) | Aplicación para contratos con proveedores en Argentina | Pensada para empresas |
| [ContractGuard](https://github.com/he-yufeng/ContractGuard) | Programa en inglés que revisa cualquier contrato | Da puntuación y cambios sugeridos; funciona con varios modelos |

Lo que añade este repositorio: un comprobador de citas sin IA, 40 contratos anotados y un estudio con y sin la skill que cualquiera puede repetir.

## Licencia

[MIT](LICENSE). Para colaborar, lee [CONTRIBUTING.md](CONTRIBUTING.md).
