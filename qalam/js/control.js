/* قلم الآلة: the operator's panel. It owns the game: phones send to it, the big screen draws what it says. */
(function () {
  'use strict';
  const C = window.Core, $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)], bc = new BroadcastChannel('qalam');
  const E = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const LS = { get(k) { try { return JSON.parse(localStorage.getItem('qalam.host.' + k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('qalam.host.' + k, JSON.stringify(v)); } catch (e) { } } };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const HOLD = { who: 3900, line: 3500, crowd: 1300, rare: 3100, duel: 3100, trial: 3600, award: 2300, draw: 3500, spy: 900 }; // phones wait for the big screen's reveal

  let content = LS.get('content') || clone(window.CONTENT), G, room, keys, net = null, q = 0, due = 0, stageSeen = 0, relays = [false, false], seqs = {}, dirtyS = 1, dirtyR = 1, lastS = 0, lastR = 0, botT = [];
  const cur = () => G.flow[G.at], nxt = () => G.flow[G.at + 1], isBot = (id) => id.startsWith('bot'), P = () => Object.values(G.players);

  function load() {
    const old = LS.get('game');
    if (old && old.v === 1) { G = old.G; seqs = old.seqs || {}; due = old.due || 0; } else fresh();
  }
  function fresh() { const keep = G ? { cameo: G.cameo, mute: G.mute } : { cameo: true }; G = Object.assign(C.newGame(clone(content)), keep, { story: { h: '', m: '' }, spyOn: false }); seqs = {}; due = 0; }
  let saveT; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => LS.set('game', { v: 1, G, seqs, due }), 250); };
  addEventListener('pagehide', () => LS.set('game', { v: 1, G, seqs, due }));

  // ---------- what the phones get ----------
  function dataFor(s) {
    const c = G.content, t = s.k === 'who' && c.texts[s.i], l = s.k === 'line' && c.lines[s.i];
    if (s.k === 'who') return s.ph === 'ask' ? { kind: t.kind, t: t.t } : { w: t.w, by: t.by };
    if (s.k === 'line') { if (s.ph === 'write') return { open: l.open, ask: l.ask }; if (s.ph === 'show') return { mt: l.machine, o: C.lineResult(G, s.i).o.filter((x) => x.pid !== '*').map((x) => ({ t: x.t, b: x.best, s: x.spot })) }; return { o: C.lineOptions(G, s.i).map((x) => ({ id: x.id, t: x.t })) }; }
    if (s.k === 'give') return c.give;
    if (s.k === 'crowd') return { a: c.crowd.a, b: c.crowd.b, ask: c.crowd.ask };
    if (s.k === 'rare') return s.ph === 'ask' ? { a: c.rare.a, b: c.rare.b, ask: c.rare.ask } : { exp: c.rare.exp };
    if (s.k === 'duel') return s.ph === 'show' ? { side: G.duelSide } : { a: G.duel.a, b: G.duel.b };
    if (s.k === 'trial') return { claim: c.trial.claim, yes: c.trial.yes, no: c.trial.no };
    if (s.k === 'award') { const w = C.awards(G)[s.a]; return { id: w ? w.id.slice(0, 5) : '' }; }
    if (s.k === 'draw') return { id: ((G.drawn || []).slice(-1)[0] || '').slice(0, 5) };
    if (s.k === 'end') { const r = C.rounds(G); return { h: r.h, m: r.m }; }
    return {};
  }
  function sendS() {
    const s = cur(); q = Math.max(q + 1, Date.now()); lastS = Date.now(); dirtyS = 0;
    const a = s.key ? P().filter((p) => p.ans[s.key] != null && !isBot(p.id)).map((p) => p.id.slice(0, 5) + (seqs[p.id + s.key] || 0).toString(36).slice(-1)).join() : '';
    const hold = s.ph === 'show' || HOLD[s.k] && !s.key && s.k !== 'trial' ? HOLD[s.k] || 0 : 0;
    net && net.send('s', { q, run: G.seed, at: G.at + (s.k === 'draw' ? (G.drawn || []).length / 100 : 0), k: s.k, ph: s.ph, i: s.i, key: s.key, left: Math.max(0, due - Date.now()), tot: (s.sec || 1) * 1000, lock: !!G.locked, spy: !!G.spyOn, hold, a, d: dataFor(s) });
  }
  function sendR() {
    lastR = Date.now(); dirtyR = 0; const L = C.ledger(G), by = {};
    L.rank.forEach((l) => { if (!isBot(l.id)) by[l.id.slice(0, 5)] = [l.ink, l.last, l.place, G.players[l.id].n, C.persona(l)]; });
    net && net.send('r', { q: Math.max(q + 1, Date.now()), n: L.rank.length, by });
  }
  let stT; const toStage = () => { clearTimeout(stT); stT = setTimeout(() => bc.postMessage({ t: 'g', g: G, x: { room, url: link(), due, bots: P().some((p) => isBot(p.id)) } }), 60); };
  const link = () => new URL('./', location.href).href + '?r=' + room + '&k=' + keys.fp;

  /* called by a timer and also by the big screen's pulse, so it keeps going when this window is hidden */
  function tick() {
    const now = Date.now(), s = cur();
    if (s.key && !G.locked && due && now > due + 2500) { G.locked = true; dirtyS = 1; save(); toStage(); ui(); }
    if (dirtyR && now - lastR > 900) sendR();
    if ((dirtyS && now - lastS > 600) || now - lastS > 3000) sendS();
    clock();
  }
  setInterval(tick, 250);

  function onMsg(id, o) {
    let p = G.players[id];
    if (!p) { if (o.t !== 'hi' || Object.keys(G.players).length >= C.NAMES) return; p = C.join(G, id, o.n); dirtyR = 1; changed(); return; }
    if (o.t === 'hi') { dirtyR = 1; return; }
    if (o.t === 'tap') { const n = Date.now(); if (n - (p.tapAt || 0) > 700) { p.tapAt = n; bc.postMessage({ t: 'tap', id }); } return; }
    if (o.t === 'sus') { if (G.spyOn && p.sus.length < 3) { p.sus.push(Date.now()); changed(); } return; }
    if (o.t === 'a' && o.k === cur().key && Number.isInteger(o.c)) { const again = p.ans[o.k] != null && seqs[id + o.k] === o.c; dirtyS = 1; if (!again && C.accept(G, id, o.k, o.v)) { seqs[id + o.k] = o.c; changed(); } }
  }
  let chT; function changed() { save(); toStage(); clearTimeout(chT); chT = setTimeout(ui, 120); }

  // ---------- moving ----------
  function blocked() {
    const s = cur(), n = nxt();
    if (s.k === 'give' && !G.word) return 'اختر كلمة واحدة من كلمات القاعة أولًا';
    if (s.k === 'line' && s.ph === 'write' && !(G.pick[s.i] || []).length) return 'اختر السطور التي ستظهر على الشاشة أولًا';
    if (n && n.k === 'duel' && n.ph === 'best' && !(G.story.h.trim() && G.story.m.trim())) return 'ألصق القصتين أولًا';
    return '';
  }
  function step(d) {
    if (d > 0) {
      if (cur().k === 'draw' && !G.drawn.length && C.drawPool(G).length) return drawOne();
      const b = blocked(); if (b) { $('#why').textContent = b; $('#why').classList.add('no'); setTimeout(() => $('#why').classList.remove('no'), 400); return; }
    }
    let i = G.at + d; const empty = (f) => (f.k === 'spy' && !G.spy.some((x) => x.a)) || (f.k === 'award' && !C.awards(G)[f.a]); // nothing to show, so nobody waits for it
    while (G.flow[i] && empty(G.flow[i])) i += d;
    jump(i, d > 0);
  }
  function jump(i, open) {
    if (i < 0 || i >= G.flow.length) return; const s = G.flow[i]; G.at = i; botT.forEach(clearTimeout); botT = [];
    if (s.k === 'duel' && s.ph === 'best' && open) { const h = G.duelSide; G.duel = { [h]: G.story.h.trim(), [h === 'a' ? 'b' : 'a']: G.story.m.trim() }; }
    // coming back to a question keeps it closed until the operator opens the clock on purpose
    if (s.sec && open) { due = Date.now() + s.sec * 1000; G.locked = false; } else { due = 0; G.locked = !!s.key; }
    sendR(); sendS(); save(); toStage(); ui(); if (s.key && open) bots();
  }
  function moreTime(ms) { const s = cur(); if (!s.sec) return; due = Math.max(due, Date.now()) + ms; G.locked = false; dirtyS = 1; save(); toStage(); ui(); }
  function drawOne() { const pool = C.drawPool(G); if (!pool.length) return; const r = crypto.getRandomValues(new Uint32Array(1))[0]; G.drawn.push(pool[r % pool.length]); sendS(); save(); toStage(); ui(); }

  // ---------- a pretend crowd for rehearsals ----------
  const BL = ['أيُّ درعٍ لقتالٍ لو جمد', 'فاكتسى النهر ولم يخش أحد', 'كأنه خاف فغطّى نفسه', 'من سيغسله إذا الصدأ ورد؟', 'والسمك صار جنودًا من برد', 'وأنا جئت لأشرب، يا ولد', 'لا تتأخر، أمك طبخت كبسة', 'أنت نسيتني في الباص', 'شحنك على وشك الانتهاء', 'من معي؟', 'رد علي ولو مرة', 'غيّر كلمة السر، عرفتها'];
  const BW = ['القمر', 'البحر', 'النافذة', 'القمر', 'السماء', 'البحر', 'القمر', 'المطر', 'الشارع', 'البحر'], BR = ['كتاب', 'قلم', 'سلحفاة', 'شاحن', 'مفتاح', 'خيارة', 'جوارب', 'فاتورة', 'رمل', 'دفتر', 'ملعقة', 'بخور', 'مسمار', 'كيس شاي', 'تذكرة', 'قطة', 'بطارية', 'حجر'], BG = ['مكنسة', 'بصل', 'مطار', 'مكنسة', 'ثلاجة', 'مصعد', 'بصل', 'مكنسة'];
  const any = (a) => a[Math.floor(Math.random() * a.length)];
  function bots() {
    const s = cur(), B = P().filter((p) => isBot(p.id)); if (!s.key || G.locked) return; const span = Math.max(1500, Math.min(9000, due - Date.now() - 2000));
    B.forEach((p) => botT.push(setTimeout(() => {
      if (cur() !== s || Math.random() < .06) return; let v;
      if (s.k === 'who') { const t = G.content.texts[s.i], w = t.t.split(/\s+/), good = Math.random() < (t.warm ? .9 : [.44, .5, .57, .62][s.i % 4]); v = { c: good ? t.w : t.w === 'h' ? 'm' : 'h', s: 1 + Math.floor(Math.random() * 3), x: Math.random() < .5 ? Math.floor(w.length * .3) : Math.floor(Math.random() * w.length) }; if (w[v.x] === '/') delete v.x; }
      else if (s.ph === 'write') v = BL[(s.i ? 6 : 0) + Math.floor(Math.random() * 6)];
      else if (s.k === 'line') v = any(C.lineOptions(G, s.i).filter((o) => o.pid !== p.id)).id;
      else if (s.k === 'give') v = any(BG); else if (s.k === 'crowd') v = any(BW); else if (s.k === 'rare') v = any(BR);
      else if (s.k === 'duel') v = Math.random() < .6 ? G.duelSide : G.duelSide === 'a' ? 'b' : 'a';
      else if (s.k === 'trial') v = s.ph === 'before' ? any(['y', 'y', 'u', 'u', 'n']) : Math.random() < .6 ? p.ans.ta || 'u' : any(['n', 'n', 'y']);
      if (C.accept(G, p.id, s.key, v)) changed();
    }, 600 + Math.random() * span)));
  }
  function addBots() {
    for (let i = 0; i < 40; i++) setTimeout(() => { C.join(G, 'bot' + String(i).padStart(7, '0')); changed(); if (i === 39) bots(); }, i * 45);
    if (!G.story.h) G.story = { h: 'وجدت أمي المكنسة في السيارة. قالت: من أخذها؟ قلت: أبي، كان يكنس الرمل قبل سفره. فتحت جواله تبحث عن رسالة وداع، فوجدت آخر ما كتبه لي: لا تنسَ ترجّع المكنسة.', m: 'اهتز الجوال فوق المكنسة. رسالة من رقم محذوف: وصلت. نظرت إلى الباب المغلق منذ عام، ثم إلى الغبار الذي لم أكنسه حتى لا تضيع آثار قدميه. كتبت: أين؟ وظهرت كلمة واحدة: خلفك.' };
    changed();
  }

  // ---------- the panel's words ----------
  const N = (s) => { const t = s.k === 'who' && G.content.texts[s.i], r = G.content.texts.filter((x) => !x.warm); return { lobby: 'الدخول', who: t && (t.warm ? 'نص التجربة' : `النص ${r.indexOf(t) + 1}`) + (s.ph === 'show' ? ': الكشف' : ''), score: `النتيجة بعد الجولة ${s.round}`, give: 'كلمة للكاتب', duelgo: 'انطلاق المواجهة', line: `أجِز ${s.i + 1}: ` + { write: 'الكتابة', best: 'الأجمل', spot: 'سطر الآلة', show: 'الكشف' }[s.ph], crowd: 'كن الآلة' + (s.ph === 'show' ? ': الكشف' : ''), rare: 'كن إنسانًا' + (s.ph === 'show' ? ': فتح الظرف' : ''), duel: 'المواجهة: ' + { best: 'الأقوى', spot: 'من الإنسان', show: 'الكشف' }[s.ph], trial: 'المحكمة: ' + { before: 'التصويت الأول', pleaM: 'مرافعة الآلة', pleaH: 'مرافعة الإنسان', after: 'التصويت الثاني', show: 'النتيجة' }[s.ph], spy: 'كشف الدخيل', award: 'جائزة ' + (C.AWARDS[s.a] || {}).t, draw: 'السحب', end: 'الختام' }[s.k]; };
  function say(s) {
    const c = G.content;
    switch (s.k + (s.ph ? '.' + s.ph : '')) {
      case 'lobby': return 'رحّبوا، واطلبوا من الجميع مسح الرمز. من دخل يلمس النقطة ويبحث عن اسمه على الشاشة.';
      case 'who.ask': return c.texts[s.i].warm ? 'هذا للتجربة. اقرؤوا النص بصوت عالٍ، ثم اسألوا: إنسان أم آلة؟' : 'اقرؤوا النص بصوت عالٍ مرة واحدة، بالنبرة نفسها لكل النصوص.';
      case 'who.show': return `الكاتب: ${c.texts[s.i].by}. اسألوا واحدًا أخطأ: ما الكلمة التي خدعتك؟`;
      case 'score': return 'اتركوا الرقم ثانيتين قبل الكلام.';
      case 'give': return 'الكلمة الغريبة أمتع. اختاروا واحدة لا يستطيع أحد تحضير قصة لها مسبقًا.';
      case 'duelgo': return 'الكاتب يخرج ويكتب الآن حتى الجولة الرابعة. انسخوا الطلب للآلة وألصقوا قصتها في لوحة «القصتان».';
      case 'line.write': return s.i === 0 && c.lines[0].story ? 'لا ترووا قصة البيت الآن. ستظهر عند الكشف.' : 'ذكّروهم أن الأسماء لا تظهر إلا عند الكشف.';
      case 'line.best': return 'اقرؤوا السطور بصوت عالٍ. لا يقدر أحد أن يصوّت لسطره.';
      case 'line.spot': return 'السطور نفسها، والسؤال تغيّر.';
      case 'line.show': return c.lines[s.i].story || 'اطلبوا تصفيقًا لصاحب أجمل سطر، دون أن تطلبوا منه الوقوف.';
      case 'crowd.ask': return 'اطلبوا منهم أول كلمة تخطر على البال.';
      case 'crowd.show': return 'اشرحوا هنا في دقيقة واحدة: النموذج اللغوي يحسب احتمال الكلمة التالية، كما فعلتم الآن.';
      case 'rare.ask': return 'توقعات الآلة مكتوبة قبل الأمسية ولم يرها أحد.';
      case 'rare.show': return 'اختاروا كلمتين غريبتين من الشاشة واسألوا عن سببهما.';
      case 'duel.best': return 'اقرؤوا القصتين بصوت واحد وبلا تمثيل. ثم التصويت.';
      case 'duel.spot': return 'لا تلمّحوا بشيء. الكاتب في القاعة وقد يبتسم.';
      case 'duel.show': return 'الكاتب يقف الآن ليحيّيه الجمهور.';
      case 'trial.before': return 'اطلبوا متطوعًا للمرافعة عن الإنسان أثناء هذا التصويت.';
      case 'trial.pleaM': return 'اقرؤوا المرافعة المكتوبة هنا بصوت عالٍ: ' + c.trial.plea;
      case 'trial.pleaH': return 'الميكروفون لمتطوع واحد، دقيقة بلا ورقة.';
      case 'trial.after': return 'تصويت سريع. الفائز من حرّك الأصوات، وليس من معه الأكثرية.';
      case 'trial.show': return 'اسألوا شخصًا غيّر رأيه: ما الجملة التي غيّرتك؟';
      case 'spy': return 'اكشفوا السطور التي قلتموها خلال الأمسية وكانت من كتابة الآلة.';
      case 'award': { const w = C.awards(G)[s.a]; return w ? `الاسم على الشاشة: ${C.penName(G.players[w.id].n)}. جوال الفائز يومض، ويعرّف بنفسه إن أراد.` : 'لا فائز بهذه الجائزة. انتقلوا إلى التالية.'; }
      case 'draw': return 'كل من شارك ثلاث مرات أو أكثر له الفرصة نفسها. يمكن إعادة السحب لو كان الفائز قد خرج.';
      case 'end': return 'ذكّروهم بحفظ البطاقة من الجوال. حمّلوا سطور الأمسية من الأسفل لنادي الثقافة.';
    } return '';
  }

  const tallyWords = (key) => C.wordResult(Object.assign({}, G, { block: [] }), key).list;
  function work() {
    const s = cur(), left = P().filter((p) => p.ans[s.key] != null).length;
    if (s.k === 'give') return `<h2>اختر كلمة</h2><div class="ws">${tallyWords('g').map((x) => `<button data-word="${E(x.w)}" aria-pressed="${G.word === x.w}">${E(x.w)} <b>${x.n}</b></button>`).join('') || '<p>تظهر الكلمات هنا فور وصولها.</p>'}</div>`;
    if (s.k === 'line' && s.ph === 'write') {
      const pk = G.pick[s.i] || [], seen = new Set();
      const L = P().filter((p) => p.ans[s.key]).filter((p) => { const k = C.norm(p.ans[s.key]); if (seen.has(k) && !pk.includes(p.id)) return false; seen.add(k); return true; });
      return `<h2>اختر من 3 إلى 5 سطور <small>اختير ${pk.length}</small></h2><p>لا يظهر على الشاشة إلا ما تختاره. نوّعوا: سطر جميل، وسطر مضحك، وسطر يشبه الآلة.</p><div class="ln">${L.map((p) => `<button data-pick="${p.id}" aria-pressed="${pk.includes(p.id)}">${E(p.ans[s.key])}</button>`).join('') || '<p>تظهر السطور هنا فور وصولها.</p>'}</div>`;
    }
    if (s.k === 'crowd' || s.k === 'rare') { const key = s.k === 'crowd' ? 'wc' : 'wr', bl = G.block.map(C.norm); return `<h2>اضغط أي كلمة لإخفائها</h2><p>الكلمة المخفية لا تظهر على الشاشة ولا تُحسب.</p><div class="ws">${tallyWords(key).map((x) => `<button class="hide" data-hide="${E(x.w)}" aria-pressed="${bl.includes(x.k)}">${E(x.w)} <b>${x.n}</b></button>`).join('') || '<p>تظهر الكلمات هنا فور وصولها.</p>'}</div>`; }
    if (s.k === 'draw') return `<h2>السحب</h2><p>${C.drawPool(G).length} لهم فرصة الآن.</p><button class="b" id="again">${G.drawn.length ? 'اسحب اسمًا آخر' : 'اسحب'}</button>`;
    if (s.k === 'end') return `<h2>سطور الأمسية</h2><p>ملف نصي بالسطور والكلمات والأسماء المستعارة، بلا أي اسم حقيقي.</p><button class="b" id="dl">حمّل الملف</button>`;
    if (s.k === 'who' && s.ph === 'ask') { const r = C.whoResult(P(), G.content, s.i); return `<h2>الأصوات الآن <small>${left} صوّتوا</small></h2><p>إنسان ${r.h}، آلة ${r.m}. لا تقلها للقاعة.</p>`; }
    return '';
  }

  function ui() {
    const s = cur(), n = nxt(), real = P().filter((p) => !isBot(p.id)).length, bt = P().length - real;
    $('#now').textContent = N(s); $('#say').textContent = say(s); $('#why').textContent = blocked();
    $('#next span').textContent = s.k === 'draw' && !G.drawn.length ? 'اسحب اسمًا' : n ? N(n) : 'انتهت الأمسية'; $('#next').disabled = !n;
    $('#ppl').textContent = real + (bt ? ` و${bt} وهميًا` : ''); $('#ans').hidden = !s.key; if (s.key) $('#ans b').textContent = `${P().filter((p) => p.ans[s.key] != null).length} من ${P().length}`;
    const w = work(); if ($('#work').dataset.h !== w) { const t = $('#work').scrollTop; $('#work').innerHTML = w; $('#work').dataset.h = w; $('#work').scrollTop = t; }
    $('#time').hidden = !s.sec; $('#t1').textContent = due ? '+15 ثانية' : 'افتح الوقت';
    $('#flow').innerHTML = G.flow.map((f, i) => `<button data-j="${i}" class="${i === G.at ? 'on' : i < G.at ? 'was' : ''}">${N(f)}</button>`).join(''); const on = $('#flow .on'); if (on && on.dataset.j !== $('#flow').dataset.at) { $('#flow').dataset.at = on.dataset.j; $('#flow').scrollTop = on.offsetTop - 140; }
    $('#spy').innerHTML = `<label><input type="checkbox" id="son"${G.spyOn ? ' checked' : ''}> أظهر زر الشك على الجوالات</label>` + G.spy.map((x, i) => `<div class="sp"><p>${E(x.t)}</p><button class="b" data-spy="${i}">${!x.a ? 'سأقولها الآن' : !x.b ? 'انتهيت منها' : 'قيلت'}</button></div>`).join('');
    ['h', 'm'].forEach((k) => { const e = $('#st-' + k); if (document.activeElement !== e) e.value = G.story[k]; $('#wc-' + k).textContent = count(e.value); });
    $('#word').textContent = G.word || 'لم تُختر بعد'; $('#cameo').checked = !!G.cameo; $('#mute').checked = !!G.mute; $('#bots').textContent = bt ? 'أخرج الجمهور الوهمي' : 'أدخل 40 وهميًا'; $('#edit').disabled = G.at > 0; $('#room').textContent = room;
    lamps();
  }
  const count = (t) => (t.trim() ? t.trim().split(/\s+/).length : 0) + ' كلمة';
  function clock() { const s = cur(), l = Math.ceil((due - Date.now()) / 1000); const e = $('#left'); if (!s.sec) { e.textContent = ''; return; } e.textContent = !due ? 'الوقت مغلق' : l > 0 ? l : 'انتهى الوقت'; $('#next').classList.toggle('go', !!due && l <= 0); }
  function lamps() { const ok = Date.now() - stageSeen < 5000, u = relays.filter(Boolean).length; const L = (id, on, t) => { const e = $(id); e.className = on ? 'yes' : 'nope'; e.querySelector('span').textContent = t; }; L('#l1', ok, ok ? 'الشاشة الكبيرة مفتوحة' : 'الشاشة الكبيرة مغلقة'); L('#l2', u > 0, u === 2 ? 'الجوالات متصلة بالمسارين' : u ? 'الجوالات متصلة بمسار واحد' : 'لا يوجد اتصال بالإنترنت'); }
  setInterval(lamps, 1500);

  // ---------- wiring ----------
  const sure = (t) => confirm(t);
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, s = cur();
    if (b.id === 'next') { step(1); b.blur(); }
    else if (b.id === 'back') { step(-1); b.blur(); }
    else if (b.id === 't1') { moreTime(due ? 15000 : s.sec * 1000); }
    else if (b.id === 't0') { due = Date.now(); dirtyS = 1; toStage(); ui(); }
    else if (d.j) { if (+d.j !== G.at && sure(`الانتقال إلى «${N(G.flow[+d.j])}»؟`)) jump(+d.j, +d.j > G.at); }
    else if (d.word) { G.word = d.word; changed(); }
    else if (d.pick) { const k = (G.pick[s.i] = G.pick[s.i] || []), i = k.indexOf(d.pick); if (i >= 0) k.splice(i, 1); else if (k.length < 5) k.push(d.pick); changed(); }
    else if (d.hide) { const k = C.norm(d.hide), i = G.block.map(C.norm).indexOf(k); if (i >= 0) G.block.splice(i, 1); else G.block.push(d.hide); changed(); }
    else if (d.spy) { const x = G.spy[+d.spy]; if (!x.a) x.a = Date.now(); else if (!x.b) x.b = Date.now(); changed(); }
    else if (b.id === 'again') drawOne();
    else if (b.id === 'dl') file('qalam-alala.txt', book());
    else if (b.id === 'open') window.open('stage.html', 'qalam-stage');
    else if (b.id === 'copy') { copy(link(), b); }
    else if (b.id === 'prompt') copy(`اكتب قصة قصيرة جدًا بالعربية الفصحى في حدود ${G.content.duel.words} كلمة عن: ${G.content.duel.topic}. يجب أن تظهر فيها كلمة «${G.word || '...'}». لا تكتب عنوانًا ولا مقدمة ولا تعليقًا، القصة فقط.`, b);
    else if (b.id === 'bots') { if (P().some((p) => isBot(p.id))) { P().forEach((p) => { if (isBot(p.id)) delete G.players[p.id]; }); Object.keys(G.pick).forEach((k) => { G.pick[k] = G.pick[k].filter((id) => G.players[id]); }); G.drawn = G.drawn.filter((id) => G.players[id]); dirtyR = 1; changed(); } else addBots(); }
    else if (b.id === 'reset') { if (sure('تبدأ أمسية جديدة، وتُمسح نقاط هذه الأمسية وإجاباتها. الرمز نفسه يبقى صالحًا. متأكد؟')) { fresh(); sendR(); sendS(); save(); toStage(); ui(); } }
    else if (b.id === 'newroom') { if (sure('يتغير رقم الغرفة والرمز، وأي ملصق مطبوع بالرمز القديم لن يعمل. متأكد؟')) { newRoom().then(() => { fresh(); connect(); save(); toStage(); ui(); }); } }
    else if (b.id === 'edit') editor();
    else if (b.id === 'ex') file('qalam-content.json', JSON.stringify(content, null, 1));
    else if (b.id === 'demo') { if (sure('تُستبدل نصوصكم بالمحتوى التجريبي. حمّلوا نسخة منها قبل ذلك إن أردتم. متأكد؟')) { setContent(clone(window.CONTENT)); editor(); } }
  });
  const copy = (t, b) => navigator.clipboard.writeText(t).then(() => { const o = b.textContent; b.textContent = 'نُسخ'; setTimeout(() => { b.textContent = o; }, 1200); }, () => prompt('انسخ من هنا:', t));
  const file = (n, t) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + t], { type: 'text/plain;charset=utf-8' })); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); };
  function book() { const r = C.rounds(G), nm = (p) => C.penName(p.n), o = [`قلم الآلة. البشر ${r.h}، الآلة ${r.m}`, '']; G.content.lines.forEach((l, i) => { o.push(l.open.replace(/\s*\/\s*/g, ' ... ')); P().forEach((p) => { const t = p.ans['lt' + i]; if (t && !isBot(p.id)) o.push(`  ${t}  (${nm(p)})`); }); o.push(''); }); o.push(`${G.content.rare.a} ...`, '  ' + C.wordResult(G, 'wr').list.map((x) => x.w).join('، ')); return o.join('\r\n'); }
  document.addEventListener('change', (e) => {
    const t = e.target; if (t.id === 'son') { G.spyOn = t.checked; dirtyS = 1; changed(); } else if (t.id === 'cameo' || t.id === 'mute') { G[t.id] = t.checked; changed(); }
    else if (t.id === 'im') { const f = t.files[0]; t.value = ''; if (f) f.text().then((x) => { const c = JSON.parse(x.replace(/^\ufeff/, '')), bad = check(c); if (bad) throw Error(bad); setContent(c); editor(); }).catch((er) => alert('لم يُقبل الملف: ' + er.message)); }
  });
  document.addEventListener('input', (e) => { const m = /^st-([hm])$/.exec(e.target.id); if (m) { G.story[m[1]] = e.target.value; $('#wc-' + m[1]).textContent = count(e.target.value); save(); $('#why').textContent = blocked(); } });
  addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || $('#ed').open) return; const k = { PageDown: 1, ArrowLeft: 1, ' ': 1, PageUp: -1, ArrowRight: -1 }[e.key]; if (k) { e.preventDefault(); step(k); } });
  bc.onmessage = (e) => { const m = e.data; if (m.t === 'need') { stageSeen = Date.now(); toStage(); } else if (m.t === 'alive') { stageSeen = Date.now(); tick(); } else if (m.t === 'step') step(m.d); };

  // ---------- the evening's texts ----------
  function check(c) {
    if (!c || !Array.isArray(c.texts) || !c.texts.some((t) => !t.warm)) return 'لا يوجد فيه نصوص';
    if (c.texts.some((t) => !t.t || !['h', 'm'].includes(t.w))) return 'نص ناقص أو بلا كاتب';
    if (!Array.isArray(c.lines) || !c.lines.length || c.lines.some((l) => !l.open || !l.machine)) return 'جولة «أجِز» ناقصة';
    if (!c.sec || !c.give || !c.duel || !c.crowd || !c.rare || !Array.isArray(c.rare.exp) || !c.trial) return 'جولة ناقصة'; return '';
  }
  function setContent(c) { content = c; LS.set('content', c); fresh(); sendR(); sendS(); save(); toStage(); ui(); }
  const F = (p, l, v, big) => `<label class="f">${l}${big ? `<textarea data-p="${p}" rows="${big}">${E(v)}</textarea>` : `<input data-p="${p}" value="${E(v)}">`}</label>`;
  function editor() {
    const c = content, d = $('#ed'); $('#edb').innerHTML = `
      <section><h3>من كتبها؟</h3><p>النص الأول للتجربة ولا يُحسب. ضعوا / بين شطري البيت.</p>${c.texts.map((t, i) => `<div class="tx"><div class="r3">${F(`texts.${i}.kind`, 'النوع', t.kind)}<label class="f">الكاتب الحقيقي<select data-p="texts.${i}.w"><option value="h"${t.w === 'h' ? ' selected' : ''}>إنسان</option><option value="m"${t.w === 'm' ? ' selected' : ''}>آلة</option></select></label>${F(`texts.${i}.by`, 'الاسم الذي يظهر عند الكشف', t.by)}</div>${F(`texts.${i}.t`, 'النص', t.t, 3)}${F(`texts.${i}.note`, 'تعليق عند الكشف', t.note, 2)}${t.warm ? '' : `<button type="button" class="b" data-del="${i}">احذف هذا النص</button>`}</div>`).join('')}<button type="button" class="b" id="add">أضف نصًا</button></section>
      <section><h3>أجِز</h3>${c.lines.map((l, i) => `<div class="tx">${F(`lines.${i}.open`, 'البداية', l.open)}${F(`lines.${i}.ask`, 'التعليمات', l.ask)}${F(`lines.${i}.machine`, 'سطر الآلة', l.machine)}${F(`lines.${i}.story`, 'قصة تُروى عند الكشف', l.story, 2)}</div>`).join('')}</section>
      <section><h3>المواجهة</h3>${F('duel.topic', 'الموضوع', c.duel.topic)}${F('duel.writer', 'وصف الكاتب على الشاشة', c.duel.writer)}</section>
      <section><h3>كن الآلة، ثم كن إنسانًا</h3>${F('crowd.a', 'الجملة الأولى قبل الفراغ', c.crowd.a)}${F('rare.a', 'الجملة الثانية قبل الفراغ', c.rare.a)}${F('rare.exp', 'توقعات الآلة، بينها فاصلة', c.rare.exp.join('، '))}</section>
      <section><h3>المحكمة</h3>${F('trial.claim', 'العبارة', c.trial.claim)}${F('trial.yes', 'زر الموافق', c.trial.yes)}${F('trial.no', 'زر المعارض', c.trial.no)}${F('trial.plea', 'مرافعة الآلة', c.trial.plea, 4)}</section>
      <section><h3>الدخيل</h3>${F('spy', 'سطور تقولونها خلال الأمسية، كل سطر وحده', (c.spy || []).join('\n'), 4)}</section>`; if (!d.open) d.showModal();
  }
  function readEd() { const c = clone(content); $$('#edb [data-p]').forEach((e) => { const p = e.dataset.p.split('.'), v = e.value.trim(); if (e.dataset.p === 'rare.exp') { c.rare.exp = v.split(/[،,]/).map((x) => x.trim()).filter(Boolean); return; } if (e.dataset.p === 'spy') { c.spy = v.split('\n').map((x) => x.trim()).filter(Boolean); return; } let o = c; p.slice(0, -1).forEach((k) => { o = o[k]; }); o[p[p.length - 1]] = v; }); return c; }
  $('#ed').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'add') { content = readEd(); content.texts.push({ kind: '', w: 'h', by: '', t: '', note: '' }); editor(); }
    else if (b.dataset.del) { content = readEd(); content.texts.splice(+b.dataset.del, 1); editor(); }
    else if (b.id === 'save') { const c = readEd(), bad = check(c); if (bad) { alert('لم يُحفظ: ' + bad); return; } setContent(c); $('#ed').close(); }
    else if (b.id === 'shut') { content = LS.get('content') || clone(window.CONTENT); $('#ed').close(); }
  });

  async function newRoom() { room = String(10000 + crypto.getRandomValues(new Uint32Array(1))[0] % 90000); keys = await window.Net.makeKeys(); LS.set('room', { room, keys }); }
  async function connect() { if (net) { net.clear(); net.stop(); } relays = [false, false]; net = await window.Net.host(room, keys, onMsg, (a) => { relays = a; lamps(); }); sendR(); sendS(); }
  async function start() {
    const r = LS.get('room'); if (r && r.keys) { room = r.room; keys = r.keys; } else await newRoom();
    load(); ui(); toStage(); await connect(); try { await navigator.wakeLock.request('screen'); } catch (e) { }
    if (/^(localhost|127\.)/.test(location.hostname)) $('#local').hidden = false;
  }
  // two open panels would fight over the same room
  if (navigator.locks) navigator.locks.request('qalam-host', { ifAvailable: true }, (l) => { if (!l) { $('#twin').hidden = false; return; } start(); return new Promise(() => { }); }); else start();
  window.CONTROL = { get G() { return G; }, step, jump, link: () => link(), get room() { return room; } };
})();
