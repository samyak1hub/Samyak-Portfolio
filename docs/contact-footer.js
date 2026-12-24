(() => {
  const footer = document.querySelector('.portfolio-footer');
  if (!footer || !matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const art=footer.querySelector('.portfolio-footer-art');
  let frame=0, x=0, y=0;
  function update(){frame=0;art.style.setProperty('--footer-x',x+'px');art.style.setProperty('--footer-y',y+'px');}
  footer.addEventListener('pointermove',event=>{
    const b=footer.getBoundingClientRect();
    x=((event.clientX-b.left)/b.width-.5)*20;
    y=((event.clientY-b.top)/b.height-.5)*10;
    if(!frame)frame=requestAnimationFrame(update);
  },{passive:true});
  footer.addEventListener('pointerleave',()=>{x=y=0;if(!frame)frame=requestAnimationFrame(update);});
})();
