/* people: the faces you choose, with how warm each friendship is */
function wFolks(){const ids=W().folks?.ids,all=people(),ps=ids?.length?ids.map(get).filter(p=>p&&p.sec==='people'):all.slice().sort((a,b)=>pplHeat(b)-pplHeat(a));
  return `<section class="wfk">${wHead('People','folks')}${ps.length?`<div class="fkg">${ps.slice(0,24).map(p=>{const s=seen(p),d=s?-dd(s):null,h=pplHeat(p);return `<button type="button" class="fk" data-more="1" data-pe="${esc(p.id)}" style="--h:${hc(h)}" title="${esc(p.title)}: ${d===null?'not logged yet':'seen '+ago(d)}">${avatar(p,52)}<b>${esc(p.title)}</b><small>${d===null?'–':d===0?'today':d+'d'}</small></button>`}).join('')}</div>`:'<p class="empty">Add people on the Social tab and they’ll show up here.</p>'}</section>`}
/* bikes from the garage */
function bikeMode(){const m=W().bikes?.mode||'auto';return m==='auto'?(szOf(homeCfg(),'bikes')==='s'?'slides':'list'):m}
function wBikes(){const order=Object.keys(BST),bs=by('bike').filter(b=>b.status!=='sold').sort((a,b)=>order.indexOf(a.status||'project')-order.indexOf(b.status||'project')),sl=bikeMode()==='slides'&&bs.length>0;
  const head=`<div class="hd"><h2><a href="#garage" style="color:inherit;text-decoration:none">Bikes</a></h2>${bs.length?vtog('bikes',sl?'slides':'list',['list','slides']):''}${sl&&bs.length>1?`<span class="bnav"><button type="button" class="chip ico" data-bsn="-1" aria-label="Previous bike">${IC.prev}</button><button type="button" class="chip ico" data-bsn="1" aria-label="Next bike">${IC.next}</button></span>`:''}<button class="chip" data-wedit="bikes">Edit</button></div>`;
  if(!bs.length)return `<section class="wbks">${head}<p class="empty">Add bikes in the Garage and they’ll show here.</p></section>`;
  const info=b=>{const js=bikeJobs(b.id),jd=js.filter(j=>j.done).length,nx=js.find(j=>!j.done),pn=bikeParts(b.id).filter(p=>p.status==='need').length,mk=bikeKm(b);return{js,jd,nx,line:[js.length?`${jd} of ${js.length} jobs`:'',pn?`${pn} part${pn>1?'s':''} needed`:'',mk.km?`${Math.round(mk.km).toLocaleString()} km`:''].filter(Boolean).join(' · ')||esc([b.frame,b.colour].filter(Boolean).join(' · '))}};
  if(sl)return `<section class="wbks slides">${head}<div class="bsl" data-bsl data-sec="${+W().bikes?.sec||6}">${bs.map(b=>{const[sn,sc]=BST[b.status]||BST.project,f=info(b);
    return `<button type="button" class="bsd" data-bike="${esc(b.id)}" style="--c:${sc}"><span class="bsi">${b.img?`<img src="${blob(b.img)}" alt="">`:bikeSvg}<span class="bst">${sn}</span></span><b>${esc(b.title)}</b><span class="bar" ${f.js.length?'':'style="visibility:hidden"'}><i style="width:${f.js.length?f.jd/f.js.length*100:0}%"></i></span><span class="n">${f.line||'&nbsp;'}</span><span class="n xtra" data-more="1">${f.nx?`Next: ${esc(f.nx.title)}`:'&nbsp;'}</span></button>`}).join('')}</div>${bs.length>1?`<div class="bdots">${bs.map((b,i)=>`<button type="button" data-bsd="${i}" aria-label="Show ${esc(b.title)}" aria-current="${i===0}"></button>`).join('')}</div>`:''}</section>`;
  return `<section class="wbks">${head}${bs.map((b,i)=>{const[sn,sc]=BST[b.status]||BST.project,f=info(b);
    return `<button type="button" class="wbk ${i>=3?'xtra':''}" ${i>=3?'data-more="1"':''} data-bike="${esc(b.id)}" style="--c:${sc}">${b.img?`<img src="${blob(b.img)}" alt="">`:`<span class="wbph">${bikeSvg}</span>`}<span class="wbt"><b>${esc(b.title)}</b> <span class="bst">${sn}</span>
    ${f.js.length?`<span class="bar"><i style="width:${f.jd/f.js.length*100}%"></i></span>`:''}<span class="n">${f.line}</span>${f.nx?`<span class="n wbn xtra" data-more="2">Next: ${esc(f.nx.title)}</span>`:''}</span></button>`}).join('')}</section>`}
