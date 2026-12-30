(() => {
  const stage = document.querySelector('#exhibit');
  const entries = [
    ['AI research','InAmigos Foundation · Dec 2026','I evaluated five AI tools and proposed ways to use them in education, traffic management and food waste reduction. I also designed a poster on checking AI answers.','Research','Internship'],
    ['Web development','Bootcoding · Jan – Mar 2025','I built a storefront inspired by Amazon using HTML, CSS and JavaScript. The project gave me practice building layouts and adding interactive behavior.','Web','Internship'],
    ['Technical skills','Python · FastAPI · SQL · React','I work with Python and Pandas to prepare data. For UrbanTwin AI, I used a Random Forest model to forecast congestion five minutes ahead from simulated traffic.','Skills','Applied ML']
  ];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pieces = entries.map(([title,,,label],i)=>{
    const button = document.createElement('button');
    button.className='piece';
    button.innerHTML='<canvas width="360" height="640" aria-hidden="true"></canvas><span></span>';
    stage.prepend(button);
    const ctx=button.firstChild.getContext('2d',{willReadFrequently:true});
    const sheet=new Image();
    let angle=0, last=-1, start;
    function draw(delta=0){
      angle=(angle+delta+3600)%360;
      const frame=Math.floor(angle/6);
      if(!sheet.naturalWidth || last===frame)return;
      last=frame;
      ctx.drawImage(sheet,frame%10*360,Math.floor(frame/10)*640,360,640,0,0,360,640);
      const pixels=ctx.getImageData(0,0,360,640), d=pixels.data;
      for(let n=0;n<d.length;n+=4){
        const max=Math.max(d[n],d[n+2]), excess=d[n+1]-max;
        if(excess>0){
          d[n+1]=max;
          d[n+3]=255-(excess-16)*5;
        }
      }
      ctx.putImageData(pixels,0,0);
      button.dataset.frame=frame;
    }
    sheet.onload=()=>draw();
    button.onpointerdown=e=>{
      if(active!==i||e.button!==0)return;
      start=e.clientX;
      button.setPointerCapture(e.pointerId);
    };
    button.onpointermove=e=>{
      if(start===undefined)return;
      draw((e.clientX-start)*1.3);
      start=e.clientX;
    };
    button.onlostpointercapture=()=>{start=undefined};
    button.onclick=()=>active===i?draw(30):select(i);
    button.onkeydown=e=>{
      if(active===i && ['ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault();draw(e.key==='ArrowLeft'?-18:18);
      }
    };
    return {button,draw,sheet,title,label};
  });
  let active=0;
  const caption=stage.querySelector('.caption');
  function select(i){
    active=(i+3)%3;
    const [title,meta,body,,kind]=entries[active];
    caption.innerHTML='<small>0'+(active+1)+' / 03 · '+kind+'</small><h3>'+title+'</h3><strong>'+meta+'</strong><p>'+body+'</p><a href="#career-list">Full timeline & skills ↓</a>';
    if(!reduced)caption.animate([{opacity:.4},{opacity:1}],{duration:400});
    pieces.forEach(({button,title,label},j)=>{
      button.classList.toggle('side',j!==active);
      button.classList.toggle('lower',j===(active+2)%3);
      button.lastChild.textContent=j===active?'Drag to rotate':label;
      button.setAttribute('aria-label',j===active?'Rotate '+title+' with arrow keys':'Show '+title);
    });
  }
  const [prev,zoom,next]=stage.querySelectorAll('.tools button');
  prev.onclick=()=>select(active-1);
  next.onclick=()=>select(active+1);
  zoom.onclick=()=>{
    const on=stage.classList.toggle('zoom');
    zoom.textContent=on?'Close view':'Expand view';
    zoom.setAttribute('aria-expanded',on);
  };
  stage.onkeydown=e=>{if(e.key==='Escape'&&stage.classList.contains('zoom'))zoom.click()};
  select(0);
  const observer=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)return;
    observer.disconnect();
    pieces.forEach(({sheet},i)=>sheet.src='gallery/'+(i+1)+'.webp');
  },{rootMargin:'450px'});
  observer.observe(stage);
})();
