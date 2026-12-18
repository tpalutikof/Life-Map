/* ===== personal Home: arrangeable sections, widgets, stickers ===== */
const HSEC={reminders:['Reminders','l'],dice:['Side-quest dice','l'],lists:['To do / dump / goals','l'],hot:['What’s hot','m'],jar:['This week’s jar','m'],quests:['Current quests','l'],
 status:['Status (MSN style)','m'],frame:['Photo frame','s'],notes:['Notes','m'],countdown:['Countdown','s'],strava:['Runs & rides (Strava)','m'],buttons:['Buttons','l'],counter:['Visits (hit counter)','s'],bikes:['Bikes (garage)','m'],folks:['People','m'],music:['Music (Spotify)','m'],films:['Films (Letterboxd)','m'],weather:['Weather','s'],papers:['Papers (Zotero)','m'],chart:['Graph','m'],chart2:['Graph 2','m']};
const SZN={s:'Small',m:'Medium',l:'Large',w:'Strip'};
/* two layouts: phone-sized screens keep their own Home arrangement and stickers */
const LKQ=matchMedia('(max-width:700px)'),LAY=()=>LKQ.matches?'phone':'wide';
LKQ.addEventListener?.('change',()=>{selStk=null;render()});
function homeRaw(){const s=setDoc();return LAY()==='phone'&&s.homeP?s.homeP:(s.home||{})}
const szOf=(c,k)=>{const v=c.size[k];return v==='half'?'m':v==='full'?'l':SZN[v]?v:(c.def?.[k]||HSEC[k]?.[1]||'l')};
const HDEF=['reminders','dice','lists','hot','jar','quests'];
function homeCfg(){const h0=homeRaw(),uq=a=>a?[...new Set(a)]:a,h={...h0,order:uq(h0.order),hidden:uq(h0.hidden)};const order=[...(h.order||HDEF)];for(const k of Object.keys(HSEC))if(!order.includes(k))order.push(k);
  const known=h.order||HDEF;return{order,hidden:h.hidden?[...h.hidden,...Object.keys(HSEC).filter(k=>!known.includes(k)&&!h.hidden.includes(k))]:Object.keys(HSEC).filter(k=>!HDEF.includes(k)),size:h.size||{},side:h.side||{},weeks:h.weeks!==false,wkn:[2,4,6,8].includes(+h.wkn)?+h.wkn:8,titles:h.titles||{},pack:!!h.pack,st:h.st||{},col:h.col||{}}}
