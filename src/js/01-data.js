{
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const pd=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const today=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
const T=()=>ymd(today());
const add=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ymd(d)};
const dd=s=>Math.round((pd(s)-today())/864e5);
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MONL=['January','February','March','April','May','June','July','August','September','October','November','December'];
const WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const nice=s=>{const d=pd(s);return WD[d.getDay()]+' '+d.getDate()+' '+MON[d.getMonth()]};
const ago=n=>n===0?'today':n===1?'yesterday':n+' days ago';
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const KEYS=['sec','title','note','date','time','last','prog','done','people','hobby','look','every','bday','snooze','ts','kind','rows','sets','img','skin','cover','status','phd','phdTitle','phdStart','phdEnd','easy','doneAt','end','jarGoal','xpw','skill','ingredients','method','mins','serves','tags','recipe','ach','custom','home','w','n','x','y','sw','rot','front','frame','colour','quest','bike','cost','from','sid','km','secs','elev','gear','poly','stype','stravaGear','homeP','lay','anc','bg','bgP','bgdim','cardop','frost','cor','nophone','caldue','mythemes','fontfiles','vlay','vlayP','logged','loc','jarStyle','harv','ndis','conn','compact','con'];
const clean=o=>{const r={};for(const k of KEYS){const v=o[k];if(v!==undefined&&v!==null&&v!==''&&!(Array.isArray(v)&&!v.length))r[k]=v}return r};
const AV=['#d9622b','#2f7d3e','#1d74b8','#c2366f','#7a5bc2','#a07a10','#0f8a83'];
const avc=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))|0;return AV[Math.abs(h)%AV.length]};
const ini=s=>String(s).trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
const blob=id=>(window.SITE?'_blob/':'/_blob/')+encodeURIComponent(id);
const avatar=(p,s)=>`<span class="av" style="--a:${avc(p.title)};${s?'--s:'+s+'px':''}" title="${esc(p.title)}">${p.img?`<img src="${blob(p.img)}" alt="">`:esc(ini(p.title))}</span>`;

let rangeMode=false,rangeA=null;
let items=[],db=null,mode='wait',lastDel=null,view='home',calM=null,selDay=null;
const by=s=>items.filter(x=>x.sec===s);
const get=id=>items.find(x=>x.id===id);
const people=()=>by('people').sort((a,b)=>a.title.localeCompare(b.title));

/* derived */
/* a hobby session logged with "Did it" is a record, not a plan: it counts for the jar and the hobby, but stays off the calendar */
const isLog=e=>!!e.hobby&&(e.log||(!e.time&&!e.people?.length&&!e.note&&!e.loc&&!e.end&&!e.rep));
function evRange(a,b,home){
  const r=by('event').filter(e=>e.date&&e.date<=b&&(e.end||e.date)>=a&&!isLog(e));
  if(extEv.length){const hid=new Set(extFeeds.filter(f=>f.home===false).map(f=>f.id));
    for(const x of extEv)if(x.date<=b&&(x.end||x.date)>=a&&!(home&&hid.has(x.fid))&&!r.some(m=>m.date===x.date&&sameThing(m.title,x.title)))r.push({...x,ext:true})}
  for(const m of by('phdms'))if(m.date&&!m.done&&m.date>=a&&m.date<=b)r.push({...m,look:true});
  const y0=+a.slice(0,4),y1=+b.slice(0,4);
  for(const p of by('people'))if(p.bday)for(let y=y0;y<=y1;y++){const d=y+p.bday.slice(4);if(d>=a&&d<=b)r.push({id:'bd-'+p.id,bd:p.id,title:p.title+"'s birthday",date:d,people:[p.id],look:true})}
  return r.sort((x,y)=>(x.date+(x.time||'')).localeCompare(y.date+(y.time||'')));
}
const evCol=e=>e.ext?(e.col||'var(--mut)'):e.bd?'var(--pnk)':e.look?'var(--cov)':e.people?.length?'var(--pnk)':e.hobby?'var(--grn)':'var(--blu)';
function seen(p){let d=p.last||'';for(const e of by('event'))if(e.date<=T()&&e.people?.includes(p.id)&&e.date>d)d=e.date;return d||null}
function nextWith(p){return evRange(T(),add(T(),365)).find(e=>!e.bd&&!e.logged&&e.people?.includes(p.id))}
function hobLast(h){let d=h.last||'';for(const e of by('event'))if(e.hobby===h.id&&e.date<=T()&&e.date>d)d=e.date;return d||null}
function hobDays(h){const s=new Set();if(h.last)s.add(h.last);for(const e of by('event'))if(e.hobby===h.id)s.add(e.date);const t=(h.title||'').toLowerCase();for(const a of by('sact')){if((a.stype==='run'&&/run|jog/.test(t))||(a.stype==='ride'&&/cycl|riding|road bike|ride/.test(t)))s.add(a.date)}return s}
function pplDates(p){const s=[];if(p.last)s.push(p.last);for(const e of by('event'))if(e.people?.includes(p.id)&&e.date<=T())s.push(e.date);return s}

