// Intervalos de confianza del 95 %. Se remuestrean contratos enteros porque
// las cláusulas de un mismo contrato no son independientes.
export function azar(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function bootstrap(filas, calcular = ([x, n]) => x / n, veces = 10000, semilla = 20261230) {
  if (!filas.length) return null;
  const r = azar(semilla);
  const valores = [];
  for (let v = 0; v < veces; v += 1) {
    const suma = filas[0].map(() => 0);
    for (let i = 0; i < filas.length; i += 1) filas[Math.floor(r() * filas.length)].forEach((x, j) => { suma[j] += x; });
    const valor = calcular(suma);
    if (Number.isFinite(valor)) valores.push(valor);
  }
  if (!valores.length) return null;
  valores.sort((a, b) => a - b);
  return [valores[Math.floor(0.025 * valores.length)], valores[Math.ceil(0.975 * valores.length) - 1]];
}

function acumulada(k, n, p) {
  let termino = (1 - p) ** n;
  if (p === 1) return k >= n ? 1 : 0;
  let suma = termino;
  for (let i = 1; i <= k; i += 1) { termino *= ((n - i + 1) / i) * (p / (1 - p)); suma += termino; }
  return suma;
}
function resolver(f) { // f decrece de >0 a <0 en [0, 1]
  let [a, b] = [0, 1];
  for (let i = 0; i < 100; i += 1) { const m = (a + b) / 2; if (f(m) > 0) a = m; else b = m; }
  return (a + b) / 2;
}
// Intervalo exacto para "k de n contratos". Sirve también cuando k es 0.
export function clopperPearson(k, n) {
  return [
    k === 0 ? 0 : resolver((p) => acumulada(k - 1, n, p) - 0.975),
    k === n ? 1 : resolver((p) => acumulada(k, n, p) - 0.025),
  ];
}
