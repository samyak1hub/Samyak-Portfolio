const q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)];
const projects=[
['Urban mobility','UrbanTwin AI','I built a 3D digital twin of Nagpur using OpenStreetMap and MapLibre GL. The map lets users replay simulated traffic and examine congestion road by road.','The current Random Forest API candidate forecasts congestion five minutes ahead using SUMO data; low-score night predictions use a persistence fallback.','React · FastAPI · SUMO · Random Forest'],
['Financial analytics','StockPredictAI','I built and deployed a financial analytics app covering 12 stocks across 15 modules. It brings stock forecasts, news sentiment and portfolio tracking into one place.','Users can also analyze risk and set price alerts.','Forecasting · NLP · Risk analysis'],
['Social impact','HaqBol','I developed a web app where daily-wage workers can log wages and communicate workplace concerns.','I also resolved build and startup issues that prevented the app from running reliably.','Web development · Wage tracking']];
const skills=[['Python','Data processing, model development and practical backend applications.','Used in: UrbanTwin AI'],['Machine learning','Training and evaluating data-driven models for real-world prediction tasks.','Used in: UrbanTwin AI · StockPredictAI'],['JavaScript','Interactive browser interfaces and web application development.','Used in: portfolio & web interfaces'],['SQL','Querying, structuring and managing application data.','Focus: database fundamentals'],['React','Component-driven user interfaces for complex interactive applications.','Used in: UrbanTwin AI'],['FastAPI','Python APIs connecting model predictions with application interfaces.','Used in: UrbanTwin AI']];
const dialog=q('#project-dialog');let currentProject=0, caseAnim=0;let lenis=null,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
function updateMotion(){document.body.classList.toggle('paused',paused);q('#motion').textContent=paused?'Play motion':'Pause motion';q('#motion').setAttribute('aria-pressed',String(paused));if(paused){lenis?.destroy();lenis=null;}else if(!lenis&&window.Lenis){lenis=new Lenis({autoRaf:true,smoothWheel:true,syncTouch:false});}}
updateMotion();q('#motion').onclick=()=>{paused=!paused;updateMotion()};
qa('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{const target=q(a.getAttribute('href'));if(!target)return;e.preventDefault();if(lenis)lenis.scrollTo(target,{offset:-85,duration:1.3});else target.scrollIntoView({behavior:paused?'instant':'smooth'});history.replaceState(null,'',a.getAttribute('href'));}));
const activeObserver=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting){qa('.topbar nav a').forEach(a=>a.removeAttribute('aria-current'));const a=q('.topbar nav a[href="#'+e.target.id+'"]');a?.setAttribute('aria-current','page');}})},{rootMargin:'-24% 0px -50% 0px'});qa('main section[id],#home').forEach(s=>activeObserver.observe(s));
const revealObserver=new IntersectionObserver(entries=>entries.forEach(e=>{if(!e.isIntersecting)return;revealObserver.unobserve(e.target);if(!paused)gsap.fromTo(e.target,{y:36,opacity:.25},{y:0,opacity:1,duration:.8,ease:'power3.out',clearProps:'transform,opacity'})}),{threshold:.12});qa('.reveal').forEach(el=>revealObserver.observe(el));
if(!paused)gsap.fromTo('.hero-copy > *',{y:28,opacity:0},{y:0,opacity:1,duration:.8,stagger:.1,ease:'power3.out',clearProps:'transform,opacity'});
qa('.project').forEach(card=>{card.addEventListener('pointermove',e=>{if(paused||e.pointerType!=='mouse')return;const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;card.style.setProperty('--spot-x',((x+.5)*100)+'%');card.style.setProperty('--spot-y',((y+.5)*100)+'%');gsap.to(card,{rotationY:x*10,rotationX:-y*9,duration:.3,transformPerspective:900})});card.addEventListener('pointerleave',()=>gsap.to(card,{rotationX:0,rotationY:0,duration:.45,clearProps:'transform'}))});
let previousFocus;
function renderProject(i){
 currentProject=(i+projects.length)%projects.length;const [category,title,desc,detail,tech]=projects[currentProject];
 dialog.style.setProperty('--dialog-pos',[0,50,100][currentProject]+'%');
 const article=dialog.querySelector('article');
 const field=(tag,value,style='')=>{const el=document.createElement(tag);el.className=style;el.textContent=value;return el;};
 const preview=field('div','','case-preview');preview.id='case-preview';
 article.replaceChildren(field('p',category,'eyebrow'),field('h3',title),field('p',desc),field('p',detail),preview,field('p',tech,'eyebrow'));
 q('#case-count').textContent=(currentProject+1)+' / '+projects.length;
 renderCasePreview(currentProject);
 if(!paused)gsap.fromTo(dialog.querySelector('article'),{opacity:.25,y:16},{opacity:1,y:0,duration:.34,clearProps:'transform,opacity'});
}
qa('[data-project]').forEach(b=>b.onclick=()=>{previousFocus=b;dialog.showModal();lenis?.stop();renderProject(+b.dataset.project);if(!paused)gsap.fromTo(dialog,{opacity:0,scale:.86,y:36,rotateX:12},{opacity:1,scale:1,y:0,rotateX:0,duration:.55,ease:'power3.out',clearProps:'transform,opacity'});});
q('#prev-project').onclick=()=>renderProject(currentProject-1);q('#next-project').onclick=()=>renderProject(currentProject+1);
function renderCasePreview(i){
 cancelAnimationFrame(caseAnim);let panel=q('#case-preview');
 if(i===2){panel.innerHTML='<div class="demo-header">Wage tracker <small>Illustrative demo records</small></div><div class="demo-balance"><small>Weekly earnings</small><strong>₹2,400</strong></div>'+['Monday','Tuesday','Wednesday'].map(day=>'<div class="demo-entry"><span>'+day+' · Site work</span><b>₹800</b></div>').join('');return;}
 panel.innerHTML='<div class="demo-header">'+(i===0?'Traffic simulation':'Market overview')+'<small>Illustrative simulation · not live data</small></div><canvas aria-label="'+(i===0?'Simulated road network with moving traffic':'Illustrative stock trend')+'" role="img"></canvas>';
 let c=panel.querySelector('canvas'),cx=c.getContext('2d'),W=640,H=230;c.width=W;c.height=H;
 function road(pts,color,width){cx.beginPath();pts.forEach(([x,y],j)=>j?cx.lineTo(x,y):cx.moveTo(x,y));cx.strokeStyle=color;cx.lineWidth=width;cx.stroke();}
 const route=Array.from({length:9},(_,j)=>[j*78+8,190-j*19+Math.sin(j)*26]);
 const route2=Array.from({length:8},(_,j)=>[j*83+25,55+j*15+Math.cos(j)*32]);
 function draw(t){cx.fillStyle='#180f0c';cx.fillRect(0,0,W,H);
 if(i===0){for(let x=-140;x<W+140;x+=34)road([[x,-10],[x+95,H+10]],'#70452b70',2);for(let y=-90;y<H+100;y+=30)road([[-30,y],[W+30,y+85]],'#70452b70',2);
 [route,route2].forEach((p,k)=>{road(p,'#392317',10);p.slice(1).forEach((v,j)=>{road([p[j],v],['#e8b57b','#d77d3c','#b6502b'][(j+k)%3],4);let f=paused?.35:((t/1300+j*.21)%1),x=p[j][0]+(v[0]-p[j][0])*f,y=p[j][1]+(v[1]-p[j][1])*f;cx.fillStyle='#ffe3b1';cx.beginPath();cx.arc(x,y,3,0,6.29);cx.fill();});});}
 else{for(let y=40;y<H;y+=45)road([[0,y],[W,y]],'#65412e66',1);let p=Array.from({length:40},(_,j)=>[10+j*16,190-j*3.9+Math.sin(j*1.7)*19+Math.cos(j*.7)*12]);let grad=cx.createLinearGradient(0,0,0,H);grad.addColorStop(0,'#de8b4e88');grad.addColorStop(1,'#de8b4e00');cx.beginPath();cx.moveTo(10,H);p.forEach(([x,y])=>cx.lineTo(x,y));cx.lineTo(p.at(-1)[0],H);cx.fillStyle=grad;cx.fill();road(p,'#f0ac71',3);}
 if(i===0&&dialog.open&&!paused)caseAnim=requestAnimationFrame(draw);}
 draw(0);
}
dialog.querySelector('.close').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});dialog.addEventListener('close',()=>{cancelAnimationFrame(caseAnim);lenis?.start();previousFocus?.focus({preventScroll:true});});
qa('.skill-node').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.skill==='0'));b.onclick=()=>{const s=skills[+b.dataset.skill];qa('.skill-node').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));q('#skill-title').textContent=s[0];q('#skill-copy').textContent=s[1];q('#skill-context').textContent=s[2];if(!paused)gsap.fromTo('.skill-detail',{opacity:.4,y:8},{opacity:1,y:0,duration:.35,clearProps:'transform,opacity'});}});
q('#copy-email').onclick=async()=>{try{await navigator.clipboard.writeText('samyakdhawale355@gmail.com');q('#copy-status').textContent='Email copied.'}catch{q('#copy-status').textContent='Email: samyakdhawale355@gmail.com'}};
const canvas=q('#embers'),ctx=canvas.getContext('2d'),hero=q('.hero');let count=innerWidth<820?32:75;
let spark=Array.from({length:count},()=>({x:Math.random(),y:Math.random(),r:.5+Math.random()*1.3,phase:Math.random()*6.28}));let W,H,visible=true;
function fit(){W=hero.clientWidth;H=hero.clientHeight;canvas.width=W;canvas.height=H;}
new ResizeObserver(fit).observe(hero);fit();new IntersectionObserver(([e])=>{visible=e.isIntersecting}).observe(hero);
function frame(t){requestAnimationFrame(frame);if(!visible||paused||document.hidden)return;ctx.clearRect(0,0,W,H);spark.forEach(s=>{s.y-=.0004*s.r;if(s.y<0)s.y=1;ctx.fillStyle='rgba(255,160,82,'+(.35+.3*Math.sin(t*.002+s.phase))+')';ctx.beginPath();ctx.ellipse(s.x*W+Math.sin(t*.0008+s.phase)*16,s.y*H,s.r*.5,s.r*1.5,.5,0,Math.PI*2);ctx.fill()})}requestAnimationFrame(frame);
const runway=q('.hero-runway');const fitRunway=()=>runway.style.setProperty('--hero-height',hero.offsetHeight+'px');new ResizeObserver(fitRunway).observe(hero);fitRunway();
const scrollStory=()=>{const travel=Math.max(1,runway.offsetHeight-hero.offsetHeight),p=Math.min(1,Math.max(0,scrollY/travel));document.documentElement.style.setProperty('--hero-scroll',p);window.dragonScroll=p;};addEventListener('scroll',scrollStory,{passive:true});scrollStory();