/* heat: 0 cold .. 1 on fire */
const HS=['#5b8fd6','#4fb3a2','#f2c14e','#f07a2b','#d7263d'];
const hx=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
function hc(h){h=Math.max(0,Math.min(1,h));const p=h*(HS.length-1),i=Math.min(HS.length-2,Math.floor(p)),f=p-i,a=hx(HS[i]),b=hx(HS[i+1]);return '#'+a.map((v,j)=>Math.round(v+(b[j]-v)*f).toString(16).padStart(2,'0')).join('')}
const HL=h=>h<.15?'Cold':h<.35?'Cool':h<.6?'Warm':h<.85?'Hot':'On fire';
const decay=(ds,tau)=>ds.reduce((s,d)=>{const a=-dd(d);return a>=0?s+Math.exp(-a/tau):s},0);
const hobHeat=h=>1-Math.exp(-decay([...hobDays(h)],10)/2.2);
const pplHeat=p=>1-Math.exp(-decay(pplDates(p),(+p.every||21)/1.5)/1.6);
const dueHeat=n=>n<0?0:Math.pow(Math.max(0,1-n/30),1.5);
const heatBar=h=>`<div class="heat" title="${HL(h)}"><i style="width:${Math.max(3,h*100)}%;background-size:${(100/Math.max(.03,h)).toFixed(0)}% 100%"></i></div>`;
const heatTag=h=>`<span class="htag" style="--h:${hc(h)}">${HL(h)}</span>`;
function streak(days){let w=0;for(;;w++){let hit=false;for(let i=0;i<7;i++)if(days.has(add(T(),-(w*7+i)))){hit=true;break}if(!hit)break}return w}

