/* قلم الآلة: the phone. One thing to do on each screen, and every tap can be changed until time runs out. */
(function () {
  'use strict';
  const C = window.Core, app = document.getElementById('app'), bar = document.getElementById('time'), off = document.getElementById('off');
  const E = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const LS = { get(k, d) { try { const v = JSON.parse(localStorage.getItem('qalam.' + k)); return v == null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('qalam.' + k, JSON.stringify(v)); } catch (e) { } } };
  const buzz = (n) => { try { navigator.vibrate && navigator.vibrate(n); } catch (e) { } };
  const url = new URLSearchParams(location.search);
  const rnd = () => { const a = crypto.getRandomValues(new Uint8Array(10)); return [...a].map((x) => 'abcdefghijklmnopqrstuvwxyz0123456789'[x % 36]).join(''); };

  // ?tab=x keeps a second player apart in the same browser, for rehearsals
  const tab = url.get('tab') || '';
  let me = LS.get('me' + tab, null); if (!me || !/^[a-z0-9]{10}$/.test(me.id)) { me = { id: rnd(), n: Math.floor(Math.random() * C.NAMES), in: '' }; LS.set('me' + tab, me); }
  const saveMe = () => LS.set('me' + tab, me), tag = me.id.slice(0, 5);
  let mem = LS.get('mem' + tab, { run: '', ans: {}, seq: {}, sus: 0 }); const saveMem = () => LS.set('mem' + tab, mem);

  let S = null, R = null, net = null, shown = '', due = 0, tot = 1, holdT, offT, wasUp = false;
  const mine = () => (R && R.by[tag]) || null;
  const V = (h, cls) => { app.innerHTML = `<section class="scr ${cls || ''}">${h}</section>`; };
  const $ = (q) => app.querySelector(q), $$ = (q) => [...app.querySelectorAll(q)];
  const up = `<svg viewBox="0 0 90 80" aria-hidden="true">${[[45, 10, 'FFAB40'], [30, 25, 'FFAB40'], [60, 25, 'FFAB40'], [15, 40, 'FFAB40'], [75, 40, 'FFAB40'], [45, 40, '4B7BFF'], [45, 55, '4B7BFF'], [45, 70, '4B7BFF']].map((p) => `<path fill="#${p[2]}" d="M${p[0]} ${p[1] - 9}l9 9-9 9-9-9z"/>`).join('')}</svg>`;
  const dots = (n) => '<i class="dot"></i>'.repeat(n);
  const verse = (t) => E(t).replace(/\s*\/\s*/g, '<br>');

  // ---------- sending: keep asking until the laptop says it has our latest answer ----------
  const pend = () => { if (!S || !S.key || mem.ans[S.key] == null) return false; const m = (S.a || '').match(new RegExp('(?:^|,)' + tag + '(.)')); return !m || m[1] !== mem.seq[S.key].toString(36).slice(-1); };
  function push() { if (S && S.key && mem.ans[S.key] != null) net.send({ t: 'a', k: S.key, v: mem.ans[S.key], c: mem.seq[S.key] }); }
  function answer(v) { const k = S.key; if (!k) return; mem.ans[k] = v; mem.seq[k] = ((mem.seq[k] || 0) + 1) % 36; saveMem(); push(); mark(); }
  function mark() { const o = $('.ok'); if (!o) return; const w = pend(); o.classList.toggle('wait', w); o.lastChild.textContent = w ? 'نرسلها الآن' : o.dataset.t; }
  setInterval(() => { if (!net || !S) return; if (me.in === S.run && !mine()) net.send({ t: 'hi', n: me.n }); if (pend()) push(); mark(); }, 2200);

  // ---------- screens ----------
  function code(msg) {
    V(`<h1>اكتب رقم الغرفة</h1><p class="sub">${msg || 'الرقم مكتوب على الشاشة الكبيرة.'}</p><input class="code" inputmode="numeric" maxlength="5" autocomplete="off" aria-label="رقم الغرفة"><button class="cta" disabled>ادخل</button><a class="op" href="control.html">تدير الأمسية؟ افتح لوحة التشغيل</a>`, 'mid');
    const i = $('.code'), b = $('.cta'), go = () => { if (i.value.length === 5) { url.set('r', i.value); history.replaceState(null, '', '?r=' + i.value + (tab ? '&tab=' + tab : '')); connect(i.value, null); } };
    i.oninput = () => { i.value = i.value.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, ''); b.disabled = i.value.length !== 5; if (i.value.length === 5) i.blur(); };
    i.onkeydown = (e) => { if (e.key === 'Enter') go(); }; b.onclick = go;
  }
  function naming() {
    V(`<div class="name"><p>اسمك الليلة</p><b class="hum">${C.penName(me.n)}</b></div><button class="cta" id="y">هذا اسمي</button><button class="cta quiet" id="n">أعطني غيره</button>`, 'mid');
    $('#n').onclick = () => { me.n = (me.n + 1 + Math.floor(Math.random() * (C.NAMES - 1))) % C.NAMES; saveMe(); $('b').textContent = C.penName(me.n); buzz(8); };
    $('#y').onclick = () => { me.in = S.run; saveMe(); buzz(15); net.send({ t: 'hi', n: me.n }); shown = ''; draw(); };
  }
  function lobby() {
    V(`<h1 class="hum" id="nm">${C.penName((mine() || [0, 0, 0, me.n])[3])}</h1><button class="tap" aria-label="المسني"><i class="dot"></i></button><p class="sub">المس النقطة، وابحث عن اسمك على الشاشة الكبيرة</p>`, 'mid');
    let last = 0; $('.tap').onclick = (e) => { const b = e.currentTarget; buzz(12); b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 130); if (Date.now() - last > 900) { last = Date.now(); net.send({ t: 'tap' }); } };
  }
  function look(h, sub) {
    const left = 3 - mem.sus, sp = S.spy && ['lobby', 'who', 'score', 'duelgo', 'line', 'crowd', 'rare', 'duel', 'trial'].includes(S.k);
    V(`${up}<h1>${h || 'ارفع رأسك'}</h1>${sub ? `<p class="sub">${sub}</p>` : ''}${sp ? `<button class="susp"${left ? '' : ' disabled'}><b>${left ? 'هذا الكلام كتبته آلة!' : 'استعملت شكوكك الثلاثة'}</b><span>${[0, 1, 2].map((i) => `<i class="dot${i < left ? '' : ' u'}"></i>`).join('')}</span></button>` : ''}`, 'mid up');
    const b = $('.susp'); if (b && left) b.onclick = () => { net.send({ t: 'sus', c: mem.sus }); mem.sus++; saveMem(); buzz([20, 40, 20]); look('سجّلنا شكّك', 'سنعرف في آخر الأمسية هل كنت على حق.'); };
  }
  const two = (d) => [['a', `<b>القصة الأولى</b>${E(d.a)}`], ['b', `<b>القصة الثانية</b>${E(d.b)}`]];
  const time = () => Math.max(0, due - Date.now());

  function who(d) {
    const a = mem.ans[S.key], words = d.t.split(/\s+/);
    V(`<div class="read"><p class="kind">${E(d.kind)}</p><p class="txt mz">${words.map((w, i) => (w === '/' ? '<br>' : `<span data-i="${i}">${E(w)}</span>`)).join(' ')}</p><p class="hint"></p></div>
      <div class="sides"><div class="side h" role="button" tabindex="0" data-c="h"><b class="hum">إنسان</b><div class="sure"></div></div><div class="side m" role="button" tabindex="0" data-c="m"><b class="hj">آلة</b><div class="sure"></div></div></div>`, 'who');
    let v = a ? { ...a } : null;
    $$('.sure').forEach((s) => { s.innerHTML = [['أخمّن', '+10', '0'], ['أميل', '+20', '−10'], ['متأكد', '+30', '−30']].map((x, i) => `<button data-s="${i + 1}"><span class="d">${dots(i + 1)}</span>${x[0]}<small><bdi dir="ltr">${x[1]}</bdi> أو <bdi dir="ltr">${x[2]}</bdi></small></button>`).join(''); });
    const paint = () => {
      $('.sides').classList.toggle('done', !!v); $('.read').classList.toggle('pick', !!v);
      $$('.side').forEach((s) => s.classList.toggle('on', !!v && s.dataset.c === v.c));
      $$('.sure button').forEach((b) => { const on = !!v && +b.dataset.s === v.s; b.setAttribute('aria-pressed', on); b.tabIndex = v && b.closest('.side').dataset.c === v.c ? 0 : -1; });
      $$('.txt span').forEach((s) => s.classList.toggle('x', !!v && v.x === +s.dataset.i));
      $('.hint').textContent = !v ? 'من كتبها؟' : v.x == null ? 'المس الكلمة التي كشفته لك' : 'تقدر تغيّر رأيك حتى ينتهي الوقت';
    };
    const pick = (c) => { if (!time()) return; if (v && v.c === c) return; v = { c, s: v ? v.s : 1, ...(v && v.x != null ? { x: v.x } : {}) }; buzz(12); answer(v); paint(); };
    $$('.side').forEach((s) => { s.onclick = () => pick(s.dataset.c); s.onkeydown = (e) => { if (e.target === s && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(s.dataset.c); } }; });
    $$('.sure button').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); if (!time()) return; v.s = +b.dataset.s; buzz(8 * v.s); answer(v); paint(); }; });
    $$('.txt span').forEach((s) => { s.onclick = () => { if (!v || !time()) return; v.x = +s.dataset.i; buzz(8); answer(v); paint(); }; });
    paint();
  }

  function write(o) { // o: {top, max, one, eg, okText}
    const has = mem.ans[S.key];
    const form = (val) => {
      V(`${o.top}${o.one ? `<input maxlength="${o.max}" autocomplete="off" enterkeyhint="send" placeholder="${E(o.eg || 'كلمة واحدة')}" aria-label="إجابتك">` : `<textarea maxlength="${o.max}" enterkeyhint="send" placeholder="${E(o.eg || 'اكتب هنا')}" aria-label="إجابتك"></textarea>`}<div class="ft"><button class="cta" disabled>أرسل</button>${o.one ? '' : `<span class="num">${o.max}</span>`}</div>`, 'wr');
      const f = $('input,textarea'), b = $('.cta'); f.value = val || '';
      const ch = () => { b.disabled = !f.value.trim(); const n = $('.ft span'); if (n) n.textContent = o.max - [...f.value].length; }; f.oninput = ch; ch();
      const go = () => { const t = f.value.trim().replace(/\s+/g, ' '); if (!t || !time()) return; if (o.one && t.split(' ').length > 2) { f.value = t.split(' ')[0]; ch(); return; } buzz(18); f.blur(); answer(t); sent(); };
      b.onclick = go; f.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } };
    };
    const sent = () => { V(`${o.top}<p class="sent mz">${E(mem.ans[S.key])}</p><p class="ok" data-t="وصلت"><i class="dot"></i><span>وصلت</span></p><button class="cta quiet">عدّلها</button>`, 'wr'); mark(); $('.cta').onclick = () => form(mem.ans[S.key]); };
    has != null ? sent() : form('');
  }

  function choose(title, opts, cls) { // opts: [value, html, disabledNote]
    V(`<h1>${title}</h1><div class="two${cls === 'big' ? ' wide' : ''}" style="${cls === 'big' ? 'flex:1' : ''}">${opts.map((o) => `<button class="opt ${cls || 'mz'}" data-v="${o[0]}" aria-pressed="false"${o[2] ? ' disabled' : ''}><i></i><span>${o[1]}${o[2] ? `<small>${o[2]}</small>` : ''}</span></button>`).join('')}</div>`, 'ls');
    const paint = () => $$('.opt').forEach((b) => b.setAttribute('aria-pressed', mem.ans[S.key] === b.dataset.v));
    $$('.opt').forEach((b) => { b.onclick = () => { if (!time()) return; buzz(12); answer(b.dataset.v); paint(); }; }); paint();
  }

  const total = () => { const m = mine(); return m ? `<p class="tot"><i class="dot"></i>حبرك ${m[0]}</p>` : ''; };
  function gain(head, sub, cls, bigCls) {
    const m = mine(), g = m ? m[1] : 0, played = m != null;
    V(`${head ? `<h1 class="${bigCls || ''}">${head}</h1>` : ''}${played ? `<div class="gain num">${g > 0 ? '+' + g : g < 0 ? '−' + Math.abs(g) : '0'}</div>` : ''}<p class="sub">${sub || ''}</p>${total()}`, 'mid res ' + (cls || ''));
    if (g > 0) buzz([15, 50, 30]);
  }

  function result() {
    const d = S.d || {}, k = S.k;
    if (k === 'who') { const a = mem.ans['w' + S.i]; return gain(d.w === 'h' ? 'إنسان' : 'آلة', a ? (a.c === d.w ? 'أصبت. ' : 'انخدعت. ') + 'الكاتب: ' + E(d.by) : 'الكاتب: ' + E(d.by), d.w, d.w === 'h' ? 'big hum' : 'big hj'); }
    if (k === 'line') { const my = mem.ans['lt' + S.i], mo = (d.o || []).find((x) => x.t === my); return gain('', `سطر الآلة كان: «${E(d.mt)}»${mo ? `<br>سطرك أعجب ${mo.b}، وظنه ${mo.s} من الآلة.` : ''}`, ''); }
    if (k === 'crowd') return gain('', mem.ans.wc ? `كلمتك: ${E(mem.ans.wc)}` : 'لم تكتب هذه المرة', '');
    if (k === 'rare') { const w = mem.ans.wr, hit = w && (d.exp || []).map(C.norm).includes(C.norm(w)); return gain('', w ? (hit ? `«${E(w)}» كانت في ظرف الآلة` : `«${E(w)}» لم تتوقعها الآلة`) : 'لم تكتب هذه المرة', hit ? 'm' : 'h'); }
    if (k === 'duel') return gain('', mem.ans.dh ? (mem.ans.dh === d.side ? 'عرفت قصة الإنسان' : 'خدعتك الآلة') : 'لم تصوّت هذه المرة', '');
    if (k === 'trial') return gain('', mem.ans.ta && mem.ans.tb ? (mem.ans.ta === mem.ans.tb ? 'بقيت على رأيك' : 'غيّرت رأيك، وهذا شجاعة') : 'لم تصوّت مرتين', '');
    if (k === 'spy') return gain('', 'حبر من شكوكك الصحيحة', '');
    if (k === 'award' || k === 'draw') { if (d.id === tag) { buzz([80, 60, 80, 60, 200]); return V(`<h1>أنت!</h1><p class="big hum">${C.penName((mine() || [0, 0, 0, me.n])[3])}</p><h1>قف وارفع جوالك</h1>`, 'mid res win'); } return look('ارفع رأسك'); }
    if (k === 'end') return finish();
  }

  // ---------- the keepsake ----------
  function finish() {
    const m = mine(); if (!m) return look('شكرًا لحضورك');
    const pr = C.PERSONAS[m[4]] || C.PERSONAS[7], d = S.d;
    V(`<canvas class="card" width="1080" height="1350" role="img" aria-label="${E(C.penName(m[3]) + '، ' + pr[0])}"></canvas><button class="cta">احفظ بطاقتك</button>`, 'mid');
    const cv = $('canvas'), x = cv.getContext('2d');
    const paint = () => {
      const T = (t, y, f, c, w) => { x.font = f; x.fillStyle = c; x.fillText(t, 540, y, w || 940); }, D = (cx, cy, r, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(cx, cy - r); x.lineTo(cx + r, cy); x.lineTo(cx, cy + r); x.lineTo(cx - r, cy); x.fill(); };
      x.direction = 'rtl'; x.textAlign = 'center';
      x.fillStyle = '#FFAB40'; x.fillRect(0, 0, 1080, 1350); x.fillStyle = '#0B46DB'; x.beginPath(); x.moveTo(0, 0); x.lineTo(400, 0); x.lineTo(0, 360); x.fill();
      let s = 7; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 70; i++) { const q = r(), a = 400 * q, b = 360 * (1 - q), o = 6 + r() * 60; D(a + o * .7, b + o * .7, 6 + r() * 12, r() < .12 ? '#FF2440' : '#0B46DB'); }
      let z = 170; do { z -= 6; x.font = `900 ${z}px ZN`; } while (x.measureText(C.penName(m[3])).width > 900); T(C.penName(m[3]), 590, x.font, '#0E0440'); T(pr[0], 740, '700 78px PX', '#0E0440');
      x.font = '400 42px PX'; const W = pr[1].split(' '); let l = '', y = 825; W.forEach((w) => { if (x.measureText(l + ' ' + w).width > 820) { T(l, y, '400 42px PX', '#0E0440'); l = w; y += 64; } else l = l ? l + ' ' + w : w; }); T(l, y, '400 42px PX', '#0E0440');
      x.fillStyle = '#170666'; x.fillRect(0, 990, 1080, 360);
      T(`البشر ${d.h}  الآلة ${d.m}`, 1130, '700 130px HJ', '#fff'); T(`حبر ${m[0]}`, 1215, '700 52px PX', '#FFAB40'); T('قلم الآلة، نادي الثقافة والإبداع ونادي الحاسب الآلي', 1292, '400 34px PX', '#C9C2FF');
    };
    Promise.all(['900 90px ZN', '700 60px PX', '400 40px PX', '700 90px HJ'].map((f) => document.fonts.load(f, 'حبر 12'))).then(paint, paint);
    $('.cta').onclick = () => cv.toBlob(async (b) => {
      const f = new File([b], 'qalam-alala.png', { type: 'image/png' });
      try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; } } catch (e) { if (e.name === 'AbortError') return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    });
  }

  // ---------- which screen now ----------
  function draw(now) {
    if (!S) return; clearTimeout(holdT);
    if (me.in !== S.run) return naming();
    const d = S.d || {}, k = S.k, p = S.ph;
    if (k === 'lobby') return S.spy ? look('ارفع رأسك', 'سنقول الليلة كلامًا كتبته آلة. إذا شككت، اضغط الزر.') : lobby();
    if (S.key) {
      if (!time() || S.lock) return look('انتهى الوقت');
      if (k === 'who') return who(d);
      if (k === 'give') return write({ top: `<p class="q">${E(d.q)}</p>`, one: 1, max: 18, eg: d.eg ? 'مثل: ' + d.eg : '' });
      if (k === 'crowd' || k === 'rare') return write({ top: `<p class="q">${E(d.ask)}</p><p class="open mz">${E(d.a)} … ${E(d.b)}</p>`, one: 1, max: 18 });
      if (k === 'line' && p === 'write') return write({ top: `<p class="open mz">${verse(d.open)}</p><p class="q">${E(d.ask)}</p>`, max: 90 });
      if (k === 'line') { const my = mem.ans['lt' + S.i]; return choose(p === 'best' ? 'أيها أجمل؟' : 'وأيها كتبته الآلة؟', d.o.map((o) => [o.id, E(o.t), my && o.t === my ? 'سطرك' : ''])); }
      if (k === 'duel' && p === 'best') return choose('أي القصتين أقوى؟', two(d), 'mz story');
      if (k === 'duel') return choose('وأيهما كتبها الإنسان؟', two(d), 'mz story');
      if (k === 'trial') return choose(`${p === 'after' ? 'والآن، بعد أن سمعت؟' : E(d.claim)}`, [['y', E(d.yes)], ['u', 'محتار'], ['n', E(d.no)]], 'big');
    }
    if (p === 'show' || ['spy', 'award', 'draw', 'end'].includes(k)) {
      const wait = now ? 0 : S.hold || 0; if (wait) { look('ارفع رأسك'); holdT = setTimeout(result, wait); return; }
      return result();
    }
    if (k === 'duelgo') return look('الكاتب بدأ يكتب', 'ستقرأ قصته بعد قليل بجانب قصة الآلة.');
    if (k === 'trial') return look(p === 'pleaM' ? 'الآلة تترافع' : 'الإنسان يترافع', 'اسمع جيدًا، ستصوّت مرة ثانية.');
    const m = mine();
    if (k === 'score' && m) return look('ارفع رأسك', `حبرك ${m[0]}${m[2] <= 10 && m[0] ? '، ومركزك ' + m[2] : ''}`); // only the first ten see a rank
    look();
  }
  function onState(o) {
    const first = !S; S = o;
    if (o.run !== mem.run) { mem = { run: o.run, ans: {}, seq: {}, sus: 0 }; saveMem(); }
    if (o.key) { due = Date.now() + o.left; tot = o.tot; }
    const sig = [o.run, o.at, me.in === o.run, o.lock ? 1 : 0, o.spy].join();
    const typing = document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName) && shown.split(',')[1] === String(o.at);
    if (sig !== shown && !(typing && !o.lock)) { const same = shown.split(',')[1] === String(o.at); shown = sig; draw(first || same); }
    mark();
  }
  let late = false;
  (function tick() {
    const on = !!(S && S.key && me.in === S.run && !S.lock), l = time(); bar.classList.toggle('on', on && l > 0);
    if (on) { bar.firstChild.style.transform = `scaleX(${Math.min(1, l / tot)})`; if (!l && !late) { late = true; const f = $('input,textarea'), t = f && f.value.trim(); if (t && mem.ans[S.key] == null && S.k !== 'who') { answer(t.split(' ').slice(0, S.ph === 'write' ? 99 : 2).join(' ')); } look('انتهى الوقت'); } if (l) late = false; }
    requestAnimationFrame(tick);
  })();

  function connect(room, fp) {
    if (net) net.stop(); S = null; shown = '';
    V(`<i class="dot" style="font-size:54px;color:var(--amber);animation:blink .8s steps(2) infinite"></i><h1>ندخلك القاعة</h1>`, 'mid');
    const t = setTimeout(() => { if (!S) { net.stop(); net = null; code('لم نجد الغرفة ' + E(room) + '. تأكد من الرقم على الشاشة الكبيرة.'); } }, 14000);
    net = window.Net.phone(room, me.id, fp, {
      data(topic, o) { clearTimeout(t); if (topic === 's') onState(o); else { const had = !!mine(); R = o; const m = mine(); if (m && !had && S && me.in === S.run && (S.ph === 'show' || S.k === 'end')) draw(true); if (m && !had) { const n = $('#nm'); if (n) n.textContent = C.penName(m[3]); } if (m && m[3] !== me.n) { me.n = m[3]; saveMe(); const n = $('#nm'); if (n) n.textContent = C.penName(me.n); } } },
      state(u) { clearTimeout(offT); if (u) { off.hidden = true; wasUp = true; if (S) { if (me.in === S.run) net.send({ t: 'hi', n: me.n }); push(); } } else if (wasUp) offT = setTimeout(() => { off.hidden = false; }, 2500); }
    });
  }
  document.addEventListener('visibilitychange', async () => { if (!document.hidden) lock(); });
  async function lock() { try { await navigator.wakeLock.request('screen'); } catch (e) { } } document.addEventListener('click', lock, { once: true });

  const room = url.get('r'); /^\d{5}$/.test(room || '') ? connect(room, url.get('k')) : code();
})();
