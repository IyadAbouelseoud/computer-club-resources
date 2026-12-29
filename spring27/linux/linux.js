(()=>{const{$,$$,esc,say,sfx}=K,{D,F}=Shell,R={u:'root',g:'root'},H='/home/club';
let sh,steps=[],si=0,known,fresh=new Set,scene=0,busy=0,hi,ringT,flags={};
const W={3:5,5:2,2:7,7:4},Z=n=>Array(n).fill('زوط').join(' ')+'\n';
/* ---------- the club machine ---------- */
const files=()=>{const t={};for(let i=1;i<10;i++)t[i]=D({'note.txt':F(W[i]?Z(W[i]):i===4?'زوط.\nعلي بابا يترجم: وصلت. خذ التذكرة وامش.\n':'علي بابا: ليس هذا الطريق. اكتب cd .. وارجع خطوة.\n')});
 t[4].c['ticket.log']=F('ticket: 27\n02:31  lost: grey phone, never stops ringing\n02:33  lost: sunglasses\n02:47  lost: one penguin\n');
 let log='';for(let i=0;i<5000;i++){const s=i*2,h=String(Math.floor(s/3600)).padStart(2,'0'),m=String(Math.floor(s/60)%60).padStart(2,'0'),x=String(s%60).padStart(2,'0');log+=i===3812?`${h}:${m}:${x} guard: the glasses are inside glasses.lock\n`:`${h}:${m}:${x} zoot zoot${i%7===0?' zoot':''}\n`}
 return D({etc:D({hostname:F('aou\n',R)},R),tmp:D({},R),home:D({club:D({'logo.png':F('',{bin:'\u{FFFD}PNG\n\u{FFFD}IHDR\u{FFFD}\u{FFFD}~\u{FFFD}zoot was here\u{FFFD}\u{FFFD}\n',sz:19437,kind:'PNG image data, 512 x 512'}),'readme.txt':F('جهاز نادي الحاسب الآلي.\nشعار لينكس في logo.png. إذا كان ناقصًا فابحث عن البطريق.\n'),'glasses.lock':F(' ____   ____\n|    |_|    |\n \\__/   \\__/\n\nنظارة زوط. وخلف العدسة ورقة: «زوط زوط»\n',{m:0,d:'Jan 27 02:41'}),'.zoot':F(Z(3)+'علي بابا يترجم: عدّ كلماتي. العدد هو رقم المجلد التالي داخل trail.\n',{d:'Jan 27 02:47'}),'.cache':D({'ring.lock':F('4288\n')}),trail:D(t),logs:D({'zoot.log':F(log)}),'keep-ringing.sh':F('#!/bin/bash\n# كلما توقف الرنين، شغّله من جديد\nwhile true; do ./zoot-ring; done\n',{m:0o755})}),zoot:D({},{u:'zoot',g:'zoot',m:0o700})},R)},R)};
const procs=()=>[{pid:1,pp:0,u:'root',c:'systemd',sys:1},{pid:212,pp:1,u:'root',c:'sshd',sys:1},{pid:388,pp:1,u:'root',c:'cron',sys:1},{pid:4207,pp:1,u:'club',c:'bash',sys:1},{pid:4288,pp:1,u:'club',c:'keep-ringing.sh',cpu:.3,mem:.2},{pid:4312,pp:4288,u:'club',c:'zoot-ring',cpu:97,mem:3.1,st:'R',re:1}];
const old=[['02:12','ls'],['02:13','cd /home/club'],['02:15','cat readme.txt'],['02:18','echo zoot'],['02:18','echo zoot zoot'],['02:22','man glasses'],['02:29','mv glasses.png glasses.lock'],['02:41','chmod 000 glasses.lock'],['02:44','./keep-ringing.sh &'],['02:46','history'],['02:47','ssh zoot@ali-baba-jail']].map(([t,c])=>({t,c}));
const has=p=>{try{return sh.node(p)}catch{return null}},ev=(k,f)=>sh.ev.some(e=>e[0]===k&&(!f||f(e))),cmd=(n,f)=>ev('cmd',e=>e[1]===n&&(!f||f(e[2])));
const L=()=>has(H+'/glasses.lock'),alive=n=>sh.procs.find(p=>p.c===n);
/* ---------- the six scenes ---------- */
const S=[
{h:'خرج البطريق من شعار لينكس، ولم يترك إلا حدوده.',s:[
 {t:'اسأل الجهاز: أين أنا؟ اكتب <code>pwd</code> ثم اضغط Enter',hint:'اضغط على المساحة الداكنة واكتب ثلاثة أحرف: <code>pwd</code>. هي اختصار print working directory، أي اطبع المجلد الذي أنا فيه.',c:'pwd',ok:()=>cmd('pwd')},
 {t:'أنت في بيت النادي. اعرض ما فيه بـ <code>ls</code>',hint:'<code>ls</code> من كلمة list. تعرض الملفات والمجلدات في مكانك الحالي.',c:'ls',ok:()=>cmd('ls')},
 {t:'لا أثر لزوط هنا. اعرض الملفات المخفية أيضًا',hint:'كل ملف يبدأ اسمه بنقطة لا يظهر في <code>ls</code> العادية. للأمر خيار يعرض الكل، من كلمة all.',show:'اكتب <code>ls -la</code>. الحرف a يعرض المخفي، والحرف l يضيف التفاصيل.',c:'ls -la',ok:()=>ev('ls',e=>(e[1].a||e[1].A)&&e[2].includes(H))},
 {t:'هذا ملف لم يكن يظهر: <code>.zoot</code>. اقرأه',hint:'لقراءة أي ملف استخدم <code>cat</code> وبعدها اسم الملف. لا تنسَ النقطة.',show:'<code>cat .zoot</code>',c:'cat .zoot',ok:()=>ev('read',e=>e[1]===H+'/.zoot')}],
 end:'وجدت أول أثر. الملف المخفي يبدأ بنقطة، و<code>ls -a</code> تكشفه.'},
{h:'آثار أقدامه تمر على مجلدات مرقمة.',s:[
 {t:'كتب زوط ثلاث كلمات في <code>.zoot</code>، فادخل المجلد 3 داخل trail',hint:'<code>cd</code> تنقلك إلى مجلد. والشرطة المائلة تعني «داخل».',show:'<code>cd trail/3</code>. ويمكنك أن تدخل خطوة خطوة: <code>cd trail</code> ثم <code>cd 3</code>',c:'cd trail/3',ok:()=>sh.cwd===H+'/trail/3'},
 {t:'اقرأ الرسالة <code>note.txt</code>',hint:'لو كتبت <code>cat n</code> ثم ضغطت Tab فسيكمل الجهاز الاسم عنك.',c:'cat note.txt',ok:()=>ev('read',e=>/trail\/3\/note/.test(e[1]))},
 {t:'عدد مرات «زوط» هو رقم المجلد التالي. تتبعه حتى تجد <code>ticket.log</code>',hint:'النقطتان <code>..</code> تعنيان المجلد الأعلى. للانتقال من 3 إلى 5 مباشرة اكتب <code>cd ../5</code>',show:'الطريق كاملًا: 3 ثم 5 ثم 2 ثم 7 ثم 4. في كل مجلد <code>cat note.txt</code> ثم <code>cd ../</code> وبعدها الرقم.',c:['cd ~/trail/5','cat note.txt','cd ../2','cat note.txt','cd ../7','cat note.txt','cd ../4','ls'],ok:()=>sh.cwd===H+'/trail/4'},
 {t:'انسخ <code>ticket.log</code> إلى بيتك',hint:'<code>cp</code> تحتاج شيئين: ماذا تنسخ، وإلى أين. وعلامة <code>~</code> تعني بيتك.',show:'<code>cp ticket.log ~</code>',c:'cp ~/trail/4/ticket.log ~',ok:()=>has(H+'/ticket.log')||has(H+'/evidence/ticket.log')},
 {t:'ارجع إلى بيتك، وأنشئ مجلدًا اسمه <code>evidence</code>، وانقل التذكرة إليه',hint:'ثلاثة أوامر: <code>cd</code> وحدها ترجعك إلى بيتك، و<code>mkdir</code> تنشئ مجلدًا، و<code>mv</code> تنقل.',show:'<code>cd</code><br><code>mkdir evidence</code><br><code>mv ticket.log evidence</code>',c:['cd','mkdir -p evidence','mv ticket.log evidence'],ok:()=>has(H+'/evidence/ticket.log')}],
 end:'عرفت الطريق، وحفظت أول دليل في مكان واحد.'},
{h:'خمسة آلاف سطر، ولم يكتب زوط واحدًا منها.',s:[
 {at:'/logs',t:'كم سطرًا في <code>zoot.log</code>؟',hint:'<code>wc</code> تعدّ، والحرف l من كلمة lines.',show:'<code>wc -l zoot.log</code>',c:'wc -l zoot.log',ok:()=>cmd('wc',a=>a.join().includes('zoot.log'))||cmd('wc')&&/zoot\.log/.test(sh.hist.at(-1).c)},
 {t:'طويل جدًا. انظر إلى أول أسطره فقط',hint:'رأس الملف بالإنجليزية head.',show:'<code>head zoot.log</code>، أو <code>head -n 5 zoot.log</code> لخمسة أسطر فقط.',c:'head -n 5 zoot.log',ok:()=>cmd('head')||cmd('tail')},
 {t:'كلها zoot إلا سطرًا واحدًا. أخرجه',hint:'<code>grep zoot</code> تعرض الأسطر التي فيها zoot. نريد العكس، ولها خيار من كلمة invert هو <code>-v</code>',show:'<code>grep -v zoot zoot.log</code>',c:'grep -v zoot zoot.log',ok:()=>/grep/.test(sh.hist.at(-1).c)&&flags.out.split('\n').length<3&&/guard:/.test(flags.out)},
 {t:'احفظ النتيجة في ملف اسمه <code>found.txt</code>',hint:'علامة <code>&gt;</code> تأخذ ما كان سيظهر على الشاشة وتكتبه في ملف. اضغط السهم الأعلى ليعود أمرك السابق، ثم أكمله.',show:'<code>grep -v zoot zoot.log &gt; found.txt</code>',c:'grep -v zoot zoot.log > found.txt',ok:()=>ev('write',e=>/found\.txt$/.test(e[1])&&/guard/.test(has(e[1])?.s))},
 {t:'السطر يذكر ملفًا ينتهي بـ <code>.lock</code>. ابحث عنه في كل بيتك',hint:'<code>find</code> تبحث بالاسم داخل كل المجلدات. والنجمة تعني «أي شيء».',show:'<code>find ~ -name "*.lock"</code>',c:'find ~ -name "*.lock"',ok:()=>ev('find',e=>/glasses\.lock/.test(e[1]))}],
 end:'<code>grep</code> تبحث داخل الملفات، و<code>find</code> تبحث عن الملفات نفسها.'},
{h:'أقفل زوط نظارته داخل ملف، ثم أقفل الملف على نفسه.',s:[
 {t:'اعرض صلاحيات <code>glasses.lock</code>',hint:'<code>ls</code> مع الخيار <code>-l</code> تعرض التفاصيل، وأول عمود هو الصلاحيات.',show:'<code>ls -l glasses.lock</code>',c:'ls -l glasses.lock',ok:()=>ev('ls',e=>e[1].l)||cmd('stat')},
 {t:'كلها شرطات. جرّب أن تقرأه وانظر ماذا يقول الجهاز',hint:'الأمر نفسه الذي قرأت به الرسائل.',c:'cat glasses.lock',ok:()=>cmd('cat',a=>/glasses/.test(a))||cmd('chmod')},
 {t:'علي بابا يقول: <code>chmod 777</code> وخلاص. لا تسمع له. افتح الملف <b>لك وحدك</b>',hint:'ثلاث خانات بالترتيب: أنت، ثم مجموعتك، ثم البقية. القراءة 4، والكتابة 2، والتنفيذ 1. اجمع ما تريده لك، وضع صفرًا لغيرك.',show:'<code>chmod 600 glasses.lock</code> تعني: أنا أقرأ وأكتب (4+2)، ولا شيء لغيري. ومثلها <code>chmod u+r glasses.lock</code>',c:'chmod 600 glasses.lock',ok:()=>L()&&(L().m&0o400)&&!(L().m&0o077)},
 {t:'الآن اقرأه',hint:'<code>cat glasses.lock</code>',c:'cat glasses.lock',ok:()=>ev('read',e=>/glasses/.test(e[1]))}],
 end:'أعطيت الصلاحية لمن يحتاجها فقط. هذا هو مبدأ أقل صلاحية ممكنة.'},
{h:'الجوال يرن من داخل الجهاز، ولا يسكت.',s:[
 {t:'اعرض كل العمليات، وابحث عن التي تستهلك المعالج',hint:'كل برنامج يعمل له رقم اسمه PID. الأمر <code>ps</code> وحده يعرض عمليات نافذتك فقط، فأضف <code>aux</code>',show:'<code>ps aux</code>، ثم انظر إلى عمود %CPU',c:'ps aux',ok:()=>ev('ps',e=>e[1])},
 {t:'أوقف <code>zoot-ring</code> برقمها',hint:'<code>kill</code> وبعدها الرقم من عمود PID، لا الاسم.',show:()=>`<code>kill ${alive('zoot-ring')?.pid||4312}</code>`,c:()=>`kill ${alive('zoot-ring')?.pid}`,ok:()=>ev('kill')},
 {t:'رجعت برقم جديد! أحد يعيد تشغيلها. من العملية الأم؟',hint:'نحتاج عمود PPID، وهو رقم العملية الأم. <code>ps aux</code> لا يعرضه، لكن <code>ps -ef</code> يعرضه.',show:'<code>ps -ef</code> أو <code>pstree</code>. خذ رقم PPID لعملية zoot-ring وابحث عنه في عمود PID.',c:'ps -ef',ok:()=>ev('ps',e=>/ef|forest|tree/.test(e[1]))||!alive('keep-ringing.sh')},
 {t:'أوقف الأم أولًا، ثم أوقف الرنين',hint:'الأم هي <code>keep-ringing.sh</code>. إذا أوقفتها فلن يعيد أحد تشغيل الرنين.',show:()=>`${alive('keep-ringing.sh')?`<code>kill ${alive('keep-ringing.sh').pid}</code><br>`:''}<code>kill ${alive('zoot-ring')?.pid}</code>`,c:()=>[alive('keep-ringing.sh'),alive('zoot-ring')].filter(Boolean).map(p=>'kill '+p.pid),ok:()=>!alive('zoot-ring')&&!alive('keep-ringing.sh')}],
 win:()=>!alive('zoot-ring')&&!alive('keep-ringing.sh'),end:'هدوء. إذا عادت العملية بعد إيقافها، فابحث عمّن يشغّلها.'},
{h:'كل ما كتبه زوط قبل خروجه ما زال محفوظًا.',s:[
 {t:'اعرض سجل الأوامر',hint:'السجل بالإنجليزية history.',c:'history',ok:()=>cmd('history')},
 {t:'نريد آخر الأسطر فقط. اربط أمرين بعلامة <code>|</code>',hint:'العلامة <code>|</code> تأخذ ناتج الأمر الأول وتعطيه للثاني. والأمر <code>tail</code> يعرض آخر الأسطر.',show:'<code>history | tail</code>',c:'history | tail',ok:()=>/history.*\|/.test(sh.hist.at(-1).c)},
 {t:'آخر ما كتبه، الساعة 02:47، يبدأ بـ <code>ssh</code>. ماذا يفعل هذا الأمر؟',hint:'لكل أمر صفحة شرح، تفتحها بـ <code>man</code> وبعدها اسم الأمر.',show:'<code>man ssh</code>',c:'man ssh',ok:()=>cmd('man',a=>a[0]==='ssh')||ev('ssh')},
 {t:'اتبعه. أعد كتابة الأمر نفسه',hint:'انسخ السطر كما هو من السجل، أو اكتب علامة التعجب وبعدها رقمه في السجل.',show:'<code>ssh zoot@ali-baba-jail</code> أو <code>!11</code>',c:'ssh zoot@ali-baba-jail',ok:()=>ev('ssh',e=>/jail/.test(e[1]))}],
 end:'عرفنا أين ذهب: إلى سجن علي بابا. وهناك تبدأ الورشة القادمة.'}];
/* ---------- terminal ---------- */
const out=$('#out'),inp=$('#in'),scr=$('#scr');
const fmt=s=>esc(s).replace(/\x01(.)/g,'<span class="$1">').replace(/\x02/g,'</span>');
const ps=()=>{const c=sh.cwd.startsWith(H)?'~'+sh.cwd.slice(H.length):sh.cwd;return`${sh.user}@${sh.host}:${c}$`};
const put=(k,s)=>{const e=document.createElement(k==='ar'?'p':'pre');e.className=k;if(k==='ar')e.innerHTML=s;else{const l=s.split('\n');e.innerHTML=(l.length>1200?`<span class="m">... ${l.length-1200} سطرًا قبلها\n</span>`:'')+fmt(l.slice(-1200).join('\n'))}out.append(e);while(out.children.length>160)out.firstChild.remove()};
const bottom=()=>{scr.scrollTop=scr.scrollHeight};
const run=line=>{const p=ps(),e=document.createElement('pre');e.className='cmd';e.innerHTML=`<i>${esc(p)}</i> ${esc(line)}`;out.append(e);
 const r=sh.run(line);hi=sh.hist.length;flags.out=r.filter(x=>x.k==='out').map(x=>Shell.strip(x.s)).join('\n');
 for(const x of r)x.k==='clear'?out.replaceChildren():put(x.k,x.s);
 $('#ps').textContent=ps();learn();if(line.trim())react();bottom()};
const learn=()=>{const add=a=>{if(!known.has(a)){known.add(a);fresh.add(a)}};for(const e of sh.ev){if(e[0]==='ls')for(const a of e[2]){const n=has(a);if(n?.t==='d')Object.keys(n.c).forEach(k=>(k[0]!=='.'||e[1].a||e[1].A)&&add(a+'/'+k))}if(['read','cd','write','mkdir'].includes(e[0])){const p=e[1].split('/');for(let i=4;i<=p.length;i++)add(p.slice(0,i).join('/'))}if(e[0]==='find')e[1].split('\n').forEach(x=>x[0]==='/'&&x.startsWith(H+'/')&&add(x));if(e[0]==='cp'||e[0]==='mv')add(e[2])}
 if(sh.ev.some(e=>e[0]==='cmd'&&e[1]==='tree'))(function w(a){const n=has(a);if(n?.t==='d')for(const k in n.c)if(k[0]!=='.'){add(a+'/'+k);w(a+'/'+k)}})(sh.cwd)};
const react=()=>{
 if(scene===3&&ev('chmod')&&L()&&L().m&0o077&&!flags.ali){flags.ali=1;say('ali',L().m&0o004?'شكرًا! صرت أقرأ الملف مثلك. مو أنا اللي قلت لك 777... طيب، أنا.':'مجموعتك كلها صارت تقرأه. وأنا دخلت المجموعة أمس.')}
 if(scene===4&&ev('respawn')){sfx.ring();if(!flags.rs){flags.rs=1;say('zoot','زوط زوط!','رجعت. اشتقتوا لي؟')}}
 const sc=S[scene];if(sc.win&&sc.win())si=steps.length;else{let g=0;while(si<steps.length&&steps[si].ok()&&g++<9){si++;if(si<steps.length&&!steps[si].ok.toString().match(/has\(|cwd|alive|L\(\)/))break}}
 if(si!==flags.si){flags.si=si;if(si<steps.length)sfx.ok();show()}else viz()};
const show=()=>{viz();if(si>=steps.length){clearInterval(ringT);K.done(S[scene].end);if(scene===0)say('zoot','زوط زوط زوط','عدّ كلماتي.');if(scene===5)say('zoot','زوط زوط','الباب كان مفتوحًا، والله مو أنا.');hole();return}
 const s=steps[si],c=()=>typeof s.c==='function'?s.c():s.c;K.task(s.t,{n:si+1,of:steps.length,hint:s.hint,show:typeof s.show==='function'?s.show():s.show,do:()=>type([].concat(c()))})};
let tq=Promise.resolve();
const type=a=>tq=tq.then(()=>typeNow(a));
const typeNow=async a=>{busy=1;$('#side').classList.remove('on');$('#mapb').setAttribute('aria-pressed','false');for(const l of a){inp.value='';for(const ch of l){inp.value+=ch;await new Promise(r=>setTimeout(r,34))}await new Promise(r=>setTimeout(r,320));inp.value='';run(l);await new Promise(r=>setTimeout(r,420))}busy=0;inp.focus({preventScroll:true})};
const tab=()=>{const r=sh.complete(inp.value);if(r.opts.length&&r.line===inp.value){put('cmd',ps()+' '+inp.value);put('out',r.opts.join('  '));bottom()}inp.value=r.line};
const hist=d=>{hi=Math.max(0,Math.min(sh.hist.length,hi+d));inp.value=sh.hist[hi]?.c||''};
inp.onkeydown=e=>{if(busy){e.preventDefault();return}
 if(e.key==='Enter'){e.preventDefault();const v=inp.value;inp.value='';run(v)}
 else if(e.key==='Tab'&&!e.shiftKey&&inp.value){e.preventDefault();tab()}
 else if(e.key==='ArrowUp'){e.preventDefault();hist(-1)}else if(e.key==='ArrowDown'){e.preventDefault();hist(1)}
 else if(e.ctrlKey&&e.code==='KeyC'&&!getSelection().toString()){e.preventDefault();put('cmd',ps()+' '+inp.value+'^C');inp.value='';bottom()}
 else if(e.ctrlKey&&e.code==='KeyL'){e.preventDefault();out.replaceChildren()}};
scr.onclick=()=>{if(!getSelection().toString())inp.focus({preventScroll:true})};
const KEYS=[['Tab',tab],['↑',()=>hist(-1)],['↓',()=>hist(1)],...['-','/','~','.','|','>','*','"'].map(c=>[c,()=>{const i=inp.selectionStart??inp.value.length;inp.value=inp.value.slice(0,i)+c+inp.value.slice(inp.selectionEnd??i);inp.setSelectionRange(i+1,i+1)}])];
KEYS.forEach(([l,f])=>{const b=document.createElement('button');b.textContent=l;b.onpointerdown=e=>e.preventDefault();b.onclick=()=>{f();inp.focus({preventScroll:true})};$('#keys').append(b)});
$('#mapb').onclick=e=>{const o=$('#side').classList.toggle('on');e.currentTarget.setAttribute('aria-pressed',o);e.currentTarget.textContent=o?'الطرفية':'الخريطة'};
/* ---------- side drawings ---------- */
const FT='<svg class="ft" viewBox="0 0 20 20" fill="none" stroke="#FF7A33" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M10 16V5M10 16L4 7M10 16l6-9"/></svg>';
const mapH=()=>{const w=(a,n)=>{const k=Object.keys(n.c).filter(x=>known.has(a+'/'+x)).sort((x,y)=>x.replace('.','')<y.replace('.','')?-1:1);return k.length?`<ul>${k.map(x=>{const p=a+'/'+x,m=n.c[x],z=/^\.zoot$|\/[357]$|\/2$|\/4$/.test(p)&&flags.seen?.has(p)||x==='.zoot';return`<li><span class="${m.t==='d'?'dir':''} ${x[0]==='.'?'hid':''} ${sh.cwd===p?'here':''} ${fresh.has(p)?'new':''}">${x}${m.t==='d'?'/':''}${z?FT:''}</span>${m.t==='d'?w(p,m):''}</li>`}).join('')}</ul>`:''};
 return`<h2>الخريطة</h2><ul class="map" style="padding:0;border:0;margin:0"><li><span class="dir ${sh.cwd===H?'here':''}">~</span>${w(H,has(H))}</li></ul>${known.size?'':'<p>كل ما تكتشفه يُرسم هنا.</p>'}`};
const viz=()=>{const v=$('#viz');flags.seen=flags.seen||new Set;sh.ev.forEach(e=>{if(e[0]==='cd')flags.seen.add(e[1])});
 if(scene===3){const m=L()?.m??0;v.innerHTML=`<h2>من يقدر على الملف؟</h2><div class="rwx"><span></span><span class="hd">يقرأ 4</span><span class="hd">يكتب 2</span><span class="hd">يشغّل 1</span>${[['أنت','المالك'],['مجموعتك','group'],['البقية','وعلي بابا منهم']].map(([a,b],i)=>`<b>${a}<small>${b}</small></b>${[4,2,1].map((x,j)=>{const on=(m>>(6-i*3))&x;return`<span class="o ${on?(i?'bad':'on'):''}">${on?'rwx'[j]:'-'}</span>`}).join('')}`).join('')}</div><div class="oct" aria-label="الصلاحية بالأرقام">${m.toString(8).padStart(3,'0')}</div>`}
 else if(scene===4){const by=p=>sh.procs.filter(q=>q.pp===p),w=p=>`<li><span class="${p.c==='zoot-ring'?'ring':p.c==='keep-ringing.sh'&&si>1?'par':''}"><b>${p.c}</b>${si?p.pid:'؟'}</span>${by(p.pid).length?`<ul>${by(p.pid).map(w).join('')}</ul>`:''}</li>`;v.innerHTML=`<h2>العمليات الآن</h2><ul class="pt" style="padding:0;border:0;margin:0">${si>1||S[4].win()?by(0).map(w).join(''):sh.procs.map(p=>`<li><span class="${p.c==='zoot-ring'?'ring':''}"><b>${p.c}</b>${si?p.pid:'؟'}</span></li>`).join('')}</ul>${si>1?'':'<p style="font-size:15px">ما زلنا لا نعرف من شغّل من.</p>'}`}
 else if(scene===5){const k=si>1?[['02:41','أقفل نظارته'],['02:44','شغّل الرنين'],['02:47','خرج من الجهاز']]:si?[['02:44','شغّل الرنين'],['؟','ثم ماذا؟']]:[['؟','متى خرج؟'],['؟','إلى أين؟']];v.innerHTML=`<h2>ليلة الهروب</h2><div class="route">${k.map(([a,b])=>`<p><b>${a}</b>${b}</p>`).join('')}${si>3?'<p><b>02:47</b>وصل إلى سجن علي بابا</p>':''}</div>`}
 else v.innerHTML=mapH();fresh.clear()};
const hole=()=>{const n=K.st.done?.length||0;$('#hole').innerHTML=zgone('#0A1A4F')+`<div class="in" style="clip-path:inset(${100-n/6*100}% 0 0 0)"><svg viewBox="150 140 500 640" width="100%"><g>${zoot({nophone:1,say:'',cut:0}).replace(/^<svg[^>]*>|<\/svg>$/g,'')}</g></svg></div>`;$('#holet').textContent=S[scene].h};
/* ---------- start ---------- */
const scene0=i=>{scene=i;si=0;flags={};clearInterval(ringT);sh=new Shell({root:files(),procs:procs()});known=new Set;out.replaceChildren();
 if(i>0)['logo.png','readme.txt','glasses.lock','.zoot','trail','logs'].forEach(k=>known.add(H+'/'+k));
 if(i===2){sh.cwd=H+'/logs';known.add(H+'/logs/zoot.log')}if(i===5)sh.hist=old.map(x=>({...x}));hi=sh.hist.length;steps=S[i].s;flags.si=0;
 $('#ps').textContent=ps();hole();show();
 if(i===4){sfx.ring();ringT=setInterval(()=>alive('zoot-ring')?sfx.ring():clearInterval(ringT),5200)}
 if(matchMedia('(min-width:861px)').matches)inp.focus({preventScroll:true})};
if(window.visualViewport){const f=()=>{const v=visualViewport,kb=innerWidth<861&&screen.height-v.height>screen.height*.36&&document.activeElement===inp;document.body.classList.toggle('kb',kb);$('.k-app').style.height=innerWidth<861?v.height+'px':'';if(innerWidth<861)window.scrollTo(0,0);bottom()};visualViewport.addEventListener('resize',f);inp.addEventListener('focus',()=>setTimeout(f,250));inp.addEventListener('blur',()=>setTimeout(f,150))}
K.init({id:'linux',title:'زوط خرج من الجهاز',short:'لينكس',intro:'ورشة لينكس. اختفى البطريق من الشعار وترك أثرًا في كل مجلد. تتبعه بالأوامر، من المتصفح مباشرة وبلا تثبيت.',cos:'none',scenes:['أين نحن؟','التنقل والقراءة','البحث في النصوص','الصلاحيات','العمليات','سجل الأوامر'],scene:scene0,letter:'د',disp:'HJ',
 end:{h:'اثنا عشر أمرًا معك الآن',b:`<ul dir="rtl">${[['pwd','أين أنا'],['ls -la','ماذا هنا، مع المخفي'],['cd','انتقل'],['cat','اقرأ'],['cp / mv','انسخ، انقل'],['grep -v','ابحث داخل النص'],['find','ابحث عن ملف'],['wc -l','عدّ الأسطر'],['chmod 600','لي وحدي'],['ps -ef','العمليات وأمهاتها'],['kill','أوقف عملية'],['man','اشرح لي الأمر']].map(([a,b])=>`<li><code>${a}</code> ${b}</li>`).join('')}</ul><p>أكمل بعدها في لعبة <a href="https://overthewire.org/wargames/bandit/" target="_blank" rel="noopener">OverTheWire Bandit</a>. ما تعلمته هنا يكفي لأول ثلاثة مستويات.</p>`},
 card:{bg:'#C4DE3A',fg:'#0A1A4F',band:'#0A1A4F',bandfg:'#C4DE3A',title:'زوط خرج من الجهاز',lines:['تتبع زوط في ستة مشاهد','من ملف مخفي إلى سجن علي بابا.'],foot:'club@aou:~$ لينكس'}});
window.__sim={type,S,get si(){return si},get sh(){return sh}};
})();
