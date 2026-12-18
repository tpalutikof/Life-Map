/* stickers */
let decor=false,selStk=null;
const stickers=()=>by('sticker').filter(s=>(s.lay||'wide')===LAY());
let stkDrag=false;
function stkPos(s,L){if(s.anc){const c=document.querySelector(`[data-hs="${s.anc}"]`);if(!c)return null;const r=c.getBoundingClientRect();if(s.cor){const bx=s.cor[1]==='r'?r.right:r.left,by=s.cor[0]==='b'?r.bottom:r.top;return{l:bx-L.left+(+s.x||0)/100*L.width,t:by-L.top+(+s.y||0)}}return{l:r.left-L.left+(+s.x||0)/100*r.width,t:r.top-L.top+(+s.y||0)}}return{l:(+s.x||0)/100*L.width,t:+s.y||0}}
function drawStickers(){const L=$('stk');if(!L)return;
  if(view!=='home'){L.innerHTML='';return}
  const LR=L.getBoundingClientRect();
  L.innerHTML=stickers().map(s=>({s,p:stkPos(s,LR)})).filter(x=>x.p).map(({s,p})=>`<div class="stk ${s.front?'front':''} ${decor&&selStk===s.id?'sel':''}" data-stk="${esc(s.id)}" style="left:${p.l.toFixed(1)}px;top:${p.t.toFixed(1)}px;width:${+s.sw||20}%;transform:rotate(${+s.rot||0}deg)"><img src="${blob(s.img)}" alt="" draggable="false">${decor&&selStk===s.id?'<i class="hdl hsc" data-h="scale"></i><i class="hdl hr" data-h="rot"></i>':''}</div>`).join('');
  drawDecorBar()}
