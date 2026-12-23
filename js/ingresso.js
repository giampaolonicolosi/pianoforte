/* Da dove arrivano le note: piano via USB MIDI, microfono, tasti sullo schermo.
   Tutti chiamano gli stessi ascoltatori: giu({m, quando, fonte}), su({m, fonte}), pedale(premuto) */
(function (G) {
  'use strict';
  const I = {
    fonte: 'schermo', nomePiano: '', errore: '', ascolta: null, cambia: () => {}, attese: () => [],
    midiPossibile: !!navigator.requestMIDIAccess, micPossibile: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)
  };
  const invia = (cosa, dato) => { if (I.ascolta && I.ascolta[cosa]) I.ascolta[cosa](dato); };

  /* ---------- MIDI ---------- */
  let accesso = null;
  function messaggio(e) {
    const [st, a, b] = e.data; if (st >= 0xF0) return;       // orologio e segnali di servizio
    if ((st & 15) === 9) return;                              // canale 10: ritmi automatici del piano
    const tipo = st & 0xF0;
    if (tipo === 0x90 && b > 0) invia('giu', { m: a, quando: e.timeStamp || performance.now(), fonte: 'midi' });
    else if (tipo === 0x80 || (tipo === 0x90 && b === 0)) invia('su', { m: a, fonte: 'midi' });
    else if (tipo === 0xB0 && a === 64) invia('pedale', b >= 64);
  }
  function guardaPorte() {
    const vive = [...accesso.inputs.values()].filter(p => p.state === 'connected' && !/through/i.test(p.name || ''));
    vive.forEach(p => { p.onmidimessage = messaggio; });
    const c_era = I.fonte === 'midi';
    if (vive.length) { I.fonte = 'midi'; I.nomePiano = vive[0].name || 'Piano USB'; I.errore = ''; fermaMic(); }
    else { I.nomePiano = ''; if (c_era) { I.fonte = 'schermo'; I.errore = 'Il piano si è scollegato. Controlla il cavo: appena torna, riprendo da solo.'; } }
    I.cambia();
    return vive.length;
  }
  I.collegaPiano = async function () {
    if (!G.isSecureContext) { I.errore = 'Per leggere il piano la pagina deve essere aperta da un indirizzo https.'; I.cambia(); return false; }
    if (!I.midiPossibile) { I.errore = 'Questo browser non legge il MIDI. Apri l’app con Chrome.'; I.cambia(); return false; }
    try {
      if (!accesso) { accesso = await navigator.requestMIDIAccess({ sysex: false }); accesso.onstatechange = guardaPorte; }
      if (!guardaPorte()) { I.errore = 'Non vedo il piano. Accendilo, controlla cavo USB e adattatore OTG, poi riprova.'; I.cambia(); return false; }
      return true;
    } catch (e) { I.errore = 'Chrome non ha il permesso di usare i dispositivi MIDI. Tocca l’icona accanto all’indirizzo e consentilo.'; I.cambia(); return false; }
  };
  /* Se il permesso c'è già, si ricollega da solo all'apertura. */
  I.provaDaSolo = async function () {
    try { const p = await navigator.permissions.query({ name: 'midi' }); if (p.state === 'granted') { await I.collegaPiano(); if (I.fonte !== 'midi') { I.errore = ''; I.cambia(); } } } catch (e) {}
  };

  /* ---------- microfono ---------- */
  let flusso = null, an = null, anF = null, buf = null, spettro = null, giro = 0;
  let nota = null, conferme = 0, candidata = null, valle = 0, ultima = 0, attacco = 0;
  I.usaMicrofono = async function () {
    if (!I.micPossibile || !G.isSecureContext) { I.errore = 'Il microfono funziona solo da un indirizzo https.'; I.cambia(); return false; }
    try {
      flusso = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (e) { I.errore = 'Il microfono non è disponibile o non hai dato il permesso.'; I.cambia(); return false; }
    const ctx = Suono.avvia(), src = ctx.createMediaStreamSource(flusso);
    an = ctx.createAnalyser(); an.fftSize = 4096; anF = ctx.createAnalyser(); anF.fftSize = 8192; anF.smoothingTimeConstant = 0;
    src.connect(an); src.connect(anF); buf = new Float32Array(4096); spettro = new Float32Array(anF.frequencyBinCount);
    nota = null; valle = 0; I.fonte = 'mic'; I.errore = ''; I.cambia(); clearInterval(giro); giro = setInterval(ascoltaMic, 16);
    return true;
  };
  function fermaMic() { clearInterval(giro); giro = 0; if (flusso) flusso.getTracks().forEach(t => t.stop()); flusso = null; }
  I.usaSchermo = function () { fermaMic(); I.fonte = 'schermo'; I.errore = ''; I.cambia(); };

  /* Per gli accordi non si può sapere tutto dal microfono: si controlla che le note attese ci siano. */
  function presenti(note) {
    anF.getFloatFrequencyData(spettro);
    const passo = Suono.ctx.sampleRate / anF.fftSize;
    const picco = f => { const i = Math.round(f / passo); return Math.max(spettro[i - 1], spettro[i], spettro[i + 1]); };
    let max = -200; for (let i = 8; i < 400; i++) if (spettro[i] > max) max = spettro[i];
    return note.every(m => {
      const f = 440 * Math.pow(2, (m - 69) / 12), qui = Math.max(picco(f), picco(2 * f) - 3);
      const vicino = Math.max(picco(f * 1.03), picco(f * .97)) - 1;
      return qui > max - 34 && qui > -78 && qui >= vicino - 6;
    });
  }
  function ascoltaMic() {
    an.getFloatTimeDomainData(buf);
    const ora = performance.now(), corto = buf.subarray(buf.length - 1024);
    let r = 0; for (let i = 0; i < corto.length; i++) r += corto[i] * corto[i]; r = Math.sqrt(r / corto.length);
    valle = Math.min(valle * 1.03 + 1e-5, r);
    if (r > .008 && r > valle * 1.7 && ora - attacco > 140) { attacco = ora; valle = r; nota = null; conferme = 0; candidata = null; }
    if (r < .004) { if (nota !== null) { invia('su', { m: nota, fonte: 'mic' }); nota = null; } return; }
    if (nota !== null || !attacco || ora - attacco > 700 || ora - attacco < 45) return;
    const att = I.attese();
    if (att.length > 1) {
      if (ora - attacco > 110 && presenti(att)) { nota = att[0]; ultima = ora; att.forEach(m => invia('giu', { m, quando: attacco, fonte: 'mic' })); }
      return;
    }
    const a = Altezza.altezza(buf, Suono.ctx.sampleRate);
    if (a.m === null || Math.abs(a.scarto) > .42) return;
    if (a.m === candidata) conferme++; else { candidata = a.m; conferme = 1; }
    if (conferme >= 3) { nota = a.m; ultima = ora; invia('giu', { m: a.m, quando: attacco, fonte: 'mic' }); }
  }

  /* ---------- schermo ---------- */
  I.tocco = (m, giu) => {
    if (giu) { if (I.suonaTasti !== false) Suono.giu(m); invia('giu', { m, quando: performance.now(), fonte: 'schermo' }); }
    else { Suono.su(m); invia('su', { m, fonte: 'schermo' }); }
  };
  I.toccoPedale = p => { Suono.premiPedale(p); invia('pedale', p); };
  G.Ingresso = I;
})(window);
