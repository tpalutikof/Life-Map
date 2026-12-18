/* ===== garage ===== */
const BST={riding:['Riding','var(--grn)'],building:['Building','var(--acc)'],project:['Project','var(--blu)'],donor:['Parts donor','var(--mut)'],selling:['For sale','var(--pnk)'],sold:['Sold','var(--mut)']};
const PST={need:['Need','var(--pnk)'],ordered:['Ordered','var(--acc)'],have:['Got it','var(--blu)'],fitted:['Fitted','var(--grn)']};
const money=n=>'£'+(Math.round(n*100)/100).toLocaleString('en-GB',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2});
const bikeParts=id=>by('part').filter(p=>p.bike===id),bikeJobs=id=>by('bjob').filter(j=>j.bike===id);
const bikeSvg=`<svg viewBox="0 0 64 40" width="64" height="40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="27" r="10"/><circle cx="51" cy="27" r="10"/><path d="M13 27 24 12h20l7 15M24 12l9 15h18M33 27 44 12M21 8h7M42 9l3-3h5"/></svg>`;
function vGarage(){
  const bs=by('bike'),order=Object.keys(BST);bs.sort((a,b)=>order.indexOf(a.status||'project')-order.indexOf(b.status||'project'));
  const parts=by('part'),spent=parts.filter(p=>p.status!=='need').reduce((s,p)=>s+(+p.cost||0),0),toSpend=parts.filter(p=>p.status==='need').reduce((s,p)=>s+(+p.cost||0),0),need=parts.filter(p=>p.status==='need').length;
  const cards=bs.map(b=>{const[sl,sc]=BST[b.status]||BST.project,js=bikeJobs(b.id),jd=js.filter(j=>j.done).length,ps=bikeParts(b.id),pn=ps.filter(p=>p.status==='need').length,q=b.quest&&get(b.quest);
    const bsp=ps.filter(p=>p.status!=='need').reduce((s,p)=>s+(+p.cost||0),0),mk=bikeKm(b);
    return `<button class="bk" data-bike="${esc(b.id)}" style="--c:${sc}">${b.img?`<img class="cimg" src="${blob(b.img)}" alt="">`:`<span class="bkph">${bikeSvg}</span>`}<span class="bkh"><b>${esc(b.title)}</b><span class="bst">${sl}</span></span>${b.frame||b.colour?`<span class="n">${esc([b.frame,b.colour].filter(Boolean).join(' · '))}</span>`:''}
    ${js.length?`<span class="bar"><i style="width:${jd/js.length*100}%"></i></span><span class="n">${jd} of ${js.length} jobs done</span>`:''}
    ${mk.km?`<span class="bkm">${Math.round(mk.km).toLocaleString()} km ridden${mk.since>=3000?' · <b>chain check due</b>':''}</span>`:''}<span class="n">${[ps.length?`${ps.length} part${ps.length>1?'s':''}${pn?` · ${pn} needed`:''}`:'',bsp?`${money(bsp)} spent`:'',q?`Quest ${+q.prog||0}%`:''].filter(Boolean).join(' · ')||'Tap to add parts and jobs'}</span></button>`}).join('');
  return `<div class="hd"><h2>Garage</h2><button class="chip pri" data-new="bike">+ Bike</button></div>
  <div class="tstats"><div><b>${bs.filter(b=>b.status!=='sold').length}</b>bikes</div><div><b>${need}</b>parts needed</div><div><b>${money(spent)}</b>spent</div><div><b>${money(toSpend)}</b>still to spend</div></div>
  <div class="bkg">${cards||'<p class="empty">Add your first bike.</p>'}</div>`}
