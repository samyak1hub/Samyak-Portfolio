(()=>{'use strict';const frame=document.querySelector('#dragon-frame'),hero=document.querySelector('#dragon');if(!frame||!hero)return;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;const allowed=new Set(['profile-intro','work','open-source','archive','about','credentials','lab','contact']);
function go(id){if(!allowed.has(id))return;const el=document.getElementById(id);if(!el)return;el.scrollIntoView({behavior:reduced?'instant':'smooth',block:'start'});history.replaceState(null,'','#'+id)}
window.addEventListener('message',e=>{if(e.source!==frame.contentWindow||e.origin!==location.origin||e.data?.type!=='embers:section')return;go(e.data.id)});
function update(visible){frame.contentWindow?.postMessage({type:'embers:visibility',visible},location.origin)}
if('IntersectionObserver' in window){
 const threshold=.02;
 const io=new IntersectionObserver(entries=>update(entries.at(-1).intersectionRatio>=threshold),{threshold});
 io.observe(hero);
 frame.addEventListener('load',()=>{
  const bounds=hero.getBoundingClientRect();
  const visible=Math.min(bounds.bottom,innerHeight)-Math.max(bounds.top,0);
  update(visible>=bounds.height*threshold);
 });
}
})();
