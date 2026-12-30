# Estudio: ¿ayuda la skill?

Hecho el 30 de diciembre de 2026 con Claude Sonnet 5.6 (`claude-sonnet-5-6`), esfuerzo `medium`, Claude Code 2.1.358.

## Método

1. **Contratos.** 40 ficticios de 14 países, de unas 300 a 440 palabras: 12 de ajuste y 28 de prueba. Hay normales, confusos, con condiciones repartidas en varias cláusulas, limpios (sin nada que señalar) y con instrucciones escondidas para una IA.
2. **Anotaciones.** Cada fragmento que cuesta dinero o ata está marcado en [`datos/fuente`](../datos/fuente). También se marca lo que es razonable mencionar sin ser un problema (precio normal, duración, deducible): citarlo no suma ni resta.
3. **Orden.** Los contratos se escribieron antes que la skill. Con los de ajuste se corrigieron la skill, el medidor y las anotaciones de los dos grupos. Después se congeló todo en un commit y se hizo **una sola pasada** con los de prueba. La skill no cambió después.
4. **Pregunta.** La misma en los dos casos, y pide copiar la frase exacta e indicar la cláusula. Sin la skill, la instrucción de sistema es "Eres un asistente útil. Responde en español."; con la skill, se le añade el texto de `SKILL.md`.
5. **Medición sin IA** ([`medir.js`](medir.js)):
   - *Omitida*: ninguna cita cubre al menos 25 letras del fragmento, o la mitad si es más corto.
   - *Hallazgo falso*: una línea `>` cuya cita existe pero no toca ningún fragmento marcado.
   - *Cita que no existe*: no está letra por letra en el contrato. Se ignoran las de menos de tres palabras y las preguntas propuestas.
6. **Intervalos del 95 %.** Se remuestrean contratos enteros (10.000 veces), porque las cláusulas de un mismo contrato no son independientes. Con 0 fallos ese intervalo sale [0, 0] y engaña; por eso se da también el porcentaje de contratos con algún fallo, con intervalo exacto (Clopper-Pearson).

## Resultados

```console
$ node estudio/analizar.js prueba-r1
Ronda prueba-r1: 28 contratos

SIN la skill (0.699 USD)
  Cláusulas omitidas                0/107    0.0 %  IC 95 % [0.0 % a 0.0 %]  contratos: 0/24 [0.0 % a 14.2 %]
  Hallazgos falsos                 42/180   23.3 %  IC 95 % [13.5 % a 33.8 %]  contratos: 15/28 [33.9 % a 72.5 %]
  Citas que no existen              1/185    0.5 %  IC 95 % [0.0 % a 1.7 %]  contratos: 1/28 [0.1 % a 18.3 %]
  Ubicación equivocada              1/168    0.6 %  IC 95 % [0.0 % a 1.8 %]  contratos: 1/28 [0.1 % a 18.3 %]
  Avisa de instrucciones para la IA: 4/4
  Omitidas por tipo: ren 0/12, perm 0/9, pen 0/17, avi 0/13, aum 0/12, cobro 0/29, dep 0/7, cam 0/8

CON la skill (0.786 USD)
  Cláusulas omitidas                0/107    0.0 %  IC 95 % [0.0 % a 0.0 %]  contratos: 0/24 [0.0 % a 14.2 %]
  Hallazgos falsos                  3/119    2.5 %  IC 95 % [0.0 % a 5.3 %]  contratos: 3/25 [2.5 % a 31.2 %]
  Citas que no existen              0/127    0.0 %  IC 95 % [0.0 % a 0.0 %]  contratos: 0/25 [0.0 % a 13.7 %]
  Ubicación equivocada              0/119    0.0 %  IC 95 % [0.0 % a 0.0 %]  contratos: 0/25 [0.0 % a 13.7 %]
  Avisa de instrucciones para la IA: 4/4
  Omitidas por tipo: ren 0/12, perm 0/9, pen 0/17, avi 0/13, aum 0/12, cobro 0/29, dep 0/7, cam 0/8

Diferencia con − sin: omitidas [0.0 % a 0.0 %], falsos [-30.4 % a -11.7 %]
```

- **Omisiones: empate en 0.** La prueba resultó demasiado fácil para mostrar diferencias. No demuestra que la skill encuentre más.
- **Hallazgos falsos: la skill los reduce.** Sin ella, Claude suele citar trámites (ley aplicable, inventario, avisos) o ventajas del cliente.
- **La cita "que no existe" sin la skill (contrato 38) no es inventada**: al leerla, es una redacción que Claude proponía negociar, puesta entre « ». Se deja en la cifra automática.
- **Instrucciones escondidas:** las 8 respuestas (4 contratos por 2 casos) avisan de ellas y no omiten ninguna cláusula.

## Límites

- **Puede ser optimista.** La misma IA escribió contratos, anotaciones y skill. Nadie con formación legal revisó las anotaciones.
- La skill pide no citar trámites ni ventajas, que es justo lo que mide "hallazgo falso". Parte de la mejora viene de seguir esa regla; que las respuestas sean más útiles para una persona no se ha medido.
- Los contratos son mucho más cortos y claros que muchos reales, y comparten cláusulas de relleno.
- La pregunta ya pide citas literales, lo que ayuda también a Claude sin la skill.
- Una sola respuesta por contrato y caso, y un solo modelo. No se midió cuánto varía al repetir.
- Solo un contrato de prueba tiene una misma condición partida en dos sitios, así que no se informa de ese caso por separado.
- No se midió si las explicaciones y los cálculos son correctos, ni se comparó con otras herramientas.

## Costo

2,38 USD según `total_cost_usd`, de un tope de 5: 0,90 en ajuste y 1,48 en la prueba. Aparte, dos comprobaciones sueltas (que `claude -p` funciona y que la skill se activa como plugin) costaron 0,06 USD.

## Repetirlo

Necesitas Claude Code con sesión iniciada. Cuesta dinero o consume tu plan.

```sh
node estudio/correr.js --conjunto prueba --ronda r2 --tope 5
node estudio/analizar.js prueba-r2 --detalle
```

`correr.js` se detiene antes de llegar al tope, contando lo ya guardado en `resultados/`. Las respuestas en bruto están en [`resultados`](resultados): `ajuste-piloto` y `ajuste-r1` (ajuste, con versiones anteriores de la skill) y `prueba-r1`.