function openBike(id){const b=get(id);if(!b)return;cur={jar:true,bike:id};const[sl,sc]=BST[b.status]||BST.project,q=b.quest&&get(b.quest);
  const ps=bikeParts(id).sort((x,y)=>Object.keys(PST).indexOf(x.status||'need')-Object.keys(PST).indexOf(y.status||'need')),js=bikeJobs(id).sort((x,y)=>!!x.done-!!y.done);
  const others=by('bike').filter(x=>x.id!==id),bsp=ps.filter(p=>p.status!=='need').reduce((s,p)=>s+(+p.cost||0),0),btd=ps.filter(p=>p.status==='need').reduce((s,p)=>s+(+p.cost||0),0);
  const donorParts=by('part').filter(p=>p.from===id);
  $('dTitle').textContent=b.title;
  $('dFields').innerHTML=`${b.img?`<img src="${blob(b.img)}" alt="" class="rimg">`:''}<p class="jsum"><span class="bst" style="--c:${sc}">${sl}</span> ${esc([b.frame,b.colour].filter(Boolean).join(' · '))}</p>${b.note?`<p style="margin:6px 0">${esc(b.note)}</p>`:''}
  ${(()=>{const mk=bikeKm(b);return mk.km?`<p style="margin:4px 0"><b>${Math.round(mk.km).toLocaleString()} km</b> ridden over ${mk.n} Strava ride${mk.n>1?'s':''}${mk.since>=3000?` · <b style="color:var(--pnk)">${Math.round(mk.since)} km since the last chain check</b>`:''}</p>`:(b.stravaGear?'':`<p class="n" style="color:var(--mut);font-size:13px;margin:4px 0">To count mileage, set this bike\u2019s Strava name in Edit bike.</p>`)})()}
  ${q?`<p class="n" style="color:var(--mut);font-size:14px;margin:4px 0">Linked quest: <b>${esc(q.title)}</b> · ${+q.prog||0}%</p>`:''}
  <h3 class="jday">Jobs <span>${js.filter(j=>j.done).length} / ${js.length}</span></h3>
  ${js.map(j=>`<div class="prow ${j.done?'done':''}"><input type="checkbox" class="ck" data-bjck="${esc(j.id)}" ${j.done?'checked':''} aria-label="Done"><span class="tt">${esc(j.title)}</span><button type="button" class="xb" data-gdel="${esc(j.id)}" aria-label="Delete">×</button></div>`).join('')}
  <div class="gadd" data-gjob="${esc(id)}"><input name="t" placeholder="Add a job, e.g. fit the bars" aria-label="New job"><button class="btn" type="button" data-gsub>Add</button></div>
  <h3 class="jday">Parts <span>${money(bsp)} spent${btd?` · ${money(btd)} to go`:''}</span></h3>
  ${ps.map(p=>{const[pl,pc]=PST[p.status]||PST.need,fb=p.from&&get(p.from);return `<div class="prow"><button type="button" class="pst" data-pcyc="${esc(p.id)}" style="--c:${pc}" title="Tap to change">${pl}</button><span class="tt">${esc(p.title)}${fb?`<small> from ${esc(fb.title)}</small>`:''}</span><span class="pcost">${p.cost?money(+p.cost):''}</span><button type="button" class="xb" data-gdel="${esc(p.id)}" aria-label="Delete">×</button></div>`}).join('')}
  <div class="gadd gpart" data-gpart="${esc(id)}"><input name="t" placeholder="Part, e.g. riser bars" aria-label="Part name"><input name="c" type="number" inputmode="decimal" step="0.01" min="0" placeholder="£" aria-label="Cost"><select name="f" aria-label="Coming from"><option value="">Buying it</option>${others.map(o=>`<option value="${esc(o.id)}">From ${esc(o.title)}</option>`).join('')}</select><button class="btn" type="button" data-gsub>Add</button></div>
  ${donorParts.length?`<h3 class="jday">Giving away <span>${donorParts.length}</span></h3>${donorParts.map(p=>`<div class="prow"><span class="pst" style="--c:var(--mut)">${(PST[p.status]||PST.need)[0]}</span><span class="tt">${esc(p.title)}<small> to ${esc(get(p.bike)?.title||'?')}</small></span></div>`).join('')}`:''}
  <div class="acts" style="margin-top:14px"><button type="button" class="chip" data-bked="${esc(id)}">Edit bike</button></div>`;
  $('dDel').style.visibility='hidden';$('ov').classList.add('on');document.querySelector('#dlg button[type=submit]').textContent='Close';$('dCancel').style.display='none'}
const reBike=()=>{const id=cur?.bike;if(id)setTimeout(()=>openBike(id),30)};
document.addEventListener('click',e=>{let b;
  if(b=e.target.closest('[data-bike]')){openBike(b.dataset.bike);return}
  if(!cur?.bike)return;
  if(b=e.target.closest('[data-pcyc]')){const p=get(b.dataset.pcyc);if(p){const k=Object.keys(PST),nx=k[(k.indexOf(p.status||'need')+1)%k.length];put({...p,status:nx});reBike()}}
  else if(b=e.target.closest('[data-gdel]')){const x=get(b.dataset.gdel);if(x){drop(x,true);reBike()}}
  else if(b=e.target.closest('[data-bked]')){const x=get(b.dataset.bked);close();if(x)open(x)}});
document.addEventListener('change',e=>{const c=e.target.closest('[data-bjck]');if(!c||!cur?.bike)return;const j=get(c.dataset.bjck);if(j){const n={...j,done:c.checked};if(c.checked)n.doneAt=T();else delete n.doneAt;put(n);reBike()}});
function gSub(f){const q=n=>f.querySelector(`[name=${n}]`),t=q('t').value.trim();if(!t)return;
  if(f.dataset.gjob)put({id:uid(),sec:'bjob',bike:f.dataset.gjob,title:t});
  else{const fr=q('f').value,c=q('c').value,it={id:uid(),sec:'part',bike:f.dataset.gpart,title:t,status:fr?'have':'need'};if(c)it.cost=+c;if(fr)it.from=fr;put(it)}
  reBike()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-gsub]');if(b)gSub(b.closest('.gadd'))});
document.addEventListener('keydown',e=>{const f=e.target.closest?.('.gadd');if(f&&e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();gSub(f)}},true);