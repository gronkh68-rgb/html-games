/* Sternenwiege – Regelwerk (ohne Oberfläche).
   Alle Spieler teilen ein Sonnensystem. Jeder hat einen Planeten, füllt ihn mit Wasser, Atmosphäre und Boden und lässt Leben darauf gedeihen.
   Jede Runde ist eine Epoche (Millionen Jahre). Am Ende gewinnt, wer das vielfältigste Leben hat.            */
(function (root) {
  'use strict';
  var SW = {};
  var EPOCHS = 6, ACTIONS = 3, WIN_GROUPS = 3;
  SW.EPOCHS = EPOCHS; SW.cfg = { actions: 5, water: 2, gas: 2, soil: 2, pick: 3, draw: 3, hand: 4, startTok: 2, startE: 1, bioN: 2, income: 2 };
  SW.EPOCH_NAMES = [['Urgestein', 'vor 4,5 Mrd. Jahren'], ['Urozean', 'vor 4,0 Mrd.'], ['Sauerstoff', 'vor 2,4 Mrd.'], ['Landgang', 'vor 450 Mio.'], ['Tierwelt', 'vor 250 Mio.'], ['Vielfalt', 'heute']];
  SW.TOK = { H: ['Wasserstoff', 'H'], C: ['Kohlenstoff', 'C'], O: ['Sauerstoff', 'O'], N: ['Stickstoff', 'N'] };
  SW.ORBIT = [['Innere Bahn', 7, 'Sonnennähe: startet mit Atmosphäre 1, +1 Energie und +1 Rohstoff je Epoche, aber Wasser verdunstet früher'], ['Mittlere Bahn', 5, 'Ausgewogen: startet mit 1 Biomolekül'], ['Äußere Bahn', 4, 'Eisreich: startet mit 2 Wasser und +1 Rohstoff je Epoche']];      // Grundtemperatur je Bahn
  // Lebensformen: Gruppe, Rolle (p Erzeuger, k Verbraucher, z Zersetzer), ab Epoche, Anforderungen (Mindestwerte), Kosten, Punkte, Wirkung je Epoche, Merkmale
  var S = {
    urzelle: { n: 'Urzellen', ic: '🦠', g: 'mikro', r: 'p', e: 1, req: { w: 1 }, cost: { bio: 1 }, pts: 1, prod: {}, tr: ['anaerob'] },
    algen: { n: 'Blaualgen', ic: '🟢', g: 'pflanze', r: 'p', e: 2, req: { w: 3, t: [2, 9] }, cost: { bio: 1, E: 1 }, pts: 2, prod: { a: 1 }, tr: [] },
    plankton: { n: 'Plankton', ic: '🦐', g: 'wasser', r: 'k', e: 2, req: { w: 4, a: 1 }, cost: { bio: 1 }, pts: 2, prod: {}, tr: ['fragil'], needs: ['algen'] },
    moos: { n: 'Moos', ic: '🌿', g: 'pflanze', r: 'p', e: 3, req: { w: 3, a: 2, b: 1 }, cost: { bio: 1, E: 1 }, pts: 3, prod: { b: 1 }, tr: [] },
    koralle: { n: 'Korallen', ic: '🪸', g: 'wasser', r: 'k', e: 3, req: { w: 7, a: 2, t: [3, 8], moon: 1 }, cost: { bio: 1, E: 1 }, pts: 4, prod: {}, tr: ['fragil'] },
    fisch: { n: 'Fische', ic: '🐟', g: 'wasser', r: 'k', e: 3, req: { w: 5, a: 2 }, cost: { bio: 2 }, pts: 4, prod: {}, tr: [], needs: ['algen'] },
    farn: { n: 'Farne', ic: '🌱', g: 'pflanze', r: 'p', e: 4, req: { w: 4, a: 3, b: 3 }, cost: { bio: 1, E: 1 }, pts: 4, prod: { a: 1 }, tr: [] },
    pilz: { n: 'Pilze', ic: '🍄', g: 'pilz', r: 'z', e: 4, req: { b: 3, w: 3 }, cost: { bio: 1 }, pts: 3, prod: { b: 1 }, tr: [], needs: ['moos'] },
    insekt: { n: 'Insekten', ic: '🐛', g: 'wirbellos', r: 'k', e: 4, req: { a: 4, b: 3 }, cost: { bio: 2 }, pts: 4, prod: {}, tr: ['fragil'], needs: ['farn'] },
    amphibie: { n: 'Amphibien', ic: '🐸', g: 'land', r: 'k', e: 4, req: { w: 4, b: 3, a: 3 }, cost: { bio: 2 }, pts: 5, prod: {}, tr: [], needs: ['fisch'] },
    reptil: { n: 'Reptilien', ic: '🦎', g: 'land', r: 'k', e: 5, req: { a: 4, b: 3, t: [3, 9] }, cost: { bio: 2, E: 1 }, pts: 5, prod: {}, tr: ['hitze'], needs: ['insekt'] },
    vogel: { n: 'Vögel', ic: '🦅', g: 'luft', r: 'k', e: 5, req: { a: 5, b: 4 }, cost: { bio: 2, E: 1 }, pts: 6, prod: {}, tr: ['fragil'], needs: ['insekt'] },
    saeuger: { n: 'Säugetiere', ic: '🐘', g: 'land', r: 'k', e: 5, req: { a: 4, b: 4, w: 4, t: [2, 8] }, cost: { bio: 3 }, pts: 7, prod: {}, tr: ['kaelte'], needs: ['farn'] }
  };
  SW.SPECIES = S;
  SW.GROUP_NAMES = { mikro: 'Mikroben', pflanze: 'Pflanzen', pilz: 'Pilze', wasser: 'Meeresleben', wirbellos: 'Wirbellose', land: 'Landtiere', luft: 'Flugtiere' };
  // Aktionskarten: Anzahl im Stapel, Kosten (Energie), Ziel (own / any / other / none)
  var C = {
    eiskomet: { n: 'Eiskomet', ic: '☄️', cnt: 5, E: 0, tg: 'any', d: '+3 Wasser. Ohne Atmosphäre und Schild: −1 Atmosphäre durch den Einschlag.' },
    hagel: { n: 'Asteroidenhagel', ic: '🌠', cnt: 3, E: 0, tg: 'other', d: 'Fremder Planet: ohne Schild −2 Atmosphäre und eine zerbrechliche Art stirbt. Mit Schild: nur Schild −1.' },
    vulkan: { n: 'Vulkan wecken', ic: '🌋', cnt: 3, E: 0, tg: 'own', d: '+2 Wärme, +1 Atmosphäre, +1 Boden.' },
    magnetfeld: { n: 'Magnetfeld', ic: '🧲', cnt: 3, E: 1, tg: 'own', d: '+1 Schild (höchstens 2). Schützt vor Einschlägen und Sonnenstürmen.' },
    mond: { n: 'Mond einfangen', ic: '🌙', cnt: 2, E: 2, tg: 'own', d: 'Mond: Gezeiten bringen jede Epoche +1 Boden (ab Epoche 3) und glätten Temperaturschwankungen. Höchstens 3 Monde im Spiel.' },
    gewitter: { n: 'Gewitter', ic: '⚡', cnt: 3, E: 1, tg: 'own', d: 'Blitze formen Biomoleküle: +1 Biomolekül (braucht Atmosphäre 1).' },
    regen: { n: 'Wolkenbruch', ic: '🌧️', cnt: 3, E: 0, tg: 'own', d: '+2 Wasser, +1 Boden (braucht Atmosphäre 2).' },
    sonnenwind: { n: 'Sonnenwind lenken', ic: '☀️', cnt: 2, E: 0, tg: 'none', d: 'Sonnenaktivität ±1. Hohe Aktivität wärmt, aber bläst Atmosphäre ohne Schild fort.' },
    gletscher: { n: 'Gletscher', ic: '🧊', cnt: 2, E: 0, tg: 'any', d: '−2 Wärme, +1 Boden (Erosion).' },
    jupiter: { n: 'Jupiter-Schild', ic: '🛡️', cnt: 3, E: 0, tg: 'react', d: 'Reaktion: hebt einen Einschlag (Komet, Hagel, Asteroidenschauer) auf deinen Planeten auf.' }
  };
  SW.CARDS = C;
  var EV = {
    vulkanismus: { n: 'Vulkanismus', ic: '🌋', d: 'Alle: +2 Wärme, +1 Atmosphäre, +1 Boden. Hitzeempfindliche Arten sterben bei Wärme 9+.' },
    schauer: { n: 'Asteroidenschauer', ic: '☄️', d: 'Ohne Schild: −2 Atmosphäre und eine zerbrechliche Art stirbt. Mit Schild: Schild −1.' },
    eiszeit: { n: 'Eiszeit', ic: '🧊', d: 'Alle: −3 Wärme (Mond: −2). Kälteempfindliche Arten sterben bei Wärme 1 oder weniger.' },
    sturm: { n: 'Sonnensturm', ic: '🌞', d: 'Ohne Schild: −2 Atmosphäre. Zerbrechliche Arten sterben ohne Schild.' },
    warm: { n: 'Warmzeit', ic: '🔥', d: 'Alle: +2 Wärme, −1 Wasser. Hitzeempfindliche Arten sterben bei Wärme 9+.' },
    regenzeit: { n: 'Regenzeit', ic: '🌧️', d: 'Alle: +2 Wasser, +1 Boden.' },
    o2krise: { n: 'Sauerstoff-Katastrophe', ic: '☠️', d: 'Anaerobe Arten (Urzellen) sterben bei Atmosphäre 3 oder mehr. Sauerstoffproduzenten bleiben.' },
    supernova: { n: 'Supernova in der Nähe', ic: '💥', d: 'Ohne Schild 2: −3 Atmosphäre und alle zerbrechlichen Arten sterben. Mit Schild 2: nichts.' }
  };
  SW.EVENTS = EV;
  function rndF(G) { return (G.rnd || Math.random)(); }
  function shuffle(a, rnd) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor((rnd || Math.random)() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var cl = function (v, lo, hi) { return Math.max(lo === undefined ? 0 : lo, Math.min(hi === undefined ? 10 : hi, v)); };
  SW.newGame = function (opts) {
    var rnd = opts.rnd, n = opts.players.length, G = { epoch: 1, phase: 'act', turn: 0, first: 0, sun: 2, moons: 0, log: [], over: false, pool: ['H', 'H', 'H', 'H', 'C', 'C', 'O', 'O', 'N'], planets: [], hands: [], deck: [], disc: [], evq: [], ev: null, passed: [], left: [], harvest: null, rndSeed: opts.seed || 0 };
    G.rnd = opts.rnd; var orbits = shuffle([0, 1, 2], rnd).concat(shuffle([0, 1, 2], rnd));      // jede Bahn gleich oft vergeben
    opts.players.forEach(function (pl, i) {
      G.planets.push({ name: pl.planet || ['Terra', 'Pyra', 'Aqua', 'Verda', 'Nox'][i], who: pl.name, bot: !!pl.bot, orbit: orbits[i] % 3, w: orbits[i] % 3 === 2 ? 2 : 0, a: orbits[i] % 3 === 0 ? 1 : 0, t: SW.ORBIT[orbits[i] % 3][1], b: 0, shield: 0, moon: false, tok: { H: SW.cfg.startTok, C: SW.cfg.startTok, O: SW.cfg.startTok, N: SW.cfg.startTok > 1 ? 1 : 0 }, E: SW.cfg.startE, bio: orbits[i] % 3 === 1 ? 1 : 0, life: [], dead: [], pts: 0 });
      G.hands.push([]); G.passed.push(false); G.left.push(SW.cfg.actions);
    });
    Object.keys(C).forEach(function (id) { for (var k = 0; k < C[id].cnt; k++) G.deck.push(id); }); shuffle(G.deck, rnd);
    // Ereignisse: Epoche 1 Vulkanismus, Epoche 3 Sauerstoffkrise, Rest gemischt
    var rest = shuffle(['schauer', 'eiszeit', 'sturm', 'warm', 'regenzeit', 'supernova', 'schauer', 'eiszeit'], rnd);
    G.evq = ['vulkanismus', rest[0], 'o2krise', rest[1], rest[2], rest[3]]; if (G.evq[5] === 'regenzeit' && rnd() < .5) G.evq[5] = 'supernova';
    G.ev = G.evq[0];
    for (var p = 0; p < n; p++) draw(G, p, SW.cfg.hand);
    G.first = Math.floor(rnd() * n); G.turn = G.first; income(G); return G;
  };
  function income(G) { G.planets.forEach(function (P) { var k = SW.cfg.income + (P.orbit === 2 ? 1 : 0) + (P.orbit === 0 && G.epoch > 1 ? 1 : 0); for (var i = 0; i < k; i++) P.tok[G.pool[Math.floor(rndF(G) * G.pool.length)]]++; }); }
  function draw(G, p, k) { for (var i = 0; i < k; i++) { if (!G.deck.length) { G.deck = shuffle(G.disc.splice(0), G.rnd); } if (G.deck.length) G.hands[p].push(G.deck.pop()); } }
  var log = function (G, s) { G.log.unshift(s); if (G.log.length > 40) G.log.length = 40; };
  SW.has = function (P, id) { return P.life.indexOf(id) >= 0; };
  function can(P, c) { for (var k in c) { if (k === 'bio' && P.bio < c[k]) return false; if (k === 'E' && P.E < c[k]) return false; } return true; }
  function pay(P, c) { if (c.bio) P.bio -= c.bio; if (c.E) P.E -= c.E; }
  SW.reqOk = function (P, sp, slack) {
    slack = slack || 0; var r = S[sp].req;
    if (r.w && P.w < r.w - slack) return false; if (r.a && P.a < r.a - slack) return false; if (r.b && P.b < r.b - slack) return false;
    if (r.t && (P.t < r.t[0] - slack || P.t > r.t[1] + slack)) return false; if (r.moon && !P.moon) return false;
    var nd = S[sp].needs; if (nd) for (var i = 0; i < nd.length; i++) if (!SW.has(P, nd[i])) return false;
    return true;
  };
  // ---------- Aktionen ----------
  SW.actions = function (G, p) {
    var P = G.planets[p], L = [], T = P.tok;
    if (G.phase !== 'act' || G.turn !== p || G.left[p] <= 0 || G.passed[p]) return L;
    L.push({ t: 'harvest' });
    if (T.H >= 2 && T.O >= 1 && P.w < 10) L.push({ t: 'water' });
    if (((T.C >= 1 && T.O >= 1) || T.N >= 2) && P.a < 10) L.push({ t: 'gas', via: (T.N >= 2 && !(T.C >= 1 && T.O >= 1)) ? 'N' : 'CO' });
    if (T.C >= 1 && T.H >= 1 && P.w >= 2 && P.b < 10) L.push({ t: 'soil' });
    if (T.C >= 1 && T.N >= 1 && T.H >= 1 && P.w >= 1) L.push({ t: 'bio' });
    Object.keys(S).forEach(function (id) { var s = S[id]; if (s.e <= G.epoch && !SW.has(P, id) && can(P, s.cost) && SW.reqOk(P, id)) L.push({ t: 'seed', sp: id }); });
    G.hands[p].forEach(function (id, hi) {
      var c = C[id]; if (c.tg === 'react' || P.E < c.E) return;
      if (c.tg === 'own' || c.tg === 'any') { if (id === 'mond' && (P.moon || G.moons >= 3)) { } else if (id === 'gewitter' && P.a < 1) { } else if (id === 'regen' && P.a < 2) { } else if (c.tg === 'own') L.push({ t: 'card', hi: hi, id: id, to: p }); }
      if (c.tg === 'any') G.planets.forEach(function (q, qi) { L.push({ t: 'card', hi: hi, id: id, to: qi }); });
      if (c.tg === 'other') G.planets.forEach(function (q, qi) { if (qi !== p) L.push({ t: 'card', hi: hi, id: id, to: qi }); });
      if (c.tg === 'none') { L.push({ t: 'card', hi: hi, id: id, to: -1, dir: 1 }); L.push({ t: 'card', hi: hi, id: id, to: -1, dir: -1 }); }
    });
    L.push({ t: 'pass' }); return L;
  };
  function kill(G, P, id, why) { var i = P.life.indexOf(id); if (i < 0) return; P.life.splice(i, 1); P.dead.push(id); log(G, P.name + ': ' + S[id].n + ' sterben aus (' + why + ').'); }
  function fragileKill(G, P, why) { var f = P.life.filter(function (id) { return S[id].tr.indexOf('fragil') >= 0; }); if (f.length) kill(G, P, f[Math.floor(rndF(G) * f.length)], why); }
  // Einschlag auf Planet q: Reaktion mit Jupiter-Schild möglich (Besitzer; bei Computern automatisch)
  function impact(G, qi, kind) {
    var P = G.planets[qi], h = G.hands[qi], j = h.indexOf('jupiter');
    if (j >= 0) { h.splice(j, 1); G.disc.push('jupiter'); log(G, P.name + ' lenkt den Einschlag mit dem Jupiter-Schild ab.'); return false; }
    return true;
  }
  SW.apply = function (G, p, a) {
    var P = G.planets[p], T = P.tok;
    if (a.t === 'pass') { G.passed[p] = true; log(G, P.who + ' passt.'); return next(G); }
    if (a.t === 'harvest') {
      var pick = a.pick; if (!pick) { pick = []; for (var i = 0; i < SW.cfg.pick + 1; i++) pick.push(G.pool[Math.floor(rndF(G) * G.pool.length)]); pick = pick.slice(0, SW.cfg.pick); }
      pick.slice(0, SW.cfg.pick).forEach(function (k) { T[k]++; }); P.E++; log(G, P.who + ' erntet ' + pick.slice(0, SW.cfg.pick).join('+') + ' und Energie.');
    } else if (a.t === 'water') { T.H -= 2; T.O -= 1; P.w = cl(P.w + SW.cfg.water); }
    else if (a.t === 'gas') { if (a.via === 'N') T.N -= 2; else { T.C--; T.O--; } P.a = cl(P.a + SW.cfg.gas); }
    else if (a.t === 'soil') { T.C--; T.H--; P.b = cl(P.b + SW.cfg.soil); }
    else if (a.t === 'bio') { T.C--; T.N--; T.H--; P.bio += SW.cfg.bioN; }
    else if (a.t === 'seed') { pay(P, S[a.sp].cost); P.life.push(a.sp); log(G, P.who + ' bringt ' + S[a.sp].n + ' auf ' + P.name + '.'); }
    else if (a.t === 'card') {
      var id = G.hands[p].splice(a.hi, 1)[0], c = C[id], Q = a.to >= 0 ? G.planets[a.to] : null; G.disc.push(id); P.E -= c.E;
      if (id === 'eiskomet') { if (impact(G, a.to, id)) { Q.w = cl(Q.w + 3); if (Q.a < 2 && Q.shield < 1) Q.a = cl(Q.a - 1); } }
      else if (id === 'hagel') { if (impact(G, a.to, id)) { if (Q.shield > 0) Q.shield--; else { Q.a = cl(Q.a - 2); Q.w = cl(Q.w - 1); fragileKill(G, Q, 'Hagel'); } } }
      else if (id === 'vulkan') { Q.t = cl(Q.t + 2); Q.a = cl(Q.a + 1); Q.b = cl(Q.b + 1); heatCheck(G, Q); }
      else if (id === 'magnetfeld') Q.shield = Math.min(2, Q.shield + 1);
      else if (id === 'mond') { Q.moon = true; G.moons++; }
      else if (id === 'gewitter') Q.bio++;
      else if (id === 'regen') { Q.w = cl(Q.w + 2); Q.b = cl(Q.b + 1); }
      else if (id === 'sonnenwind') G.sun = cl(G.sun + a.dir, 0, 4);
      else if (id === 'gletscher') { Q.t = cl(Q.t - 2); Q.b = cl(Q.b + 1); coldCheck(G, Q); }
      log(G, P.who + ' spielt ' + c.n + (Q ? ' auf ' + Q.name : '') + '.');
    }
    G.left[p]--; if (G.left[p] <= 0) G.passed[p] = true; return next(G);
  };
  function heatCheck(G, P) { if (P.t >= 9) P.life.slice().forEach(function (id) { if (S[id].tr.indexOf('hitze') >= 0) kill(G, P, id, 'Hitze'); }); }
  function coldCheck(G, P) { if (P.t <= 1) P.life.slice().forEach(function (id) { if (S[id].tr.indexOf('kaelte') >= 0) kill(G, P, id, 'Kälte'); }); }
  function next(G) {
    var n = G.planets.length; if (G.passed.every(Boolean)) return endEpoch(G);
    for (var i = 1; i <= n; i++) { var q = (G.turn + i) % n; if (!G.passed[q]) { G.turn = q; return; } }
  }
  // ---------- Epochenende ----------
  function endEpoch(G) {
    var ev = G.ev, e = EV[ev];
    log(G, '— Epoche ' + G.epoch + ': ' + e.n + ' —');
    G.planets.forEach(function (P, i) {
      var shielded = P.shield > 0;
      if (ev === 'vulkanismus') { P.t = cl(P.t + 2); P.a = cl(P.a + 1); P.b = cl(P.b + 1); heatCheck(G, P); }
      else if (ev === 'schauer') { if (impact(G, i, ev)) { if (shielded) P.shield--; else { P.a = cl(P.a - 2); fragileKill(G, P, 'Asteroidenschauer'); } } }
      else if (ev === 'eiszeit') { P.t = cl(P.t - (P.moon ? 2 : 3)); coldCheck(G, P); }
      else if (ev === 'sturm') { if (!shielded) { P.a = cl(P.a - 2); fragileKill(G, P, 'Sonnensturm'); } }
      else if (ev === 'warm') { P.t = cl(P.t + 2); P.w = cl(P.w - 1); heatCheck(G, P); }
      else if (ev === 'regenzeit') { P.w = cl(P.w + 2); P.b = cl(P.b + 1); }
      else if (ev === 'o2krise') { if (P.a >= 3) P.life.slice().forEach(function (id) { if (S[id].tr.indexOf('anaerob') >= 0) kill(G, P, id, 'Sauerstoff-Katastrophe'); }); }
      else if (ev === 'supernova') { if (P.shield < 2) { P.a = cl(P.a - 3); P.life.slice().forEach(function (id) { if (S[id].tr.indexOf('fragil') >= 0) kill(G, P, id, 'Supernova'); }); } }
      // Drift zur Grundtemperatur der Bahn (Sonnenaktivität wärmt)
      var base = SW.ORBIT[P.orbit][1] + (G.sun - 2), st = P.moon ? 0.5 : 1; if (P.t < base) P.t = cl(P.t + (st < 1 ? (G.epoch % 2 ? 1 : 0) : 1)); else if (P.t > base) P.t = cl(P.t - (st < 1 ? (G.epoch % 2 ? 1 : 0) : 1));
      if (P.t >= 8) P.w = cl(P.w - 1);
      if (G.sun >= 3 && !shielded) P.a = cl(P.a - 1);
      if (P.moon && G.epoch >= 3 && P.w >= 3) P.b = cl(P.b + 1);
      // Wirkung des Lebens
      P.life.forEach(function (id) { var pr = S[id].prod; if (pr.a) P.a = cl(P.a + pr.a); if (pr.b) P.b = cl(P.b + pr.b); });
      // Überleben: Anforderungen müssen (mit Toleranz 1) weiter erfüllt sein, Nahrung muss vorhanden sein
      for (var k = 0; k < 2; k++) P.life.slice().forEach(function (id) { if (!SW.reqOk(P, id, 1)) kill(G, P, id, 'Lebensraum verloren'); });
      P.E += P.orbit === 0 ? 2 : 1;      // jede Epoche Energie von der Sonne, innen mehr
    });
    if (G.epoch >= EPOCHS) { G.over = true; G.phase = 'over'; return; }
    G.epoch++; G.ev = G.evq[G.epoch - 1]; G.sun = cl(G.sun + (rndF(G) < .3 ? 1 : rndF(G) < .3 ? -1 : 0), 1, 3);
    G.planets.forEach(function (P, i) { draw(G, i, SW.cfg.draw); G.passed[i] = false; G.left[i] = SW.cfg.actions; });
    G.first = (G.first + 1) % G.planets.length; G.turn = G.first; income(G);
  }
  SW.score = function (G, p) {
    var P = G.planets[p], sp = 0, groups = {}, roles = {};
    P.life.forEach(function (id) { sp += S[id].pts; groups[S[id].g] = 1; roles[S[id].r] = 1; });
    var ng = Object.keys(groups).length, troph = (roles.p && roles.k && roles.z) ? 5 : 0, fos = P.dead.length;
    return { species: P.life.length, sp: sp, groups: ng, troph: troph, fossils: fos, total: sp + ng * 3 + troph + Math.min(3, fos) };
  };
  root.SW = SW; if (typeof module !== 'undefined') module.exports = SW;
})(typeof window !== 'undefined' ? window : globalThis);
