/* Computerspieler für Sternenwiege: bewertet jede mögliche Aktion mit einer Vorausschau und wählt die beste. */
(function (root) {
  'use strict';
  var SW = root.SW || require('./engine.js'), S = SW.SPECIES, Bot = {};
  function clone(G) { var g = JSON.parse(JSON.stringify(G)); g.rnd = function () { return .5; }; return g; }
  // Wie vielversprechend ist ein Planet? (Nähe zu noch fehlenden Arten, lebende Arten, Vorräte)
  Bot.potential = function (G, p) {
    var P = G.planets[p], v = 0, ep = G.epoch;
    Object.keys(S).forEach(function (id) {
      var s = S[id]; if (s.e > ep + 1) return; var own = SW.has(P, id);
      var r = s.req, def = 0;
      if (r.w) def += Math.max(0, r.w - P.w); if (r.a) def += Math.max(0, r.a - P.a); if (r.b) def += Math.max(0, r.b - P.b);
      if (r.t) { if (P.t < r.t[0]) def += r.t[0] - P.t; if (P.t > r.t[1]) def += P.t - r.t[1]; }
      if (r.moon && !P.moon) def += 2;
      (s.needs || []).forEach(function (n) { if (!SW.has(P, n)) def += 2; });
      if (own) { v += s.pts * 3 + (def === 0 ? 1 : -def * .8); }
      else v += s.pts * Math.max(0, 1 - def * .16) * (s.e <= ep ? 1 : .5) * (1 + (P.bio >= (s.cost.bio || 0) ? .15 : 0));
    });
    v += P.bio * 1.4 + P.E * .45 + (P.tok.H + P.tok.C + P.tok.O + P.tok.N) * .2 + P.shield * (G.epoch >= 4 ? 1.6 : .9) + (P.moon ? 2 : 0);
    var sc = SW.score(G, p); v += sc.groups * 2 + sc.troph;
    return v;
  };
  Bot.choose = function (G, p, opts) {
    opts = opts || {}; var acts = SW.actions(G, p), best = null, bs = -1e9, base = Bot.potential(G, p), noise = opts.noise == null ? .5 : opts.noise, aggr = opts.aggr == null ? .55 : opts.aggr;
    var leader = -1, lb = -1; G.planets.forEach(function (x, i) { if (i !== p) { var s = SW.score(G, i).total; if (s > lb) { lb = s; leader = i; } } });
    acts.forEach(function (a) {
      var sc;
      if (a.t === 'pass') sc = G.left[p] > 0 ? -.4 : 0;
      else {
        var g = clone(G); g.left = g.left.map(function () { return 9; }); g.passed = g.passed.map(function () { return false; });
        SW.apply(g, p, a);
        sc = Bot.potential(g, p) - base;
        if (a.t === 'card' && a.to >= 0 && a.to !== p) { sc = -(Bot.potential(g, a.to) - Bot.potential(G, a.to)) * aggr * (a.to === leader ? 1.4 : 1) - .3; }
        if (a.t === 'card' && a.id === 'sonnenwind') sc = G.sun >= 3 ? (a.dir < 0 ? 1.2 : -1) : G.sun <= 1 ? (a.dir > 0 ? .8 : -1) : -.2;
        if (a.t === 'card' && a.to === p && a.id === 'eiskomet' && G.planets[p].w >= 9) sc -= 3;
      }
      sc += ((G.rnd || Math.random)() - .5) * noise * 2;
      if (sc > bs) { bs = sc; best = a; }
    });
    return best || { t: 'pass' };
  };
  root.SWBot = Bot; if (typeof module !== 'undefined') module.exports = Bot;
})(typeof window !== 'undefined' ? window : globalThis);