/* slideshows (bikes, what's hot, films): move on by themselves; swiping or the arrows take over for a while */
{const st=new WeakMap(),S=b=>{let x=st.get(b);if(!x){x={at:Date.now(),auto:false};st.set(b,x)}return x};
 const idx=b=>Math.round(b.scrollLeft/Math.max(1,b.clientWidth+16));
 const go=(b,i)=>{const n=b.children.length;if(!n)return;i=(i+n)%n;const x=S(b);x.auto=true;b.scrollTo({left:b.children[i].offsetLeft-b.firstElementChild.offsetLeft,behavior:'smooth'});setTimeout(()=>x.auto=false,700)};
 const dots=b=>{const i=idx(b);b.closest('section')?.querySelectorAll('[data-bsd]').forEach((d,j)=>d.setAttribute('aria-current',j===i))};
 setInterval(()=>{if(view!=='home'||document.hidden||document.body.classList.contains('wig'))return;for(const b of document.querySelectorAll('[data-bsl]')){if(b.children.length<2||b.matches(':hover'))continue;const x=S(b);if(Date.now()-x.at<(+b.dataset.sec||6)*1000)continue;x.at=Date.now();go(b,idx(b)+1)}},500);
 document.addEventListener('scroll',e=>{const b=e.target;if(b?.matches?.('[data-bsl]')){dots(b);const x=S(b);if(!x.auto)x.at=Date.now()+8000}},true);
 document.addEventListener('click',e=>{const t=e.target.closest('[data-bsn],[data-bsd]');if(!t)return;const b=t.closest('section')?.querySelector('[data-bsl]');if(!b)return;S(b).at=Date.now()+8000;go(b,t.dataset.bsn?idx(b)+ +t.dataset.bsn:+t.dataset.bsd)})}
/* graphs: a weekly bar chart of something from the map */
const GM={run:['Km run','km',()=>sacts().filter(isRun).map(a=>[a.date,+a.km||0])],ride:['Km ridden','km',()=>sacts().filter(isRide).map(a=>[a.date,+a.km||0])],
  workouts:['Workouts','workouts',()=>by('workout').map(w=>[w.date,1])],xp:['XP earned','XP',()=>xpLog().map(x=>[x.d,x.xp])],wins:['Good things','good things',()=>by('wins').map(w=>[w.date||tsDay(w),1])],
  people:['Catch-ups','catch-ups',()=>by('event').filter(e=>e.people?.length).map(e=>[e.date,1])],hobby:['Hobby sessions','sessions',()=>by('hobbies').flatMap(h=>[...hobDays(h)].map(d=>[d,1]))],
  phd:['PhD log entries','entries',()=>by('phdlog').map(x=>[x.date,1])],music:['Minutes of music','min',()=>LX.sp?.daily||[]],films:['Films watched','films',()=>(LX.lb||[]).filter(f=>f.date).map(f=>[f.date,1])],papers:['Papers added to Zotero','papers',()=>(LX.zot||[]).map(p=>[p.added,1])],meals:['Meals cooked','meals',()=>by('meal').map(m=>[m.date,1])]};
function weekBins(rows,n){const t=T(),st=add(weekOf(t),-7*(n-1)),a=Array(n).fill(0);for(const[d,v]of rows){if(!d||d<st||d>t)continue;const i=Math.floor((pd(d)-pd(st))/6048e5);if(i>=0&&i<n)a[i]+=v}return{a,st}}
const gfmt=(v,u)=>u==='km'||(v>0&&v<10&&v%1)?(Math.round(v*10)/10).toString():Math.round(v).toString();
function gBars(a,st,u){const mx=Math.max(...a),lab=n=>`w/c ${nice(add(st,7*n))}`;
  return `<div class="gbars" role="img" aria-label="${esc(a.map((v,i)=>`${lab(i)} ${gfmt(v,u)} ${u}`).join(', '))}">${a.map((v,i)=>`<span class="gb ${i===a.length-1?'now':''}" tabindex="-1" data-tip="${esc(lab(i))}${i===a.length-1?' (so far)':''}: ${gfmt(v,u)} ${u}"><i style="height:${mx?v/mx*100:0}%"></i></span>`).join('')}</div><div class="gax"><span>${nice(st)}</span><span>This week</span></div>`}
