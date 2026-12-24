import * as T from './vendor/three.module.js';
// Reconstructed closed three-dimensional volume from the original copper dragon silhouette.
// Front and reconstructed rear share the original texture; a contoured rim connects them.
const host=document.querySelector('#dragon-stage'),poster=document.querySelector('#dragon-art'),fire=document.querySelector('#dragon-fire'),fc=fire.getContext('2d');
const state=window.dragonState={ready:false,frames:0,fireCount:0,renderer:'loading',errors:[]};
const coarse=matchMedia('(pointer:coarse)').matches,compact=coarse||innerWidth<800, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp,smooth=(a,b,v)=>{let q=clamp((v-a)/(b-a),0,1);return q*q*(3-2*q)},rand=(a,b)=>a+Math.random()*(b-a);
const scene=new T.Scene(),root=new T.Group(),camera=new T.OrthographicCamera(-5,5,3.4,-3.4,.1,100);scene.add(root);camera.position.set(0,0,12);
const img=poster, aspect=1.5, width=8.5,height=width/aspect, cols=compact?22:34,rows=compact?15:23,uv=[],positions=[],indices=[],verts=[],base=[];
const stopped=()=>document.body.classList.contains('paused'),home=()=>!document.body.classList.contains('second');
for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){let u=x/cols,v=y/rows;uv.push(u,1-v);positions.push((u-.5)*width,(.5-v)*height,0);base.push([u,v]);verts.push(V());}
for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){let i=y*(cols+1)+x;indices.push(i,i+1,i+cols+1,i+1,i+cols+2,i+cols+1);}
const count=base.length, geom=new T.BufferGeometry(),rimGeom=new T.BufferGeometry();const depth=new Float32Array(count),fullPositions=new Float32Array(count*6);const positionAttr=new T.BufferAttribute(fullPositions,3).setUsage(T.DynamicDrawUsage);geom.setAttribute('position',positionAttr);geom.setAttribute('uv',new T.Float32BufferAttribute([...uv,...uv],2));rimGeom.setAttribute('position',positionAttr);rimGeom.setAttribute('uv',geom.getAttribute('uv'));let rimIndices=[],faces=[];for(let i=0;i<count;i++)verts.push(V());
let renderer,hardware=false,mesh,rim,tex,ready=false,dead=false,W=0,H=0,sw=0,sh=0,dpr=1,lookX=0,lookY=0,yaw=0,pitch=0,drag=null,dragged=false,t=0,last=0,lastDraw=0,arrival=0,departure=0,fireUntil=0,fireAcc=0,heat=0,opening=false,wasHome=true;const particles=[];
const posed=V();
function artPose(u,v,time,flap,heat,out){
 // Rigid torso and head. Wing motion is isolated above the root and never changes torso width.
 const x=(u-.5)*width,y=(.5-v)*height;
 const left=smooth(.48,.27,u)*smooth(.285,.09,v)*smooth(.04,.12,u);
 const right=smooth(.54,.76,u)*smooth(.51-.13*u,.16,v);
 const tips=smooth(.72,.93,v)*smooth(.12,.24,u);
 // Rotate the distal wing around its own shoulder axis, with a small delayed wrist flex.
 const phase=time*2.1;
 const a=.092*flap+.018*Math.sin(phase*2-.45);
 const b=.089*Math.sin(phase-.22)+.016*Math.sin(phase*2-.9);
 const lx=x-(-.62),ly=y-.78,rx=x-1.3,ry=y-.72;
 let dx=left*(lx*Math.cos(a)-ly*Math.sin(a)-lx)+right*(rx*Math.cos(b)+ry*Math.sin(b)-rx);
 let dy=left*(lx*Math.sin(a)+ly*Math.cos(a)-ly)+right*(-rx*Math.sin(b)+ry*Math.cos(b)-ry);
 dx+=tips*.065*Math.sin(time*1.5-v*4);dy+=tips*.05*Math.sin(time*1.5-v*5);
 // Place each wing on its own three-dimensional side of the torso. The artwork's
 // resting silhouette stays unchanged by the orthographic camera, but side views show a wingspan.
 const farWing=smooth(.54,.14,u)*smooth(.27+.50*(u-.10),.06+.35*(u-.10),v)*smooth(.03,.10,u);
 const nearWing=smooth(.43,.89,u)*smooth(.65-.11*u,.23,v);
 const z=-2.65*farWing+3.1*nearWing+left*.52*Math.sin(time*2.1)+right*.58*Math.sin(time*2.1-.24)+tips*.12*Math.sin(time*1.5-v*4);
 // Keep the fire anchor and surrounding artwork on the same deforming surface.
 const muzzle=smooth(.21,.08,u)*smooth(.315,.35,v)*smooth(.43,.375,v);
 return out.set(x+dx,y+dy-muzzle*heat*.045,z);
}
function setCanvas(canvas){canvas.className='dragon-render';canvas.setAttribute('aria-hidden','true');host.append(canvas);}
function tryGPU(){try{const c=document.createElement('canvas'),gl=c.getContext('webgl2',{alpha:true,antialias:!compact,powerPreference:'low-power'});if(!gl)return false;renderer=new T.WebGLRenderer({canvas:c,context:gl,alpha:true,antialias:!compact});renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.setPixelRatio(Math.min(devicePixelRatio,compact?1.2:1.6));tex=new T.Texture(img);tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;tex.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4);mesh=new T.Mesh(geom,new T.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.07,side:T.DoubleSide,depthWrite:true,toneMapped:false}));mesh.frustumCulled=false;root.add(mesh);rim=new T.Mesh(rimGeom,new T.MeshBasicMaterial({map:tex,color:0xc58c63,transparent:true,alphaTest:.15,side:T.DoubleSide,depthWrite:true,toneMapped:false}));rim.frustumCulled=false;root.add(rim);hardware=true;state.renderer='WebGL volumetric 3D';setCanvas(c);c.addEventListener('webglcontextlost',e=>{e.preventDefault();useCanvas()});return true}catch(err){state.errors.push(String(err));return false}}
let softCanvas,softCtx,textureCanvas,activeTriangles=[];
function useCanvas(){if(renderer?.domElement){renderer.domElement.remove();try{renderer.dispose()}catch{}}hardware=false;ready=false;state.ready=false;poster.style.visibility='visible';softCanvas=document.createElement('canvas');softCtx=softCanvas.getContext('2d',{alpha:true});if(!softCtx){dead=true;return}state.renderer='Canvas volumetric 3D';setCanvas(softCanvas);resize();}
function resize(){W=innerWidth;H=innerHeight;sw=Math.max(1,host.clientWidth);sh=Math.max(1,host.clientHeight);dpr=Math.min(devicePixelRatio,compact?1.1:1.35);fire.width=W*dpr;fire.height=H*dpr;fc.setTransform(dpr,0,0,dpr,0,0);const ratio=sw/sh,halfH=Math.max(height/2,width/(2*ratio))*1.13;camera.left=-halfH*ratio;camera.right=halfH*ratio;camera.top=halfH;camera.bottom=-halfH;camera.position.z=12;camera.updateProjectionMatrix();if(hardware)renderer.setSize(sw,sh,false);else if(softCanvas){softCanvas.width=Math.ceil(sw*dpr);softCanvas.height=Math.ceil(sh*dpr);}}
function makeTexture(){
 textureCanvas=document.createElement('canvas');textureCanvas.width=compact?768:1024;textureCanvas.height=Math.round(textureCanvas.width/aspect);const iw=textureCanvas.width,ih=textureCanvas.height,ctx=textureCanvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,iw,ih);const px=ctx.getImageData(0,0,iw,ih).data;
 // Distance to the silhouette determines realistic rounded thickness. Wings are thin;
 // the serpentine neck, body, jaw, and tail receive greater depth.
 const dw=192,dh=128,dist=new Float32Array(dw*dh);for(let y=0;y<dh;y++)for(let x=0;x<dw;x++){let q=(Math.round(y/(dh-1)*(ih-1))*iw+Math.round(x/(dw-1)*(iw-1)))*4+3;dist[y*dw+x]=px[q]>100?999:0;}
 for(let y=0;y<dh;y++)for(let x=0;x<dw;x++){let i=y*dw+x;if(x)dist[i]=Math.min(dist[i],dist[i-1]+1);if(y)dist[i]=Math.min(dist[i],dist[i-dw]+1);if(x&&y)dist[i]=Math.min(dist[i],dist[i-dw-1]+1.414);}
 for(let y=dh-1;y>=0;y--)for(let x=dw-1;x>=0;x--){let i=y*dw+x;if(x<dw-1)dist[i]=Math.min(dist[i],dist[i+1]+1);if(y<dh-1)dist[i]=Math.min(dist[i],dist[i+dw]+1);if(x<dw-1&&y<dh-1)dist[i]=Math.min(dist[i],dist[i+dw+1]+1.414);}
 for(let i=0;i<count;i++){let [u,v]=base[i],d=dist[Math.round(v*(dh-1))*dw+Math.round(u*(dw-1))],wing=Math.max(smooth(.30,.13,v),smooth(.49,.77,u)*smooth(.58,.3,v)),bodyFactor=1-wing*.90;depth[i]=.008+Math.min(.78,d*.053)*bodyFactor;}
 const edges=new Map(),idx=[];function edge(a,b){let k=a<b?a+','+b:b+','+a;let e=edges.get(k);if(e)e.n++;else edges.set(k,{a,b,n:1});}
 for(let k=0;k<indices.length;k+=3){let ids=indices.slice(k,k+3),u0=Math.min(...ids.map(i=>base[i][0])),u1=Math.max(...ids.map(i=>base[i][0])),v0=Math.min(...ids.map(i=>base[i][1])),v1=Math.max(...ids.map(i=>base[i][1])),has=false;for(let y=Math.floor(v0*(ih-1));y<=Math.ceil(v1*(ih-1))&&!has;y+=3)for(let x=Math.floor(u0*(iw-1));x<=Math.ceil(u1*(iw-1));x+=3)if(px[(y*iw+x)*4+3]>25){has=true;break}if(!has)continue;
 const [a,b,c]=ids;activeTriangles.push(ids);idx.push(a,c,b,a+count,b+count,c+count);faces.push([a,b,c,0],[a+count,c+count,b+count,0]);edge(a,b);edge(b,c);edge(c,a);}
 for(const {a,b,n} of edges.values())if(n===1){rimIndices.push(a,b,b+count,a,b+count,a+count);const u=(base[a][0]+base[b][0])*.5,v=(base[a][1]+base[b][1])*.5,q=(Math.round(v*(ih-1))*iw+Math.round(u*(iw-1)))*4;if(px[q+3]>110){const color='rgb('+Math.round(px[q]*.7)+','+Math.round(px[q+1]*.7)+','+Math.round(px[q+2]*.7)+')';faces.push([a,b,b+count,1,color],[a,b+count,a+count,1,color]);}}
 geom.setIndex(idx);rimGeom.setIndex(rimIndices);state.volumeVertices=count*2;state.volumeFaces=idx.length/3+rimIndices.length/3;
}
function drawSoftware(){
 const ctx=softCtx,w=softCanvas.width,h=softCanvas.height;ctx.clearRect(0,0,w,h);root.updateMatrixWorld(true);camera.updateMatrixWorld(true);const points=verts.map(v=>{let p=v.clone().applyMatrix4(root.matrixWorld).project(camera);return [(p.x+1)*w/2,(1-p.y)*h/2,p.z]});const iw=textureCanvas.width,ih=textureCanvas.height;
 const visible=[];for(const face of faces){const [ia,ib,ic,rim]=face,a=points[ia],b=points[ib],c=points[ic],cross=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if((rim?Math.abs(cross)>.15:cross>.02))visible.push({face,depth:(a[2]+b[2]+c[2])/3});}visible.sort((a,b)=>b.depth-a.depth);
 for(const {face} of visible){const ids=face.slice(0,3),p=ids.map(i=>points[i]);if(face[3]){ctx.fillStyle=face[4]||'#3d1a0e';ctx.beginPath();ctx.moveTo(p[0][0],p[0][1]);ctx.lineTo(p[1][0],p[1][1]);ctx.lineTo(p[2][0],p[2][1]);ctx.closePath();ctx.fill();continue;}const s=ids.map(i=>[base[i%count][0]*iw,base[i%count][1]*ih]);let [x0,y0]=s[0],[x1,y1]=s[1],[x2,y2]=s[2], [u0,v0]=p[0],[u1,v1]=p[1],[u2,v2]=p[2];let det=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(!det)continue;let a=((u1-u0)*(y2-y0)-(u2-u0)*(y1-y0))/det,b=((v1-v0)*(y2-y0)-(v2-v0)*(y1-y0))/det,c=((x1-x0)*(u2-u0)-(x2-x0)*(u1-u0))/det,d=((x1-x0)*(v2-v0)-(x2-x0)*(v1-v0))/det;const cx=(u0+u1+u2)/3,cy=(v0+v1+v2)/3;ctx.save();ctx.beginPath();for(let j=0;j<3;j++){let dx=p[j][0]-cx,dy=p[j][1]-cy,l=Math.hypot(dx,dy)||1;let x=p[j][0]+dx/l*.5,y=p[j][1]+dy/l*.5;j?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath();ctx.clip();ctx.setTransform(a,b,c,d,u0-a*x0-c*y0,v0-b*x0-d*y0);const sx=Math.max(0,Math.floor(Math.min(x0,x1,x2)-2)),sy=Math.max(0,Math.floor(Math.min(y0,y1,y2)-2)),ex=Math.min(iw,Math.ceil(Math.max(x0,x1,x2)+2)),ey=Math.min(ih,Math.ceil(Math.max(y0,y1,y2)+2));ctx.drawImage(textureCanvas,sx,sy,ex-sx,ey-sy,sx,sy,ex-sx,ey-sy);ctx.restore();}
 return visible.length>0;}
function ignite(ms=1250,source='tap'){if(!home()||stopped())return;opening=true;fireUntil=Math.max(fireUntil,performance.now()+ms);state.fireCount++;host.dataset.fireCount=state.fireCount;host.dataset.fireSource=source;}
window.igniteDragon=ignite;window.resetDragonMotion=()=>{clearFire();lookX=lookY=yaw=pitch=0;wake()};
host.addEventListener('pointerdown',e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY,startYaw:yaw};dragged=false;if(e.pointerType==='mouse')host.setPointerCapture(e.pointerId)});addEventListener('pointermove',e=>{if(!home()||stopped())return;if(e.pointerType==='mouse'){lookX=(e.clientX/W-.5)*.18;lookY=(e.clientY/H-.5)*.10}if(drag&&e.pointerId===drag.id){let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>9){dragged=true;if(e.pointerType==='mouse'||Math.abs(dx)>Math.abs(dy)){yaw=clamp(drag.startYaw+dx/Math.max(220,sw)*Math.PI*2,-Math.PI,Math.PI);pitch=clamp(dy*.002,-.25,.25)}}}});addEventListener('pointerup',e=>{if(drag?.id===e.pointerId){if(!dragged)ignite();else {setTimeout(()=>{if(!drag){yaw=0;pitch=0}},1900)}drag=null}});addEventListener('pointercancel',()=>drag=null);host.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();ignite()}else if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();yaw=clamp(yaw+(e.key==='ArrowRight'?.22:-.22),-Math.PI,Math.PI)}});
function project(u,v){const p=artPose(u,v,t,Math.sin(t*2.1),heat,posed).applyMatrix4(root.matrixWorld).project(camera),r=host.getBoundingClientRect();return {x:r.left+(p.x+1)*r.width/2,y:r.top+(1-p.y)*r.height/2}}
// Pre-render flame textures once. Each particle has an elongated turbulent core,
// rather than a collection of uniformly round glowing dots.
const flameSprite=document.createElement('canvas');flameSprite.width=128;flameSprite.height=64;
const fctx=flameSprite.getContext('2d');let fg=fctx.createRadialGradient(54,32,1,64,32,62);fg.addColorStop(0,'rgba(255,254,211,1)');fg.addColorStop(.16,'rgba(255,222,109,.98)');fg.addColorStop(.35,'rgba(255,127,28,.83)');fg.addColorStop(.57,'rgba(230,49,5,.44)');fg.addColorStop(1,'rgba(190,15,0,0)');fctx.save();fctx.translate(64,32);fctx.scale(1,.48);fctx.translate(-64,-32);fctx.fillStyle=fg;fctx.fillRect(0,-35,128,135);fctx.restore();
let fireStrength=0, fireDrawn=false;
function clearFire(){
 if(fireDrawn)fc.clearRect(0,0,W,H);
 fireDrawn=false;
 fireUntil=fireAcc=fireStrength=0;
 particles.length=0;
}
let frame=0;
function canAnimate(){
 return !document.hidden&&!window.portfolioSceneOffscreen&&!dead&&img.complete&&img.naturalWidth;
}
function wake(){
 if(!frame&&canAnimate())frame=requestAnimationFrame(tick);
}
function syncVisibility(){
 if(!canAnimate()){
  cancelAnimationFrame(frame);
  frame=last=0;
  clearFire();
 }else wake();
}
document.addEventListener('visibilitychange',syncVisibility);
addEventListener('embers:visibilitychange',syncVisibility);
function drawFire(now,dt){
 if(!home()||stopped()){clearFire();return;}
 if(now>=fireUntil&&!particles.length&&fireStrength<.025){clearFire();return;}
 fc.clearRect(0,0,W,H);
 fireDrawn=true;
 const m=project(.09,.365),tip=project(.028,.39);let dx=tip.x-m.x,dy=tip.y-m.y,l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;
 if(compact&&W<760&&m.x<W*.25){dx=-.23;dy=.973;}
 const emitting=now<fireUntil;fireStrength=lerp(fireStrength,emitting?1:0,Math.min(1,dt*(emitting?9:5)));
 const length=compact?Math.min(125,W*.33):Math.min(320,sw*.40),nose=Math.atan2(dy,dx),baseSize=Math.max(4,Math.min(10,sw*.015));
 if(emitting){fireAcc+=dt*(compact?120:210);while(fireAcc>=1){fireAcc--;const isSpark=Math.random()<.13,spread=rand(-1,1),speed=length*rand(1.25,1.9);particles.push({x:m.x,y:m.y,vx:dx*speed-dy*spread*speed*.19,vy:dy*speed+dx*spread*speed*.19,life:rand(.38,.68),max:.68,r:baseSize*rand(.7,1.3),spark:isSpark,phase:rand(0,6.28)})}}else fireAcc=0;
 // The bright continuous core stays physically attached to the mouth as it turns.
 if(fireStrength>.025){fc.save();fc.translate(m.x,m.y);fc.rotate(nose);fc.globalCompositeOperation='screen';const L=length*.73*fireStrength,w=baseSize*.85*fireStrength;let g=fc.createLinearGradient(0,0,Math.max(1,L),0);g.addColorStop(0,'rgba(255,255,225,.97)');g.addColorStop(.15,'rgba(255,199,79,.9)');g.addColorStop(.45,'rgba(255,102,13,.74)');g.addColorStop(1,'rgba(215,35,0,0)');fc.fillStyle=g;fc.beginPath();fc.moveTo(0,-w*.3);fc.bezierCurveTo(L*.16,-w*.65,L*.30,-w*1.2,L*.42,-w*1.6);fc.bezierCurveTo(L*.55,-w*(2.1+.55*Math.sin(now*.03)),L*.65,-w*.48,L*.77,-w*1.7);fc.bezierCurveTo(L*.90,-w*.7,L*.96,w*.1,L,Math.sin(now*.025)*w);fc.bezierCurveTo(L*.86,w*1.2,L*.78,w*.6,L*.65,w*2);fc.bezierCurveTo(L*.47,w*2.1,L*.21,w*.68,0,w*.3);fc.closePath();fc.fill();fc.restore()}
 fc.globalCompositeOperation='screen';for(let i=particles.length-1;i>=0;i--){let p=particles[i];p.life-=dt;if(p.life<=0){particles.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy-=dt*(p.spark?40:82);p.vx+=Math.sin(now*.013+p.phase)*dt*21;p.vy+=Math.cos(now*.016+p.phase)*dt*15;const age=1-p.life/p.max,alpha=clamp(p.life/.28,0,1)*(p.spark?.85:.72),r=p.r*(.50+age*3.0);fc.globalAlpha=alpha;if(p.spark){fc.fillStyle='#ffca63';fc.beginPath();fc.arc(p.x,p.y,Math.max(.7,r*.09),0,Math.PI*2);fc.fill()}else{fc.save();fc.translate(p.x,p.y);fc.rotate(Math.atan2(p.vy,p.vx));fc.drawImage(flameSprite,-r*2.5,-r,r*5,r*2);fc.restore()}}
 fc.globalAlpha=1;fc.globalCompositeOperation='source-over';}
function tick(now){frame=0;
 if(!canAnimate())return;
 if(stopped()&&ready){clearFire();poster.style.visibility='visible';
  const canvas=hardware?renderer.domElement:softCanvas;
  canvas.hidden=true;last=0;return;}
 wake();
 if(document.querySelector('dialog[open]')&&ready){clearFire();last=0;return;}
 if((compact||!hardware)&&now-lastDraw<(hardware?32:39))return;lastDraw=now;let dt=Math.min(.08,(now-last||16)/1000);last=now;let active=home(),pause=stopped();if(active!==wasHome){wasHome=active;if(active){arrival=0;departure=0;opening=false}else departure=0;}if(!active&&departure>=1.1)return;if(!pause){t+=dt;arrival=Math.min(1.2,arrival+dt);if(!active)departure+=dt;}else{arrival=1.2;if(!active)departure=1.1;}
 let flap=pause?0:Math.sin(t*2.1),enter=smooth(0,1.2,arrival),exit=smooth(0,1.1,departure);heat=lerp(heat,Number(now<fireUntil&&active&&!pause),Math.min(1,dt*8));root.position.set((1-enter)*.12+exit*.36,.06*Math.sin(t*1.35)+(1-enter)*.08+exit*.23,0);const follow=1-Math.exp(-dt*5);root.rotation.y=lerp(root.rotation.y,pause?0:clamp(lookX+yaw,-Math.PI,Math.PI),follow);root.rotation.x=lerp(root.rotation.x,pause?0:clamp(lookY+pitch,-.25,.25),follow);root.rotation.z=pause?0:.009*Math.sin(t*1.35)-exit*.025;root.scale.setScalar(1);
 for(let i=0;i<count;i++){let [u,v]=base[i],p=artPose(u,v,t,flap,heat,posed),d=depth[i];verts[i].set(p.x,p.y,p.z+d);verts[i+count].set(p.x,p.y,p.z-d);positionAttr.setXYZ(i,p.x,p.y,p.z+d);positionAttr.setXYZ(i+count,p.x,p.y,p.z-d)}positionAttr.needsUpdate=true;root.updateMatrixWorld(true);try{if(hardware){renderer.render(scene,camera);if(!ready){let gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,pixels=new Uint8Array(w*h*4),visible=false;gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);for(let j=3;j<pixels.length;j+=32)if(pixels[j]>30){visible=true;break}if(!visible)throw Error('Empty WebGL frame');}}else if(!drawSoftware())throw Error('Empty software frame');state.frames++;if(!ready){ready=true;state.ready=true;host.dataset.renderer=state.renderer;host.dataset.volumeVertices=String(state.volumeVertices);host.dataset.volumeFaces=String(state.volumeFaces);poster.style.visibility='hidden';host.dataset.frames='1'}poster.style.visibility=pause?'visible':'hidden';
 if(hardware)renderer.domElement.hidden=pause;else softCanvas.hidden=pause;
 if(state.frames%20===0)host.dataset.frames=String(state.frames);if(active&&!opening&&!pause&&arrival>.8){opening=true;ignite(1500,'opening')}drawFire(now,dt);}catch(e){state.errors.push(String(e));poster.style.visibility='visible';if(hardware)useCanvas();else{dead=true;softCanvas?.remove();host.dataset.renderer='Poster fallback'}}}
function init(){try{makeTexture();if(!tryGPU())useCanvas();resize();new ResizeObserver(resize).observe(host);addEventListener('resize',resize);wake()}catch(e){state.errors.push(String(e));host.dataset.renderer='Poster fallback';poster.style.visibility='visible'}}
if(img.complete&&img.naturalWidth)init();else img.addEventListener('load',init,{once:true});
