/* every tab can be arranged: its sections are worked out from the page itself */
let vB=[];
const VLBL={hgw:'Hangouts',cal:'Month calendar',agenda:'Agenda',pg:'People',hist:'Recent catch-ups',strv:'Runs & rides',two:'Training progress',plg:'Plans',lg:'Log',rg:'Recipe book',lc:'Meals cooked',bkg:'Bikes',jbox:'PhD journey',sboard:'Workstreams',skwrap:'Skills',achg:'Achievements',wkl:'Look-backs'};
const VNAME={home:'Home',calendar:'Calendar',people:'Social',hangouts:'Social',hobbies:'Hobbies',training:'Training',cooking:'Cooking',garage:'Garage',phd:'PhD',skills:'Skills',ach:'Achievements',weeks:'Look-back',lists:'Lists'};
function headText(el){const h=el.matches('h2,h3')?el:el.querySelector('h2,h3');if(!h)return'';const c=h.cloneNode(true);c.querySelectorAll('button,a.chip,.chip,.htag,.heat,[class*=tag],small').forEach(x=>x.remove());return c.textContent.replace(/\s+/g,' ').trim()}
const slug=t=>t.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,30);
const vlayKey=()=>LAY()==='phone'?'vlayP':'vlay';
function viewRaw(v){const s=setDoc();return(LAY()==='phone'&&s.vlayP?.[v])||s.vlay?.[v]||null}
function viewCfg(v){const h=viewRaw(v)||{},keys=vB.map(b=>b.k),order=[...new Set(h.order||[])].filter(k=>keys.includes(k));for(const k of keys)if(!order.includes(k))order.push(k);
  return{order,hidden:[...new Set(h.hidden||[])].filter(k=>keys.includes(k)),size:h.size||{},side:h.side||{},pack:!!h.pack,st:h.st||{},col:h.col||{},titles:{},def:Object.fromEntries(vB.map(b=>[b.k,b.def]))}}
function saveView(v,p){const s=setDoc(),key=vlayKey(),c=viewCfg(v),all={...(s[key]||{})};if(p===null)delete all[v];else all[v]={order:c.order,hidden:c.hidden,size:c.size,side:c.side,pack:c.pack,st:c.st,col:c.col,...p};put({...s,[key]:all})}
function arrangeView(){const root=$('view'),els=[...root.children];vB=[];let i=0;
  while(i<els.length&&els[i].matches('nav.subt,.hd,p.sub,.tstats'))i++;
  const raw=[],small=new Set(),lgs=[];let pend=[];for(;i<els.length;i++){const e=els[i];if(e.matches('.hd,p.sub,.tstats,.calhd')){pend.push(e);continue}
    if(e.matches('.lg')&&e.children.length>1){const kids=[...e.children];kids.forEach((c,j)=>{const g=j?[c]:[...pend,c];raw.push(g);small.add(g)});lgs.push(e);pend=[];continue}
    raw.push([...pend,e]);pend=[]}
  if(pend.length&&raw.length)raw[raw.length-1].push(...pend);
  const cls=m=>m.classList[0]||m.tagName.toLowerCase(),cnt={},used=new Set();for(const g of raw){const c=cls(g[g.length-1]);cnt[c]=(cnt[c]||0)+1}
  for(const g of raw){const m=g.findLast(e=>!e.matches('.hd,p.sub,.tstats,.calhd'))||g[g.length-1],c=cls(m),ht=headText(m);let k=cnt[c]>1?c+'-'+(slug(ht)||'x'):c;while(used.has(k))k+='x';used.add(k);
    const name=(cnt[c]>1&&ht)||VLBL[c]||ht||g.map(headText).find(Boolean)||'Section',r0=g[0].getBoundingClientRect(),r1=g[g.length-1].getBoundingClientRect();natH[k]=Math.max(40,Math.round(r1.bottom-r0.top));vB.push({k,name,els:g,def:small.has(g)?(LAY()==='phone'?'l':'s'):'l'})}
  natW=root.clientWidth;
  if(vB.length<2||!viewRaw(view))return;
  const c=viewCfg(view),grid=document.createElement('div');grid.className='hgrid vgrid'+(c.pack?' pack':'');
  for(const k of c.order){const b=vB.find(x=>x.k===k);if(!b)continue;if(c.hidden.includes(k)){b.els.forEach(e=>e.remove());continue}
    const sz=szOf(c,k),w=document.createElement('div');w.className=`hs ${sz} ${c.st[k]?'st':''}`;w.style.cssText=gcol(c,k);w.dataset.hs=k;w.append(...b.els);grid.append(w)}
  lgs.forEach(x=>x.remove());root.append(grid);packHome()}
