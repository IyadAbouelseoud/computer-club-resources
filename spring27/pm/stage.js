// The paper theatre. Every part is missing, sketched or built, depending on what the team really did.
// p: {floor,curtain,sound,lights,seats,crowd,poster,zoot} each 0 none, 1 sketched, 2 built; sing, open, fire
const theatre=(p={})=>{
 const g=(k,h)=>p[k]?`<g class="pt ${p[k]===1?'sk':'bl'}" data-p="${k}">${h}</g>`:'';
 const chair=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-17 0v-34q0-9 9-9H8q9 0 9 9V0z" fill="#FFC62E"/><path d="M-21 0h42v11h-42z" fill="#B98200"/><path d="M-16 11v15M16 11v15" stroke="#B98200" stroke-width="5"/></g>`;
 const chick=(x,y,i)=>`<g transform="translate(${x} ${y})"><g class="hd" style="animation-delay:${-i*.17}s"><path d="M-15 0v-20a15 17 0 0 1 30 0V0z" fill="#0B1330"/><path d="M-9 0v-13a9 9 0 0 1 18 0V0z" fill="#22306A"/></g></g>`;
 const beam=(x,t,c)=>`<path class="bm" d="M${x} 74L${t-62} 330h124z" fill="${c}" opacity=".26"/>`;
 const lamp=x=>`<path d="M${x-13} 52h26l7 26h-40z" fill="#8FCBF7"/><path d="M${x} 38v14" stroke="#8FCBF7" stroke-width="5"/>`;
 const spk=x=>`<rect x="${x}" y="196" width="62" height="116" rx="8" fill="#22306A"/><circle cx="${x+31}" cy="226" r="14" fill="#8FCBF7"/><circle cx="${x+31}" cy="274" r="23" fill="#8FCBF7"/><circle cx="${x+31}" cy="274" r="9" fill="#22306A"/>`;
 const seats=[];for(let i=0;i<7;i++)seats.push(chair(66+i*78,404));
 const fw=(x,y,c)=>`<g class="fw" stroke="${c}" stroke-width="5" stroke-linecap="round">${[0,45,90,135,180,225,270,315].map(a=>`<path transform="rotate(${a} ${x} ${y})" d="M${x} ${y-10}V${y-30}"/>`).join('')}</g>`;
 return`<svg viewBox="0 0 600 440" role="img" aria-label="مسرح الحفلة" class="tht ${p.open?'open':''}"><defs><clipPath id="tb"><rect width="600" height="440" rx="18"/></clipPath></defs><g clip-path="url(#tb)">
 <rect width="600" height="440" fill="#0A1A4F"/><path d="M0 330h600v110H0z" fill="#071238"/>
 ${g('lights',`<path d="M70 36h460" stroke="#8FCBF7" stroke-width="7" stroke-linecap="round"/>${lamp(170)}${lamp(300)}${lamp(430)}`)}${p.lights===2?beam(170,250,'#FFC62E')+beam(300,300,'#fff')+beam(430,350,'#FFC62E'):''}
 ${p.fire?fw(140,120,'#FFC62E')+fw(470,100,'#8FCBF7')+fw(330,60,'#fff'):''}
 ${g('floor',`<path d="M96 304h408l34 34H62z" fill="#E9A15B"/><path d="M62 338h476v18H62z" fill="#A85B1C"/><path d="M178 304l-16 34M260 304l-6 34M340 304l6 34M422 304l16 34" stroke="#A85B1C" stroke-width="3"/>`)}
 ${g('sound',spk(98)+spk(440)+`<path d="M338 312V196l-26-16" stroke="#C9D8F5" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="308" cy="177" r="12" fill="#C9D8F5"/>`)}
 ${p.zoot?`<g class="star ${p.sing?'sing':''}"><svg x="190" y="142" width="180" height="188" viewBox="-30 60 690 720">${zoot({say:'',scr:' '}).replace(/^<svg[^>]*>|<\/svg>$/g,'')}</svg></g>`:''}
 ${p.sing?[0,1,2,3].map(i=>`<text class="nt" x="${220+i*52}" y="150" style="animation-delay:${i*.5}s" font-family="HJ" font-size="38" fill="#C4DE3A">زوط</text>`).join(''):''}
 ${g('curtain',`<g class="cl"><path d="M0 26h120q-6 120-34 176 10 80 6 150H0z" fill="#E4471C"/><path d="M34 30q4 170-8 320M72 30q2 160-14 320" stroke="#A82C0C" stroke-width="6" fill="none"/></g><g class="cr"><path d="M600 26H480q6 120 34 176-10 80-6 150h92z" fill="#E4471C"/><path d="M566 30q-4 170 8 320M528 30q-2 160 14 320" stroke="#A82C0C" stroke-width="6" fill="none"/></g><path d="M0 0h600v34q-25 26-50 0-25 26-50 0-25 26-50 0-25 26-50 0-25 26-50 0-25 26-50 0-25 26-50 0-25 26-50 0-25 26-50 0-25 26-50 0-25 26-50 0-25 26-50 0z" fill="#E4471C"/>`)}
 ${g('poster',`<g transform="rotate(-4 548 246)"><rect x="512" y="196" width="72" height="98" rx="5" fill="#fff"/><text x="548" y="232" text-anchor="middle" font-family="Lalezar" font-size="21" fill="#0A1A4F">الليلة</text><text x="548" y="268" text-anchor="middle" font-family="Lalezar" font-size="31" fill="#E4471C">زوط</text></g>`)}
 ${p.crowd?[0,1,2,3,4,5,6].map(i=>chick(66+i*78,p.seats===2?372:424,i)).join(''):''}${g('seats',seats.join(''))}
 </g></svg>`};