const W=()=>setDoc().w||{};
function saveW(patch){const s=setDoc();put({...s,w:{...(s.w||{}),...patch}})}
function saveHome(patch){const s=setDoc(),c=homeCfg();put({...s,[LAY()==='phone'?'homeP':'home']:{order:c.order,hidden:c.hidden,size:c.size,side:c.side,weeks:c.weeks,wkn:c.wkn,titles:c.titles,pack:c.pack,st:c.st,col:c.col,...patch}})}
const wHead=(t,k)=>`<div class="hd"><h2>${t}</h2><button class="chip" data-wedit="${k}">Edit</button></div>`;
function wStatus(){const s=W().status||{},nw=LX.sp?.now,lf=LX.lb?.[0];const rows=[['Listening to',nw?.playing?`${nw.track} – ${nw.artist}`:s.music||(nw?`${nw.track} – ${nw.artist}`:'')],['Watching',s.watching||(lf&&lf.date>=add(T(),-14)?`${lf.title}${lf.rating?' '+stars(lf.rating):''}`:'')],['Reading',s.reading],['Playing',s.playing],['Mood',s.mood]].filter(r=>r[1]);
  return `<section class="msn">${wHead('Status','status')}<div class="msnb"><span class="msnav">${avatar({title:'Tommy',img:s.img},52)}<i class="msndot"></i></span><div><b>Tommy</b> <small>(Online)</small><p class="msnmsg">${s.msg?esc(s.msg):'<span style="color:var(--mut)">Set a personal message…</span>'}</p></div></div>${rows.length?`<dl class="msnr" data-more="1">${rows.map(([a,b])=>`<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>`:''}</section>`}
function wFrame(){const w=W(),ims=w.frame||[];return `<section class="pframe" data-wedit="frame" title="Tap to edit the photo frame" style="--pfc:${esc(w.frameCol||'#ffffff')}">${ims.length?`<div class="pfr">${ims.map((id,i)=>`<img src="${blob(id)}" alt="" class="${i===0?'on':''}">`).join('')}</div>`:'<p class="empty">Add a few photos and they’ll slowly cycle here.</p>'}</section>`}
function wNotes(){const n=W().notes||'';return `<section class="wnotes">${wHead('Notes','notes')}<div class="paper">${n?esc(n):'<span style="color:var(--mut)">Quotes, lyrics, scribbles…</span>'}</div></section>`}
function wCount(){const c=W().cd||{};const n=c.date?dd(c.date):null;return `<section class="wcd">${wHead('Countdown','countdown')}${c.date?`<div class="cdn">${n<0?'0':n}<small>${n===1?'day':'days'}</small></div><p class="cdt">${n<0?'Done: ':'until '}<b>${esc(c.title||'the big day')}</b> · ${nice(c.date)}</p>`:'<p class="empty">Pick a date to count down to.</p>'}</section>`}
function wButtons(){const ims=W().btns||[];return `<section class="wbtn" data-wedit="buttons" title="Tap to edit buttons">${ims.length?`<div class="bwall">${ims.map(id=>`<img src="${blob(id)}" alt="">`).join('')}</div>`:'<p class="empty">Add tiny 88×31 buttons, blinkies or badges. Save them from retro archives and upload here.</p>'}</section>`}
function wStrava(){const A=sacts();
  if(!A.length)return `<section class="wstr"><div class="hd"><h2>Runs &amp; rides</h2></div><p class="empty">Import your Strava activities on the Training page to fill this in.</p><a class="chip" href="#training" style="display:inline-grid;place-items:center;text-decoration:none">Go to Training</a></section>`;
  const mon=weekOf(T()),wk=A.filter(a=>a.date>=mon),run=wk.filter(isRun).reduce((s,a)=>s+a.km,0),ride=wk.filter(isRide).reduce((s,a)=>s+a.km,0),last=A[A.length-1],b5=bestEffort(A.filter(a=>a.date>=add(T(),-90)),5,4.8,7);
  return `<section class="wstr"><a class="hd" href="#training" style="text-decoration:none;color:inherit"><h2>Runs &amp; rides</h2></a>
  <div class="wsn"><div><b>${run.toFixed(1)}</b><small>km run</small></div><div><b>${ride.toFixed(1)}</b><small>km ridden</small></div><div class="w5"><b>${b5?fmtT(b5.t):'—'}</b><small>5k time</small></div></div>
  <p class="wsl" data-more="1">Latest: <b>${esc(last.title)}</b> · ${last.km} km · ${-dd(last.date)===0?'today':ago(-dd(last.date))}</p>
  <div class="xtra" data-more="2"><p class="wsh">Distance, last 8 weeks</p>${(({a,st})=>gBars(a,st,'km'))(weekBins(A.map(a=>[a.date,+a.km||0]),8))}</div>
  ${A.slice(-6,-1).reverse().map((a,i)=>`<p class="wsl wsr xtra" data-more="${3+i}">${isRide(a)?'Ride':'Run'} · <b>${esc(a.title)}</b> · ${a.km} km · ${nice(a.date)}</p>`).join('')}
</section>`}
function wCounter(){const n=get('counter')?.n||0;return `<section class="wctr"><div class="hd"><h2>Visits</h2></div><div class="odo">${String(n).padStart(6,'0').split('').map(d=>`<span>${d}</span>`).join('')}</div></section>`}
function homeSections(parts){const c=homeCfg();
  const html={...parts,strava:wStrava(),status:wStatus(),frame:wFrame(),notes:wNotes(),countdown:wCount(),buttons:wButtons(),counter:wCounter(),bikes:wBikes(),folks:wFolks(),music:wMusic(),films:wFilms(),weather:wWeather(),papers:wPapers(),chart:wChart('chart'),chart2:wChart('chart2')};
  return `<div class="hgrid ${c.pack?'pack':''}">${c.order.filter(k=>!c.hidden.includes(k)&&html[k]).map(k=>`<div class="hs ${szOf(c,k)} ${c.st[k]?'st':''}" style="${gcol(c,k)}" data-hs="${k}">${html[k]}</div>`).join('')}</div>`}
/* hold a card on the page (like an iPhone home screen) to rearrange right there */
let wig=false;
function wigOn(){if(cur||decor)return;if(view!=='home'&&!document.querySelector('#view .vgrid')){if(vB.length<2){toast('There’s only one section on this tab, so nothing to move.',false);return}AC().save({})}
  wig=true;document.body.classList.add('wiggle');navigator.vibrate?.(12);setTimeout(()=>{wigDecorate();wigBar()},30)}
function wigOff(){wig=false;document.body.classList.remove('wiggle');document.querySelectorAll('.wgc').forEach(x=>x.remove());$('wigbar')?.remove()}
function wigDecorate(){if(!wig)return;const A=AC(),c=A.c;for(const it of document.querySelectorAll('#view .hgrid>.hs')){it.querySelector(':scope>.wgc')?.remove();const k=it.dataset.hs,el=document.createElement('div');el.className='wgc';
  el.innerHTML=`<button type="button" data-wgsz="${esc(k)}" title="Change size">${SZN[szOf(c,k)]}</button><button type="button" data-wghide="${esc(k)}" aria-label="Hide ${esc(A.name(k))}" title="Hide">✕</button>`;it.append(el)}}
function wigBar(){if($('wigbar'))return;const b=document.createElement('div');b.id='wigbar';b.innerHTML='<span>Drag to move · tap the size to change it</span><button type="button" class="chip" data-wgmore>More</button><button type="button" class="chip pri" data-wgdone>Done</button>';document.body.append(b)}
{let lp=null,dg=null,eat=0;
 document.addEventListener('pointerdown',e=>{const h=e.target.closest('#view .hgrid>.hs');if(!h||e.button>0)return;
   if(!wig){if(e.target.closest('input,textarea,select,[contenteditable]'))return;lp={x:e.clientX,y:e.clientY,t:setTimeout(()=>{lp=null;eat=Date.now()+600;wigOn()},550)};return}
   if(e.target.closest('.wgc'))return;const r=h.getBoundingClientRect();dg={h,x:e.clientX,y:e.clientY,on:false,id:e.pointerId}});
 document.addEventListener('pointermove',e=>{if(lp&&Math.hypot(e.clientX-lp.x,e.clientY-lp.y)>10){clearTimeout(lp.t);lp=null}
   if(!dg||e.pointerId!==dg.id)return;
   if(!dg.on){if(Math.hypot(e.clientX-dg.x,e.clientY-dg.y)<6)return;dg.on=true;dg.h.classList.add('wgdrag');dg.g=document.createElement('div');dg.g.className='wgghost';dg.g.textContent=AC().name(dg.h.dataset.hs);document.body.append(dg.g)}
   e.preventDefault();dg.g.style.left=e.clientX+'px';dg.g.style.top=e.clientY+'px';
   if(e.clientY<70)scrollBy(0,-14);else if(e.clientY>innerHeight-90)scrollBy(0,14);
   const o=document.elementFromPoint(e.clientX,e.clientY)?.closest('#view .hgrid>.hs');if(!o||o===dg.h)return;const r=o.getBoundingClientRect(),full=o.classList.contains('l')||o.classList.contains('w')||r.width>o.parentElement.clientWidth*.9;
   const after=full?e.clientY>r.top+r.height/2:e.clientX>r.left+r.width/2;if(after?o.nextElementSibling!==dg.h:o.previousElementSibling!==dg.h){after?o.after(dg.h):o.before(dg.h)}},{passive:false});
 document.addEventListener('touchmove',e=>{if(dg?.on||(wig&&dg))e.preventDefault()},{passive:false});
 const up=e=>{if(lp){clearTimeout(lp.t);lp=null}if(!dg||e.pointerId!==dg.id)return;const x=dg;dg=null;if(!x.on)return;x.h.classList.remove('wgdrag');x.g.remove();eat=Date.now()+400;
   const A=AC(),vis=[...document.querySelectorAll('#view .hgrid>.hs')].map(h=>h.dataset.hs);A.save({order:[...vis,...A.c.order.filter(k=>!vis.includes(k))]})};
 document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
 document.addEventListener('click',e=>{if(eat){const on=Date.now()<eat;eat=0;if(on&&e.target.closest('#view .hs')){e.preventDefault();e.stopPropagation();return}}
   if(!wig)return;let b;
   if(b=e.target.closest('[data-wgsz]')){const A=AC(),c=A.c,k=b.dataset.wgsz;A.save({size:{...c.size,[k]:{s:'m',m:'l',l:'w',w:'s'}[szOf(c,k)]}});e.stopPropagation();return}
   if(b=e.target.closest('[data-wghide]')){const A=AC(),k=b.dataset.wghide;A.save({hidden:[...A.c.hidden,k]});toast('Hidden. Bring it back from Arrange.',false);e.stopPropagation();return}
   if(e.target.closest('[data-wgdone]')){wigOff();return}
   if(e.target.closest('[data-wgmore]')){wigOff();openArrange();return}
   if(e.target.closest('#view .hgrid>.hs')){e.preventDefault();e.stopPropagation()}},true);
 document.addEventListener('keydown',e=>{if(wig&&e.key==='Escape')wigOff()});
 document.addEventListener('contextmenu',e=>{if(e.target.closest('#view .hgrid>.hs')&&(wig||lp))e.preventDefault()})}