/* what the arranger is working on: Home or the tab you're on */
function AC(){if(view==='home'){const c=homeCfg();return{home:true,c,name:k=>(k in c.titles&&c.titles[k])||HSEC[k][0],save:p=>saveHome(p),reset:()=>saveHome({order:[...HDEF],hidden:Object.keys(HSEC).filter(k=>!HDEF.includes(k)),size:{},side:{},weeks:true,wkn:8,titles:{},pack:false,st:{}})}}
  const c=viewCfg(view);return{home:false,c,name:k=>vB.find(b=>b.k===k)?.name||k,save:p=>saveView(view,p),reset:()=>saveView(view,null)}}
/* arrange panel: docked to the side (laptop) or bottom (phone) so you can still see the page and switch tabs */
document.addEventListener('click',e=>{if(!cur?.arr||e.target.closest('#ov,#tabs,.subt,#arrpill,#arrbtn'))return;e.preventDefault();e.stopPropagation()},true);
function arrPeek(on){$('ov').classList.toggle('peek',on);let p=$('arrpill');if(on&&!p){p=document.createElement('div');p.id='arrpill';p.innerHTML='<span>Checking the layout</span><button type="button" class="chip pri" data-unpeek>Keep arranging</button><button type="button" class="chip" data-arrdone>Done</button>';document.body.append(p)}if(!on)p?.remove()}
document.addEventListener('click',e=>{if(e.target.closest('[data-unpeek]'))arrPeek(false);else if(e.target.closest('[data-arrdone]')){arrPeek(false);close()}});
/* arrange panel */
function openArrange(){cur={jar:true,arr:true};$('dDel').style.visibility='hidden';$('ov').classList.add('on','arrmode');packHome();drawArrange();requestAnimationFrame(()=>{if(cur?.arr)drawArrange()});document.querySelector('#dlg button[type=submit]').textContent='Done';$('dCancel').style.display='none'}
function drawArrange(){const A=AC(),c=A.c;$('dTitle').textContent='Arrange '+(VNAME[view]||'this tab');
  const ph=LAY()==='phone',own=A.home?!!setDoc().homeP:!!setDoc().vlayP?.[view];$('dlg').classList.add('arrw');
  const lab=k=>esc(A.name(k));
  const top=`<div class="arrtop"><button type="button" class="chip" data-afade aria-pressed="${$('ov').classList.contains('fade')}">See-through</button><button type="button" class="chip" data-apeek>Hide to check</button></div>`;
  if(!A.home&&vB.length<2){$('dFields').innerHTML=top+`<p class="lnote">There’s only one section on the ${esc(VNAME[view]||'')} tab, so there’s nothing to move here. Pick another tab above and the arranger switches to it.</p>`;return}
  const tile=(k,inTray)=>{const sz=szOf(c,k);return `<div class="atile ${sz} ${c.st[k]?'st':''} ${!inTray&&cur.asel===k?'sel':''}" style="${inTray?'':gcol(c,k)}" data-k="${k}" title="${inTray?'Drag up, or tap +, to add':'Drag to move · click to pick'}"><b>${lab(k)}</b><i class="szb">${SZN[sz]}</i><span class="ab"><span class="sz">${SZN[sz]}</span><button type="button" data-tside="${k}" ${sz==='l'||(ph&&sz==='m')?'hidden':''} aria-label="Move to the other side">${c.side[k]==='r'?'▸':'◂'}</button><button type="button" data-tst="${k}" aria-pressed="${!!c.st[k]}" aria-label="Stretch to fill the space below" title="Stretch to fill the space below">↕</button><button type="button" data-thide="${k}" aria-label="Hide ${lab(k)}">×</button><button type="button" data-tadd="${k}" aria-label="Add ${lab(k)}">+</button></span></div>`};
  const vis=c.order.filter(k=>!c.hidden.includes(k)),hid=c.order.filter(k=>c.hidden.includes(k));
  $('dFields').innerHTML=top+`<p class="lnote">You're arranging the <b>${ph?'phone':'laptop'} layout</b> of <b>${esc(VNAME[view]||'this tab')}</b>. Switch tabs to arrange another one. ${ph?(own?'Your laptop layout is separate.':'It starts as a copy of your laptop layout; changes here only affect phone-sized screens.'):'Phone-sized screens can have their own layout: arrange them from your phone.'}</p>${ph&&own&&A.home?'<button type="button" class="ghost" data-acopy style="margin:0 0 10px">Start again from the laptop layout</button>':''}
  ${A.home?`<label class="arow"><input type="checkbox" data-aweeks ${c.weeks?'checked':''}><span class="aname">Weeks ahead (in the header)</span><select class="chip" data-awkn aria-label="How many weeks">${[2,4,6,8].map(n=>`<option value="${n}" ${n===c.wkn?'selected':''}>${n} weeks</option>`).join('')}</select></label>`:''}
  <label class="arow"><input type="checkbox" data-apack ${c.pack?'checked':''}><span class="aname">Fit cards into gaps <small style="display:block;color:var(--mut);font-weight:400">Cards stack up in columns, so small ones can sit beside a tall one.</small></span></label>
  <p class="ahelp">This is a small copy of your page, same shapes and order. ${matchMedia('(pointer:coarse)').matches?'Hold a card for a moment, then drag it to move it (a quick swipe just scrolls).':'Drag a card to move it.'} ${matchMedia('(pointer:coarse)').matches?'Tap':'Click'} a card and its options pop up right there; they get out of the way while you drag.</p>
  <div class="awrap" id="awrap"><div class="abrd ${ph?'p':'w'} ${c.pack?'pack':''}" id="abrd">${vis.map(k=>tile(k,false)).join('')}</div>
  ${cur.asel&&vis.includes(cur.asel)?(k=>{const sz=szOf(c,k);return `<div class="asel pop" id="asel"><div class="aselh"><b>${lab(k)}</b><button type="button" class="lnk" data-aunsel>Done</button></div><div class="aseg" role="group" aria-label="Size">${['s','m','l','w'].map(z=>`<button type="button" data-aset="${z}" aria-pressed="${sz===z}">${SZN[z]}</button>`).join('')}</div><div class="aselb">${(()=>{const n=ph?2:4,sp=SPAN(sz,n);if(sp>=n)return '';const cur0=colOf(c,k);return `<div class="acol"><span>Column</span>${Array.from({length:n-sp+1},(_,i)=>`<button type="button" data-acol="${i+1}" aria-pressed="${cur0===i+1}">${i+1}</button>`).join('')}<button type="button" data-acol="0" aria-pressed="${!cur0}" title="Let it fall into the first space">Auto</button></div>`})()}<button type="button" class="chip sm" data-tst="${k}" aria-pressed="${!!c.st[k]}">${c.st[k]?'Stretched to fill below':'Stretch to fill below'}</button><button type="button" class="chip sm" data-ahide="${k}">Hide</button></div></div>`})(cur.asel):''}</div>
  <p class="ahelp" style="margin-top:14px">${A.home?'Not on your Home. Drag one up, or tap +, to add it.':'Hidden from this tab. Drag one up, or tap +, to bring it back.'} Drag a card down here to hide it.</p>
  <div class="atray" id="atray">${hid.map(k=>tile(k,true)).join('')||''}</div>
  ${A.home?`<details class="grp" ${cur.tOpen?'open':''} data-attl><summary>Card titles</summary><p class="ahelp">Rename a card, or clear the box to hide its title.</p><div class="attl">${vis.map(k=>`<label for="at_${k}">${HSEC[k][0]}</label><input id="at_${k}" data-atitle="${k}" value="${esc(k in c.titles?c.titles[k]:(NOTITLE.includes(k)?'':htitle(k)))}" placeholder="No title" maxlength="40">`).join('')}</div></details>`:''}
  <button type="button" class="ghost" data-areset style="margin-top:6px">Reset to default layout</button>`;
  /* give each mini card roughly its real height, scaled down */
  const brd=$('abrd'),rg=document.querySelector('#view .hgrid'),gw=rg?.clientWidth||natW||1000,cs=rg&&getComputedStyle(rg),cg=cs?parseFloat(cs.columnGap)||16:16,rgap=cs?(c.pack?(parseFloat(getComputedStyle(rg.firstElementChild||rg).paddingBottom)||cg):parseFloat(cs.rowGap)||cg):16;
  const pad=10,sc=Math.min(.6,(brd.clientWidth-2*pad)/gw),mg=Math.max(3,Math.round(cg*sc)),minH=ph?40:22;brd.style.columnGap=mg+'px';brd.style.padding=pad+'px';
  for(const t of brd.children){const k=t.dataset.k,real=rg?.querySelector(`:scope>.hs[data-hs="${CSS.escape(k)}"]`),rh=real?real.offsetHeight-(c.pack?rgap:0):natH[k]||({s:140,m:160,l:200,w:200})[szOf(c,k)];
    t._h=Math.max(minH,Math.round(rh*sc));t.style.minHeight='';t.style.height=t.classList.contains('st')?'':t._h+'px';t.style.marginBottom=(c.pack?Math.max(3,Math.round(rgap*sc)):0)+'px'}
  brd.style.rowGap=c.pack?'0':Math.max(3,Math.round(rgap*sc))+'px';
  if(c.pack)packGrid(brd,2,t=>t._h+Math.max(3,Math.round(rgap*sc)));else{[...brd.children].forEach(t=>t.style.gridRowEnd='')}
  for(const t of brd.children)t.classList.toggle('tiny',t._h<44);
  placePop()}
