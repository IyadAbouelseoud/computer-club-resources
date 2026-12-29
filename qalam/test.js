// node qalam/test.js : plays whole evenings with made-up people and checks the rules hold
const C = require('./js/core.js'), content = require('./js/content.js');
let bad = 0; const ok = (n, x, extra) => { if (!x) bad++; console.log((x ? 'ok   ' : 'FAIL ') + n + (x ? '' : ' ' + JSON.stringify(extra))); };
const pid = (i) => 'p' + String(i).padStart(9, '0');
const go = (G, k, ph, i) => { G.at = C.at(G.flow, k, ph, i); if (G.at < 0) throw Error(k + ph + i); };
const ans = (G, i, v) => C.accept(G, pid(i), G.flow[G.at].key, v);
const ink = (G, i) => C.ledger(G).by[pid(i)].ink;

// names
{ const s = new Set(); for (let i = 0; i < C.NAMES; i++) s.add(C.penName(i)); ok('400 different pen names', s.size === 400, s.size);
  const G = C.newGame(content); for (let i = 0; i < 300; i++) C.join(G, pid(i), 5); ok('300 people who all want one name get 300 names', new Set(Object.values(G.players).map((p) => p.n)).size === 300); }
// words
ok('two spellings are one word', C.norm('الْقَهوة') === C.norm('قهوه') && C.norm('أحمد') === C.norm('احمد') && C.norm('البيت') === C.norm('بيت'));
ok('short words keep their letters', C.norm('الم') === 'الم');
// confidence stakes: honest play is the best play
{ const ev = (s, p) => C.STAKE[s][0] * p + C.STAKE[s][1] * (1 - p), best = (p) => [1, 2, 3].sort((a, b) => ev(b, p) - ev(a, p))[0];
  ok('unsure pays at 45%, leaning at 60%, sure at 80%', best(.45) === 1 && best(.6) === 2 && best(.8) === 3); }
// round 1
{ const G = C.newGame(content, 'x'); for (let i = 0; i < 4; i++) C.join(G, pid(i));
  go(G, 'who', 'ask', 1); // a human text
  ans(G, 0, { c: 'h', s: 3 }); ans(G, 1, { c: 'h', s: 1, x: 2 }); ans(G, 2, { c: 'm', s: 3 });
  ok('nothing counts before the reveal', ink(G, 0) === 0);
  G.at++; ok('sure and right +30, guess +10, never below zero', ink(G, 0) === 30 && ink(G, 1) === 10 && ink(G, 2) === 0);
  const r = C.whoResult(Object.values(G.players), content, 1); ok('hall caught it, clue counted', r.caught && r.ph === 67 && r.clues[2] === 1, r);
  G.at--; G.at++; ok('going back and forward pays once', ink(G, 0) === 30);
  ok('no answers after the reveal', !C.accept(G, pid(3), 'w1', { c: 'h', s: 1 }));
  go(G, 'who', 'ask', 2); ok('bad answers refused', !ans(G, 0, { c: 'z', s: 1 }) && !ans(G, 0, { c: 'h', s: 9 }) && !ans(G, 0, null) && !ans(G, 0, 'h'));
  G.locked = true; ok('no answers once locked', !ans(G, 0, { c: 'h', s: 1 })); }
// round 2
{ const G = C.newGame(content, 'x'); for (let i = 0; i < 6; i++) C.join(G, pid(i));
  go(G, 'line', 'write', 0); for (let i = 0; i < 4; i++) ans(G, i, 'سطر رقم ' + i); ok('too long refused', !ans(G, 5, 'ا'.repeat(91)));
  G.pick[0] = [pid(0), pid(1), pid(2)]; const o = C.lineOptions(G, 0); ok('three lines and the machine, stable order', o.length === 4 && JSON.stringify(o) === JSON.stringify(C.lineOptions(G, 0)));
  const id = (p) => o.find((x) => x.pid === p).id;
  go(G, 'line', 'best', 0); ok('no vote for yourself', !ans(G, 0, id(pid(0)))); ans(G, 1, id(pid(0))); ans(G, 2, id(pid(0))); ans(G, 3, id('*'));
  go(G, 'line', 'spot', 0); ans(G, 3, id('*')); ans(G, 4, id('*')); ans(G, 5, id(pid(1)));
  G.at++; const r = C.lineResult(G, 0); ok('machine caught by most', r.caught && r.top === id(pid(0)), r);
  ok('author paid per vote, detective paid, fake machine paid', ink(G, 0) === 20 && ink(G, 3) === 30 && ink(G, 1) === 5, [ink(G, 0), ink(G, 3), ink(G, 1)]); }
