/* قلم الآلة: the rules of the night, with no screen and no network, so node can test them.
   Everything (ink, round winners, awards) is recomputed from the stored answers each time.
   Going back a step or reloading the panel can therefore never count a point twice. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.Core = make();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- pen names: any first word works with any second word ----------
  const N1 = ['حبر', 'نقطة', 'فاصلة', 'همزة', 'ورقة', 'قصيدة', 'ريشة', 'محبرة', 'هامش', 'عنوان', 'سطر', 'مسودة', 'قافية', 'حاشية', 'فهرس', 'غلاف', 'مخطوطة', 'رسالة', 'حكاية', 'مقالة'];
  const N2 = ['الليل', 'الظهيرة', 'المطر', 'القهوة', 'البحر', 'الصحراء', 'العيد', 'الشتاء', 'القمر', 'الباص', 'المكتبة', 'النافذة', 'الجدة', 'العصفور', 'السوق', 'الغيم', 'الملح', 'الزعفران', 'الرصيف', 'المصعد'];
  const NAMES = N1.length * N2.length;
  const penName = (i) => N1[Math.floor(i / N2.length) % N1.length] + ' ' + N2[i % N2.length];

  // ---------- the flow: one entry per press of "next" ----------
  function buildFlow(c) {
    const f = [], add = (o) => f.push(o);
    add({ k: 'lobby' });
    c.texts.forEach((t, i) => {
      add({ k: 'who', ph: 'ask', i, key: 'w' + i, sec: c.sec.who, warm: !!t.warm, round: 1 });
      add({ k: 'who', ph: 'show', i, warm: !!t.warm, round: 1 });
    });
    add({ k: 'score', round: 1 });
    add({ k: 'give', ph: 'ask', key: 'g', sec: c.sec.word });
    add({ k: 'duelgo' });
    c.lines.forEach((l, i) => {
      add({ k: 'line', ph: 'write', i, key: 'lt' + i, sec: c.sec.write, round: 2 });
      add({ k: 'line', ph: 'best', i, key: 'lb' + i, sec: c.sec.pick, round: 2 });
      add({ k: 'line', ph: 'spot', i, key: 'ls' + i, sec: c.sec.pick, round: 2 });
      add({ k: 'line', ph: 'show', i, round: 2 });
    });
    add({ k: 'score', round: 2 });
    add({ k: 'crowd', ph: 'ask', key: 'wc', sec: c.sec.word, round: 3 });
    add({ k: 'crowd', ph: 'show', round: 3 });
    add({ k: 'rare', ph: 'ask', key: 'wr', sec: c.sec.word, round: 3 });
    add({ k: 'rare', ph: 'show', round: 3 });
    add({ k: 'score', round: 3 });
    add({ k: 'duel', ph: 'best', key: 'db', sec: c.sec.duel, round: 4 });
    add({ k: 'duel', ph: 'spot', key: 'dh', sec: c.sec.pick, round: 4 });
    add({ k: 'duel', ph: 'show', round: 4 });
    add({ k: 'score', round: 4 });
    add({ k: 'trial', ph: 'before', key: 'ta', sec: c.sec.pick, round: 5 });
    add({ k: 'trial', ph: 'pleaM', sec: c.sec.plea, round: 5 });
    add({ k: 'trial', ph: 'pleaH', sec: c.sec.plea, round: 5 });
    add({ k: 'trial', ph: 'after', key: 'tb', sec: c.sec.pick, round: 5 });
    add({ k: 'trial', ph: 'show', round: 5 });
    add({ k: 'score', round: 5 });
    if ((c.spy || []).length) add({ k: 'spy' });
    ['kashif', 'satr', 'muhtal', 'nadir'].forEach((a) => add({ k: 'award', a }));
    add({ k: 'draw' });
    add({ k: 'end' });
    return f;
  }
  const at = (f, k, ph, i) => f.findIndex((s) => s.k === k && (ph == null || s.ph === ph) && (i == null || s.i === i));

  // ---------- Arabic words: the same word typed two ways is one word ----------
  function norm(w) {
    let s = String(w || '').replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[^\u0621-\u064A0-9a-zA-Z ]/g, ' ').trim().toLowerCase();
    s = s.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/\s+/g, ' ');
    return s.split(' ').map((x) => (x.length > 4 && x.startsWith('ال') ? x.slice(2) : x)).join(' ');
  }

  // ---------- scoring ----------
  // Guess when it is 50/50, lean above half, be sure above two thirds: honest confidence is the best play.
  const STAKE = { 1: [10, 0], 2: [20, -10], 3: [30, -30] };

  function tally(P, key, get) {
    const m = {}; let n = 0;
    P.forEach((p) => { const a = p.ans[key]; if (a == null) return; const v = get ? get(a) : a; if (v == null || v === '') return; m[v] = (m[v] || 0) + 1; n++; });
    return { m, n };
  }
  const pct = (a, n) => (n ? Math.round((a / n) * 100) : 0);

  function whoResult(P, c, i) {
    const t = c.texts[i], { m, n } = tally(P, 'w' + i, (a) => a.c), h = m.h || 0, mm = m.m || 0, right = t.w === 'h' ? h : mm;
    const clues = {};
    P.forEach((p) => { const a = p.ans['w' + i]; if (a && a.x != null) clues[a.x] = (clues[a.x] || 0) + 1; });
    return { h, m: mm, n, right, ph: pct(h, n), pm: n ? 100 - pct(h, n) : 0, caught: n > 0 && right * 2 > n, clues };
  }

  /* options for a "finish the line" round: the approved lines plus the machine's one, in a stable shuffle */
  function lineOptions(G, i) {
    const c = G.content, pick = (G.pick && G.pick[i]) || [];
    const o = pick.map((pid) => ({ pid, t: G.players[pid] && G.players[pid].ans['lt' + i] })).filter((x) => x.t);
    o.push({ pid: '*', t: c.lines[i].machine });
    const seed = (s) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
    return o.sort((a, b) => seed(a.pid + G.seed + i) - seed(b.pid + G.seed + i)).map((x, j) => ({ id: 'abcdefgh'[j], pid: x.pid, t: x.t }));
  }
  function lineResult(G, i) {
    const P = Object.values(G.players), o = lineOptions(G, i);
    const clean = (key) => { const m = {}; let n = 0; P.forEach((p) => { const a = p.ans[key], x = o.find((z) => z.id === a); if (!x || x.pid === p.id) return; m[a] = (m[a] || 0) + 1; n++; }); return { m, n }; };
    const best = clean('lb' + i), spot = clean('ls' + i), mach = o.find((x) => x.pid === '*');
    o.forEach((x) => { x.best = best.m[x.id] || 0; x.spot = spot.m[x.id] || 0; });
    const others = o.filter((x) => x !== mach);
    const top = [...o].sort((a, b) => b.best - a.best)[0];
    return { o, best, spot, mach: mach.id, caught: spot.n > 0 && others.every((x) => mach.spot > x.spot), top: top && top.best ? top.id : null };
  }

  function wordResult(G, key, exp) {
    const block = new Set((G.block || []).map(norm)), m = {};
    Object.values(G.players).forEach((p) => { const w = p.ans[key]; if (!w) return; const k = norm(w); if (!k || block.has(k)) return; (m[k] = m[k] || { k, w, n: 0, by: [] }).n++; m[k].by.push(p.id); });
    const list = Object.values(m).sort((a, b) => b.n - a.n || (a.k < b.k ? -1 : 1)), n = list.reduce((s, x) => s + x.n, 0);
    const E = (exp || []).map(norm);
    list.forEach((x) => { x.exp = E.includes(x.k); });
    const hit = list.filter((x) => x.exp).reduce((s, x) => s + x.n, 0);
    // rank by distinct counts, so ties share a place
    const lv = [...new Set(list.map((x) => x.n))];
    list.forEach((x) => { x.place = lv.indexOf(x.n) + 1; });
    return { list, n, hit, phit: pct(hit, n), caught: n > 0 && hit * 2 < n };
  }

  function duelResult(G) {
    const P = Object.values(G.players), hs = G.duelSide || 'a', b = tally(P, 'db'), s = tally(P, 'dh');
    const h = b.m[hs] || 0, m = (b.m.a || 0) + (b.m.b || 0) - h;
    return { side: hs, best: b, spot: s, h, m, n: b.n, ph: pct(h, b.n), knew: pct(s.m[hs] || 0, s.n), caught: b.n > 0 && h >= m };
  }

  function trialResult(G) {
    // only people who voted both times count, so late arrivals cannot fake a swing
    const P = Object.values(G.players).filter((p) => p.ans.ta && p.ans.tb), n = P.length;
    const c = (key, v) => P.filter((p) => p.ans[key] === v).length;
    const A = { y: c('ta', 'y'), u: c('ta', 'u'), n: c('ta', 'n') }, B = { y: c('tb', 'y'), u: c('tb', 'u'), n: c('tb', 'n') };
    const swing = B.y - B.n - (A.y - A.n); // plus: moved towards the machine's side
    return { n, a: A, b: B, swing, moved: P.filter((p) => p.ans.ta !== p.ans.tb).length, toM: B.y - A.y, toH: B.n - A.n, caught: n > 0 && swing <= 0 };
  }

  function spyResult(G) {
    const w = (G.spy || []).filter((x) => x.a), P = Object.values(G.players), hits = {};
    let all = 0, good = 0;
    const times = [];
    P.forEach((p) => (p.sus || []).forEach((t) => {
      all++; times.push(t);
      const j = w.findIndex((x) => t >= x.a && t <= (x.b || x.a + 60000) + 8000);
      if (j >= 0) { const s = (hits[p.id] = hits[p.id] || new Set()); if (!s.has(j)) { s.add(j); good++; } }
    }));
    return { windows: w, all, good, times: times.sort((a, b) => a - b), hits: Object.fromEntries(Object.entries(hits).map(([k, v]) => [k, v.size])) };
  }

  /* who won each round, only for rounds the flow has already passed */
  function rounds(G) {
    const f = G.flow, c = G.content, P = Object.values(G.players), done = (r) => G.at >= f.findIndex((s) => s.k === 'score' && s.round === r), R = [];
    const real = c.texts.map((t, i) => i).filter((i) => !c.texts[i].warm);
    const half = (a) => a.filter(Boolean).length * 2 >= a.length;
    R[1] = done(1) ? half(real.map((i) => whoResult(P, c, i).caught)) : null;
    R[2] = done(2) ? half(c.lines.map((_, i) => lineResult(G, i).caught)) : null;
    R[3] = done(3) ? wordResult(G, 'wr', c.rare.exp).caught : null;
    R[4] = done(4) ? duelResult(G).caught : null;
    R[5] = done(5) ? trialResult(G).caught : null;
    return { list: R.slice(1), h: R.filter((x) => x === true).length, m: R.filter((x) => x === false).length };
  }

  /* ink per player, plus the pieces awards need */
  function ledger(G) {
    const c = G.content, f = G.flow, P = Object.values(G.players), L = {};
    P.forEach((p) => { L[p.id] = { id: p.id, ink: 0, last: 0, who: 0, right: 0, seen: 0, sure: 0, sureWrong: 0, best: 0, fooled: 0, rare: 0, crowd: 0, acts: 0 }; });
    let step = -1;
    const give = (id, v, field) => { const l = L[id]; if (!l) return; const before = l.ink; l.ink = Math.max(0, l.ink + v); if (step === G.at) l.last += l.ink - before; if (field) l[field] += v; };
    for (let j = 0; j <= Math.min(G.at, f.length - 1); j++) {
      const s = f[j]; step = j;
      if (s.k === 'who' && s.ph === 'show') P.forEach((p) => {
        const a = p.ans['w' + s.i]; if (!a) return;
        const l = L[p.id], ok = a.c === c.texts[s.i].w; l.acts++;
        if (s.warm) { if (ok) give(p.id, 10); return; }
        l.seen++; if (ok) l.right++; if (a.s === 3) { l.sure++; if (!ok) l.sureWrong++; }
        give(p.id, STAKE[a.s] ? STAKE[a.s][ok ? 0 : 1] : 0, 'who');
      });
      if (s.k === 'line' && s.ph === 'show') {
        const r = lineResult(G, s.i);
        r.o.forEach((x) => { if (x.pid === '*' || !L[x.pid]) return; L[x.pid].best += x.best; L[x.pid].fooled += x.spot; give(x.pid, Math.min(100, x.best * 10) + Math.min(50, x.spot * 5)); });
        P.forEach((p) => { if (p.ans['lt' + s.i] || p.ans['lb' + s.i] || p.ans['ls' + s.i]) L[p.id].acts++; if (p.ans['ls' + s.i] === r.mach) give(p.id, 30); });
      }
      if (s.k === 'crowd' && s.ph === 'show') wordResult(G, 'wc').list.forEach((x) => x.by.forEach((id) => { L[id].acts++; const v = x.n < 2 ? 0 : [30, 20, 10][x.place - 1] || 0; if (v) { give(id, v); L[id].crowd++; } }));
      if (s.k === 'rare' && s.ph === 'show') wordResult(G, 'wr', c.rare.exp).list.forEach((x) => x.by.forEach((id) => { L[id].acts++; const v = x.exp ? 0 : x.n === 1 ? 30 : x.n === 2 ? 10 : 0; if (v) { give(id, v); if (x.n === 1) L[id].rare++; } }));
      if (s.k === 'duel' && s.ph === 'show') P.forEach((p) => { if (p.ans.db || p.ans.dh) L[p.id].acts++; if (p.ans.dh && p.ans.dh === (G.duelSide || 'a')) give(p.id, 30); });
      if (s.k === 'trial' && s.ph === 'show') P.forEach((p) => { if (p.ans.ta && p.ans.tb) { L[p.id].acts++; give(p.id, 20); } });
      if (s.k === 'spy') { const r = spyResult(G); Object.entries(r.hits).forEach(([id, n]) => { L[id].spy = n; give(id, n * 40); }); }
    }
    const rank = Object.values(L).sort((a, b) => b.ink - a.ink), place = {};
    rank.forEach((l, i) => { place[l.id] = i && rank[i - 1].ink === l.ink ? place[rank[i - 1].id] : i + 1; });
    rank.forEach((l) => { l.place = place[l.id]; });
    return { by: L, rank };
  }

  const AWARDS = {
    kashif: { t: 'أفضل كاشف', of: 'who', unit: 'حبره من جولة «من كتبها؟»' },
    satr: { t: 'أجمل سطر', of: 'best', unit: 'الأصوات في جولة «أجِز»' },
    muhtal: { t: 'أقنعُ آلة', of: 'fooled', unit: 'عدد من ظنوه الآلة' },
    nadir: { t: 'قلم لا يُتوقَّع', of: 'rare', unit: 'كلمات لم يكتبها أحد غيره' }
  };
  /* one person takes one award; the next best gets the next one */
  function awards(G) {
    const L = ledger(G), out = {}, used = new Set();
    Object.keys(AWARDS).forEach((k) => {
      const f = AWARDS[k].of, r = L.rank.filter((l) => l[f] > 0 && !used.has(l.id)).sort((a, b) => b[f] - a[f] || b.ink - a.ink)[0];
      if (r) { used.add(r.id); out[k] = { id: r.id, v: r[f] }; }
    });
    return out;
  }
  const drawPool = (G) => {
    const L = ledger(G), won = new Set([...Object.values(awards(G)).map((a) => a.id), ...(G.drawn || [])]);
    return L.rank.filter((l) => l.acts >= 3 && !won.has(l.id)).map((l) => l.id);
  };

  /* a kind of reader for everyone, first and last alike */
  const PERSONAS = [
    ['أنف لا يخطئ', 'شممت الآلة وهي تتكلم، والقاعة كلها تستمع.'],
    ['آلة متنكرة', 'كتبت بيدك وظنوك آلة. لا نعرف هل نهنئك أم نواسيك.'],
    ['قلم القاعة', 'كتبت سطرًا اختاره غيرك على سطورهم.'],
    ['عين الناقد', 'عرفت الكاتب من سطرين.'],
    ['واثق جدًا', 'كنت متأكدًا، وكان للنص رأي آخر.'],
    ['خارج التوقع', 'كتبت كلمة لم تخطر على أحد، ولا على الآلة.'],
    ['لسان القاعة', 'تعرف ما سيقوله الناس قبل أن يقولوه.'],
    ['قارئ على مهل', 'لا تستعجل الحكم. النصوص الجيدة تحب أمثالك.']
  ];
  function persona(l) {
    if (l.spy) return 0;
    if (l.fooled >= 3) return 1;
    if (l.best >= 5) return 2;
    if (l.seen >= 4 && l.right / l.seen >= 0.7) return 3;
    if (l.sure >= 2 && l.sureWrong / l.sure > 0.5) return 4;
    if (l.rare) return 5;
    if (l.crowd) return 6;
    return 7;
  }

  // ---------- what a phone may send, checked before it is stored ----------
  function accept(G, id, key, v) {
    const s = G.flow[G.at], p = G.players[id];
    if (!p || !s || s.key !== key || G.locked) return false;
    const str = (x, n) => typeof x === 'string' && x.trim().length > 0 && [...x].length <= n;
    if (s.k === 'who') {
      if (!v || !['h', 'm'].includes(v.c) || ![1, 2, 3].includes(v.s)) return false;
      const words = G.content.texts[s.i].t.split(/\s+/).length, o = { c: v.c, s: v.s };
      if (Number.isInteger(v.x) && v.x >= 0 && v.x < words) o.x = v.x;
      p.ans[key] = o; return true;
    }
    if (s.k === 'line' && s.ph === 'write') { if (!str(v, 90)) return false; p.ans[key] = v.trim().replace(/\s+/g, ' '); return true; }
    if (s.k === 'line') { const o = lineOptions(G, s.i).find((x) => x.id === v); if (!o || o.pid === id) return false; p.ans[key] = v; return true; }
    if (['give', 'crowd', 'rare'].includes(s.k)) { if (!str(v, 18) || v.trim().split(/\s+/).length > 2) return false; p.ans[key] = v.trim().replace(/\s+/g, ' '); return true; }
    if (s.k === 'duel') { if (!['a', 'b'].includes(v)) return false; p.ans[key] = v; return true; }
    if (s.k === 'trial') { if (!['y', 'u', 'n'].includes(v)) return false; p.ans[key] = v; return true; }
    return false;
  }

  function newGame(content, seed) {
    return { v: 1, seed: seed || Math.random().toString(36).slice(2, 8), content, flow: buildFlow(content), at: 0, players: {}, pick: {}, block: [], spy: (content.spy || []).map((t) => ({ t })), duel: { a: '', b: '' }, duelSide: Math.random() < 0.5 ? 'a' : 'b', word: '', drawn: [], locked: false };
  }
  function join(G, id, wish) {
    if (G.players[id]) return G.players[id];
    const used = new Set(Object.values(G.players).map((p) => p.n));
    let n = Number.isInteger(wish) && wish >= 0 && wish < NAMES ? wish : Math.floor(Math.random() * NAMES), k = 0;
    while (used.has(n) && k++ < NAMES) n = (n + 37) % NAMES;
    return (G.players[id] = { id, n, ans: {}, sus: [] });
  }

  return { N1, N2, NAMES, penName, buildFlow, at, norm, STAKE, pct, whoResult, lineOptions, lineResult, wordResult, duelResult, trialResult, spyResult, rounds, ledger, AWARDS, awards, drawPool, PERSONAS, persona, accept, newGame, join };
});
