/* Lightweight interactive illustration; no WebGL, external assets or data.
   Every parcel, road and vehicle below is a schematic, not geographic evidence. */
(() => {
  'use strict';

  const scene = document.querySelector('#urban-scene');
  const canvas = document.querySelector('#urban-canvas');
  if (!scene || !canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const layers = {
    spatial: {
      name: 'Spatial context',
      note: 'Example footprints and road segments establish spatial context for a digital twin.',
      legend: 'Buildings · street network · open space'
    },
    mobility: {
      name: 'Traffic simulation',
      note: 'The highlighted route illustrates how road segments and vehicle movement relate to a SUMO simulation.',
      legend: 'Example route · vehicle positions (illustrative)'
    },
    forecasting: {
      name: 'Congestion forecasting',
      note: 'A selected road segment illustrates where lagged measurements can feed a congestion forecast. No prediction is computed in this view.',
      legend: 'Example road segment · surrounding context'
    }
  };

  const roads = [-5.3, -1.75, 1.75, 5.3];
  const lots = [
    [-3.5, -3.5, 'built'], [0, -3.5, 'built'], [3.5, -3.5, 'park'],
    [-3.5, 0, 'built'], [0, 0, 'built'], [3.5, 0, 'built'],
    [-3.5, 3.5, 'park'], [0, 3.5, 'built'], [3.5, 3.5, 'built']
  ];
  const buildings = [
    [-4.0,-4.0,1.0,.86,.8], [-2.98,-3.14,1.25,1.46,1.6],
    [-.66,-3.77,1.08,1.38,2.4], [.65,-3.71,.96,.88,.8], [.53,-2.88,1.18,.68,1.2],
    [-3.78,-.48,1.72,.9,2.8], [-3.64,.68,1.1,.62,1.37],
    [-.52,-.49,1.4,1.15,1.4], [.75,.61,.73,.85,2.15], [-.79,.73,.66,.61,.72],
    [3.39,-.65,1.7,1.0,1.54], [3.88,.63,.95,1.05,2.6],
    [-.56,3.3,1.08,1.74,1.32], [.68,3.71,.81,1.1,1.94],
    [3.2,3.14,.9,1.04,1.2], [4.07,4.03,.8,.88,.95], [3.57,3.94,.43,.44,.58]
  ];

  const state = {layer:'spatial', angle:-Math.PI / 4};
  const layerButtons = [...scene.querySelectorAll('[data-urban-layer]')];
  const controls = scene.querySelector('.urban-controls');
  const note = scene.querySelector('#urban-layer-note');
  const legend = scene.querySelector('#urban-legend');
  controls.hidden = false;
  scene.querySelector('#urban-canvas').hidden = false;
  scene.querySelector('#urban-fallback').hidden = true;

  function palette() {
    const dark = document.body.classList.contains('dark');
    return dark ? {
      ground:'#202c24', groundSide:'#17211a', road:'#2d3c33', path:'#adbdab',
      roof:'#879985', left:'#4b6654', right:'#627d67', edge:'#233329',
      park:'#3b5641', tree:'#789375', grid:'#2b3730', accent:'#c7e69d',
      traffic:'#e0f0c6', active:'#94c77a', bg:'#19221c', mark:'#dbe8d0'
    } : {
      ground:'#e2e5da', groundSide:'#c2cabc', road:'#c4cec2', path:'#65796a',
      roof:'#a3b29c', left:'#718c76', right:'#8ca18a', edge:'#526859',
      park:'#a5b99a', tree:'#779778', grid:'#d4dbcd', accent:'#3c7450',
      traffic:'#f2f5e9', active:'#557f59', bg:'#eff0e7', mark:'#425d48'
    };
  }

  function draw() {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(bounds.width * dpr);
    canvas.height = Math.round(bounds.height * dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const w = bounds.width, h = bounds.height;
    const p = palette();
    const a = state.angle, c = Math.cos(a), s = Math.sin(a);
    const unit = Math.min(w / 17.8, h / 12.8);
    const origin = [w * .5, h * .59];

    const depth = (x,y) => s*x + c*y;
    const project = (x,y,z=0) => [origin[0] + (c*x-s*y)*unit, origin[1]+depth(x,y)*unit*.53-z*unit*.9];

    function poly(points,fill,stroke,width=1) {
      ctx.beginPath();
      points.map(point=>project(...point)).forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      ctx.closePath();
      if (fill) { ctx.fillStyle=fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle=stroke; ctx.lineWidth=width; ctx.stroke(); }
    }
    function rect(x,y,dx,dy,z,color,stroke) {
      poly([[x-dx/2,y-dy/2,z],[x+dx/2,y-dy/2,z],[x+dx/2,y+dy/2,z],[x-dx/2,y+dy/2,z]],color,stroke);
    }
    function line(points,color,width=1,dash=[]) {
      ctx.beginPath();
      points.map(point=>project(...point)).forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      ctx.setLineDash(dash);
      ctx.lineCap='round';
      ctx.lineJoin='round';
      ctx.strokeStyle=color;
      ctx.lineWidth=width;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    function box(x,y,dx,dy,z,roof,left,right,edge=p.edge,base=0) {
      const footprint = [[x-dx/2,y-dy/2],[x+dx/2,y-dy/2],[x+dx/2,y+dy/2],[x-dx/2,y+dy/2]];
      const faces = [0,1,2,3].map(i=>{
        const A=footprint[i], B=footprint[(i+1)%4];
        return {i,A,B,d:(depth(...A)+depth(...B))/2};
      }).filter(face=>face.d>depth(x,y)+.0001).sort((a,b)=>a.d-b.d);
      faces.forEach(({i,A,B})=>poly([[...A,base],[...B,base],[...B,z],[...A,z]],i%2?right:left,edge,.6));
      poly(footprint.map(v=>[...v,z]),roof,edge,.7);
    }

    // A drafting grid and the raised example city block.
    ctx.fillStyle=p.bg; ctx.fillRect(0,0,w,h);
    for(let x=-12;x<=12;x++) line([[x,-12,-.24],[x,12,-.24]],p.grid,.7);
    for(let y=-12;y<=12;y++) line([[-12,y,-.24],[12,y,-.24]],p.grid,.7);
    box(0,0,11.3,11.3,0,p.ground,p.groundSide,p.groundSide,p.edge,-.24);
    roads.forEach(v=>{
      rect(v,0,.69,11.15,.012,p.road);
      rect(0,v,11.15,.69,.014,p.road);
      line([[v,-5.52,.018],[v,5.52,.018]],p.path,.75,[4,4]);
      line([[-5.52,v,.018],[5.52,v,.018]],p.path,.75,[4,4]);
    });
    lots.forEach(([x,y,kind])=>{
      rect(x,y,2.57,2.57,.025,kind==='park'?p.park:p.ground,kind==='park'?p.park:p.grid);
      if(kind==='park'){
        rect(x,y,.16,2.05,.035,p.ground);
        rect(x,y,2.05,.16,.04,p.ground);
      }
    });

    // A route and a selected edge are conceptual artifacts, not observations.
    if(state.layer==='mobility'){
      const route=[[-5.3,1.75,.05],[1.75,1.75,.05],[1.75,-5.3,.05]];
      line(route,p.accent,Math.max(3,unit*.12));
      line(route,p.traffic,1.0,[5,7]);
    } else if(state.layer==='forecasting') {
      rect(0,1.75,3.5,.58,.05,p.active);
      line([[-1.75,1.75,.055],[1.75,1.75,.055]],p.traffic,Math.max(1,unit*.044),[5,5]);
      [-1.75,1.75].forEach(x=>{
        const [sx,sy]=project(x,1.75,.065);
        ctx.fillStyle=p.accent;ctx.beginPath();ctx.arc(sx,sy,4,0,Math.PI*2);ctx.fill();
      });
    }

    const objects = buildings.map(v=>[...v,'building']);
    for (const [x,y,k] of lots) if(k==='park') {
      for (const [dx,dy] of [[-.8,-.8],[.8,-.8],[-.8,.8],[.8,.8]]) objects.push([x+dx,y+dy,.39,.39,.48,'tree']);
    }
    if(state.layer==='mobility'){
      objects.push([-3.2,1.62,.36,.17,.12,'vehicle'],[-.52,1.62,.36,.17,.12,'vehicle'],[1.87,-1.2,.17,.36,.12,'vehicle']);
    }
    objects.sort((A,B)=>depth(A[0],A[1])-depth(B[0],B[1]));
    objects.forEach(([x,y,dx,dy,z,kind])=>{
      if(kind==='tree'){
        box(x,y,.1,.1,.2,p.left,p.left,p.left,p.edge,.03);
        box(x,y,dx,dy,z,p.tree,p.park,p.tree,p.edge,.19);
      } else if(kind==='vehicle'){
        box(x,y,dx,dy,z,p.traffic,p.accent,p.accent,p.edge,.025);
      } else {
        box(x,y,dx,dy,z,p.roof,p.left,p.right);
        if(z>1.15){
          const edge=.14;
          rect(x,y,Math.max(dx-edge*2,.12),Math.max(dy-edge*2,.12),z+.006,null,p.edge);
        }
      }
    });
  }

  function select(layer) {
    if(!layers[layer]) return;
    state.layer=layer;
    layerButtons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.urbanLayer===layer)));
    note.textContent=layers[layer].note;
    legend.textContent=layers[layer].legend;
    canvas.setAttribute('aria-label',layers[layer].name+' illustration. Use left and right arrows to rotate or Home to reset.');
    draw();
  }
  function rotate(direction) {
    state.angle += direction*Math.PI/8;
    draw();
  }
  layerButtons.forEach(button=>button.addEventListener('click',()=>select(button.dataset.urbanLayer)));
  scene.querySelector('#urban-turn-left').addEventListener('click',()=>rotate(-1));
  scene.querySelector('#urban-turn-right').addEventListener('click',()=>rotate(1));
  scene.querySelector('#urban-reset').addEventListener('click',()=>{state.angle=-Math.PI/4;draw();});
  canvas.addEventListener('keydown',event=>{
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'||event.key==='Home'){
      event.preventDefault();
      if(event.key==='Home'){state.angle=-Math.PI/4;draw();}
      else rotate(event.key==='ArrowLeft'?-1:1);
    }
  });

  if(typeof ResizeObserver==='function') new ResizeObserver(draw).observe(canvas);
  else window.addEventListener('resize',draw);
  select('spatial');
})();
