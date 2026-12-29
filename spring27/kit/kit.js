// Shared by the spring 2027 simulations: frame, tasks, help, sound, saving, end card.
// Plain script, no build step, works from file:// too.
const K=(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const el=(h)=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstElementChild};
const I={
 snd:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z"/><path class="on" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/><path class="off" d="M16 9.5l5 5M21 9.5l-5 5"/></svg>',
 menu:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 7h14M5 12h14M5 17h14"/></svg>',
 ok:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'};
let cfg={},st={},ac,muted=false,cur=0,task={},sayT;
/* ---------- saving ---------- */
const key=()=>'zoot27.'+cfg.id;
const save=()=>{try{localStorage.setItem(key(),JSON.stringify(st))}catch{}};
const load=()=>{try{st=JSON.parse(localStorage.getItem(key()))||{}}catch{st={}}st.done=st.done||[];st.d=st.d||{}};
/* ---------- sound: all synthesised, nothing to download ---------- */
const ctx=()=>{if(!ac){try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch{}}if(ac&&ac.state==='suspended')ac.resume();return ac};
const tone=(f,t=.09,type='triangle',v=.12,at=0,f2)=>{if(muted||!ctx())return;const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+at;o.type=type;o.frequency.setValueAtTime(f,n);if(f2)o.frequency.exponentialRampToValueAtTime(f2,n+t);g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(v,n+.008);g.gain.exponentialRampToValueAtTime(.0008,n+t);o.connect(g).connect(ac.destination);o.start(n);o.stop(n+t+.02)};
// one "zoot": z buzz, oo through two formants, a t stop. p pitch, e end pitch, d length, v volume
const zt=(at,p,e,d,v,whisper)=>{const n=ac.currentTime+at,o=ac.createOscillator(),src=whisper?noise():o,f1=ac.createBiquadFilter(),f2=ac.createBiquadFilter(),g=ac.createGain(),m=ac.createGain();
 o.type='sawtooth';o.frequency.setValueAtTime(p,n);o.frequency.exponentialRampToValueAtTime(e,n+d);
 f1.type=f2.type='bandpass';f1.frequency.setValueAtTime(260,n);f1.frequency.linearRampToValueAtTime(370,n+.07);f1.Q.value=5;f2.frequency.setValueAtTime(1700,n);f2.frequency.exponentialRampToValueAtTime(820,n+.1);f2.Q.value=7;m.gain.value=.5;
 g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(v,n+.05);g.gain.setValueAtTime(v,n+d-.05);g.gain.linearRampToValueAtTime(0,n+d);
 src.connect(f1).connect(g);src.connect(f2).connect(m).connect(g);g.connect(ac.destination);src.start(n);src.stop(n+d+.02);
 const b=noise(),bf=ac.createBiquadFilter(),bg=ac.createGain();bf.type='highpass';bf.frequency.value=3800;bg.gain.setValueAtTime(v*.32,n);bg.gain.linearRampToValueAtTime(0,n+.07);bg.gain.setValueAtTime(v*.4,n+d+.03);bg.gain.exponentialRampToValueAtTime(.0008,n+d+.09);b.connect(bf).connect(bg).connect(ac.destination);b.start(n);b.stop(n+d+.1)};
let nb;const noise=()=>{if(!nb){nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const a=nb.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}const s=ac.createBufferSource();s.buffer=nb;s.loop=true;return s};
const MOOD={normal:[[150,135,.2],[150,120,.24]],ask:[[150,150,.2],[160,300,.32]],angry:[[210,170,.14],[215,170,.14],[225,120,.3]],sleepy:[[120,95,.5],[110,70,.8]],scared:[[330,380,.11],[340,390,.11],[350,400,.11],[360,430,.16]],whisper:[[150,150,.24],[150,150,.3]],happy:[[190,250,.15],[240,320,.15],[300,380,.24]],sad:[[190,130,.4],[150,88,.7]],proud:[[130,130,.34],[170,165,.5]]};
const zootSay=(mood='normal')=>{if(muted||!ctx())return 0;let t=.02;for(const[p,e,d]of MOOD[mood]||MOOD.normal){zt(t,p,e,d,mood=='whisper'?.5:mood=='angry'?.5:.34,mood=='whisper');t+=d+.13}return t};
const sfx={tap:()=>tone(520,.05,'triangle',.07),ok:()=>{tone(523,.1);tone(784,.16,'triangle',.12,.09)},no:()=>tone(196,.18,'sawtooth',.05,0,140),ring:()=>{for(let i=0;i<2;i++){tone(1320,.07,'square',.03,i*.36);tone(1660,.07,'square',.03,i*.36+.08);tone(1320,.07,'square',.03,i*.36+.16)}},win:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.2,'triangle',.12,i*.1)),zoot:zootSay,tone};
/* ---------- speech ---------- */
const say=(who,text,tr,ms)=>{$('.k-say')?.remove();clearTimeout(sayT);
 if(who==='zoot')zootSay(/؟/.test(text)?'ask':/!/.test(text)?'angry':'normal');
 const b=el(`<button class="k-say" aria-live="polite"><span class="f"><svg viewBox="0 0 300 300">${who==='zoot'?zhead(cfg.zbg):K.ahead()}</svg></span><span>${who==='zoot'?`<b>${text}</b>${tr?`<p class="tr">علي بابا يترجم: ${tr}</p>`:''}`:`<p>${text}</p>`}</span></button>`);
 b.onclick=()=>b.remove();document.body.append(b);sayT=setTimeout(()=>b.remove(),ms||Math.max(4200,2200+((text+(tr||'')).length)*75))};
