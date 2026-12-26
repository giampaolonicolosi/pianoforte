/* Brani, esercizi e percorso di 12 settimane.
   Solo dati e funzioni pure: lo stesso file lo usa l'app e lo controlla controlli/controlla-brani.js.

   Come si scrive una battuta: "E4(3)1 C3+E3+G3(5,3,1)2 R1"
     nota(dito)durata in tempi · note unite da + = accordo · R = pausa
     > davanti alla nota = qui la mano si sposta (cambio di posizione voluto)          */
(function (G) {
  'use strict';
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const NOMI = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
  const nome = m => NOMI[m % 12];
  const nero = m => [1, 3, 6, 8, 10].includes(m % 12);
  function midi(s) {
    const x = /^([A-G])(#?)(\d)$/.exec(s);
    if (!x) throw new Error('Nota non valida: ' + s);
    return 12 * (+x[3] + 1) + SEMI[x[1]] + (x[2] ? 1 : 0);
  }
  function leggiBattuta(testo) {
    return testo.trim().split(/\s+/).map(tok => {
      let x = /^R([\d.]+)$/.exec(tok);
      if (x) return { pausa: true, d: +x[1], note: [], dita: [] };
      x = /^(>?)([A-G#\d+]+)\(([\d,]+)\)([\d.]+|1\/3)$/.exec(tok);
      if (!x) throw new Error('Simbolo non valido: ' + tok);
      const note = x[2].split('+').map(midi), dita = x[3].split(',').map(Number);
      if (note.length !== dita.length) throw new Error('Note e dita non corrispondono: ' + tok);
      return { note, dita, d: x[4] === '1/3' ? 1 / 3 : +x[4], sposta: !!x[1] };
    });
  }
  /* Eventi di un brano: una riga per ogni nota, con l'inizio t in tempi. */
  function eventi(br) {
    if (br.lista) return br.lista.map(e => Object.assign({}, e));      // brano da file MIDI
    const out = [];
    for (const mano of ['dx', 'sx']) {
      (br[mano] || []).forEach((b, bi) => {
        let t = bi * br.battuta;
        for (const k of leggiBattuta(b)) {
          k.note.forEach((m, i) => out.push({ m, dito: k.dita[i], mano, t: Math.round(t * 1e6) / 1e6, d: k.d, batt: bi }));
          t += k.d;
        }
      });
    }
    return out.sort((a, b) => a.t - b.t || a.m - b.m);
  }
  const durata = br => br.tempi || Math.max((br.dx || []).length, (br.sx || []).length) * br.battuta;

  /* Scorciatoie per la posizione di Do: "E" = Mi da un tempo, "E2" = Mi da due tempi. */
  const posizione = (ottava, dita) => testo => testo.split('|').map(b => b.trim().split(/\s+/).map(tok => {
    const x = /^([CDEFGR])([\d.]*)$/.exec(tok);
    if (!x) throw new Error('Simbolo non valido: ' + tok);
    const d = x[2] || '1';
    return x[1] === 'R' ? 'R' + d : `${x[1]}${ottava}(${dita[x[1]]})${d}`;
  }).join(' '));
  const dx = posizione(4, { C: 1, D: 2, E: 3, F: 4, G: 5 });
  const sx = posizione(3, { C: 5, D: 4, E: 3, F: 2, G: 1 });
  const pause = (n, d = 4) => Array(n).fill('R' + d);
  const brano = o => Object.assign({ battuta: 4, dx: [], sx: [], autore: 'Esercizio originale' }, o);

  /* ---------- brani ---------- */
  const INNO_SEMPLICE = 'E E F G|G F E D|C C D E|E D D2|E E F G|G F E D|C C D E|D C C2';
  const INNO_VERO = 'E E F G|G F E D|C C D E|E1.5 D.5 D2|E E F G|G F E D|C C D E|D1.5 C.5 C2|' +
    'D D E C|D E.5 F.5 E C|D E.5 F.5 E D|C D R2|E E F G|G F E D|C C D E|D1.5 C.5 C2';
  const MARTINO_A = 'C D E C|C D E C|E F G2|E F G2';
  const MARTINO_CORSA = 'G4(4).5 A4(5).5 G4(4).5 F4(3).5 E4(2)1 C4(1)1';
  const beet = 'Ludwig van Beethoven, 1824';
  const trad = 'Tradizionale';

  const B = {
    tuttiIDo: brano({ titolo: 'Tutti i Do', bpm: 60,
      dx: ['C4(2)2 >C5(2)2', '>C6(2)2 >C5(2)2', 'R4', '>C4(2)4'], sx: ['R4', 'R4', 'C3(2)2 >C2(2)2', 'R4'] }),
    treDita: brano({ titolo: 'Tre dita', bpm: 60, dx: dx('C C C C|C D C2|C D E2|E D C2|C D E D|E E C2|D D E2|E D C2') }),
    cinqueDita: brano({ titolo: 'Cinque dita', bpm: 60, dx: dx('C D E F|G4|G F E D|C4|C D E2|E F G2|G F E D|C4') }),
    salti: brano({ titolo: 'Piccoli salti', bpm: 60, dx: dx('C E G E|C4|D F D2|E G E2|C G C2|G E C2|D F E D|C4') }),
    innoMeta: brano({ titolo: 'Inno alla gioia, prima metà', autore: beet, bpm: 72, dx: dx(INNO_SEMPLICE).slice(0, 4) }),
    inno: brano({ titolo: 'Inno alla gioia', autore: beet, bpm: 72, dx: dx(INNO_SEMPLICE) }),
    martinoMeta: brano({ titolo: 'Fra Martino, prima metà', autore: trad, bpm: 72, dx: dx(MARTINO_A) }),
    martino: brano({ titolo: 'Fra Martino', autore: trad, bpm: 72,
      dx: [...dx(MARTINO_A), '>' + MARTINO_CORSA, MARTINO_CORSA, 'C4(1)1 G4(5)1 C4(1)2', 'C4(1)1 G4(5)1 C4(1)2'] }),
    cinqueSinistra: brano({ titolo: 'Cinque dita, mano sinistra', bpm: 60, sx: sx('C D E F|G4|G F E D|C4|C E G E|D F D2|G E C E|C4') }),
    semiminime: brano({ titolo: 'Un tempo ciascuna', bpm: 60, dx: dx('C C C C|D D D D|E E E E|D D D D|C D E D|C D E D|E D C D|C C C C') }),
    lunghe: brano({ titolo: 'Uno, due, quattro', bpm: 60, dx: dx('C C C C|C2 C2|C4|E E E E|E2 E2|E4|G2 E2|C4') }),
    passo: brano({ titolo: 'Passo dopo passo', autore: 'Brano originale', bpm: 60, sx: sx('C C G2|F E D2|C E G E|C4|G G E2|F F D2|E D C D|C4') }),
    luna: brano({ titolo: 'Al chiaro di luna', autore: 'Tradizionale francese (Au clair de la lune)', bpm: 66, dx: dx('C C C D|E2 D2|C E D D|C4|C C C D|E2 D2|C E D D|C4') }),
    innoSinistra: brano({ titolo: 'Inno alla gioia, mano sinistra', autore: beet, bpm: 60, sx: sx(INNO_SEMPLICE) }),
    domanda: brano({ titolo: 'Domanda e risposta', autore: 'Brano originale', bpm: 60,
      dx: dx('C D E2|R4|E F G2|R4|G F E D|R4|E D D2|R4'), sx: sx('R4|C D E2|R4|E F G2|R4|G F E D|R4|C4') }),
    doTenuto: brano({ titolo: 'Il Do che resta', autore: 'Brano originale', bpm: 60,
      dx: dx('C D E2|E F G2|G E C E|G4|G F E2|E D C2|C E G E|C4'), sx: sx('C4|C4|C4|C4|C4|C4|C4|C4') }),
    dueBassi: brano({ titolo: 'Due note a sinistra', autore: 'Brano originale', bpm: 60,
      dx: dx('C E G E|D F D2|C E G E|D4|E G E C|D F D2|E D D2|C4'), sx: sx('C4|G4|C4|G4|C4|G4|G4|C4') }),
    innoDueMani: brano({ titolo: 'Inno alla gioia a due mani', autore: beet, bpm: 60,
      dx: dx(INNO_SEMPLICE), sx: sx('C4|G4|C4|G4|C4|G4|C4|G2 C2') }),
    mattina: brano({ titolo: 'Mattina presto', autore: 'Brano originale', bpm: 66,
      dx: dx('E G G2|F F C2|E E C2|D E D2|E G G2|F E F2|D E D2|C4'), sx: sx('C4|F4|C4|G4|C4|F4|G4|C4') }),
    accordoDo: brano({ titolo: 'L’accordo di Do', bpm: 60,
      dx: ['C4(1)1 E4(3)1 G4(5)2', 'C4+E4+G4(1,3,5)4', 'G4(5)1 E4(3)1 C4(1)2', 'C4+E4+G4(1,3,5)4', 'C4+E4+G4(1,3,5)2 C4+E4+G4(1,3,5)2', 'C4+E4+G4(1,3,5)4'] }),
    accordiFaSol: brano({ titolo: 'Fa e Sol', bpm: 60,
      dx: ['C4+E4+G4(1,3,5)4', '>F4(1)1 A4(3)1 C5(5)2', 'F4+A4+C5(1,3,5)4', '>G4(1)1 B4(3)1 D5(5)2', 'G4+B4+D5(1,3,5)4', '>C4+E4+G4(1,3,5)4',
        '>F4+A4+C5(1,3,5)4', '>G4+B4+D5(1,3,5)4', '>C4+E4+G4(1,3,5)4'] }),
    cambi: brano({ titolo: 'Tre accordi a tempo', bpm: 60,
      dx: ['C4+E4+G4(1,3,5)4', '>F4+A4+C5(1,3,5)4', '>G4+B4+D5(1,3,5)4', '>C4+E4+G4(1,3,5)4',
        'C4+E4+G4(1,3,5)2 C4+E4+G4(1,3,5)2', '>F4+A4+C5(1,3,5)2 F4+A4+C5(1,3,5)2', '>G4+B4+D5(1,3,5)2 G4+B4+D5(1,3,5)2', '>C4+E4+G4(1,3,5)4'] }),
    jingle: brano({ titolo: 'Jingle Bells', autore: 'James Lord Pierpont, 1857', bpm: 72,
      dx: dx('E E E2|E E E2|E G C D|E4|F F F F|F E E E|E D D E|D2 G2|E E E2|E E E2|E G C D|E4|F F F F|F E E E|G G F D|C4'),
      sx: sx('C4|C4|C4|C4|F4|C4|G4|G4|C4|C4|C4|C4|F4|C4|G4|C4') }),
    crome: brano({ titolo: 'Due per ogni tempo', bpm: 60,
      dx: dx('C C C.5 C.5 C|C D E.5 D.5 C|E E E.5 E.5 E|E.5 F.5 G E2|G.5 F.5 E.5 D.5 C2|C.5 D.5 E.5 F.5 G2|G.5 F.5 E D.5 E.5 D|C4') }),
    martinoCrome: brano({ titolo: 'Fra Martino con le crome', autore: trad, bpm: 66,
      dx: [...dx(MARTINO_A), '>' + MARTINO_CORSA, MARTINO_CORSA, 'C4(1)1 R1 C4(1)2', 'C4(1)1 R1 C4(1)2'],
      sx: [...pause(6), 'R1 G3(1)1 R2', 'R1 G3(1)1 R2'] }),
    punto: brano({ titolo: 'Lunga e corta', bpm: 60,
      dx: dx('C1.5 D.5 E2|E1.5 F.5 G2|G1.5 F.5 E D|E1.5 D.5 C2|E1.5 D.5 D2|D1.5 E.5 F D|E1.5 D.5 D2|C4') }),
    innoVero: brano({ titolo: 'Inno alla gioia, tema completo', autore: beet, bpm: 72,
      dx: dx(INNO_VERO), sx: sx('C4|G4|C4|G4|C4|G4|C4|G2 C2|G4|G4|G4|R2 G2|C4|G4|C4|G2 C2') }),
    leggi: brano({ titolo: 'Leggi e suona', autore: 'Brano originale', bpm: 60,
      dx: dx('C E G E|F E D2|R4|R4|G F E C|D D C2|R4|R4'), sx: sx('R4|R4|C E G E|F E D2|R4|R4|G F E D|C4') }),
    accordiSinistra: brano({ titolo: 'Quattro accordi a sinistra', bpm: 60,
      sx: ['C3(5)1 E3(3)1 G3(1)2', 'C3+E3+G3(5,3,1)4', '>G2(5)1 B2(3)1 D3(1)2', 'G2+B2+D3(5,3,1)4',
        '>A2(5)1 C3(3)1 E3(1)2', 'A2+C3+E3(5,3,1)4', '>F2(5)1 A2(3)1 C3(1)2', 'F2+A2+C3(5,3,1)4', '>C3+E3+G3(5,3,1)4'] }),
    giro: brano({ titolo: 'Il giro pop', bpm: 60,
      sx: ['C3+E3+G3(5,3,1)4', '>G2+B2+D3(5,3,1)4', '>A2+C3+E3(5,3,1)4', '>F2+A2+C3(5,3,1)4',
        '>C3+E3+G3(5,3,1)2 C3+E3+G3(5,3,1)2', '>G2+B2+D3(5,3,1)2 G2+B2+D3(5,3,1)2', '>A2+C3+E3(5,3,1)2 A2+C3+E3(5,3,1)2', '>F2+A2+C3(5,3,1)2 F2+A2+C3(5,3,1)2', '>C3+E3+G3(5,3,1)4'] }),
    finestre: brano({ titolo: 'Finestre sul cortile', autore: 'Brano originale', bpm: 66,
      dx: dx('E G E2|D G D2|C E C2|F E C2|E G E G|G2 D2|E D C E|F2 C2|C4'),
      sx: ['C3+E3+G3(5,3,1)4', '>G2+B2+D3(5,3,1)4', '>A2+C3+E3(5,3,1)4', '>F2+A2+C3(5,3,1)4',
        '>C3+E3+G3(5,3,1)4', '>G2+B2+D3(5,3,1)4', '>A2+C3+E3(5,3,1)4', '>F2+A2+C3(5,3,1)4', '>C3+E3+G3(5,3,1)4'] }),
    pedale: brano({ titolo: 'Accordi legati dal pedale', bpm: 60,
      sx: ['C3+E3+G3(5,3,1)4', '>G2+B2+D3(5,3,1)4', '>A2+C3+E3(5,3,1)4', '>F2+A2+C3(5,3,1)4', '>C3+E3+G3(5,3,1)4', '>G2+B2+D3(5,3,1)4', '>F2+A2+C3(5,3,1)4', '>C3+E3+G3(5,3,1)4'] }),
    pollice: brano({ titolo: 'Il pollice passa sotto', bpm: 60,
      dx: ['C4(1)1 D4(2)1 E4(3)1 F4(1)1', 'F4(1)1 E4(3)1 D4(2)1 C4(1)1', 'E4(3)1 F4(1)1 E4(3)1 F4(1)1', 'E4(3)1 D4(2)1 C4(1)2',
        'C4(1)1 D4(2)1 E4(3)1 F4(1)1', 'G4(2)1 A4(3)1 G4(2)1 F4(1)1', 'E4(3)1 D4(2)1 C4(1)2'] }),
    scalaDx: brano({ titolo: 'Scala di Do, mano destra', bpm: 60,
      dx: ['C4(1)1 D4(2)1 E4(3)1 F4(1)1', 'G4(2)1 A4(3)1 B4(4)1 C5(5)1', 'C5(5)1 B4(4)1 A4(3)1 G4(2)1', 'F4(1)1 E4(3)1 D4(2)1 C4(1)1',
        'C4(1).5 D4(2).5 E4(3).5 F4(1).5 G4(2).5 A4(3).5 B4(4).5 C5(5).5', 'C5(5)2 B4(4).5 A4(3).5 G4(2).5 F4(1).5', 'E4(3)1 D4(2)1 C4(1)2'] }),
    scalaSx: brano({ titolo: 'Scala di Do, mano sinistra', bpm: 60,
      sx: ['C3(5)1 D3(4)1 E3(3)1 F3(2)1', 'G3(1)1 A3(3)1 B3(2)1 C4(1)1', 'C4(1)1 B3(2)1 A3(3)1 G3(1)1', 'F3(2)1 E3(3)1 D3(4)1 C3(5)1',
        'C3(5)1 D3(4)1 E3(3)1 F3(2)1', 'G3(1)1 A3(3)1 B3(2)1 C4(1)1', 'C4(1)1 B3(2)1 A3(3)1 G3(1)1', 'F3(2)1 E3(3)1 D3(4)1 C3(5)1'] }),
    posizioni: brano({ titolo: 'La mano si sposta', bpm: 60,
      dx: ['C4(1)1 E4(3)1 G4(5)2', '>G4(1)1 B4(3)1 D5(5)2', 'D5(5)1 B4(3)1 G4(1)1 F#4(2)1', 'G4(1)2 >G4(5)2',
        'F4(4)1 E4(3)1 D4(2)1 C4(1)1', 'C4(1)2 >G4(1)2', '>E5(3)1 D5(2)1 C5(1)2', '>G4(5)1 E4(3)1 C4(1)2'] }),
    vento: brano({ titolo: 'Ultimo bagno', autore: 'Brano originale', bpm: 80,
      dx: dx('E.5 F.5 G G2|G.5 F.5 D D2|E.5 D.5 C C E|F F E.5 D.5 C|E.5 F.5 G G2|G F.5 E.5 D2|C.5 D.5 E E D|F2 E D|C4'),
      sx: ['C3+E3+G3(5,3,1)4', '>G2+B2+D3(5,3,1)4', '>A2+C3+E3(5,3,1)4', '>F2+A2+C3(5,3,1)4',
        '>C3+E3+G3(5,3,1)4', '>G2+B2+D3(5,3,1)4', '>A2+C3+E3(5,3,1)4', '>F2+A2+C3(5,3,1)4', '>C3+E3+G3(5,3,1)4'],
      base: ['C', 'G', 'Am', 'F', 'C', 'G', 'Am', 'F', 'C'] })
  };

  /* Stessa strada: note, dita e ordine presi dal documento "Stessa strada – duetto per due persone". */
  const STRADA_STROFA = dx('G G E G|F E D2|E E C E|D C C2');
  const STRADA_RIT = dx('F F F G|G2 D2|E F G E|C2 D E|F F E D|D2 E D|C4');
  const salta = r => `>${r}2(5)1 ${r}3(1)1 ${r}2(5)1 ${r}3(1)1`;
  const BASSO_STROFA = ['C', 'G', 'A', 'F'].map(salta);
  const BASSO_RIT = [...['F', 'G', 'C', 'A', 'F', 'G'].map(salta), '>C2(5)4'];
  const strada = { autore: 'Brano originale, dal tuo documento', bpm: 100, timbri: { dx: 'synth', sx: 'basso' }, batteria: true };
  B.strada = brano(Object.assign({ titolo: 'Stessa strada', dx: [...STRADA_STROFA, ...STRADA_STROFA, ...STRADA_RIT], sx: [...BASSO_STROFA, ...BASSO_STROFA, ...BASSO_RIT] }, strada));
  B.stradaMelodia = brano(Object.assign({}, strada, { titolo: 'Stessa strada, melodia', bpm: 80, batteria: false, dx: [...STRADA_STROFA, ...STRADA_RIT] }));

  /* Minuetto in Sol, BWV Anh. 114 (Christian Petzold): melodia originale delle prime 16 battute, sinistra semplificata. */
  const M_A = ['>D5(5)1 G4(1).5 A4(2).5 B4(3).5 C5(4).5', 'D5(5)1 G4(1)1 G4(1)1', '>E5(3)1 C5(1).5 D5(2).5 E5(3).5 F#5(4).5', 'G5(5)1 G4(1)1 G4(1)1',
    'C5(4)1 D5(5).5 C5(4).5 B4(3).5 A4(2).5', 'B4(3)1 C5(4).5 B4(3).5 A4(2).5 G4(1).5'];
  const M_B = ['F#4(2)1 G4(1).5 A4(2).5 B4(3).5 G4(1).5', 'A4(2)3'];
  const M_C = ['A4(2)1 B4(3).5 A4(2).5 G4(1).5 F#4(2).5', 'G4(1)3'];
  const M_DX = [...M_A, ...M_B, ...M_A, ...M_C];
  const M_SX = ['G3(5)2 A3(4)1', 'B3(3)3', 'C4(2)3', 'B3(3)3', 'A3(4)3', 'G3(5)3', 'D4(1)1 B3(3)1 G3(5)1', 'D4(1)3',
    'B3(3)2 A3(4)1', 'G3(5)1 B3(3)1 G3(5)1', 'C4(2)3', 'B3(3)3', 'A3(4)3', 'G3(5)2 B3(3)1', 'C4(2)1 D4(1)2', 'G3(5)3'];
  const petzold = { autore: 'Christian Petzold, a lungo attribuito a Bach', battuta: 3, bpm: 66, diesis: true };
  B.minuettoDx = brano(Object.assign({ titolo: 'Minuetto in Sol, mano destra', dx: M_DX }, petzold));
  B.minuetto = brano(Object.assign({ titolo: 'Minuetto in Sol', dx: M_DX, sx: M_SX }, petzold));

  /* ---------- canzoni famose (solo musica di pubblico dominio) ---------- */
  const STELLINA_A = ['C4(1)1 C4(1)1 G4(4)1 G4(4)1', 'A4(5)1 A4(5)1 G4(4)2', '>F4(4)1 F4(4)1 E4(3)1 E4(3)1', 'D4(2)1 D4(2)1 C4(1)2'];
  const STELLINA_B = dx('G G F F|E E D2|G G F F|E E D2');
  B.stellina = brano({ titolo: 'Brilla brilla la stellina', autore: 'Melodia tradizionale francese (Ah! vous dirai-je, maman)', bpm: 80,
    dx: [...STELLINA_A, ...STELLINA_B, ...STELLINA_A],
    sx: sx('C4|F2 C2|F2 C2|G2 C2|C2 F2|C2 G2|C2 F2|C2 G2|C4|F2 C2|F2 C2|G2 C2') });
  B.auguri = brano({ titolo: 'Tanti auguri a te', autore: 'Mildred e Patty Hill, 1893', battuta: 3, bpm: 90,
    dx: ['R2 G4(1).75 G4(1).25', 'A4(2)1 G4(1)1 C5(4)1', 'B4(3)2 G4(1).75 G4(1).25', 'A4(2)1 G4(1)1 D5(5)1', 'C5(4)2 G4(1).75 G4(1).25',
      '>G5(5)1 E5(3)1 C5(1)1', '>B4(3)1 A4(2)2', 'R2 >F5(4).75 F5(4).25', 'E5(3)1 C5(1)1 D5(2)1', 'C5(1)3'],
    sx: sx('R3|C3|G3|G3|C3|C3|F3|F3|G3|C3') });
  B.santi = brano({ titolo: 'When the Saints Go Marching In', autore: 'Spiritual tradizionale americano', bpm: 96,
    dx: dx('R C E F|G4|R C E F|G4|R C E F|G2 E2|C2 E2|D4|R E E D|C3 C|E2 G2|G F3|R2 E F|G2 E2|C2 D2|C4'),
    sx: sx('C4|C4|C4|C4|C4|C4|C4|G4|G4|C4|C4|F4|C4|C4|G4|C4') });
  B.astro = brano({ titolo: 'Astro del ciel', autore: 'Franz Xaver Gruber, 1818 (Stille Nacht)', battuta: 3, bpm: 76,
    dx: ['G4(3)1.5 A4(4).5 G4(3)1', 'E4(1)3', 'G4(3)1.5 A4(4).5 G4(3)1', 'E4(1)3',
      '>D5(5)2 D5(5)1', 'B4(3)3', 'C5(4)2 C5(4)1', 'G4(1)3',
      '>A4(3)2 A4(3)1', 'C5(5)1.5 B4(4).5 A4(3)1', 'G4(2)1.5 A4(3).5 G4(2)1', '>E4(1)3',
      '>A4(3)2 A4(3)1', 'C5(5)1.5 B4(4).5 A4(3)1', 'G4(2)1.5 A4(3).5 G4(2)1', '>E4(1)3',
      '>D5(3)2 D5(3)1', 'F5(5)1.5 D5(3).5 B4(1)1', 'C5(2)3', 'E5(4)3',
      '>C5(5)1.5 G4(2).5 E4(1)1', '>G4(5)1.5 F4(4).5 D4(2)1', 'C4(1)3'],
    sx: sx('C3|C3|C3|C3|G3|G3|C3|C3|F3|F3|C3|C3|F3|F3|C3|C3|G3|G3|C3|C3|C3|G3|C3') });
  B.elisa = brano({ titolo: 'Per Elisa, il tema', autore: 'Ludwig van Beethoven, 1810', battuta: 3, bpm: 100,
    dx: ['R2 E5(5).5 D#5(4).5', 'E5(5).5 D#5(4).5 E5(5).5 B4(2).5 D5(4).5 C5(3).5', 'A4(1)1 R.5 >C4(1).5 E4(2).5 A4(3).5',
      'B4(4)1 R.5 >E4(1).5 G#4(3).5 B4(4).5', 'C5(5)1 R.5 >E4(1).5 E5(5).5 D#5(4).5',
      'E5(5).5 D#5(4).5 E5(5).5 B4(2).5 D5(4).5 C5(3).5', 'A4(1)1 R.5 >C4(1).5 E4(2).5 A4(3).5',
      'B4(4)1 R.5 >E4(1).5 C5(5).5 B4(4).5', 'A4(3)3'] });
  B.quinta = brano({ titolo: 'Quinta sinfonia, l’attacco', autore: 'Ludwig van Beethoven, 1808', battuta: 2, bpm: 100,
    dx: ['R.5 G4(4).5 G4(4).5 G4(4).5', 'D#4(2)2', 'R2', 'R.5 F4(3).5 F4(3).5 F4(3).5', 'D4(1)2', 'R2',
      'R.5 G4(4).5 G4(4).5 G4(4).5', 'D#4(2)2', 'R.5 G#4(5).5 G#4(5).5 G#4(5).5', 'G4(4)2', 'R.5 >D#5(3).5 D#5(3).5 D#5(3).5', 'C5(1)2'] });
  B.grieg = brano({ titolo: 'Nell’antro del re della montagna', autore: 'Edvard Grieg, 1875', bpm: 80,
    dx: ['A4(1).5 B4(2).5 C5(3).5 D5(4).5 E5(5).5 C5(3).5 E5(5)1', 'D#5(4).5 B4(2).5 D#5(4)1 D5(3).5 A#4(1).5 D5(3)1',
      'A4(1).5 B4(2).5 C5(3).5 D5(4).5 E5(5).5 C5(3).5 E5(5).5 >A5(5).5', 'G5(4).5 E5(2).5 C5(1).5 E5(2).5 G5(4)2'] });
  B.toccata = brano({ titolo: 'Toccata e fuga in re minore, l’attacco', autore: 'Johann Sebastian Bach', bpm: 50,
    dx: ['A4(5).5 G4(4).5 A4(5)3', 'G4(4).5 F4(3).5 E4(2).5 D4(1).5 >C#4(1)1 D4(2)1', 'R4', 'R4', '>D4+F4+A4(1,3,5)4'],
    sx: ['R4', 'R4', 'A3(1).5 G3(2).5 A3(1)3', 'G3(2).5 F3(3).5 E3(4).5 D3(5).5 >C#3(5)1 D3(4)1', '>D2+D3(5,1)4'] });

  /* Autostrada di notte: brano originale, synth anni '80 in Fa minore. Destra ferma su cinque tasti, sinistra a ottave. */
  const N_A = ['C5(5).75 G#4(3).75 A#4(4).5 G#4(3).75 G4(2).75 F4(1).5', 'G#4(3).75 F4(1).75 G4(2).5 G#4(3)1 R1',
    'C5(5).75 G#4(3).75 A#4(4).5 C5(5).75 A#4(4).75 G#4(3).5', 'G4(2).75 A#4(4).75 G#4(3).5 G4(2)1 R1'];
  const N_B = ['F4(1).25 G4(2).25 G#4(3).5 G#4(3).5 A#4(4).5 G#4(3)1 F4(1)1', 'G4(2).25 G#4(3).25 A#4(4).5 A#4(4).5 C5(5).5 A#4(4)1 G4(2)1',
    'C5(5).5 A#4(4).25 G#4(3).25 A#4(4).5 G#4(3).25 G4(2).25 G#4(3).5 G4(2).5 F4(1)1', 'G4(2).75 G#4(3).75 G4(2).5 G4(2)2'];
  const ottave = r => '>' + Array(4).fill(`${r}2(5).5 ${r}3(1).5`).join(' ');
  const N_SA = ['F', 'C#', 'G#', 'D#'].map(ottave);
  B.notte = brano({ titolo: 'Autostrada di notte', autore: 'Brano originale in stile synth anni ’80', bpm: 84, timbri: { dx: 'synth', sx: 'basso' }, batteria: true,
    dx: [...N_A, ...N_B, ...N_A, 'F4(1)4'], sx: [...N_SA, ...['C#', 'D#', 'F', 'C'].map(ottave), ...N_SA, '>F2(5)4'] });

  /* Per Elisa, WoO 59, completa. Note dallo spartito Mutopia-2015/08/18-931 (edizione Breitkopf & Härtel 1888, CC0). Dita aggiunte per l'app.
     Un tempo = una croma. Le durate 1/3 sono le terzine. */
  const E_T = [                                                                                         // battute 2-8, [destra, sinistra]
    ['>E5(5).5 D#5(4).5 E5(5).5 B4(2).5 D5(4).5 C5(3).5', 'R3'],
    ['A4(1)1 R.5 >C4(1).5 E4(2).5 A4(3).5', '>A2(5).5 E3(2).5 A3(1).5 R1.5'],
    ['B4(4)1 R.5 >E4(1).5 G#4(3).5 B4(4).5', '>E2(5).5 E3(1).5 G#3(2).5 R1.5'],
    ['C5(5)1 R.5 >E4(1).5 E5(5).5 D#5(4).5', '>A2(5).5 E3(2).5 A3(1).5 R1.5'],
    ['E5(5).5 D#5(4).5 E5(5).5 B4(2).5 D5(4).5 C5(3).5', 'R3'],
    ['A4(1)1 R.5 >C4(1).5 E4(2).5 A4(3).5', '>A2(5).5 E3(2).5 A3(1).5 R1.5'],
    ['B4(4)1 R.5 >E4(1).5 C5(5).5 B4(4).5', '>E2(5).5 E3(1).5 G#3(2).5 R1.5']];
  const E_LA = '>A2(5).5 E3(2).5 A3(1).5 R1.5';
  const E_VIA = [['R2 >E5(5).5 D#5(4).5', 'R3']], E_CAPO = [['A4(3)2 >E5(5).5 D#5(4).5', E_LA]], E_FINE = [['A4(3)1 R2', E_LA]];
  const E_PONTE = [['A4(3)1 R.5 >B4(1).5 C5(2).5 D5(3).5', E_LA]];
  const E_M = v => [                                                                                    // battute 10-15
    ['E5(4)1.5 >G4(1).5 F5(5).5 E5(4).5', '>C3(5).5 G3(2).5 C4(1).5 R1.5'],
    ['D5(3)1.5 >F4(1).5 E5(5).5 D5(4).5', '>G2(5).5 G3(1).5 B3(2).5 R1.5'],
    ['C5(3)1.5 >E4(1).5 D5(5).5 C5(4).5', E_LA],
    ['B4(3)1 R.5 >E4(1).5 E5(5).5 R.5', '>E2(5).5 E3(1).5 >E4(5).5 R1 E4(5).5'],
    ['R.5 >E5(1).5 E6(5).5 R1 >D#5(4).5', 'E5(1).5 R1 >D#5(2).5 E5(1).5 R.5'],
    [v, 'R.5 D#5(2).5 E5(1).5 R1.5']];
  const E_M1 = E_M('E5(5)1 R.5 D#5(4).5 E5(5).5 D#5(4).5'), E_M2 = E_M('E5(5).5 R1 D#5(4).5 E5(5).5 D#5(4).5');
  const E_FAS = '>F3(5).5 A3(3).5 C4(1).5 A3(3).5 C4(1).5 A3(3).5', E_SOL = 'C5(1).25 G5(5).25 G4(1).25 G5(5).25 A4(1).25 G5(5).25 B4(1).25 G5(5).25 C5(1).25 G5(5).25 D5(2).25 G5(5).25';
  const E_GIU = '>E5(1).25 G5(2).25 C6(5).25 B5(4).25 A5(3).25 G5(2).25 F5(1).25 >E5(3).25 D5(2).25 G5(5).25 F5(4).25 D5(2).25';
  const E_ACC = 'R.5 F4+G4(2,1).5 E4+G4(3,1).5 D4+F4+G4(4,2,1).5', E_BAS = '>C4+E4+G4(5,3,1)1 >F3+A3(4,2)1 G3+B3(3,1)1';
  const E_B = [                                                                                         // battute 23-38
    ['A4(3)1 R.5 >E4+C5(1,5).5 F4+C5(2,5).5 E4+G4+C5(1,2,5).5', '>A2(5).5 E3(2).5 A3(1).5 >A#3+C4(2,1).5 A3+C4(3,1).5 G3+A#3+C4(4,2,1).5'],
    ['F4(1).125 A4(2).125 C5(3)1.75 >F5(4).75 E5(3).25', E_FAS],
    ['E5(3)1 D5(2)1 A#5(5).75 A5(4).25', 'F3(5).5 A#3(2).5 D4(1).5 A#3(2).5 D4(1).5 A#3(2).5'],
    ['A5(4).5 G5(3).5 F5(2).5 E5(1).5 >D5(5).5 C5(4).5', 'F3(5).5 E4(1).5 F3+G3+A#3(5,4,2).5 E4(1).5 F3+G3+A#3(5,4,2).5 E4(1).5'],
    ['A#4(3)1 A4(2)1 A#4(3).125 A4(2).125 G4(1).25 A4(2).25 A#4(3).25', E_FAS],
    ['C5(4)2 >D5(2).5 D#5(3).5', E_FAS],
    ['E5(4)1.5 E5(4).5 F5(5).5 A4(1).5', '>E3(5).5 A3(2).5 C4(1).5 A3(2).5 >D3+D4(5,1).5 F3(3).5'],
    ['C5(3)2 D5(4).75 B4(2).25', '>G3(5).5 E4(1).5 G3(5).5 E4(1).5 G3(5).5 F4(1).5'],
    [E_SOL, '>C4+E4(5,3)1 ' + E_ACC], [E_GIU, E_BAS], [E_SOL, '>C4(5)1 ' + E_ACC], [E_GIU, E_BAS],
    ['>E5(4).25 F5(5).25 E5(4).25 D#5(3).25 E5(4).25 B4(1).25 E5(4).25 D#5(3).25 E5(4).25 B4(1).25 E5(4).25 D#5(3).25', 'G#3+B3(3,1)1 R2'],
    ['>E5(5)1.5 B4(1).5 E5(5).5 D#5(4).5', 'R3'], ['E5(5)1.5 B4(1).5 E5(5).5 D#5(4).5', 'R3'],
    ['E5(5).5 D#5(4).5 E5(5).5 D#5(4).5 E5(5).5 D#5(4).5', 'R3']];
  const sei = x => Array(6).fill(x + '.5').join(' '), E_LAB = sei('A2(1)'), E_SIB = sei('A#2(2)');
  const E_C = [                                                                                         // battute 60-77
    ['A4(3)1 R2', E_LAB], ['>E4+G4+A#4+C#5(1,2,3,5)3', E_LAB], ['>F4+A4+D5(1,2,5)2 >C#5+E5(2,4).5 D5+F5(3,5).5', E_LAB],
    ['>G#4+D5+F5(1,3,5)2 G#4+D5+F5(1,3,5)1', E_LAB], ['>A4+C5+E5(1,3,5)3', E_LAB],
    ['>F4+D5(2,5)2 E4+C5(1,4).5 >D4+B4(1,5).5', sei('D2+A2(5,1)')], ['>C4+F#4+A4(1,3,5)2 C4+A4(1,5)1', sei('D#2+A2(5,1)')],
    ['C4+A4(1,4)1 E4+C5(2,5)1 >D4+B4(1,5)1', 'E2+A2(5,1).5 E2+A2(5,1).5 E2+A2(5,1).5 E2+A2(5,1).5 E2+G#2(5,2).5 E2+G#2(5,2).5'],
    ['>C4+A4(1,4)3', '>A1+A2(5,1).5 A2(1).5 A2(1).5 A2(1).5 A2(1).5 A2(1).5'],
    ['>E4+G4+A#4+C#5(1,2,3,5)3', E_LAB], ['>F4+A4+D5(1,2,5)2 >C#5+E5(2,4).5 D5+F5(3,5).5', E_LAB],
    ['D5+F5(3,5)2 D5+F5(3,5)1', E_LAB], ['D5+F5(3,5)3', E_SIB], ['>G4+D#5(1,5)2 F4+D5(1,4).5 D#4+C5(1,5).5', E_SIB],
    ['>D4+F4+A#4(1,2,5)2 D4+F4+A4(1,2,4)1', E_SIB], ['D4+F4+G#4(1,2,4)2 D4+F4+G#4(1,2,4)1', sei('B2(1)')],
    ['>C4+E4+A4(1,2,5)2 R1', '>C3(1)2 R1'], ['>E4+B4(1,5)1 R2', '>E3+G#3(3,1)1 R2']];
  const terz = t => t.split(' ').map(x => x + '1/3').join(' '), E_LAM = '>A3+C4+E4(5,3,1)1', E_LAM2 = 'A3+C4+E4(5,3,1)1';
  const E_V = [                                                                                         // battute 78-82
    [terz('>A3(1) C4(2) E4(3) >A4(1) C5(2) E5(5) D5(4) C5(3) B4(2)'), `>A1(5)1 R1 ${E_LAM}`],
    [terz('A4(1) C5(2) E5(3) >A5(1) C6(2) E6(5) D6(4) C6(3) B5(2)'), `${E_LAM2} R1 ${E_LAM2}`],
    [terz('A5(1) C6(2) E6(3) >A6(1) C7(2) E7(4) D7(3) C7(2) B6(1)'), `${E_LAM2} R1 ${E_LAM2}`],
    [terz('>A#6(3) A6(1) >G#6(3) G6(1) >F#6(3) F6(2) E6(1) >D#6(3) D6(1)'), `${E_LAM2} R2`],
    [terz('>C#6(3) C6(2) B5(1) >A#5(3) A5(1) >G#5(3) G5(1) >F#5(3) F5(2)'), 'R3']];
  const E_ULT = [['A4(3)1 R2', '>A1+A2(5,1)1 R2']];
  const elisa = (titolo, bpm, pezzi) => brano({ titolo, autore: 'Ludwig van Beethoven, 1810 (WoO 59)', battuta: 3, bpm, dx: pezzi.map(x => x[0]), sx: pezzi.map(x => x[1]) });
  const E_RIT = [...E_PONTE, ...E_M1, ...E_T], E_RIT2 = [...E_PONTE, ...E_M2, ...E_T];
  B.elisaTema = elisa('Per Elisa: il tema', 90, [...E_VIA, ...E_T, ...E_FINE]);
  B.elisaMezzo = elisa('Per Elisa: la risposta', 90, [...E_RIT, ...E_FINE]);
  B.elisaFa = elisa('Per Elisa: l’episodio in Fa', 70, E_B);
  B.elisaLa = elisa('Per Elisa: il basso ribattuto', 90, E_C);
  B.elisaVolo = elisa('Per Elisa: la salita e la discesa', 60, E_V);
  B.elisaIntera = elisa('Per Elisa, intera', 100, [...E_VIA, ...E_T, ...E_CAPO, ...E_T, ...E_RIT, ...E_RIT, ...E_B, ...E_T, ...E_RIT2, ...E_C, ...E_V, ...E_T, ...E_RIT2, ...E_ULT]);

  /* ---------- Vivaldi, Le quattro stagioni op. 8 (1725): riduzioni facili per l'app, trasportate in Do o La minore.
     Melodia e bassi dagli spartiti Mutopia 301 (primavera), 336 (estate), 350 (autunno), 351 (inverno), CC BY-SA. ---------- */
  const viv = 'Antonio Vivaldi, 1725. Riduzione facile', ripeti = (x, n) => Array(n).fill(x).join(' ');
  const P1 = 'E4(3).5 E4(3).5 E4(3).5 D4(2).25 C4(1).25 G4(5)1.5 G4(5).25 F4(4).25', P2 = 'E4(3).5 F4(4).25 G4(5).25 F4(4).5 E4(3).5 ';
  const P3 = 'G4(4).5 F4(3).25 E4(2).25 F4(3).5 G4(4).5 A4(5).5 G4(4)1 C4(1).5', PB = 'C3(5)2 C3(5)2', PC = 'C3(5)1 F3(2)1 G3(1)2';
  B.primavera = brano({ titolo: 'La primavera, primo movimento', autore: viv, bpm: 80,
    dx: ['R3.5 C4(1).5', P1, P1, P2 + '>D4(4).5 B3(2).5 G3(1).5 C4(4).5', '>' + P1, P1, P2 + 'D4(2)1 R.5 C4(1).5', P3, P3, '>A4(5).5 G4(4)1 F4(3).5 >E4(3).5 D4(2).25 C4(1).25 D4(2)1',
      'C4(1)1 R.5 C4(1).5 G4(4).5 F4(3).25 E4(2).25 F4(3).5 G4(4).5', 'A4(5).5 G4(4)1 C4(1).5 G4(4).5 F4(3).25 E4(2).25 F4(3).5 G4(4).5', 'A4(5).5 G4(4)1 C4(1).5 A4(5).5 G4(4)1 F4(3).5', '>E4(3).5 D4(2).25 C4(1).25 D4(2)1 C4(1)2'],
    sx: ['R4', PB, PB, PC, PB, PB, PC, PB, PB, 'C3(5)3 G3(1)1', PB, PB, PB, 'C3(5)1 G3(1)1 C3(5)2'] });
  const e6 = (a, d) => `${a}.5 ${ripeti(d + '.5', 5)}`, SE = t => 'R.25 ' + t.split(' ').map(x => x + '.25').join(' ');
  const E16 = SE('>E5(5) D5(4) C5(3) B4(2) A4(1) >G#4(4) F#4(3) E4(2) D4(1) >C4(3) B3(2)'), T3 = n => ripeti(n + '1', 3);
  B.estate = brano({ titolo: 'L’estate, il temporale', autore: viv, battuta: 3, bpm: 80,
    dx: [e6('A4(5)', 'A3(1)'), e6('G4(4)', 'A3(1)'), e6('F4(3)', 'A3(1)'), 'E4(2).5 A3(1).5 A3(1).5 A3(1).5 A3(1).5 R.5', 'R3',
      e6('>E5(5)', 'E4(1)'), e6('D5(4)', 'E4(1)'), e6('C5(3)', 'E4(1)'), 'B4(2).5 E4(1).5 E4(1).5 E4(1).5 E4(1).5 R.5', E16, ripeti('A3(1).5', 6),
      SE('>A5(5) G5(4) F5(3) E5(2) D5(1) >C5(4) B4(3) A4(2) G4(1) >F4(3) E4(2)'), ripeti('D4(1).5', 6), SE('>C5(5) B4(4) A4(3) G4(2) F4(1) >E4(4) D4(3) C4(2) B3(1) >A3(3) G3(2)'), ripeti('F3(1).5', 6),
      E16, ripeti('A3(1).5', 6), E16, 'A3(1)3'],
    sx: [...Array(4).fill('>A2+E3(5,1)3'), 'R3', ...Array(4).fill('>E2+B2(5,1)3'), 'R3', ...Array(2).fill(T3('A2(2)')), ...Array(2).fill('>' + T3('D3(1)')), ...Array(2).fill('>' + T3('F2(5)')), ...Array(2).fill('>' + T3('A2(2)')), 'A2(2)3'] });
  const A3E = 'E4(3).5 E4(3).5 E4(3).5 F4(4).5', A1 = A3E + ' E4(3)1 E4(3).5 F4(4).5', A3 = 'E4(3).5 D4(2).25 E4(3).25 F4(4).5 E4(3).5 D4(2)1 R1', AC = 'E4(3).5 D4(2).25 E4(3).25 F4(4).5 D4(2).5';
  B.autunno = brano({ titolo: 'L’autunno, la danza dei contadini', autore: viv, bpm: 80,
    dx: [A1, 'E4(3).5 E4(3).5 E4(3).5 E4(3).5 F4(4)1 E4(3).5 F4(4).5', A3, A1, A1, A3, 'E4(3).5 E4(3).5 E4(3).5 G4(5).5 >A3(1)1 A3(1).5 A3(1).5', '>D4(3).5 D4(3).5 D4(3).5 F4(5).5 >G3(1)1 G3(1).5 C4(4).5',
      '>' + A3E + ' ' + A3E, A3E + ' ' + AC, 'E4(3)1 R1 ' + A3E, A3E + ' ' + A3E, AC + ' C4(1)1 R1'],
    sx: [PB, PB, PC, PB, PB, PC, 'C3(5).5 E3(3).5 E3(3).5 C3(5).5 D3(4)2', 'D3(4).5 G3(1)1.5 C3(5)2', PB, 'C3(5)2 C3(5)1 F3(2).5 G3(1).5', 'C3(5)1 R1 C3(5)2', PB, 'C3(5)1 F3(2).5 G3(1).5 C3(5)1 R1'] });
  const C1 = 'C4(1).75 G4(5).25 C4(1)1 C4(1)1', C3 = 'C4(1).75 G4(5).25 F4(4)1 E4(3)1', CB = 'C2(5)1 C3(1)1 C3(1)1', CC = 'C2(5)1 F2(3)1 F#2(2)1';
  B.caccia = brano({ titolo: 'L’autunno, la caccia', autore: viv, battuta: 3, bpm: 120,
    dx: [C1, C1, C3, 'D4(2)1 D4(2)1 D4(2)1', C1, C1, C3, 'D4(2)2 R1', 'C4(1)1 R2'], sx: [CB, CB, CC, 'G2(1)3', CB, CB, CC, 'G2(1)2 R1', 'C2(5)1 R2'] });
  const I2 = '>F5(5).25 E5(4).25 D5(3).25 C5(2).25 B4(1).5 F5(5).5 F5(5).5 E5(4).5 R.5 E5(4).5', I14 = 'D5(5).25 B4(3).25 A4(2).25 G4(1).25 >E5(3).25 F5(4).25 G5(5).25 E5(3).25 >D5(5).5 G4(1).5 R.5 ';
  const due = (a, b) => `${a}2 ${b}2`, ISOL = '>G2(5)', IDO = 'C3(2)', IRE = 'D3(1)';
  B.inverno = brano({ titolo: 'L’inverno, il Largo', autore: viv, bpm: 50,
    dx: ['C5(1).5 G5(5).25 F5(4).25 E5(3).5 D5(2).25 C5(1).25 >D5(5).5 G4(1).5 R.5 G4(1).5', I2, '>D5(1).5 E5(2).25 F5(3).25 >G5(1).5 A5(2).25 B5(3).25 >C5(1).5 D5(2).25 E5(3).25 >F5(1).5 G5(2).25 A5(3).25',
      '>B4(1).5 C5(2).25 D5(3).25 >E5(1).5 F5(2).25 G5(3).25 >A4(1).5 B4(2).25 C5(3).25 D5(4).5 E5(5).25 C5(3).25', '>B4(4)1.25 G4(2).25 F#4(1).25 G4(2).25 D5(5)1.25 G4(2).25 F#4(1).25 G4(2).25',
      'E5(5)1.25 G4(2).25 F#4(1).25 G4(2).25 >F#5(5)1.25 D5(3).25 C5(2).25 D5(3).25', '>G5(5).5 G4(1).5 R.5 G5(5).5 G5(5).25 F#5(4).25 E5(3).25 D5(2).25 C5(1).25 >B4(3).25 A4(2).25 G4(1).25', 'A4(2)1.5 G4(1).5 G4(1)1 R1',
      'G4(1).5 D5(5).25 C5(4).25 B4(3).5 A4(2).25 G4(1).25 >A4(5).5 D4(1).5 R.5 D4(1).5', '>C5(5).25 B4(4).25 A4(3).25 G4(2).25 F#4(1).5 C5(5).5 C5(5).5 B4(4).5 R.5 >G4(1).5', I2,
      '>A4(1).5 B4(2).25 C5(3).25 >D5(1).5 E5(2).25 F5(3).25 >B4(1).5 C5(2).25 D5(3).25 >E5(1).5 F5(2).25 G5(3).25', '>C5(1).5 D5(2).25 E5(3).25 >F5(1).5 G5(2).25 A5(3).25 >B4(3)1 R.5 B4(3).25 C5(4).25',
      I14 + 'B4(3).25 C5(4).25', I14 + '>D5(2).25 G5(5).25', '>E5(3).5 D5(2).25 C5(1).25 >B4(1).75 C5(2).25 C5(2)2', 'C5(2)4'],
    sx: [due(IDO, 'G2(5)'), due('G2(5)', IDO), due('B2(3)', 'A2(4)'), 'G2(5)2 >F2(5)1 F#2(4)1', due(ISOL, 'G2(5)'), 'C3(2)4', due('G2(5)', IRE), due(IRE, 'G2(5)'), due('G2(5)', IRE), due(IRE, 'G2(5)'), due('G2(5)', IDO),
      due('>F2(5)', 'G2(4)'), due('>A2(4)', 'G2(5)'), 'G2(5)4', 'G2(5)4', 'C3(2)1 G2(5)1 C3(2)2', 'C3(2)4'] });

  /* ---------- Mozart: note originali a due mani; senza abbellimenti, trillo della sonata semplificato ---------- */
  const moz = 'Wolfgang Amadeus Mozart, ';
  const T1 = 'A3(5).5 C4+E4(3,1).5 C4+E4(3,1).5 C4+E4(3,1).5', T2 = 'A3(5).5 C4+E4(3,1).5 A3(5).5 C4+E4(3,1).5', T5 = 'E3(5).5 B3+E4(2,1).5 B3+E4(2,1).5 B3+E4(2,1).5';
  const T5D = 'B5(5).5 F#5+A5(2,4).5 E5+G5(1,3).5 F#5+A5(2,4).5', TS = '>B5(4).25 A5(3).25 G#5(2).25 A5(1).25 B5(4).25 A5(3).25 G#5(2).25 A5(1).25';
  const T18 = ['C5(3).5 R.5 >D5(4).25 C5(3).25 B4(2).25 C5(1).25', 'E5(3).5 R.5 >F5(4).25 E5(3).25 D#5(2).25 E5(1).25', TS];
  const T10 = 'E5+G5(3,5).5 E5+G5(3,5).5 >A5(5).25 G5(4).25 F5(3).25 E5(2).25', T14 = 'C5+E5(3,5).5 C5+E5(3,5).5 >F5(5).25 E5(4).25 D5(3).25 C5(2).25';
  const TL = (a, b) => `>${a}2(5).5 ${a}3(1).5 >${b}(5).5 ${b.replace(/\d/, n => +n + 1)}(1).5`;
  B.turca = brano({ titolo: 'Marcia turca, l’inizio', autore: moz + '1783 (sonata K 331)', battuta: 2, bpm: 80,
    dx: ['R1 B4(4).25 A4(3).25 G#4(2).25 A4(1).25', ...T18, 'C6(3)1 A5(1).5 C6(3).5', '>' + T5D, T5D, 'B5(5).5 F#5+A5(2,4).5 E5+G5(1,3).5 >D#5+F#5(2,4).5', 'E5(1)1 >C5+E5(1,3).5 D5+F5(2,4).5',
      T10, '>B4+D5(3,5).5 G4(1).5 >C5+E5(1,3).5 D5+F5(2,4).5', T10, '>B4+D5(2,4)1 >A4+C5(1,3).5 B4+D5(2,4).5', T14, '>G#4+B4(3,5).5 E4(1).5 >A4+C5(1,3).5 B4+D5(2,4).5', T14, '>G#4+B4(2,4)1 B4(4).25 A4(3).25 G#4(2).25 A4(1).25',
      ...T18, 'C6(3)1 A5(1).5 B5(2).5', 'C6(3).5 B5(2).5 A5(1).5 >G#5(2).5', 'A5(3).5 >E5(3).5 F5(4).5 D5(2).5', 'C5(1)1 >B4(3).75 A4(2).125 B4(3).125', 'A4(2)1 R1'],
    sx: ['R2', T1, T1, T2, T1, '>' + T5, T5, 'E3(5).5 B3+E4(2,1).5 >B2(5).5 B3(1).5', '>E3(3)1 R1', '>C3(5).5 C4(1).5 >E3(5).5 E4(1).5', '>G3(3)1 R1', '>C3(5).5 C4(1).5 >E3(5).5 E4(1).5', '>G3(3)1 R1',
      TL('A', 'C3'), '>E3(3)1 R1', TL('A', 'C3'), '>E3(3)1 R1', '>' + T1, T1, T2, '>F3(5).5 A3+D#4(3,1).5 A3+D#4(3,1).5 A3+D#4(3,1).5', '>E3(5).5 A3+E4(3,1).5 >D3(5).5 F3+B3(3,1).5', '>C3(5).5 E3+A3(3,1).5 >D3(5).5 F3+B3(3,1).5',
      '>E3+A3(4,1).5 E3+A3(4,1).5 E3+G#3(4,2).5 E3+G#3(4,2).5', '>A2+A3(5,1)1 R1'] });
  const s16 = t => t.split(' ').map(x => x + '.25').join(' '), alb = (a, b, c) => ripeti(`${a}(5).5 ${b}(1).5 ${c}(3).5 ${b}(1).5`, 2), KG = 'C4(5).5 G4(1).5 E4(3).5 G4(1).5';
  B.facile = brano({ titolo: 'Sonata facile, l’inizio', autore: moz + '1788 (sonata K 545)', bpm: 80,
    dx: ['C5(1)2 E5(3)1 G5(5)1', '>B4(2)1.5 C5(3).25 D5(4).25 C5(3)1 R1', '>A5(4)2 G5(3)1 C6(5)1', '>G5(4)1 F5(3).5 E5(2).25 F5(3).25 E5(2)1 R1',
      '>A4(1).5 ' + s16('B4(2) C5(3) D5(1) E5(2) F5(3) G5(4) A5(5) G5(4) F5(3) E5(2) D5(1) C5(3) B4(2) A4(1)'), '>G4(1).5 ' + s16('A4(2) B4(3) C5(1) D5(2) E5(3) F5(4) G5(5) F5(4) E5(3) D5(2) C5(1) B4(3) A4(2) G4(1)'),
      '>F4(1).5 ' + s16('G4(2) A4(3) B4(1) C5(2) D5(3) E5(4) F5(5) E5(4) D5(3) C5(2) B4(1) A4(3) G4(2) F4(1)'), '>E4(1).5 ' + s16('F4(2) G4(3) A4(1) B4(2) C5(3) D5(4) E5(5) D5(4) C5(3) B4(2) A4(1) G4(3) F4(2) E4(1)'),
      '>D4(1).5 ' + s16('E4(2) F4(3) G4(1) A4(2) B4(3) C#5(4) D5(5) >A4(1) B4(2) C#5(3) D5(1) E5(2) F5(3) G5(4)'), s16('>A5(3) B5(4) C6(5) B5(4) A5(3) G5(2) F5(1) E5(2) F5(1) G5(2) A5(3) G5(2) F5(1) E5(3) D5(2) C5(1)'),
      '>B4(1).5 G5(5).5 E5(3).5 C5(1).5 D5(2).5 G5(5).5 E5(3).5 C5(1).5', 'D5(2)1 >B4+D5+G5(1,2,5)1 >G4(1)1 R1'],
    sx: [alb('C4', 'G4', 'E4'), 'D4(4).5 G4(1).5 F4(2).5 G4(1).5 ' + KG, 'C4(5).5 A4(1).5 F4(2).5 A4(1).5 >' + KG, '>B3(5).5 G4(1).5 D4(3).5 G4(1).5 >' + KG,
      '>F4(1)1 R2 >F3+C4(5,1)1', '>E3+C4(5,1)1 R2 E3+C4(5,1)1', '>D3+C4(5,1)1 R2 D3+B3(5,1)1', '>C3+C4(5,1)1 R2 C3+E3(5,3)1', '>F3+A3(3,1)4', 'F3(3)1.5 G3(2).5 A3(1)1.5 F#3(3).5',
      '>' + s16('G2(5) B2(3) D3(2) G3(1) G2(5) C3(3) E3(2) G3(1) G2(5) B2(3) D3(2) G3(1) G2(5) C3(3) E3(2) G3(1)'), 'G2(5)1 G3(1)1 G2(5)1 R1'] });
  const N1 = 'G4(2)1 R.5 D4(1).5 G4(2)1 R.5 D4(1).5', N6 = '>G4(3).5 F#4(2).5 F#4(2)1.5 A4(4).5 C5(5).5 F#4(2).5', NP = 'G3(1)2 G3(1)2';
  B.serenata = brano({ titolo: 'Piccola serenata notturna, l’inizio', autore: moz + '1787 (K 525). Riduzione per pianoforte', bpm: 90,
    dx: [N1, 'G4(2).5 D4(1).5 G4(2).5 B4(3).5 D5(5)1 R1', '>C5(4)1 R.5 A4(2).5 C5(4)1 R.5 A4(2).5', 'C5(4).5 A4(2).5 F#4(1).5 A4(2).5 >D4(1)1 R1', '>G4(1).5 R.5 G4(1)1.5 B4(3).5 A4(2).5 G4(1).5', N6,
      'A4(4).5 G4(3).5 G4(3)1.5 B4(5).5 A4(4).5 G4(3).5', N6, 'G4(3).5 G4(3).5 F#4(2).5 E4(1).25 F#4(2).25 G4(3).5 G4(3).5 >A4(3).5 G4(2).25 A4(3).25', 'B4(4).5 B4(4).5 >C5(3).5 B4(2).25 C5(3).25 D5(4)1 R1'],
    sx: ['G3(3)1 R.5 D3(5).5 G3(3)1 R.5 D3(5).5', 'G3(3).5 D3(5).5 G3(3).5 B3(2).5 D4(1)1 R1', '>C4(1)1 R.5 A3(3).5 C4(1)1 R.5 A3(3).5', 'C4(1).5 A3(3).5 F#3(5).5 A3(3).5 >D3(5)1 R1', '>' + NP, NP, NP, NP, '>G3(3)1 A3(2)1 B3(1)1 F#3(4)1', 'G3(3)1 A3(2)1 B3(1)1 R1'] });

  /* ---------- Liszt, Liebestraum n. 3: il tema, in Do e semplificato (l'originale completo è in liszt.js) ---------- */
  const L4 = 'E4(3)2 E4(3)1 F4(4)2 E4(3)1', L6 = 'A3(1)1 B3(2)1 C4(3)1 E4(5)2 D4(4)1', L7 = 'C4(3)3 R2 G3(1)1', LL = t => ripeti(t.split(' ').map(x => x + '1').join(' '), 2);
  const LDO = LL('C2(5) G2(2) C3(1)'), LMI = LL('>E2(5) G#2(3) D3(1)'), LLA = LL('>A2(5) C#3(3) G3(1)'), LRE = LL('>D2(5) F#2(3) C3(1)'), LSOL = LL('>G2(5) B2(3) F3(1)');
  B.sogno = brano({ titolo: 'Sogno d’amore, il tema facile', autore: 'Franz Liszt, 1850 (Liebestraum n. 3). Riduzione facile in Do', battuta: 6, bpm: 90,
    dx: ['R5 G3(1)1', 'E4(3)3 E4(3)3', 'E4(3)5 E4(3)1', L4, 'E4(3)3 >A3(1)2 A3(1)1', L6, L7, 'E4(3)3 E4(3)3', 'E4(3)5 E4(3)1', L4, '>A4(5)5 A3(1)1', L6, 'C4(3)6'],
    sx: ['R6', LDO, LMI, LLA, LRE, LSOL, '>' + LDO, LDO, LMI, LLA, LRE, LSOL, '>C2(5)1 G2(2)1 C3(1)4'] });

  /* ---------- riscaldamenti ---------- */
  const R = [
    { fino: 2, titolo: 'Sciogli la destra', brano: brano({ titolo: 'Riscaldamento', bpm: 60, dx: dx('C D E F|G F E D|C E D F|E G F D|C4') }),
      testo: 'Ruota le spalle, scuoti le mani, poi suona piano e lento.' },
    { fino: 4, titolo: 'Una mano, poi l’altra', brano: brano({ titolo: 'Riscaldamento', bpm: 60, dx: dx('C D E F|G F E D|C4|R4|R4|R4'), sx: sx('R4|R4|R4|C D E F|G F E D|C4') }),
      testo: 'Prima la destra, poi la sinistra. Polsi morbidi.' },
    { fino: 8, titolo: 'Le due mani insieme', brano: brano({ titolo: 'Riscaldamento', bpm: 60, dx: dx('C D E F|G F E D|C E D F|E G F D|C4'), sx: sx('C D E F|G F E D|C E D F|E G F D|C4') }),
      testo: 'Le due mani suonano le stesse note, a un’ottava di distanza.' },
    { fino: 10, titolo: 'Accordi e cinque dita', brano: brano({ titolo: 'Riscaldamento', bpm: 60, dx: dx('C D E F|G F E D|E F G F|E D C2'),
      sx: ['C3+E3+G3(5,3,1)4', '>G2+B2+D3(5,3,1)4', '>A2+C3+E3(5,3,1)4', '>F2+A2+C3(5,3,1)4'] }), testo: 'Accordi morbidi a sinistra, dita sciolte a destra.' },
    { fino: 12, titolo: 'Scala di Do', brano: brano({ titolo: 'Riscaldamento', bpm: 60,
      dx: [...B.scalaDx.dx.slice(0, 4), ...pause(4)], sx: [...pause(4), ...B.scalaSx.sx.slice(0, 4)] }), testo: 'Una mano alla volta. Il pollice passa senza far saltare il polso.' }
  ];

  /* ---------- percorso ---------- */
  const S = [
    { t: 'Primi tasti', sotto: 'Postura e Do centrale', lezioni: [
      { t: 'Siediti e trova i Do', tipo: 'note', brano: 'tuttiIDo', fig: 'seduta', punti: [
        'Siediti sulla metà davanti dello sgabello, piedi a terra, spalle basse.',
        'I gomiti stanno all’altezza dei tasti o appena sopra.',
        'I tasti neri vanno a gruppi di due e di tre. Il Do è il tasto bianco subito a sinistra di ogni gruppo di due.',
        'Suona con l’indice i Do che si illuminano. Il primo e l’ultimo sono il Do centrale, vicino alla metà della tastiera.'] },
      { t: 'Do centrale con il pollice', tipo: 'note', brano: 'treDita', fig: 'dx', punti: [
        'Le dita hanno un numero: 1 è il pollice, 5 il mignolo.',
        'Curva la mano come se tenessi un’arancia e tieni il polso dritto.',
        'Pollice destro sul Do centrale, poi Re con il 2 e Mi con il 3.'] },
      { t: 'La posizione di Do', tipo: 'note', brano: 'cinqueDita', fig: 'dx', punti: [
        'Un dito per tasto: Do 1, Re 2, Mi 3, Fa 4, Sol 5.',
        'Le dita restano appoggiate anche quando non suonano.',
        'Il 4 è il dito più debole: non forzarlo, vai piano.'] },
      { t: 'Piccoli salti', tipo: 'note', brano: 'salti', fig: 'dx', punti: [
        'Ora salti un tasto, ma la mano resta ferma.',
        'Ogni dito cade sul suo tasto senza che tu debba guardare.',
        'Prova a tenere gli occhi sullo schermo e non sulle dita.'] } ] },
    { t: 'Prime melodie', sotto: 'Inno alla gioia, Fra Martino', lezioni: [
      { t: 'Inno alla gioia, prima metà', tipo: 'note', brano: 'innoMeta', fig: 'dx', punti: [
        'La melodia sale e scende per tasti vicini: quasi nessun salto.',
        'Si parte dal Mi, con il dito 3.',
        'Ascolta l’esempio una volta prima di provare.'] },
      { t: 'Inno alla gioia, intero', tipo: 'note', brano: 'inno', fig: 'dx', punti: [
        'La seconda metà è uguale alla prima, cambia solo la fine.',
        'La prima frase finisce sul Re, la seconda sul Do.'] },
      { t: 'Fra Martino, prima metà', tipo: 'note', brano: 'martinoMeta', fig: 'dx', punti: [
        'Ogni pezzetto si suona due volte: due frasi da imparare, non quattro.',
        '“Fra Martino” è Do Re Mi Do, “campanaro” è uguale. “Dormi tu?” è Mi Fa Sol.'] },
      { t: 'Fra Martino, intero', tipo: 'note', brano: 'martino', fig: 'dx', punti: [
        'In “suona le campane” serve il La: apri un po’ la mano verso destra e metti il 4 sul Sol e il 5 sul La.',
        'Scendi con 4, 3, 2 e arrivi al Do con il pollice.',
        'Nel finale usiamo il Sol alto. Quello basso, che è l’originale, arriva con la mano sinistra.'] } ] },
    { t: 'Mano sinistra e ritmo', sotto: 'Semiminima, minima, semibreve', lezioni: [
      { t: 'La sinistra in posizione di Do', tipo: 'note', brano: 'cinqueSinistra', fig: 'sx', punti: [
        'Mignolo sinistro sul Do un’ottava sotto il Do centrale, pollice sul Sol.',
        'I numeri sono a specchio: Do 5, Re 4, Mi 3, Fa 2, Sol 1.',
        'All’inizio la sinistra è più lenta. È normale.'] },
      { t: 'A tempo: la semiminima', tipo: 'ritmo', brano: 'semiminime', fig: 'valori', punti: [
        'La semiminima dura un tempo: una nota per ogni colpo del metronomo.',
        'Le note scendono verso la tastiera. Suona quando toccano il bordo dei tasti.',
        'Prima di partire senti quattro colpi: contali a voce.'] },
      { t: 'Minima e semibreve', tipo: 'ritmo', brano: 'lunghe', fig: 'valori', punti: [
        'La minima dura due tempi, la semibreve quattro.',
        'Tieni giù il tasto finché la nota non è finita.',
        'Conta “uno, due, tre, quattro” anche mentre tieni.'] },
      { t: 'La sinistra a tempo', tipo: 'ritmo', brano: 'passo', fig: 'sx', punti: [
        'Un piccolo brano solo per la mano sinistra.',
        'Se corri, abbassa il metronomo a 50. Per tre stelle serve il tempo consigliato.'] } ] },
    { t: 'Melodie a tempo', sotto: 'Metronomo a 60, mani alternate', lezioni: [
      { t: 'Inno alla gioia a tempo', tipo: 'ritmo', brano: 'inno', bpm: 60, fig: 'valori', punti: [
        'Le note le sai già: adesso contano i tempi.',
        'La nota finale di ogni frase è una minima: tienila due tempi.'] },
      { t: 'Al chiaro di luna', tipo: 'ritmo', brano: 'luna', bpm: 60, fig: 'dx', punti: [
        'Tre sole note: Do, Re, Mi.',
        'Nella seconda battuta ci sono due minime. Non anticipare.'] },
      { t: 'L’Inno con la sinistra', tipo: 'ritmo', brano: 'innoSinistra', fig: 'sx', punti: [
        'Stessa melodia, altra mano. Il Mi è sempre il dito 3.',
        'Provala prima senza tempo, poi con il metronomo.'] },
      { t: 'Domanda e risposta', tipo: 'ritmo', brano: 'domanda', fig: 'mani', punti: [
        'La destra chiede, la sinistra risponde. Mai insieme.',
        'Tieni pronte tutte e due le mani in posizione di Do.'] } ] },
    { t: 'Due mani insieme', sotto: 'Note lunghe e melodia', lezioni: [
      { t: 'Un Do che resta', tipo: 'ritmo', brano: 'doTenuto', fig: 'mani', punti: [
        'La sinistra tiene un Do per tutta la battuta, la destra suona la melodia.',
        'Le due mani partono insieme sul primo tempo.',
        'Prova prima una mano alla volta, con i pulsanti in alto.'] },
      { t: 'Due note a sinistra', tipo: 'ritmo', brano: 'dueBassi', fig: 'mani', punti: [
        'La sinistra alterna Do con il mignolo e Sol con il pollice.',
        'Cambia solo all’inizio della battuta.'] },
      { t: 'Inno alla gioia a due mani', tipo: 'ritmo', brano: 'innoDueMani', fig: 'mani', punti: [
        'Il primo brano vero con tutte e due le mani.',
        'Nell’ultima battuta la sinistra suona due note: Sol, poi Do.'] },
      { t: 'Mattina presto', tipo: 'ritmo', brano: 'mattina', fig: 'mani', punti: [
        'A sinistra arriva il Fa, con il dito 2.',
        'Do, Fa e Sol sono le basi dei tre accordi della prossima settimana.'] } ] },
    { t: 'Tre accordi', sotto: 'Do, Fa e Sol', lezioni: [
      { t: 'L’accordo di Do', tipo: 'note', brano: 'accordoDo', fig: 'dx', punti: [
        'Un accordo è formato da più note suonate insieme: Do, Mi e Sol.',
        'Dita 1, 3 e 5. Il 2 e il 4 restano sollevati, senza irrigidirsi.',
        'Lascia cadere il peso del braccio: le tre note partono insieme.'] },
      { t: 'Fa e Sol', tipo: 'note', brano: 'accordiFaSol', fig: 'dx', punti: [
        'La forma della mano non cambia: 1, 3, 5. Si sposta tutta insieme.',
        'Fa: Fa La Do. Sol: Sol Si Re.',
        'Guarda dove va il pollice, le altre dita seguono.'] },
      { t: 'Cambiare accordo a tempo', tipo: 'ritmo', brano: 'cambi', fig: 'dx', punti: [
        'Prima un accordo per battuta, poi due.',
        'Puoi lasciare l’accordo un attimo prima della fine per arrivare puntuale al prossimo.'] },
      { t: 'Jingle Bells', tipo: 'ritmo', brano: 'jingle', bpm: 66, fig: 'mani', punti: [
        'Melodia a destra, le note di base degli accordi a sinistra.',
        'Sono 16 battute, il brano più lungo finora. La prima metà ritorna quasi uguale.'] } ] },
    { t: 'Leggere le note', sotto: 'Pentagramma, chiavi, crome', lezioni: [
      { t: 'La chiave di violino', tipo: 'lettura', gioco: { chiavi: ['sol'], sol: [60, 67], quante: 15 }, fig: 'sol', punti: [
        'Cinque righe, quattro spazi. Più la nota è in alto, più il suono è acuto.',
        'Il ricciolo della chiave di violino avvolge la riga del Sol.',
        'Il Do centrale sta sotto, su una righetta tutta sua.'] },
      { t: 'La chiave di basso', tipo: 'lettura', gioco: { chiavi: ['fa'], fa: [48, 55], quante: 15 }, fig: 'fa', punti: [
        'Serve per la mano sinistra e per le note gravi.',
        'I due punti della chiave stanno sopra e sotto la riga del Fa.',
        'Il Do della tua sinistra sta nel secondo spazio dal basso.'] },
      { t: 'Le crome', tipo: 'ritmo', brano: 'crome', fig: 'valori', punti: [
        'La croma dura mezzo tempo: due crome in un colpo di metronomo.',
        'Conta “uno e due e tre e quattro e”.'] },
      { t: 'Fra Martino con le crome', tipo: 'ritmo', brano: 'martinoCrome', bpm: 60, fig: 'mani', punti: [
        '“Suona le campane” va in crome: adesso suona come lo conosci.',
        'Nel “din don dan” il Sol basso lo fa il pollice sinistro.'] } ] },
    { t: 'Leggere e contare', sotto: 'Punto di valore, due chiavi', lezioni: [
      { t: 'Le due chiavi insieme', tipo: 'lettura', gioco: { chiavi: ['sol', 'fa'], sol: [60, 72], fa: [48, 60], quante: 20 }, fig: 'pentagramma', punti: [
        'Guarda prima la chiave, poi la nota.',
        'Adesso ci sono anche La, Si e Do acuto.',
        'Il Do centrale sta in mezzo alle due chiavi.'] },
      { t: 'Il punto di valore', tipo: 'ritmo', brano: 'punto', fig: 'valori', punti: [
        'Il punto aggiunge metà della durata: semiminima con il punto = un tempo e mezzo.',
        'Di solito la segue una croma, che completa il secondo tempo.',
        'Conta “uno e due e”: la nota corta cade sull’ultima “e”.'] },
      { t: 'L’Inno come l’ha scritto Beethoven', tipo: 'ritmo', brano: 'innoVero', bpm: 66, fig: 'mani', punti: [
        'Ora che conosci crome e punto puoi suonare il ritmo vero.',
        'C’è anche la parte centrale. Alla sua fine, il Sol basso tocca al pollice sinistro.'] },
      { t: 'Leggi e suona', tipo: 'note', brano: 'leggi', nascosto: true, fig: 'pentagramma', punti: [
        'Niente tasti illuminati: leggi le note sul pentagramma.',
        'Righe sopra: mano destra. Righe sotto: mano sinistra.',
        'Se sbagli due volte la stessa nota, il tasto si illumina.'] } ] },
    { t: 'Il giro pop', sotto: 'Accordi a sinistra, pedale', lezioni: [
      { t: 'Quattro accordi a sinistra', tipo: 'note', brano: 'accordiSinistra', fig: 'sx', punti: [
        'Do, Sol, La minore, Fa: con questi quattro si accompagnano tantissime canzoni.',
        'La forma è sempre 5, 3, 1. Guarda il mignolo: è lui che dà il nome all’accordo.',
        'La minore ha un colore più malinconico. Sentilo.'] },
      { t: 'Il giro pop anni ’90', tipo: 'ritmo', brano: 'giro', fig: 'sx', batteria: true, punti: [
        'Un accordo per battuta, poi due.',
        'C’è una batteria leggera a tenerti il tempo.'] },
      { t: 'Finestre sul cortile', tipo: 'ritmo', brano: 'finestre', bpm: 60, fig: 'mani', punti: [
        'Giro pop a sinistra, melodia nella posizione di Do a destra.',
        'Prima la sinistra da sola, finché non la fai senza pensarci.'] },
      { t: 'Il pedale sustain', tipo: 'pedale', brano: 'pedale', fig: 'pedale', punti: [
        'È il pedale di destra: tallone a terra, premi con la punta del piede destro.',
        'Tiene il suono anche quando lasci i tasti, così hai il tempo di spostare la mano.',
        'Il trucco: suoni il nuovo accordo, poi alzi e riabbassi subito il pedale.'] } ] },
    { t: 'Stessa strada', sotto: 'Il duetto, parte per parte', lezioni: [
      { t: 'Stessa strada: la melodia', tipo: 'note', brano: 'stradaMelodia', fig: 'dx', punti: [
        'Strofa di 4 battute e ritornello di 7. Tutto in posizione di Do.',
        'La strofa parte dal Sol, con il mignolo.',
        'Qui la strofa la suoni una volta sola, nel brano completo sono due.'] },
      { t: 'La melodia a tempo', tipo: 'ritmo', brano: 'strada', suona: 'dx', bpm: 80, batteria: false, fig: 'dx', punti: [
        'Ordine completo: strofa, strofa, ritornello.',
        'Tu suoni la melodia, il basso lo faccio io.'] },
      { t: 'Il basso che salta', tipo: 'ritmo', brano: 'strada', suona: 'sx', bpm: 80, batteria: false, fig: 'sx', punti: [
        'Mignolo sulla nota bassa, pollice sulla stessa nota un’ottava sopra: 5, 1, 5, 1.',
        'La mano resta aperta a ottava e si sposta intera a ogni battuta.',
        'Se senti tensione nel polso, fermati e scuoti la mano.'] },
      { t: 'Il duetto', tipo: 'ritmo', brano: 'strada', suona: 'dx', duetto: true, fig: 'mani', punti: [
        'Scegli la parte: melodia o basso. L’altra la suono io, con la batteria.',
        'Siete in due? Scegli “In due”: chi sta a destra fa la melodia, chi sta a sinistra il basso.',
        'Tempo 100. Quando va bene, sali verso 120.'] } ] },
    { t: 'Oltre le cinque dita', sotto: 'Scala di Do, posizioni', lezioni: [
      { t: 'Il pollice passa sotto', tipo: 'note', brano: 'pollice', fig: 'pollice', punti: [
        'Per andare oltre il Sol, il pollice scivola sotto il 3 e prende il Fa.',
        'Muovi il pollice in anticipo, appena il 2 ha suonato.',
        'Al ritorno è il 3 che scavalca il pollice.'] },
      { t: 'Scala di Do, mano destra', tipo: 'ritmo', brano: 'scalaDx', fig: 'pollice', punti: [
        'Salendo: 1 2 3, 1 2 3 4 5. Scendendo: 5 4 3 2 1, 3 2 1.',
        'Il passaggio non si deve sentire: stesso volume su tutte le note.',
        'Dalla quinta battuta la scala va in crome.'] },
      { t: 'Scala di Do, mano sinistra', tipo: 'ritmo', brano: 'scalaSx', fig: 'sx', punti: [
        'Salendo: 5 4 3 2 1, 3 2 1. È la destra allo specchio.',
        'Salendo, il 3 scavalca il pollice per prendere il La.'] },
      { t: 'Cambi di posizione', tipo: 'note', brano: 'posizioni', fig: 'dx', spartito: true, punti: [
        'La mano si sposta in blocco. Il pollice trova il nuovo tasto, le altre dita seguono.',
        'Trucco: ribattere la stessa nota con un altro dito ti porta già nella nuova posizione.',
        'Arriva il primo tasto nero, il Fa♯: lo suona il dito 2.'] } ] },
    { t: 'Il primo concerto', sotto: 'Minuetto, base di batteria', lezioni: [
      { t: 'Minuetto: la melodia', tipo: 'note', brano: 'minuettoDx', fig: 'dx', spartito: true, punti: [
        'È in tre tempi, come un valzer lento. Il Fa è sempre diesis, cioè il tasto nero.',
        'Le battute da 9 a 14 sono uguali alle prime sei.',
        'Una battuta alla volta: è lungo, non c’è fretta.'] },
      { t: 'Minuetto: la destra a tempo', tipo: 'ritmo', brano: 'minuettoDx', bpm: 60, fig: 'dx', punti: [
        'Conta “uno, due, tre”, con un leggero accento sull’uno.',
        'Usa l’ultimo Sol della seconda battuta per preparare il salto al Mi.'] },
      { t: 'Minuetto in Sol', tipo: 'ritmo', brano: 'minuetto', bpm: 60, fig: 'mani', punti: [
        'La sinistra sta ferma in cinque tasti: Sol 5, La 4, Si 3, Do 2, Re 1.',
        'Prima mani separate, poi insieme a 50, poi a 60.',
        'È il tuo primo brano completo: suonalo a qualcuno.'] },
      { t: 'Suonare sopra una base', tipo: 'ritmo', brano: 'vento', bpm: 80, batteria: true, fig: 'mani', punti: [
        'Batteria e basso suonano con te. Non si fermano: se sbagli, rientra alla battuta dopo.',
        'È il giro pop della settimana 9, con una melodia in crome.',
        'Quando l’hai finito, accendi la base in “Suonata libera” e inventa.'] } ] }
  ];
  const LEZIONI = [];
  S.forEach((s, si) => { s.n = si + 1; s.lezioni.forEach((l, li) => {
    l.id = `${si + 1}.${li + 1}`; l.sett = si + 1; l.idx = LEZIONI.length;
    if (l.brano) { l.nomeBrano = l.brano; l.brano = B[l.brano]; }
    LEZIONI.push(l);
  }); });

  /* ---------- canzoni famose: fuori dal percorso, sempre aperte ----------
     livello: in che settimana del percorso si hanno le basi per suonarla.
     timbro: cosa scegliere sul pianoforte (pulsanti diretti o GM TIMBRE). */
  const GM = n => `Sul piano: GM TIMBRE ${n} (con la spia UP/DOWN spenta). Se il suono non torna, prova il numero accanto: alcuni piani contano da 0.`;
  const CANZONI = [
    { brano: 'stellina', livello: 5, fig: 'mani', timbro: 'Sul piano: pulsante PIANO. Per un suono da carillon prova GM TIMBRE 11.', punti: [
      'Tutta vicino al Do centrale. Il Sol lo prende il 4, così il La resta al mignolo.',
      'Dalla terza battuta la mano torna nella posizione di Do: Fa con il 4.',
      'La sinistra cambia nota a metà battuta. Prima impara la destra da sola.'] },
    { brano: 'auguri', livello: 8, fig: 'mani', timbro: 'Sul piano: pulsante PIANO.', punti: [
      'È in tre tempi. Ogni frase parte con due note “Tan-ti”: la prima lunga, la seconda cortissima.',
      'Si parte dal Sol con il pollice, quello sopra il Do centrale.',
      'Su “caro…” la mano salta in alto: il mignolo va sul Sol acuto.'] },
    { brano: 'santi', livello: 5, fig: 'mani', timbro: GM(57) + ' È la tromba.', punti: [
      'Tutta nella posizione di Do, come le prime settimane.',
      'Ogni frase parte dopo una pausa: conta “uno” e suona sul “due”.',
      'Le note lunghe sono il bello del brano: tienile fino in fondo.'] },
    { brano: 'astro', livello: 8, fig: 'mani', timbro: 'Sul piano: pulsante STRINGS, o PIANO per una versione più intima.', punti: [
      'Tre tempi, lento. Il ritmo “lunga-corta-media” di “Astro del ciel” torna sempre uguale.',
      'La mano cambia posizione più volte: le frecce sullo schermo ti dicono dove.',
      'A sinistra bastano tre note: Do, Fa e Sol.'] },
    { brano: 'elisa', gruppo: 'elisa', passo: 'Per cominciare', livello: 11, fig: 'dx', timbro: 'Sul piano: pulsante PIANO.', punti: [
      'Il Mi e il Re♯ si alternano con il 5 e il 4: il Re♯ è il tasto nero tra Re e Mi.',
      'Dopo il La la mano scende veloce al Do centrale: preparala mentre tieni il La.',
      'Va in crome e semicrome: impara prima con “Prova senza tempo”.'] },
    { brano: 'quinta', livello: 7, fig: 'dx', timbro: 'Sul piano: pulsante STRINGS. Sono gli archi dell’orchestra.', punti: [
      'Il famoso ta-ta-ta-taaa: tre note corte dopo una piccola pausa, poi una lunga.',
      'Il Re♯ è lo stesso tasto del Mi♭: nello spartito di Beethoven si chiama Mi♭.',
      'Pollice sul Re sopra il Do centrale, un dito per tasto contando anche i neri.'] },
    { brano: 'grieg', livello: 11, fig: 'dx', timbro: GM(46) + ' Sono gli archi pizzicati, come nell’originale.', punti: [
      'Pollice sul La sopra il Do centrale. È tutta in crome, come passi in punta di piedi.',
      'Nella seconda battuta arrivano due tasti neri: il Re♯ con il 4, il La♯ con il pollice.',
      'Parti lento. Nell’originale la musica accelera sempre di più: quando la sai, alza il metronomo.'] },
    { brano: 'toccata', livello: 11, fig: 'mani', timbro: 'Sul piano: pulsante CHURCH ORGAN.', punti: [
      'Prima la destra, poi la stessa frase un’ottava sotto con la sinistra. Alla fine, accordo di Re minore con tutte e due.',
      'Il La-Sol-La iniziale è velocissimo, poi la nota resta: lasciala suonare.',
      'Il Do♯ è il tasto nero tra Do e Re.'] },
    { brano: 'notte', livello: 11, fig: 'mani', timbro: 'Sul piano: GM TIMBRE 82, synth graffiante, o 81 più morbido. Con SPLIT, a sinistra prova il 39, basso synth.', punti: [
      'La destra non si sposta mai: Fa 1, Sol 2, Sol♯ 3, La♯ 4, Do 5. In uno spartito in Fa minore Sol♯ si chiama La♭ e La♯ si chiama Si♭.',
      'Il ritmo è sincopato: dividi ogni tempo in quattro parti e conta. Parti da 50 al minuto.',
      'La sinistra salta di ottava: mignolo in basso, pollice in alto. Prima Destra, poi Sinistra, poi Insieme.'] },
    { brano: 'elisaTema', gruppo: 'elisa', passo: 'Parte 1', livello: 12, fig: 'mani', punti: [
      'La sinistra entra solo quando la destra si ferma: le mani si passano la frase, non si accavallano.',
      'La sinistra apre la mano su un’ottava: La 5, Mi 2, La 1. Poi Mi 5, Mi 1, Sol♯ 2.',
      'Questo tema torna tante volte: imparato questo, hai già un bel pezzo del brano.'] },
    { brano: 'elisaMezzo', gruppo: 'elisa', passo: 'Parte 2', livello: 12, fig: 'mani', punti: [
      'La melodia scende a gradini: Mi, Re, Do. Ogni volta il pollice va a prendere una nota più in basso.',
      'Poi i Mi salgono di ottava in ottava passando da una mano all’altra: guarda i colori.',
      'Alla fine torna il tema della parte 1.'] },
    { brano: 'elisaFa', gruppo: 'elisa', passo: 'Parte 3', livello: 12, fig: 'mani', punti: [
      'È la parte più veloce: impara a 40 e a mani separate.',
      'Nelle note rapide il mignolo resta sul Sol acuto e il pollice si muove sotto.',
      'Il La♯ nello spartito si chiama Si♭: è lo stesso tasto. Le due notine all’inizio della frase sono abbellimenti, sfiorale.'] },
    { brano: 'elisaLa', gruppo: 'elisa', passo: 'Parte 4', livello: 12, fig: 'mani', punti: [
      'La sinistra ribatte sempre la stessa nota: polso morbido e tasti sfiorati, senza irrigidirti.',
      'La destra suona accordi lenti. Prepara la mano sopra i tasti prima di scendere.',
      'Se la sinistra si stanca, fermati e scuoti la mano.'] },
    { brano: 'elisaVolo', gruppo: 'elisa', passo: 'Parte 5', livello: 12, fig: 'mani', punti: [
      'La destra sale per tre ottave con lo stesso disegno: 1 2 3, poi il pollice passa sotto.',
      'La discesa usa tutti i tasti, bianchi e neri: 3 sui neri, 1 quasi sempre sui bianchi.',
      'Tre note per ogni tempo. Lentissimo, all’inizio.'] },
    { brano: 'elisaIntera', gruppo: 'elisa', passo: 'Tutto il brano', livello: 12, fig: 'mani', punti: [
      'Tutte le note del brano, a due mani e con i ritornelli.',
      'Il tema è lo stesso ogni volta: le parti nuove sono solo la 3, la 4 e la 5.',
      'Il tempo consigliato, 100 crome al minuto, è comodo. Dal vivo si suona più veloce.'] },
    { brano: 'primavera', gruppo: 'stagioni', passo: 'Primavera', livello: 6, fig: 'mani', timbro: 'Sul piano: pulsante STRINGS.', punti: [
      'È la melodia che conosci tutti: per quasi tutto il brano la mano sta nella posizione di Do.', 'Ogni frase si ripete: la prima volta forte, la seconda piano, come un’eco.', 'L’originale è in Mi maggiore, qui è in Do: niente tasti neri.'] },
    { brano: 'estate', gruppo: 'stagioni', passo: 'Estate', livello: 12, fig: 'mani', timbro: 'Sul piano: pulsante STRINGS.', punti: [
      'È il temporale. Il pollice ribatte la nota bassa, le altre dita scendono di un gradino a battuta.', 'Le scale veloci sono i lampi: imparale da sole, lentissime.', 'Nell’originale le note ribattute sono veloci il doppio: qui sono crome.'] },
    { brano: 'autunno', gruppo: 'stagioni', passo: 'Autunno', livello: 6, fig: 'mani', timbro: 'Sul piano: pulsante STRINGS.', punti: [
      'È una danza: note corte e leggere.', 'Quasi tutto sta tra Do e Sol. Solo a metà la mano si sposta in basso.', 'Anche qui la seconda frase è l’eco della prima.'] },
    { brano: 'caccia', gruppo: 'stagioni', passo: 'Autunno', livello: 7, fig: 'mani', timbro: GM(61) + ' Sono i corni.', punti: [
      'Tre tempi. Il Sol è un lampo appena prima del secondo tempo: ta… ta-ta, ta.', 'La mano destra non si sposta mai dalla posizione di Do.', 'La sinistra salta di ottava: mignolo in basso, pollice in alto.'] },
    { brano: 'inverno', gruppo: 'stagioni', passo: 'Inverno', livello: 12, fig: 'mani', timbro: 'Sul piano: GM TIMBRE 41 è il violino, oppure STRINGS.', punti: [
      'È il movimento lento intero: la pioggia vista da dentro, vicino al fuoco.', 'La melodia si muove tanto: segui i cambi di posizione, due battute alla volta.', 'La sinistra suona solo due note lunghe per battuta.'] },
    { brano: 'serenata', gruppo: 'mozart', passo: 'Il più facile', livello: 7, fig: 'mani', timbro: 'Sul piano: pulsante STRINGS.', punti: [
      'All’inizio le due mani suonano le stesse note, a un’ottava di distanza.', 'Il tasto nero è il Fa♯.', 'Rispetta le pause: sono loro a rendere il tema così deciso.'] },
    { brano: 'facile', gruppo: 'mozart', passo: 'Note originali', livello: 12, fig: 'mani', punti: [
      'Mozart la scrisse “per principianti”: le prime quattro battute sono alla tua portata, le scale arrivano dopo.', 'La sinistra fa sempre basso, alto, mezzo, alto: 5, 1, 3, 1. Tienila piano.', 'Le scale salgono e scendono con il pollice che passa sotto, come nella settimana 11.'] },
    { brano: 'turca', gruppo: 'mozart', passo: 'Note originali', livello: 12, fig: 'mani', punti: [
      'I gruppetti di quattro note scendono sempre 4, 3, 2, 1.', 'La sinistra fa “um-pa-pa-pa”: basso leggero e accordi corti.', 'Impara prima le battute 1-8, poi il resto. Le notine di abbellimento qui non ci sono.'] },
    { brano: 'sogno', gruppo: 'liszt', passo: 'Si parte da qui', livello: 9, fig: 'mani', punti: [
      'La melodia sta quasi tutta su poche note vicine: deve cantare, più forte dell’accompagnamento.', 'La sinistra apre l’accordo in tre note, sempre 5 poi verso il pollice.', 'Tieni il pedale e cambialo a ogni battuta.'] }
  ].map((c, i) => {
    const br = B[c.brano];
    return Object.assign(c, { id: 'c' + (i + 1), canzone: true, t: br.titolo, tipo: 'ritmo', nomeBrano: c.brano, brano: br, punti: [...c.punti, c.timbro || 'Sul piano: pulsante PIANO.'] });
  });

  const GRUPPI = [{ id: 'elisa', t: 'Per Elisa, intera', autore: 'Ludwig van Beethoven, 1810', sotto: 'Prima le parti, poi tutto il brano', quando: 'Dopo il percorso, a parti', intera: true },
    { id: 'stagioni', t: 'Le quattro stagioni', autore: 'Antonio Vivaldi, 1725', quando: 'Dalla settimana 6', sotto: 'I temi più famosi, ridotti per te da violini e archi. Fonte: spartiti Mutopia 301, 336, 350 e 351 (CC BY-SA)' },
    { id: 'mozart', t: 'Mozart', autore: 'Serenata, Sonata facile, Marcia turca', quando: 'Dalla settimana 7', sotto: 'Tre inizi celebri, dal più facile al più difficile' },
    { id: 'liszt', t: 'Sogno d’amore', autore: 'Franz Liszt, 1850', quando: 'Dalla settimana 9', sotto: 'Prima il tema facile, poi l’originale completo, che è da concertisti' }];
  GRUPPI.forEach(g => { g.lezioni = CANZONI.filter(c => c.gruppo === g.id); });

  const API = { NOMI, nome, nero, midi, leggiBattuta, eventi, durata, BRANI: B, RISCALDAMENTI: R, SETTIMANE: S, LEZIONI, CANZONI, GRUPPI };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else G.Dati = API;
})(typeof window !== 'undefined' ? window : globalThis);
