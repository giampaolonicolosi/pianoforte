/* Suono: pianoforte sintetico, basso, synth, batteria, metronomo. E il Lettore, che tiene il tempo. */
(function (G) {
  'use strict';
  const freq = m => 440 * Math.pow(2, (m - 69) / 12);
  let ctx = null, uscita = null, onda = null, rumore = null;
  const vive = new Map();            // note suonate dal vivo sullo schermo
  let pedale = false;

  function avvia() {
    if (!ctx) {
      ctx = new (G.AudioContext || G.webkitAudioContext)({ latencyHint: 'interactive' });
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
      uscita = ctx.createGain(); uscita.connect(comp).connect(ctx.destination);
      volume(Suono.livello);
      const a = [0, 1, .55, .32, .22, .12, .09, .05, .035, .02, .012];
      onda = ctx.createPeriodicWave(new Float32Array(a.length), new Float32Array(a));
      rumore = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = rumore.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') ctx.resume();
    return ctx;
  }
  function volume(v) { Suono.livello = v; if (uscita) uscita.gain.value = v * v * 1.2; }

  /* Un bus per ogni esecuzione: chiudendolo tace tutto quello che era già in programma. */
  function bus() { avvia(); const g = ctx.createGain(); g.connect(uscita); return g; }
  function chiudi(b) {
    if (!b) return; const t = ctx.currentTime;
    b.gain.setValueAtTime(b.gain.value, t); b.gain.linearRampToValueAtTime(0, t + .06);
    setTimeout(() => b.disconnect(), 200);
  }

  function osc(tipo, f, t, fine, dest, det) {
    const o = ctx.createOscillator(); if (tipo === 'piano') o.setPeriodicWave(onda); else o.type = tipo;
    o.frequency.value = f; if (det) o.detune.value = det; o.connect(dest); o.start(t); if (fine) o.stop(fine); return o;
  }
  function vocePiano(m, t, forza, dest) {
    const g = ctx.createGain(), lp = ctx.createBiquadFilter(), f = freq(m);
    const vita = Math.max(.6, 4.2 - (m - 36) * .055);
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(9000, f * 9 + 900), t); lp.frequency.exponentialRampToValueAtTime(Math.max(400, f * 2.2), t + vita * .7);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(forza, t + .004);
    g.gain.exponentialRampToValueAtTime(forza * .45, t + .18); g.gain.exponentialRampToValueAtTime(.0004, t + vita);
    lp.connect(g).connect(dest);
    const o = [osc('piano', f, t, t + vita + .1, lp, -2), osc('piano', f, t, t + vita + .1, lp, 3)];
    return { lascia(q) { try { g.gain.cancelAndHoldAtTime(q); } catch (e) { g.gain.cancelScheduledValues(q); g.gain.setValueAtTime(forza * .3, q); } g.gain.setTargetAtTime(0, q, .06); o.forEach(x => { try { x.stop(q + .5); } catch (e) {} }); } };
  }
  function inviluppo(t, picco, att, cad, dest) {
    const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(picco, t + att);
    g.gain.exponentialRampToValueAtTime(.0001, t + att + cad); g.connect(dest); return g;
  }
  function soffio(t, dur, tipo, f, picco, dest) {
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(); s.buffer = rumore; fl.type = tipo; fl.frequency.value = f;
    s.connect(fl).connect(inviluppo(t, picco, .001, dur, dest)); s.start(t, Math.random() * .5, dur + .05);
  }
  const T = {
    piano(m, t, dur, dest, v) { vocePiano(m, t, v || .22, dest).lascia(t + dur); },
    synth(m, t, dur, dest) {
      const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2800;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07, t + .01); g.gain.setValueAtTime(.055, t + dur * .75); g.gain.linearRampToValueAtTime(0, t + dur);
      lp.connect(g).connect(dest); [-7, 7].forEach(d => osc('square', freq(m), t, t + dur + .02, lp, d));
    },
    basso(m, t, dur, dest) {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2; lp.frequency.setValueAtTime(1300, t); lp.frequency.exponentialRampToValueAtTime(320, t + dur);
      lp.connect(inviluppo(t, .26, .008, dur, dest)); osc('sawtooth', freq(m), t, t + dur + .05, lp); osc('triangle', freq(m), t, t + dur + .05, lp);
    },
    cassa(t, v, dest) { const o = ctx.createOscillator(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(48, t + .12); o.connect(inviluppo(t, v, .003, .3, dest)); o.start(t); o.stop(t + .4); },
    rullante(t, v, dest) { soffio(t, .17, 'bandpass', 1900, v, dest); osc('triangle', 190, t, t + .12, inviluppo(t, v * .5, .002, .08, dest)); },
    piatto(t, v, dest) { soffio(t, .04, 'highpass', 8000, v, dest); },
    clic(t, forte, dest) { osc('sine', forte ? 1760 : 1175, t, t + .07, inviluppo(t, forte ? .42 : .28, .001, .055, dest)); }
  };

  /* Dal vivo (tasti sullo schermo) */
  function giu(m) { avvia(); if (vive.has(m)) vive.get(m).voce.lascia(ctx.currentTime); vive.set(m, { voce: vocePiano(m, ctx.currentTime, .25, uscita), su: false }); }
  function su(m) { const v = vive.get(m); if (!v) return; v.su = true; if (!pedale) { v.voce.lascia(ctx.currentTime); vive.delete(m); } }
  function premiPedale(p) { pedale = p; if (!p) for (const [m, v] of vive) if (v.su) { v.voce.lascia(ctx.currentTime); vive.delete(m); } }

  /* Istante del suono che si sta sentendo ORA, tenendo conto del ritardo dell'uscita audio. */
  function udito(perf) {
    if (perf === undefined) perf = performance.now();
    const s = ctx.getOutputTimestamp ? ctx.getOutputTimestamp() : null;
    if (s && s.contextTime > 0 && s.performanceTime > 0 && Math.abs(performance.now() - s.performanceTime) < 1000)
      return s.contextTime + (perf - s.performanceTime) / 1000;
    return ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0) + (perf - performance.now()) / 1000;
  }

  const RADICE = { C: 36, G: 43, Am: 45, F: 41, Dm: 38, Em: 40 };

  /* Lettore: mette in programma metronomo, batteria, basso e note.
     voci: [{eventi, timbro}] · conta: battute di attacco · giro: ricomincia da capo */
  class Lettore {
    constructor(o) { Object.assign(this, { battuta: 4, conta: 1, metronomo: true, batteria: false, voci: [], base: null, giro: false }, o); }
    avvia() {
      avvia(); this.bus = bus(); this.spb = 60 / this.bpm; this.attivo = true;
      const L = [], conta = this.conta * this.battuta;
      for (let b = -conta; b < this.durata; b++) {
        const forte = ((b % this.battuta) + this.battuta) % this.battuta === 0;
        L.push([b, t => { if (this.metronomo || b < 0) T.clic(t, forte, this.bus); }]);
      }
      for (const v of this.voci) for (const e of v.eventi) L.push([e.t, t => T[v.timbro || 'piano'](e.m, t, e.d * this.spb * .94, this.bus, v.forza)]);
      if (this.batteria) for (let i = 0; i < this.durata * 2; i++) {
        const s = i % 8;
        L.push([i / 2, t => {
          if (s === 0 || s === 4 || s === 5) T.cassa(t, s === 5 ? .4 : .65, this.bus);
          if (s === 2 || s === 6) T.rullante(t, .3, this.bus);
          T.piatto(t, s % 2 ? .05 : .09, this.bus);
        }]);
      }
      if (this.base) this.base.forEach((a, i) => [0, 1.5, 2, 3.5].forEach((q, k) => {
        const m = RADICE[a] + (k === 3 ? 12 : 0); L.push([i * 4 + q, t => T.basso(m, t, (k % 2 ? .45 : 1.3) * this.spb, this.bus)]);
      }));
      this.lista = L.sort((a, b) => a[0] - b[0]); this.i = 0;
      this.t0 = ctx.currentTime + .18 + conta * this.spb;
      this.timer = setInterval(() => this.programma(), 25); this.programma();
    }
    programma() {
      const lim = ctx.currentTime + .15;
      for (;;) {
        if (this.i >= this.lista.length) { if (!this.giro) return; this.t0 += this.durata * this.spb; this.i = this.lista.findIndex(x => x[0] >= 0); }
        const x = this.lista[this.i], t = this.t0 + x[0] * this.spb;
        if (t > lim) return;
        if (t > ctx.currentTime - .05) x[1](Math.max(t, ctx.currentTime));
        this.i++;
      }
    }
    pos(perf) { return (udito(perf) - this.t0) / this.spb; }       // posizione in tempi
    ferma() { if (!this.attivo) return; this.attivo = false; clearInterval(this.timer); chiudi(this.bus); }
  }

  const Suono = {
    livello: .8, avvia, volume, udito, giu, su, premiPedale, Lettore,
    zitto() { for (const v of vive.values()) v.voce.lascia(ctx.currentTime); vive.clear(); pedale = false; },
    colpo(m, dur) { avvia(); T.piano(m, ctx.currentTime + .01, dur || .8, uscita); },
    ok() { avvia(); [72, 76, 79, 84].forEach((m, i) => T.piano(m, ctx.currentTime + .05 + i * .09, .5, uscita, .14)); },
    get ctx() { return ctx; }
  };
  G.Suono = Suono;
})(window);
