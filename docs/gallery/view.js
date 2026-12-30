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
      button.style.setProperty('--turn',(48+42*Math.sin(angle*Math.PI/180+.6))+'%');
    }
    sheet.onload=()=>draw();
    let timer, velocity=0, moved=0, lastTime;
    function stop(){clearInterval(timer);velocity=0}
    button.onpointerenter=e=>{
      if(i!==active&&motion&&e.pointerType!=='touch'){
        stop();timer=setInterval(()=>draw(3),45);
      }
    };
    button.onpointerleave=()=>{if(i!==active)stop()};
    button.onpointerdown=e=>{
      if(active!==i||e.button!==0)return;
      stop();moved=0;start=e.clientX;lastTime=e.timeStamp;
      button.setPointerCapture(e.pointerId);
    };
    button.onpointermove=e=>{
      if(start===undefined)return;
      const dx=e.clientX-start;
      moved+=Math.abs(dx);
      velocity=Math.max(-14,Math.min(14,dx*32/Math.max(12,e.timeStamp-lastTime)));
      draw(dx*1.3);start=e.clientX;lastTime=e.timeStamp;
    };
    button.onlostpointercapture=e=>{
      start=undefined;
      if(motion&&moved>4&&e.timeStamp-lastTime<100){
        timer=setInterval(()=>{draw(velocity);velocity*=.87;if(Math.abs(velocity)<.3)stop()},32);
      }
    };
    button.onclick=e=>{if(active!==i)select(i);else if(!e.detail||moved<5)draw(30)};
    button.onkeydown=e=>{
      if(active===i && ['ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault();draw(e.key==='ArrowLeft'?-18:18);
      }
    };
    return {button,draw,sheet,title,label,stop,reset(){stop();angle=0;draw()}};
  });
  let active=0;
  const caption=stage.querySelector('.caption');
  function select(i){
    active=(i+3)%3;
    const [title,meta,body,,kind]=entries[active];
    pop.hidden=true;refresh();
    pieces.forEach(piece=>piece.stop());
    caption.innerHTML='<h3>'+title+'</h3><strong>'+meta+'</strong><p>'+body+'</p>';
    if(!reduced)caption.animate([{opacity:.4},{opacity:1}],{duration:400});
    pieces.forEach(({button,title,label},j)=>{
      button.classList.toggle('side',j!==active);
      button.classList.toggle('lower',j===(active+2)%3);
      button.lastChild.textContent=j===active?'Drag to rotate':label;
      button.setAttribute('aria-label',j===active?'Rotate '+title+' with arrow keys':'Show '+title);
    });
  }
  const [prev,zoom,next]=stage.querySelectorAll('.tools button');
  zoom.textContent="⤢  Expand View";
  prev.onclick=()=>select(active-1);
  next.onclick=()=>select(active+1);
  zoom.onclick=()=>{
    const on=stage.classList.toggle('zoom');
    zoom.textContent=on?'Close view':'⤢  Expand View';
    zoom.setAttribute('aria-expanded',on);
  };
  stage.onkeydown=e=>{if(e.key==='Escape')pop.hidden=true;if(e.key==='Escape'&&stage.classList.contains('zoom'))zoom.click()};
  const panel=document.createElement('div');
  panel.className='panel';
  caption.replaceWith(panel);
  panel.innerHTML='<header><button aria-label="Previous exhibit">‹</button><button aria-label="Gallery options">•••</button></header><h3>Samyak Dhawale</h3><p class="bio">I study Information Technology at KITS Ramtek. My work spans Python APIs, applied machine learning and web development. Explore my internships and the tools I use.</p>';
  panel.append(caption);
  stage.insertAdjacentHTML('beforeend','<button class="portrait" aria-label="View full timeline"></button><button class="save"></button><div class="dock"></div><div class="dots"></div><div class="popup" hidden></div>');
  const get=s=>stage.querySelector(s), pop=get('.popup'),save=get('.save');
  const saved=new Set();
  let motion=!reduced, auto=!reduced, lastAction=performance.now();
  for(const event of ['pointermove','pointerdown','pointerup','keydown','click']){
    stage.addEventListener(event,()=>lastAction=performance.now(),{passive:true});
  }
  const visibility=new IntersectionObserver(([entry])=>{
    clearInterval(rotate);
    if(entry.isIntersecting){
      lastAction=performance.now();
      rotate=setInterval(()=>{
        if(auto && performance.now()-lastAction>6000 && pop.hidden && !stage.matches(':active'))
          pieces[active].draw(6);
      },410);
    }
  });
  let rotate;
  visibility.observe(stage);
  const paths=['M3 11L12 3L21 11V21H15V14H9V21H3Z','M16 16L22 22 M18 10A8 8 0 1 1 2 10A8 8 0 1 1 18 10','M2 8L12 2L22 8ZM5 10V19M12 10V19M19 10V19M2 21H22','M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M15 9A3 3 0 1 1 9 9A3 3 0 1 1 15 9M6 19Q12 12 18 19'];
  get('.dock').innerHTML=paths.map((d,i)=>'<button aria-label="'+['Home','Search','My gallery','Settings'][i]+'"><svg viewBox="0 0 24 24"><path d="'+d+'"/></svg></button>').join('');
  get('.dots').innerHTML=entries.map(([title],i)=>'<button aria-label="'+title+'" data-index="'+i+'"></button>').join('');
  function refresh(){
    save.textContent=saved.has(active)?'Remove from gallery':'Add to my gallery';
    [...get('.dots').children].forEach((b,i)=>b.setAttribute('aria-current',i===active));
  }
  function menu(mode){
    if(!pop.hidden&&pop.dataset.mode===mode){pop.hidden=true;return}
    pop.hidden=false;pop.dataset.mode=mode;
    if(mode==='settings'){
      pop.innerHTML='<button>Follow pointer · '+(motion?'On':'Off')+'</button><button>Reset rotation</button><button>Idle rotation · '+(auto?'On':'Off')+'</button><a href="#career-list">Full timeline & skills ↓</a>';
      pop.firstChild.onclick=()=>{motion=!motion;reset();pop.hidden=true};
      pop.children[2].onclick=()=>{auto=!auto;pop.hidden=true};
      pop.children[1].onclick=()=>{pieces[active].reset();pop.hidden=true};
      return;
    }
    pop.innerHTML=mode==='search'?'<input type=search placeholder="Search experience and skills" aria-label="Search experience and skills">':'My gallery';
    entries.forEach(([title],i)=>{
      if(mode==='mine'&&!saved.has(i))return;
      pop.insertAdjacentHTML('beforeend','<button data-index="'+i+'">'+title+'</button>');
    });
    if(mode==='mine'&&!saved.size)pop.append(' · No saved exhibits yet');
    if(mode==='search'){
      pop.firstChild.focus({preventScroll:true});
      pop.firstChild.oninput=e=>pop.querySelectorAll('button').forEach(b=>b.style.display=entries[b.dataset.index].join(' ').toLowerCase().includes(e.target.value.toLowerCase())?'block':'none');
    }
  }
  stage.addEventListener('click',e=>{
    const b=e.target.closest('[data-index]');
    if(b)select(+b.dataset.index);
    if(!e.target.closest('.popup,.dock,header'))pop.hidden=true;
  });
  get('.dock').onclick=e=>{
    const i=[...get('.dock').children].indexOf(e.target.closest('button'));
    if(i===0){if(stage.classList.contains('zoom'))zoom.click();select(0);pieces[0].reset()}
    if(i>0)menu(['','search','mine','settings'][i]);
  };
  save.onclick=()=>{if(saved.has(active))saved.delete(active);else saved.add(active);refresh()};
  panel.querySelector('button').onclick=()=>select(active-1);
  panel.querySelector('button:last-child').onclick=()=>menu('settings');
  get('.portrait').onclick=()=>document.querySelector('#career-list').scrollIntoView();
  function reset(){stage.style.setProperty('--mx',0);stage.style.setProperty('--my',0)}
  stage.onpointerleave=reset;
  stage.onpointermove=e=>{
    if(!motion||e.pointerType==='touch')return;
    const r=stage.getBoundingClientRect();
    stage.style.setProperty('--mx',2*(e.clientX-r.left)/r.width-1);
    stage.style.setProperty('--my',2*(e.clientY-r.top)/r.height-1);
  };
  select(0);

  const observer=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)return;
    observer.disconnect();
    pieces.forEach(({sheet},i)=>sheet.src='gallery/'+(i+1)+'.webp');
  },{rootMargin:'450px'});
  observer.observe(stage);
})();
