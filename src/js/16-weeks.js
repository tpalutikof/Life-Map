/* ===== weekly look-back ===== */
function vWeeks(){
  const L=withBonus(xpLog()),goal=jarGoal(),cur0=weekOf(T());
  const first=L.length?weekOf(L[0].d):cur0;let out='';
  for(let i=0;i<26;i++){const a=add(cur0,-7*i);if(a<first&&i>0)break;const b=add(a,6),wk=L.filter(x=>x.d>=a&&x.d<=b),base=wk.filter(x=>x.k!=='jar'),xp=base.reduce((s,x)=>s+x.xp,0),full=xp>=goal;
    const ev=by('event').filter(e=>e.date>=a&&e.date<=b&&e.date<=T());
    const ppl=[...new Set(ev.flatMap(e=>e.people||[]))].map(get).filter(Boolean);
    /* every hobby you did this week and how many times, including sessions picked up from Strava and logs */
    const hob=by('hobbies').map(h=>({h,n:[...hobDays(h)].filter(d=>d>=a&&d<=b&&d<=T()).length})).filter(x=>x.n).sort((x,y)=>y.n-x.n);
    const meals=by('meal').filter(m=>m.date>=a&&m.date<=b),wins=by('wins').filter(w=>w.date>=a&&w.date<=b),wo=by('workout').filter(w=>w.date>=a&&w.date<=b).length;
    const pics=[...meals,...by('side')].filter(x=>x.img&&x.date>=a&&x.date<=b).slice(0,4);
    const doc=get('wk-'+a),label=i===0?'This week':i===1?'Last week':`Week of ${pd(a).getDate()} ${MON[pd(a).getMonth()]}`;
    const hs=hob.reduce((t,x)=>t+x.n,0),gd=jarStyle()==='garden';
    const facts=[base.length?`${base.length} ${gd?'fruit':'marbles'} · ${xp} XP${full?` · <b class="fulltag">${gd?'tree grown':'full jar'}</b>`:''}`:'',hs?`${hs} hobby session${hs>1?'s':''}`:'',wo?`${wo} workout${wo>1?'s':''}`:'',meals.length?`${meals.length} meal${meals.length>1?'s':''} cooked`:''].filter(Boolean).join(' · ');
    out+=`<article class="wkc ${full?'full':''}"><div class="wkh"><h3>${label}</h3><span>${pd(a).getDate()} ${MON[pd(a).getMonth()]} – ${pd(b).getDate()} ${MON[pd(b).getMonth()]}</span></div>
    ${facts?`<p class="wkf">${facts}</p>`:'<p class="wkf">A quiet week.</p>'}
    ${ppl.length?`<div class="wkr"><span>Saw</span><div class="avs">${ppl.map(p=>avatar(p,30)).join('')}</div><em>${ppl.map(p=>esc(p.title)).join(', ')}</em></div>`:''}
    ${hob.length?`<div class="wkr"><span>Did</span><div class="wkh2">${hob.map(({h,n})=>`<span class="wkhc" style="--c:${hc(hobHeat(h))}">${esc(h.title)}${n>1?` <b>×${n}</b>`:''}</span>`).join('')}</div></div>`:''}
    ${LX.sp?.weekTop?.[a]?`<div class="wkr"><span>Played</span><em>Mostly ${esc(LX.sp.weekTop[a])}</em></div>`:''}
    ${(LX.lb||[]).some(f=>f.date>=a&&f.date<=b)?`<div class="wkr"><span>Watched</span><em>${LX.lb.filter(f=>f.date>=a&&f.date<=b).map(f=>esc(f.title)+(f.rating?' '+stars(f.rating):'')).join(', ')}</em></div>`:''}
    ${wins.length?`<div class="wkr"><span>Good things</span><em>${wins.map(w=>esc(w.title)).join(' · ')}</em></div>`:''}
    ${pics.length?`<div class="wkp">${pics.map(x=>`<img src="${blob(x.img)}" alt="">`).join('')}</div>`:''}
    ${doc?.note?`<blockquote class="wkq">${esc(doc.note)}<button class="chip" data-wkedit="${a}">Edit</button></blockquote>`:`<form class="wkform" data-wk="${a}"><input name="t" placeholder="${i===0?'Best bit of this week so far…':'Best bit of the week…'}" aria-label="Best bit of the week"><button class="btn" type="submit">Save</button></form>`}
    </article>`}
  return `<div class="hd"><h2>Weekly look-back</h2></div><p class="sub">Each week, written down. Add one line about the best bit: it earns +${xpv('reflect')} XP and builds a record of good weeks to scroll back through.</p><div class="wkl">${out}</div>`}
document.addEventListener('submit',e=>{const f=e.target.closest('[data-wk]');if(!f)return;e.preventDefault();const v=f.t.value.trim();if(!v)return;const a=f.dataset.wk,old=get('wk-'+a);put({...(old||{}),id:'wk-'+a,sec:'week',title:'Look-back',date:old?.date||T(),note:v});toast('Look-back saved.',false)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-wkedit]');if(!b)return;const d=get('wk-'+b.dataset.wkedit);if(!d)return;
  const q=b.closest('.wkq');q.outerHTML=`<form class="wkform" data-wk="${b.dataset.wkedit}"><input name="t" value="${esc(d.note)}" aria-label="Best bit of the week"><button class="btn" type="submit">Save</button></form>`});

const nTarget=()=>$('nslot')||$('nudges');
let nIdx=0,nPause=0;const NCYCLE=9000;
function nCount(){return document.querySelectorAll('[data-ndot]').length}
setInterval(()=>{const n=nCount();if(view!=='home'||cur||document.hidden||n<2||Date.now()<nPause||document.querySelector('.nbox:hover,.nbox:focus-within'))return;
  nIdx=(nIdx+1)%n;nTarget().innerHTML=nudges();const b=document.querySelector('.nbb');if(b)b.classList.add('fadein')},NCYCLE);
const nHold=()=>{nPause=Date.now()+20000;document.querySelector('.nbox')?.classList.add('held')};
document.addEventListener('pointerdown',e=>{if(e.target.closest('.nbox'))nHold()});
document.addEventListener('focusin',e=>{if(e.target.closest('.nbox'))nHold()});
document.addEventListener('click',e=>{let b;
  if(b=e.target.closest('[data-ndot]')){nIdx=+b.dataset.ndot;nTarget().innerHTML=nudges();nHold();return}
  if(b=e.target.closest('[data-nstep]')){nIdx+= +b.dataset.nstep;nTarget().innerHTML=nudges();nHold();return}
  if(b=e.target.closest('[data-ntab]')){const k=b.dataset.ntab,order=['week','train','people','hobby'];
    const tmp=view;const html=nudges();// recompute counts to find first index of topic
    const box=document.createElement('div');box.innerHTML=html;
    const counts={};for(const t of box.querySelectorAll('[data-ntab]'))counts[t.dataset.ntab]=+t.querySelector('span').textContent;
    let i=0;for(const o of order){if(o===k)break;i+=counts[o]||0}nIdx=i;nTarget().innerHTML=nudges();nHold()}});