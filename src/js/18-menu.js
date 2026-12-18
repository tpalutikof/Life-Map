/* floating menu: Arrange, Settings and quick add from anywhere once the header has scrolled away */
/* while a box like Customise is open, the page behind is pinned in place, so swipes scroll the box and not the page (iPhone Safari otherwise scrolls the page) */
{let lockY=null;const ov=$('ov');
 const sync=()=>{const want=ov.classList.contains('on')&&!ov.classList.contains('arrmode'),b=document.body;
   if(want&&lockY===null){lockY=scrollY;b.style.position='fixed';b.style.top=-lockY+'px';b.style.left='0';b.style.right='0';b.style.width='100%';document.documentElement.style.overflow='hidden'}
   else if(!want&&lockY!==null){const y=lockY;lockY=null;b.style.position=b.style.top=b.style.left=b.style.right=b.style.width='';document.documentElement.style.overflow='';scrollTo(0,y)}};
 new MutationObserver(sync).observe(ov,{attributes:true,attributeFilter:['class']})}
const SVI=(d,fill)=>`<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" ${fill?'fill="currentColor"':'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'}>${d}</svg>`;
const FI0={con:SVI('<path d="M7.5 7h9a5 5 0 0 1 4.8 6.3l-1 3.7a2.6 2.6 0 0 1-4.5 1L14 16h-4l-1.8 2a2.6 2.6 0 0 1-4.5-1l-1-3.7A5 5 0 0 1 7.5 7z"/><path d="M8 10.5v3M6.5 12h3"/><circle cx="15.5" cy="11" r=".6" fill="currentColor"/><circle cx="17" cy="13" r=".6" fill="currentColor"/>'),arr:SVI('<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="5" rx="2"/><rect x="13" y="10" width="8" height="11" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/>'),
  look:SVI('<path d="M12 3a9 9 0 1 0 0 18c1 0 1.5-.7 1.5-1.5 0-1.2-1-1.5-1-2.5s.8-1.5 2-1.5H17a4 4 0 0 0 4-4c0-4.7-4-8.5-9-8.5z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/>'),
  prefs:SVI('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>')};
