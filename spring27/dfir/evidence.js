// The real work behind the case: SHA-256, a virtual disk, and an EXIF reader. No libraries.
const EV=(()=>{
const Kc=[],H0=[];(()=>{let n=2,c=0;const f=x=>((x-Math.floor(x))*2**32)|0;while(c<64){let p=1;for(let i=2;i*i<=n;i++)if(n%i===0){p=0;break}if(p){if(c<8)H0[c]=f(n**.5);Kc[c++]=f(n**(1/3))}n++}})();
const sha=b=>{const L=b.length,N=((L+8>>6)+1)*64,m=new Uint8Array(N);m.set(b);m[L]=128;const v=new DataView(m.buffer);v.setUint32(N-4,L*8>>>0);v.setUint32(N-8,Math.floor(L/2**29));const h=H0.slice(),w=new Int32Array(64),r=(x,n)=>x>>>n|x<<32-n;
 for(let o=0;o<N;o+=64){for(let i=0;i<16;i++)w[i]=v.getInt32(o+i*4);for(let i=16;i<64;i++){const a=w[i-15],b=w[i-2];w[i]=w[i-16]+(r(a,7)^r(a,18)^a>>>3)+w[i-7]+(r(b,17)^r(b,19)^b>>>10)|0}
  let[a,b2,c,d,e,f,g,k]=h;for(let i=0;i<64;i++){const t=k+(r(e,6)^r(e,11)^r(e,25))+(e&f^~e&g)+Kc[i]+w[i]|0,u=(r(a,2)^r(a,13)^r(a,22))+(a&b2^a&c^b2&c)|0;k=g;g=f;f=e;e=d+t|0;d=c;c=b2;b2=a;a=t+u|0}[a,b2,c,d,e,f,g,k].forEach((x,i)=>h[i]=h[i]+x|0)}
 return h.map(x=>(x>>>0).toString(16).padStart(8,'0')).join('')};
const enc=s=>new TextEncoder().encode(s),bytes=b64=>Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
// 128 sectors of 512 bytes. The photo sits at sector 52; nothing in the file table points to it any more.
const S=512,N=128,AT=52;const disk=(photo)=>{const d=new Uint8Array(S*N);let x=7;const rnd=()=>(x=(x*1103515245+12345)&0x7fffffff)>>16&255;
 const put=(s,b)=>d.set(b.subarray(0,S*N-s*S),s*S);
 put(0,enc('FILE TABLE\nnotes.txt      start 4    size 1420\nposter.png     start 12   size 9200\nplan.pdf       start 36   size 5100\n?hoto.jpg      start ?    size ?     DELETED\n'));
 put(4,enc('Computer Club, lab 7. Opening hours, keys, and the rule about coffee near keyboards.\n'.repeat(17)));
 const bin=(n,h)=>{const b=new Uint8Array(n);for(let i=0;i<n;i++){b[i]=rnd();if(b[i]===255)b[i]=254}b.set(h);return b};
 put(12,bin(9200,[0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]));put(36,bin(5100,[0x25,0x50,0x44,0x46,0x2d,0x31,0x2e,0x37]));put(AT,photo);put(104,enc('zoot zoot. '.repeat(280)));return d};
const find=(d,p,from=0)=>{o:for(let i=from;i<=d.length-p.length;i++){for(let j=0;j<p.length;j++)if(d[i+j]!==p[j])continue o;return i}return -1};
const exif=b=>{const o={};if(b[0]!==255||b[1]!==0xd8)return null;let p=2;while(p<b.length-4){if(b[p]!==255)break;const m=b[p+1],l=b[p+2]<<8|b[p+3];if(m===0xe1&&String.fromCharCode(...b.subarray(p+4,p+8))==='Exif'){const v=new DataView(b.buffer,b.byteOffset+p+10,l-8),le=v.getUint16(0)===0x4949,u2=q=>v.getUint16(q,le),u4=q=>v.getUint32(q,le);
  const ifd=(at,f)=>{const n=u2(at);for(let i=0;i<n;i++){const e=at+2+i*12,t=u2(e),ty=u2(e+2),c=u4(e+4),sz=[0,1,1,2,4,8,1,1,2,4,8][ty]||1,q=sz*c>4?u4(e+8):e+8;f(t,()=>{let s='';for(let k=0;k<c-1;k++)s+=String.fromCharCode(v.getUint8(q+k));return s.replace(/\0/g,'').trim()},k=>u4(q+k*8)/(u4(q+k*8+4)||1),()=>u4(e+8))}};
  try{const g={};ifd(u4(4),(t,s,r,u)=>{if(t===0x10f)o.make=s();if(t===0x110)o.model=s();if(t===0x131)o.soft=s();if(t===0x132)o.date=o.date||s();if(t===0x8769)ifd(u(),(t,s)=>{if(t===0x9003)o.date=s()});if(t===0x8825)ifd(u(),(t,s,r)=>{if(t===1||t===3)g[t]=s();if(t===2||t===4)g[t]=r(0)+r(1)/60+r(2)/3600})});if(isFinite(g[2])&&isFinite(g[4])){o.lat=g[1]==='S'?-g[2]:g[2];o.lon=g[3]==='W'?-g[4]:g[4]}}catch{}return o}if(m===0xda)break;p+=2+l}return o};
return{sha,enc,bytes,disk,find,exif,S,N,AT}})();if(typeof module!=='undefined')module.exports=EV;
