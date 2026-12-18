/* re-drawing the page keeps you where you were: the page holds its height while it rebuilds, then the scroll is put back */
let lastView=null,holdT=0;
const isCompact=()=>{const c=setDoc().compact||{};return LAY()==='phone'?c.phone!==false:!!c.wide};
function render(){document.body.classList.toggle('cmp',isCompact());if(!lxStarted&&items.length){lxStarted=true;setTimeout(lxAll,400)}const same=lastView===view,y=scrollY,v=$('view');lastView=view;
  if(same&&v){v.style.minHeight=v.offsetHeight+'px';clearTimeout(holdT)}
  render0();if(wig){if(!same)wigOff();else wigDecorate()}
  if(same&&v){if(Math.abs(scrollY-y)>1)scrollTo(0,y);holdT=setTimeout(()=>{v.style.minHeight=''},700)}else if(v)v.style.minHeight='';conRefresh()}
/* compact: any list section with more than 4 rows shows 4 and a Show more */
/* compact: every list or set of tiles on every tab shows a few, then "Show N more" (rows show 4; tiles show a screenful) */
const CL_ROWS='li,titem,jrow,q,hcard,wkc,wo',CL_TILES='hct,ach,pc,hc,plan';
function clAuto(root){if(!document.body.classList.contains('cmp')||!root)return;
  const isRow=new Set(CL_ROWS.split(',')),isTile=new Set(CL_TILES.split(',')),wide=LAY()!=='phone',done=new Set();
  const sel=[...isRow,...isTile].map(c=>'.'+c).join(',');
  for(const it of root.querySelectorAll(sel)){const par=it.parentElement;if(!par||done.has(par)||par.classList.contains('clist')||par.closest('.dlg'))continue;done.add(par);
    const cls=[...it.classList].find(c=>isRow.has(c)||isTile.has(c)),kids=[...par.children].filter(c=>c.classList.contains(cls)),n=isRow.has(cls)?CLN:(wide?12:6);if(kids.length<=n+1)continue;
    const head=(par.closest('section,article')?.querySelector('h2,h3')?.textContent||'').trim().slice(0,24),k=view+':'+cls+':'+head;
    if(!clOpen.has(k))kids.slice(n).forEach(r=>r.classList.add('clh'));kids.at(-1).insertAdjacentHTML('afterend',clMore(k,kids.length).replace('class="lnk cmore"','class="lnk cmore cfull"'))}}
/* long names shrink to fit their space instead of being cut off with dots */
const FIT='.fit,.ev,.sawp b,.skn,.hd h2,.wbt .n,.bsd>b,.bsd .n,.fk b,.mnow b,.mnow em,.ma b,.mtr b,.mtr em,.hcd b,[data-hs=hot] .hr .tt,.hml b,.tic .tt';
function fitText(root){if(!root)return;for(const el of root.querySelectorAll(FIT)){el.style.fontSize='';el.style.whiteSpace='';el.style.overflowWrap='';const w=el.clientWidth;if(!w||el.scrollWidth<=w+1)continue;
  const cs=getComputedStyle(el);if(cs.whiteSpace!=='nowrap')continue;const one=!/\s/.test(el.textContent.trim()),base=parseFloat(cs.fontSize),min=one?9:Math.max(10,Math.min(12,base*.7)),f=Math.max(min,Math.floor(base*w/el.scrollWidth*10)/10);el.style.fontSize=f+'px';
  if(!one&&el.scrollWidth>el.clientWidth+1){el.style.whiteSpace='normal';el.style.overflowWrap='anywhere'}}}
const clampOpen=new Set();
function clampText(root){if(!root)return;for(const el of root.querySelectorAll('.titem .tt,.li .tt,.li>.n,.titem .n,.wp .n,.pc .n,.hc .n,.sc .n,.q .n,.wkn,.hcard>.n,.plan .n')){if(el.querySelector(':scope>.rdmore'))continue;const k=el.textContent.trim().slice(0,60);
  const w=document.createElement('span');w.className='clpi';w.append(...el.childNodes);el.append(w);
  if(clampOpen.has(k)){el.insertAdjacentHTML('beforeend','<button type="button" class="lnk rdmore open">Show less</button>');continue}
  w.classList.add('clp');if(w.scrollHeight>w.clientHeight+2)el.insertAdjacentHTML('beforeend','<button type="button" class="lnk rdmore">Read more</button>');else w.classList.remove('clp')}}