function wChart(k){const c=W()[k]||{},m=GM[c.m]?c.m:(k==='chart2'?'xp':'run'),n=[8,12,26,52].includes(+c.n)?+c.n:12,[t,u,f]=GM[m],{a,st}=weekBins(f(),n),tot=a.reduce((x,y)=>x+y,0),best=Math.max(...a),avg=tot/n;
  return `<section class="wgr">${wHead(t+'<span class="pw"> per week</span>',k)}<div class="gst"><div><b>${gfmt(a[n-1],u)}</b><small>this week</small></div><div><b>${gfmt(avg,u)}</b><small>a week, on average</small></div><div class="xtra" data-more="1"><b>${gfmt(best,u)}</b><small>best week</small></div><div class="xtra" data-more="2"><b>${gfmt(tot,u)}</b><small>in ${n} weeks</small></div></div>${gBars(a,st,u)}</section>`}
/* bar tooltips (hover or tap) */
{const tip=document.createElement('div');tip.className='gtip';tip.hidden=true;document.body.append(tip);
 const show=b=>{tip.textContent=b.dataset.tip;tip.hidden=false;const r=b.getBoundingClientRect(),w=tip.offsetWidth;tip.style.left=Math.max(6,Math.min(innerWidth-w-6,r.left+r.width/2-w/2))+'px';tip.style.top=(r.top-tip.offsetHeight-6)+'px'};
 document.addEventListener('pointerover',e=>{const b=e.target.closest?.('.gb');if(b)show(b);else if(!e.target.closest?.('.gbars'))tip.hidden=true});
 document.addEventListener('pointerleave',()=>tip.hidden=true);addEventListener('scroll',()=>tip.hidden=true,{passive:true})}
/* hit counter: one visit per page load */
let counted=false;
function countVisit(){if(counted||mode!=='db'||homeCfg().hidden.includes('counter'))return;counted=true;const c=get('counter');put({id:'counter',sec:'counter',n:(c?.n||0)+1})}
/* photo frame rotation */
let frameAt=Date.now();setInterval(()=>{if(view!=='home'||document.hidden)return;const f=document.querySelector('.pfr');if(!f||f.children.length<2)return;if(Date.now()-frameAt<(+W().frameSec||10)*1000)return;frameAt=Date.now();const on=f.querySelector('.on'),nx=on?.nextElementSibling||f.firstElementChild;on?.classList.remove('on');nx.classList.add('on')},500);