/* ---------- tasks and help ---------- */
const setTask=(text,h={})=>{task={text,...h,lvl:0};const t=$('.k-task');t.className='k-task';
 t.innerHTML=`<div class="t" aria-live="polite">${text}${h.of?` <small>خطوة ${h.n} من ${h.of}</small>`:''}</div><div class="b">${h.hint?`<button class="btn q" id="k-h" aria-expanded="false">ساعدني</button>`:''}${h.btn?`<button class="btn" id="k-b">${h.btn}</button>`:''}</div>`;
 if(h.hint)$('#k-h').onclick=help;if(h.btn)$('#k-b').onclick=()=>{sfx.tap();h.on()}};
const help=()=>{const t=$('.k-task');let p=$('.k-help',t);if(p&&!p.dataset.keep){p.remove();$('#k-h').setAttribute('aria-expanded','false');task.lvl=0;return}
 task.lvl=1;st.h=(st.h||0)+1;save();$('#k-h').setAttribute('aria-expanded','true');
 p=el(`<div class="k-help"><p>${task.hint}</p></div>`);t.append(p);
 if(task.show||task.do){const b=el(`<button class="btn q">${task.show?'وريني الخطوة':'سوّها قدامي'}</button>`);p.append(b);b.onclick=()=>{b.remove();if(task.show)p.append(el(`<p>${task.show}</p>`));if(task.do){if(!task.show){task.do();return}const d=el('<button class="btn">سوّها قدامي</button>');p.append(d);d.onclick=()=>{d.remove();task.do()}}}}};
const done=(text,o={})=>{const i=cur;if(!st.done.includes(i)){st.done.push(i);save()}pips();sfx.win();
 const last=i===cfg.scenes.length-1,t=$('.k-task');t.className='k-task ok';task={};
 t.innerHTML=`<div class="t" aria-live="polite">${text}</div><div class="b"><button class="btn" id="k-n">${o.btn||(last?'الختام':'المشهد التالي')}</button></div>`;
 $('#k-n').onclick=()=>{sfx.tap();last?finish():go(i+1)}};
/* ---------- scenes ---------- */
const pips=()=>{$('.k-pips').innerHTML=cfg.scenes.map((s,i)=>`<button ${i===cur?'aria-current="step"':''} class="${st.done.includes(i)?'dn':''}" data-i="${i}" title="${s}" aria-label="المشهد ${i+1}: ${s}${st.done.includes(i)?'، مكتمل':''}"><i><b>${i+1}</b></i><span>${s}</span></button>`).join('');
 $$('.k-pips button').forEach(b=>b.onclick=()=>{sfx.tap();go(+b.dataset.i)})};