/* storage */
const LS='tommy-life-map-2';
function saveLocal(){try{localStorage.setItem(LS,JSON.stringify(items))}catch(e){}}
async function put(it){
  it.ts=Date.now();const i=items.findIndex(x=>x.id===it.id);if(i<0)items.push(it);else items[i]=it;render();
  if(mode==='db')queue(it.id,{op:'set',data:clean(it)});else saveLocal();
}
const IC={list:'<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  slides:'<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><rect x="3.5" y="3" width="13" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="7" cy="17" r="1.3" fill="currentColor"/><circle cx="10" cy="17" r="1.3" fill="currentColor"/><circle cx="13" cy="17" r="1.3" fill="currentColor"/></svg>',
  grid:'<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><rect x="3" y="3" width="6" height="6" rx="1.5" fill="currentColor"/><rect x="11" y="3" width="6" height="6" rx="1.5" fill="currentColor"/><rect x="3" y="11" width="6" height="6" rx="1.5" fill="currentColor"/><rect x="11" y="11" width="6" height="6" rx="1.5" fill="currentColor"/></svg>',
  prev:'<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M12.5 4.5 7 10l5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  next:'<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M7.5 4.5 13 10l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  board:'<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><rect x="2.5" y="3" width="4" height="14" rx="1.2" fill="currentColor"/><rect x="8" y="3" width="4" height="9" rx="1.2" fill="currentColor"/><rect x="13.5" y="3" width="4" height="11" rx="1.2" fill="currentColor"/></svg>',
  card:'<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><rect x="3" y="3" width="14" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6 8h8M6 12h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  x:'<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="M5 5l10 10M15 5 5 15" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'};
/* one view switch for every box that can show things more than one way: both choices shown, the current one lit */
const VTI={board:['Board',()=>IC.board],list:['List',()=>IC.list],grid:['Tiles',()=>IC.grid],slides:['Slideshow',()=>IC.slides],cards:['Big cards',()=>IC.card]};
/* one small button showing how the box looks now; tap it and it flips to the next way */
const vtog=(key,cur,modes)=>{const i=Math.max(0,modes.indexOf(cur)),nx=modes[(i+1)%modes.length];return `<button type="button" class="vt1" data-vt="${key}:${nx}" aria-label="Showing as ${VTI[modes[i]][0].toLowerCase()}. Switch to ${VTI[nx][0].toLowerCase()}" title="${VTI[modes[i]][0]} · tap for ${VTI[nx][0].toLowerCase()}">${VTI[modes[i]][1]()}</button>`};
document.addEventListener('click',e=>{const b=e.target.closest('[data-vt]');if(!b)return;const[k,m]=b.dataset.vt.split(':');const w=W();if(w[k]?.mode!==m)saveW({[k]:{...(w[k]||{}),mode:m}})});
/* compact lists: show 4, then "Show N more" */
const clOpen=new Set(),CLN=4;
const clCls=k=>`clist ${clOpen.has(k)?'open':''}`;
const clMore=(k,n)=>n>CLN?`<button type="button" class="lnk cmore" data-clmore="${k}">${clOpen.has(k)?'Show less':`Show ${n-CLN} more`}</button>`:'';
document.addEventListener('click',e=>{let b;if(b=e.target.closest('[data-clmore]')){const k=b.dataset.clmore;clOpen.has(k)?clOpen.delete(k):clOpen.add(k);render();return}
  if(e.target.closest('[data-inbclear]')){const inb=by('inbox');if(!inb.length||!confirm(`Clear all ${inb.length} thought${inb.length>1?'s':''} from your dump? This can’t be undone.`))return;
    const ids=new Set(inb.map(x=>x.id));items=items.filter(x=>!ids.has(x.id));if(mode==='db')for(const id of ids)queue(id,{op:'del'});else saveLocal();render();toast('Dump cleared.')}});
async function drop(it,quiet){
  if(it.sec==='hobbies'){for(const e of by('event').filter(e=>e.hobby===it.id)){if(e.people?.length||e.date>T())put({...e,hobby:undefined});else{items=items.filter(x=>x.id!==e.id);if(mode==='db')queue(e.id,{op:'del'})}}}
  lastDel={...it};items=items.filter(x=>x.id!==it.id);render();if(!quiet)toast('Deleted "'+it.title+'"');
  if(mode==='db')queue(it.id,{op:'del'});else saveLocal();
}
const status=t=>$('status').textContent=t;
/* offline-safe sync: every change waits in this browser until the server confirms it */
const PQ='tommy-life-map-pending';
let pend={};try{pend=JSON.parse(localStorage.getItem(PQ))||{}}catch(e){}
const savePend=()=>{try{localStorage.setItem(PQ,JSON.stringify(pend))}catch(e){}badge()};
function queue(id,ch){pend[id]={...ch,at:Date.now()};savePend();flush()}
const timeout=(p,ms)=>Promise.race([p,new Promise((_,r)=>setTimeout(()=>r(new Error('timeout')),ms))]);
let flushing=false;
async function flush(){
  if(flushing||!db||mode!=='db'||!navigator.onLine)return badge();
  flushing=true;
  for(const id of Object.keys(pend)){const ch=pend[id];
    try{const ref=db.doc('items/'+id);await timeout(ch.op==='del'?ref.delete():ref.set(ch.data),10000);
      if(pend[id]&&pend[id].at===ch.at)delete pend[id];savePend()}
    catch(e){break}}
  flushing=false;badge();
}
function overlay(list){const m=new Map(list.map(x=>[x.id,x]));for(const[id,ch]of Object.entries(pend)){if(ch.op==='del')m.delete(id);else m.set(id,norm({...ch.data,id}))}return[...m.values()]}
function badge(){const n=Object.keys(pend).length,b=$('sync');if(!b)return;
  b.hidden=!n&&navigator.onLine;b.className='sync '+(n?'wait':'off');
  b.textContent=n?`${n} change${n===1?'':'s'} waiting to sync${navigator.onLine?'…':' (offline)'}`:'Offline. Changes will sync when you reconnect'}
addEventListener('online',flush);addEventListener('offline',badge);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)flush()});
setInterval(()=>{if(Object.keys(pend).length)flush()},20000);