/* the picked card's options pop up right under it (or above, if there's no room below) */
function placePop(){const p=$('asel'),w=$('awrap');if(!p||!w)return;const t=$('abrd').querySelector(`[data-k="${CSS.escape(cur.asel)}"]`);if(!t){p.remove();return}
  const W=w.clientWidth,pw=Math.min(W,340);p.style.width=pw+'px';p.style.left=Math.max(0,Math.min(W-pw,t.offsetLeft+t.offsetWidth/2-pw/2))+'px';
  const below=t.offsetTop+t.offsetHeight+8,ph=p.offsetHeight;let top=below;p.classList.remove('up');
  if(below+ph>w.offsetHeight+40&&t.offsetTop-ph-8>0){top=t.offsetTop-ph-8;p.classList.add('up')}
  p.style.top=top+'px';const ar=Math.max(14,Math.min(pw-14,t.offsetLeft+t.offsetWidth/2-parseFloat(p.style.left)));p.style.setProperty('--ax',ar+'px');
  requestAnimationFrame(()=>p.scrollIntoView({block:'nearest',behavior:'smooth'}))}
/* show where the picked card is on the real page */
function showReal(k){const r=document.querySelector(`#view .hgrid>.hs[data-hs="${CSS.escape(k)}"]`);if(!r)return;const b=r.getBoundingClientRect();if(b.top<60||b.bottom>innerHeight-40)scrollTo({top:Math.max(0,b.top+scrollY-80),behavior:'smooth'});r.classList.remove('locate');void r.offsetWidth;r.classList.add('locate');setTimeout(()=>r.classList.remove('locate'),1800)}
let dropCol=null;
function arrSave(){const dc=dropCol;dropCol=null;const brd=[...new Set([...document.querySelectorAll('#abrd .atile')].map(t=>t.dataset.k))],tr=[...new Set([...document.querySelectorAll('#atray .atile')].map(t=>t.dataset.k))].filter(k=>!brd.includes(k));const A=AC();A.save({order:[...brd,...tr],hidden:tr,...(dc?{col:{...A.c.col,[dc.k]:dc.col}}:{})});setTimeout(drawArrange,30)}
$('dFields').addEventListener('toggle',e=>{if(cur?.arr&&e.target.matches('[data-attl]'))cur.tOpen=e.target.open},true);
$('dFields').addEventListener('click',e=>{if(!cur?.arr)return;let b;const A=AC(),c=A.c;
  if(b=e.target.closest('[data-tside]')){const k=b.dataset.tside;A.save({side:{...c.side,[k]:c.side[k]==='r'?'l':'r'}});setTimeout(drawArrange,30)}
  else if(b=e.target.closest('[data-tst]')){const k=b.dataset.tst;A.save({st:{...c.st,[k]:!c.st[k]}});setTimeout(drawArrange,30)}
  else if(e.target.closest('[data-afade]')){const on=$('ov').classList.toggle('fade');e.target.closest('[data-afade]').setAttribute('aria-pressed',on)}
  else if(e.target.closest('[data-apeek]'))arrPeek(true)
  else if(b=e.target.closest('[data-thide]')){$('atray').append(b.closest('.atile'));arrSave()}
  else if(b=e.target.closest('[data-ahide]')){const t=$('abrd').querySelector(`[data-k="${CSS.escape(b.dataset.ahide)}"]`);cur.asel=null;if(t){$('atray').append(t);arrSave()}}
  else if(b=e.target.closest('[data-aset]')){const k=cur.asel;if(k){A.save({size:{...c.size,[k]:b.dataset.aset}});setTimeout(()=>{drawArrange();showReal(k)},30)}}
  else if(b=e.target.closest('[data-acol]')){const k=cur.asel,v=+b.dataset.acol;if(k){const col={...c.col};if(v)col[k]=v;else delete col[k];A.save({col,side:{...c.side,[k]:'l'}});setTimeout(()=>{drawArrange();showReal(k)},30)}}
  else if(e.target.closest('[data-aunsel]')||(e.target.id==='abrd'&&cur.asel)){cur.asel=null;drawArrange()}
  else if(b=e.target.closest('[data-tadd]')){$('abrd').append(b.closest('.atile'));arrSave()}});
