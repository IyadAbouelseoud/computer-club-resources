/* قلم الآلة: the big screen. It receives the whole game from the operator panel in the same browser
   and draws it. Every person in the hall is one rhombus that stays on screen all evening. */
(function () {
  'use strict';
  const C = window.Core, bc = new BroadcastChannel('qalam'), $ = (q) => document.querySelector(q), st = $('#st'), sc = $('#sc'), crowd = $('#crowd'), flood = $('#flood');
  const E = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let G = null, X = {}, shown = '', timers = [], dots = {}, tilt = {};
  const later = (ms, f) => timers.push(setTimeout(f, still ? Math.min(ms, 200) : ms));
  const fit = () => { const k = Math.min(innerWidth / 1920, innerHeight / 1080); st.style.transform = `scale(${k}) translate(-50%,-50%)`; }; addEventListener('resize', fit); fit();
  const bg = (c) => document.documentElement.style.setProperty('--bg', c);
  const name = (id) => (G.players[id] ? C.penName(G.players[id].n) : '');
  const count = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : n % 100 >= 3 && n % 100 <= 10 ? `${n} ${few}` : `${n} ${many}`);
  const verse = (t) => E(t).replace(/\s*\/\s*/g, '<br>');
  const size = (t, max, min, k) => Math.max(min, Math.min(max, Math.round(k / Math.sqrt([...t].length)))); // longer text, smaller type

  // ---------- sound: made here, no files ----------
  let ac = null, vol = null;
  const snd = {
    on() { if (ac) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); vol = ac.createGain(); vol.gain.value = .5; vol.connect(ac.destination); } catch (e) { } },
    tone(f, d, g, type, to) { if (!ac || G && G.mute) return; const t = ac.currentTime, o = ac.createOscillator(), a = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(a); a.connect(vol); o.start(t); o.stop(t + d); },
    noise(d, g, f, at) { if (!ac || G && G.mute) return; const t = ac.currentTime + (at || 0), n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; const s = ac.createBufferSource(), l = ac.createBiquadFilter(), a = ac.createGain(); l.type = 'lowpass'; l.frequency.value = f; a.gain.value = g; s.buffer = b; s.connect(l); l.connect(a); a.connect(vol); s.start(t); },
    drop() { this.tone(700 + Math.random() * 500, .12, .12, 'sine', 300); },
    tick() { this.noise(.03, .5, 5000); },
    roll(ms) { for (let t = 0; t < ms; t += Math.max(38, 95 - t / 40)) this.noise(.06, .12 + .3 * (t / ms), 900, t / 1000); },
    stamp() { this.tone(130, .4, .9, 'sine', 42); this.noise(.14, .9, 1500); },
    good() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, .3, .16, 'triangle'), i * 85)); },
    low() { this.tone(200, .5, .2, 'sawtooth', 80); }
  };

  // ---------- the crowd ----------
  function put(id, x, y, s, col, op) { const e = dots[id]; if (!e) return; e.x = x; e.y = y; e.s = s; e.style.transform = `translate(${x - 20}px,${y - 20}px) scale(${s / 40}) rotate(${tilt[id] || 0}deg)`; if (col) e.style.background = col; e.style.opacity = op == null ? 1 : op; }
  function sync() {
    const P = Object.keys(G.players);
    P.forEach((id) => { if (!dots[id]) { const i = document.createElement('i'); crowd.append(i); dots[id] = i; i.style.transition = 'none'; put(id, 960, -60, 40, '#fff', 0); i.offsetWidth; i.style.transition = ''; if (cur().k === 'lobby') { hello(id); snd.drop(); } } });
    Object.keys(dots).forEach((id) => { if (!G.players[id]) { dots[id].remove(); delete dots[id]; } });
  }
  const cur = () => G.flow[G.at];
  const grid = (ids, x0, y0, w, h, dir, col, max) => { // fill a box from its corner; dir 1 = grow left (from the right edge)
    let s = max || 46; while (s > 8 && Math.floor(w / s) * Math.floor(h / s) < ids.length) s -= 1; const per = Math.max(1, Math.floor(w / s));
    ids.forEach((id, i) => put(id, x0 - dir * (i % per + .5) * s, y0 - (Math.floor(i / per) + .5) * s, s * .92, col));
  };
  function row(key, y, on, no) { const P = Object.keys(G.players), s = Math.min(40, 1500 / Math.max(1, P.length)), x = 960 + (P.length * s) / 2; P.forEach((id, i) => { const a = G.players[id].ans[key] != null; put(id, x - (i + .5) * s, y - (a ? 12 : 0), s * .92, a ? on : no); }); }
  const gone = () => Object.keys(dots).forEach((id) => put(id, dots[id].x || 960, 1140, 20, null, 0));
  const hello = (id) => requestAnimationFrame(() => { crowdNow(); tag(id); });
  // name tags share one strip above the crowd; a tag with no free space waits its turn, so names never pile up
  const wait = [], shownTags = new Set();
  function tag(id, first) { const i = wait.indexOf(id); if (i >= 0) { if (!first) return; wait.splice(i, 1); } first ? wait.unshift(id) : wait.push(id); if (wait.length > 24) wait.length = 24; place(); }
  function place() {
    for (let i = 0; i < wait.length; i++) {
      const id = wait[i], e = dots[id]; if (!e || cur().k !== 'lobby') { wait.splice(i--, 1); continue; }
      const p = document.createElement('div'); p.className = 'pop hum'; p.textContent = name(id); p.style.visibility = 'hidden'; st.append(p);
      const w = p.offsetWidth, l = Math.max(16, Math.min(1904 - w, e.x - w / 2)); if ([...shownTags].some((o) => o.id === id || (l < o.r + 10 && l + w > o.l - 10))) { p.remove(); continue; }
      const o = { id, l, r: l + w }; shownTags.add(o); p.style.left = l + 'px'; p.style.visibility = ''; wait.splice(i--, 1); setTimeout(() => { p.remove(); shownTags.delete(o); place(); }, 2200);
    }
  }
  function bounce(id) { const e = dots[id]; if (!e || cur().k !== 'lobby') return; const { x, y, s } = e; tilt[id] = (tilt[id] || 0) + 180; put(id, x, y - 46, s * 1.7); snd.drop(); tag(id, true); setTimeout(() => put(id, x, y, s), 260); }
  function crowdNow() {
    const s = cur(), P = Object.keys(G.players);
    if (s.k === 'lobby') { let z = 60; const w = 1800; while (z > 14 && Math.floor(w / z) * (z > 30 ? 1 : 2) < P.length) z -= 2; const per = Math.floor(w / z); P.forEach((id, i) => { const r = Math.floor(i / per), inRow = Math.min(per, P.length - r * per); put(id, 960 + (inRow * z) / 2 - (i % per + .5) * z, 1040 - r * z, z * .92, '#fff'); }); return; }
    if (s.key) { const light = s.k === 'who'; return row(s.key, 1022, light ? '#0E0440' : '#FFAB40', light ? '#CFC9F5' : '#33209A'); }
    if (s.k === 'who' && s.ph === 'show') return;
    if (s.k === 'draw' && !(G.drawn || []).length) { let z = 110; while (z > 20 && Math.floor(1500 / z) * Math.floor(330 / z) < P.length) z -= 2; const per = Math.floor(1500 / z), rows = Math.ceil(P.length / per); return P.forEach((id, i) => { const r = Math.floor(i / per), inRow = Math.min(per, P.length - r * per); put(id, 960 + (inRow * z) / 2 - (i % per + .5) * z, 510 + (r - (rows - 1) / 2) * z, z * .9, '#FFAB40'); }); }
    gone();
  }

  // ---------- scenes ----------
  const T = (h) => { sc.innerHTML = h; };
  const qr = (t) => { const q = window.qrcode(0, 'M'); q.addData(t); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><path d="${d}" fill="#0E0440"/></svg>`; };
  const ROUND = ['من كتبها؟', 'أجِز', 'خارج التوقع', 'المواجهة', 'المحكمة'];
  const marked = (t, cl, n) => { const top = Object.entries(cl).sort((a, b) => b[1] - a[1]).slice(0, n || 4).map((x) => +x[0]); return t.split(/\s+/).map((w, i) => (w === '/' ? '<br>' : top.includes(i) ? `<em>${E(w)}</em>` : E(w))).join(' '); };

  const S = {
    lobby() {
      bg('#0B46DB');
      T(`<div class="lob"><div class="a mc"></div><div class="a hm"></div><img class="a pen" src="assets/pen.webp" alt=""><h1 class="a q1 hum">قلم</h1><h1 class="a q2 hj">الآلة</h1>
        <p class="a rec">في اليوم المفتوح لعبت الآلة ضدنا 62 جولة، ولم يفز إنسان واحد. الليلة مباراة الرد.</p><p class="a" style="left:60px;top:540px;width:430px;font-size:28px;font-weight:700;line-height:1.5">نادي الثقافة والإبداع<br>ونادي الحاسب الآلي</p>
        <div class="a join"><p>امسح الرمز وخذ اسمك</p></div><div class="a qr">${qr(X.url || 'https://example.com')}</div>
        <div class="a" style="right:446px;top:640px;color:var(--ink)"><p style="font-size:30px;font-weight:700">أو اكتب رقم الغرفة</p><p class="rm num">${X.room || ''}</p></div>
        <p class="a cnt"><b class="num" id="n">0</b><span id="nl"></span></p></div>`);
    },
    who(s, fast) {
      const t = G.content.texts[s.i], n = G.content.texts.filter((x) => !x.warm).length, no = G.content.texts.slice(0, s.i + 1).filter((x) => !x.warm).length;
      const fs = size(t.t, 88, 46, 760);
      if (s.ph === 'ask') { bg('#F3F2FF'); T(`<div class="page a" style="inset:0"></div><div class="a edge h"><b class="hum">إنسان</b></div><div class="a edge m"><b class="hj">آلة</b></div><p class="a c kind">${E(t.kind)}${t.warm ? '، للتجربة' : `، ${no} من ${n}`}</p><div class="a txt mz" style="top:170px;height:680px;left:300px;right:300px;font-size:${fs}px;color:var(--ink)"><div>${verse(t.t)}</div></div><p class="a c got" id="got"></p>`); return; }
      const P = Object.values(G.players), r = C.whoResult(P, G.content, s.i), human = t.w === 'h';
      bg('#F3F2FF');
      T(`<div class="page a" style="inset:0"></div><div class="a txt mz" style="top:40px;height:540px;left:180px;right:180px;font-size:${Math.min(fs, 66)}px;color:var(--ink)"><div>${verse(t.t)}</div></div><div class="a bar"><div class="h"><b class="num" id="ph"></b><span>قالوا إنسان</span></div><div class="m"><b class="num" id="pm"></b><span>قالوا آلة</span></div></div>`);
      const side = (c) => P.filter((p) => p.ans['w' + s.i] && p.ans['w' + s.i].c === c).map((p) => p.id), H = side('h'), M = side('m');
      const split = () => {
        const w = Math.max(18, Math.min(82, r.n ? r.ph : 50)); sc.querySelector('.bar .h').style.flexBasis = w + '%'; sc.querySelector('.bar .m').style.flexBasis = 100 - w + '%';
        $('#ph').textContent = r.ph + '%'; $('#pm').textContent = r.pm + '%'; Object.keys(dots).forEach((id) => put(id, dots[id].x, 1140, 20, null, 0));
        grid(H, 1880, 1060, 19.2 * w - 70, 290, 1, '#0E0440'); grid(M, 40, 1060, 19.2 * (100 - w) - 70, 290, -1, '#fff'); snd.tick();
      };
      const truth = () => {
        const clue = Object.keys(r.clues).length;
        flood.className = human ? 'h' : 'm';
        flood.innerHTML = `<div class="a c w ${human ? 'hum' : 'hj'} stamp">${human ? 'إنسان' : 'آلة'}</div><p class="a c by">${E(t.by)}</p><p class="a c nt">${E(t.note)}</p>${clue ? `<p class="a c cl mz">${marked(t.t.length > 130 ? t.t : t.t, r.clues, 3)}</p>` : ''}<p class="a c vd">${!r.n ? '' : t.warm ? 'هذه للتجربة. الآن نبدأ الحساب' : r.caught ? `القاعة كشفتها: ${C.pct(r.right, r.n)}% أصابوا` : `انخدعت القاعة: ${C.pct(r.right, r.n)}% فقط أصابوا`}</p>`;
        flood.offsetWidth; flood.classList.add('go'); gone(); bg(human ? '#FFAB40' : '#0B46DB'); snd.stamp(); if (!t.warm) later(450, () => (r.caught ? snd.good() : snd.low()));
      };
      if (fast) { split(); truth(); } else { later(500, split); later(1500, () => snd.roll(2100)); later(3700, truth); }
    },
    score(s, fast) {
      const r = C.rounds(G), w = r.list[s.round - 1]; bg('#170666');
      T(`<div class="sco"><div class="a row r1"><b class="hum">البشر</b><b class="num" id="sh">${r.h}</b></div><div class="a row r2"><b class="hj">الآلة</b><b class="num" id="sm">${r.m}</b></div><div class="a pips">${ROUND.map((n, i) => `<div class="pip ${r.list[i] === true ? 'h' : r.list[i] === false ? 'm' : ''}"><i class="dot"></i>${n}</div>`).join('')}</div><p class="a c lead">${s.round === 5 ? (r.h > r.m ? 'بعد 62 خسارة، فاز البشر' : 'الآلة تفوز مرة أخرى. نلتقي في الجولة القادمة') : w ? `جولة «${ROUND[s.round - 1]}» للبشر` : `جولة «${ROUND[s.round - 1]}» للآلة`}</p></div>`);
      if (!fast) { const e = $(w ? '#sh' : '#sm'), v = +e.textContent; e.textContent = v - 1; later(900, () => { e.textContent = v; e.classList.add('stamp'); snd.stamp(); later(250, () => (w ? snd.good() : snd.low())); }); }
    },
    give() { bg('#170666'); T(`<h1 class="a c t" style="top:250px;font-size:96px;left:200px;right:200px">${E(G.content.give.q)}</h1><p class="a c" style="top:570px;font-size:44px;color:var(--lilac)">الموضوع: ${E(G.content.duel.topic)}، في ${G.content.duel.words} كلمة</p><p class="a c got" id="got" style="color:#fff"></p>`); },
    duelgo() {
      const d = G.content.duel; bg('#170666');
      T(`<div class="a edge h" style="width:960px"></div><div class="a edge m" style="width:960px"></div><p class="a c" style="top:90px;font-size:44px;font-weight:700"><span style="background:var(--night);padding:14px 40px">${E(d.topic)}، في ${d.words} كلمة</span></p><h2 class="a hum" style="right:0;width:960px;text-align:center;top:270px;font-size:150px;color:var(--ink)">الكاتب</h2><h2 class="a hj" style="left:0;width:960px;text-align:center;top:310px;font-size:170px">الآلة</h2><p class="a t" style="right:100px;width:760px;text-align:center;top:560px;font-size:46px;color:var(--ink)">${E(d.writer)}. أمامه جولة كاملة ليكتب</p><p class="a t" style="left:100px;width:760px;text-align:center;top:560px;font-size:46px">كتبت قصتها قبل أن تنتهي من قراءة هذا السطر</p><p class="a c" style="top:760px;font-size:100px;line-height:1.5"><span class="mz" style="background:var(--red);padding:6px 60px 18px">${E(G.word || '؟')}</span></p><p class="a c" style="top:970px;font-size:36px;font-weight:700"><span style="background:var(--night);padding:10px 30px">الكلمة التي اخترتموها، ويجب أن تظهر في القصتين</span></p>`);
    },
    line(s, fast) {
      const l = G.content.lines[s.i]; bg('#170666');
      if (s.ph === 'write') return T(`<p class="a c opn mz" style="top:230px;left:180px;right:180px;font-size:${size(l.open, 120, 76, 700)}px">${verse(l.open)}<span class="cur"></span></p><h1 class="a c t" style="top:640px;font-size:60px">${E(l.ask)}</h1><p class="a c" style="top:750px;font-size:38px;color:var(--lilac)">والآلة تكتب سطرًا معكم. اكتبوا بلا أسماء، ثم ابحثوا عنها</p><p class="a c got" id="got" style="color:#fff"></p>`);
      const r = C.lineResult(G, s.i), show = s.ph === 'show', L = 'أبجدهوز';
      T(`<h1 class="a hd t ${show ? '' : ''}" style="font-size:58px">${show ? 'من كتب ماذا؟' : s.ph === 'best' ? 'أيها أجمل؟' : 'وأيها كتبته الآلة؟'}<span class="mz" style="color:var(--amber);font-weight:500;font-size:50px;display:block">${verse(l.open).replace('<br>', ' ')}</span></h1><div class="a lst" style="top:260px;height:${show ? 640 : 690}px">${r.o.map((o, i) => `<div data-o="${o.id}"><b>${L[i]}</b><span class="mz">${E(o.t)}</span><small></small></div>`).join('')}</div>${show ? `<p class="a c" id="vd" style="bottom:36px;left:120px;right:120px;font-size:34px;line-height:1.5"></p>` : ''}`);
      if (!show) return;
      const info = () => r.o.forEach((o) => { sc.querySelector(`[data-o=${o.id}] small`).innerHTML = `${o.pid === '*' ? '' : `<b class="hum" style="font-size:34px">${E(name(o.pid))}</b><br>`}أجمل: ${o.best}، ظنوه آلة: ${o.spot}`; });
      const mach = () => { sc.querySelector(`[data-o=${r.mach}]`).classList.add('mach'); snd.stamp(); };
      const end = () => { info(); if (r.top && r.top !== r.mach) sc.querySelector(`[data-o=${r.top}]`).classList.add('top'); $('#vd').innerHTML = (r.caught ? '<b>القاعة كشفت سطر الآلة. </b>' : '<b>الآلة اختبأت بينكم. </b>') + E(l.story); r.caught ? snd.good() : snd.low(); };
      if (fast) { mach(); end(); } else { snd.roll(1900); later(2100, mach); later(3300, end); }
    },
    crowd(s) {
      const q = G.content.crowd; bg('#170666');
      if (s.ph === 'ask') return T(`<h1 class="a c t" style="top:130px;font-size:60px">كونوا الآلة: ${E(q.ask)}</h1><p class="a c opn mz" style="top:380px;left:160px;right:160px;font-size:104px">${E(q.a)} <span class="cur"></span> ${E(q.b)}</p><p class="a c" style="top:700px;font-size:40px;color:var(--lilac)">كلما تشابهت كلمتك مع كلمات القاعة، زاد حبرك</p><p class="a c got" id="got" style="color:#fff"></p>`);
      const r = C.wordResult(G, 'wc'), top = r.list.slice(0, 7), z = Math.min(64, 1050 / Math.max(1, top[0] ? top[0].n : 1));
      T(`<h1 class="a hd t mz" style="color:var(--amber);font-weight:500;top:90px">${E(q.a)} … ${E(q.b)}</h1><div class="a wds">${top.map((x, i) => `<div class="wd"><b>${E(x.w)}</b><div style="animation-delay:${i * .14}s;font-size:${z}px">${'<i class="dot"></i>'.repeat(Math.min(x.n, 60))}<u class="num">${C.pct(x.n, r.n)}%</u></div></div>`).join('')}</div><p class="a c t" style="bottom:56px;font-size:42px;left:120px;right:120px">هكذا تكتب الآلة: ترتّب الكلمات بحسب احتمالها، وتأخذ من أعلى القائمة. كنتم الآن نموذجًا لغويًا من ${count(r.n, 'شخص واحد', 'شخصين', 'أشخاص', r.n % 100 > 10 ? 'شخصًا' : 'شخص')}.</p>`); top.forEach((x, i) => later(i * 140, () => snd.tick()));
    },
    rare(s, fast) {
      const q = G.content.rare, exp = q.exp; bg('#170666');
      if (s.ph === 'ask') return T(`<h1 class="a c t" style="top:110px;font-size:60px">كونوا بشرًا: ${E(q.ask)}</h1><p class="a c opn mz" style="top:250px;left:160px;right:160px;font-size:96px">${E(q.a)} <span class="cur"></span> ${E(q.b)}</p><div class="a env" style="left:630px;top:500px"><i class="dot seal"></i><p>توقعات الآلة، ${exp.length} كلمات</p></div><p class="a c got" id="got" style="color:#fff;bottom:86px"></p>`);
      const r = C.wordResult(G, 'wr', exp);
      T(`<div class="a env" id="env" style="left:630px;top:300px"><i class="dot seal"></i><p>توقعات الآلة</p></div><div id="op" hidden><h1 class="a hd t" style="font-size:44px;top:56px">في الظرف</h1><div class="a chips" style="top:130px;left:120px;right:120px;height:180px">${exp.map((e) => `<span class="${r.list.some((x) => x.exp && x.k === C.norm(e)) ? 'e' : 'x'}">${E(e)}</span>`).join('')}</div><h1 class="a hd t" style="font-size:44px;top:336px">كلمات لم تخطر لها</h1><div class="a chips" id="nw" style="top:420px;left:120px;right:120px;height:430px;overflow:hidden"></div><p class="a c t" style="bottom:50px;font-size:52px">${r.caught ? `توقعت الآلة ${r.phit}% من كلماتكم فقط. الجولة للبشر` : `توقعت الآلة ${r.phit}% من كلماتكم. الجولة لها`}</p></div>`);
      const open = () => { $('#env').classList.add('op'); snd.stamp(); }, all = () => { $('#env').remove(); $('#op').hidden = false; const f = r.list.filter((x) => !x.exp).sort((a, b) => a.n - b.n).slice(0, 34); $('#nw').innerHTML = f.map((x) => `<span${f.length > 18 ? ' style="font-size:38px"' : ''}>${E(x.w)}</span>`).join(''); r.caught ? snd.good() : snd.low(); };
      if (fast) all(); else { snd.roll(1700); later(1900, open); later(2900, all); }
    },
    duel(s, fast) {
      const d = G.duel, r = C.duelResult(G), show = s.ph === 'show', f = Math.min(size(d.a || 'ا', 56, 34, 720), size(d.b || 'ا', 56, 34, 720)); bg('#170666');
      T(`<h1 class="a c t" style="top:62px;font-size:66px">${show ? 'من الكاتب؟' : s.ph === 'best' ? 'أي القصتين أقوى؟' : 'وأيهما كتبها الإنسان؟'}</h1><div class="a st2">${['a', 'b'].map((x) => `<div data-s="${x}"><h2>${x === 'a' ? 'القصة الأولى' : 'القصة الثانية'}</h2><p class="mz" style="font-size:${f}px">${E(d[x])}</p><small></small></div>`).join('')}</div>`);
      if (!show) return;
      const go = () => { ['a', 'b'].forEach((x) => { const e = sc.querySelector(`[data-s=${x}]`), h = x === r.side; e.className = h ? 'h' : 'm'; e.querySelector('h2').textContent = h ? G.content.duel.writer : 'الآلة'; e.querySelector('small').textContent = `فضّلها ${h ? r.ph : r.n ? 100 - r.ph : 0}%`; }); sc.querySelector('h1').textContent = `${r.caught ? 'فاز الكاتب' : 'فازت الآلة'}، و${r.knew}% عرفوا قصة الإنسان`; snd.stamp(); r.caught ? snd.good() : snd.low(); };
      if (fast) go(); else { snd.roll(2700); later(2900, go); }
    },
    trial(s, fast) {
      const c = G.content.trial; bg('#170666');
      if (s.ph === 'pleaM' || s.ph === 'pleaH') { const m = s.ph === 'pleaM'; bg(m ? '#0B46DB' : '#FFAB40'); return T(`<h1 class="a c ${m ? 'hj' : 'hum'} stamp" style="top:${m ? 200 : 60}px;font-size:${m ? 330 : 300}px;color:${m ? '#fff' : 'var(--ink)'}">${m ? 'الآلة' : 'الإنسان'}</h1><p class="a c t" style="top:600px;font-size:66px;color:${m ? '#fff' : 'var(--ink)'}">${m ? 'كتبت مرافعتها بنفسها، ويقرؤها أحدنا' : 'من القاعة، وبلا ورقة'}</p><p class="a c mz" style="top:760px;font-size:62px;color:${m ? '#fff' : 'var(--ink)'}">${m ? 'تدافع' : 'يدافع'} عن رأي: ${m ? E(c.yes) : E(c.no)}</p>`); }
      if (s.ph !== 'show') return T(`<p class="a c opn mz" style="top:260px;left:140px;right:140px;font-size:${size(c.claim, 108, 70, 660)}px">«${E(c.claim)}»</p><h1 class="a c t" style="top:680px;font-size:64px">${s.ph === 'before' ? 'صوّتوا الآن، قبل أن تسمعوا أحدًا' : 'صوّتوا مرة ثانية. هل غيّر أحد رأيه؟'}</h1><p class="a c got" id="got" style="color:#fff"></p>`);
      const r = C.trialResult(G), three = (o, id) => `<div class="a tr3" id="${id}" style="top:${id === 't1' ? 330 : 570}px">${[['y', c.yes], ['u', 'محتار'], ['n', c.no]].map((x) => `<div class="${x[0]}">${C.pct(o[x[0]], r.n) < 16 ? '' : E(x[1]) + ' '}${C.pct(o[x[0]], r.n) ? C.pct(o[x[0]], r.n) + '%' : ''}</div>`).join('')}</div>`;
      T(`<p class="a c opn mz" style="top:60px;font-size:72px">«${E(c.claim)}»</p><h2 class="a t" style="top:262px;right:120px;font-size:38px">قبل المرافعتين</h2>${three(r.a, 't1')}<h2 class="a t" style="top:502px;right:120px;font-size:38px">بعدهما</h2>${three(r.b, 't2')}<h1 class="a c t" id="vd" style="top:800px;font-size:70px;opacity:0">${r.swing > 0 ? 'الآلة أقنعت أكثر' : r.swing < 0 ? 'الإنسان أقنع أكثر' : 'تعادل، والتعادل للبشر'}<br><span style="font-size:42px;color:var(--lilac)">${r.moved ? `غيّر رأيه: ${r.moved}` : 'لم يغيّر أحد رأيه'}</span></h1>`);
      const w = (id, o) => $('#' + id).querySelectorAll('div').forEach((e) => { e.style.flexBasis = (r.n ? (o[e.className] / r.n) * 100 : 33.3) + '%'; }), end = () => { $('#vd').style.opacity = 1; $('#vd').classList.add('stamp'); snd.stamp(); r.caught ? snd.good() : snd.low(); };
      if (fast) { w('t1', r.a); w('t2', r.b); end(); } else { later(400, () => w('t1', r.a)); later(1500, () => { snd.roll(1700); w('t2', r.b); }); later(3300, end); }
    },
    spy(s, fast) {
      const r = C.spyResult(G), w = r.windows, all = [...r.times, ...w.map((x) => x.a), ...w.map((x) => x.b || x.a)], a = Math.min(...all), b = Math.max(...all), p = (t) => (b > a ? ((t - a) / (b - a)) * 96 + 2 : 50), H = {}; bg('#170666');
      T(`<h1 class="a hd t" style="font-size:72px">الليلة قلنا لكم كلامًا كتبته آلة</h1><div class="a mz" style="top:200px;right:120px;left:120px;font-size:46px;line-height:1.5;color:var(--amber)">${w.length ? w.map((x) => `<p>«${E(x.t)}»</p>`).join('') : '<p>لم يُقرأ أي سطر مزروع هذه المرة</p>'}</div><div class="a tl">${w.map((x) => `<s style="right:${p(x.a)}%;width:${Math.max(1, p(x.b || x.a) - p(x.a))}%"></s>`).join('')}${r.times.map((t) => { const x = Math.round(p(t) * 1.2), n = (H[x] = (H[x] || 0) + 1), g = w.some((z) => t >= z.a && t <= (z.b || z.a) + 8000); return `<i class="${g ? 'g' : ''}" style="right:${x / 1.2}%;bottom:${Math.min(9, n - 1) * 26}px"></i>`; }).join('')}</div><p class="a" style="top:840px;right:120px;font-size:32px;color:var(--lilac)">بداية الأمسية</p><p class="a" style="top:840px;left:120px;font-size:32px;color:var(--lilac)">الآن</p><p class="a c t" style="bottom:50px;font-size:46px">شككتم ${r.all} مرة، وأصبتم ${r.good}${G.cameo && w.length ? '<br><span style="font-size:32px;color:var(--lilac)">علي بابا يقول: مو أنا</span>' : ''}</p>`); if (!fast) snd.stamp();
    },
    award(s, fast) {
      const A = C.AWARDS[s.a], w = C.awards(G)[s.a]; bg('#FFAB40');
      T(`<h1 class="a c t" style="top:130px;font-size:90px;color:var(--ink)">${A.t}</h1><div id="w" style="color:var(--ink)" hidden>${w ? `<p class="a c aw hum stamp" style="top:290px">${E(name(w.id))}</p><p class="a c" style="top:720px;font-size:48px;font-weight:700">${A.unit}: <span class="num" style="font-size:90px;color:#0B46DB;vertical-align:-12px">${w.v}</span></p>` : '<p class="a c t" style="top:420px;font-size:70px">لم يفز بها أحد الليلة</p>'}</div>`);
      const go = () => { $('#w').hidden = false; snd.stamp(); snd.good(); }; if (fast) go(); else { snd.roll(1900); later(2100, go); }
    },
    draw(s, fast) {
      const id = (G.drawn || []).slice(-1)[0]; bg('#170666');
      T(`<h1 class="a c t" style="top:120px;font-size:90px">السحب</h1><p class="a c aw hum" id="dn" style="top:300px;color:var(--amber)">${id ? '' : ''}</p><p class="a c" id="ds" style="top:760px;font-size:44px;color:var(--lilac)">${id ? '' : 'كل من لعب ثلاث مرات أو أكثر له فرصة، أيًا كان ترتيبه'}</p>`);
      if (!id) return; const pool = Object.keys(G.players), dn = $('#dn'), end = () => { dn.textContent = name(id); dn.classList.add('stamp'); $('#ds').textContent = 'قف وارفع جوالك'; snd.stamp(); snd.good(); };
      if (fast) return end(); let t = 0; for (let g = 55; t < 2700; g *= 1.13) { t += g; later(t, () => { dn.textContent = name(pool[Math.floor(Math.random() * pool.length)]); snd.tick(); }); } later(t + 500, end);
    },
    end() {
      const r = C.rounds(G), lines = G.content.lines.flatMap((l, i) => (G.pick[i] || []).map((id) => [G.players[id] && G.players[id].ans['lt' + i], name(id)])).filter((x) => x[0]).slice(0, 6), win = r.h > r.m; bg('#170666');
      T(`<div class="a" style="top:0;right:0;height:380px;width:${win ? 1180 : 740}px;background:var(--amber);color:var(--ink);display:flex;align-items:center;justify-content:space-between;padding:0 120px 0 70px"><b class="hum" style="font-size:${win ? 230 : 150}px">البشر</b><b class="num" style="font-size:${win ? 330 : 220}px">${r.h}</b></div><div class="a" style="top:0;left:0;height:380px;width:${win ? 740 : 1180}px;background:var(--blue);display:flex;align-items:center;justify-content:space-between;padding:0 70px 0 120px"><b class="hj" style="font-size:${win ? 170 : 250}px">الآلة</b><b class="num" style="font-size:${win ? 220 : 330}px">${r.m}</b></div><h2 class="a t" style="right:120px;top:440px;font-size:46px">وهذا ما كتبه البشر الليلة</h2><div class="a" style="right:120px;left:120px;top:530px;display:grid;grid-template-columns:1fr 1fr;gap:18px 70px">${lines.map((x) => `<p class="mz" style="font-size:42px;line-height:1.35;color:var(--amber)">${E(x[0])}<br><span class="hum" style="font-size:28px;color:#fff">${E(x[1])}</span></p>`).join('')}</div><p class="a c" style="bottom:36px;font-size:32px;color:var(--lilac)">نادي الثقافة والإبداع ونادي الحاسب الآلي${G.cameo ? '. وفي المركز الأخير: زوط زوط، بلا نقطة حبر واحدة' : ''}</p>`); snd.good();
    }
  };

  // ---------- keeping up ----------
  function live() {
    const s = cur(), P = Object.values(G.players), n = P.length;
    if (s.k === 'lobby') { $('#n').textContent = n; $('#nl').textContent = n >= 3 && n <= 10 ? 'أقلام في القاعة' : 'قلمًا في القاعة'; }
    const g = $('#got'); if (g && s.key) { const a = P.filter((p) => p.ans[s.key] != null).length; g.textContent = !a ? 'الأجوبة على جوالاتكم' : a === n ? 'وصلت كل الأجوبة' : `وصل ${a} من ${n}`; }
  }
  function render(fast) {
    const s = cur(); timers.forEach(clearTimeout); timers = []; flood.className = ''; flood.innerHTML = ''; tilt = {};
    S[s.k](s, fast); live(); crowdNow();
  }
  bc.onmessage = (e) => {
    const m = e.data;
    if (m.t === 'tap' && G) return bounce(m.id);
    if (m.t !== 'g') return;
    const first = !G; G = m.g; X = m.x; $('#try').hidden = !X.bots; sync();
    const sig = [G.seed, G.at, X.room, cur().k === 'draw' ? (G.drawn || []).length : '', cur().k === 'duelgo' ? G.word : '', JSON.stringify(cur().ph === 'show' ? G.block : '')].join();
    if (sig !== shown) { const again = shown.split(',')[1] === String(G.at) && cur().k !== 'draw'; shown = sig; render(first || again); } else { live(); if (cur().k === 'lobby' || cur().key) crowdNow(); }
  };
  let sec = -1; (function tick() {
    const s = G && cur(), on = !!(s && s.sec && X.due), l = on ? Math.max(0, X.due - Date.now()) : 0; $('#tm').classList.toggle('on', on && l > 0); $('#sec').classList.toggle('on', on && l > 0);
    if (on) { $('#tm i').style.transform = `scaleX(${Math.min(1, l / (s.sec * 1000))})`; const n = Math.ceil(l / 1000); if (n !== sec) { sec = n; $('#sec').textContent = n; $('#sec').classList.toggle('dark', s.ph === 'pleaH'); $('#sec').classList.toggle('last', n <= 5 && n > 0); if (n <= 5 && n > 0) snd.tick(); } } requestAnimationFrame(tick);
  })();
  $('#start').onclick = () => { snd.on(); $('#start').remove(); if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => { }); };
  addEventListener('keydown', (e) => { const k = { PageDown: 1, ArrowLeft: 1, ' ': 1, Enter: 1, PageUp: -1, ArrowRight: -1 }[e.key]; if (k) { e.preventDefault(); if ($('#start')) return $('#start').click(); bc.postMessage({ t: 'step', d: k }); } });
  let mv; addEventListener('mousemove', () => { document.body.classList.add('mv'); clearTimeout(mv); mv = setTimeout(() => document.body.classList.remove('mv'), 1500); });
  bc.postMessage({ t: 'need' }); setInterval(() => bc.postMessage({ t: 'alive' }), 2000);
  window.STAGE = { get G() { return G; } };
})();