/* widget editors */
function openW(k){
  if(k==='frame'||k==='buttons')return openImgList(k);
  if(['music','films','papers','weather'].includes(k)){openSettings('prefs');cur.cOpen=true;const d=document.querySelector('[data-conn]');if(d){d.open=true;setTimeout(()=>d.scrollIntoView({block:'start',behavior:'smooth'}),60)}return}
  cur={wset:k};const w=W();let f='';
  if(k==='status'){const s=w.status||{};cur.img=s.img;f=imgField('Display picture',s.img)+[['msg','Personal message'],['music','Listening to'],['reading','Reading'],['playing','Playing'],['mood','Mood']].map(([a,l])=>`<label for="w_${a}">${l}</label><input id="w_${a}" value="${esc(s[a]||'')}">`).join('')}
  if(k==='notes')f=`<label for="w_notes">Notes</label><textarea id="w_notes" style="min-height:180px">${esc(w.notes||'')}</textarea>`;
  if(k==='folks'){const sel=w.folks?.ids||[];f=`<p class="n" style="color:var(--mut);font-size:14px;margin:0 0 8px">Pick who shows up, in the order you tap them. Leave them all off to show everyone, warmest first. Smaller sizes show fewer.</p><div class="sawg">${people().map(p=>`<button type="button" class="sawp" data-fkp="${esc(p.id)}" aria-pressed="${sel.includes(p.id)}">${avatar(p,34)}<span><b>${esc(p.title)}</b><small>${sel.includes(p.id)?'#'+(sel.indexOf(p.id)+1):''}</small></span></button>`).join('')}</div>`;cur.fk=[...sel]}
  if(k==='bikes'){const c=w.bikes||{},m=c.mode||'auto',sec=+c.sec||6;f=`<label for="w_mode">Show bikes as</label><select id="w_mode">${[['auto','Automatic: slideshow when Small, list when bigger'],['slides','Slideshow'],['list','List']].map(([v,l])=>`<option value="${v}" ${v===m?'selected':''}>${l}</option>`).join('')}</select><label for="w_sec">Time on each bike (slideshow)</label><select id="w_sec">${[[3,'3 seconds'],[6,'6 seconds'],[10,'10 seconds'],[20,'20 seconds'],[60,'1 minute']].map(([v,l])=>`<option value="${v}" ${v===sec?'selected':''}>${l}</option>`).join('')}</select><p class="n" style="color:var(--mut);font-size:14px">Swipe or scroll the slideshow to flick through faster.</p>`}
  if(k==='chart'||k==='chart2'){const c=w[k]||{},m=GM[c.m]?c.m:(k==='chart2'?'xp':'run'),n=[8,12,26,52].includes(+c.n)?+c.n:12;f=`<label for="w_m">Show</label><select id="w_m">${Object.entries(GM).map(([v,[t]])=>`<option value="${v}" ${v===m?'selected':''}>${t} per week</option>`).join('')}</select><label for="w_n">Over</label><select id="w_n">${[8,12,26,52].map(v=>`<option value="${v}" ${v===n?'selected':''}>${v===52?'a year':v+' weeks'}</option>`).join('')}</select>`}
  if(k==='countdown'){const c=w.cd||{};f=`<label for="w_title">Counting down to</label><input id="w_title" value="${esc(c.title||'')}"><label for="w_date">Date</label><input type="date" id="w_date" value="${esc(c.date||'')}">`}
  $('dTitle').textContent=HSEC[k][0];$('dFields').innerHTML=f;$('dDel').style.visibility='hidden';$('ov').classList.add('on')}
function saveWset(){const k=cur.wset,v=id=>$('w_'+id)?.value.trim()||'';
  if(k==='status')saveW({status:{img:cur.img,msg:v('msg'),music:v('music'),reading:v('reading'),playing:v('playing'),mood:v('mood')}});
  if(k==='notes')saveW({notes:$('w_notes').value});
  if(k==='countdown')saveW({cd:{title:v('title'),date:v('date')}});
  if(k==='chart'||k==='chart2')saveW({[k]:{m:v('m'),n:+v('n')}});
  if(k==='folks')saveW({folks:{ids:cur.fk||[]}});
  if(k==='bikes')saveW({bikes:{mode:v('mode'),sec:+v('sec')}});
  close()}
function openImgList(k){cur={jar:true,ilist:k};const key=k==='frame'?'frame':'btns',ims=W()[key]||[];
  $('dTitle').textContent=HSEC[k][0];
  const fw=W(),fsec=+fw.frameSec||10,fcol=fw.frameCol||'#ffffff';
  const fset=k==='frame'?`<label for="fSec">Time on each photo</label><select id="fSec" data-fset="frameSec">${[[5,'5 seconds'],[10,'10 seconds'],[20,'20 seconds'],[30,'30 seconds'],[60,'1 minute'],[300,'5 minutes']].map(([v,l])=>`<option value="${v}" ${v===fsec?'selected':''}>${l}</option>`).join('')}</select>
  <label>Border colour</label><div class="fcols">${['#ffffff','#f3e6cf','#1d1a17','#b9541d','#7a4a93','#6c8a65','#6db3ec','#f07aa8'].map(c=>`<button type="button" data-fcol="${c}" style="background:${c}" aria-label="Border ${c}" aria-pressed="${c===fcol}"></button>`).join('')}<input type="color" data-fset="frameCol" value="${esc(fcol)}" aria-label="Any colour"></div><label style="margin-top:12px">Photos</label>`:'';
  $('dFields').innerHTML=fset+`<p class="n" style="color:var(--mut);font-size:14px;margin:0 0 8px">${k==='frame'?'Add a few photos and they slowly cycle.':'Tiny images stay pixel-sharp. GIFs keep their animation.'}</p><div class="ilist ${k}">${ims.map((id,i)=>`<span><img src="${blob(id)}" alt=""><button type="button" data-irm="${i}" aria-label="Remove">×</button></span>`).join('')}</div>
  <label class="ghost" style="display:inline-grid;place-items:center;margin-top:10px;cursor:pointer;font-weight:600">Add images<input type="file" accept="image/*" multiple hidden data-iadd="${key}"></label><p class="n" id="imgMsg" style="color:var(--mut);font-size:14px"></p>`;
  $('dDel').style.visibility='hidden';$('ov').classList.add('on');document.querySelector('#dlg button[type=submit]').textContent='Close';$('dCancel').style.display='none'}