function drawDecorBar(){const b=$('decorbar');if(!b)return;b.hidden=!decor||view!=='home';if(!decor)return;const s=selStk&&get(selStk);
  b.innerHTML=s?`<span>Sticker</span><button class="chip" data-sa="layer">${s.front?'Send behind cards':'Bring in front'}</button><button class="chip" data-sa="dup">Duplicate</button><button class="chip" data-sa="del">Delete</button><button class="chip" data-sa="desel">Done with it</button>`
  :`<span>Decorating</span><label class="chip" style="display:inline-grid;place-items:center;cursor:pointer">+ Sticker<input type="file" accept="image/*" multiple hidden id="stkadd"></label>${LAY()==='phone'&&by('sticker').some(s=>(s.lay||'wide')==='wide')?'<button class="chip" data-sa="copystk">Copy laptop stickers</button>':''}<button class="chip pri" data-sa="done">Done</button>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-sa]');if(!b)return;const a=b.dataset.sa,s=selStk&&get(selStk);
  if(a==='done'){decor=false;selStk=null;document.body.classList.remove('decor');render()}
  else if(a==='arrange')openArrange();
  else if(a==='desel'){selStk=null;drawStickers()}
  else if(s&&a==='layer'){put({...s,front:!s.front});if(s.front)selStk=null;toast(s.front?'Sent behind the cards.':'Brought in front.',false)}
  else if(s&&a==='dup'){const id=uid();put({...s,id,x:Math.min(80,(+s.x||0)+4),y:(+s.y||0)+30});selStk=id}
  else if(s&&a==='del'){selStk=null;drop(s)}
  else if(a==='copystk'){const W0=by('sticker').filter(x=>(x.lay||'wide')==='wide');putMany(W0.map(x=>({...x,id:uid(),lay:'phone'})));toast(`Copied ${W0.length} sticker${W0.length===1?'':'s'}. Drag them where you like.`,false)}});
document.addEventListener('change',async e=>{if(e.target.id!=='stkadd')return;if(!assets){toast('Uploads aren’t available right now.',false);return}
  const L=$('stk').getBoundingClientRect(),y0=Math.max(0,window.innerHeight*0.3-L.top);
  for(const [i,f] of [...e.target.files].entries()){try{const big=f.type==='image/jpeg'&&f.size>1.5e6;const r=await assets.upload(big?await shrink(f,1200):f);const id=uid();put({id,sec:'sticker',lay:LAY(),img:r.id,x:30+i*6,y:Math.round(y0+i*30),sw:30,rot:(Math.random()*16-8).toFixed(1)});selStk=id}catch(err){toast('That sticker didn’t upload. Try a PNG or GIF.',false)}}
  drawStickers();setTimeout(()=>document.querySelector('.stk.sel')?.scrollIntoView({block:'center',behavior:'smooth'}),60)});
function startDecor(){decor=true;document.body.classList.add('decor');location.hash!=='#home'?location.hash='home':render();setTimeout(()=>toast('Add stickers, drag them around, pinch or use the handles to resize and rotate.',false),300)}
/* where a dropped sticker belongs: the Home card under its middle, else the page */
function stkAnchor(el,l,t){const L=$('stk').getBoundingClientRect(),cx=L.left+l+el.offsetWidth/2,cy=L.top+t+el.offsetHeight/2;
  for(const c of document.querySelectorAll('[data-hs]')){const r=c.getBoundingClientRect();if(cx>=r.left&&cx<=r.right&&cy>=r.top&&cy<=r.bottom){const cor=(cy-r.top<r.height/2?'t':'b')+(cx-r.left<r.width/2?'l':'r'),bx=(cor[1]==='r'?r.right:r.left)-L.left,by=(cor[0]==='b'?r.bottom:r.top)-L.top;return{anc:c.dataset.hs,cor,x:+((l-bx)/L.width*100).toFixed(2),y:Math.round(t-by)}}}
  return{anc:'',x:+(l/L.width*100).toFixed(2),y:Math.round(t)}}
new ResizeObserver(()=>{if(view==='home'&&!stkDrag)drawStickers()}).observe($('view'));
/* sticker gestures */
{const pts=new Map();let g=null;
 const L=()=>$('stk').getBoundingClientRect();
 document.addEventListener('pointerdown',e=>{if(!decor)return;const el=e.target.closest('.stk');if(!el)return;e.preventDefault();
   const id=el.dataset.stk;let el2=el;if(selStk!==id){selStk=id;drawStickers();el2=document.querySelector(`[data-stk="${id}"]`)}const el_=el2;
   el_.setPointerCapture?.(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
   const s=get(id),r=L(),b=el_.getBoundingClientRect(),cx=b.left+b.width/2,cy=b.top+b.height/2;
   stkDrag=true;g={id,el:el_,h:e.target.dataset.h||'move',l0:el_.offsetLeft,t0:el_.offsetTop,x:+s.x,y:+s.y,sw:+s.sw||20,rot:+s.rot||0,sx:e.clientX,sy:e.clientY,cx,cy,W:r.width,d0:Math.hypot(e.clientX-cx,e.clientY-cy),a0:Math.atan2(e.clientY-cy,e.clientX-cx)};
   if(pts.size===2){const[p,q]=[...pts.values()];g.h='pinch';g.pd=Math.hypot(p.x-q.x,p.y-q.y);g.pa=Math.atan2(q.y-p.y,q.x-p.x)}});
 document.addEventListener('pointermove',e=>{if(!g||!pts.has(e.pointerId))return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});const st=g.el.style;
   if(g.h==='move'&&pts.size===1){g.nl=g.l0+(e.clientX-g.sx);g.nt=g.t0+(e.clientY-g.sy);st.left=g.nl+'px';st.top=g.nt+'px'}
   else if(g.h==='scale'){g.nsw=Math.max(4,Math.min(100,g.sw*Math.hypot(e.clientX-g.cx,e.clientY-g.cy)/g.d0));st.width=g.nsw+'%'}
   else if(g.h==='rot'){g.nrot=g.rot+(Math.atan2(e.clientY-g.cy,e.clientX-g.cx)-g.a0)*180/Math.PI;st.transform=`rotate(${g.nrot}deg)`}
   else if(g.h==='pinch'&&pts.size===2){const[p,q]=[...pts.values()];g.nsw=Math.max(4,Math.min(100,g.sw*Math.hypot(p.x-q.x,p.y-q.y)/g.pd));g.nrot=g.rot+(Math.atan2(q.y-p.y,q.x-p.x)-g.pa)*180/Math.PI;st.width=g.nsw+'%';st.transform=`rotate(${g.nrot}deg)`}});
 const end=e=>{if(!pts.has(e.pointerId))return;pts.delete(e.pointerId);stkDrag=false;if(pts.size||!g)return;const s=get(g.id);if(s){const n={...s};if(g.nl!=null){Object.assign(n,stkAnchor(g.el,g.nl,g.nt));if(!n.anc){delete n.anc;delete n.cor}}if(g.nsw!=null)n.sw=+g.nsw.toFixed(2);if(g.nrot!=null)n.rot=+g.nrot.toFixed(1);if(JSON.stringify(n)!==JSON.stringify(s))put(n)}g=null};
 document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end);
 document.addEventListener('click',e=>{if(decor&&selStk&&!e.target.closest('.stk,#decorbar,#ov,.toast'))selStk=null,drawStickers()},true);}