/* the Customise / Arrange / Settings buttons up top wear the same icons as the floating menu */
{const ic={gear:FI0.look,arrbtn:FI0.arr,prefs:FI0.prefs,conbtn:FI0.con};for(const[id,svg]of Object.entries(ic)){const b=$(id);if(!b)continue;const l=b.textContent.trim();b.classList.add('gico');b.innerHTML=svg+`<span>${l}</span>`;b.setAttribute('aria-label',l);b.title=l}}
/* floating dots: a Sims-style pie of round buttons. It does the usual things, and also jumps to any tab and to any box on that tab. */
{const f=document.createElement('div');f.id='fab';f.hidden=true;
 f.innerHTML=`<div class="fabm" id="fabm" hidden role="menu" aria-label="Menu"></div><button type="button" class="fabb" aria-label="Menu" aria-expanded="false" aria-controls="fabm"><i></i><i></i><i></i></button>`;document.body.append(f);
 const m=f.querySelector('#fabm'),b=f.querySelector('.fabb');let lvl='root',open=false;
 const SV=SVI;const _unused=(d,fill)=>`<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" ${fill?'fill="currentColor"':'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'}>${d}</svg>`;
 const FI={...FI0,go:SV('<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>'),add:SV('<path d="M12 5v14M5 12h14"/>'),saw:SV('<circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'),arr:SV('<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="5" rx="2"/><rect x="13" y="10" width="8" height="11" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/>'),
   look:SV('<path d="M12 3a9 9 0 1 0 0 18c1 0 1.5-.7 1.5-1.5 0-1.2-1-1.5-1-2.5s.8-1.5 2-1.5H17a4 4 0 0 0 4-4c0-4.7-4-8.5-9-8.5z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/>'),prefs:SV('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
   top:SV('<path d="M12 19V5M5 12l7-7 7 7"/>'),back:SV('<path d="M15 5l-7 7 7 7"/>'),box:SV('<rect x="4" y="5" width="16" height="14" rx="3"/><path d="M8 10h8M8 14h5"/>'),sub:SV('<path d="M5 12h14M13 6l6 6-6 6"/>')};
 const secs=()=>{const out=[];const g=document.querySelector('#view .hgrid'),list=g?[...g.children]:[...document.querySelectorAll('#view section')].filter(x=>!x.parentElement.closest('#view section'));for(const it of list){if(it.hidden||getComputedStyle(it).display==='none')continue;const h2=it.querySelector('h2')?.cloneNode(true);h2?.querySelectorAll('button,.chip,.htag,select,label').forEach(x=>x.remove());const t=(h2?.textContent||HSEC[it.dataset.hs]?.[0]||'').replace(/\+ ?Add|Edit/g,'').trim();if(t)out.push([t,it])}
   if(view==='home'){const w=document.getElementById('weeks');if(w)out.push([document.getElementById('wkttl')?.textContent||'Coming weeks',w.closest('section')||w])}return out};
 let targets=[];
 const item=(k,lab,ic,cls='')=>`<button type="button" role="menuitem" class="fp ${cls}" data-fp="${esc(k)}"><span class="fpi">${ic}</span><span class="fpl">${esc(lab)}</span></button>`;
 const draw=()=>{let h='';
   if(lvl==='root')h=[['go','Go to…','go'],['add','Quick add','add'],['saw','I saw someone…','saw'],['con','Console mode','con'],['arr','Arrange','arr'],['look','Customise','look'],['prefs','Settings','prefs'],['top','Back to top','top']].map(([k,l,i])=>item(k,l,FI[i],k==='go'?'hl':'')).join('');
   else if(lvl==='tabs')h=item('back','Back',FI.back,'fbk')+NAV.map(([k,l,vs,ic])=>item('tab:'+k,l,`<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">${ic}</svg>`,vs.includes(view)?'cur':'')).join('');
   else{const g=NAV.find(n=>n[2].includes(view));targets=secs();
     h=item('tabsback','All tabs',FI.back,'fbk')+(g&&g[2].length>1?g[2].filter(v=>v!==view).map(v=>item('view:'+v,SUBN[v]||v,FI.sub,'sv')).join(''):'')+(targets.length?targets.map(([t],i)=>item('sec:'+i,t,FI.box)).join(''):'<p class="fpe">Nothing to jump to here.</p>')}
   const tmp=document.createElement('div');tmp.innerHTML=h;const kids=[...tmp.children],pin=kids[0]?.classList.contains('fbk')?kids.shift():null;
   m.innerHTML='';m.dataset.lvl=lvl;const wh=document.createElement('div');wh.className='fpw';wh.append(...kids);m.append(wh);if(pin){pin.classList.add('pin');m.append(pin)}
   const n=kids.length;kids.forEach((c,i)=>c.style.setProperty('--d',Math.min(8,n-1-i)*22+'ms'));
   wh.classList.toggle('wheel',n>7);wh.scrollTop=0;if(!m.hidden)spin(wh);m.querySelectorAll('.fp').forEach(c=>c.addEventListener('animationend',()=>c.style.animation='none',{once:true}));wh.onscroll=()=>requestAnimationFrame(()=>spin(wh))};
 /* items curve out round the middle of the wheel and fade towards its ends */
 const spin=wh=>{const r=wh.getBoundingClientRect(),mid=r.top+r.height/2,half=r.height/2||1,wheel=wh.classList.contains('wheel');
   for(const c of wh.children){const b=c.getBoundingClientRect(),d=Math.max(-1,Math.min(1,(b.top+b.height/2-mid)/half));
     c.style.setProperty('--x',Math.round(-(1-d*d)*(wheel?44:Math.min(40,wh.children.length*5)))+'px');c.style.setProperty('--o',wheel?(1-Math.pow(Math.abs(d),3)*.85).toFixed(2):1);c.style.setProperty('--s',wheel?(1-Math.abs(d)*.12).toFixed(3):1)}};
 const tog=o=>{open=o;if(o){lvl='root';draw()}m.hidden=!o;if(o){const w=m.querySelector('.fpw');if(w)spin(w)}f.classList.toggle('open',o);b.setAttribute('aria-expanded',o)};
 new IntersectionObserver(([en])=>{f.hidden=en.isIntersecting&&!open;}).observe(document.querySelector('.lvlrow')||document.querySelector('header.cover'));
 b.onclick=()=>tog(!open);document.addEventListener('click',e=>{if(open&&!e.target.closest('#fab'))tog(false)});
 document.addEventListener('keydown',e=>{if(open&&e.key==='Escape')tog(false)});
 const after=(to,fn)=>{let n=0;const t=setInterval(()=>{if(++n>30||view===to){clearInterval(t);requestAnimationFrame(fn)}},50)};
 m.addEventListener('click',e=>{const a=e.target.closest('[data-fp]')?.dataset.fp;if(!a)return;e.stopPropagation();
   if(a==='go'){lvl='secs';draw();return}if(a==='back'){lvl='root';draw();return}if(a==='tabsback'){lvl='tabs';draw();return}
   if(a.startsWith('tab:')||a.startsWith('view:')){const k=a.slice(a.indexOf(':')+1),g=a.startsWith('tab:')?NAV.find(n=>n[0]===k):null,to=g?(g[2].includes(view)?view:(lastSub[k]||g[2][0])):k;
     if(to!==view){location.hash='#'+to;scrollTo(0,0)}after(to,()=>{lvl='secs';draw()});return}
   if(a.startsWith('sec:')){const el=targets[+a.slice(4)]?.[1];tog(false);if(el){const y=el.getBoundingClientRect().top+scrollY-12;scrollTo({top:Math.max(0,y),behavior:'smooth'});el.classList.remove('locate');void el.offsetWidth;el.classList.add('locate');setTimeout(()=>el.classList.remove('locate'),1800)}return}
   tog(false);if(a==='top')scrollTo({top:0,behavior:'smooth'});else if(a==='add'){scrollTo({top:0,behavior:'smooth'});setTimeout(()=>$('capText').focus(),450)}
   else if(a==='saw')openSaw();else if(a==='con')conEnter0();else if(a==='arr')openArrange();else openSettings(a)})}
/* text boxes grow as you type; Enter still saves (Shift+Enter for a new line) */
function growTA(t){if(!t||CSS.supports?.('field-sizing','content'))return;t.style.height='auto';t.style.height=Math.min(t.scrollHeight+2,320)+'px'}
document.addEventListener('input',e=>{if(e.target.matches?.('textarea.grow'))growTA(e.target)});
document.addEventListener('keydown',e=>{const t=e.target;if(t.matches?.('textarea.grow')&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();t.form?.requestSubmit()}});
new MutationObserver(()=>{for(const t of document.querySelectorAll('#dFields textarea.grow'))growTA(t)}).observe(document.getElementById('dFields'),{childList:true});