/* drag cards around the mini Home (mouse, pen or finger) */
{let d=null;
 const scroller=()=>$('dlg');
 $('dFields').addEventListener('pointerdown',e=>{const t=e.target.closest('.atile');if(!t||!cur?.arr||e.target.closest('button')||e.button>0)return;
   const r=t.getBoundingClientRect(),touch=e.pointerType==='touch';d={t,x:e.clientX,y:e.clientY,ox:e.clientX-r.left,oy:e.clientY-r.top,w:r.width,on:false,id:e.pointerId,touch,armed:!touch};
   if(touch){const me=d;d.ht=setTimeout(()=>{if(d!==me)return;me.armed=true;t.classList.add('armed');navigator.vibrate?.(8)},260)}else t.setPointerCapture?.(e.pointerId)});
 document.addEventListener('touchmove',e=>{if(d?.armed&&d.touch)e.preventDefault()},{passive:false});
 document.addEventListener('pointermove',e=>{if(!d||e.pointerId!==d.id)return;
   if(!d.armed){if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>8){clearTimeout(d.ht);d=null}return}
   if(!d.on){if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<(d.touch?2:6))return;d.on=true;$('awrap')?.classList.add('drag');d.g=d.t.cloneNode(true);d.g.classList.add('aghost');d.g.style.width=d.w+'px';document.body.append(d.g);d.t.classList.add('dragging')}
   e.preventDefault();d.g.style.left=(e.clientX-d.ox)+'px';d.g.style.top=(e.clientY-d.oy)+'px';
   const sc=scroller(),sr=sc.getBoundingClientRect();if(e.clientY<sr.top+50)sc.scrollTop-=10;else if(e.clientY>sr.bottom-50)sc.scrollTop+=10;
   const el=document.elementFromPoint(e.clientX,e.clientY),o=el?.closest('.atile'),brd=$('abrd'),tray=$('atray');
   brd.classList.toggle('over',!!el?.closest('#abrd'));tray.classList.toggle('over',!!el?.closest('#atray'));
   if(o&&o!==d.t){const r=o.getBoundingClientRect(),after=o.classList.contains('l')||!o.closest('#abrd')?(o.closest('#atray')?e.clientX>r.left+r.width/2:e.clientY>r.top+r.height/2):e.clientX>r.left+r.width/2;if(after?o.nextElementSibling!==d.t:o.previousElementSibling!==d.t)after?o.after(d.t):o.before(d.t);return}
   if(o===d.t)return;
   if(el?.closest('#atray')){if(d.t.parentElement!==tray)tray.append(d.t)}
   else if(el?.closest('#abrd')){const ls=brd.lastElementChild;if(!ls||e.clientY>ls.getBoundingClientRect().bottom)brd.append(d.t)}
   if(d.t.parentElement===brd){const n=NCOL(),sp=SPAN([...d.t.classList].find(x=>['s','m','l','w'].includes(x))||'l',n);if(sp<n){const r=brd.getBoundingClientRect(),cs=getComputedStyle(brd),pl=parseFloat(cs.paddingLeft)||0,gp=parseFloat(cs.columnGap)||0,cw=(r.width-2*pl-gp*(n-1))/n,left=e.clientX-d.ox+cw*sp/2;
     d.col=Math.max(1,Math.min(n-sp+1,Math.floor((left-r.left-pl)/(cw+gp))+1-Math.floor(sp/2)+ (sp===1?0:0)));d.t.style.gridColumn=`${d.col} / span ${sp}`}}
   if(d.t.parentElement===brd&&brd.classList.contains('pack')&&!d.t.style.gridRowEnd){d.t.style.gridRowEnd='span 34';d.t.style.minHeight='58px'}else if(d.t.parentElement===tray){d.t.style.gridRowEnd='';d.t.style.minHeight=''}});
 const end=e=>{if(!d||e.pointerId!==d.id)return;const x=d;d=null;clearTimeout(x.ht);x.t.classList.remove('armed');if(e.type==='pointercancel'&&!x.on)return;
   $('abrd')?.classList.remove('over');$('atray')?.classList.remove('over');
   if(x.on){x.g.remove();x.t.classList.remove('dragging');$('awrap')?.classList.remove('drag');if(x.t.closest('#abrd')){cur.asel=x.t.dataset.k;if(x.col)dropCol={k:x.t.dataset.k,col:x.col}}else if(cur.asel===x.t.dataset.k)cur.asel=null;if(e.type==='pointerup')arrSave();else setTimeout(drawArrange,30);return}
   if(e.type==='pointerup'&&x.t.closest('#abrd')){const k=x.t.dataset.k;cur.asel=cur.asel===k?null:k;drawArrange();if(cur.asel)showReal(k)}};
 document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end)}