$('dFields').addEventListener('change',async e=>{const t=e.target.closest('[data-iadd]');if(!t||!cur?.ilist)return;if(!assets){$('imgMsg').textContent='Uploads aren’t available right now.';return}
  const key=t.dataset.iadd,files=[...t.files];$('imgMsg').textContent=`Uploading ${files.length}…`;const ids=[];
  for(const f of files){try{const big=f.type==='image/jpeg'&&f.size>1.5e6;const r=await assets.upload(big?await shrink(f,1400):f);ids.push(r.id)}catch(err){}}
  saveW({[key]:[...(W()[key]||[]),...ids]});const k=cur.ilist;setTimeout(()=>openImgList(k),50)});
$('dFields').addEventListener('click',e=>{const b=e.target.closest('[data-irm]');if(!b||!cur?.ilist)return;const key=cur.ilist==='frame'?'frame':'btns',a=[...(W()[key]||[])];a.splice(+b.dataset.irm,1);saveW({[key]:a});const k=cur.ilist;setTimeout(()=>openImgList(k),50)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-wedit]');if(b&&!e.target.closest('#ov'))openW(b.dataset.wedit)});


$('dFields').addEventListener('change',e=>{const t=e.target.closest('[data-fset]');if(!t||cur?.ilist!=='frame')return;saveW({[t.dataset.fset]:t.dataset.fset==='frameSec'?+t.value:t.value});frameAt=Date.now();if(t.type==='color')for(const b of document.querySelectorAll('[data-fcol]'))b.setAttribute('aria-pressed',b.dataset.fcol===t.value)});
$('dFields').addEventListener('click',e=>{const b=e.target.closest('[data-fcol]');if(!b||cur?.ilist!=='frame')return;saveW({frameCol:b.dataset.fcol});for(const x of document.querySelectorAll('[data-fcol]'))x.setAttribute('aria-pressed',x===b);const ci=document.querySelector('[data-fset=frameCol]');if(ci)ci.value=b.dataset.fcol});
/* card titles: rename or hide any Home card's heading (Arrange Home) */
const NOTITLE=['frame','buttons'];
function applyTitles(){const t=homeCfg().titles||{};
  for(const el of document.querySelectorAll('[data-hs]')){const k=el.dataset.hs;if(!(k in t))continue;const v=t[k];
    let h2=el.querySelector('.hd h2,h2');
    if(!h2&&v){el.firstElementChild?.insertAdjacentHTML('afterbegin',`<div class="hd"><h2></h2></div>`);h2=el.querySelector('h2')}
    if(!h2)continue;
    if(!v){h2.hidden=true;const hd=h2.closest('.hd');if(hd&&![...hd.children].some(c=>c!==h2&&!c.hidden))hd.hidden=true;continue}
    const tn=[...h2.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());if(tn)tn.textContent=v+' ';else h2.prepend(v+' ')}}

/* laptop: the section menu pins to the top once you scroll past it */
{const sent=$('tabsent'),space=$('tabspace'),tabs=$('tabs'),wideQ=matchMedia('(min-width:701px)');
 const set=on=>{on=on&&wideQ.matches;if(tabs.classList.contains('pinned')===on)return;space.style.height=on?tabs.offsetHeight+'px':'';tabs.classList.toggle('pinned',on)};
 new IntersectionObserver(([e])=>set(!e.isIntersecting&&e.boundingClientRect.top<0)).observe(sent);
 wideQ.addEventListener?.('change',()=>set(sent.getBoundingClientRect().top<0))}