/* Tastiera sullo schermo, pentagramma, mani e figure delle lezioni. */
(function (G) {
  'use strict';
  const { nome, nero } = Dati;

  /* ---------- tastiera ---------- */
  const T = { el: null, tasti: new Map(), da: 48, a: 72 };
  T.crea = function (el, da, a, nomi) {
    while (nero(da)) da--; while (nero(a)) a++;
    Object.assign(T, { el, da, a }); T.tasti.clear(); el.innerHTML = '';
    const bianchi = []; for (let m = da; m <= a; m++) if (!nero(m)) bianchi.push(m);
    const w = 100 / bianchi.length; let i = 0;
    for (let m = da; m <= a; m++) {
      const k = document.createElement('div'); k.className = 'tasto ' + (nero(m) ? 'nero' : 'bianco'); k.dataset.m = m;
      const x = nero(m) ? i * w - w * .31 : i * w, l = nero(m) ? w * .62 : w; if (!nero(m)) i++;
      k.style.left = x + '%'; k.style.width = l + '%';
      k.innerHTML = '<b class="dito"></b>' + (nero(m) ? '' : `<span class="nome">${nomi ? nome(m) : ''}</span>`) + (m === 60 ? '<i class="centrale"></i>' : '');
      el.appendChild(k); T.tasti.set(m, { k, x: (x + l / 2) / 100, w: l / 100 });
    }
    el.style.setProperty('--n', bianchi.length);
  };
  T.segna = function (lista) {                        // [{m, dito, mano, tenue}]
    const per = new Map(lista.map(x => [x.m, x]));
    for (const [m, { k }] of T.tasti) {
      const s = per.get(m); const cls = s ? `${s.mano}${s.tenue ? ' tenue' : ''}` : '';
      if (k._s === cls + (s ? s.dito : '')) continue;
      k._s = cls + (s ? s.dito : ''); k.classList.remove('dx', 'sx', 'tenue'); if (cls) k.classList.add(...cls.split(' '));
      k.firstChild.textContent = s ? s.dito || '' : '';
    }
  };
  T.premi = (m, si) => { const x = T.tasti.get(m); if (x) x.k.classList.toggle('giu', si); };
  T.lampo = (m, cls) => { const x = T.tasti.get(m); if (!x) return; x.k.classList.remove('giusto', 'sbagliato'); void x.k.offsetWidth; x.k.classList.add(cls); setTimeout(() => x.k.classList.remove(cls), 450); };
  /* tocchi: un dito per tasto, si può anche scivolare */
  T.tocchi = function (el, manda) {
    const dita = new Map();
    const sotto = e => { const x = document.elementFromPoint(e.clientX, e.clientY), k = x && x.closest('.tasto'); return k && el.contains(k) ? +k.dataset.m : null; };
    const lascia = id => { const m = dita.get(id); if (m === undefined) return; dita.delete(id); if (m !== null && ![...dita.values()].includes(m)) { manda(m, false); T.premi(m, false); } };
    el.addEventListener('pointerdown', e => {
      e.preventDefault(); try { e.target.releasePointerCapture(e.pointerId); } catch (x) {}
      const m = sotto(e); dita.set(e.pointerId, m); if (m !== null) { T.premi(m, true); manda(m, true); }
    });
    el.addEventListener('pointermove', e => { if (!dita.has(e.pointerId)) return; const m = sotto(e); if (m === dita.get(e.pointerId)) return; lascia(e.pointerId); dita.set(e.pointerId, m); if (m !== null) { T.premi(m, true); manda(m, true); } });
    ['pointerup', 'pointercancel'].forEach(n => G.addEventListener(n, e => lascia(e.pointerId)));
    el.addEventListener('contextmenu', e => e.preventDefault());
  };
  G.Tastiera = T;

  /* ---------- pentagramma ---------- */
  const PASSO = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
  const dia = m => Math.floor(m / 12) * 7 + PASSO[m % 12];
  const BASE = { sol: dia(64), fa: dia(43) };           // riga più bassa: Mi, Sol
  const CHIAVE = {
    sol: '<path d="M-2 4C-8 1-5-8 2-8 12-8 13 9 1 10-13 10-15-6-6-14 1-21 8-27 6-37 4-44-2-42-3-33-3-26 2 4 4 18 5 27-6 28-7 21" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="-5" cy="21" r="2.8" fill="currentColor"/>',
    fa: '<path d="M-8 0C-9-12 9-13 9 1 9 12 0 18-10 22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="-5.500" cy="0" r="3.4" fill="currentColor"/><circle cx="15" cy="-5" r="1.9" fill="currentColor"/><circle cx="15" cy="5" r="1.9" fill="currentColor"/>'
  };
  const righe = (x0, x1, y) => [0, 1, 2, 3, 4].map(i => `<line x1="${x0}" x2="${x1}" y1="${y - i * 10}" y2="${y - i * 10}"/>`).join('');
  function chiave(c, x, y) { return `<g transform="translate(${x} ${y - (c === 'sol' ? 10 : 30)})">${CHIAVE[c]}</g>`; }
  /* note insieme: stesso gambo. y = riga più bassa del rigo */
  function figura(note, d, c, x, y, cls, dita) {
    const ys = note.map(m => y - (dia(m) - BASE[c]) * 5), alto = Math.min(...ys), basso = Math.max(...ys);
    let s = '';
    for (let q = y + 10; q <= basso + .1; q += 10) s += `<line class="taglio" x1="${x - 11}" x2="${x + 11}" y1="${q}" y2="${q}"/>`;
    for (let q = y - 50; q >= alto - .1; q -= 10) s += `<line class="taglio" x1="${x - 11}" x2="${x + 11}" y1="${q}" y2="${q}"/>`;
    ys.forEach((q, i) => {
      s += `<ellipse cx="${x}" cy="${q}" rx="${d >= 4 ? 7.4 : 6.2}" ry="4.6" ${d >= 4 ? '' : `transform="rotate(-20 ${x} ${q})"`} class="${d >= 2 ? 'vuota' : 'piena'}"/>`;
      if (d === 1.5 || d === 3) s += `<circle cx="${x + 11}" cy="${q - (Math.round((y - q) / 5) % 2 === 0 ? 4 : 0)}" r="2" class="piena"/>`;
      if (nero(note[i]) && cls.includes('alterata')) s += `<text x="${x - 20}" y="${q + 6}" font-size="18" class="piena">♯</text>`;
    });
    if (d < 4) {
      const su = (alto + basso) / 2 > y - 20, gx = su ? x + 5.6 : x - 5.6, g1 = su ? basso : alto, g2 = su ? alto - 32 : basso + 32;
      s += `<line class="gambo" x1="${gx}" x2="${gx}" y1="${g1}" y2="${g2}"/>`;
      if (d < 1) s += `<path class="coda" d="M${gx} ${g2}c1 ${su ? 9 : -9} 10 ${su ? 9 : -9} 7 ${su ? 21 : -21}"/>`;
    }
    if (dita) s += `<text class="ditaS" x="${x}" y="${c === 'sol' ? y - 62 : y + 32}">${dita.join(' ')}</text>`;
    return `<g class="figura ${cls}">${s}</g>`;
  }
  function pausa(d, x, y, cls) {
    if (d >= 4) return `<rect class="figura piena ${cls}" x="${x - 7}" y="${y - 30}" width="14" height="5"/>`;
    if (d >= 2) return `<rect class="figura piena ${cls}" x="${x - 7}" y="${y - 25}" width="14" height="5"/>`;
    return `<path class="figura coda ${cls}" stroke-width="3" d="M${x - 3} ${y - 32}l6 8c-6 5-4 7 2 13-8-3-9 3-4 8"/>`;
  }
  const P = {};
  /* una sola nota, per il gioco di lettura */
  P.nota = (m, c) => `<svg class="rigo" viewBox="0 0 230 130" role="img" aria-label="Nota sul pentagramma"><g class="righe">${righe(10, 220, 85)}</g><g class="chiave">${chiave(c, 34, 85)}</g>${figura([m], 1, c, 140, 85, c === 'sol' ? 'dx' : 'sx')}</svg>`;
  /* finestra di battute di un brano, con la posizione t evidenziata */
  P.brano = function (br, daBatt, quante, t, largh) {
    const due = br.dx.length && br.sx.length, W = largh || 1100, y1 = 78, y2 = due ? 158 : 78, H = due ? 205 : 128;
    const righi = []; if (br.dx.length) righi.push(['dx', 'sol', y1]); if (br.sx.length) righi.push(['sx', 'fa', y2]);
    const x0 = br.diesis ? 82 : 64, bw = (W - x0 - 10) / quante, tot = Math.max(br.dx.length, br.sx.length);
    let s = '';
    for (const [mano, c, y] of righi) {
      s += `<g class="righe">${righe(8, W - 8, y)}</g><g class="chiave">${chiave(c, 30, y)}${br.diesis ? `<text x="50" y="${y - (c === 'sol' ? 40 : 30) + 6}" font-size="20" fill="currentColor">♯</text>` : ''}</g>`;
      for (let b = daBatt; b < Math.min(tot, daBatt + quante); b++) {
        const bx = x0 + (b - daBatt) * bw; let q = 0;
        for (const k of Dati.leggiBattuta(br[mano][b])) {
          const x = bx + 20 + (q / br.battuta) * (bw - 24), ora = Math.abs(b * br.battuta + q - t) < .01, fatto = b * br.battuta + q < t - .01;
          const cls = `${mano} ${ora ? 'ora' : ''} ${fatto ? 'fatto' : ''}`;
          s += k.pausa ? pausa(k.d, k.d >= 4 ? bx + bw / 2 : x, y, 'zitta') : figura(k.note, k.d, c, x, y, cls + (br.diesis ? '' : ' alterata'), P.dita ? k.dita : null);
          q += k.d;
        }
      }
    }
    const su = righi[0][2] - 40, giu = righi[righi.length - 1][2];
    for (let b = 1; b <= quante; b++) if (daBatt + b <= tot) s += `<line class="stanga" x1="${x0 + b * bw}" x2="${x0 + b * bw}" y1="${su}" y2="${giu}"/>`;
    return `<svg class="rigo brano" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Spartito">${s}</svg>`;
  };
  G.Pentagramma = P;

  /* ---------- mani ---------- */
  const DITA = [[8, 104, 25, 62, -38], [44, 30, 23, 92, -8], [72, 14, 24, 104, 0], [101, 26, 23, 94, 7], [129, 54, 20, 74, 15]];
  function mano(quale, attive) {
    attive = attive || [];
    const d = DITA.map(([x, y, w, h, r], i) => {
      const cx = x + w / 2, on = attive.includes(i + 1), rad = r * Math.PI / 180;
      const px = cx + Math.sin(rad) * (h - 16), py = y + h - Math.cos(rad) * (h - 16);
      const tx = quale === 'sx' ? 170 - px : px;
      return [`<rect x="${x}" y="${y}" width="${w}" height="${h + 20}" rx="${w / 2}" transform="rotate(${r} ${cx} ${y + h})" class="${on ? 'on' : ''}"/>`,
        `<circle cx="${tx}" cy="${py}" r="10.500" class="${on ? 'on' : ''}"/><text x="${tx}" y="${py + 5.5}" class="${on ? 'on' : ''}">${i + 1}</text>`];
    });
    return `<svg class="mano ${quale}" viewBox="-30 0 230 200" role="img" aria-label="Mano ${quale === 'dx' ? 'destra' : 'sinistra'}"><g ${quale === 'sx' ? 'transform="translate(170 0) scale(-1 1)"' : ''}>${d.map(x => x[0]).join('')}<path d="M42 118C60 104 128 104 146 120 152 150 140 176 128 198L62 198C52 180 34 160 42 118Z"/></g>${d.map(x => x[1]).join('')}</svg>`;
  }
  G.Mano = mano;

  /* ---------- figure delle lezioni ---------- */
  const etich = (x, y, s, a) => `<text x="${x}" y="${y}" text-anchor="${a || 'start'}">${s}</text>`;
  const Fig = {
    dx: l => mano('dx', dita(l, 'dx')), sx: l => mano('sx', dita(l, 'sx')),
    mani: l => `<div class="coppia">${mano('sx', dita(l, 'sx'))}${mano('dx', dita(l, 'dx'))}</div>`,
    seduta: () => `<svg class="fig" viewBox="-60 0 480 300"><rect x="-60" y="276" width="480" height="4" class="f-terra"/>
      <rect x="262" y="150" width="140" height="22" rx="4" class="f-piano"/><rect x="262" y="142" width="86" height="9" rx="2" class="f-tasti"/><rect x="352" y="96" width="50" height="56" rx="4" class="f-piano"/><rect x="282" y="172" width="12" height="104" class="f-piano"/><rect x="380" y="172" width="12" height="104" class="f-piano"/>
      <rect x="78" y="196" width="96" height="16" rx="6" class="f-sgab"/><rect x="92" y="212" width="9" height="64" class="f-sgab"/><rect x="152" y="212" width="9" height="64" class="f-sgab"/>
      <path d="M142 186L148 96" class="f-corpo" stroke-width="42"/><circle cx="154" cy="46" r="25" class="f-pelle"/>
      <path d="M146 188L232 192 236 262" class="f-gamba" stroke-width="27"/><path d="M230 266L262 268" class="f-scarpa" stroke-width="15"/>
      <path d="M150 92L166 142 268 137" class="f-manica" stroke-width="17"/><path d="M262 137Q284 126 292 141" class="f-mano" stroke-width="11"/>
      <path d="M112 74L112 190" class="f-guida"/><path d="M166 142L262 142" class="f-guida"/>
      ${etich(100, 124, 'Schiena', 'end')}${etich(100, 144, 'dritta', 'end')}${etich(196, 98, 'Gomito e polso')}${etich(196, 118, 'alla pari dei tasti')}${etich(70, 236, 'Metà davanti', 'end')}${etich(70, 254, 'dello sgabello', 'end')}</svg>`,
    valori: l => { const r = [['Semibreve', 4], ['Minima', 2], ['Semiminima', 1]]; if (l.sett >= 7) r.push(['Croma', .5]);
      if (+l.id >= 8.2) r.splice(3, 0, ['Semiminima col punto', 1.5]);
      return `<div class="valori">${r.map(([n, d]) => `<div><svg viewBox="0 0 44 56"><g class="chiaro">${figura([67], d, 'sol', 18, 55, '')}</g></svg><span>${n}</span><i style="width:${d * 25}%"></i><em>${d === .5 ? 'mezzo tempo' : d === 1.5 ? 'un tempo e mezzo' : d === 1 ? '1 tempo' : d + ' tempi'}</em></div>`).join('')}</div>`; },
    sol: () => rigoNomi('sol', [60, 62, 64, 65, 67]), fa: () => rigoNomi('fa', [48, 50, 52, 53, 55]),
    pentagramma: () => rigoNomi('sol', [60, 62, 64, 65, 67, 69, 71, 72]) + rigoNomi('fa', [48, 50, 52, 53, 55, 57, 59, 60]),
    pollice: () => `<div class="passaggio">${[['Do', 1], ['Re', 2], ['Mi', 3], ['Fa', 1], ['Sol', 2], ['La', 3], ['Si', 4], ['Do', 5]].map(([n, d], i) => `<div class="${i === 3 ? 'qui' : ''}"><b>${d}</b><span>${n}</span></div>`).join('')}<p>Sul Fa il pollice passa sotto il 3</p></div>`,
    pedale: () => `<svg class="fig" viewBox="0 0 420 240"><text x="10" y="34">Tasti</text><text x="10" y="134">Pedale</text>
      ${[0, 1, 2].map(i => `<rect x="${90 + i * 108}" y="16" width="84" height="30" rx="6" class="f-tastiSx"/><text x="${132 + i * 108}" y="37" text-anchor="middle" class="scuro">${['Do', 'Sol', 'La min'][i]}</text>`).join('')}
      <path d="M90 112H100V140H198V112H208V140H306V112H316V140H410" class="f-ped"/>
      ${[198, 306].map(x => `<path d="M${x} 54V104" class="f-guida"/>`).join('')}
      <text x="10" y="190">Accordo nuovo, poi subito: pedale su e di nuovo giù.</text><text x="10" y="214">Il suono non si interrompe mai.</text></svg>`
  };
  function dita(l, mano) { return l.brano ? [...new Set(Dati.eventi(l.brano).filter(e => e.mano === mano).map(e => e.dito))] : []; }
  function rigoNomi(c, note) {
    const W = 60 + note.length * 46;
    return `<svg class="rigo nomi" viewBox="0 0 ${W} 132"><g class="righe">${righe(8, W - 8, 80)}</g><g class="chiave">${chiave(c, 32, 80)}</g>${note.map((m, i) => figura([m], 1, c, 78 + i * 45, 80, c === 'sol' ? 'dx' : 'sx') + `<text x="${78 + i * 45}" y="126" text-anchor="middle">${nome(m)}</text>`).join('')}</svg>`;
  }
  G.Figure = Fig;
})(window);
