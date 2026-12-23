/* Riconoscimento dell'altezza di una nota da un pezzo di audio (algoritmo YIN).
   Funzione pura, provata da controlli/controlla-microfono.js */
(function (G) {
  'use strict';
  function altezza(buf, freqCamp) {
    // riduce la frequenza di campionamento: bastano i suoni sotto i 1500 Hz
    const k = Math.max(1, Math.floor(freqCamp / 12000)), n = Math.floor(buf.length / k), sr = freqCamp / k;
    const x = new Float32Array(n);
    let rms = 0;
    for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < k; j++) s += buf[i * k + j]; x[i] = s / k; rms += x[i] * x[i]; }
    rms = Math.sqrt(rms / n);
    if (rms < .002) return { rms, m: null, sicura: 0 };
    const tmax = Math.min(Math.floor(sr / 60), n >> 1), W = n - tmax, d = new Float32Array(tmax + 1);
    let somma = 0; d[0] = 1;
    for (let t = 1; t <= tmax; t++) {
      let s = 0; for (let i = 0; i < W; i++) { const e = x[i] - x[i + t]; s += e * e; }
      somma += s; d[t] = somma ? s * t / somma : 1;
    }
    let tau = -1;
    for (let t = Math.floor(sr / 1500) || 2; t < tmax; t++) if (d[t] < .16) { while (t + 1 < tmax && d[t + 1] < d[t]) t++; tau = t; break; }
    if (tau < 2) return { rms, m: null, sicura: 0 };
    const a = d[tau - 1], b = d[tau], c = d[tau + 1], den = a + c - 2 * b;
    const f = sr / (tau + (den ? (a - c) / (2 * den) : 0));
    const mf = 69 + 12 * Math.log2(f / 440), m = Math.round(mf);
    return { rms, m, f, scarto: mf - m, sicura: 1 - b };
  }
  const API = { altezza };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else G.Altezza = API;
})(typeof window !== 'undefined' ? window : globalThis);