const go=i=>{cur=i;st.cur=i;save();pips();$('.k-say')?.remove();window.scrollTo(0,0);cfg.scene(i,st)};
const over=(h,w)=>{const o=el(`<div class="k-over"><div class="k-box ${w||''}" role="dialog" aria-modal="true" tabindex="-1">${h}</div></div>`);const back=document.activeElement;o.close=()=>{o.remove();back&&back.focus&&back.focus()};o.onclick=e=>{if(e.target===o&&!o.dataset.lock)o.close()};o.onkeydown=e=>{if(e.key==='Escape'&&!o.dataset.lock)o.close();if(e.key==='Tab'){const f=$$('button,input,a,textarea,select',o).filter(x=>!x.disabled);if(!f.length)return;if(e.shiftKey&&document.activeElement===f[0]){f.at(-1).focus();e.preventDefault()}else if(!e.shiftKey&&document.activeElement===f.at(-1)){f[0].focus();e.preventDefault()}}};document.body.append(o);$('.k-box',o).focus();return o};
const menu=()=>{const o=over(`<h2>${cfg.title}</h2><ol>${cfg.scenes.map((s,i)=>`<li><button class="btn q" data-i="${i}">${s}${st.done.includes(i)?' (تم)':''}</button></li>`).join('')}</ol><div class="row"><button class="btn" id="m1">أعد هذا المشهد</button><button class="btn q" id="m2">ابدأ من الصفر</button><button class="btn q" id="m3">الختام والبطاقة</button><button class="btn q" id="m0">رجوع</button></div><p style="font-size:15px">تقدمك محفوظ في هذا الجهاز فقط. لا نجمع أي بيانات.</p>`);
 $$('[data-i]',o).forEach(b=>b.onclick=()=>{o.close();go(+b.dataset.i)});$('#m0',o).onclick=o.close;$('#m1',o).onclick=()=>{o.close();if(cfg.reset)cfg.reset(cur,st);save();go(cur)};$('#m3',o).onclick=()=>{o.close();finish()};
 $('#m2',o).onclick=e=>{if(e.target.dataset.s){localStorage.removeItem(key());location.reload()}else{e.target.dataset.s=1;e.target.textContent='متأكد؟ اضغط مرة ثانية'}}};
/* ---------- the call that opens every workshop ---------- */
const club=()=>`<img class="club" src="../kit/${cfg.darkcall?'club-dark':'club-light'}.svg" alt="نادي الحاسب الآلي، الجامعة العربية المفتوحة بجدة">`;
const call=()=>{const has=st.done.length||st.cur;const c=el(`<div class="k-call ring" role="dialog" aria-label="مكالمة واردة"><div class="c">${club()}<h1>${cfg.title}</h1><p>${cfg.intro}</p><div class="go"><button class="btn yes">${has?'كمّل من مكانك':'رد'}</button><button class="btn nope">تجاهل</button></div></div><div class="z">${cfg.art?cfg.art():zoot({cos:cfg.cos,scr:has?SC('كمّل','',62):SC('يتصل','',58)})}</div></div>`);
 document.body.append(c);const y=$('.yes',c),n=$('.nope',c);let k=0;const iv=setInterval(()=>{if(ac)sfx.ring()},1500);
 y.onclick=()=>{clearInterval(iv);ctx();c.remove();go(has?Math.min(st.cur||0,cfg.scenes.length-1):0)};
 n.onclick=()=>{ctx();sfx.ring();n.textContent=['يتصل مرة ثانية','زوط ما يستسلم','طيب، رد'][k++]||'';if(k>2){n.remove();zootSay('ask')}}};
/* ---------- end card ---------- */
const svgImg=(svg,w,h)=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ').replace(/width="100%"/,`width="${w}" height="${h}"`))});
const drawCard=async(cv,name)=>{const c=cv.getContext('2d'),W=cv.width=1200,H=cv.height=675,{card}=cfg;await Promise.all(['900 60px PX','500 60px HJ',`700 60px ${cfg.disp||'PX'}`].map(f=>document.fonts.load(f,'زوط A').catch(()=>{})));
 c.fillStyle=card.bg;c.fillRect(0,0,W,H);c.fillStyle=card.band;c.fillRect(0,H-116,W,116);
 const z=await svgImg(zoot({cos:cfg.cos,say:'',scr:' '}),560,584);if(z)c.drawImage(z,-10,70,560,584);
 c.save();c.translate(100,206);c.rotate(-.226);c.fillStyle='#1D2A0C';c.font='500 50px HJ';c.textAlign='center';c.fillText('زوط',34,22);c.restore();
 c.direction='rtl';c.textAlign='right';c.fillStyle=card.fg;const d=cfg.disp||'PX';
 c.font=`700 34px PX`;c.fillText('نادي الحاسب الآلي، ربيع 2027',W-64,92);
 let fs=64;c.font=`700 ${fs}px ${d}`;while(c.measureText(card.title).width>600&&fs>30){fs-=2;c.font=`700 ${fs}px ${d}`}c.fillText(card.title,W-64,182);
 fs=74;const nm=name||'اسمك هنا';c.font=`700 ${fs}px PX`;while(c.measureText(nm).width>600&&fs>28){fs-=2;c.font=`700 ${fs}px PX`}c.fillText(nm,W-64,308);
 c.font='400 29px PX';card.lines.forEach((l,i)=>c.fillText(l,W-64,378+i*48));
 c.fillStyle=card.bandfg;c.font='700 32px PX';c.fillText(card.foot,W-64,H-46);
 if(cfg.letter){c.fillStyle='#fff';c.beginPath();c.arc(W/2+10,H-116,58,0,7);c.fill();c.fillStyle='#0A1A4F';c.textAlign='center';c.font='700 60px PX';c.fillText(cfg.letter,W/2+10,H-96)}};
