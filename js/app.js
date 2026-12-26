/* Schermate, progressi, lezione di oggi. */
(function () {
  'use strict';
  const { LEZIONI, SETTIMANE, RISCALDAMENTI, BRANI, CANZONI, GRUPPI } = Dati, app = document.getElementById('app');
  const $ = s => app.querySelector(s);

  /* ---------- progressi salvati nel browser ---------- */
  const CHIAVE = 'pianoforte.v1';
  const SEG = [['Riscaldamento', 180], ['Cosa nuova', 600], ['Ripasso', 300], ['Suonata libera', 120]];
  const vuoto = () => ({ stelle: {}, bpm: {}, giorni: [], sessione: null, imp: { volume: .8, nomi: true, suonaTasti: true, metronomo: true, cuffie: false, ritardo: { midi: 0, mic: 60, schermo: 20 } } });
  let P = vuoto(), salvabile = true;
  function unisci(x) { const v = vuoto(); return Object.assign(v, x, { imp: Object.assign(v.imp, x.imp, { ritardo: Object.assign(v.imp.ritardo, x.imp && x.imp.ritardo) }) }); }
  try { const s = localStorage.getItem(CHIAVE); if (s) P = unisci(JSON.parse(s)); } catch (e) { salvabile = false; }
  function salva() { try { localStorage.setItem(CHIAVE, JSON.stringify(P)); salvabile = true; } catch (e) { salvabile = false; } }
  const data = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const stelle = l => (P.stelle[l.id] || {}).s || 0;
  const aperta = l => !!l.canzone || l.idx === 0 || stelle(LEZIONI[l.idx - 1]) >= 2 || stelle(l) > 0;
  const corrente = () => LEZIONI.find(l => stelle(l) < 2) || null;
  const trova = id => LEZIONI.find(l => l.id === id) || CANZONI.find(l => l.id === id) || FileMidi.tutti.find(l => l.id === id);
  const pulito = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  function difila() { let n = 0; const d = new Date(); if (!P.giorni.includes(data(d))) d.setDate(d.getDate() - 1); while (P.giorni.includes(data(d))) { n++; d.setDate(d.getDate() - 1); } return n; }

  /* ---------- pezzi comuni ---------- */
  const STELLA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.800l3.100 6.700 7.300.8-5.400 5 1.500 7.200L12 17.900 5.500 21.500 7 14.300l-5.400-5 7.300-.8z"/></svg>';
  const vediStelle = n => `<span class="stelle" role="img" aria-label="${n} stelle su 3">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}">${STELLA}</i>`).join('')}</span>`;
  const LUCCH = '<svg class="lucchetto" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1.500v11h-13V10zm2.500 0h5V7a2.500 2.500 0 0 0-5 0z"/></svg>';
  const statoPiano = () => { const f = Ingresso.fonte; return `<button class="piano ${f}" data-vai="ingresso"><i></i>${f === 'midi' ? 'Piano collegato' : f === 'mic' ? 'Microfono attivo' : 'Collega il piano'}</button>`; };
  const min = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  let es = null, vista = {}, inSessione = false, blocco = null;
  function pulisci() { if (es) { es.ferma(); es = null; } if (Suono.ctx) Suono.zitto(); Ingresso.ascolta = null; Ingresso.attese = () => []; }
  const vuotoMidi = l => l.midi && !l.brano.lista.length;
  function vai(nome, arg, op) {
    op = op || {}; if ((nome === 'intro' && !trova(arg)) || (nome === 'palco' && !(arg && (arg.risc || (trova(arg.id) && !vuotoMidi(trova(arg.id))))))) { nome = 'canzoni'; arg = undefined; } vista = { nome, arg }; try { if (op.storia !== false) history[op.sostituisci ? 'replaceState' : 'pushState']({ nome, arg, inSessione }, ''); } catch (e) {}
    pulisci(); chiudiVelo(); app.className = 'v-' + nome; VISTE[nome](arg); app.scrollTop = 0;
  }
  addEventListener('popstate', e => { const s = e.state || { nome: 'home' }; inSessione = !!s.inSessione && !!P.sessione && s.nome !== 'home'; vai(s.nome, s.arg, { storia: false }); });
  async function sveglio() { try { if (!blocco || blocco.released) blocco = await navigator.wakeLock.request('screen'); } catch (e) {} }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (es && es.lett) { es.smetti ? es.smetti() : es.fermaEsempio(); } salva(); } else if (vista.nome === 'palco' || vista.nome === 'libera') sveglio(); });

  /* ---------- lezione di oggi ---------- */
  function sessione() { if (!P.sessione || P.sessione.giorno !== data()) P.sessione = { giorno: data(), seg: 0, resta: SEG.map(x => x[1]), iniziata: false, finita: false }; return P.sessione; }
  function ripasso() {
    const c = corrente(), oggi = P.sessione && P.sessione.nuova;
    const v = LEZIONI.filter(l => stelle(l) >= 2 && l !== c && l.id !== oggi).sort((a, b) => stelle(a) - stelle(b) || P.stelle[a.id].quando - P.stelle[b.id].quando);
    return v[0] || LEZIONI.filter(l => stelle(l)).pop() || LEZIONI[0];
  }
  function vaiSegmento(k) {
    const s = sessione(); inSessione = true; s.iniziata = true;
    if (k > 3) { s.finita = true; if (!P.giorni.includes(s.giorno)) P.giorni.push(s.giorno); salva(); inSessione = false; vai('finita'); return; }
    s.seg = k; salva();
    if (k === 0) vai('palco', { risc: true }); else if (k === 1) { const l = corrente() || ripasso(); s.nuova = l.id; salva(); vai('intro', l.id); }
    else if (k === 2) vai('intro', ripasso().id); else vai('libera');
  }
  function barraSessione() {
    if (!inSessione) return ''; const s = sessione();
    return `<div class="sessione">${SEG.map(([n], i) => `<span class="${i === s.seg ? 'ora' : i < s.seg ? 'fatto' : ''}">${n}${i === s.seg ? ` <b id="resta">${min(s.resta[i])}</b>` : ''}</span>`).join('')}<button data-seg="${s.seg + 1}" class="${s.resta[s.seg] <= 0 ? 'chiama' : ''}">${s.seg < 3 ? 'Passa a ' + SEG[s.seg + 1][0].toLowerCase() : 'Finisci'}</button></div>`;
  }
  setInterval(() => {
    if (!inSessione || document.hidden) return; const s = P.sessione; if (!s || s.finita) return;
    if (s.resta[s.seg] > 0) s.resta[s.seg]--; const e = document.getElementById('resta'); if (e) e.textContent = s.resta[s.seg] > 0 ? min(s.resta[s.seg]) : 'tempo finito';
    if (s.resta[s.seg] === 0) { const b = $('.sessione button'); if (b) b.classList.add('chiama'); } if (s.resta[s.seg] % 5 === 0) salva();
  }, 1000);

  /* ---------- schermate ---------- */
  const testata = (titolo, indietro, extra) => `<header><button class="tondo" ${indietro} aria-label="Indietro"><svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg></button><h1>${titolo}</h1>${extra || ''}${statoPiano()}</header>`;
  const VISTE = {
    home() {
      inSessione = false; const c = corrente(), s = sessione(), n = LEZIONI.filter(l => stelle(l) >= 2).length, tot = LEZIONI.reduce((a, l) => a + stelle(l), 0), g = difila();
      const l = c || ripasso(), et = s.finita ? 'Fatta. Vuoi rifarla?' : s.iniziata ? `Eri a: ${SEG[s.seg][0].toLowerCase()}` : `Settimana ${l.sett}: ${l.t}`;
      const BIANCHI = [1, 3, 5, 6, 8, 10, 12], tasto = (w, nero, pos) => {
        const x = SETTIMANE[w - 1], a = aperta(x.lezioni[0]), k = x.lezioni.reduce((q, y) => q + stelle(y), 0), ora = l.sett === w;
        return `<button class="sett ${nero ? 'n' : 'b'} ${a ? '' : 'chiusa'} ${ora ? 'ora' : ''} ${x.lezioni.every(y => stelle(y) >= 2) ? 'finita' : ''}" data-sett="${w}" ${nero ? `style="left:${pos}%"` : ''}><b>${w}</b><span>${x.t}</span>${a ? `<em>${STELLA}${k}/12</em>` : LUCCH}</button>`;
      };
      app.innerHTML = `<header><h1>Pianoforte da zero</h1><p class="conto">${g > 1 ? g + ' giorni di fila. ' : ''}${n} lezioni su ${LEZIONI.length}, ${tot} stelle</p><button data-vai="canzoni">Canzoni</button><button data-vai="libera">Suonata libera</button><button data-vai="impostazioni">Impostazioni</button>${statoPiano()}</header>
        <section class="oggi"><div class="che"><h2>La lezione di oggi</h2><p>${et}</p></div>
        <div class="quattro">${SEG.map(([t, q], i) => `<div style="flex:${q + 150}" class="${s.iniziata && (i < s.seg || s.finita) ? 'fatto' : ''}"><b>${q / 60} min</b><span>${i === 1 ? l.t : i === 2 && n ? ripasso().t : t === 'Suonata libera' ? 'Libera' : t}</span></div>`).join('')}</div>
        <button class="primo grosso" data-oggi>${s.finita ? 'Ricomincia' : s.iniziata ? 'Riprendi' : 'Inizia'}</button></section>
        <section class="percorso" aria-label="Le 12 settimane"><div class="ottava">${BIANCHI.map(w => tasto(w)).join('')}${[[2, 0], [4, 1], [7, 3], [9, 4], [11, 5]].map(([w, i]) => tasto(w, true, (i + 1) * 100 / 7)).join('')}</div></section>
        ${salvabile ? '' : '<p class="allarme">Il browser non permette di salvare: i progressi si perderanno. Esci dalla navigazione in incognito.</p>'}`;
    },
    settimana(n) {
      const s = SETTIMANE[n - 1];
      app.innerHTML = testata(`Settimana ${n}: ${s.t}`, 'data-vai="home"') + `<p class="sotto">${s.sotto}. Una lezione si apre con almeno 2 stelle nella precedente.</p><div class="carte">${s.lezioni.map(l => {
        const a = aperta(l), t = { note: 'Note, senza fretta', ritmo: 'A tempo', lettura: 'Gioco di lettura', pedale: 'Mani e piede' }[l.tipo];
        return `<button class="carta-l ${a ? '' : 'chiusa'} ${corrente() === l ? 'ora' : ''}" data-lez="${l.id}" ${a ? '' : 'aria-disabled="true"'}><small>${t}</small><strong>${l.t}</strong>${l.brano && l.brano.titolo !== l.t ? `<span>${l.brano.titolo}</span>` : '<span></span>'}${a ? vediStelle(stelle(l)) : LUCCH}</button>`;
      }).join('')}</div>`;
    },
    canzoni(errore) {
      const miei = FileMidi.tutti.map(l => `<button class="carta-l" data-lez="${l.id}"><small>File tuo, ${l.file.battute} battute</small><strong>${pulito(l.t)}</strong><span></span>${vediStelle(stelle(l))}</button>`).join('');
      app.innerHTML = testata('Canzoni famose', 'data-vai="home"') + `<p class="sotto">Fuori dal percorso e sempre aperte. Per ognuna c’è la settimana da cui hai le basi per suonarla.</p><div class="apri-midi"><button data-apri-midi>Apri un file MIDI</button><input type="file" id="midi" accept=".mid,.midi,audio/midi,audio/x-midi" hidden><p role="status" class="${errore ? 'allarme' : ''}">${errore ? pulito(errore) : 'Il file resta solo su questo dispositivo.'}</p></div><div class="carte canzoni">${miei}${GRUPPI.map(x => `<button class="carta-l" data-gruppo="${x.id}"><small>${x.quando}</small><strong>${x.t}</strong><span>${x.autore}</span>${vediStelle(x.intera ? stelle(x.lezioni[x.lezioni.length - 1]) : Math.floor(x.lezioni.reduce((q, y) => q + stelle(y), 0) / x.lezioni.length))}</button>`).join('')}${CANZONI.filter(l => !l.gruppo).map(l =>
        `<button class="carta-l" data-lez="${l.id}"><small>Dalla settimana ${l.livello}${l.brano.sx.length ? ', due mani' : ''}</small><strong>${l.t}</strong><span>${l.brano.autore}</span>${vediStelle(stelle(l))}</button>`).join('')}</div>`;
    },
    gruppo(id) {
      const x = GRUPPI.find(y => y.id === id) || GRUPPI[0];
      app.innerHTML = testata(x.t, 'data-vai="canzoni"') + `<p class="sotto">${x.sotto}. Sono sempre aperte.</p><div class="carte canzoni">${x.lezioni.map(l => `<button class="carta-l" data-lez="${l.id}"><small>${l.passo}, ${l.brano.sx.length ? 'due mani' : 'mano destra'}</small><strong>${l.t}</strong><span>${l.brano.lista ? l.brano.tempi / l.brano.battuta : l.brano.dx.length} battute</span>${vediStelle(stelle(l))}</button>`).join('')}</div>`;
    },
    intro(id) {
      const l = trova(id), br = l.brano;
      app.innerHTML = testata(pulito(l.t), l.gruppo ? `data-gruppo="${l.gruppo}"` : l.canzone ? 'data-vai="canzoni"' : `data-sett="${l.sett}"`, vediStelle(stelle(l))) + barraSessione() + `<div class="intro"><div class="figura-l ${l.fig}">${Figure[l.fig](l)}</div>
        <div class="punti"><ul>${l.punti.map(p => `<li>${p}</li>`).join('')}</ul>${l.midi ? scelteMidi(l) : ''}${br && br.autore !== 'Esercizio originale' ? `<p class="autore">${pulito(br.titolo)}. ${br.autore}.</p>` : ''}
        <div class="riga">${vuotoMidi(l) ? '<p class="allarme">Con queste scelte non c’è nessuna nota da suonare.</p>' : `<button class="grosso" data-lez-palco="${id}" data-esempio="1">Ascolta l’esempio</button><button class="primo grosso" data-lez-palco="${id}">Comincia</button>`}${l.midi ? `<button data-togli="${id}">Togli dall’app</button>` : ''}</div></div></div>`;
    },
    palco(a) {
      const risc = a.risc, l = risc ? null : trova(a.id), c = corrente() || LEZIONI[LEZIONI.length - 1];
      const R = risc ? RISCALDAMENTI.find(r => c.sett <= r.fino) : null, br = risc ? R.brano : l.brano;
      const giusto = br ? (l && l.bpm) || br.bpm : 60, st = { l, br, giusto, bpm: l ? P.bpm[l.id] || giusto : 60, tipo: risc ? 'note' : l.tipo, mano: l && l.suona ? l.suona : 'insieme' }; vista.st = st;
      app.innerHTML = testata(risc ? R.titolo : pulito(l.t), risc ? 'data-vai="home"' : `data-indietro="${l.id}"`, barraSessione()) + '<div class="strumenti"></div><main class="scena"></main><div class="zona-tasti"><div class="tastiera"></div></div>';
      const g = l && l.gioco; let lo, hi;
      if (g) { const v = [...(g.sol || []), ...(g.fa || [])]; lo = Math.min(...v); hi = Math.max(...v); } else { const m = Dati.eventi(br).map(e => e.m); lo = Math.min(...m); hi = Math.max(...m); }
      tastiera(lo, hi, P.imp.nomi && !g && !(l && l.nascosto)); monta(risc ? R.testo : ''); if (a.esempio) { es.ascolta(); strumenti(); } sveglio();
    },
    libera() {
      app.innerHTML = testata('Suonata libera', 'data-vai="home"', barraSessione()) + '<div class="strumenti"></div><main class="scena"></main><div class="zona-tasti"><div class="tastiera"></div></div>';
      vista.st = { bpm: P.bpm.libera || 90, tipo: 'libera' }; tastiera(48, 84, P.imp.nomi);
      es = new Esercizi.Libera({ scena: $('.scena'), bpm: () => vista.st.bpm, cuffie: P.imp.cuffie, stato: strumenti, fine() {} }); collega(); strumenti(); sveglio();
    },
    finita() {
      const c = corrente();
      app.innerHTML = `<div class="finale"><h1>Per oggi basta così</h1><p>${difila() > 1 ? `Sono ${difila()} giorni di fila.` : 'Il primo giorno è fatto.'} ${c ? `Domani: ${c.t}.` : 'Hai finito tutto il percorso: scegli quello che ti piace e portalo a tre stelle.'}</p><button class="primo grosso" data-vai="home">Torna all’inizio</button></div>`; Suono.ok();
    }
  };

  /* file MIDI: quale traccia per quale mano, e quali battute studiare */
  function scelteMidi(l) {
    const v = [['dx', 'Mano destra'], ['sx', 'Mano sinistra'], ['dividi', 'Divisa al Do centrale'], ['no', 'Non suonarla']], n = l.file.battute;
    return `<div class="scelte-midi">${l.file.tracce.map((x, i) => `<label><span>${pulito(x.nome || 'Traccia')} ${i + 1}, ${x.note.length} note</span><select data-traccia="${i}">${v.map(([k, t]) => `<option value="${k}" ${l.scelte.mani[i] === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`).join('')}
      <div class="pezzo"><label>Dalla battuta <input type="number" data-pezzo="da" min="1" max="${n}" value="${l.brano.da}"></label><label>alla <input type="number" data-pezzo="a" min="1" max="${n}" value="${l.brano.a}"></label><span>di ${n}</span></div>${l.pezzo ? '<p class="nota">Le stelle arrivano suonando il brano intero.</p>' : ''}</div>`;
  }
  function tastiera(lo, hi, nomi) {
    let da = lo - lo % 12, a = hi + (12 - hi % 12) % 12; if (a - da < 24) { if (da >= 60) da -= 12; else a = da + 24; } if (a - da < 24) a = da + 24;
    const el = $('.tastiera'); Tastiera.crea(el, da, a, nomi); Tastiera.tocchi(el, Ingresso.tocco);
  }
  function collega() {
    Ingresso.suonaTasti = P.imp.suonaTasti; Ingresso.attese = () => (es ? es.attese : []);
    Ingresso.ascolta = { giu: x => { if (x.fonte !== 'schermo') Tastiera.premi(x.m, true); es && es.giu(x); }, su: x => { if (x.fonte !== 'schermo') Tastiera.premi(x.m, false); es && es.su(x); }, pedale: p => { const b = $('.pedale-t'); if (b) b.classList.toggle('on', p); es && es.pedale(p); } };
  }
  /* monta l'esercizio giusto dentro la scena */
  function monta(avviso) {
    if (es) es.ferma(); const s = vista.st, l = s.l, parziale = !!s.br && s.br.dx.length > 0 && s.br.sx.length > 0 && !(l && l.suona) && s.mano !== 'insieme' || !!(l && l.pezzo);
    const comune = { scena: $('.scena'), l, brano: s.br, mano: s.mano, stato: strumenti, cuffie: P.imp.cuffie, fine: r => risultato(r, parziale) };
    if (s.tipo === 'note' || s.prova) es = new Esercizi.Attesa(Object.assign(comune, { ripeti: !l, avviso, spartito: l && (l.spartito || (s.prova && l.sett >= 7)), nascosto: l && l.nascosto }));
    else if (s.tipo === 'lettura') es = new Esercizi.Lettura(comune);
    else if (s.tipo === 'pedale') es = new Esercizi.Pedale(comune);
    else es = new Esercizi.Ritmo(Object.assign(comune, { bpm: () => s.bpm, bpmGiusto: s.giusto, metronomo: () => P.imp.metronomo, ritardo: () => P.imp.ritardo[Ingresso.fonte] / 1000, batteria: l.batteria !== undefined ? l.batteria : s.br.batteria,
      avviso: Ingresso.fonte === 'mic' && !P.imp.cuffie ? 'Con il microfono, dopo i colpi iniziali il metronomo tace: segui i pallini in alto.' : '' }));
    collega(); strumenti();
  }
  /* barra dei comandi, diversa per ogni esercizio */
  function strumenti() {
    const el = $('.strumenti'); if (!el || !vista.st) return; const s = vista.st, l = s.l, L = [];
    const tempo = () => `<div class="tempo" role="group" aria-label="Metronomo"><button data-bpm="-5" aria-label="Più lento">−</button><span><b>${s.bpm}</b>al minuto</span><button data-bpm="5" aria-label="Più veloce">+</button></div>`;
    const scelta = (v) => `<div class="scelta" role="group">${v.map(([k, t]) => `<button data-mano="${k}" aria-pressed="${s.mano === k}">${t}</button>`).join('')}</div>`;
    if (s.tipo === 'libera') { L.push(`<button data-base aria-pressed="${!!es.conBase}">${es.conBase ? 'Ferma la base' : 'Batteria e basso'}</button>`, tempo(), '<button class="pedale-t">Pedale</button>'); }
    else {
      L.push(`<button data-azione="esempio">${es.esempio ? 'Ferma l’esempio' : 'Ascolta l’esempio'}</button>`);
      if (s.tipo === 'ritmo') L.push(`<button data-azione="prova" aria-pressed="${!!s.prova}">${s.prova ? 'Torna a tempo' : 'Prova senza tempo'}</button>`);
      if (l && l.duetto) L.push(scelta([['dx', 'Melodia'], ['sx', 'Basso'], ['insieme', 'In due']]));
      else if (l && s.br && s.br.dx.length && s.br.sx.length && !l.suona && s.tipo !== 'pedale' && !l.nascosto && (l.sett >= 5 || l.canzone)) L.push(scelta([['sx', 'Sinistra'], ['insieme', 'Insieme'], ['dx', 'Destra']]));
      if (s.tipo === 'ritmo' && !s.prova) { L.push(tempo(), `<button data-azione="metronomo" aria-pressed="${P.imp.metronomo}">Metronomo</button>`); if (es.inCorso) L.push('<button data-azione="ferma">Ferma</button>'); }
      if (s.tipo === 'pedale' && Ingresso.fonte !== 'midi') L.push('<button class="pedale-t">Pedale</button>');
    }
    el.innerHTML = L.join('');
  }

  /* ---------- fine lezione ---------- */
  function risultato(r, parziale) {
    const s = vista.st, l = s.l, prova = parziale || s.prova; let nuova = false;
    if (!prova && r.stelle) { const p = P.stelle[l.id] || { s: 0, volte: 0 }; nuova = p.s < 2 && r.stelle >= 2 && !!LEZIONI[l.idx + 1]; P.stelle[l.id] = { s: Math.max(p.s, r.stelle), quando: Date.now(), volte: p.volte + 1 }; salva(); if (r.stelle >= 2) Suono.ok(); }
    const suc = LEZIONI[l.idx + 1], puo = suc && aperta(suc), b = [];
    b.push(`<button class="${r.stelle >= 2 && !prova ? '' : 'primo'} grosso" data-azione="rifai">${prova ? 'Ancora' : 'Riprova'}</button>`);
    if (s.prova) b.push('<button class="grosso" data-azione="prova">Suona a tempo</button>'); else if (parziale && s.mano !== 'insieme') b.push('<button class="grosso" data-mano="insieme">Tutte e due le mani</button>');
    else if (inSessione && P.sessione.seg === 1 && puo && P.sessione.resta[1] > 150) b.push(`<button class="${r.stelle >= 2 ? 'primo' : ''} grosso" data-lez="${suc.id}">Prossima lezione</button>`);
    else if (inSessione && r.stelle) b.push(`<button class="${r.stelle >= 2 ? 'primo' : ''} grosso" data-seg="${P.sessione.seg + 1}">Passa a ${(SEG[P.sessione.seg + 1] || ['fine'])[0].toLowerCase()}</button>`);
    else if (puo) b.push(`<button class="${r.stelle >= 2 ? 'primo' : ''} grosso" data-lez="${suc.id}">Prossima lezione</button>`);
    if (!inSessione) b.push(l.gruppo ? `<button class="grosso" data-gruppo="${l.gruppo}">Alle parti</button>` : l.canzone ? '<button class="grosso" data-vai="canzoni">Alle canzoni</button>' : `<button class="grosso" data-sett="${l.sett}">Alla settimana</button>`);
    const tit = prova ? (r.stelle ? 'Prova finita' : 'Riproviamo') : ['Riproviamo', 'Fatto, ma si può fare meglio', 'Molto bene', 'Perfetto'][r.stelle];
    velo(`<div class="esito">${prova || !r.stelle ? '' : `<div class="gran-stelle">${vediStelle(r.stelle)}</div>`}<h2>${tit}</h2><p>${r.consiglio}</p>${prova ? '<p class="nota">Le prove non danno stelle: servono per arrivare pronti.</p>' : ''}
      <dl>${r.dati.map(([k, v]) => `<div><dd>${v}</dd><dt>${k}</dt></div>`).join('')}</dl>${nuova ? `<p class="sblocco">Si è aperta: ${suc.t}</p>` : !prova && r.stelle === 1 && !puo && suc ? '<p class="nota">Servono 2 stelle per aprire la prossima lezione.</p>' : ''}<div class="riga">${b.join('')}</div></div>`);
  }

  /* ---------- finestre ---------- */
  function velo(h) { chiudiVelo(); const v = document.createElement('div'); v.className = 'velo'; v.innerHTML = `<div class="finestra" role="dialog" aria-modal="true">${h}</div>`; app.appendChild(v); const p = v.querySelector('.primo') || v.querySelector('button'); if (p) p.focus(); }
  function chiudiVelo() { const v = $('.velo'); if (v) v.remove(); if (cal) { cal.lett.ferma(); cal = null; collega(); } }
  let cal = null;
  function ingresso() {
    const f = Ingresso.fonte, r = (k, t, s) => `<button class="fonte ${f === k ? 'on' : ''}" data-fonte="${k}" aria-pressed="${f === k}"><strong>${t}</strong><span>${s}</span></button>`;
    velo(`<h2>Come ti ascolto</h2>${r('midi', 'Piano con cavo USB', f === 'midi' ? `Collegato: <span id="nomep"></span>` : 'La scelta migliore. Cavo USB dal piano all’adattatore OTG, piano acceso.')}${r('mic', 'Microfono', 'Ripiego. Una nota alla volta va bene, gli accordi sono meno sicuri.')}${r('schermo', 'Tasti sullo schermo', 'Sempre attivi, per provare.')}
      ${Ingresso.errore ? `<p class="allarme" role="alert">${Ingresso.errore}</p>` : ''}<div class="riga"><button class="grosso primo" data-chiudi>Fatto</button></div>`);
    const n = document.getElementById('nomep'); if (n) n.textContent = Ingresso.nomePiano;
  }
  function impostazioni(msg) {
    const i = P.imp, sp = (k, t) => `<label class="spunta"><input type="checkbox" data-imp="${k}" ${i[k] ? 'checked' : ''}><span>${t}</span></label>`;
    velo(`<h2>Impostazioni</h2><div class="due"><div><label class="cursore">Volume dell’app<input type="range" id="volume" min="0" max="100" value="${i.volume * 100}"></label>
      ${sp('nomi', 'Nomi delle note sui tasti')}${sp('suonaTasti', 'I tasti sullo schermo suonano')}${sp('cuffie', 'Uso le cuffie: metronomo e basi anche col microfono')}</div>
      <div><p>Se suoni a tempo ma l’app dice “tardi” o “presto”, misura il ritardo del tuo tablet.</p><button data-cal>Misura il ritardo</button><p id="cal" role="status">Ora: ${i.ritardo[Ingresso.fonte]} millesimi di secondo.</p></div></div>
      <div class="riga"><button data-schermo>Schermo intero</button><button data-copia>Salva una copia dei progressi</button><button data-ripristina>Ripristina una copia</button><button data-azzera>Azzera tutto</button><input type="file" id="copia" accept=".json,application/json" hidden></div>
      <p class="nota" role="status">${msg || 'I progressi si salvano da soli su questo tablet. La copia serve se cambi tablet o cancelli i dati di Chrome.'}</p><div class="riga"><button class="grosso primo" data-chiudi>Fatto</button></div>`);
  }
  /* 4 colpi per prepararsi, poi 8 da seguire: la mediana dello scarto è il ritardo */
  function calibra() {
    if (cal) return; const sc = [], out = t => { const e = document.getElementById('cal'); if (e) e.textContent = t; }, tras = document.querySelector('[data-cal]');
    const lett = new Suono.Lettore({ bpm: 80, durata: 9, conta: 1 }); cal = { lett }; if (tras) tras.disabled = true; if (es && es.lett) es.fermaEsempio();
    const segna = q => { const t = lett.pos(q), n = Math.round(t); if (n >= 0 && n < 8 && Math.abs(t - n) < .45) { sc.push((t - n) * lett.spb * 1000); out(`${sc.length} colpi su 8`); } };
    Ingresso.ascolta = { giu: x => segna(x.quando) }; out('Premi un tasto del piano (o tocca qui sotto) a ogni colpo, dal quinto in poi.'); lett.avvia();
    if (Ingresso.fonte === 'schermo') { const b = document.createElement('button'); b.className = 'grosso'; b.textContent = 'Batti qui'; b.id = 'batti'; b.addEventListener('pointerdown', e => segna(e.timeStamp)); document.getElementById('cal').after(b); }
    const mio = cal; setTimeout(() => {
      if (cal !== mio) return; const b = document.getElementById('batti'); if (b) b.remove(); lett.ferma(); cal = null; if (tras) tras.disabled = false; if (es) collega(); else Ingresso.ascolta = null;
      if (sc.length < 5) { out('Ho sentito troppo pochi colpi. Riprova.'); return; } sc.sort((a, b) => a - b); const m = Math.max(-150, Math.min(400, Math.round(sc[sc.length >> 1]))); P.imp.ritardo[Ingresso.fonte] = m; salva(); out(`Fatto: ritardo di ${m} millesimi, da ora lo correggo.`);
    }, (13.3 * 60 / 80) * 1000);
  }

  /* ---------- comandi ---------- */
  app.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || !app.contains(b)) return; const d = b.dataset; Suono.volume(P.imp.volume); Suono.avvia();
    if (d.vai === 'ingresso') return ingresso(); if (d.vai === 'impostazioni') return impostazioni();
    if ('chiudi' in d) { chiudiVelo(); if (vista.st && es && vista.nome === 'palco' && !(es.lett || es.i > 0 || es.n > 0)) monta(); else if (es) collega(); return aggiornaPiano(); }
    if ('apriMidi' in d) return document.getElementById('midi').click();
    if (d.togli) return velo(`<h2>Togliere questo file?</h2><p>Sparisce dall’app con le sue stelle. Il file originale non viene toccato.</p><div class="riga"><button class="grosso primo" data-chiudi>No, tienilo</button><button class="grosso" data-toglisi="${d.togli}">Sì, togli</button></div>`);
    if (d.toglisi) { FileMidi.togli(d.toglisi); delete P.stelle[d.toglisi]; delete P.bpm[d.toglisi]; salva(); return vai('canzoni', undefined, { sostituisci: true }); }
    if (d.gruppo) return vai('gruppo', d.gruppo);
    if (d.vai) return vai(d.vai);
    if (d.sett) { inSessione = false; return vai('settimana', +d.sett); }
    if (d.indietro) return vai('intro', d.indietro);
    if (d.lez) { const l = trova(d.lez); if (!aperta(l)) { const p = LEZIONI[l.idx - 1]; return velo(`<h2>Ancora chiusa</h2><p>Per aprirla servono 2 stelle in “${p.t}”.</p><div class="riga"><button class="grosso" data-chiudi>Ho capito</button>${aperta(p) ? `<button class="primo grosso" data-lez="${p.id}">Vai lì</button>` : ''}</div>`); } return vai('intro', d.lez); }
    if (d.lezPalco) return vai('palco', { id: d.lezPalco, esempio: !!d.esempio });
    if ('oggi' in d) { const s = sessione(); if (s.finita) P.sessione = null; const x = sessione(); return vaiSegmento(x.iniziata ? x.seg : 0); }
    if (d.seg) return vaiSegmento(+d.seg);
    const s = vista.st;
    if (d.bpm) { s.bpm = Math.max(40, Math.min(140, s.bpm + +d.bpm)); P.bpm[s.l ? s.l.id : 'libera'] = s.bpm; salva(); if (es.conBase) es.base(true); else if (es.lett) es.smetti(); return strumenti(); }
    if (d.mano) { chiudiVelo(); s.mano = d.mano; return monta(); }
    if ('base' in d) { es.base(!es.conBase); return strumenti(); }
    if (d.azione === 'esempio') { if (es.esempio) es.smetti(); else es.ascolta(); return strumenti(); }
    if (d.azione === 'prova') { chiudiVelo(); s.prova = !s.prova; return monta(); }
    if (d.azione === 'metronomo') { P.imp.metronomo = !P.imp.metronomo; salva(); if (es.lett && !(Ingresso.fonte === 'mic' && !P.imp.cuffie)) es.lett.metronomo = P.imp.metronomo; return strumenti(); }
    if (d.azione === 'comincia') return es.parti(false);
    if (d.azione === 'ferma') return es.smetti();
    if (d.azione === 'rifai') { chiudiVelo(); return monta(); }
    if (d.fonte) { if (d.fonte === 'midi') await Ingresso.collegaPiano(); else if (d.fonte === 'mic') await Ingresso.usaMicrofono(); else Ingresso.usaSchermo(); return ingresso(); }
    if ('cal' in d) return calibra();
    if ('schermo' in d) { try { if (document.fullscreenElement) await document.exitFullscreen(); else { await document.documentElement.requestFullscreen(); await screen.orientation.lock('landscape'); } } catch (x) {} return; }
    if ('copia' in d) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(P, null, 1)], { type: 'application/json' })); a.download = `pianoforte-progressi-${data()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return; }
    if ('ripristina' in d) return document.getElementById('copia').click();
    if ('azzera' in d) return velo('<h2>Azzerare tutto?</h2><p>Perdi stelle, tempi e giorni di studio. Non si può annullare.</p><div class="riga"><button class="grosso primo" data-chiudi>No, tieni tutto</button><button class="grosso" data-azzerasi>Sì, azzera</button></div>');
    if ('azzerasi' in d) { const i = P.imp; P = vuoto(); P.imp = i; salva(); return vai('home'); }
  });
  app.addEventListener('input', e => { if (e.target.id === 'volume') { P.imp.volume = e.target.value / 100; Suono.volume(P.imp.volume); salva(); } });
  app.addEventListener('change', async e => {
    const t = e.target; if (t.dataset.imp) { P.imp[t.dataset.imp] = t.checked; salva(); Ingresso.suonaTasti = P.imp.suonaTasti; }
    if (t.id === 'midi' && t.files[0]) { try { const l = await FileMidi.aggiungi(t.files[0]); vai('intro', l.id); } catch (x) { VISTE.canzoni(x.message); } return; }
    if (vista.nome === 'intro' && (t.dataset.traccia !== undefined || t.dataset.pezzo)) {
      const l = trova(vista.arg), n = l.file.battute, mani = l.scelte.mani.slice(); let { da, a } = l.brano;
      if (t.dataset.pezzo) { const v = Math.max(1, Math.min(n, Math.round(+t.value) || 1)); if (t.dataset.pezzo === 'da') { da = v; a = Math.max(a, v); } else { a = v; da = Math.min(da, v); } } else mani[+t.dataset.traccia] = t.value;
      FileMidi.cambia(l.id, { mani, da, a }); return vai('intro', l.id, { storia: false });
    }
    if (t.id === 'copia' && t.files[0]) {
      try { const x = JSON.parse(await t.files[0].text()); if (!x || typeof x.stelle !== 'object' || !Array.isArray(x.giorni)) throw 0;
        const st = {}; for (const l of [...LEZIONI, ...CANZONI, ...FileMidi.tutti]) { const v = x.stelle[l.id]; if (v) st[l.id] = { s: Math.max(0, Math.min(3, v.s | 0)), quando: +v.quando || 0, volte: v.volte | 0 }; }
        const bpm = {}; for (const k in x.bpm || {}) bpm[k] = Math.max(40, Math.min(140, +x.bpm[k] || 60));
        P = Object.assign(vuoto(), { stelle: st, bpm, giorni: x.giorni.filter(g => /^\d{4}-\d\d-\d\d$/.test(g)), imp: P.imp }); salva(); vai('home'); impostazioni('Progressi ripristinati.');
      } catch (x) { impostazioni('Questo file non è una copia dei progressi di questa app.'); }
    }
  });
  /* pedale sullo schermo: si tiene premuto */
  app.addEventListener('pointerdown', e => { if (e.target.closest('.pedale-t')) { e.preventDefault(); Ingresso.toccoPedale(true); } });
  ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, () => { if ($('.pedale-t.on')) Ingresso.toccoPedale(false); }));

  function aggiornaPiano() { app.querySelectorAll('header .piano').forEach(b => { b.outerHTML = statoPiano(); }); }
  Ingresso.cambia = () => { aggiornaPiano(); if (vista.st && es) strumenti(); if ($('.velo .fonte')) ingresso(); else if (/scollegato/.test(Ingresso.errore)) ingresso(); };

  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  vai('home', undefined, { sostituisci: true }); Ingresso.provaDaSolo();
})();
