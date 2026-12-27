(()=>{'use strict';
const story=document.querySelector('#process.sky-story');if(!story)return;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches, clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), smooth=(a,b,x)=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k)};
const img=src=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src='sky-assets/'+src+'.webp'});
const assets=Promise.all(['sky','painting','hand','night'].map(img));
const vert='attribute vec2 pos; varying vec2 uv; void main(){uv=vec2(pos.x*.5+.5,.5-pos.y*.5);gl_Position=vec4(pos,0.,1.);}';
const frag=`precision highp float;
varying vec2 uv;
uniform sampler2D sky,under,hand;
uniform vec2 size,skySize,underSize,mouse;
uniform float time,opening,night,over;
uniform vec4 tears[18];
float rand(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),mix(rand(i+vec2(0,1)),rand(i+1.),f.x),f.y);}
float smax(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return max(a,b)+h*h*k*.25;}
vec2 cover(vec2 q,vec2 tex,float zoom){float ar=size.x/size.y,ta=tex.x/tex.y;vec2 f=ar>ta?vec2(1.,ta/ar):vec2(ar/ta,1.);return (q-.5)*f/zoom+.5;}
void main(){
 float ar=size.x/size.y;vec2 p=(uv-.5)*vec2(ar,1.);vec2 m=(mouse-.5)*vec2(ar,1.);
 vec2 q=p-vec2(0.,.03);q.x/= .86;
 float base=.235*opening-length(q)+(noise(p*7.)-.5)*.15;
 float line=p.x-(ar*(.55-opening*.45))+(noise(vec2(p.y*6.,3.))-.5)*.17+p.y*.12;
 float field=mix(base,line,night);
 for(int i=0;i<18;i++){vec4 c=tears[i];vec2 tp=(c.xy-.5)*vec2(ar,1.);float f=c.z-length(p-tp);field=smax(field,f,.045);}
 field=smax(field,.075*over-length(p-m),.045);
 field+=(noise(p*13.)-.5)*.10+(noise(p*42.)-.5)*.044+(noise(p*120.)-.5)*.012;
 vec2 drift=vec2(sin(time*.052)*.012,0.)+(mouse-.5)*.006*over;
 vec3 a=texture2D(sky,cover(uv+drift,skySize,1.06)).rgb;
 vec3 b=texture2D(under,cover(uv-(mouse-.5)*.016*over,underSize,1.10)).rgb;
 float edge=mix(.007,.023,noise(p*85.));
 float lifted=1.-.13*(1.-smoothstep(0.,.05,-field));
 vec3 paper=a*lifted;
 vec3 core=vec3(.98,.975,.96)*(0.87+.12*noise(p*300.));
 paper=mix(paper,core,smoothstep(-edge-.002,-edge+.002,field));
 vec3 inner=b*mix(.42,1.,smoothstep(0.,.075,field));
 vec3 col=mix(paper,inner,smoothstep(-.001,.002,field));
 if(night<.5){
   vec2 hp=(p-vec2(.045,.195+(1.-opening)*.05))/.50+.5;
   if(hp.x>=0.&&hp.x<=1.&&hp.y>=0.&&hp.y<=1.){
    vec4 h=texture2D(hand,hp);float alpha=h.a*smoothstep(.48,.82,opening);
    alpha*=1.-smoothstep(.63,1.,hp.x)*(1.-smoothstep(0.,.32,hp.y));
    col=mix(col,h.rgb*mix(1.,.62,smoothstep(-.015,.025,field)),alpha);
   }
 }
 col+=(rand(gl_FragCoord.xy+vec2(time*77.))-.5)*.018;
 gl_FragColor=vec4(col,1.);
}`;
function createGL(canvas,images,isNight){
 let gl;try{gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'});}catch{}if(!gl)return null;
 const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
 try{const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,vert));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,frag));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const pos=gl.getAttribLocation(p,'pos');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
 const u={};['size','skySize','underSize','mouse','time','opening','night','over','tears[0]','sky','under','hand'].forEach(k=>u[k]=gl.getUniformLocation(p,k));
 const [clouds,painting,hand,night]=images,behind=isNight?night:painting;
 [clouds,behind,hand].forEach((im,i)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);});
 gl.uniform1i(u.sky,0);gl.uniform1i(u.under,1);gl.uniform1i(u.hand,2);gl.uniform2f(u.skySize,clouds.width,clouds.height);gl.uniform2f(u.underSize,behind.width,behind.height);gl.uniform1f(u.night,isNight?1:0);
 return (w,h,t,o,m,over,points)=>{gl.viewport(0,0,w,h);gl.uniform2f(u.size,w,h);gl.uniform1f(u.time,t);gl.uniform1f(u.opening,o);gl.uniform2f(u.mouse,m.x,m.y);gl.uniform1f(u.over,over?1:0);let a=new Float32Array(72);for(let i=0;i<18;i++){const pt=points[i];if(pt){a[i*4]=pt.x;a[i*4+1]=pt.y;a[i*4+2]=pt.r;}else{a[i*4]=-5;a[i*4+1]=-5;}}gl.uniform4fv(u['tears[0]'],a);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);};
 }catch(e){console.warn('Sky tear: using canvas fallback.',e.message);return null;}
}
function create2D(canvas,images,isNight){
 const ctx=canvas.getContext('2d');if(!ctx)return null;
 const [sky,painting,hand,night]=images;
 const feather=document.createElement('canvas');feather.width=hand.width;feather.height=hand.height;const hc=feather.getContext('2d');
 hc.drawImage(hand,0,0);hc.globalCompositeOperation='destination-in';const fade=hc.createLinearGradient(feather.width*.59,feather.height*.45,feather.width,0);fade.addColorStop(0,'#fff');fade.addColorStop(1,'#ffffff00');hc.fillStyle=fade;hc.fillRect(0,0,feather.width,feather.height);
 const drawCover=(im,w,h,zoom=1)=>{let k=Math.max(w/im.width,h/im.height)*zoom;ctx.drawImage(im,(w-im.width*k)/2,(h-im.height*k)/2,im.width*k,im.height*k)};
 const rough=(cx,cy,rx,ry,seed)=>{const path=new Path2D();for(let i=0;i<=110;i++){const a=i/110*Math.PI*2,f=1+.11*Math.sin(a*11+seed)+.055*Math.sin(a*31+seed*2)+.035*Math.sin(a*61);const x=cx+Math.cos(a)*rx*f,y=cy+Math.sin(a)*ry*f;i?path.lineTo(x,y):path.moveTo(x,y)}path.closePath();return path};
 return (w,h,t,o,m,over,points)=>{ctx.clearRect(0,0,w,h);drawCover(sky,w,h,1.06);const path=new Path2D();
 if(isNight){const x=w*(1.05-o*.48);path.moveTo(x,0);path.lineTo(w,0);path.lineTo(w,h);for(let j=80;j>=0;j--){const y=j/80*h;path.lineTo(x+h*(.045*Math.sin(j*.63)+.015*Math.sin(j*2.8))-.1*y,y)}path.closePath();}else path.addPath(rough(w*.5,h*.53,h*.235*o*.86,h*.235*o,9));
 points.forEach((p,i)=>path.addPath(rough(p.x*w,p.y*h,p.r*h,p.r*h,i+5)));if(over)path.addPath(rough(m.x*w,m.y*h,.075*h,.075*h,5));
 ctx.save();ctx.lineJoin='round';ctx.lineWidth=h*.027;ctx.strokeStyle='#fbfaf6';ctx.shadowBlur=h*.014;ctx.shadowColor='#0b162958';ctx.stroke(path);ctx.shadowBlur=0;ctx.clip(path);drawCover(isNight?night:painting,w,h,1.10);ctx.restore();
 if(!isNight&&o>.45){ctx.save();ctx.globalAlpha=smooth(.45,.85,o);const sz=h*.50;ctx.drawImage(feather,w*.5+h*.045-sz/2,h*.695-sz/2,sz,sz);ctx.restore();}
 };
}
function setup(region,images){
 let canvas=region.querySelector('canvas'),isNight=region.dataset.tear==='night';
 let render=createGL(canvas,images,isNight);let renderer='webgl';
 if(!render){const replacement=canvas.cloneNode();canvas.replaceWith(replacement);canvas=replacement;render=create2D(canvas,images,isNight);renderer='canvas2d'}
 if(!render)return;canvas.dataset.renderer=renderer;
 let start=0,raf=0,visible=false,manual=0,over=false,mouse={x:.5,y:.5},last=null,points=[],w=0,h=0;
 const resize=()=>{const r=region.getBoundingClientRect(),dpr=Math.min(1.5,devicePixelRatio||1);w=Math.max(1,Math.round(r.width*dpr));h=Math.max(1,Math.round(r.height*dpr));canvas.width=w;canvas.height=h;if(visible||reduced)frame(performance.now())};
 const add=(x,y,r=.105,life=isNight?3.6:2.8)=>{points.push({x,y,r,life,born:performance.now()/1000});if(points.length>18)points.shift();};
 function frame(now){raf=0;if(!w||!h)return;if(!start)start=now;const t=now/1000,elapsed=(now-start)/1000,anim=reduced?1:clamp((elapsed-.35)/1.5,0,1);const opening=1-Math.pow(1-anim,4);points=points.filter(p=>t-p.born<p.life);const current=points.map(p=>{let a=(t-p.born)/p.life;return {...p,r:p.r*smooth(0,.07,a)*(1-smooth(.25,1,a))}});render(w,h,t,Math.max(opening,manual),mouse,over,current);canvas.classList.add('is-ready');if(visible&&!reduced&&!raf)raf=requestAnimationFrame(frame);}
 const run=()=>{if(!raf)raf=requestAnimationFrame(frame)};
 const pointer=e=>{if(e.target?.closest('a,button'))return;const r=region.getBoundingClientRect();mouse={x:clamp((e.clientX-r.left)/r.width,0,1),y:clamp((e.clientY-r.top)/r.height,0,1)};over=true;region.classList.add('has-interacted');const dx=last?(mouse.x-last.x)*r.width/r.height:1,dy=last?mouse.y-last.y:1;if(Math.hypot(dx,dy)>.055){add(mouse.x,mouse.y,.102);last={...mouse}};if(reduced)frame(performance.now());else run();};
 region.addEventListener('pointermove',e=>{if(e.pointerType!=='touch'||e.buttons>0)pointer(e)},{passive:true});
 region.addEventListener('pointerdown',e=>{if(e.target?.closest('a,button'))return;pointer(e);add(mouse.x,mouse.y,.17,4.2);run()},{passive:true});
 region.addEventListener('pointerleave',()=>{over=false;last=null},{passive:true});region.addEventListener('pointerup',e=>{if(e.pointerType==='touch')over=false},{passive:true});region.addEventListener('pointercancel',()=>{over=false;last=null},{passive:true});
 region.querySelector('.sky-reveal').addEventListener('click',()=>{region.classList.add('has-interacted');if(reduced){manual=1;mouse={x:.25,y:.5};over=true;frame(performance.now())}else{add(.28,.43,.22,4.2);add(.72,.53,.18,4.2);run()}});
 if('IntersectionObserver'in window)new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);if(visible)run();else{cancelAnimationFrame(raf);raf=0;}},{threshold:.02}).observe(region);else{visible=true;run()}
 if('ResizeObserver'in window)new ResizeObserver(resize).observe(region);else window.addEventListener('resize',resize);resize();
}
assets.then(images=>story.querySelectorAll('[data-tear]').forEach(el=>setup(el,images))).catch(()=>{story.querySelectorAll('.sky-reveal').forEach(b=>b.hidden=true)});