const HT0={music:'Music',films:'Films',weather:'',papers:'Papers',folks:'People',bikes:'Bikes',chart:'',chart2:'',status:'Status',notes:'Notes',countdown:'Countdown',strava:'Runs & rides',counter:'Visits',jar:'This week’s jar',hot:'What\'s hot',quests:'Current quests',reminders:'Reminders',dice:'',lists:''};
function htitle(k){const s=document.querySelector(`[data-hs="${k}"]`);if(!s)return k in HT0?HT0[k]:HSEC[k][0];const el=s.querySelector('h2');const tn=el&&[...el.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());return tn?tn.textContent.trim():''}
$('dFields').addEventListener('click',e=>{if(!cur?.arr||!e.target.closest('[data-acopy]'))return;const s={...setDoc()};delete s.homeP;items=items.map(x=>x.id==='settings'?s:x);put(s);setTimeout(drawArrange,30)});
$('dFields').addEventListener('click',e=>{if(!cur?.arr)return;let b;const c=homeCfg();
  if(b=e.target.closest('[data-amv]')){const[k,d]=b.dataset.amv.split(':'),o=[...c.order],i=o.indexOf(k),j=i+ +d;[o[i],o[j]]=[o[j],o[i]];saveHome({order:o});setTimeout(drawArrange,30)}
  else if(b=e.target.closest('[data-asize]')){const k=b.dataset.asize,sz=szOf(c,k),nx={s:'m',m:'l',l:'w',w:'s'}[sz];saveHome({size:{...c.size,[k]:nx}});setTimeout(drawArrange,30)}
  else if(b=e.target.closest('[data-aside]')){const k=b.dataset.aside;saveHome({side:{...c.side,[k]:c.side[k]==='r'?'l':'r'}});setTimeout(drawArrange,30)}
  else if(e.target.closest('[data-areset]')){AC().reset();setTimeout(drawArrange,30)}});
$('dFields').addEventListener('change',e=>{if(!cur?.arr)return;let t;const c=AC().c,saveHome=AC().save;
  if(t=e.target.closest('[data-ashow]')){const k=t.dataset.ashow;let hd=c.hidden.filter(x=>x!==k);if(!t.checked)hd.push(k);let o=c.order;if(t.checked&&c.hidden.includes(k)){const r=c.order.filter(x=>x!==k);let at=0;r.forEach((x,i)=>{if(!c.hidden.includes(x))at=i+1});o=[...r.slice(0,at),k,...r.slice(at)]}saveHome({hidden:hd,order:o});setTimeout(drawArrange,30)}
  else if(e.target.closest('[data-aweeks]'))saveHome({weeks:e.target.checked});
  else if(e.target.closest('[data-apack]')){saveHome({pack:e.target.checked});setTimeout(drawArrange,30)}
  else if(e.target.closest('[data-awkn]'))saveHome({wkn:+e.target.value});
  else if(t=e.target.closest('[data-atitle]'))saveHome({titles:{...c.titles,[t.dataset.atitle]:t.value.trim()}})});
