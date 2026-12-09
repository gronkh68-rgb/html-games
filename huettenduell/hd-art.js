// HD-ART – prozedurale Wesen-Porträts für Hüttenduell (eigene Vektorzeichnungen, Holzschnitt-Stil)
// Alle Illustrationen werden zur Laufzeit aus Formen generiert – pro Karte ein charakteristisches Wesen.
(function (root) {
  'use strict';
  // ------ Deterministischer Zufall (Seed pro Karten-ID) ------
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let s = seed >>> 0; return function () { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ------ Wesen-Definitionen: Familie + Merkmale ------
  // f: Maler (Körperbau), e: Augenglut, extra: Familienparameter
  const BEASTS = {
    squirrel:  { f: 'critter', ears: 'round', tail: 'fluff' },
    stoat:     { f: 'weasel' },
    wolf_cub:  { f: 'canine', pup: 1 },
    wolf:      { f: 'canine' },
    stunted:   { f: 'canine', gaunt: 1 },
    coyote:    { f: 'canine', lean: 1 },
    hound:     { f: 'canine', droop: 1 },
    alpha:     { f: 'canine', mane: 1 },
    direwolf:  { f: 'canine', big: 1, spikes: 1 },
    direpup:   { f: 'canine', pup: 1, spikes: 1 },
    raven_egg: { f: 'egg', crack: 1 },
    raven:     { f: 'corvid' },
    sparrow:   { f: 'songbird', crest: 1 },
    magpie:    { f: 'corvid', longTail: 1 },
    kingfisher:{ f: 'songbird', beak: 2 },
    vulture:   { f: 'raptor', bald: 1 },
    elk_fawn:  { f: 'deer', spots: 1, young: 1 },
    elk:       { f: 'deer', antler: 'flat' },
    pronghorn: { f: 'deer', antler: 'fork' },
    moose:     { f: 'deer', antler: 'palm', big: 1 },
    goat:      { f: 'deer', horns: 'curve' },
    mantis:    { f: 'mantis' },
    mantis_god:{ f: 'mantis', halo: 1 },
    hive:      { f: 'comb' },
    ant:       { f: 'ant' },
    ant_queen: { f: 'ant', winged: 1 },
    stinkbug:  { f: 'beetle' },
    cockroach: { f: 'beetle', flat: 1 },
    ringworm:  { f: 'worm' },
    frog:      { f: 'frog' },
    skink:     { f: 'lizard' },
    adder:     { f: 'serpent', hood: 1 },
    snapper:   { f: 'turtle' },
    rattler:   { f: 'serpent', rattle: 1 },
    ouro:      { f: 'serpent', ouroboros: 1 },
    mole:      { f: 'mole' },
    mole_man:  { f: 'moleman' },
    packrat:   { f: 'critter', trinkets: 1 },
    porcupine: { f: 'quilled' },
    mice:      { f: 'critter', twins: 1 },
    cat:       { f: 'feline', ninefold: 1 },
    beaver:    { f: 'beaver' },
    otter:     { f: 'weasel', swim: 1 },
    shark:     { f: 'shark' },
    grizzly:   { f: 'ursine', big: 1 },
    opossum:   { f: 'possum' },
    ratking:   { f: 'ratking' },
    skunk:     { f: 'critter', stripe: 1, bush: 1 },
    warren:    { f: 'warren' },
    bat:       { f: 'bat' },
    handtent:  { f: 'tentacle', fingers: 1 },
    mirrortent:{ f: 'tentacle', mirror: 1 },
    long_elk:  { f: 'deer', elong: 1, antler: 'none' },
    amalgam:   { f: 'amalgam' },
    geck:      { f: 'lizard', smile: 1 },
    urayuli:   { f: 'ursine', giant: 1, glow: 1 },
    pelt_rabbit:{ f: 'hide', spots: 1 },
    pelt_wolf: { f: 'hide' },
    pelt_gold: { f: 'hide', gold: 1 },
    boulder:   { f: 'rock' },
    frozen_opossum:{ f: 'possum', ice: 1 },
    skeleton:  { f: 'skeleton' },
    rabbit:    { f: 'critter', longEars: 1 },
    bee:       { f: 'bumble' },
    smoke:     { f: 'smoke' },
    starvation:{ f: 'gauntbeast' },
    death:     { f: 'grim' },
    dam:       { f: 'logs' },
    skink_tail:{ f: 'wriggle' }
  };

  const INK = '#241a10', INK2 = '#3d2c18';

  // ------ Zeichnen: primitive Bausteine auf einen Pfad-Kontext ------
  function el(tag, attrs) { return '<' + tag + ' ' + Object.keys(attrs).map(k => k + '="' + attrs[k] + '"').join(' ') + '/>'; }

  function shape(d, o) {
    o = o || {};
    return el('path', {
      d: d,
      fill: o.fill || 'none',
      stroke: o.stroke || INK,
      'stroke-width': o.sw == null ? 2.4 : o.sw,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    });
  }
  function glow(cx, cy, r, col, dim) {
    return el('circle', { cx, cy, r: r * 2, fill: col, opacity: 0.25 }) +
           el('circle', { cx, cy, r, fill: col, opacity: dim === true ? 0.85 : 1 });
  }
  function hatch(x, y, w, h, n, dy, drift) {
    let s = '';
    for (let i = 0; i < n; i++) s += el('line', { x1: x, y1: y + i * dy, x2: x + w + (drift ? i * drift : 0), y2: y + i * dy, stroke: INK, 'stroke-width': 0.7, opacity: 0.35 });
    return s;
  }

  // ------ Familien-Maler (je eigener Körperbau), auf 100x120 viewBox ------
  const PAINT = {
    canine(R, cfg) {
      const bw = cfg.big ? 16 : 12, bh = cfg.big ? 12 : 10, hy = 38, hx = 50, hs = cfg.big ? 15 : cfg.pup ? 11 : 12;
      let s = '';
      // Rumpf (seitlich, Brust vor)
      s += shape('M' + (hx - bw) + ',' + (hy + bh) + ' Q' + (hx - bw - 4) + ',' + (hy - 6) + ' ' + (hx - 2) + ',' + (hy - 2) + ' Q' + (hx + bw) + ',' + (hy - 8) + ' ' + (hx + bw) + ',' + (hy + bh) + ' Z', { fill: '#e7d9b8' });
      // Kopf
      const kx = hx + bw * 0.7, ky = hy - 14 - (cfg.big ? 4 : 0);
      s += shape('M' + (kx - hs) + ',' + ky + ' q' + hs / 2 + ',' + (-hs) + ' ' + hs + ',0 q4,' + hs * 0.7 + ' ' + hs * 0.5 + ',' + hs * 1.1 + ' l' + (-hs * 0.6) + ',' + hs * 0.5 + ' h' + (-hs * 1.2) + ' l' + (-hs * 0.6) + ',' + (-hs * 0.6) + ' Z', { fill: '#e7d9b8' });
      // Schnauze
      s += shape('M' + (kx + hs * 0.6) + ',' + (ky + hs * 0.7) + ' l' + hs * 0.9 + ',' + hs * 0.25 + ' l' + (-hs * 0.7) + ',' + hs * 0.5 + ' Z', { fill: '#efe3c4', sw: 1.6 });
      s += el('circle', { cx: kx + hs * 1.55, cy: ky + hs * 0.95, r: 1.6, fill: INK });
      // Ohren (Spitz oder Hängeohr)
      if (cfg.droop) {
        s += shape('M' + (kx - hs * 0.7) + ',' + (ky - hs * 0.6) + ' q-2,' + hs * 1.4 + ' ' + hs * 0.5 + ',' + hs * 1.5 + ' l2,-3 Z', { fill: '#d8c7a0' });
      } else {
        s += shape('M' + (kx - hs * 0.75) + ',' + (ky - hs * 0.4) + ' l' + (-hs * 0.35) + ',' + (-hs * 0.9) + ' l' + hs * 0.75 + ',' + hs * 0.25 + ' Z', { fill: '#d8c7a0' });
        s += shape('M' + (kx + hs * 0.2) + ',' + (ky - hs * 0.55) + ' l' + hs * 0.15 + ',' + (-hs * 0.95) + ' l' + hs * 0.55 + ',' + hs * 0.55 + ' Z', { fill: '#d8c7a0' });
      }
      // Mähne / Zackenfell
      if (cfg.mane || cfg.spikes) {
        let m = 'M' + (kx - hs * 1.1) + ',' + (ky + hs * 0.2);
        const n = cfg.mane ? 5 : 4;
        for (let i = 0; i < n; i++) m += ' l3,-4 l2.5,3 ';
        s += shape(m, { sw: 1.8, fill: 'none' });
      }
      // Beine
      const lg = cfg.pup ? 8 : 12;
      s += shape('M' + (hx - bw + 3) + ',' + (hy + bh) + ' l0,' + lg + ' m4,' + (-lg) + ' l0,' + lg + ' m' + (bw * 2 - 10) + ',' + (-lg) + ' l0,' + lg + ' m4,' + (-lg) + ' l0,' + lg, { sw: 3 });
      // Schwanz
      if (cfg.lean) s += shape('M' + (hx - bw) + ',' + (hy + 2) + ' q-8,-2 -10,-8', { sw: 3 });
      else s += shape('M' + (hx - bw) + ',' + (hy + 2) + ' q-12,' + (cfg.gaunt ? 0 : -8) + ' -8,' + (cfg.gaunt ? 6 : -14), { sw: cfg.big ? 7 : 5, stroke: '#d8c7a0' });
      // Augen (gluten)
      s += glow(kx + hs * 0.25, ky - hs * 0.05, 2.1, '#ffbf4d', 'e1');
      s += glow(kx - hs * 0.45, ky - hs * 0.05, 2.1, '#ffbf4d', 'e2');
      if (cfg.gaunt) s += hatch(hx - bw, hy + 2, bw * 1.6, 8, 4, 2.6);
      return s;
    },
    critter(R, cfg) {
      // kleines stumpfnasiges Tier, frontal, sitzend
      let s = '';
      const bx = 50, by = 66, bw = cfg.bush ? 14 : 11;
      s += shape('M' + (bx - bw) + ',' + (by + 22) + ' q-4,-24 ' + bw + ',-26 q' + bw + ',2 ' + bw + ',26 Z', { fill: '#e9dcbb' });
      const hy = by - 18, hs = cfg.longEars ? 12 : 9;
      s += el('circle', { cx: bx, cy: hy, r: hs, fill: '#efe3c4', stroke: INK, 'stroke-width': 2.2 });
      if (cfg.longEars) {
        s += shape('M' + (bx - 4) + ',' + (hy - hs) + ' q-6,-18 1,-21 q5,3 4,20 Z', { fill: '#e2d3ac' });
        s += shape('M' + (bx + 5) + ',' + (hy - hs) + ' q7,-17 0,-21 q-5,3 -4,20 Z', { fill: '#e2d3ac' });
      } else if (cfg.ears === 'round') {
        s += el('circle', { cx: bx - hs * 0.8, cy: hy - hs * 0.85, r: 4, fill: '#dccfa8', stroke: INK, 'stroke-width': 1.8 });
        s += el('circle', { cx: bx + hs * 0.8, cy: hy - hs * 0.85, r: 4, fill: '#dccfa8', stroke: INK, 'stroke-width': 1.8 });
      }
      // Nase & Zähne
      s += el('circle', { cx: bx, cy: hy + 2, r: 1.7, fill: INK });
      s += shape('M' + (bx - 3) + ',' + (hy + 6.5) + ' l0,3 m3,-3 l0,3', { sw: 1.2 });
      if (cfg.twins) {
        // zweite Maus dahinter
        s += el('circle', { cx: bx + 18, cy: hy + 6, r: 7, fill: '#e2d3ac', stroke: INK, 'stroke-width': 2, opacity: 0.85 });
        s += glow(bx + 16, hy + 4, 1.6, '#ffbf4d', 't1'); s += glow(bx + 20, hy + 4, 1.6, '#ffbf4d', 't2');
      }
      // buschiger Streifen
      if (cfg.stripe) s += shape('M' + bx + ',' + (by - 8) + ' l0,26', { sw: 3, stroke: '#b8a37a' });
      if (cfg.bush) s += shape('M' + (bx + bw) + ',' + (by + 20) + ' q14,-6 10,-18', { sw: 6, stroke: '#d8c7a0' });
      if (cfg.trinkets) {
        s += el('circle', { cx: bx - 16, cy: by + 14, r: 3.4, fill: '#c9a23c', stroke: INK, 'stroke-width': 1.4 });
        s += shape('M' + (bx - 24) + ',' + (by + 20) + ' q6,-8 12,-2', { sw: 2 });
        s += el('rect', { x: bx - 26, y: by + 6, width: 7, height: 5, fill: '#b9a577', stroke: INK, 'stroke-width': 1.3, transform: 'rotate(-8 ' + (bx - 22) + ' ' + (by + 8) + ')' });
      }
      s += glow(bx - 3.4, hy - 1, 1.8, '#ffbf4d', 'c1'); s += glow(bx + 3.4, hy - 1, 1.8, '#ffbf4d', 'c2');
      return s;
    },
    weasel(R, cfg) {
      let s = '';
      // langer gestreckter Körper in S-Kurve
      const pts = 'M14,78 Q30,66 46,72 T80,60 Q92,54 90,42';
      s += shape(pts + ' Q96,34 86,30 Q76,30 76,40 Q78,48 66,52 T30,64 Q18,70 14,78 Z', { fill: '#ead9b4' });
      // Kopf rechts oben
      s += el('circle', { cx: 88, cy: 34, r: 7.5, fill: '#efe3c4', stroke: INK, 'stroke-width': 2.2 });
      s += el('circle', { cx: 95, cy: 36, r: 1.4, fill: INK });
      s += shape('M82,28 l-3,-5 l5,1.5 Z', { fill: '#d8c7a0', sw: 1.4 });
      s += shape('M92,26 l1,-5 l3,4 Z', { fill: '#d8c7a0', sw: 1.4 });
      s += glow(86, 32, 1.8, '#ffbf4d', 'w1'); s += glow(91, 31.5, 1.8, '#ffbf4d', 'w2');
      if (cfg.swim) s += el('path', { d: 'M6,96 q10,-6 22,-2 M40,98 q12,-6 24,-1 M70,98 q12,-5 22,-1', stroke: '#3a4a5a', fill: 'none', 'stroke-width': 2.2, 'stroke-linecap': 'round', opacity: 0.7 });
      return s;
    },
    feline(R, cfg) {
      let s = '';
      s += shape('M28,88 q-2,-26 22,-28 q26,-2 28,26 Z', { fill: '#e9dcbb' });
      s += el('circle', { cx: 62, cy: 44, r: 13, fill: '#efe3c4', stroke: INK, 'stroke-width': 2.4 });
      // Dreiecksohren
      s += shape('M52,34 l-2,-10 l8,5 Z M72,34 l2,-10 l-8,5 Z', { fill: '#ddd0a9' });
      // Schnurrhaarlinien
      s += shape('M58,50 l-8,2 m10,1 l-8,3 m20,-6 l8,2 m-10,1 l8,3', { sw: 1, opacity: 0.6 });
      // Katzen-Augen (Schlitz, blassgrün glühend)
      s += glow(56.5, 42, 2, '#b7ff9e', 'f1'); s += glow(67.5, 42, 2, '#b7ff9e', 'f2');
      s += shape('M56.5,40.5 l0,3 M67.5,40.5 l0,3', { sw: 1.1, stroke: '#1d3524' });
      // Schwanz mit Neun-Trossen-Andeutung
      s += shape('M28,86 q-14,-2 -16,-14', { sw: 4.5, stroke: '#d8c7a0' });
      if (cfg.ninefold) { for (let i = 0; i < 3; i++) s += el('circle', { cx: 12 - i * 4, cy: 70 - i * 6, r: 2.4, fill: 'none', stroke: INK, 'stroke-width': 1, opacity: 0.5 - i * 0.12 }); }
      return s;
    },
    ursine(R, cfg) {
      const k = cfg.giant ? 1.35 : cfg.big ? 1.15 : 1;
      let s = '';
      s += shape('M' + (50 - 24 * k) + ',' + 92 + ' q' + (-4 * k) + ',' + (-40 * k) + ' ' + (24 * k) + ',' + (-40 * k) + ' q' + (26 * k) + ',2 ' + (24 * k) + ',' + (40 * k) + ' Z', { fill: '#e0d1ab' });
      s += el('circle', { cx: 50, cy: 92 - 44 * k, r: 12 * k, fill: '#e7d9b4', stroke: INK, 'stroke-width': 2.6 });
      s += el('ellipse', { cx: 50, cy: 92 - 44 * k + 4 * k, rx: 5 * k, ry: 3.6 * k, fill: '#c9b68a', stroke: INK, 'stroke-width': 1.4 });
      // kleine Rundohren
      s += el('circle', { cx: 50 - 10 * k, cy: 92 - 53 * k, r: 3.4 * k, fill: '#d8c7a0', stroke: INK, 'stroke-width': 1.8 });
      s += el('circle', { cx: 50 + 10 * k, cy: 92 - 53 * k, r: 3.4 * k, fill: '#d8c7a0', stroke: INK, 'stroke-width': 1.8 });
      // Krallen angedeutet
      s += shape('M' + (50 - 16 * k) + ',80 l-2,5 m6,-5 l-2,5 m6,-5 l-2,5', { sw: 1.4 });
      const ec = cfg.glow ? '#8fdcff' : '#ffbf4d';
      s += glow(50 - 4.4 * k, 92 - 46 * k, 2 * k, ec, 'u1'); s += glow(50 + 4.4 * k, 92 - 46 * k, 2 * k, ec, 'u2');
      if (cfg.giant) s += hatch(50 - 20 * k, 60, 40 * k, 26, 6, 4.4);
      return s;
    },
    deer(R, cfg) {
      const e = cfg.elong ? 26 : 0;    // längerer Hals
      let s = '';
      s += shape('M30,92 q-2,-22 20,-24 l0,-' + (8 + e) + ' q14,' + (-2 - e) + ' 16,' + (6 + e) + ' l0,' + (26 + e) + ' Z', { fill: '#e7d9b4' });
      // Kopf oben am Hals
      const hx = 66, hy = 92 - 32 - e;
      s += shape('M' + (hx - 6) + ',' + (hy + 4) + ' q6,-8 14,-3 l8,2 q3,4 -2,7 l-8,1 q-6,4 -10,-1 Z', { fill: '#efe3c4' });
      // Geweih
      if (cfg.antler === 'flat') s += shape('M' + (hx + 2) + ',' + (hy - 4) + ' q2,-14 10,-18 m2,10 q8,-6 12,-4 m-14,12 q10,-4 14,-1', { sw: 2.2 });
      else if (cfg.antler === 'palm') s += shape('M' + (hx + 1) + ',' + (hy - 4) + ' q0,-16 8,-20 q10,-2 12,6 q-8,2 -8,8 q-6,-2 -6,6 Z', { fill: '#d8c7a0', sw: 2 });
      else if (cfg.antler === 'fork') s += shape('M' + (hx + 2) + ',' + (hy - 3) + ' l4,-12 m0,4 l6,-5 m-6,9 l7,-2', { sw: 2.2 });
      else if (cfg.horns === 'curve') s += shape('M' + (hx + 1) + ',' + (hy - 4) + ' q-1,-10 6,-13 m-2,13 q4,-9 10,-10', { sw: 2.4 });
      // Pigmentflecken beim Kalb
      if (cfg.spots) { for (let i = 0; i < 5; i++) s += el('circle', { cx: 36 + (i % 3) * 7, cy: 74 + Math.floor(i / 3) * 8, r: 1.5, fill: '#b8a37a' }); }
      s += shape('M' + (hx + 12) + ',' + (hy + 3) + ' l3,1', { sw: 1.6 });   // Nase
      s += glow(hx + 6, hy + 1, 1.7, '#ffbf4d', 'd1'); s += glow(hx + 11, hy, 1.7, '#ffbf4d', 'd2');
      // schlanker Gang, Fluchtfantasie
      s += shape('M36,92 l-2,8 m6,-8 l0,8 m14,-26 l0,26 m6,-26 l1,26', { sw: 3 });
      if (cfg.elong) s += hatch(40, 66, 24, 20, 4, 5);
      return s;
    },
    corvid(R, cfg) {
      let s = '';
      // Vogel:坐end, Gefieder gegliedert
      s += shape('M36,86 q-4,-26 20,-30 q18,-2 22,14 q2,10 -6,16 Z', { fill: '#ded0a8' });
      // Flügel-Federschichten
      s += shape('M42,58 q16,-4 28,8 m-30,2 q14,-2 26,8 m-28,3 q12,0 22,7', { sw: 1.6, opacity: 0.75 });
      s += el('circle', { cx: 74, cy: 44, r: 8.5, fill: '#e7d9b4', stroke: INK, 'stroke-width': 2.4 });
      // Schwanz
      const tl = cfg.longTail ? 26 : 14;
      s += shape('M36,84 l-' + tl + ',' + (tl * 0.35) + ' l' + (tl + 4) + ',' + (tl * 0.15 - 2) + ' Z', { fill: '#d3c49c' });
      s += glow(72, 42, 2, '#ffbf4d', 'r1');
      return s;
    },
    songbird(R, cfg) {
      let s = '';
      s += shape('M34,82 q-2,-20 18,-24 q16,-2 18,12 q1,8 -8,12 Z', { fill: '#e2d3ac' });
      s += el('circle', { cx: 68, cy: 50, r: 7, fill: '#eadcbc', stroke: INK, 'stroke-width': 2.2 });
      const bk = cfg.beak === 2 ? 12 : 6;
      s += shape('M74,50 l' + bk + ',1.5 l-' + bk + ',2.5 Z', { fill: '#c9a23c', sw: 1.5 });
      if (cfg.crest) s += shape('M64,44 l2,-6 l3,5 Z', { fill: '#d8c7a0', sw: 1.4 });
      s += glow(66, 48, 1.7, '#ffbf4d', 's1');
      s += shape('M40,86 l0,7 m6,-7 l0,7', { sw: 1.8 });
      return s;
    },
    raptor(R, cfg) {
      let s = '';
      s += shape('M26,88 q0,-30 26,-34 q22,-2 26,16 l-4,18 Z', { fill: '#ded0a8' });
      s += shape('M40,60 q18,-6 32,10 m-34,4 q16,-4 30,9', { sw: 1.8, opacity: 0.8 });
      const bk = cfg.bald ? 13 : 10;
      s += el('circle', { cx: 78, cy: 42, r: 8.5, fill: '#e2d3ac', stroke: INK, 'stroke-width': 2.4 });
      s += shape('M86,42 l10,3 l-10,4 Z', { fill: '#c9a23c', sw: 1.6 });
      s += el('circle', { cx: 76, cy: 40, r: 2.2, fill: '#1c1712' });
      s += glow(76, 40, 2.4, '#ffb03a', 'v1');
      return s;
    },
    mantis(R, cfg) {
      let s = '';
      // stehende Fangschrecke: aufgerichteter Th thorax, gefaltete Fangarme
      s += shape('M50,50 q-6,10 -4,34 l8,0 q4,-22 6,-32 Z', { fill: '#dbe7bd' });
      s += el('polygon', { points: '50,48 44,30 58,32', fill: '#cfe0ad', stroke: INK, 'stroke-width': 2 });
      s += shape('M52,54 q16,2 18,10 q-2,6 -12,4 q-8,-2 -8,-10 Z', { fill: '#cfe0ad' });  // Fangarm
      s += shape('M58,58 l14,8', { sw: 2 });
      // Beine
      s += shape('M46,84 l-10,10 m14,-10 l2,10 m6,-10 l8,10', { sw: 2 });
      // Dreieckskopf, Facettenaugen
      s += el('polygon', { points: '50,30 42,20 58,22', fill: '#e4eec6', stroke: INK, 'stroke-width': 2 });
      s += glow(46.5, 23.5, 2, '#9effa8', 'm1'); s += glow(54.5, 24, 2, '#9effa8', 'm2');
      if (cfg.halo) s += el('ellipse', { cx: 50, cy: 13, rx: 11, ry: 3, fill: 'none', stroke: '#d8b93c', 'stroke-width': 1.8, opacity: 0.9 });
      return s;
    },
    ant(R, cfg) {
      let s = '';
      const seg = 'M28,84 a9,7 0 1,0 0.1,0 M46,72 a10,8 0 1,0 0.1,0 M66,58 a8,6.5 0 1,0 0.1,0';
      s += el('circle', { cx: 28, cy: 86, r: 9, fill: '#c76b3a', stroke: INK, 'stroke-width': 2.2 });
      s += el('circle', { cx: 48, cy: 72, r: 8, fill: '#d3803f', stroke: INK, 'stroke-width': 2.2 });
      s += el('circle', { cx: 66, cy: 56, r: 7, fill: '#c76b3a', stroke: INK, 'stroke-width': 2.2 });
      s += shape('M34,80 L42,76 M54,66 L60,61', { sw: 1.8 });
      s += shape('M70,52 l8,-6 m-6,10 l9,-2', { sw: 1.6 });  // Fühler
      s += shape('M24,94 l-4,6 m8,-6 l0,6 m8,-18 l-8,4 m12,-4 l-2,6', { sw: 1.8 });
      if (cfg.winged) s += shape('M40,64 q-10,-18 4,-24 q6,8 8,18 Z M56,56 q-8,-18 6,-22 q5,8 6,16 Z', { fill: 'rgba(220,225,235,.5)', sw: 1.6 });
      s += glow(66, 54, 1.8, '#ffb03a', 'a1');
      return s;
    },
    beetle(R, cfg) {
      let s = '';
      s += el('ellipse', { cx: 50, cy: 72, rx: cfg.flat ? 18 : 14, ry: cfg.flat ? 11 : 16, fill: '#d3ab63', stroke: INK, 'stroke-width': 2.4 });
      s += shape('M50,56 ' + (cfg.flat ? 'l2,32' : 'l0,32'), { sw: 1.6 });   // Decken Naomihte
      // Halsschild
      s += el('ellipse', { cx: 50, cy: 48, rx: 8, ry: 5.5, fill: '#c08e45', stroke: INK, 'stroke-width': 2 });
      s += el('circle', { cx: 50, cy: 40, r: 4.5, fill: '#8a5a26', stroke: INK, 'stroke-width': 1.8 });
      s += shape('M46,37 l-4,-4 m8,3 l0,-5 m4,6 l4,-4', { sw: 1.4 });
      // Beinchen
      s += shape('M36,66 l-10,-4 m10,10 l-11,2 m13,6 l-9,7 m28,-21 l10,-4 m-10,10 l11,2 m-13,6 l9,7', { sw: 1.6 });
      s += glow(47.5, 40, 1.4, '#ffd23f', 'b1'); s += glow(52.5, 40, 1.4, '#ffd23f', 'b2');
      if (!cfg.flat) s += hatch(38, 60, 10, 22, 5, 4.4, 1);
      return s;
    },
    worm(R, cfg) {
      let s = '';
      s += shape('M14,84 q8,-10 16,0 t16,0 t16,0 t16,-6', { sw: 5, stroke: '#dba787' });
      s += shape('M16,80 q8,-8 15,0', { sw: 1.4, opacity: 0.6 });
      // Ringsegmente
      s += shape('M26,80 l0,7 M40,78 l0,8 M54,78 l0,8 M68,74 l2,7', { sw: 1.2, opacity: 0.7 });
      s += glow(80, 74, 1.6, '#ffb03a', 'gw');
      return s;
    },
    frog(R, cfg) {
      let s = '';
      s += el('ellipse', { cx: 50, cy: 78, rx: 20, ry: 13, fill: '#b9c77f', stroke: INK, 'stroke-width': 2.6 });
      // hervorgetriebene Augen oben
      s += el('circle', { cx: 40, cy: 60, r: 6.5, fill: '#c7d48e', stroke: INK, 'stroke-width': 2.2 });
      s += el('circle', { cx: 62, cy: 60, r: 6.5, fill: '#c7d48e', stroke: INK, 'stroke-width': 2.2 });
      s += glow(40, 60, 2, '#ffe08a', 'fg1'); s += glow(62, 60, 2, '#ffe08a', 'fg2');
      // breites Maul
      s += shape('M36,70 q14,8 30,0', { sw: 2 });
      // Hinterbeine
      s += shape('M30,84 q-10,6 -6,12 q8,2 12,-6 M72,84 q10,6 6,12 q-8,2 -12,-6', { fill: '#b9c77f', sw: 2.2 });
      return s;
    },
    serpent(R, cfg) {
      let s = '';
      if (cfg.ouroboros) {
        s += el('circle', { cx: 50, cy: 66, r: 20, fill: 'none', stroke: '#c9a86b', 'stroke-width': 8 });
        s += el('circle', { cx: 50, cy: 66, r: 20, fill: 'none', stroke: INK, 'stroke-width': 1.6, opacity: 0.7 });
        // Kopf, der sich in den Schwanz beißt
        s += el('circle', { cx: 50, cy: 44, r: 7.5, fill: '#d8bd85', stroke: INK, 'stroke-width': 2.4 });
        s += shape('M57,46 l7,2 m-7,3 l6,3', { sw: 1.6 });
        s += shape('M56,42 q6,-4 4,-9', { sw: 1.6 });
        s += glow(46, 41, 1.9, '#a8ffe0', 'o1');
        s += el('path', { d: 'M50,66 m0,-7 a7,7 0 1,1 -7,7', fill: 'none', stroke: '#8a6a3a', 'stroke-width': 1.2, opacity: 0.6 });
        return s;
      }
      s += shape('M18,92 Q30,74 46,78 T78,64 Q88,58 86,48', { sw: 7, stroke: '#c9ad72' });
      s += shape('M20,89 Q32,73 47,76', { sw: 1.4, opacity: 0.55 });
      if (cfg.hood) s += shape('M78,52 q-10,-2 -12,-10 q4,-8 12,-6 q9,1 10,9 q0,6 -10,7 Z', { fill: '#d3b877', sw: 2.2 });
      else s += el('circle', { cx: 84, cy: 44, r: 7, fill: '#d8bd85', stroke: INK, 'stroke-width': 2.2 });
      // gespaltene Zunge
      s += shape('M90,48 l7,3 m-7,-3 l2,-5 m-2,5 l4,1', { sw: 1.4, stroke: '#a33c2a' });
      // Rasselschwanz
      if (cfg.rattle) { for (let i = 0; i < 3; i++) s += el('circle', { cx: 16 - i * 4, cy: 92 + i, r: 3.2 - i * 0.5, fill: '#c9ad72', stroke: INK, 'stroke-width': 1.4 }); }
      // Zeichnung: Rhomben
      s += shape('M40,80 l5,-4 l5,4 l-5,4 Z M56,74 l5,-4 l5,4 l-5,4 Z', { fill: 'none', sw: 1.4, opacity: 0.8 });
      const ec = cfg.death ? '#ff5a4d' : '#ffd23f';
      s += glow(cfg.hood ? 82 : 86, cfg.hood ? 42 : 42, 1.9, '#ffd23f', 'se1');
      return s;
    },
    lizard(R, cfg) {
      let s = '';
      s += shape('M22,84 q10,-12 24,-10 q18,2 24,-8 q4,-8 12,-8', { sw: 5.5, stroke: '#b0bd6e' });
      s += shape('M24,81 q10,-9 22,-7', { sw: 1.4, opacity: 0.6 });
      s += el('circle', { cx: 84, cy: 56, r: 6.5, fill: '#c2ce82', stroke: INK, 'stroke-width': 2.2 });
      s += shape('M80,50 l-3,-6 l6,2 Z', { fill: '#aab668', sw: 1.4 });
      s += shape('M88,50 l3,-6 l-6,2 Z', { fill: '#aab668', sw: 1.4 });
      if (cfg.smile) s += shape('M81,59 q4,3 7,0', { sw: 1.5 });
      s += glow(82, 55, 1.7, '#b7ff9e', 'l1');
      return s;
    },
    turtle(R, cfg) {
      let s = '';
      s += el('ellipse', { cx: 50, cy: 64, rx: 24, ry: 17, fill: '#8a6a3a', stroke: INK, 'stroke-width': 2.6 });
      // Panzerplatte
      s += shape('M32,58 h36 M34,70 h32 M50,48 v32 M38,52 l6,26 m18,-26 l-6,26', { sw: 1.4, opacity: 0.75 });
      s += el('ellipse', { cx: 50, cy: 84, rx: 20, ry: 6, fill: '#b0a374', stroke: INK, 'stroke-width': 2 });
      // Schnapperkopf seitlich vorn
      s += el('circle', { cx: 26, cy: 76, r: 7, fill: '#b0a374', stroke: INK, 'stroke-width': 2.2 });
      s += shape('M19,77 l-6,1.5 l6,2 Z', { fill: '#b0a374', sw: 1.5 });
      s += glow(24, 74, 1.8, '#ffd23f', 'tk1');
      return s;
    },
    mole(R, cfg) {
      let s = '';
      s += el('ellipse', { cx: 50, cy: 74, rx: 18, ry: 14, fill: '#c8b08a', stroke: INK, 'stroke-width': 2.6 });
      // Schaufelhände
      s += shape('M34,86 q-8,4 -10,10 l8,0 q2,-4 6,-6 Z M66,86 q8,4 10,10 l-8,0 q-2,-4 -6,-6 Z', { fill: '#b89c72', sw: 2 });
      s += el('circle', { cx: 50, cy: 56, r: 8, fill: '#d3bd93', stroke: INK, 'stroke-width': 2.2 });
      s += el('circle', { cx: 50, cy: 51, r: 2, fill: INK });   // Schnauznase
      // blinde Lid-Augen
      s += shape('M45,55 q2,2 4,0 m4,0 q2,2 4,0', { sw: 1.2, opacity: 0.8 });
      s += shape('M42,60 l-4,-2 m5,4 l-4,2 M58,60 l4,-2 m-5,4 l4,2', { sw: 1, opacity: 0.7 });  // Tasthaare
      s += hatch(38, 68, 10, 14, 3, 4.6, 1);
      return s;
    },
    moleman(R, cfg) {
      let s = '';
      // klein-knikrige Figur mit Laterne
      s += shape('M40,44 q-8,18 -4,40 l28,0 q4,-22 -4,-40 Z', { fill: '#c8b08a' });
      s += el('circle', { cx: 50, cy: 36, r: 11, fill: '#d3bd93', stroke: INK, 'stroke-width': 2.4 });
      s += el('ellipse', { cx: 50, cy: 41, rx: 5, ry: 3.4, fill: '#b89c72', stroke: INK, 'stroke-width': 1.4 });
      s += shape('M40,30 l-3,-8 l6,3 Z M60,30 l3,-8 l-6,3 Z', { fill: '#b89c72', sw: 1.5 });
      s += shape('M42,58 q8,4 16,0', { sw: 1.6, opacity: 0.6 });  // Bart/Fell angedeutet
      // Laterne in der Hand
      s += shape('M68,56 l6,0 l0,10 l-6,0 Z', { fill: '#c9a23c', sw: 1.6 });
      s += el('circle', { cx: 71, cy: 61, r: 2.6, fill: '#ffd23f' });
      s += el('circle', { cx: 71, cy: 61, r: 5.5, fill: 'url(#ge1)' });
      s += shape('M68,66 l-2,18 m6,-18 l2,18', { sw: 2 });       // Beine
      s += glow(46, 34, 1.8, '#ffd9a0', 'mm1'); s += glow(54, 34, 1.8, '#ffd9a0', 'mm2');
      return s;
    },
    quilled(R, cfg) {
      let s = '';
      s += el('ellipse', { cx: 52, cy: 78, rx: 17, ry: 12, fill: '#d8c7a0', stroke: INK, 'stroke-width': 2.4 });
      s += el('circle', { cx: 34, cy: 70, r: 7.5, fill: '#e2d3ac', stroke: INK, 'stroke-width': 2.2 });
      // Stachel-Fächer
      for (let i = 0; i < 9; i++) {
        const a = -80 + i * 20, rad = a * Math.PI / 180;
        const x1 = 52 + Math.cos(rad) * 14, y1 = 72 + Math.sin(rad) * 12, x2 = 52 + Math.cos(rad) * 30, y2 = 72 + Math.sin(rad) * 26;
        s += shape('M' + x1 + ',' + y1 + ' L' + x2 + ',' + y2, { sw: 1.8, stroke: '#8a6a3a' });
      }
      s += glow(32, 68, 1.6, '#ffd23f', 'q1');
      return s;
    },
    beaver(R, cfg) {
      let s = '';
      s += el('ellipse', { cx: 48, cy: 72, rx: 19, ry: 14, fill: '#a9855a', stroke: INK, 'stroke-width': 2.6 });
      s += el('circle', { cx: 30, cy: 62, r: 9, fill: '#b89268', stroke: INK, 'stroke-width': 2.4 });
      // Nagezähne
      s += shape('M24,68 l0,5 m4,-5 l0,5', { sw: 2, stroke: '#f5eed7' });
      // flacher Schwanz
      s += shape('M66,78 q18,4 22,-2 q2,-6 -8,-6 q-10,0 -14,4 Z', { fill: '#7a5c3c', sw: 2.2 });
      s += shape('M72,72 l2,6 m5,-8 l1,7', { sw: 1, opacity: 0.6 });
      // Holzhackspeil
      s += shape('M58,94 l16,-4 l-2,4 Z', { fill: '#c9a86b', sw: 1.6 });
      s += glow(27, 60, 1.8, '#ffd23f', 'bv1'); s += glow(33, 60, 1.8, '#ffd23f', 'bv2');
      return s;
    },
    shark(R, cfg) {
      let s = '';
      s += shape('M14,70 Q34,50 58,52 Q82,54 92,68 Q80,80 58,80 Q34,82 14,70 Z', { fill: '#b9bec6', sw: 2.4 });
      s += shape('M58,52 q-2,-16 10,-20 q2,10 4,18 Z', { fill: '#a8adb8', sw: 2 });
      s += shape('M34,80 l-8,12 m12,-10 l-2,12', { sw: 2 });
      s += shape('M62,80 l8,10 m2,-12 l6,9', { sw: 2 });
      // Kiemen
      s += shape('M46,58 l-3,14 m8,-15 l-3,16 m8,-16 l-2,14', { sw: 1.2, opacity: 0.7 });
      // kaltes Auge
      s += el('circle', { cx: 80, cy: 64, r: 2.6, fill: '#101418' });
      s += glow(80, 64, 3, '#9ecbff', 'sh1');
      return s;
    },
    possum(R, cfg) {
      let s = '';
      s += el('ellipse', { cx: 50, cy: 72, rx: 17, ry: 12, fill: '#c3c3bd', stroke: INK, 'stroke-width': 2.4 });
      s += el('circle', { cx: 32, cy: 64, r: 8.5, fill: '#cfcfc8', stroke: INK, 'stroke-width': 2.4 });
      // nackte Ohren
      s += el('circle', { cx: 28, cy: 54, r: 4, fill: '#d8b8a8', stroke: INK, 'stroke-width': 1.8 });
      s += el('circle', { cx: 37, cy: 52, r: 4, fill: '#d8b8a8', stroke: INK, 'stroke-width': 1.8 });
      // hagere Schnauze
      s += shape('M24,66 l-8,3 l8,3 Z', { fill: '#cfcfc8', sw: 1.6 });
      s += glow(28, 62, 1.7, '#ffbf4d', 'p1');
      // nackter Schwanz
      s += shape('M66,76 q14,4 16,-4', { sw: 3, stroke: '#b08a76' });
      if (cfg.ice) {
        // Eisbrocken drumherum
        s += shape('M22,96 l10,-10 l12,4 l8,-8 l12,10 Z', { fill: 'rgba(190,225,245,.45)', sw: 1.8 });
        s += shape('M34,86 l4,8 m10,-10 l2,9', { sw: 1.4, stroke: '#7ab8d8', opacity: 0.8 });
      }
      return s;
    },
    ratking(R, cfg) {
      let s = '';
      // drei ineinander verknotete Ratten
      for (let i = 0; i < 3; i++) {
        const ox = i * 12 - 12, oy = i * 5 - 5, rot = i * 40 - 30;
        s += '<g transform="translate(' + ox + ',' + oy + ') rotate(' + rot + ' 50 70)">' +
             el('ellipse', { cx: 50, cy: 70, rx: 13, ry: 9, fill: '#b8ad96', stroke: INK, 'stroke-width': 2 }) +
             el('circle', { cx: 35, cy: 66, r: 6.5, fill: '#c3b8a0', stroke: INK, 'stroke-width': 2 }) +
             glow(33, 64, 1.4, '#ffbf4d', 'rk' + i) + '</g>';
      }
      // Schwanzknoten
      s += shape('M60,62 q16,-8 12,6 q14,2 6,10', { sw: 2, opacity: 0.8 });
      return s;
    },
    warren(R, cfg) {
      let s = '';
      s += shape('M14,94 q6,-20 18,-22 l-4,-6 q6,-6 10,2 l12,-2 q-4,8 -6,8 q14,4 20,20 Z', { fill: '#a8926a', sw: 2.4 });
      // Erdhügel + Eingang
      s += el('ellipse', { cx: 50, cy: 92, rx: 26, ry: 6, fill: '#8a744e', stroke: INK, 'stroke-width': 1.8 });
      s += el('ellipse', { cx: 50, cy: 88, rx: 9, ry: 7, fill: '#241a10' });
      // Langohr lugt heraus
      s += shape('M46,82 q-2,-12 2,-14 m6,14 q3,-10 0,-14', { sw: 2, stroke: '#c3b8a0' });
      s += el('circle', { cx: 50, cy: 84, r: 4, fill: '#c3b8a0', stroke: INK, 'stroke-width': 1.6 });
      s += glow(49, 83.4, 1.2, '#ffbf4d', 'wa1');
      return s;
    },
    bat(R, cfg) {
      let s = '';
      // hängende Chiroptere
      s += shape('M50,26 l-3,10 l6,0 Z', { fill: '#8a7a62', sw: 1.6 });
      s += el('circle', { cx: 50, cy: 42, r: 6.5, fill: '#a89478', stroke: INK, 'stroke-width': 2.2 });
      // große Flügelohren
      s += shape('M44,38 l-4,-8 l6,3 Z M56,38 l4,-8 l-6,3 Z', { fill: '#96836a', sw: 1.5 });
      // Flughäute
      s += shape('M44,50 Q20,46 12,64 Q26,62 32,72 Q40,66 46,72 Z M56,50 Q80,46 88,64 Q74,62 68,72 Q60,66 54,72 Z', { fill: '#7a6a52', sw: 2 });
      s += shape('M46,54 Q34,54 28,62 M54,54 Q66,54 72,62', { sw: 1, opacity: 0.6 });
      s += glow(47.5, 41, 1.5, '#ff6b4d', 'ba1'); s += glow(52.5, 41, 1.5, '#ff6b4d', 'ba2');
      return s;
    },
    tentacle(R, cfg) {
      let s = '';
      const col = cfg.mirror ? '#9fb8c8' : '#c8a8b8';
      if (cfg.fingers) {
        // fingernder Arm von unten
        for (let i = 0; i < 5; i++) {
          const dx = i * 7 - 14, bend = (i % 2 ? 1 : -1) * 6;
          s += shape('M' + (50 + dx) + ',96 q' + bend + ',-24 ' + (bend + 2) + ',-40', { sw: 5, stroke: col });
          s += el('circle', { cx: 52 + dx + bend, cy: 55, r: 2.8, fill: col, stroke: INK, 'stroke-width': 1.4 });
        }
      } else {
        // gespiralter Tentakel + Spiegelglas
        s += shape('M20,94 Q30,60 52,54 q18,-4 22,8 q2,8 -8,10 q-8,1 -9,-6', { sw: 6, stroke: col });
        s += el('ellipse', { cx: 68, cy: 34, rx: 12, ry: 16, fill: 'rgba(200,230,240,.35)', stroke: '#4a6a7a', 'stroke-width': 1.6 });
        s += shape('M62,26 l10,18 m2,-14 l-10,14', { sw: 0.8, stroke: '#4a6a7a', opacity: 0.7 });
      }
      // Saugnäpfe
      for (let i = 0; i < 4; i++) s += el('circle', { cx: 36 + i * 8, cy: 88 - i * 7, r: 1.6, fill: 'rgba(60,40,60,.5)' });
      return s;
    },
    egg(R, cfg) {
      let s = '';
      s += el('ellipse', { cx: 50, cy: 66, rx: 16, ry: 21, fill: '#ece2c8', stroke: INK, 'stroke-width': 2.6 });
      // Fleckigkeit
      for (let i = 0; i < 7; i++) s += el('circle', { cx: 40 + (i * 37) % 22, cy: 52 + (i * 53) % 28, r: 1.7, fill: '#b8a37a', opacity: 0.7 });
      if (cfg.crack) {
        s += shape('M44,52 l4,6 l-3,4 l5,6', { sw: 1.6, stroke: '#7a6444' });
        s += glow(50, 46, 2.2, '#ffd23f', 'eg1');
      }
      s += el('ellipse', { cx: 50, cy: 90, rx: 14, ry: 4, fill: 'rgba(30,20,10,.35)' });
      return s;
    },
    hide(R, cfg) {
      let s = '';
      const col = cfg.gold ? '#e8c766' : '#d3c49c';
      // Fellstatte (genagelt)
      s += shape('M26,38 q-8,26 2,44 q22,8 44,0 q10,-18 2,-44 q-24,-8 -48,0 Z', { fill: col, sw: 2.4 });
      // Tatzen-Abbildung
      s += el('ellipse', { cx: 50, cy: 62, rx: 10, ry: 8, fill: 'rgba(90,60,30,.25)' });
      for (let i = 0; i < 4; i++) s += el('circle', { cx: 42 + i * 5.5, cy: 51, r: 2.4, fill: 'rgba(90,60,30,.25)' });
      // Nägel
      [[30, 40], [70, 40], [30, 78], [70, 78]].forEach(p => { s += el('circle', { cx: p[0], cy: p[1], r: 1.6, fill: '#55504a' }); });
      if (cfg.spots) for (let i = 0; i < 6; i++) s += el('circle', { cx: 38 + (i * 41) % 26, cy: 44 + (i * 29) % 12, r: 2, fill: '#f5eed7', opacity: 0.8 });
      if (cfg.gold) s += el('ellipse', { cx: 50, cy: 64, rx: 30, ry: 26, fill: 'none', stroke: '#caa22c', 'stroke-width': 1.6, opacity: 0.8 });
      return s;
    },
    rock(R, cfg) {
      let s = '';
      s += shape('M18,90 L30,56 L44,44 L64,48 L84,72 L80,90 Z', { fill: '#9a958c', sw: 2.6 });
      s += shape('M30,56 L52,60 L64,48 M52,60 L46,90', { sw: 1.6, opacity: 0.7 });
      s += hatch(24, 62, 50, 22, 4, 6, 1.5);
      return s;
    },
    skeleton(R, cfg) {
      let s = '';
      s += el('circle', { cx: 50, cy: 42, r: 13, fill: '#efe6cf', stroke: INK, 'stroke-width': 2.6 });
      s += el('ellipse', { cx: 50, cy: 50, rx: 7, ry: 5, fill: '#e0d5b8', stroke: INK, 'stroke-width': 1.6 });
      s += el('circle', { cx: 45, cy: 41, r: 3.4, fill: '#1c1712' });
      s += el('circle', { cx: 55, cy: 41, r: 3.4, fill: '#1c1712' });
      s += glow(45, 41, 3.4, '#ffbf4d', 'sk1', 1); s += glow(55, 41, 3.4, '#ffbf4d', 'sk2', 1);
      // Brustkorb
      s += shape('M38,60 h24 M38,67 h24 M40,74 h20', { sw: 1.8 });
      s += shape('M40,58 q-4,10 0,18 M60,58 q4,10 0,18', { sw: 1.8 });
      s += shape('M50,55 l0,22', { sw: 1.8 });
      return s;
    },
    bumble(R, cfg) {
      let s = '';
      s += el('ellipse', { cx: 50, cy: 68, rx: 10, ry: 8, fill: '#d3a538', stroke: INK, 'stroke-width': 2 });
      s += shape('M43,68 q7,4 14,0 m-14,-4 q7,4 14,0', { sw: 1.8, stroke: '#3a2c14' });
      s += el('circle', { cx: 50, cy: 56, r: 5, fill: '#3a2c14', stroke: INK, 'stroke-width': 1.6 });
      s += shape('M44,70 l-6,4 m16,-4 l6,4', { sw: 1.2 });
      s += shape('M46,60 q-8,-10 -16,-6 M56,60 q8,-10 16,-6', { fill: 'rgba(220,225,235,.45)', sw: 1.4 });
      return s;
    },
    comb(R, cfg) {
      let s = '';
      // Wabenträger mit hängenden Zellen
      s += shape('M22,40 h56 l-6,44 h-44 Z', { fill: '#d3ab5c', sw: 2.4 });
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
        const x = 30 + c * 11 + (r % 2) * 5, y = 50 + r * 11;
        s += el('polygon', { points: x + ',' + (y - 4) + ' ' + (x + 4.5) + ',' + (y - 1.5) + ' ' + (x + 4.5) + ',' + (y + 2.5) + ' ' + x + ',' + (y + 5) + ' ' + (x - 4.5) + ',' + (y + 2.5) + ' ' + (x - 4.5) + ',' + (y - 1.5), fill: 'rgba(120,80,20,.25)', stroke: INK, 'stroke-width': 1 });
      }
      s += glow(50, 62, 3, '#ffd23f', 'hv1', 1);
      return s;
    },
    smoke(R, cfg) {
      let s = '';
      for (let i = 0; i < 4; i++) {
        const y = 88 - i * 17, w = 26 - i * 4;
        s += shape('M' + (50 - w) + ',' + y + ' q' + w / 2 + ',-12 ' + w + ',0 q' + (w / 3) + ',' + (-10) + ' ' + (w / 2) + ',0', { sw: 2.2, stroke: 'rgba(90,80,70,' + (0.85 - i * 0.15) + ')' });
      }
      s += glow(50, 36, 3.2, '#d8c8b0', 'sm1', 1);
      return s;
    },
    gauntbeast(R, cfg) {
      let s = '';
      // abgemergerte Bestie: hervorstehende Rippen, hängender Kopf
      s += shape('M30,88 q-4,-24 10,-34 q16,-10 28,2 l4,10 l-6,2 l-4,-8 q-12,-8 -22,0 q-10,8 -6,28 Z', { fill: '#cdc3a8', sw: 2.4 });
      s += shape('M40,58 l-1,16 m7,-18 l-1,18 m7,-18 l-1,17', { sw: 1.6, opacity: 0.8 });
      s += el('circle', { cx: 72, cy: 52, r: 6.5, fill: '#d8ceb4', stroke: INK, 'stroke-width': 2.2 });
      s += shape('M76,55 l8,1.5 l-8,2.5 Z', { fill: '#d8ceb4', sw: 1.4 });
      s += glow(70, 50, 1.8, '#ff5a4d', 'gb1');
      s += shape('M30,88 l-2,7 m6,-7 l0,7 m8,-30 l2,-8', { sw: 2.4 });
      return s;
    },
    grim(R, cfg) {
      let s = '';
      // Sense schwingende Todesgestalt
      s += shape('M50,52 q-10,14 -6,38 l14,0 q6,-24 -2,-38 Z', { fill: '#2e2620' });
      s += el('circle', { cx: 50, cy: 42, r: 10, fill: '#efe6cf', stroke: INK, 'stroke-width': 2.4 });
      s += el('circle', { cx: 46.5, cy: 41, r: 2.6, fill: '#1c1712' });
      s += el('circle', { cx: 53.5, cy: 41, r: 2.6, fill: '#1c1712' });
      s += glow(46.5, 41, 2.6, '#ff5a4d', 'gr1', 1); s += glow(53.5, 41, 2.6, '#ff5a4d', 'gr2', 1);
      s += shape('M62,90 L70,30', { sw: 2.6, stroke: '#6a5438' });
      s += shape('M70,30 q14,-2 18,8 q-10,-2 -18,2 Z', { fill: '#c3c3bd', sw: 2 });
      return s;
    },
    logs(R, cfg) {
      let s = '';
      [[34, 76], [52, 76], [43, 62], [61, 62], [52, 48]].forEach((p, i) => {
        s += '<g transform="rotate(' + (i % 2 ? 4 : -4) + ' ' + p[0] + ' ' + p[1] + ')">' +
             el('rect', { x: p[0] - 12, y: p[1] - 6, width: 24, height: 12, rx: 5.5, fill: '#a9855a', stroke: INK, 'stroke-width': 2 }) +
             el('circle', { cx: p[0] - 8, cy: p[1], r: 3.4, fill: '#c9a86b', stroke: INK, 'stroke-width': 1.4 }) + '</g>';
      });
      return s;
    },
    wriggle(R, cfg) {
      let s = '';
      s += shape('M20,70 q14,-14 28,-4 t30,2', { sw: 5, stroke: '#b0bd6e' });
      s += el('circle', { cx: 78, cy: 68, r: 4, fill: '#b0bd6e', stroke: INK, 'stroke-width': 1.8 });
      s += shape('M30,68 l0,6 m14,-8 l2,7 m14,-4 l0,6', { sw: 1.2, opacity: 0.7 });
      return s;
    },
    amalgam(R, cfg) {
      let s = '';
      // zusammengesetztes Wesen: Wolfskopf, Vogelflügel, Schlangenfläche
      s += shape('M34,84 q-4,-22 16,-26 q22,-4 24,12 l-4,14 Z', { fill: '#cfc3a0', sw: 2.4 });
      s += shape('M40,58 Q24,50 20,34 Q34,40 44,50 Z', { fill: '#bdb08c', sw: 2 });
      s += shape('M64,60 Q80,54 84,38 Q70,44 60,52 Z', { fill: '#bdb08c', sw: 2 });
      s += el('circle', { cx: 68, cy: 52, r: 8, fill: '#ddd0ab', stroke: INK, 'stroke-width': 2.2 });
      s += shape('M75,53 l9,2 l-9,3 Z', { fill: '#ddd0ab', sw: 1.5 });
      s += glow(65.5, 50, 1.8, '#ffb03a', 'am1');
      s += el('path', { d: 'M42,86 q10,8 20,0', stroke: '#8a7a5c', fill: 'none', 'stroke-width': 3, 'stroke-linecap': 'round' });
      return s;
    }
  };

  // ------ Pergament-Untermalung ------
  function parchment(R, w, h, id, dark) {
    let s = '';
    // Grundfläche mit Flecken
    const base = dark ? '#cbbb95' : '#e6dab8';
    const base2 = dark ? '#b5a37c' : '#d5c69e';
    s += el('rect', { x: 0, y: 0, width: w, height: h, fill: base });
    // unregelmäßiger Brauneinlauf
    for (let i = 0; i < 5; i++) {
      const cx = R() * w, cy = R() * h, rr = 8 + R() * 22;
      s += el('circle', { cx, cy, r: rr, fill: base2, opacity: 0.35 + R() * 0.25 });
    }
    // Stockflecken am Rand
    for (let i = 0; i < 3; i++) {
      const cx = R() < 0.5 ? R() * 12 : w - R() * 12, cy = R() * h;
      s += el('circle', { cx, cy, r: 4 + R() * 9, fill: '#9a7d4e', opacity: 0.18 + R() * 0.12 });
    }
    return s;
  }

  // ------ Öffentliche API ------
  function art(c) {
    const id = c && c.id ? c.id : '';
    let spec = BEASTS[id];
    if (!spec) {
      // Unbekannte (z. B. Bearbeitete Todeskarte): Heuristik über Namens-/ID-Fragmente
      const hay = ((c && c.n) || id).toLowerCase() + ' ' + id;
      const guess = [/wolf|welp|hund|kojote|fuchs/.test(hay) ? 'canine' : null, /rabe|rav|vogel|spatz|elst|eisvod/.test(hay) ? 'corvid' : null, /schlange|natter|otter/.test(hay) ? 'serpent' : null, /familie|maus/.test(hay) ? 'critter' : null].filter(Boolean)[0] || 'amalgam';
      spec = { f: guess };
    }
    const R = rng(hash(id + '|' + (c && c.n || '') + '|' + (c && c.atk) + 'x' + (c && c.hp)));
    const uidSuffix = Math.abs(hash(id)) % 9999;
    let body = PAINT[spec.f](R, spec) || '';
    return '<svg class="hdart" viewBox="0 0 100 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<defs>' +
      '<filter id="fp' + uidSuffix + '"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0.2 0 0 0 0 0.14 0 0 0 0 0.06 0 0 0 0.06 0"/></filter>' +
      '<filter id="fv' + uidSuffix + '"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="2" seed="' + (uidSuffix % 20) + '"/><feDisplacementMap in="SourceGraphic" scale="2.4"/></filter>' +
      '<radialGradient id="g' + uidSuffix + '" r="50%"><stop offset="0%" stop-color="#fff3c0" stop-opacity=".9"/><stop offset="45%" stop-color="#ffbf4d" stop-opacity=".35"/><stop offset="100%" stop-color="#ffbf4d" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="ge' + uidSuffix + '" r="50%"><stop offset="0%" stop-color="#ffdf90" stop-opacity=".8"/><stop offset="100%" stop-color="#ffdf90" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="gv' + uidSuffix + '" cx="50%" cy="42%" r="75%"><stop offset="0%" stop-color="#fff" stop-opacity="0"/><stop offset="78%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#1a0f05" stop-opacity=".38"/></radialGradient>' +
      '</defs>' +
      parchment(R, 100, 120, uidSuffix, c && c.opp) +
      body +
      // Papierkorn + Randfläche über allem
      el('rect', { x: 0, y: 0, width: 100, height: 120, filter: 'url(#fp' + uidSuffix + ')', opacity: 0.5 }) +
      el('rect', { x: 0, y: 0, width: 100, height: 120, fill: 'url(#gv' + uidSuffix + ')' }) +
      // haariger Pinselstrahl-Rand
      el('rect', { x: 1.2, y: 1.2, width: 97.6, height: 117.6, fill: 'none', stroke: 'rgba(60,40,16,.55)', 'stroke-width': 1.6, filter: 'url(#fv' + uidSuffix + ')' }) +
      '</svg>';
  }

  root.HDART = { art: art };
})(typeof window !== 'undefined' ? window : this);