const tabs=[...story.querySelectorAll('[data-sky-tab]')],bar=story.querySelector('.sky-tabs'),panel=story.querySelector('.sky-tabpanel'),title=story.querySelector('#sky-feature-title'),desc=story.querySelector('#sky-feature-desc'),detail=story.querySelector('#sky-details');
const records=[
 ['A digital twin for urban mobility.','UrbanTwin AI combines city geometry, simulated traffic and forecasts into an interactive research prototype.',['Spatial context|OpenStreetMap','Traffic simulation|SUMO replay','Predictive model|Random Forest candidate','Interactive interface|MapLibre / React'],'Research prototype','2,789','Central Nagpur pilot buildings',[14,56,74,100,74,56,56]],
 ['From roads to features.','OpenStreetMap building footprints and SUMO traffic replay provide the spatial and simulated traffic inputs for the feature pipeline.',['Building footprints|OpenStreetMap','Road network|Spatial context','Traffic replay|SUMO simulation','Feature pipeline|Lagged traffic inputs'],'Data pipeline','56','Model features',[40,48,62,70,96,30,22]],
 ['Looking five minutes ahead.','The Random Forest API candidate uses lagged features to estimate near-term congestion. A low-score night-time persistence fallback is applied; real-world forecasting accuracy is not established.',['Forecast horizon|Five minutes','Model|Random Forest candidate','Evaluation|Simulated traffic','Validation|Real-world data pending'],'Applied ML','5 min','Forecast horizon',[30,44,58,88,72,90,64]],
 ['Mobility intelligence.','The web interface presents city geometry, traffic intelligence and forecasts. It is an engineering research prototype, not a validated live monitoring system.',['Web interface|React','Mapping|MapLibre','API|FastAPI','Simulation|SUMO replay'],'Interface','3D','City visualization',[52,92,66,60,78,36,44]]
];
let active=0,paused=false,stopped=reduced,elapsed=0,timer=0,last=0,featureVisible=false,generation=0;
const timerLine=story.querySelector('.sky-timer');
function change(i,manual=false){
 if(manual)stopped=true;active=i;elapsed=0;bar.style.setProperty('--sky-active',i);
 tabs.forEach((b,j)=>{b.setAttribute('aria-selected',j===i?'true':'false');b.tabIndex=j===i?0:-1});panel.setAttribute('aria-labelledby','sky-tab-'+i);const gen=++generation;panel.classList.add('is-changing');setTimeout(()=>{if(gen!==generation)return;const r=records[i];title.textContent=r[0];desc.textContent=r[1];detail.replaceChildren(...r[2].map(item=>{const div=document.createElement('div'),span=document.createElement('span'),small=document.createElement('small');[span.textContent,small.textContent]=item.split('|');div.append(span,small);return div}));
 story.querySelector('#sky-chart-label').textContent=r[3];story.querySelector('#sky-chart-value').textContent=r[4];story.querySelector('#sky-chart-caption').textContent=r[5];story.querySelectorAll('.sky-chart-bars i').forEach((el,j)=>el.style.setProperty('--bar',r[6][j]+'%'));panel.classList.remove('is-changing')},reduced?0:180);
}
tabs.forEach((tab,i)=>{tab.addEventListener('click',()=>change(i,true));tab.addEventListener('keydown',e=>{let j=e.key==='ArrowRight'?(i+1)%4:e.key==='ArrowLeft'?(i+3)%4:e.key==='Home'?0:e.key==='End'?3:-1;if(j>=0){e.preventDefault();change(j,true);tabs[j].focus()}})});
bar.addEventListener('pointerenter',()=>paused=true);bar.addEventListener('pointerleave',()=>paused=false);bar.addEventListener('focusin',()=>paused=true);bar.addEventListener('focusout',()=>paused=false);
function loop(now){if(!stopped&&featureVisible&&!paused&&last)elapsed+=Math.min(50,now-last);last=now;if(elapsed>=4200)change((active+1)%4);timerLine.style.transform='translateX('+(active*100)+'%) scaleX('+(stopped?0:clamp(elapsed/4200,0,1))+')';if(!stopped&&featureVisible)timer=requestAnimationFrame(loop);else timer=0;}
if('IntersectionObserver'in window)new IntersectionObserver(entries=>{featureVisible=entries.some(e=>e.isIntersecting);if(featureVisible&&!timer&&!stopped){last=0;timer=requestAnimationFrame(loop)}},{threshold:.25}).observe(bar);else featureVisible=true;
change(0);
const art=story.querySelector('.sky-feature-art');if(!reduced){art.addEventListener('pointermove',e=>{const r=art.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;art.style.setProperty('--sky-art-x',-x*9+'px');art.style.setProperty('--sky-art-y',-y*9+'px');art.style.setProperty('--sky-chart-x',x*14+'px');art.style.setProperty('--sky-chart-y',y*14+'px')},{passive:true});art.addEventListener('pointerleave',()=>{['--sky-art-x','--sky-art-y','--sky-chart-x','--sky-chart-y'].forEach(k=>art.style.setProperty(k,'0px'))})}
})();