document.addEventListener('click',e=>{const b=e.target.closest('.rdmore');if(!b)return;e.stopPropagation();e.preventDefault();const el=b.parentElement,w=el.querySelector(':scope>.clpi'),k=el.textContent.replace(b.textContent,'').trim().slice(0,60);b.remove();if(w)el.append(...w.childNodes),w.remove();clampOpen.has(k)?clampOpen.delete(k):clampOpen.add(k);clampText(el.parentElement)},true);
let fitT=0;addEventListener('resize',()=>{clearTimeout(fitT);fitT=setTimeout(()=>{fitText($('view'));fitText($('nudges'))},150)});
function render0(){
  applySkin();
  $('tabs').innerHTML=navHtml();
$('weeks').style.display=$('wkhd').style.display=view==='home'?'':'none';
  const w=by('wins');$('jarline').innerHTML=w.length?`From the jar: <b>${esc(w[Math.floor(Date.now()/36e5)%w.length].title)}</b>`:'Everything going on, in one place.';
  if(mode==='wait')return;
  $('nudges').innerHTML=view==='home'?'':nudges();
  $('view').innerHTML=subTabs()+(view==='calendar'?vCal():view==='people'?vPeople():view==='hangouts'?vHang():view==='hobbies'?vHob():view==='training'?vTrainTab():view==='cooking'?vCook():view==='garage'?vGarage():view==='phd'?vPhd():view==='skills'?vSkills():view==='ach'?vAch():view==='weeks'?vWeeks():view==='lists'?vLists():vHome());
  if(view!=='home'){clAuto($('view'));clampText($('view'));arrangeView();fitText($('view'));fitText($('nudges'))}if(view==='home'){applyTitles();clampText($('view'));fitText($('view'));packHome();$('weeks').innerHTML=weeks();$('wkttl').textContent=`Next ${homeCfg().wkn} weeks`;const w=$('heatw');if(w)requestAnimationFrame(()=>drawHeat(w,'home'))}else xpUpdate();
  setTimeout(checkAch,0);
  countVisit();
  {const wk=homeCfg().weeks&&view==='home';$('weeks').style.display=$('wkhd').style.display=wk?'':'none'}
  drawStickers();
  if(view==='training'){drawProg();drawPace()}
}

/* trail */
function weeks(){
  const t=today(),mon=add(T(),-((t.getDay()+6)%7));let out='';
  for(let w=0,N=homeCfg().wkn;w<N;w++){
    const a=add(mon,7*w),b=add(a,6),from=a<T()?T():a;
    const L=evRange(from,b,true).map(e=>({e,d:e.date<from?from:e.date,ms:e.sec==='phdms'}));
    for(const x of [...by('todo'),...by('phdtodo')])if(!x.done&&x.date&&x.date>=from&&x.date<=b)L.push({e:x,d:x.date,td:1});
    L.sort((p,q)=>p.d.localeCompare(q.d));
    const heat=dueHeat(Math.max(0,dd(a))),nm=w===0?'This week':w===1?'Next week':`w/c ${pd(a).getDate()} ${MON[pd(a).getMonth()]}`;
    const dr=`${pd(a).getDate()} ${MON[pd(a).getMonth()]} – ${pd(b).getDate()} ${MON[pd(b).getMonth()]}`;
    const it=L.slice(0,5).map(({e,d,td,ms})=>{const at=e.bd?`data-pe="${esc(e.bd)}"`:td?`data-ed="${esc(e.id)}"`:`data-ev="${esc(e.id)}"`;
      const day=e.date<from&&!td?'cont.':(d===T()?'Today':WD[pd(d).getDay()]+' '+pd(d).getDate());
      const n=dd(e.date),dn=e.date<from&&!td?'now':n===0?'today':n===1?'tmrw':n+'d',hh=e.date<from&&!td?1:dueHeat(n);
      return `<button class="wi ${td?'td':''} ${ms||e.look?'ms':''}" style="--h2:${hc(hh)}" ${at}><b>${day}<em>${dn}</em></b><span>${esc(e.title)}${e.end&&!td?` <i style="color:var(--mut);font-style:normal">to ${WD[pd(e.end).getDay()]}</i>`:''}</span></button>`}).join('');
    out+=`<div class="wk ${w===0?'now':''}" style="--h:${hc(heat)}"><h3>${nm}</h3><div class="wd">${[w<2?dr:'',L.length?`${L.length} thing${L.length===1?'':'s'}`:''].filter(Boolean).join(' · ')||'&nbsp;'}</div>${it||'<div class="free">Nothing planned</div>'}${L.length>5?`<a class="more" href="#calendar">+${L.length-5} more</a>`:''}</div>`;
  }
  return out;
}