// round 3
{ const G = C.newGame(content, 'x'); for (let i = 0; i < 6; i++) C.join(G, pid(i));
  go(G, 'crowd', 'ask'); ['القمر', 'قمر', 'البحر', 'بحر', 'قمر', 'فيل'].forEach((w, i) => ans(G, i, w)); G.at++;
  ok('matching the hall pays, a lonely word does not', ink(G, 0) === 30 && ink(G, 2) === 20 && ink(G, 5) === 0, [ink(G, 0), ink(G, 2), ink(G, 5)]);
  go(G, 'rare', 'ask'); ['كتاب', 'قلم', 'ملعقة', 'سلحفاة', 'سلحفاة', 'شتيمة'].forEach((w, i) => ans(G, i, w)); G.block = ['شتيمة']; G.at++;
  const r = C.wordResult(G, 'wr', content.rare.exp); ok('envelope hit 2 of 5, hall wins, struck word gone', r.hit === 2 && r.n === 5 && r.caught && !r.list.some((x) => x.w === 'شتيمة'), r);
  ok('unexpected and alone pays 30', ink(G, 2) === 60 - 10 || ink(G, 2) === 50, ink(G, 2)); }
// rounds 4 and 5
{ const G = C.newGame(content, 'x'); G.duelSide = 'b'; for (let i = 0; i < 5; i++) C.join(G, pid(i));
  go(G, 'duel', 'best'); ['b', 'b', 'a', 'b', 'a'].forEach((v, i) => ans(G, i, v)); go(G, 'duel', 'spot'); ans(G, 0, 'b'); ans(G, 1, 'a'); go(G, 'duel', 'show');
  ok('duel goes to the writer', C.duelResult(G).caught && ink(G, 0) === 30 && ink(G, 1) === 0);
  go(G, 'trial', 'before'); ['y', 'y', 'u', 'n'].forEach((v, i) => ans(G, i, v)); go(G, 'trial', 'after'); ['n', 'y', 'n', 'n', 'n'].forEach((v, i) => ans(G, i, v)); G.at++;
  const t = C.trialResult(G); ok('trial counts only who voted twice', t.n === 4 && t.swing < 0 && t.caught && t.moved === 2, t);
  go(G, 'end'); ok('five rounds always give a winner', (() => { const r = C.rounds(G); return r.h + r.m === 5; })()); }
// the intruder
{ const G = C.newGame(content, 'x'); C.join(G, pid(0)); C.join(G, pid(1)); G.spy[0].a = 1000; G.spy[0].b = 9000; G.players[pid(0)].sus = [5000, 6000, 90000]; go(G, 'spy');
  ok('one planted line pays once', ink(G, 0) === 40 && ink(G, 1) === 0 && C.spyResult(G).good === 1); }
// 200 random evenings with 120 people, with skipping and going back
{ let t = Date.now(), fine = true, why; const R = Math.random;
  for (let g = 0; g < 200 && fine; g++) {
    const G = C.newGame(content), n = g % 20 === 0 ? 120 : 1 + Math.floor(R() * 25); for (let i = 0; i < n; i++) C.join(G, pid(i));
    try {
      for (let j = 0; j < G.flow.length; j++) {
        G.at = j; const s = G.flow[j]; if (!s.key || R() < .05) continue;
        for (let i = 0; i < n; i++) { if (R() < .15) continue;
          const v = s.k === 'who' ? { c: R() < .5 ? 'h' : 'm', s: 1 + Math.floor(R() * 3) } : s.ph === 'write' ? 'سطر ' + i : s.k === 'line' ? 'abcdef'[Math.floor(R() * 6)] : ['give', 'crowd', 'rare'].includes(s.k) ? ['قلم', 'بحر', 'فيل', 'مطر' + i][Math.floor(R() * 4)] : s.k === 'duel' ? (R() < .5 ? 'a' : 'b') : 'yun'[Math.floor(R() * 3)];
          C.accept(G, pid(i), s.key, v); }
        if (s.ph === 'write') G.pick[s.i] = Object.keys(G.players).slice(0, 5);
      }
      const r = C.rounds(G), L = C.ledger(G), a = Object.values(C.awards(G)).map((x) => x.id);
      if (r.h + r.m !== 5 || L.rank.some((l) => !(l.ink >= 0) || !C.PERSONAS[C.persona(l)]) || new Set(a).size !== a.length || C.drawPool(G).some((x) => a.includes(x))) { fine = false; why = [r, a]; }
    } catch (e) { fine = false; why = e.stack; }
  }
  ok('200 random evenings end cleanly (' + (Date.now() - t) + ' ms)', fine, why); }
console.log(bad ? bad + ' FAILED' : 'all good'); process.exit(bad ? 1 : 0);
