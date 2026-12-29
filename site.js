/* Akidea site: products that come apart, 3D print pictures, technical drawings and career rulers. */
{
const $=i=>document.getElementById(i),{PI,sin,cos,min,max}=Math,T=2*PI,seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const line=(p,z)=>'M'+p.map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join('L')+(z?'Z':'');
const path=(d,c='')=>`<path class="${c}" d="${d}"/>`;
const text=(x,y,s,a='')=>`<text x="${x}" y="${y}" ${a}>${s}</text>`;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* Discs seen from the front end, for the parts drawing.
   a = distance along the axis, (u,v) = position on the part's face. */
const K=.34,C=.94;
const P=(a,u,v)=>[a*C+u*K,v];
const arc=(a,r,s=0,e=T,cu=0,cv=0)=>seq(65,i=>{const t=s+(e-s)*i/64;return P(a,cu+r*cos(t),cv+r*sin(t))});
const ring=(a,r,c='',cu=0,cv=0)=>path(line(arc(a,r,0,T,cu,cv),1),c);
const side=(a,b,r,cu=0,cv=0)=>line([...arc(b,r,-PI/2,PI/2,cu,cv),...arc(a,r,PI/2,-PI/2,cu,cv)],1);
const flutes=(a,b,r,n,s=-PI/2)=>seq(n,i=>{const t=s+PI*(i+.5)/n;return line([P(a,r*cos(t),r*sin(t)),P(b,r*cos(t),r*sin(t))])}).join('');
const drum=(a,b,r,cu=0,cv=0)=>path(side(a,b,r,cu,cv),'f')+ring(a,r,'f',cu,cv);

/* A product that comes apart: one picture per slider position. The frames load, and it opens once, when it comes into view. */
const STEPS=[0,9,18,27,36,45,55,64,73,82,91,100];
for(const film of document.querySelectorAll('[data-frames]')){
 const img=film.querySelector('img'),labels=film.querySelector('ol'),pull=$('pull'),frames=STEPS.map(s=>film.dataset.frames+s+'.webp');
 let loaded,run=0;
 const load=()=>loaded??=Promise.all(frames.map(f=>{const i=new Image;i.src=f;return i.decode().catch(()=>{})}));
 const show=()=>{const e=+pull.value;img.src=frames[Math.round(e/100*(frames.length-1))];labels.style.opacity=e>92?1:0};
 pull.addEventListener('input',()=>{run=0;load();show()});
 new IntersectionObserver(async(seen,io)=>{
  if(!seen.some(s=>s.isIntersecting))return;
  io.disconnect();run=1;await load();
  if(still||!run)return;
  let t0;
  const tick=t=>{if(!run)return;t0??=t;const x=min(1,(t-t0)/2300),e=x<.12?1-x/.12:max(0,(x-.3)/.7);pull.value=100*(x<.12?e:1-(1-e)**3);show();if(x<1)requestAnimationFrame(tick)};
  requestAnimationFrame(tick);
 },{threshold:.35}).observe(film);
}

/* Layers for FDM, smooth for SLA */
const print=document.querySelector('.vz');
if(print)for(const r of document.querySelectorAll('[name=mat]'))r.addEventListener('change',()=>{print.src=print.dataset[r.id]});

const bow=x=>84-46*sin(PI*(x-10)/340);
const circle=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`;
const figs={
 warp:s=>s.innerHTML=path(line([...seq(69,i=>[10+i*5,bow(10+i*5)])],1),'t1')+path(seq(86,i=>{const x=10+i*4;return `M${x} 84V${bow(x).toFixed(1)}`}).join(''),'q')+path('M10 84H350','b')+path(line(seq(69,i=>[10+i*5,bow(10+i*5)])),'b')+path('M10 98V150H350V98M10 98H44V112H28M350 98H316V112H332','b')+path('M10 150H350V162H10Z'+seq(43,i=>`M${10+i*8} 162l4 -12`).join(''),'q'),
 emi:s=>s.innerHTML=path(circle(112,84,82),'t2')+path(circle(244,84,82),'t3')+path(seq(12,i=>circle(112,84,16+i*6)).join(''),'q')+path(seq(10,i=>circle(244,84,28+i*6)).join(''),'q')+path(circle(112,84,16)+'M108 84h8M112 80v8','f b')+path('M228 68h32v32h-32ZM220 74h8M220 84h8M220 94h8M260 74h8M260 84h8M260 94h8','f b'),
 supply:s=>s.innerHTML=path('M10 14H350V154H10Z','t4')+path(seq(15,i=>{const y=14+i*10;return i===7?'':`M10 ${y}H350`}).join(''),'q')+path('M10 84H128M128 77v14M10 134H150C200 134 190 84 240 84H350','b')+path('M136 84H232','" stroke-dasharray="3 5'),
 /* 40 working hours, 10 to 15 of them used */
 week:s=>s.innerHTML=path('M20 30H440V230H20Z','t2')+path(seq(41,i=>`M${20+i*28} ${i%8?200:180}V230`).join(''),'q')+path(seq(11,i=>`M${20+i*28} 30V230`).join(''),'b')+path(seq(5,i=>`M${328+i*28} 30V230`).join(''))+path('M20 230H1140','b')+['Monday','Tuesday','Wednesday','Thursday','Friday'].map((d,i)=>text(24+i*224,262,d)).join(''),
 /* Section through a molded wall with rib and boss */
 section:s=>{const hatch=seq(190,i=>`M${-200+i*8} 330l260 -260`).join(''),w='M20 330V290H300L312 150H332L344 290H640V130H672V262H708V130H740V290H1120V330Z';s.innerHTML=`<clipPath id="cs"><path d="${w}"/></clipPath>`+path(w,'t3')+`<g clip-path="url(#cs)">${path(hatch,'q')}</g>`+path(w,'b')+path('M312 150V60M344 150V60M300 78H312M344 78H356M900 270V200M900 350V400M640 130V60M740 130V60M640 78H740M390 180L340 220')+text(370,84,'Rib about half the wall')+text(396,186,'Draft on vertical faces')+text(756,84,'Boss cored out, not solid')+text(914,392,'Even wall thickness')},
 /* Folded bracket: the same profile, stepped back many times */
 bracket:s=>{const p=[[60,120],[60,300],[560,300],[560,180],[960,180],[960,80]],at=(j,i)=>[p[j][0]+i*3,p[j][1]-i*5],face=j=>path(line([at(j,0),at(j+1,0),at(j+1,48),at(j,48)],1),['t1','t2','t1','t4','t1'][j])+path(seq(49,i=>line([at(j,i),at(j+1,i)])).join(''),'q')+path(line([at(j,0),at(j+1,0),at(j+1,48),at(j,48)],1),'b');s.innerHTML=seq(5,face).join('')+text(60,340,'One flat blank, four bends')},
 /* Part count before and after */
 merge:s=>{const row=(x,n,l,g,c)=>seq(n,i=>n-1-i).map(i=>`<g class="${c[i%c.length]}" transform="translate(${x+i*g} 165)">${drum(0,l,118-(i%3)*14)}${ring(0,60)}${path(flutes(0,l,118-(i%3)*14,40),'q')}</g>`).join('');s.innerHTML=path('M0 165H1160','q" stroke-dasharray="18 4 3 4')+row(50,8,18,72,['c1','c2','c3','c4','c5'])+row(780,3,60,125,['c3','c5','c1'])+text(10,330,'Before: eight parts to buy, stock and fit')+text(740,330,'After: three')}
};
for(const s of document.querySelectorAll('svg[data-fig]'))figs[s.dataset.fig](s);

/* Career rulers: one line per month since January 2015 */
for(const s of document.querySelectorAll('.ruler')){
 const a=+s.dataset.a,b=+s.dataset.b;
 s.setAttribute('viewBox','0 0 1440 34');s.setAttribute('preserveAspectRatio','none');
 s.innerHTML=path(`M${a*10} 0H${b*10}V34H${a*10}Z`,'t2')+path(seq(145,i=>i>=a&&i<=b?'':`M${i*10} 34v${i%12?-5:-11}`).join(''),'q')+path(seq(b-a+1,i=>`M${(a+i)*10} 34V0`).join(''),'b');
}
/* On the homepage, mark the tab of the section in view */
const spots=[...document.querySelectorAll('.tabs a[href^="#"]')].map(a=>[a,$(a.hash.slice(1))]).filter(s=>s[1]);
if(spots.length){
 const mark=()=>{for(const [a,s] of spots){const r=s.getBoundingClientRect();r.top<innerHeight*.4&&r.bottom>innerHeight*.4?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current')}};
 let due;addEventListener('scroll',()=>{due??=requestAnimationFrame(()=>{due=null;mark()})},{passive:true});mark();
}
$('menu').addEventListener('click',e=>{if(e.target.closest('a'))$('menu').open=false});
$('yr').textContent=new Date().getFullYear();
}
