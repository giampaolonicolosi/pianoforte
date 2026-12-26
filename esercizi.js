/* I quattro tipi di esercizio: Attesa (una nota alla volta), Ritmo (note che scorrono), Lettura, Pedale.
   Ognuno riceve: scena (elemento), l (lezione), opz, fine(risultato), stato(testo dei pulsanti da aggiornare) */
(function (G) {
  'use strict';
  const { nome, nero } = Dati;
  const PASSO = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
  const bianco = m => Math.floor(m / 12) * 7 + PASSO[m % 12];
  const N_PAROLE = ['', 'un', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci'];
  const MANO = { dx: 'Mano destra', sx: 'Mano sinistra' };
  const q = (el, s) => el.querySelector(s);

  /* "Hai suonato Fa. Cerca Mi: è il tasto bianco subito a sinistra." */
  function spiega(suonata, attese) {
    const a = attese.slice().sort((x, y) => Math.abs(x - suonata) - Math.abs(y - suonata))[0];
    const d = a - suonata, lato = d > 0 ? 'destra' : 'sinistra';
    if (d % 12 === 0) return `Hai suonato <b>${nome(suonata)}</b>, ma cerca il <b>${nome(a)}</b> ${Math.abs(d) === 12 ? 'un’ottava' : Math.abs(d) / 12 + ' ottave'} più a ${lato}.`;
    let dove;
    if (Math.abs(d) === 1 && (nero(a) || nero(suonata))) dove = `è il tasto ${nero(a) ? 'nero' : 'bianco'} subito a ${lato}`;
    else { const n = Math.abs(bianco(a) - bianco(suonata)) || 1; dove = nero(a) || nero(suonata) ? `è più a ${lato}` : n === 1 ? `è il tasto bianco subito a ${lato}` : `è ${N_PAROLE[n] || n} tasti bianchi più a ${lato}`; }
    return `Hai suonato <b>${nome(suonata)}</b>. Cerca <b>${nome(a)}</b>: ${dove}.`;
  }
  const stesse = (a, b, fonte) => a === b || (fonte === 'mic' && a % 12 === b % 12);   // dal microfono l'ottava può ingannare

  class Base {
    constructor(o) { Object.assign(this, o); this.vivo = true; }
    giu() {} su() {} pedale() {}
    ferma() { this.vivo = false; this.fermaEsempio(); cancelAnimationFrame(this.raf); }
    fermaEsempio() { if (this.lett) { this.lett.ferma(); this.lett = null; } this.esempio = false; }
    get attese() { return []; }
  }

  /* ================= Attesa: si va avanti solo con la nota giusta ================= */
  class Attesa extends Base {
    constructor(o) {
      super(o); const br = this.br = o.brano;
      const ev = Dati.eventi(br).filter(e => !o.mano || o.mano === 'insieme' || e.mano === o.mano), per = new Map();
      ev.forEach(e => { if (!per.has(e.t)) per.set(e.t, []); per.get(e.t).push(e); });
      this.passi = [...per].sort((a, b) => a[0] - b[0]).map(([t, note]) => ({ t, note }));
      this.totNote = ev.length; this.i = 0; this.errori = 0; this.errQui = 0; this.presi = new Set();
      const rigo = this.rigo = o.spartito || o.nascosto;
      this.scena.innerHTML = `<div class="attesa ${rigo ? 'con-rigo' : ''}">
        ${rigo ? '<div class="spartito"></div>' : ''}
        <div class="chiedi"><div class="mano-qui"></div><div class="testo"><p class="chi"></p><p class="grande" aria-live="polite"></p></div>
        <p class="msg" role="status">${o.avviso || ''}</p></div>
        ${rigo ? '' : '<div class="fila"></div>'}<div class="barra"><i></i></div></div>`;
      this.mostra();
    }
    get attese() { return this.esempio || !this.passi[this.i] ? [] : this.passi[this.i].note.map(e => e.m).filter(m => !this.presi.has(m)); }
    mostra() {
      const p = this.passi[this.i]; if (!p) return;
      const coperto = this.nascosto && !this.esempio && this.errQui < 2, mani = [...new Set(p.note.map(e => e.mano))];
      Tastiera.segna(coperto ? [] : p.note);
      q(this.scena, '.chi').textContent = coperto ? MANO[mani[0]] + ', leggi la nota' : mani.length > 1 ? 'Due mani insieme' : MANO[mani[0]] + (p.note[0].dito ? `, ${p.note.length > 1 ? 'dita' : 'dito'} ${p.note.map(e => e.dito).join(', ')}` : '');
      const g = q(this.scena, '.grande'); g.innerHTML = coperto ? '?' : p.note.map(e => `<span class="${e.mano}">${nome(e.m)}</span>`).join(' ');
      g.classList.toggle('tante', p.note.length > 2);
      q(this.scena, '.mano-qui').innerHTML = coperto ? '' : mani.sort().reverse().map(m => Mano(m, p.note.filter(e => e.mano === m).map(e => e.dito))).join('');
      if (this.rigo) {
        const b = Math.floor(p.t / this.br.battuta), quante = this.br.battuta === 3 ? 4 : 3, da = Math.floor(b / quante) * quante;
        q(this.scena, '.spartito').innerHTML = Pentagramma.brano(this.br, da, quante, p.t, this.br.dx.length && this.br.sx.length ? 1100 : 860);
      } else {
        q(this.scena, '.fila').innerHTML = this.passi.slice(this.i, this.i + 9).map((x, k) => `<div class="${k ? '' : 'ora'}">${x.note.slice().reverse().map(e => `<span class="${e.mano}">${nome(e.m)}${e.dito ? `<b>${e.dito}</b>` : ''}</span>`).join('')}</div>`).join('');
      }
      q(this.scena, '.barra i').style.width = this.i / this.passi.length * 100 + '%';
    }
    msg(s, cls) { const m = q(this.scena, '.msg'); m.className = 'msg ' + (cls || ''); m.innerHTML = s; }
    giu({ m, fonte }) {
      if (this.esempio || !this.passi[this.i]) return;
      const p = this.passi[this.i], e = p.note.find(x => stesse(x.m, m, fonte));
      if (!e) {
        this.errori++; this.errQui++; Tastiera.lampo(m, 'sbagliato');
        this.msg(spiega(m, this.attese.length ? this.attese : p.note.map(x => x.m)), 'no'); if (this.errQui === 2) this.mostra(); return;
      }
      this.presi.add(e.m); Tastiera.lampo(e.m, 'giusto');
      if (p.note.every(x => this.presi.has(x.m))) {
        this.i++; this.errQui = 0; this.presi.clear(); this.msg(p.note.length > 1 ? 'Tutte insieme, bene.' : 'Giusta.', 'si');
        if (this.i >= this.passi.length) {
          if (this.ripeti) { this.i = 0; this.msg('Bene. Ancora una volta, più morbido.', 'si'); this.mostra(); return; }
          q(this.scena, '.barra i').style.width = '100%'; Tastiera.segna([]); setTimeout(() => this.vivo && this.chiudi(), 500); return;
        }
        this.mostra();
      } else this.msg(fonte === 'midi' ? 'Tieni premuto e aggiungi le altre note.' : 'Bene, ora le altre note.', '');
    }
    su({ m, fonte }) { if (fonte === 'midi') this.presi.delete(m); }     // sul piano vero le note di un accordo vanno tenute insieme
    chiudi() {
      const r = this.errori / this.totNote, stelle = this.errori <= 1 || r <= .06 ? 3 : this.errori <= 3 || r <= .22 ? 2 : 1;
      this.fine({ stelle, dati: [['Note giuste', this.totNote], ['Errori', this.errori]],
        consiglio: stelle === 3 ? 'Pulitissimo.' : stelle === 2 ? 'Bene. Un altro giro lento e arrivi a tre.' : 'Rifallo più piano, guardando prima dove va il dito.' });
    }
    ascolta() {
      this.presi.clear(); this.esempio = true; const ev = this.passi.flatMap(p => p.note);
      this.lett = new Suono.Lettore({ bpm: this.br.bpm, battuta: this.br.battuta, durata: Dati.durata(this.br), conta: 0, metronomo: false, voci: [{ eventi: ev, timbro: 'piano' }] });
      const torna = this.i; this.msg('Ascolta e guarda le dita.'); this.lett.avvia();
      const giro = () => {
        if (!this.vivo || !this.esempio) return; const t = this.lett.pos();
        let k = 0; while (k + 1 < this.passi.length && this.passi[k + 1].t <= t) k++;
        if (k !== this.i || t < .1) { this.i = k; this.mostra(); }
        if (t > this.lett.durata + .3) { this.smetti(torna); return; }
        this.raf = requestAnimationFrame(giro);
      };
      this.tornaA = torna; giro();
    }
    smetti() { this.fermaEsempio(); this.i = this.tornaA || 0; this.msg('Ora tocca a te.'); this.mostra(); this.stato(); }
  }

  /* ================= Ritmo: le note scendono verso la tastiera ================= */
  const COL = { fondo: '#240b22', riga: '#4a2145', stanga: '#7d4a74', dx: '#38d6c4', sx: '#ff9461', scuro: '#240b22', chiaro: '#fff6ef', no: '#8b6a85', ok: '#ffffff' };
  class Ritmo extends Base {
    constructor(o) {
      super(o); const br = this.br = o.brano, tutte = Dati.eventi(br);
      const mia = e => o.mano === 'insieme' || !o.mano || e.mano === o.mano;
      this.mie = tutte.filter(mia).map(e => Object.assign({ stato: 0 }, e)); this.altre = tutte.filter(e => !mia(e));
      this.durata = Dati.durata(br);
      this.scena.innerHTML = `<div class="ritmo"><canvas></canvas><div class="colpi">${'<i></i>'.repeat(br.battuta)}</div><p class="giudizio" role="status"></p>
        <div class="via"><button class="primo grosso" data-azione="comincia">Comincia</button><p>${o.avviso || `Quattro colpi e si parte.`}</p></div></div>`;
      if (br.battuta === 3 && !o.avviso) q(this.scena, '.via p').textContent = 'Tre colpi e si parte.';
      this.cv = q(this.scena, 'canvas'); this.g = this.cv.getContext('2d'); this.colpi = [...this.scena.querySelectorAll('.colpi i')];
      this.oss = new ResizeObserver(() => this.misura()); this.oss.observe(this.cv.parentNode); this.misura();
    }
    get attese() { if (!this.lett || this.esempio) return []; const t = this.lett.pos(), v = this.mie.filter(e => !e.stato && Math.abs(e.t - t) < .5); const primo = v[0]; return primo ? v.filter(e => e.t === primo.t).map(e => e.m) : []; }
    misura() {
      const r = this.cv.getBoundingClientRect(), d = Math.min(2, G.devicePixelRatio || 1);
      if (!r.width) return; this.w = r.width; this.h = r.height; this.cv.width = r.width * d; this.cv.height = r.height * d; this.g.setTransform(d, 0, 0, d, 0, 0);
      if (!this.lett) this.disegna(-.35);
    }
    parti(esempio) {
      this.fermaEsempio(); cancelAnimationFrame(this.raf); this.esempio = esempio; this.inCorso = !esempio; this.extra = []; this.presto = 0; this.tasti = new Map();
      this.mie.forEach(e => { e.stato = 0; e.breve = false; });
      const muto = Ingresso.fonte === 'mic' && !this.cuffie && !esempio, tim = this.br.timbri || {};
      const voci = [];
      if (esempio) voci.push({ eventi: this.mie, timbro: 'piano' });
      if (!muto) for (const m of ['dx', 'sx']) { const ev = this.altre.filter(e => e.mano === m); if (ev.length) voci.push({ eventi: ev, timbro: tim[m] || 'piano', forza: .13 }); }
      this.lett = new Suono.Lettore({ bpm: this.bpm(), battuta: this.br.battuta, durata: this.durata, voci, metronomo: this.metronomo() && !muto, batteria: this.batteria && !muto, base: muto ? null : this.br.base });
      const s = this.lett.spb = 60 / this.bpm();
      // finestra di tolleranza: 0,25 s, ma mai più di mezza distanza dalla stessa nota
      const ult = {}; this.mie.forEach(e => { e.fin = .25 / s; if (ult[e.m]) { const d = (e.t - ult[e.m].t) * .48; e.fin = Math.min(e.fin, d); ult[e.m].fin = Math.min(ult[e.m].fin, d); } ult[e.m] = e; });
      q(this.scena, '.via').hidden = true; this.dici(esempio ? 'Ascolta e guarda.' : ''); this.lett.avvia(); this.giro(); this.stato();
    }
    dici(s, cls) { const g = q(this.scena, '.giudizio'); g.className = 'giudizio ' + (cls || ''); g.innerHTML = s; }
    giro() {
      if (!this.vivo || !this.lett) return; const t = this.lett.pos();
      if (this.esempio) this.mie.forEach(e => { if (!e.stato && e.t <= t) e.stato = 1; });
      else for (const e of this.mie) if (!e.stato && t - this.ritardo() / this.lett.spb > e.t + e.fin) { e.stato = -1; this.dici(`Mancata: <b>${nome(e.m)}</b>`, 'no'); }
      this.disegna(t);
      if (t > this.durata + .6) { const es = this.esempio; this.fermaEsempio(); Tastiera.segna([]); if (es) this.riposo(); else { this.inCorso = false; this.chiudi(); } this.stato(); return; }
      this.raf = requestAnimationFrame(() => this.giro());
    }
    riposo() { this.fermaEsempio(); cancelAnimationFrame(this.raf); this.inCorso = false; this.mie.forEach(e => { e.stato = 0; }); q(this.scena, '.via').hidden = false; this.dici(''); this.colpi.forEach(c => c.classList.remove('on')); Tastiera.segna([]); this.disegna(-.35); }
    ascolta() { this.parti(true); }
    smetti() { this.riposo(); this.stato(); }
    giu({ m, quando, fonte }) {
      if (!this.lett || this.esempio) return;
      const s = this.lett.spb, t = this.lett.pos(quando) - this.ritardo() / s;
      let best = null; for (const e of this.mie) if (!e.stato && stesse(e.m, m, fonte) && Math.abs(e.t - t) <= e.fin && (!best || Math.abs(e.t - t) < Math.abs(best.t - t))) best = e;
      if (best) {
        const d = (t - best.t) * s, perf = Math.abs(d) <= .1; best.stato = perf ? 2 : 1; best.colpita = performance.now(); this.tasti.set(m, best); Tastiera.lampo(best.m, 'giusto');
        this.dici(perf ? 'Perfetto' : d < 0 ? 'Un po’ presto' : 'Un po’ tardi', perf ? 'si' : '');
      } else if (t > -.6 && t < this.durata) {
        // stessa nota fuori tempo, oppure nota sbagliata?
        const fuori = this.mie.find(e => !e.stato && stesse(e.m, m, fonte) && Math.abs(e.t - t) < .75), vicina = this.mie.filter(e => !e.stato && Math.abs(e.t - t) < 1).sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0];
        this.extra.push(m); Tastiera.lampo(m, 'sbagliato');
        this.dici(fuori ? `<b>${nome(m)}</b> giusto, ma ${fuori.t > t ? 'troppo presto' : 'troppo tardi'}` : `Hai suonato <b>${nome(m)}</b>${vicina ? `, cercavo <b>${nome(vicina.m)}</b>` : ': qui non serve'}`, 'no');
      }
    }
    su({ m, fonte }) {
      const e = this.tasti && this.tasti.get(m); if (!e || !this.lett) return; this.tasti.delete(m);
      if (fonte !== 'mic' && e.d >= 2 && this.lett.pos() - e.t < e.d * .6) this.presto++;
    }
    disegna(t) {
      const { g, w, h } = this; if (!w) return; const visti = this.br.battuta === 3 ? 4.2 : 4.6, k = h / visti, y = b => h - (b - t) * k;
      g.fillStyle = COL.fondo; g.fillRect(0, 0, w, h);
      for (let b = Math.floor(t); b < t + visti + 1; b++) {
        if (b > this.durata) break; const st = ((b % this.br.battuta) + this.br.battuta) % this.br.battuta === 0;
        g.fillStyle = st ? COL.stanga : COL.riga; g.fillRect(0, y(b) - (st ? 1.5 : .5), w, st ? 3 : 1);
      }
      const segna = [];
      const una = (e, mia) => {
        const p = Tastiera.tasti.get(e.m); if (!p || e.t > t + visti || e.t + e.d < t) return;
        const lw = Math.max(26, Math.min(p.w * w * (nero(e.m) ? 1.05 : .86), 92)), x = p.x * w - lw / 2, y1 = Math.min(h, y(e.t)), y0 = y(e.t + e.d) + 5, hh = Math.max(4, y1 - y0);
        g.globalAlpha = mia ? (e.stato < 0 ? .35 : 1) : .28; g.fillStyle = e.stato < 0 ? COL.no : e.stato === 2 && !this.esempio ? COL.ok : COL[e.mano];
        g.beginPath(); g.roundRect(x, y0, lw, hh, Math.min(12, hh / 2)); g.fill();
        if (mia && !e.dito) { if (hh > 15 && e.t > t - .1) { g.fillStyle = COL.scuro; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${lw < 40 ? 13 : 17}px system-ui, sans-serif`; g.fillText(nome(e.m), p.x * w, y1 - Math.min(14, hh / 2)); } }
        else if (mia && hh > 26 && e.t > t - .1) {
          const r = Math.min(17, lw / 2 - 3), cy = y1 - r - 6, stretto = lw < 40; g.fillStyle = COL.scuro; g.beginPath(); g.arc(p.x * w, cy, r, 0, 7); g.fill();
          g.fillStyle = COL.chiaro; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${Math.round(r * 1.2)}px system-ui, sans-serif`; g.fillText(e.dito, p.x * w, cy + 1);
          if (cy - r - 12 > y0 + 8) { g.fillStyle = COL.scuro; g.font = `700 ${stretto ? 13 : 17}px system-ui, sans-serif`; g.fillText(nome(e.m), p.x * w, cy - r - 11); }
        } else if (mia && hh > 13 && e.t > t - .1) { g.fillStyle = COL.scuro; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 16px system-ui, sans-serif'; g.fillText(e.dito, p.x * w, (y0 + y1) / 2 + 1); }
        g.globalAlpha = 1;
        if (mia && e.t <= t + .04 && e.t + e.d > t + .08) segna.push(e); else if (mia && e.t > t && e.t <= t + .9 && !segna.some(s => s.m === e.m)) segna.push(Object.assign({}, e, { tenue: true }));
      };
      this.altre.forEach(e => una(e, false)); this.mie.forEach(e => una(e, true));
      g.fillStyle = COL.chiaro; g.fillRect(0, h - 4, w, 4);
      Tastiera.segna(segna);
      const c = this.lett && t < this.durata ? ((Math.floor(t) % this.br.battuta) + this.br.battuta) % this.br.battuta : -1; this.colpi.forEach((e, i) => e.classList.toggle('on', i === c));
      if (this.lett && t < 0 && !this.esempio) this.dici(String(Math.floor(t) + this.br.battuta + 1), 'conta'); else if (this.lett && t >= 0 && this.scena.querySelector('.giudizio.conta')) this.dici('');
    }
    chiudi() {
      const n = this.mie.length, perf = this.mie.filter(e => e.stato === 2).length, ok = this.mie.filter(e => e.stato === 1).length, manc = n - perf - ok;
      if (!perf && !ok) { this.riposo(); this.fine({ stelle: 0, dati: [], consiglio: 'Non ho sentito nessuna nota a tempo. Controlla in alto se il piano è collegato, poi riprova.' }); return; }
      const punti = Math.max(0, (perf + ok * .75 - this.extra.length * .25) / n), piano = this.bpm() < this.bpmGiusto;
      let stelle = punti >= .85 ? 3 : punti >= .6 ? 2 : 1; const frenata = stelle === 3 && piano; if (frenata) stelle = 2;
      const c = frenata ? `Precisione da tre stelle. Per la terza, suona a ${this.bpmGiusto}.` : this.presto > 2 ? 'Le note lunghe le lasci troppo presto: tienile fino in fondo.' : stelle === 3 ? 'A tempo dall’inizio alla fine.' : stelle === 2 ? 'Ci sei quasi. Conta a voce mentre suoni.' : 'Abbassa il metronomo di 10 e riprova, oppure fai un giro senza tempo.';
      this.fine({ stelle, dati: [['Perfette', perf], ['Quasi a tempo', ok], ['Mancate', manc], ['In più', this.extra.length]], consiglio: c });
    }
    ferma() { super.ferma(); this.oss.disconnect(); }
  }

  /* ================= Lettura: vedi la nota, premi il tasto ================= */
  class Lettura extends Base {
    constructor(o) {
      super(o); const j = this.j = o.l.gioco; this.n = 0; this.errori = 0; this.lista = [];
      let prima = null;
      while (this.lista.length < j.quante) {
        const c = j.chiavi[Math.floor(Math.random() * j.chiavi.length)], [a, b] = j[c]; const m = a + Math.floor(Math.random() * (b - a + 1));
        if (nero(m) || prima === c + m) continue; prima = c + m; this.lista.push([m, c]);
      }
      this.scena.innerHTML = '<div class="lettura"><div class="carta"></div><div class="dire"><p class="chi"></p><p class="grande" aria-live="polite"></p><p class="msg" role="status">Premi il tasto della nota che vedi.</p></div></div>';
      this.mostra();
    }
    get attese() { return this.esempio || this.n >= this.lista.length ? [] : [this.lista[this.n][0]]; }
    mostra(svela) {
      const [m, c] = this.lista[this.n], mano = c === 'sol' ? 'dx' : 'sx';
      q(this.scena, '.carta').innerHTML = Pentagramma.nota(m, c);
      q(this.scena, '.chi').textContent = this.esempio ? 'Esempio' : `Nota ${this.n + 1} di ${this.lista.length}`;
      const g = q(this.scena, '.grande'); g.innerHTML = svela ? `<span class="${mano}">${nome(m)}</span>` : '?'; Tastiera.segna(svela ? [{ m, mano, dito: '' }] : []);
    }
    msg(s, cls) { const m = q(this.scena, '.msg'); m.className = 'msg ' + (cls || ''); m.innerHTML = s; }
    giu({ m, fonte }) {
      if (this.esempio || this.pausa || this.n >= this.lista.length) return; const [a] = this.lista[this.n];
      if (!stesse(a, m, fonte)) { this.errori++; this.qui = (this.qui || 0) + 1; Tastiera.lampo(m, 'sbagliato'); this.msg(spiega(m, [a]), 'no'); if (this.qui >= 2) this.mostra(true); return; }
      Tastiera.lampo(a, 'giusto'); this.qui = 0; this.mostra(true); this.msg(`Sì, è <b>${nome(a)}</b>.`, 'si'); this.pausa = true;
      setTimeout(() => { this.pausa = false; if (!this.vivo) return; this.n++; if (this.n >= this.lista.length) { Tastiera.segna([]); this.chiudi(); } else this.mostra(); }, 550);
    }
    chiudi() {
      const r = this.errori / this.lista.length, stelle = r <= .1 ? 3 : r <= .34 ? 2 : 1;
      this.fine({ stelle, dati: [['Note lette', this.lista.length], ['Errori', this.errori]], consiglio: stelle === 3 ? 'Leggi già bene.' : 'Parti dalla riga di riferimento della chiave e conta da lì.' });
    }
    ascolta() {
      this.esempio = true; const vera = [this.lista, this.n]; this.vera = vera; const c = this.j.chiavi; let i = 0;
      const demo = c.flatMap(k => k === 'sol' ? [[60, k], [64, k], [67, k]] : [[48, k], [53, k], [55, k]]); this.lista = demo; this.n = 0;
      const un = () => { if (!this.vivo || !this.esempio) return; if (i >= demo.length) { this.smetti(); return; } this.n = i++; this.mostra(true); this.msg('Vedi la nota, senti il suono, guarda il tasto.'); Suono.colpo(demo[this.n][0], 1); this.timer = setTimeout(un, 1500); }; un();
    }
    smetti() { clearTimeout(this.timer); this.esempio = false; [this.lista, this.n] = this.vera; this.msg('Ora tocca a te.'); this.mostra(); this.stato(); }
    ferma() { clearTimeout(this.timer); super.ferma(); }
  }

  /* ================= Pedale: accordo, pedale, lascia i tasti ================= */
  class Pedale extends Base {
    constructor(o) {
      super(o); const per = new Map(); Dati.eventi(o.brano).forEach(e => { if (!per.has(e.t)) per.set(e.t, []); per.get(e.t).push(e); });
      this.passi = [...per.values()]; this.nomi = ['Do', 'Sol', 'La minore', 'Fa', 'Do', 'Sol', 'Fa', 'Do']; this.i = 0; this.fase = 0; this.errori = 0; this.tenuti = new Set(); this.presi = new Set(); this.giuPed = false;
      this.scena.innerHTML = `<div class="ped"><div><p class="chi"></p><p class="grande"></p></div><ol><li>Suona l’accordo</li><li>Premi il pedale</li><li>Lascia i tasti</li></ol><p class="msg" role="status">Il pedale di destra tiene il suono.</p></div>`;
      this.mostra();
    }
    get attese() { return this.fase === 0 && !this.esempio && this.passi[this.i] ? this.passi[this.i].map(e => e.m) : []; }
    mostra() {
      const p = this.passi[this.i]; if (!p) return; Tastiera.segna(this.fase < 2 ? p : []);
      q(this.scena, '.chi').textContent = `Accordo ${this.i + 1} di ${this.passi.length}`; q(this.scena, '.grande').innerHTML = `<span class="sx">${this.nomi[this.i]}</span>`;
      const li = [...this.scena.querySelectorAll('li')]; li.forEach((e, k) => { e.className = k === this.fase ? 'ora' : k < this.fase ? 'fatto' : ''; }); li[1].textContent = this.i ? 'Pedale: su e di nuovo giù' : 'Premi il pedale';
    }
    msg(s, cls) { const m = q(this.scena, '.msg'); m.className = 'msg ' + (cls || ''); m.innerHTML = s; }
    giu({ m, fonte }) {
      if (this.esempio) return; this.tenuti.add(m); if (this.fase !== 0) return; const p = this.passi[this.i]; if (!p) return;
      const e = p.find(x => stesse(x.m, m, fonte)); if (!e) { this.errori++; Tastiera.lampo(m, 'sbagliato'); this.msg(spiega(m, p.map(x => x.m)), 'no'); return; }
      this.presi.add(e.m); Tastiera.lampo(e.m, 'giusto');
      if (p.every(x => this.presi.has(x.m))) { this.fase = 1; this.msg(this.i ? 'Adesso cambia il pedale: su e subito giù.' : 'Adesso il pedale, tenendo i tasti.', 'si'); this.mostra(); }
    }
    su({ m, fonte }) { this.tenuti.delete(m); if (fonte === 'midi' && this.fase === 0) this.presi.delete(m); this.lasciati(); }
    pedale(p) {
      if (this.esempio) return; this.giuPed = p;
      if (p && this.fase === 1) { this.fase = 2; this.msg('Tieni il pedale e lascia i tasti: il suono resta.', 'si'); this.mostra(); this.lasciati(); }
      else if (!p && (this.fase === 2 || (this.fase === 0 && this.i > 0))) { this.errori++; this.msg('Il pedale si è alzato troppo presto. Tienilo giù finché non hai suonato il nuovo accordo.', 'no'); if (this.fase === 2) { this.fase = 1; this.mostra(); } }
    }
    lasciati() {
      if (this.fase !== 2 || !this.giuPed || (this.tenuti.size && Ingresso.fonte !== 'mic')) return;
      this.i++; this.fase = 0; this.presi.clear(); this.tenuti.clear(); if (this.i >= this.passi.length) { Tastiera.segna([]); setTimeout(() => this.vivo && this.chiudi(), 700); return; }
      this.msg('Il suono resta. Prepara la mano sul prossimo accordo.', 'si'); this.mostra();
    }
    chiudi() { const e = this.errori, stelle = e <= 1 ? 3 : e <= 5 ? 2 : 1; this.fine({ stelle, dati: [['Accordi', this.passi.length], ['Errori', e]], consiglio: stelle === 3 ? 'Cambi puliti, senza buchi.' : 'Ricorda l’ordine: prima le mani, poi il piede.' }); }
    ascolta() {
      this.vero = [this.i, this.fase]; this.esempio = true; const ev = this.passi.flat().map(e => Object.assign({}, e, { d: 4.3 }));
      this.lett = new Suono.Lettore({ bpm: 66, durata: this.passi.length * 4, conta: 0, metronomo: false, voci: [{ eventi: ev, timbro: 'piano' }] }); this.lett.avvia(); this.msg('Guarda l’ordine: tasti, pedale, lascia.');
      const giro = () => { if (!this.vivo || !this.esempio) return; const t = this.lett.pos(); if (t > this.lett.durata) { this.smetti(); return; }
        const i = Math.max(0, Math.floor(t / 4)), r = t - i * 4, f = r < .7 ? 0 : r < 2 ? 1 : 2; if (i !== this.i || f !== this.fase) { this.i = i; this.fase = f; this.mostra(); } this.raf = requestAnimationFrame(giro); };
      this.i = -1; giro();
    }
    smetti() { this.fermaEsempio(); [this.i, this.fase] = this.vero; this.msg('Ora tocca a te.'); this.mostra(); this.stato(); }
  }

  /* ================= Suonata libera ================= */
  const ACC = { '0,4,7': '', '0,3,7': ' minore', '0,3,6': ' diminuito', '0,4,7,10': ' settima', '0,4,7,11': ' settima maggiore', '0,3,7,10': ' minore settima' };
  class Libera extends Base {
    constructor(o) {
      super(o); this.tenuti = new Set(); this.storia = []; this.scena.innerHTML = '<div class="libera"><p class="chi">Suona quello che vuoi</p><p class="grande">♪</p><p class="msg">Tasti bianchi, piano e forte, acuti e gravi. Con la base accesa prova le note della posizione di Do.</p><div class="giro"></div></div>';
    }
    giu({ m, fonte }) {
      if (fonte === 'mic') this.tenuti.clear(); this.tenuti.add(m); Tastiera.premi(m, true); this.vedi();
    }
    su({ m }) { this.tenuti.delete(m); Tastiera.premi(m, false); }
    vedi() {
      const v = [...this.tenuti].sort((a, b) => a - b), cl = [...new Set(v.map(m => m % 12))]; let t = v.map(nome).join(' '), a = '';
      if (cl.length >= 3) for (const r of cl) { const k = cl.map(x => (x - r + 12) % 12).sort((x, y) => x - y).join(); if (k in ACC) { a = nome(r) + ACC[k]; break; } }
      const g = q(this.scena, '.grande'); g.textContent = t; g.classList.toggle('tante', v.length > 2); q(this.scena, '.chi').textContent = a ? 'Accordo di ' + a : 'Stai suonando';
    }
    base(si) {
      this.fermaEsempio(); cancelAnimationFrame(this.raf); const el = q(this.scena, '.giro'); el.innerHTML = ''; this.conBase = si; if (!si) return;
      const muto = Ingresso.fonte === 'mic' && !this.cuffie; el.innerHTML = ['Do', 'Sol', 'La minore', 'Fa'].map(x => `<span>${x}</span>`).join('');
      if (muto) { q(this.scena, '.msg').textContent = 'Con il microfono la base coprirebbe il piano: usa le cuffie e attiva l’opzione nelle impostazioni.'; }
      this.lett = new Suono.Lettore({ bpm: this.bpm(), durata: 16, metronomo: false, batteria: !muto, base: muto ? null : ['C', 'G', 'Am', 'F'], giro: true }); this.lett.avvia();
      const giro = () => { if (!this.vivo || !this.lett) return; const t = this.lett.pos(), k = t < 0 ? -1 : Math.floor(t / 4) % 4; [...el.children].forEach((e, i) => e.classList.toggle('on', i === k)); this.raf = requestAnimationFrame(giro); }; giro();
    }
  }
  G.Esercizi = { Attesa, Ritmo, Lettura, Pedale, Libera, spiega };
})(window);
