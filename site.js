/* Drawings for the Akidea site. Everything is SVG made of thin rules. */
{
const $=i=>document.getElementById(i),{PI,sin,cos,min,max}=Math,T=2*PI,seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const line=(p,z)=>'M'+p.map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join('L')+(z?'Z':'');
const path=(d,c='')=>`<path class="${c}" d="${d}"/>`;
const text=(x,y,s,a='')=>`<text x="${x}" y="${y}" ${a}>${s}</text>`;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* Each motor part is a solid of revolution seen from its front end.
   a = distance along the axis, (u,v) = position on the part's face. */
const K=.34,C=.94;
let tall=false;
const P=(a,u,v)=>tall?[v,a*C+u*K]:[a*C+u*K,v];
const arc=(a,r,s=0,e=T,cu=0,cv=0)=>seq(65,i=>{const t=s+(e-s)*i/64;return P(a,cu+r*cos(t),cv+r*sin(t))});
const ring=(a,r,c='',cu=0,cv=0)=>path(line(arc(a,r,0,T,cu,cv),1),c);
const side=(a,b,r,cu=0,cv=0)=>line([...arc(b,r,-PI/2,PI/2,cu,cv),...arc(a,r,PI/2,-PI/2,cu,cv)],1);
const flutes=(a,b,r,n,s=-PI/2)=>seq(n,i=>{const t=s+PI*(i+.5)/n;return line([P(a,r*cos(t),r*sin(t)),P(b,r*cos(t),r*sin(t))])}).join('');
const drum=(a,b,r,cu=0,cv=0)=>path(side(a,b,r,cu,cv),'f')+ring(a,r,'f',cu,cv);
const spokes=(a,r,s,n)=>seq(n,i=>{const t=T*i/n;return line([P(a,r*cos(t),r*sin(t)),P(a,s*cos(t),s*sin(t))])}).join('');
const face=(a,t,pts)=>line(pts.map(([r,w])=>P(a,r*cos(t)-w*sin(t),r*sin(t)+w*cos(t))),1);
const box=(a,u,v,w,h)=>path(line([P(a,u-w,v-h),P(a,u+w,v-h),P(a,u+w,v+h),P(a,u-w,v+h)],1),'f');
const screws=seq(3,i=>.35+i*T/3);

const parts={
 screw:()=>screws.map(t=>{const u=112*cos(t),v=112*sin(t);return drum(44,52,11,u,v)+drum(0,44,5,u,v)+path(seq(9,i=>line(arc(5+i*4,5,-PI/2,PI/2,u,v))).join(''),'q')}).join(''),
 well:()=>ring(0,150,'f b')+`<clipPath id="cw"><path d="${line(arc(0,140),1)}"/></clipPath><g clip-path="url(#cw)">`+path(flutes(0,90,140,70,PI/2),'q')+ring(90,140,'f')+[118,60,54].map(r=>ring(90,r,'q')).join('')+screws.map(t=>drum(50,90,13,112*cos(t),112*sin(t))+ring(50,5,'',112*cos(t),112*sin(t))).join('')+'</g>'+ring(0,140),
 pcb:()=>drum(0,5,126).replaceAll('"f"','"f b"')+path(seq(7,i=>line(arc(0,62+i*5,.25,1.25))).join('')+seq(7,i=>line(arc(0,62+i*5,PI+.3,PI+1.3))).join('')+spokes(0,92,118,72),'q')+ring(0,26)+box(0,-10,-72,34,20)+box(-6,-10,-72,34,20)+box(0,60,30,18,18)+box(0,-76,18,13,26)+drum(-26,0,15,30,82)+drum(-26,0,15,-22,88)+screws.map(t=>ring(0,6,'f',112*cos(t),112*sin(t))).join(''),
 stator:()=>drum(0,46,104)+path(seq(11,i=>line(arc(4+i*4,104,-PI/2,PI/2))).join(''),'q')+ring(0,97,'q')+seq(12,i=>{const t=T*i/12+.13;return path(face(0,t,[[40,-7],[84,-7],[88,-22],[97,-20],[97,20],[88,22],[84,7],[40,7]]),'f')+path(seq(8,j=>line([[47+j*5,-11-j*.7],[47+j*5,11+j*.7]].map(([r,w])=>P(-5,r*cos(t)-w*sin(t),r*sin(t)+w*cos(t))))).join(''))}).join('')+ring(0,40,'f')+ring(0,27),
 rotor:()=>drum(0,62,124).replaceAll('"f"','"f b"')+path(flutes(0,62,124,64),'q')+ring(0,114)+path(spokes(0,100,112,96),'q')+ring(0,98)+seq(8,i=>{const t=T*i/8;return path(line([...arc(0,86,t+.12,t+.66),...arc(0,48,t+.62,t+.16)],1))}).join('')+ring(0,36)+drum(-14,0,17)+ring(-14,9),
 bearing:()=>drum(0,22,46)+path(seq(4,i=>line(arc(4+i*5,46,-PI/2,PI/2))).join(''),'q')+ring(0,39)+ring(0,25)+seq(10,i=>ring(0,6.4,'f',32*cos(T*i/10),32*sin(T*i/10))).join('')+ring(0,18,'f'),
 shell:()=>path(line([...arc(0,150,-PI/2,PI/2),...arc(95,150,PI/2,-PI/2)],1),'f b')+path(flutes(0,95,150,76),'q')+path(line(arc(12,150,-PI/2,PI/2))+line(arc(83,150,-PI/2,PI/2))),
 cover:()=>drum(0,26,150).replaceAll('"f"','"f b"')+path(seq(5,i=>line(arc(4+i*4.5,150,-PI/2,PI/2))).join(''),'q')+seq(9,i=>ring(0,146-i*i*.7,'q')).join('')+path(spokes(0,44,88,108),'q')+ring(0,88)+ring(0,44)+ring(-5,34,'f')+ring(-5,29,'q')
};
/* name, assembled position, exploded position, radius, middle, label */
const motorPlan=[['screw',610,1160,118,20,'Screws','last to go in'],['well',576,925,0,0],['pcb',656,750,126,2,'PCB','thermal path'],['stator',598,565,104,20,'Stator','windings'],['rotor',582,375,124,30,'Rotor','magnets'],['bearing',578,232,46,8,'Bearing','press fit'],['shell',576,925,150,46,'Base','ribbed wall'],['cover',550,62,150,10,'Cover','ABS']];
const boxPlan=[['screw',610,1090,118,20,'Screws','into bosses'],['well',560,760,0,0],['pcb',590,430,126,2,'PCB','clearance all round'],['shell',560,760,150,46,'Base','bosses and wall'],['cover',534,110,150,10,'Cover','sealed joint']];
function stack(svg,plan,pull){
 let W=0,run=0;
 const build=()=>{
  tall=svg.clientWidth<600;
  const w=svg.clientWidth||1240,f=(tall?560:1240)/w*15;
  svg.setAttribute('viewBox',tall?'-160 0 560 1240':'0 -160 1240 '+Math.round(326+1240/w*50));
  svg.innerHTML=path(tall?'M0 0V1240':'M0 0H1240','q" stroke-dasharray="18 4 3 4')+plan.map(([k,,,r,m,n,d])=>`<g class="p-${k}" data-k="${k}">`+(n?`<g class="lab">${path(tall?`M${r+6} ${m*C}H196`:`M${m*C} ${r+4}V${160+f*2.3}`)}<text font-size="${f}" ${tall?`x="204" y="${m*C+f*.3}"`:`x="${m*C+f*.5}" y="${160+f}"`}><tspan class="n">${n}</tspan><tspan x="${tall?204:m*C+f*.5}" dy="${f*1.25}">${d}</tspan></text></g>`:'')+parts[k]()+'</g>').join('');
  pose();
 };
 const pose=()=>{
  const e=pull?pull.value/100:1;
  for(const [k,a,b] of plan){const d=(a+(b-a)*e)*C;svg.querySelector(`[data-k=${k}]`).setAttribute('transform',tall?`translate(0 ${d})`:`translate(${d} 0)`)}
  for(const l of svg.querySelectorAll('.lab'))l.style.opacity=max(0,e*4-3);
 };
 const ro=new ResizeObserver(()=>{if(svg.clientWidth!==W){W=svg.clientWidth;build()}});build();ro.observe(svg);
 if(!pull)return;
 pull.addEventListener('input',()=>{run=0;pose()});
 if(still||document.hidden)return;
 let t0;run=1;pull.value=0;pose();
 const tick=t=>{if(!run)return;t0??=t+350;const x=min(1,max(0,(t-t0)/1700));pull.value=100*(1-(1-x)**4);pose();if(x<1)requestAnimationFrame(tick)};
 requestAnimationFrame(tick);
}

/* One line per printed layer */
const vase=(svg,n)=>svg.innerHTML=seq(n+1,i=>{const z=i/n,R=104+44*sin(z*4.6+.5)-14*z,p=(q=1)=>line(seq(121,j=>{const t=T*j/120,r=q*R*(1+.09*cos(7*t+z*3.2));return[r*cos(t),r*sin(t)*.3-z*350]}),1);return path(p(),'f')+(i===n?path(p(.9)):'')}).join('');

const bow=x=>84-46*sin(PI*(x-10)/340);
const circle=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`;
const figs={
 motor:s=>stack(s,motorPlan,$('pull')),
 box:s=>stack(s,boxPlan,$('pull')),
 warp:s=>s.innerHTML=path(line([...seq(69,i=>[10+i*5,bow(10+i*5)])],1),'t1')+path(seq(86,i=>{const x=10+i*4;return `M${x} 84V${bow(x).toFixed(1)}`}).join(''),'q')+path('M10 84H350','b')+path(line(seq(69,i=>[10+i*5,bow(10+i*5)])),'b')+path('M10 98V150H350V98M10 98H44V112H28M350 98H316V112H332','b')+path('M10 150H350V162H10Z'+seq(43,i=>`M${10+i*8} 162l4 -12`).join(''),'q'),
 emi:s=>s.innerHTML=path(circle(112,84,82),'t2')+path(circle(244,84,82),'t3')+path(seq(12,i=>circle(112,84,16+i*6)).join(''),'q')+path(seq(10,i=>circle(244,84,28+i*6)).join(''),'q')+path(circle(112,84,16)+'M108 84h8M112 80v8','f b')+path('M228 68h32v32h-32ZM220 74h8M220 84h8M220 94h8M260 74h8M260 84h8M260 94h8','f b'),
 supply:s=>s.innerHTML=path('M10 14H350V154H10Z','t4')+path(seq(15,i=>{const y=14+i*10;return i===7?'':`M10 ${y}H350`}).join(''),'q')+path('M10 84H128M128 77v14M10 134H150C200 134 190 84 240 84H350','b')+path('M136 84H232','" stroke-dasharray="3 5'),
 vase:s=>{for(const r of document.querySelectorAll('[name=mat]'))r.addEventListener('change',()=>vase(s,+r.value));vase(s,+document.querySelector('[name=mat]:checked').value)},
 /* 40 working hours, 10 to 15 of them used */
 week:s=>s.innerHTML=path('M20 30H440V230H20Z','t2')+path(seq(41,i=>`M${20+i*28} ${i%8?200:180}V230`).join(''),'q')+path(seq(11,i=>`M${20+i*28} 30V230`).join(''),'b')+path(seq(5,i=>`M${328+i*28} 30V230`).join(''))+path('M20 230H1140','b')+['Monday','Tuesday','Wednesday','Thursday','Friday'].map((d,i)=>text(24+i*224,262,d)).join(''),
 /* Section through a molded wall with rib and boss */
 section:s=>{const hatch=seq(190,i=>`M${-200+i*8} 330l260 -260`).join(''),w='M20 330V290H300L312 150H332L344 290H640V130H672V262H708V130H740V290H1120V330Z';s.innerHTML=`<clipPath id="cs"><path d="${w}"/></clipPath>`+path(w,'t3')+`<g clip-path="url(#cs)">${path(hatch,'q')}</g>`+path(w,'b')+path('M312 150V60M344 150V60M300 78H312M344 78H356M900 270V200M900 350V400M640 130V60M740 130V60M640 78H740M390 180L340 220')+text(370,84,'Rib about half the wall')+text(396,186,'Draft on vertical faces')+text(756,84,'Boss cored out, not solid')+text(914,392,'Even wall thickness')},
 /* Folded bracket: the same profile, stepped back many times */
 bracket:s=>{const p=[[60,120],[60,300],[560,300],[560,180],[960,180],[960,80]],at=(j,i)=>[p[j][0]+i*3,p[j][1]-i*5],face=j=>path(line([at(j,0),at(j+1,0),at(j+1,48),at(j,48)],1),['t1','t2','t1','t4','t1'][j])+path(seq(49,i=>line([at(j,i),at(j+1,i)])).join(''),'q')+path(line([at(j,0),at(j+1,0),at(j+1,48),at(j,48)],1),'b');s.innerHTML=seq(5,face).join('')+text(60,340,'One flat blank, four bends')},
 /* Part count before and after */
 merge:s=>{tall=false;const row=(x,n,l,g,c)=>seq(n,i=>n-1-i).map(i=>`<g class="${c[i%c.length]}" transform="translate(${x+i*g} 165)">${drum(0,l,118-(i%3)*14)}${ring(0,60)}${path(flutes(0,l,118-(i%3)*14,40),'q')}</g>`).join('');s.innerHTML=path('M0 165H1160','q" stroke-dasharray="18 4 3 4')+row(50,8,18,72,['c1','c2','c3','c4','c5'])+row(780,3,60,125,['c3','c5','c1'])+text(10,330,'Before: eight parts to buy, stock and fit')+text(740,330,'After: three')}
};
for(const s of document.querySelectorAll('svg[data-fig]'))figs[s.dataset.fig](s);

/* Career rulers: one line per month since January 2015 */
for(const s of document.querySelectorAll('.ruler')){
 const a=+s.dataset.a,b=+s.dataset.b;
 s.setAttribute('viewBox','0 0 1440 34');s.setAttribute('preserveAspectRatio','none');
 s.innerHTML=path(`M${a*10} 0H${b*10}V34H${a*10}Z`,'t2')+path(seq(145,i=>i>=a&&i<=b?'':`M${i*10} 34v${i%12?-5:-11}`).join(''),'q')+path(seq(b-a+1,i=>`M${(a+i)*10} 34V0`).join(''),'b');
}
$('menu').addEventListener('click',e=>{if(e.target.closest('a'))$('menu').open=false});
$('yr').textContent=new Date().getFullYear();
}
