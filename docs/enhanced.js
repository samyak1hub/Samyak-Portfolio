(() => {
  'use strict';
  const $ = (q, root = document) => root.querySelector(q);
  const $$ = (q, root = document) => Array.from(root.querySelectorAll(q));
  const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
  const mod = (n, m) => ((n % m) + m) % m;
  const smooth = x => { x = clamp(x); return x*x*(3-2*x); };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const make = (tag, value = '', cls = '') => { const el = document.createElement(tag); el.className = cls; el.textContent = value; return el; };

  /* Mobile menu and the supplied silent, pointer-scrubbed figure frames. */
  const nav = $('.nav'), toggle = $('.nav-toggle');
  nav?.classList.add('nav-enhanced');
  // Align initial deep links after the dynamic story and credential shelf have laid out.
  const entryHash=location.hash;
  if(entryHash){window.addEventListener('DOMContentLoaded',()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{if(location.hash!==entryHash)return;let destination;try{destination=document.getElementById(decodeURIComponent(entryHash.slice(1)));}catch{}if(destination)destination.scrollIntoView({behavior:'instant',block:'start'});})),{once:true});}
  function closeMenu(){toggle?.setAttribute('aria-expanded', 'false');toggle?.setAttribute('aria-label','Open navigation');nav?.classList.remove('nav-open');}
  toggle?.addEventListener('click', () => {
    if(toggle.getAttribute('aria-expanded') === 'true') { closeMenu(); return; }
    toggle.setAttribute('aria-expanded','true');toggle.setAttribute('aria-label','Close navigation');nav.classList.add('nav-open');
  });
  $$('#portfolio-nav a').forEach(a => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', e => {if(e.key === 'Escape' && nav?.classList.contains('nav-open')){closeMenu();toggle.focus();}});
  matchMedia('(min-width:768px)').addEventListener?.('change', closeMenu);
  const hero = $('#profile-intro'), typed = $('#profile-typed'), actions = $('.profile-actions');
  if(hero && typed && actions) {
    const phrase = typed.textContent.trim();
    const text = $('span', typed);
    let typedOnce = false, visible = false;
    if(!reduced && 'IntersectionObserver' in window) {
      actions.classList.add('is-entering'); text.textContent = phrase;
      const observer = new IntersectionObserver(entries => {
        visible = entries.some(e=>e.isIntersecting);
        if(!visible || typedOnce) return;
        typedOnce = true; hero.classList.add('profile-entered'); text.textContent = ''; typed.setAttribute('aria-label',phrase); text.setAttribute('aria-hidden','true');
        const cursor = make('span', '', 'type-cursor');cursor.setAttribute('aria-hidden','true');typed.append(cursor);
        setTimeout(()=>actions.classList.remove('is-entering'),400);
        setTimeout(()=>{let i=0;const timer=setInterval(()=>{text.textContent=phrase.slice(0,++i);if(i>=phrase.length){clearInterval(timer);cursor.remove();}},38);},600);
      }, {threshold:.18}); observer.observe(hero);
      // Never leave controls hidden if the hero is skipped via a deep link.
      setTimeout(()=>actions.classList.remove('is-entering'),12000);
    }
    const canvas=$('#reference-figure'), scrub=$('#figure-scrub'), control=$('#figure-controls');
    if(canvas && scrub && control){
      // Exact source frames, decoded as ordinary images rather than network video seeks.
      const ctx=canvas.getContext('2d',{alpha:false});
      if(ctx){
        const WIDTH=960, HEIGHT=540, FRAMES=97, PER_SHEET=16;
        const sheets=Array.from({length:Math.ceil(FRAMES/PER_SHEET)},()=>new Image());
        let current=6, target=6, lastDrawn=-1, raf=0, touchId=null;
        function draw(frame){
          const result=Math.round(clamp(frame,0,FRAMES-1));
          const sheet=sheets[Math.floor(result/PER_SHEET)];
          loadSheet(result);
          if(result===lastDrawn||!sheet.complete||!sheet.naturalWidth)return;
          const tile=result%PER_SHEET;
          ctx.drawImage(sheet,(tile%4)*WIDTH,Math.floor(tile/4)*HEIGHT,WIDTH,HEIGHT,0,0,WIDTH,HEIGHT);
          lastDrawn=result;
          canvas.classList.add('figure-ready');
          canvas.dataset.frame=String(result);
        }
        function tick(){
          raf=0;
          const diff=target-current;
          current=Math.abs(diff)<.7?target:current+diff*.36;
          draw(current);
          if(current!==target)raf=requestAnimationFrame(tick);
        }
        function go(frame,instant=false){
          target=clamp(frame,0,FRAMES-1);scrub.value=String(Math.round(target));
          if(instant||reduced){current=target;draw(current);return;}
          if(!raf)raf=requestAnimationFrame(tick);
        }
        const loadSheet = frame => {
          const i = Math.floor(frame / PER_SHEET), img = sheets[i];
          if (!img || img.datasetRequested) return;
          img.datasetRequested = true;
          img.decoding = 'async';
          img.onload = () => { draw(current); if (current !== target && !raf) raf = requestAnimationFrame(tick); };
          img.src = 'figure-frames/sheet-' + String(i).padStart(2, '0') + '.jpg';
        };
        // Load the poster frame near the hero, then request other sheets only as needed.
        const startFigure = () => loadSheet(current);
        if ('IntersectionObserver' in window) {
          const figureObserver = new IntersectionObserver(entries => {
            if (entries.some(entry => entry.isIntersecting)) { startFigure(); figureObserver.disconnect(); }
          }, { rootMargin: '300px' });
          figureObserver.observe(hero);
        } else startFigure();
        scrub.max=String(FRAMES-1);control.hidden=false;
        scrub.addEventListener('input',()=>go(Number(scrub.value),true));
        function fromPointer(e){
          const rect=hero.getBoundingClientRect();
          if(e.clientY<rect.top||e.clientY>rect.bottom||e.target?.closest?.('#figure-controls'))return;
          go((e.clientX-rect.left)/Math.max(1,rect.width)*(FRAMES-1));
        }
        // No pointer-capability query: hybrid devices and embedded browsers work too.
        window.addEventListener('pointermove',e=>{
          if(e.pointerType==='touch'&&e.pointerId!==touchId)return;
          fromPointer(e);
        },{passive:true});
        hero.addEventListener('pointerdown',e=>{
          if(e.target?.closest?.('a,button,input,#figure-controls'))return;
          if(e.pointerType==='touch'){touchId=e.pointerId;fromPointer(e);}
        },{passive:true});
        const endTouch=e=>{if(e.pointerId===touchId)touchId=null;};
        window.addEventListener('pointerup',endTouch,{passive:true});
        window.addEventListener('pointercancel',endTouch,{passive:true});
      }
    }
    const copyBtn=$('#copy-profile-email'), status=$('#copy-profile-status'), email='founder@samyakdhawale.me';
    copyBtn?.addEventListener('click',async()=>{
      try { if(!navigator.clipboard?.writeText) throw Error('Clipboard unavailable');await navigator.clipboard.writeText(email);status.textContent='Email copied.'; }
      catch { status.textContent='Copy unavailable. Opening your email app.';location.href='mailto:'+email; }
    });
  }

  /* Portfolio certification shelf. All titles and dates are existing public records. */
  const records = [
    {issuer:'Cisco Networking Academy',title:'Introduction to Data Science',when:'May 2025',group:0,mark:'DS',topic:'Data science foundations',bg:'#243c44',ink:'#f2e6cc'},
    {issuer:'AMD AI Academy',title:'ROCm Certified Associate',when:'Nov 2026',group:1,mark:'AMD',topic:'ROCm and AI computing',bg:'#dfad9e',ink:'#591d16'},
    {issuer:'Oracle',title:'OCI AI Foundations Associate',verification:'https://catalog-education.oracle.com/ords/certview/sharebadge?id=86040c6c1d209e2e396600bd5a4bca774cfe7de89266f0818837b6977ae540ef',when:'Nov 2026',group:1,mark:'OCI',topic:'Cloud and AI foundations',bg:'#723e3b',ink:'#f5eadb'},
    {issuer:'Infosys Springboard',title:'Python Foundation',when:'Nov 2026',group:1,mark:'PY',topic:'Python programming foundations',bg:'#b2c1cc',ink:'#1f3b5c'},
    {issuer:'Google',title:'Google AI Essentials',verification:'https://coursera.org/verify/specialization/LT2OYE4RGPZ2',when:'Dec 2026',group:2,mark:'AI',topic:'Applied AI fundamentals',bg:'#e5d7a7',ink:'#244345'},
    {issuer:'Google',title:'Google Prompting Essentials',verification:'https://coursera.org/verify/specialization/1DI031NYRE8D',when:'Dec 2026',group:2,mark:'PE',topic:'Prompting essentials',bg:'#dbd8c7',ink:'#1f3fb0'}
  ];
  const stage=$('#cert-stage'), certSection=$('#credentials'), caption=$('#cert-current'), detail=$('#credential-detail');
  if(stage && caption && detail && certSection) {
    const total = records.length*4;
    const dots=$('#cert-dots'), dates=$$('.cert-dates button'), indicator=$('.cert-date-indicator');
    const cards=[], dotButtons=[];
    const cursor=make('div','','cert-cursor');cursor.setAttribute('aria-hidden','true');cursor.append(make('span','Open'));$('.cert-frame').append(cursor);
    let target=records.length*2+4,current=target,active=-1,H=270,ws=43,depth=170,gap=9,frame=0,last=0,hovered=-1,
        px=0,py=0,tx=0,ty=0,grab=null,lastMoved=0,restoreFocus=null,closeBusy=false,inkFrame=0,detailAnimation=null;
    const recordFor = v => records[mod(v,records.length)];
    const activeVirtual = () => mod(Math.round(target),total);
    const styleRecord = (el,r) => {el.style.setProperty('--record-bg',r.bg);el.style.setProperty('--record-ink',r.ink);};
    const detailsBody=$('.detail-body',detail);
    const copy=make('div','','detail-copy');
    while(detailsBody.firstChild)copy.append(detailsBody.firstChild);
    const poster=make('div','','cert-poster');poster.setAttribute('aria-hidden','true');
    detailsBody.append(copy,poster);
    $('#cert-close').textContent='Close';
    function fillCover(el,r) {
      el.append(make('span','Credential record','cover-kicker'), make('span',r.issuer,'record-issuer'),make('strong',r.title,'record-title'),make('span','','record-art'),make('span',r.when,'record-meta'),make('span',r.mark,'record-seal'));
    }
    for(let v=0;v<total;v++) {
      const r=recordFor(v),b=make('button','','cert-record'); b.type='button';b.dataset.virtual=String(v);
      b.setAttribute('aria-label',r.title+', '+r.issuer+', '+r.when);b.tabIndex=-1;styleRecord(b,r);
      const spine=make('span','','record-spine');spine.setAttribute('aria-hidden','true');spine.append(make('span',r.issuer,'spine-issuer'),make('strong',r.title,'spine-title'),make('span',r.when,'spine-date'));
      const front=make('span','','record-cover');front.setAttribute('aria-hidden','true');fillCover(front,r);b.append(spine,front);cards.push(b);stage.append(b);

    }
    records.forEach((r,i)=>{const dot=make('button');dot.type='button';dot.setAttribute('aria-label','Select '+r.title);dot.addEventListener('click',()=>setNearest(i,records.length));dots.append(dot);dotButtons.push(dot);});
    // The cuboid uses a zero-size transform origin. Projected face bounds make
    // pointer/touch interaction reliable even when browsers hit-test its parent.
    function faceHit(x,y){
      const inside=r=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;
      const a=cards[mod(Math.round(current),total)];
      if(a&&inside($('.record-cover',a).getBoundingClientRect()))return {card:a,cover:true};
      let best=null,dist=Infinity;
      for(const card of cards){
        if(card.style.visibility==='hidden'||card===a)continue;
        const r=$('.record-spine',card).getBoundingClientRect();
        if(inside(r)){const d=Math.abs(x-(r.left+r.right)/2);if(d<dist){dist=d;best=card;}}
      }
      return best?{card:best,cover:false}:null;
    }
    stage.addEventListener('click',e=>{
      if(performance.now()-lastMoved<340)return;
      const hit=faceHit(e.clientX,e.clientY);if(!hit)return;
      const v=Number(hit.card.dataset.virtual);
      if(hit.cover&&v===activeVirtual()&&Math.abs(current-target)<.25)openDetail(mod(v,records.length),hit.card);
      else setNearest(v,total);
    });
    function measure(){
      H=clamp(stage.clientHeight*.74,185,330);if(stage.clientWidth<360)H=Math.min(H,205);
      ws=H*.185;depth=H*.66;gap=H*.032;
      stage.style.setProperty('--shelf-h',H+'px');stage.style.setProperty('--shelf-spine',ws+'px');stage.style.setProperty('--shelf-depth',depth+'px');
      render();dateIndicator();
    }
    function dateIndicator(){
      const button=dates[records[mod(Math.round(current),records.length)].group];
      if(button && indicator){indicator.style.width=button.offsetWidth+'px';indicator.style.transform='translateX('+button.offsetLeft+'px)';}
    }
    const lifts=new Float32Array(total);
    function render(){
      const half=stage.clientWidth/2;
      cards.forEach((b,v)=>{
        const r=mod(v-current+total/2,total)-total/2,a=Math.abs(r);
        const B=a<1?(r+Math.sin(Math.PI*r)/Math.PI)/2:Math.sign(r)*.5;
        const x=r*(ws+gap)+(depth-ws+1.6*gap)*B;
        const lift=hovered===v && a>.55?1:0;
        lifts[v]+= (lift-lifts[v])*.23;
        if(Math.abs(x)>half+depth*1.5){b.style.visibility='hidden';b.tabIndex=-1;b.setAttribute('aria-hidden','true');return;}
        const o=smooth(1-a),actual=v===mod(Math.round(current),total);
        const ry=-90*o+px*o,rx=py*o,rz=-4.5*o,y=-o*H*.025-lifts[v]*H*.045,z=o*H*.2;
        b.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,'+z.toFixed(2)+'px) rotateZ('+rz+'deg) rotateX('+rx.toFixed(2)+'deg) rotateY('+ry.toFixed(2)+'deg)';
        b.style.zIndex=String(100-Math.round(a*4));b.style.setProperty('--spine-shade',(o*.52).toFixed(2));b.style.setProperty('--cover-shade',((1-o)*.45).toFixed(2));b.style.visibility='visible';
        if(actual)b.removeAttribute('aria-hidden');else b.setAttribute('aria-hidden','true');b.setAttribute('aria-current',String(actual));b.tabIndex=actual?0:-1;
      });
    }
    let captionAnimation=null;
    function setCaption(i,dir=1){
      if(i===active)return;active=i;const r=records[i];
      captionAnimation?.cancel();caption.replaceChildren(make('h3',r.title),make('p',r.issuer+' · '+r.when));
      if(!reduced&&caption.animate)captionAnimation=caption.animate([{transform:'translateY('+(Math.sign(dir||1)*85)+'%)',clipPath:'inset(100% 0 0)'},{transform:'translateY(0)',clipPath:'inset(0)'}],{duration:440,easing:'cubic-bezier(.2,.8,.2,1)'});
      dates.forEach((d,j)=>d.setAttribute('aria-current',String(j===r.group)));
      dotButtons.forEach((d,j)=>d.setAttribute('aria-current',String(j===active)));
      dateIndicator();$('#cert-live').textContent=r.title+', '+r.issuer+', '+r.when;
    }
    function tick(now){
      const dt=Math.min(50,last?now-last:16);last=now;
      const old=current;
      current+=(target-current)*(1-Math.exp(-dt/(grab?.moved?60:170)));
      px+=(tx-px)*(1-Math.exp(-dt/90));py+=(ty-py)*(1-Math.exp(-dt/90));
      setCaption(mod(Math.round(current),records.length),current-old);render();
      const lifting=cards.some((_,i)=>Math.abs((hovered===i&&Math.abs(mod(i-current+total/2,total)-total/2)>.55?1:0)-lifts[i])>.012);
      if(Math.abs(current-target)>.004 || Math.abs(px-tx)+Math.abs(py-ty)>.03 || lifting)frame=requestAnimationFrame(tick);
      else{current=target;render();frame=0;last=0;}
    }
    function run(){ if(reduced){current=target;px=py=0;setCaption(mod(Math.round(current),records.length));render();return;}if(!frame)frame=requestAnimationFrame(tick); }
    function setNearest(i,n){const base=Math.round(target),here=mod(base,n);let d=mod(i-here,n);if(d>n/2)d-=n;target=base+d;run();}
    function step(d){target=Math.round(target)+d;run();}
    $('#cert-prev').addEventListener('click',()=>step(-1));$('#cert-next').addEventListener('click',()=>step(1));
    dates.forEach((b,i)=>b.addEventListener('click',()=>{const idx=records.findIndex(r=>r.group===i);if(idx>=0)setNearest(idx,records.length);}));
    stage.addEventListener('pointerdown',e=>{if(e.button!==0)return;grab={id:e.pointerId,x:e.clientX,y:e.clientY,start:target,moved:false};});
    stage.addEventListener('pointermove',e=>{
      if(fine && e.pointerType==='mouse'){const r=stage.getBoundingClientRect();const bounds=$('.cert-frame').getBoundingClientRect();cursor.style.left=(e.clientX-bounds.left)+'px';cursor.style.top=(e.clientY-bounds.top)+'px';cursor.classList.add('on-shelf');const hit=faceHit(e.clientX,e.clientY);hovered=hit?Number(hit.card.dataset.virtual):-1;cursor.classList.toggle('on-cover',!!hit?.cover);tx=clamp((e.clientX-r.left-r.width/2)/(depth*.7),-1,1)*8;ty=clamp((r.top+r.height/2-e.clientY)/(H*.6),-1,1)*5;run();}
      if(!grab||grab.id!==e.pointerId)return;const dx=e.clientX-grab.x,dy=e.clientY-grab.y;
      if(!grab.moved && Math.abs(dx)>7 && Math.abs(dx)>Math.abs(dy)){grab.moved=true;stage.setPointerCapture(e.pointerId);}
      if(grab.moved){target=grab.start-dx/(ws+gap);lastMoved=performance.now();run();}
    },{passive:true});
    function release(e){if(!grab||e.pointerId!==grab.id)return;if(grab.moved){target=Math.round(target);lastMoved=performance.now();run();}grab=null;}
    ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>stage.addEventListener(ev,release));
    stage.addEventListener('pointerleave',()=>{tx=ty=0;hovered=-1;cursor.classList.remove('on-shelf','on-cover');run()});
    stage.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)>Math.abs(e.deltaY)*1.1){e.preventDefault();if(performance.now()-lastMoved>130){step(e.deltaX>0?1:-1);lastMoved=performance.now();}}},{passive:false});
    stage.addEventListener('keydown',e=>{
      if(['ArrowRight','ArrowLeft','Home','End'].includes(e.key)){e.preventDefault();if(e.key==='Home'||e.key==='End')setNearest(e.key==='Home'?0:records.length-1,records.length);else step(e.key==='ArrowRight'?1:-1);cards[activeVirtual()].focus({preventScroll:true});}
      else if(e.key==='Enter'||e.key===' '){e.preventDefault();openDetail(mod(Math.round(target),records.length),cards[activeVirtual()]);}
    });
    function clipFrom(card){
      const r=$('.record-cover',card||cards[activeVirtual()])?.getBoundingClientRect();
      if(!r)return 'inset(43% 40% 43% 40% round 3px)';
      return 'inset('+Math.max(0,r.top)+'px '+Math.max(0,innerWidth-r.right)+'px '+Math.max(0,innerHeight-r.bottom)+'px '+Math.max(0,r.left)+'px round 3px)';
    }
    function openDetail(i,card){
      if(detail.open||closeBusy)return;const r=records[i];restoreFocus=document.activeElement;if(Math.abs(current-target)>.06){current=target;setCaption(mod(Math.round(current),records.length));render();}const from=clipFrom(card);
      $('#cert-detail-issuer').textContent=r.issuer;$('#cert-detail-title').textContent=r.title;$('#cert-detail-date').textContent=r.when;$('#cert-detail-topic').textContent=r.topic;
      const verification=$('#cert-verification'); verification.hidden=!r.verification; if(r.verification) verification.href=r.verification; else verification.removeAttribute('href');
      poster.replaceChildren(make('span','Portfolio credential','poster-label'),make('span',r.issuer,'poster-issuer'),make('strong',r.title,'poster-title'),make('div','','poster-art'),make('span',r.when+' · '+r.mark,'poster-date'));styleRecord(poster,r);
      detail.getAnimations?.().forEach(a=>a.cancel());detail.showModal();$('#cert-close').focus({preventScroll:true});
      if(reduced||!detail.animate){poster.style.setProperty('--ink-radius','1200px');return;}
      detailAnimation=detail.animate([{clipPath:from,transform:'rotate(-4.5deg)'},{clipPath:'inset(0px round 0px)',transform:'rotate(0deg)'}],{duration:900,easing:'cubic-bezier(.76,0,.18,1)',fill:'both'});
      const lines=Array.from(copy.children);lines.forEach((line,j)=>line.animate([{transform:'translateY(25px)',clipPath:'inset(100% 0 0)'},{transform:'translateY(0px)',clipPath:'inset(0)'}],{duration:680,delay:510+j*65,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'}));
      const begin=performance.now()+420;poster.style.setProperty('--ink-radius','0px');
      function ink(now){if(!detail.open||closeBusy)return;const p=clamp((now-begin)/1150);const radius=(1-Math.pow(1-p,3))*Math.max(poster.offsetWidth,poster.offsetHeight)*1.1;poster.style.setProperty('--ink-radius',radius+'px');if(p<1)inkFrame=requestAnimationFrame(ink);}
      inkFrame=requestAnimationFrame(ink);
    }
    function closeDetail(){
      if(!detail.open||closeBusy)return;closeBusy=true;cancelAnimationFrame(inkFrame);detailAnimation?.cancel();
      if(reduced||!detail.animate){detail.close();return;}
      detailAnimation=detail.animate([{clipPath:'inset(0px round 0px)',transform:'rotate(0deg)'},{clipPath:clipFrom(cards[activeVirtual()]),transform:'rotate(-4.5deg)'}],{duration:600,easing:'cubic-bezier(.76,0,.18,1)',fill:'both'});
      detailAnimation.onfinish=()=>detail.close();
    }
    $('#cert-close').addEventListener('click',closeDetail);detail.addEventListener('cancel',e=>{e.preventDefault();closeDetail();});
    detail.addEventListener('close',()=>{closeBusy=false;cancelAnimationFrame(inkFrame);detail.getAnimations?.({subtree:true}).forEach(a=>a.cancel());if(restoreFocus?.isConnected)restoreFocus.focus({preventScroll:true});});
    $('#open-cert').addEventListener('click',()=>openDetail(mod(Math.round(target),records.length),cards[activeVirtual()]));
    certSection.classList.add('cert-ready');setCaption(mod(current,records.length));measure();
    if('ResizeObserver' in window)new ResizeObserver(measure).observe(stage);else window.addEventListener('resize',measure);
  }

  /* A scroll-driven, original golden-fibre WebGL2 narrative. */
  const story=$('#process'), canvas=$('#fibre-canvas');
  if(!story||!canvas)return;
  const storyStage=$('.fibre-stage',story), panels=$$('[data-fibre-panel]',story), chapterButtons=$$('[data-story]',story);
  if(reduced || !('IntersectionObserver' in window))return;
  let gl=null;try{gl=canvas.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:false,powerPreference:'low-power'});}catch{}
  let program=null, locations=null;
  const vs=`#version 300 es
precision highp float;
uniform float uP,uTime,uPortrait,uDots,uDpr;
out vec3 col;out float alpha;
const float PI=3.14159265;
float rand(float x){return fract(sin(x*127.1+311.7)*43758.5453123);}
vec2 shape(int mode,float t,float q,float phase,float time){
 float portrait=uPortrait;float cx=mix(.68,.53,portrait), cy=mix(.49,.30,portrait);
 float wave=sin(t*9.+phase+time*.72)*.044*sin(t*PI);float a=(q-.5)*2.;
 if(mode==0){
   float k=pow(t,.88);return vec2(1.02-k*.61,cy+a*pow(t,1.65)*.65+wave+.045*t*t);
 }
 if(mode==1){
   float k=pow(t,.8);return vec2(1.06-k*.50+sin(phase+t*5.)*.026*t,cy+a*pow(t,1.2)*.79+wave*2.);
 }
 if(mode==2){
   float z=max(0.,(t-.24)/.76);return vec2(1.05-t*.65,cy+a*pow(z,1.35)*.64+.105*z*z+wave*z*1.5);
 }
 if(mode==3){
   float width=.02+.29*sin(t*PI)*sin(t*PI);float phi=phase+t*5.+time*.17;
   return vec2(.97-.75*t+cos(phi)*width*.24,cy+sin(phi)*width+wave*.4);
 }
 if(mode==4){
   float phi=phase+t*2.75;float radius=mix(.10,.26,abs(cos(t*PI)));float shadow=sin(phi);
   return vec2(cx+cos(phi)*radius*mix(1.,.7,portrait),cy+(t-.5)*.73+shadow*radius*.30);
 }
 if(mode==5){
   float a2=t*PI*2.25-.65;float rad=sin(t*PI)*.30+.055;float band=(q-.5)*.08;
   return vec2(cx-.08+cos(a2)*rad+(.5-t)*.36+band*cos(a2),cy+sin(a2)*(rad*.87+band));
 }
 float angle=phase+sin(t*2.2+q*6.)*.30;float r=mix(.025,.48,t)*mix(.75,1.12,q);
 return vec2(cx+cos(angle)*r*mix(.85,.68,portrait),cy+sin(angle)*r*.7+wave*.22);
}
void main(){
 float idx=float(gl_InstanceID);float q=rand(idx+1.),phase=rand(idx+6.)*PI*2.;
 float t=float(gl_VertexID)/63.;
 if(uDots>0.5)t=.72+rand(idx+9.)*.27;
 float p=uP*6.;int mode=int(min(floor(p),5.));float mixv=smoothstep(0.,1.,fract(p));if(uP>=.9999){mode=5;mixv=1.;}
 vec2 xy=mix(shape(mode,t,q,phase,uTime),shape(mode+1,t,q,phase,uTime),mixv);
 gl_Position=vec4(xy.x*2.-1.,1.-xy.y*2.,0.,1.);
 float hot=pow(rand(idx+2.),2.);col=mix(vec3(.70,.31,.09),vec3(1.,.85,.56),.55+hot*.45);
 alpha=(.24+hot*.36)*(.64+.36*sin(t*3.14159));
 if(uDots>.5){gl_PointSize=(3.0+hot*10.)*uDpr;alpha=.38+hot*.38;col=mix(col,vec3(1.,.91,.66),.5);}
}`;
  const fs=`#version 300 es
precision mediump float;
in vec3 col;in float alpha;
uniform float uDots;
out vec4 outColor;
void main(){float a=alpha;if(uDots>.5){vec2 d=gl_PointCoord*2.-1.;a*=exp(-dot(d,d)*5.);if(dot(d,d)>1.)discard;}outColor=vec4(col,a);}`;
  function setupGL(){
    if(!gl)return false;
    function shader(type,source){const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){gl.deleteShader(sh);return null;}return sh;}
    const v=shader(gl.VERTEX_SHADER,vs),f=shader(gl.FRAGMENT_SHADER,fs);if(!v||!f)return false;
    program=gl.createProgram();gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);gl.deleteShader(v);gl.deleteShader(f);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))return false;
    locations={};['uP','uTime','uPortrait','uDots','uDpr'].forEach(k=>locations[k]=gl.getUniformLocation(program,k));
    gl.useProgram(program);const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);return true;
  }
  let useGL=setupGL(),ctx=null;
  if(!gl)try{ctx=canvas.getContext('2d');}catch{}
  canvas.classList.toggle('fibre-failed',!useGL&&!ctx);canvas.dataset.renderer=useGL?'webgl2':ctx?'canvas2d':'static';
  let running=false, storyVisible=false, live=false, activePanel=-1, raf=0,last=0,p=0,desired=0,dpr=1,portrait=false,w=0,h=0;
  const panelStarts=[0,.23,.52,.80], stageStops=[0,.29,.59,.97];
  function size(){
    const r=storyStage.getBoundingClientRect();w=Math.max(1,r.width);h=Math.max(1,r.height);dpr=Math.min(devicePixelRatio||1,1.4);portrait=w<760;
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
    if(useGL)gl.viewport(0,0,canvas.width,canvas.height);
  }
  function setPanel(i){
    if(i===activePanel)return;activePanel=i;
    panels.forEach((panel,j)=>{panel.hidden=j!==i;});chapterButtons.forEach((button,j)=>{if(i===j)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');});
    storyStage.classList.toggle('has-dashboard',i===3);
  }
  function configure(){
    const should=innerHeight>=560 && !(innerWidth>innerHeight&&innerHeight<=640);
    live=should;story.classList.toggle('story-live',live);
    if(!live){panels.forEach(el=>el.hidden=false);activePanel=-1;}size();if(live)setPanel(Math.max(0,activePanel));if(storyVisible&&live)start();
  }
  function updateProgress(){
    if(!live)return;const r=story.getBoundingClientRect(),offset=parseFloat(getComputedStyle(storyStage).top)||74;
    desired=clamp((offset-r.top)/Math.max(1,story.offsetHeight-storyStage.offsetHeight));
  }
  // Canvas fallback evaluates the same seven morph targets as the GPU path.
  // This preserves a continuous reversible story on devices without WebGL2.
  function drawFallback(time){
    if(!ctx)return;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#0e0904';ctx.fillRect(0,0,w,h);
    ctx.globalCompositeOperation='lighter';ctx.lineWidth=1.25;
    const pi=Math.PI,cx=portrait?.53:.68,cy=portrait?.30:.49,raw=p*6,mode=Math.min(5,Math.floor(raw)),mixv=p>=.9999?1:smooth(raw-mode);
    const random=i=>{const v=Math.sin(i*127.1+311.7)*43758.5453123;return v-Math.floor(v);};
    function path(m,z,q,ph){
      const wave=Math.sin(z*9+ph+time*.72)*.044*Math.sin(z*pi),a=(q-.5)*2;
      if(m===0)return [1.02-Math.pow(z,.88)*.61,cy+a*Math.pow(z,1.65)*.65+wave+.045*z*z];
      if(m===1)return [1.06-Math.pow(z,.8)*.50+Math.sin(ph+z*5)*.026*z,cy+a*Math.pow(z,1.2)*.79+wave*2];
      if(m===2){const b=Math.max(0,(z-.24)/.76);return [1.05-z*.65,cy+a*Math.pow(b,1.35)*.64+.105*b*b+wave*b*1.5];}
      if(m===3){const width=.02+.29*Math.pow(Math.sin(z*pi),2),theta=ph+z*5+time*.17;return [.97-.75*z+Math.cos(theta)*width*.24,cy+Math.sin(theta)*width+wave*.4];}
      if(m===4){const theta=ph+z*2.75,r=.10+.16*Math.abs(Math.cos(z*pi));return [cx+Math.cos(theta)*r*(portrait?.7:1),cy+(z-.5)*.73+Math.sin(theta)*r*.30];}
      if(m===5){const theta=z*pi*2.25-.65,r=Math.sin(z*pi)*.30+.055,b=(q-.5)*.08;return [cx-.08+Math.cos(theta)*r+(.5-z)*.36+b*Math.cos(theta),cy+Math.sin(theta)*(r*.87+b)];}
      const theta=ph+Math.sin(z*2.2+q*6)*.30,r=(.025+.455*z)*(.75+.37*q);return [cx+Math.cos(theta)*r*(portrait?.68:.85),cy+Math.sin(theta)*r*.7+wave*.22];
    }
    const count=portrait?100:150;
    for(let i=0;i<count;i++){
      const q=random(i+1),ph=random(i+6)*2*pi,hot=Math.pow(random(i+2),2);
      ctx.beginPath();ctx.strokeStyle='rgba(246,192,94,'+(.13+hot*.27)+')';
      function point(z){const a=path(mode,z,q,ph),b=path(mode+1,z,q,ph);return [(a[0]+(b[0]-a[0])*mixv)*w,(a[1]+(b[1]-a[1])*mixv)*h];}
      for(let j=0;j<37;j++){const v=point(j/36);if(j===0)ctx.moveTo(v[0],v[1]);else ctx.lineTo(v[0],v[1]);}
      ctx.stroke();
      if(i%4===0){const [x,y]=point(.72+random(i+9)*.27);ctx.beginPath();ctx.arc(x,y,1.4+hot*2,0,2*pi);ctx.fillStyle='rgba(255,218,150,'+(.25+hot*.38)+')';ctx.fill();}
    }
    ctx.globalCompositeOperation='source-over';
  }
  function draw(t){
    if(useGL&&program){gl.clearColor(.055,.035,.016,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(program);
      gl.uniform1f(locations.uP,p);gl.uniform1f(locations.uTime,t);gl.uniform1f(locations.uPortrait,portrait?1:0);gl.uniform1f(locations.uDpr,dpr);
      gl.uniform1f(locations.uDots,0);gl.drawArraysInstanced(gl.LINE_STRIP,0,64,portrait?310:480);
      gl.uniform1f(locations.uDots,1);gl.drawArraysInstanced(gl.POINTS,0,1,portrait?105:180);
    }else drawFallback(t);
  }
  function stepFrame(now){
    if(!storyVisible||!live){running=false;raf=0;last=0;return;}
    const dt=Math.min(80,last?now-last:16);last=now;updateProgress();p+=(desired-p)*(1-Math.exp(-dt/105));
    let index=0;panelStarts.forEach((v,i)=>{if(p>=v)index=i});setPanel(index);draw(now*.001);
    raf=requestAnimationFrame(stepFrame);
  }
  function start(){if(running||!live)return;running=true;updateProgress();p=desired;raf=requestAnimationFrame(stepFrame);}
  chapterButtons.forEach((b,i)=>b.addEventListener('click',()=>{
    const top=story.getBoundingClientRect().top+scrollY-(parseFloat(getComputedStyle(storyStage).top)||74);
    const pos=top+stageStops[i]*Math.max(1,story.offsetHeight-storyStage.offsetHeight);window.scrollTo({top:pos,behavior:reduced?'instant':'smooth'});
  }));
  new IntersectionObserver(entries=>{storyVisible=entries.some(e=>e.isIntersecting);if(storyVisible)start();else{cancelAnimationFrame(raf);running=false;last=0;}},{threshold:0}).observe(storyStage);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();useGL=false;});
  canvas.addEventListener('webglcontextrestored',()=>{useGL=setupGL();size();});
  window.addEventListener('resize',configure,{passive:true});configure();
})();

