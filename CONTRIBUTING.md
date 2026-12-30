# Contribuir

1. Necesitas Node.js 20 o superior. No hay dependencias que instalar.
2. Ejecuta `npm test` antes de enviar cambios.
3. Los contratos se editan en `datos/fuente`. Después, ejecuta `npm run datos` para generar `datos/contratos` y `datos/anotaciones.json`.
4. Todo contrato debe ser inventado: ninguna empresa ni persona real, ni texto copiado de contratos ajenos.
5. Si cambias la skill, afínala solo con los contratos de ajuste. Los de prueba ya se usaron una vez: para volver a medir en serio hacen falta contratos nuevos.
6. La skill no puede opinar sobre si una cláusula es legal ni recomendar firmar.

No pegues contratos reales en un issue. Si uno muestra un fallo, escribe un ejemplo inventado que lo reproduzca.

## Marcas de los contratos

`[[ren|texto]]` marca un fragmento. Tipos: `ren` renovación, `perm` permanencia, `pen` penalización, `avi` aviso, `aum` aumento, `cobro` cobro extra, `dep` depósito, `cam` cambio unilateral, `ok` mencionable sin ser problema, `ia` instrucción para una IA. Dos fragmentos con el mismo tipo y sufijo (`[[dep.g|…]]`) forman una sola condición. `@datos` inserta una cláusula neutra de `datos/relleno.txt`.
