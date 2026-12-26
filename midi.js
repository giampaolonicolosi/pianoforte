/* File MIDI della persona: lettura, scelta delle mani, pezzo da studiare.
   I file restano nel browser di questo dispositivo: non vengono inviati da nessuna parte. */
(function (G) {
  'use strict';
  /* ---------- lettura del file ---------- */
  function leggi(buf) {
    const v = new DataView(buf); let p = 0;
    const testo = n => { let s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(v.getUint8(p++)); return s; };
    if (v.byteLength < 14 || testo(4) !== 'MThd') throw new Error('Questo non è un file MIDI.');
    const lung = v.getUint32(p); p += 4; const fineTesta = p + lung; p += 2; const quante = v.getUint16(p); p += 2; const div = v.getUint16(p); p = fineTesta;
    if (div & 0x8000 || !div) throw new Error('Questo tipo di file MIDI non è supportato.');
    const voci = new Map(); let bpm = null, tBpm = Infinity, segno = null, tSegno = Infinity, segni = 0;
    for (let k = 0; k < quante && p + 8 <= v.byteLength; k++) {
      const tipo = testo(4), n = v.getUint32(p); p += 4; const fine = Math.min(v.byteLength, p + n);
      if (tipo !== 'MTrk') { p = fine; k--; continue; }
      let t = 0, st = 0, nomeTraccia = ''; const prog = {}, aperte = new Map();
      const vario = () => { let x = 0, b; do { if (p >= fine) throw new Error('Il file MIDI è rovinato.'); b = v.getUint8(p++); x = x * 128 + (b & 127); } while (b & 128); return x; };
      const chiudi = (c, m) => { const a = aperte.get(c * 128 + m); if (!a) return; aperte.delete(c * 128 + m); a.d = Math.max(1, t - a.t); };
      while (p < fine) {
        t += vario(); if (p >= fine) break; let b = v.getUint8(p);
        if (b === 0xFF) {
          p++; const q = v.getUint8(p++), l = vario(), dopo = p + l;
          if (q === 0x51 && l === 3 && t < tBpm) { tBpm = t; bpm = 6e7 / ((v.getUint8(p) << 16) | (v.getUint8(p + 1) << 8) | v.getUint8(p + 2)); }
          else if (q === 0x58 && l >= 2) { segni++; if (t < tSegno) { tSegno = t; segno = v.getUint8(p) * 4 / 2 ** v.getUint8(p + 1); } }
          else if (q === 3 && !nomeTraccia) { const u = new Uint8Array(buf, p, l); try { nomeTraccia = new TextDecoder('utf-8', { fatal: true }).decode(u); } catch (e) { nomeTraccia = new TextDecoder('latin1').decode(u); } p = dopo; }
          p = dopo; if (q === 0x2F) break; continue;
        }
        if (b === 0xF0 || b === 0xF7) { p++; const l = vario(); p += l; continue; }
        if (b & 128) { st = b; p++; } else if (!st) throw new Error('Il file MIDI è rovinato.');
        const cmd = st >> 4, c = st & 15, a = v.getUint8(p++), z = cmd === 12 || cmd === 13 ? 0 : v.getUint8(p++);
        if (cmd === 12) prog[c] = a;
        else if (cmd === 9 && z) {
          if (c === 9) continue; chiudi(c, a);
          const id = k * 16 + c; if (!voci.has(id)) voci.set(id, { canale: c, note: [], prog: 0 });
          const nota = { m: a, t, d: 1 }; const w = voci.get(id); w.prog = prog[c] || 0; w.nome = nomeTraccia; w.note.push(nota); aperte.set(c * 128 + a, nota);
        } else if (cmd === 8 || cmd === 9) chiudi(c, a);
      }
      for (const x of aperte.values()) x.d = Math.max(1, t - x.t);
      p = fine;
    }
    const tracce = [...voci.values()].map(w => ({ nome: w.nome.replace(/\0/g, '').trim(), prog: w.prog, media: w.note.reduce((s, n) => s + n.m, 0) / w.note.length,
      note: w.note.map(n => ({ m: n.m, t: Math.round(n.t / div * 24) / 24, d: Math.max(1 / 12, Math.round(n.d / div * 24) / 24) })).sort((a, b) => a.t - b.t || a.m - b.m) }));
    if (!tracce.length) throw new Error('In questo file non ci sono note da suonare.');
    const battuta = Number.isInteger(segno) && segno >= 2 && segno <= 6 ? segno : 4;
    const fineNote = tracce.reduce((s, x) => x.note.reduce((q, n) => Math.max(q, n.t + n.d), s), 0);
    return { tracce, bpm: Math.max(40, Math.min(140, Math.round(bpm || 120))), battuta, battute: Math.max(1, Math.ceil(fineNote / battuta - .02)), cambiaTempo: segni > 1 };
  }

  /* Proposta: una traccia sola si divide al Do centrale, con due la più acuta va alla destra. */
  function proponi(tracce) {
    if (tracce.length === 1) return ['dividi'];
    const piano = tracce.map((x, i) => i).filter(i => tracce[i].prog < 8), due = (piano.length >= 2 ? piano : tracce.map((x, i) => i)).slice(0, 2);
    due.sort((a, b) => tracce[b].media - tracce[a].media);
    return tracce.map((x, i) => i === due[0] ? 'dx' : i === due[1] ? 'sx' : 'no');
  }

  /* Dal file e dalle scelte al brano, nello stesso formato degli altri. */
  function brano(f, r) {
    const da = Math.max(1, Math.min(f.battute, r.da || 1)), a = Math.max(da, Math.min(f.battute, r.a || f.battute)), t0 = (da - 1) * f.battuta, t1 = a * f.battuta;
    const lista = [], viste = new Set();
    for (const mano of ['dx', 'sx']) f.tracce.forEach((x, i) => {
      const s = r.mani[i]; if (s !== mano && s !== 'dividi') return;
      for (const n of x.note) {
        if (n.t < t0 || n.t >= t1 || (s === 'dividi' && (n.m >= 60 ? 'dx' : 'sx') !== mano) || viste.has(n.t + '/' + n.m)) continue;
        viste.add(n.t + '/' + n.m); lista.push({ m: n.m, dito: '', mano, t: n.t - t0, d: Math.min(n.d, t1 - n.t), batt: Math.floor((n.t - t0) / f.battuta) });
      }
    });
    lista.sort((x, y) => x.t - y.t || x.m - y.m);
    const c = m => lista.some(e => e.mano === m) ? ['midi'] : [];
    return { titolo: r.nome, autore: 'File tuo, solo su questo dispositivo', battuta: f.battuta, bpm: f.bpm, lista, tempi: t1 - t0, dx: c('dx'), sx: c('sx'), da, a };
  }

  /* ---------- archivio nel browser ---------- */
  const CHIAVE = 'pianoforte.midi.v1', MAX = 300 * 1024, MAX_TOT = 2 * 1024 * 1024;
  let R = [], L = [];
  const inTesto = buf => { let s = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
  const inByte = s => { const x = atob(s), u = new Uint8Array(x.length); for (let i = 0; i < x.length; i++) u[i] = x.charCodeAt(i); return u.buffer; };
  function lezione(r, file) {
    const br = brano(file, r), l = { id: r.id, canzone: true, midi: true, file, scelte: r, tipo: 'ritmo', t: r.nome, brano: br, pezzo: br.da > 1 || br.a < file.battute, fig: br.dx.length && br.sx.length ? 'mani' : br.sx.length ? 'sx' : 'dx' };
    l.punti = ['I file MIDI non dicono quali dita usare: scegli una posizione comoda e tieni sempre la stessa.', 'Studia poche battute per volta, prima una mano, poi l’altra, poi insieme.'];
    if (file.cambiaTempo) l.punti.push('Il file cambia tempo durante il brano: qui le battute sono contate tutte come la prima.');
    return l;
  }
  const scrivi = () => localStorage.setItem(CHIAVE, JSON.stringify(R));
  const M = {
    leggi, proponi, brano,
    get tutti() { return L; },
    carica() { try { R = JSON.parse(localStorage.getItem(CHIAVE)) || []; } catch (e) { R = []; } L = []; for (const r of R) { try { L.push(lezione(r, leggi(inByte(r.dati)))); } catch (e) {} } },
    async aggiungi(f) {
      if (f.size > MAX) throw new Error('File troppo grande: il massimo è 300 KB.');
      const buf = await f.arrayBuffer(); let file;
      try { file = leggi(buf); } catch (e) { throw e instanceof RangeError ? new Error('Il file MIDI è rovinato.') : e; }
      const r = { id: 'm' + Date.now().toString(36), nome: f.name.replace(/\.midi?$/i, '').replace(/[_]+/g, ' ').trim().slice(0, 60) || 'Senza titolo', dati: inTesto(buf), mani: proponi(file.tracce) };
      if (R.reduce((s, x) => s + x.dati.length, r.dati.length) > MAX_TOT) throw new Error('Spazio finito: togli prima un altro file.');
      const l = lezione(r, file); R.push(r); try { scrivi(); } catch (e) { R.pop(); throw new Error('Il browser non permette di salvare il file.'); }
      L.push(l); return l;
    },
    cambia(id, x) { const i = L.findIndex(l => l.id === id); if (i < 0) return; const r = Object.assign(L[i].scelte, x); L[i] = lezione(r, L[i].file); try { scrivi(); } catch (e) {} },
    togli(id) { R = R.filter(r => r.id !== id); L = L.filter(l => l.id !== id); try { scrivi(); } catch (e) {} }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M; else { G.FileMidi = M; M.carica(); }
})(typeof window !== 'undefined' ? window : globalThis);