const finish=()=>{const o=over(`<div class="k-two"><div><h2>${cfg.end.h}</h2>${cfg.end.b}${cfg.letter?`<p>حرف اليوم هو <b style="font-size:30px">${cfg.letter}</b>. احتفظ به، ستحتاجه في آخر الفصل.</p>`:''}</div><div><canvas></canvas><label>اسمك على البطاقة<input maxlength="26" value="${esc(st.name||'')}" autocomplete="off"></label><div class="row"><button class="btn" id="dl">نزّل البطاقة</button><button class="btn q" id="cl">رجوع للمحاكاة</button></div></div></div>`,'w');
 const cv=$('canvas',o),inp=$('input',o);cv.setAttribute('role','img');cv.setAttribute('aria-label','بطاقتك بعد إكمال الورشة');drawCard(cv,st.name);inp.oninput=()=>{st.name=inp.value.trim();save();drawCard(cv,st.name)};
 $('#dl',o).onclick=()=>cv.toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`zoot-${cfg.id}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)});$('#cl',o).onclick=o.close;zootSay('happy')};
/* ---------- start ---------- */
const init=c=>{cfg=c;load();document.title=c.title+' | نادي الحاسب الآلي';try{muted=localStorage.getItem('zoot27.mute')==='1'}catch{}
 const app=$('.k-app');app.prepend(el(`<header class="k-top"><span class="who"><svg viewBox="0 0 300 300">${zhead(c.zbg)}</svg></span><h1>${c.short||c.title}</h1><nav class="k-pips" aria-label="المشاهد"></nav><button class="k-ic" id="k-s"></button><button class="k-ic" id="k-m" aria-label="القائمة">${I.menu}</button></header>`),el('<section class="k-task" aria-label="المطلوب الآن"></section>'));
 const s=$('#k-s'),ps=()=>{s.innerHTML=I.snd;$('.on',s).style.display=muted?'none':'';$('.off',s).style.display=muted?'':'none';s.setAttribute('aria-label',muted?'شغّل الصوت':'اكتم الصوت')};ps();
 s.onclick=()=>{muted=!muted;try{localStorage.setItem('zoot27.mute',muted?'1':'0')}catch{}ps();if(!muted)sfx.ok()};$('#k-m').onclick=menu;pips();
 const q=new URLSearchParams(location.search).get('s');if(q){go(Math.max(0,Math.min(c.scenes.length-1,q-1)))}else call()};
/* ---------- a list of answers; each one explains itself when tapped ---------- */
// opts: [{t,ok,why}]. onok runs once every right answer has been found.
const choices=(box,opts,onok,o={})=>{const w=el('<div class="k-chs"></div>'),need=opts.filter(x=>x.ok).length;let got=0;
 const bs=opts.map(x=>{const b=el(`<button class="k-ch ${need>1?'sq':''}">${x.t}</button>`);b.onclick=()=>{b.disabled=true;b.classList.add(x.ok?'yes':'nah');if(x.why)b.append(el(`<small>${x.why}</small>`));x.ok?sfx.ok():sfx.no();o.each&&o.each(x);if(x.ok&&++got===need){bs.forEach(y=>y.disabled=true);onok&&onok()}};w.append(b);return b});
 box.append(w);w.solve=()=>opts.forEach((x,i)=>x.ok&&!bs[i].disabled&&bs[i].click());return w};
return{choices,$,$$,esc,el,I,init,task:setTask,done,say,go,over,sfx,save,finish,tone,get st(){return st},get cur(){return cur},get muted(){return muted},
 ahead:()=>`<rect width="300" height="300" fill="#FF7A33"/><g transform="translate(0 20) scale(.6) translate(0 -10)"><path d="M70 330C70 120 150 20 250 20s180 100 180 310v200H70z" fill="#0A1A4F"/><path d="M118 300c0-130 56-196 132-196s132 66 132 196c0 34-22 56-60 56H178c-38 0-60-22-60-56z" fill="#050B22"/><rect x="152" y="212" width="74" height="40" rx="12" fill="#8FCBF7"/><rect x="274" y="212" width="74" height="40" rx="12" fill="#8FCBF7"/><path d="M206 296q44 34 88 0" stroke="#FFC62E" stroke-width="11" fill="none" stroke-linecap="round"/></g>`,
 later:(f,ms)=>{const c0=cur;return setTimeout(()=>{if(cur===c0)f()},ms)}}
})();
