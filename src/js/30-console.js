/* console mode: a PS3-style cross-bar on top of the map. Same data, quick actions only; anything bigger opens the map at the right place.
   Look lives in settings.con: {th theme, c [top,middle,bottom], a accent, bg photo, bgdim, waves, tod, spot, snd} */
const CON_TH={deep:{n:'Deep blue',c:['#0c1f3f','#173a6b','#0a1730'],a:'#8fc3ff'},dusk:{n:'Dusk',c:['#24133a','#5a2a6e','#150b24'],a:'#ffb3d9'},
  forest:{n:'Forest',c:['#0c261a','#1d5638','#08170f'],a:'#9be3a8'},ember:{n:'Ember',c:['#33110a','#8a3414','#1b0905'],a:'#ffc27a'},
  ocean:{n:'Ocean',c:['#052a33','#0f6a80','#031a21'],a:'#8fe7f0'},lilac:{n:'Lilac',c:['#231d45','#5f4fa0','#16122c'],a:'#d8ccff'},
  midnight:{n:'Midnight',c:['#07080b','#1b1f27','#000000'],a:'#cfd6e4'},map:{n:'My map',c:null,a:null},custom:{n:'My own',c:null,a:null}};
const CON_DEF={th:'deep',c:['#0c1f3f','#173a6b','#0a1730'],a:'#8fc3ff',bgdim:55,waves:true,tod:true,spot:true,snd:false};
const conCfg=()=>({...CON_DEF,...(setDoc().con||{})});
const conSave=patch=>{const s=setDoc();put({...s,con:{...(s.con||{}),...patch}})};
const chx=h=>{h=String(h||'#000').replace('#','');if(h.length===3)h=[...h].map(c=>c+c).join('');return[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)||0)};
const cmix=(a,b,t)=>'#'+chx(a).map((v,i)=>Math.round(v+(chx(b)[i]-v)*t).toString(16).padStart(2,'0')).join('');
function conColours(c){const t=c.th;if(t==='custom')return{c:c.c,a:c.a};
  if(t==='map'){const sk=skinOf(setDoc().skin||'earthen')||SKINS.earthen,base=sk.c[0],acc=sk.c[2]||'#ffffff';return{c:[cmix(base,'#000000',.72),cmix(base,'#000000',.45),cmix(base,'#000000',.86)],a:cmix(acc,'#ffffff',.45)}}
  return CON_TH[t]?.c?CON_TH[t]:CON_TH.deep}
const CI=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const CSEC=[
 ['you','You','<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'],
 ['people','People','<circle cx="9" cy="8" r="3.5"/><circle cx="17" cy="9" r="2.6"/><path d="M2.5 20c1-3.6 3.6-5.5 6.5-5.5s5.5 1.9 6.5 5.5M15 14.6c2.6 0 4.8 1.7 5.6 4.9"/>'],
 ['hobbies','Hobbies','<path d="M12 3c2 3.5 5 5 5 9a5 5 0 0 1-10 0c0-2 1-3.4 2-4.5.3 1.8 1.2 2.6 2 2.8C11 8 11.5 5.5 12 3z"/>'],
 ['training','Training','<path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12"/>'],
 ['phd','PhD','<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5"/>'],
 ['calendar','Calendar','<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'],
 ['garage','Garage','<circle cx="6" cy="16" r="4"/><circle cx="18" cy="16" r="4"/><path d="M6 16l4-8h5l3 8M9 6h3"/>'],
 ['set','Settings','<circle cx="12" cy="12" r="3"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/><circle cx="12" cy="12" r="6.4"/>']];
var conOn=false,conS=1,conI={},conData=null,conBuilt=false,conTick=0,conSpot={img:null,col:null};
const CROW=68,CROWON=128;
const cAv=(txt,col,img)=>`<span class="cav" style="--a:${col}">${img?`<img src="${img}" alt="" loading="lazy">`:esc(txt)}</span>`;
const cIcAv=(d,col)=>`<span class="cav ic" style="--a:${col}">${CI(d)}</span>`;
const daysTxt=n=>n===0?'today':n===1?'tomorrow':n===-1?'yesterday':n>0?`in ${n} days`:`${-n} days ago`;
/* anything bigger than a quick action: leave console mode and open the normal map at the right place */
function conGo(v,fn){conExit();if(view!==v){location.hash='#'+v;scrollTo(0,0)}let n=0;const t=setInterval(()=>{if(++n>40||view===v){clearInterval(t);requestAnimationFrame(()=>fn&&fn())}},40)}
function weekRound(){const mon=weekOf(T()),t=T(),ev=by('event').filter(e=>e.date>=mon&&e.date<=t),ppl=new Set();
  for(const e of ev)for(const p of e.people||[])ppl.add(p);for(const p of by('people'))if(p.last&&p.last>=mon&&p.last<=t)ppl.add(p.id);
  return{ppl:ppl.size,hob:ev.filter(e=>e.hobby).length,wo:by('workout').filter(w=>w.date>=mon&&w.date<=t).length}}
function conLevel(){const L=withBonus(xpLog()),tot=L.reduce((a,x)=>a+x.xp,0);let tl=0;try{const S=skillsOf(L);tl=SKO.reduce((a,k)=>a+S[k].lvl,0)}catch(e){tl=level(tot).l}return{L,tot,tl}}
const sawP=p=>{put({id:uid(),sec:'event',logged:true,title:'Caught up with '+p.title,date:T(),people:[p.id]});conNote(`Logged: caught up with ${p.title}`,'+'+xpv('people')+' XP');conChime()};

/* every column of the bar: its quick actions and its things */
function conBuild(){const c=conCfg(),D={};
  {const{L,tot,tl}=conLevel(),goal=jarGoal(),mon=weekOf(T()),js=jarSplit(L.filter(x=>x.d>=mon),goal),gd=jarStyle()==='garden',got=setDoc().ach||{},
     ach=ACH.filter(a=>got[a[0]]).sort((x,y)=>got[y[0]].localeCompare(got[x[0]])),wr=weekRound(),st=dayStreak(L),win=by('wins').sort((a,b)=>(b.date||'').localeCompare(a.date||''))[0];
   D.you={q:[['Add a good thing',()=>conGo('home',()=>{$('capSec').value='wins';$('capText').focus()})],['Open progress',()=>conGo('skills')]],items:[
    {t:`Level ${tl}`,m:`${Math.floor(tot).toLocaleString()} XP`,av:cIcAv('<path d="M12 3l2.6 5.6 6 .6-4.5 4 1.3 6L12 16.2 6.6 19.2l1.3-6-4.5-4 6-.6z"/>','#e8a317'),d:`${Math.floor(tot).toLocaleString()} XP all time · ${st}-day streak`,p:[['See skills',()=>conGo('skills')]]},
    {t:gd?'This week’s garden':'This week’s jar',m:`${Math.round(js.cur/goal*100)}%`,av:cIcAv(gd?'<path d="M12 21v-8M12 13c-4 0-6-3-6-6 3 0 6 2 6 6zM12 11c0-4 3-7 7-7 0 4-3 7-7 7z"/>':'<path d="M7 4h10M8 4v3c-2 1-3 3-3 5v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6c0-2-1-4-3-5V4"/>','#8fe3a1'),
     d:`${js.cur} / ${goal} XP · ${goal-js.cur} to ${gd?'the next tree':'fill it'}${js.n?` · ${js.n} ${gd?'grown':'filled'} this week`:''}`,bar:js.cur/goal,p:[['Look inside',()=>conGo('home',()=>openJar(mon))]]},
    {t:'This week',m:`${wr.ppl} people · ${wr.hob} sessions`,av:cIcAv('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>','#f2c14e'),d:`${wr.ppl} ${wr.ppl===1?'person':'people'} seen · ${wr.hob} hobby session${wr.hob===1?'':'s'} · ${wr.wo} workout${wr.wo===1?'':'s'}`,p:[['Weeks',()=>conGo('weeks')]]},
    {t:'Achievements',m:`${ach.length} of ${ACH.length}`,av:cIcAv('<circle cx="12" cy="9" r="5"/><path d="M8.5 13 7 21l5-3 5 3-1.5-8"/>','#c77dab'),d:`${ach.length} of ${ACH.length} unlocked${ach[0]?` · latest: ${ach[0][1]}`:''}`,p:[['Diary',()=>conGo('ach')]]},
    ...(win?[{t:'Latest good thing',m:win.title,av:cIcAv('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>','#ff8fa3'),d:`${win.title}${win.date?' · '+nice(win.date):''}`,p:[['Add another',()=>conGo('home',()=>{$('capSec').value='wins';$('capText').focus()})]]}]:[])]}}
  {const ps=people().map(p=>({p,s:seen(p)})).sort((a,b)=>(b.s||'').localeCompare(a.s||''));
   D.people={q:[['Plan a hangout',()=>conGo('people',()=>document.querySelector('.hgw')?.scrollIntoView({behavior:'smooth',block:'start'}))],['I saw someone…',()=>conGo('home',()=>openSaw())]],
    empty:'No people yet. Add them on the map.',items:ps.map(({p,s})=>{const n=s?-dd(s):null,nx=nextWith(p);
     return{t:p.title,m:n===null?'not yet':n===0?'today':n+'d',av:cAv(ini(p.title),avc(p.title),p.img?blob(p.img):''),d:`${s?'Seen '+ago(n):'Not seen yet'}${nx?` · ${nx.title}, ${nice(nx.date)}`:''}`,
      p:[[s===T()?'Seen today ✓':'Seen them today',()=>{if(seen(p)===T())return conNote(`Already logged ${p.title} today`);sawP(p)}],['Plan',()=>conGo('calendar',()=>newItem('event',{title:'See '+p.title,date:T(),people:[p.id]}))],['Open',()=>conGo('people',()=>open(p))]]}})}}
  {const hs=by('hobbies').map(h=>({h,x:hobHeat(h)})).sort((a,b)=>b.x-a.x);
   D.hobbies={q:[['Add a hobby',()=>conGo('hobbies',()=>newItem('hobbies'))]],empty:'No hobbies yet.',items:hs.map(({h,x})=>{const l=hobLast(h),n=l?-dd(l):null,wk=streak(hobDays(h));
     return{t:h.title,m:HL(x),av:cAv(ini(h.title),hc(x),h.img?blob(h.img):''),d:`${HL(x)} · ${l?'last done '+ago(n):'not done yet'}${wk>1?` · ${wk}-week streak`:''}`,
      p:[[l===T()?'Done today ✓':'Did it today',()=>{put({id:uid(),sec:'event',title:h.title,date:T(),hobby:h.id,log:true});conNote(`${h.title} logged for today`,'+'+xpv('hobby')+' XP');conChime()}],['Plan',()=>conGo('calendar',()=>newItem('event',{title:h.title,date:T(),hobby:h.id}))],['Open',()=>conGo('hobbies',()=>open(h))]]}})}}
  {const pl=by('plan'),wo=by('workout').sort((a,b)=>(b.date||'').localeCompare(a.date||'')).slice(0,6),wr=weekRound(),lastOf=p=>by('workout').filter(w=>w.title===p.title).map(w=>w.date).sort().pop();
   D.training={q:[['Blank workout',()=>conGo('training',()=>openWk('workout',{id:uid(),sec:'workout',title:'',date:T()},true))],['Open training',()=>conGo('training')]],empty:'No plans or workouts yet.',items:[
    ...pl.map(p=>{const l=lastOf(p);return{t:p.title,m:`${(p.rows||[]).length} exercises`,av:cIcAv(CSEC[3][2],'#e8743b'),d:`${(p.rows||[]).length} exercise${(p.rows||[]).length===1?'':'s'} · ${l?'last done '+ago(-dd(l)):'not done yet'} · ${wr.wo} workout${wr.wo===1?'':'s'} this week`,p:[['Start workout',()=>conGo('training',()=>startPlan(p))],['Open',()=>conGo('training')]]}}),
    ...wo.map(w=>({t:w.title||'Workout',m:nice(w.date),av:cIcAv('<path d="M5 12l4 4 10-10"/>','#9a6b4f'),d:`${nice(w.date)} · ${(w.sets||[]).length} set${(w.sets||[]).length===1?'':'s'}`,p:[['Open',()=>conGo('training')]]}))]}}
  {const sts=by('stream').filter(s=>s.status!=='done').sort((a,b)=>ST.findIndex(x=>x[0]===a.status)-ST.findIndex(x=>x[0]===b.status)),td=by('phdtodo').filter(x=>!x.done).sort((a,b)=>(a.date||'9').localeCompare(b.date||'9'));
   const ring=v=>`<span class="cav ic ring" style="--a:#8a6fd1;--v:${Math.max(0,Math.min(100,+v||0))}"><b>${Math.round(+v||0)}%</b></span>`;
   D.phd={q:[['Log research',()=>conGo('phd',()=>newItem('phdlog',{date:T(),kind:'lab'}))],['Add an action',()=>conGo('phd',()=>newItem('phdtodo'))]],empty:'Nothing on the PhD list.',items:[
    ...td.map(x=>{const n=x.date?dd(x.date):null;return{t:x.title,m:x.date?daysTxt(n):'no date',av:cIcAv('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12l3 3 5-6"/>',n!==null&&n<0?'#d7263d':'#6db3ec'),d:`Action · ${x.date?`due ${nice(x.date)} (${daysTxt(n)})`:'no date'}`,p:[['Done',()=>{put({...x,done:true,doneAt:T()});conNote('Done: '+x.title);conChime()}],['Open',()=>conGo('phd',()=>open(x))]]}}),
    ...sts.map(s=>{const st=ST.find(x=>x[0]===s.status)||ST[0];return{t:s.title,m:st[1],av:ring(s.prog),d:`${st[1]} · ${Math.round(+s.prog||0)}% done`,p:[['+10%',()=>put({...s,prog:Math.min(100,(+s.prog||0)+10)})],['Open',()=>conGo('phd',()=>open(s))]]}})]}}
  {const ev=evRange(T(),add(T(),120)).slice(0,40);
   D.calendar={q:[['Plan something',()=>conGo('calendar',()=>newItem('event',{date:T()}))],['Open calendar',()=>conGo('calendar')]],empty:'Nothing planned in the next few months.',items:ev.map(e=>{const d=pd(e.date),n=dd(e.date),who=(e.people||[]).map(id=>get(id)?.title).filter(Boolean);
     return{t:e.title,m:daysTxt(n),av:`<span class="cav cdate" style="--a:${e.bd?'#f07aa8':e.ext?'#7f8aa3':e.people?.length?'#f07aa8':e.hobby?'#6cc27b':'#6db3ec'}"><b>${d.getDate()}</b><small>${MON[d.getMonth()]}</small></span>`,
      d:`${nice(e.date)}${e.end&&e.end!==e.date?' – '+nice(e.end):''}${e.time?' · '+e.time:''}${who.length&&!e.bd?' · with '+who.join(', '):''}${e.ext?' · '+(e.src||'calendar'):''}`,
      p:[['Open',()=>{if(e.ext)return conNote(`${e.title}: change it in your calendar app`);if(e.bd)return conGo('people',()=>{const p=get(e.bd);if(p)open(p)});const it=get(e.id);conGo('calendar',()=>{selDay=e.date;calM=new Date(d.getFullYear(),d.getMonth(),1);render();if(it)open(it)})}]]}})}}
  {const bs=by('bike').sort((a,b)=>(a.status==='sold')-(b.status==='sold'));
   D.garage={q:[['Add a bike',()=>conGo('garage',()=>newItem('bike',{status:'project'}))],['Open garage',()=>conGo('garage')]],empty:'No bikes in the garage yet.',items:bs.map(b=>{const s=BST[b.status]||BST.project;
     return{t:b.title,m:s[0],av:b.img?cAv('',null,blob(b.img)):cIcAv(CSEC[6][2],'#b9a3e3'),d:`${s[0]}${b.note?' · '+String(b.note).split('\n')[0].slice(0,80):''}`,p:[['Open',()=>conGo('garage',()=>openBike(b.id))]]}})}}
  {const on=(k,l)=>[[c[k]?'On ✓':'On',()=>conSet({[k]:true})],[!c[k]?'Off ✓':'Off',()=>conSet({[k]:false})]];
   D.set={q:[['Map colours and fonts',()=>conGo('home',()=>openSettings('look'))]],items:[
    {k:'th',t:'Colours',m:(CON_TH[c.th]||CON_TH.deep).n,av:cIcAv('<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18" opacity=".4"/>',conColours(c).a),d:'Pick a look for the console. “My map” follows your map’s theme.',
     sw:Object.entries(CON_TH).filter(([k])=>k!=='custom').map(([k,v])=>{const cc=k==='map'?conColours({th:'map'}):v;return[k,v.n,cc.c,cc.a]}),cycle:1},
    {k:'own',t:'My own colours',m:c.th==='custom'?'in use':'',av:cIcAv('<path d="M12 3a9 9 0 1 0 0 18c1 0 1.5-.7 1.5-1.5 0-1.2-1-1.5-1-2.5s.8-1.5 2-1.5H17a4 4 0 0 0 4-4c0-4.7-4-8.5-9-8.5z"/>',c.a),d:'Top, middle and bottom of the background, then the highlight. Changing one switches to these colours.',own:1},
    {k:'bg',t:'Background photo',m:c.bg?'on':'none',av:c.bg?cAv('',null,blob(c.bg)):cIcAv('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 8"/>','#9ec5ff'),d:c.bg?'Your photo sits behind the console with your colours washed over it.':'Put one of your photos behind the console, like a PS3 wallpaper.',bgf:1},
    {k:'waves',t:'Waves',m:c.waves?'on':'off',av:cIcAv('<path d="M2 12c3-3 5-3 8 0s5 3 8 0 3-2 4-1M2 17c3-3 5-3 8 0s5 3 8 0 3-2 4-1"/>','#8fc3ff'),d:'Soft light waves drifting along the bottom.',p:on('waves')},
    {k:'tod',t:'Time of day and season',m:c.tod?'on':'off',av:cIcAv('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2"/>','#ffcf7a'),d:'Warmer in the evening, darker at night, cooler in winter.',p:on('tod')},
    {k:'spot',t:'Album art tint',m:c.spot?'on':'off',av:cIcAv('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/>','#1ed760'),d:`What you’re playing on Spotify tints the background.${window.SITE?'':' Works on the website version.'}`,p:on('spot')},
    {k:'snd',t:'Sounds',m:c.snd?'on':'off',av:cIcAv('<path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>','#cfd6e4'),d:'Little clicks when you move and a chime when you do something.',p:on('snd')}]}}
  return D}
function conSet(p){const c=conCfg();conSave(p);if(p.snd===true||(c.snd&&!('snd' in p)))setTimeout(conChime,30)}

/* page */
function conHtml(){return `<div class="cbg"></div><div class="cimg"></div><div class="cwash"></div><div class="ctint ct1"></div><div class="ctint ct2"></div><div class="cspot"></div>
 <svg class="cwaves" viewBox="0 0 1280 200" preserveAspectRatio="none" aria-hidden="true">${[[70,26,640,2,.35,46],[100,22,1280,10,.22,64],[140,30,640,28,.14,90]].map(([y,a,wl,sw,op,s],i)=>{let d=`M0 ${y} Q ${wl/4} ${y-a} ${wl/2} ${y}`;for(let x=wl;x<=2560;x+=wl/2)d+=` T ${x} ${y}`;return `<path class="cw cw${i}" d="${d}" stroke-width="${sw}" style="--o:${op};animation-duration:${s}s"/>`}).join('')}</svg>
 <div class="ctop"><div class="cclock"><span class="cdt"></span><span class="ctm"></span></div><div class="cme"><div><b class="cname"></b><span class="cst"></span></div><span class="cmeav"></span></div></div>
 <button type="button" class="cjb" data-cjump aria-label="Search or jump to a section">${CI('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>')}<span>Search</span><kbd>/</kbd></button>
 <div class="cnote" aria-live="polite"></div>
 <div class="cq" role="group" aria-label="Quick actions"></div>
 <div class="cbarw"><nav class="cbar" role="tablist" aria-label="Console sections">${CSEC.map(([k,l,ic],i)=>`<button type="button" class="cic" role="tab" data-cs="${i}" aria-label="${l}">${CI(ic)}<span>${l}</span></button>`).join('')}</nav></div>
 <button type="button" class="cchev l" data-cchev="-1" aria-label="Previous section">${CI('<path d="M15 5l-7 7 7 7"/>')}</button><button type="button" class="cchev r" data-cchev="1" aria-label="Next section">${CI('<path d="M9 5l7 7-7 7"/>')}</button>
 <div class="cdots" aria-hidden="true">${CSEC.map((_,i)=>`<i data-cs="${i}"></i>`).join('')}<span class="cpos"></span></div>
 <div class="clist"><div class="cli" role="listbox" aria-label="Things"></div></div>
 <aside class="cwk" aria-label="This week"></aside>
 <div class="chint"><span class="kb">← → switch</span><span class="kb">↑ ↓ browse</span><span class="kb">Enter select</span><span class="kb">/ search</span><span class="tc">Swipe to move · Search to jump</span><button type="button" class="cexit" data-cexit><span class="kb">Esc </span>Back to the map</button></div>
 <div class="cjump" hidden><div class="cjbox" role="dialog" aria-label="Search and jump"><div class="cjin">${CI('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>')}<input type="search" id="cjq" placeholder="Search or jump" autocomplete="off" enterkeyhint="go"><button type="button" class="cjx" data-cjclose aria-label="Close">Esc</button></div>
  <div class="cjsec">${CSEC.map(([k,l,ic],i)=>`<button type="button" class="cjs" data-cjs="${i}">${CI(ic)}<span>${l}</span></button>`).join('')}</div><div class="cjres" role="listbox"></div></div></div>
 <input type="file" accept="image/*" id="cbgf" hidden>`}
function conEnsure(){let r=$('console');if(r)return r;r=document.createElement('div');r.id='console';r.hidden=true;r.setAttribute('role','dialog');r.setAttribute('aria-label','Console mode');r.innerHTML=conHtml();document.body.append(r);
  if(!document.querySelector('link[data-conf]')){const l=document.createElement('link');l.rel='stylesheet';l.dataset.conf='1';l.href='https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;700&display=swap';document.head.append(l)}
  conWire(r);return r}
function conLook(){const r=$('console');if(!r)return;const c=conCfg(),{c:g,a}=conColours(c);
  r.style.setProperty('--c1',g[0]);r.style.setProperty('--c2',g[1]);r.style.setProperty('--c3',g[2]);r.style.setProperty('--ca',a);
  r.classList.toggle('nowaves',!c.waves);r.classList.toggle('hasbg',!!c.bg);r.querySelector('.cimg').style.backgroundImage=c.bg?`url("${blob(c.bg)}")`:'';r.style.setProperty('--wash',c.bg?(c.bgdim??55)/100:1);
  /* time of day and season */
  const d=new Date(),h=d.getHours()+d.getMinutes()/60,m=d.getMonth();let tc='#ffffff',to=0;
  if(c.tod){if(h>=5&&h<8)[tc,to]=['#ffb27a',.22];else if(h>=8&&h<16)[tc,to]=['#fff4d6',.06];else if(h>=16&&h<20)[tc,to]=['#ff7a45',.28];else if(h>=20&&h<23)[tc,to]=['#7a4cff',.2];else[tc,to]=['#000814',.45]}
  const[sc,so]=!c.tod?['#fff',0]:[11,0,1].includes(m)?['#7fb6ff',.16]:[5,6,7].includes(m)?['#ffd27a',.12]:[2,3,4].includes(m)?['#a8f0b0',.1]:['#ffa860',.12];
  const t1=r.querySelector('.ct1'),t2=r.querySelector('.ct2');t1.style.background=tc;t1.style.opacity=to;t2.style.background=`linear-gradient(180deg,${sc},transparent 70%)`;t2.style.opacity=so;
  r.dataset.tod=!c.tod?'':h>=5&&h<8?'dawn':h<16&&h>=8?'day':h>=16&&h<20?'evening':h>=20&&h<23?'late':'night';
  /* album art tint */
  const nw=c.spot&&LX.sp?.connected&&LX.sp.now?.playing?LX.sp.now.img:null,sp=r.querySelector('.cspot');
  if(nw&&nw!==conSpot.img){conSpot.img=nw;const im=new Image();im.crossOrigin='anonymous';im.onload=()=>{try{const cv=document.createElement('canvas');cv.width=cv.height=8;const x=cv.getContext('2d');x.drawImage(im,0,0,8,8);const p=x.getImageData(0,0,8,8).data;let rr=0,gg=0,bb=0,n=0;for(let i=0;i<p.length;i+=4){const mx=Math.max(p[i],p[i+1],p[i+2]),mn=Math.min(p[i],p[i+1],p[i+2]),w=1+(mx-mn)/32;rr+=p[i]*w;gg+=p[i+1]*w;bb+=p[i+2]*w;n+=w}conSpot.col=`rgb(${rr/n|0},${gg/n|0},${bb/n|0})`}catch(e){conSpot.col=null}conLook()};im.onerror=()=>{conSpot.col=null};im.src=nw}
  if(!nw){conSpot.img=null;conSpot.col=null}
  sp.style.background=conSpot.col?`radial-gradient(120% 90% at 70% 30%,${conSpot.col},transparent 70%)`:'none';sp.style.opacity=conSpot.col?.55:0}
function conClock(){const r=$('console');if(!r||r.hidden)return;const d=new Date();r.querySelector('.cdt').textContent=`${WD[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`.toUpperCase();r.querySelector('.ctm').textContent=pad(d.getHours())+':'+pad(d.getMinutes());if(d.getMinutes()!==conClock.m){conClock.m=d.getMinutes();conLook()}}
function conHead(){const r=$('console'),s=W().status||{},{tl}=conLevel(),nm=(document.querySelector('.cover h1')?.textContent||'').replace(/[’']s map$/i,'').trim()||'You';
  r.querySelector('.cname').textContent=nm;r.querySelector('.cst').textContent=`Lv ${tl}${s.msg?' · '+s.msg:''}`;
  r.querySelector('.cmeav').innerHTML=s.img?`<img src="${blob(s.img)}" alt="">`:esc(ini(nm));
  const wr=weekRound(),goal=jarGoal(),{L}=conLevel(),js=jarSplit(L.filter(x=>x.d>=weekOf(T())),goal),gd=jarStyle()==='garden';
  r.querySelector('.cwk').innerHTML=`<span class="cwh">THIS WEEK</span><span>${wr.ppl} ${wr.ppl===1?'person':'people'} seen · ${wr.hob} hobby session${wr.hob===1?'':'s'}</span><span>${wr.wo} workout${wr.wo===1?'':'s'}</span><span>${gd?'Garden':'Jar'}: ${Math.round(js.cur/goal*100)}% to the next ${gd?'tree':'jar'}</span><div class="cpb"><i style="width:${Math.min(100,js.cur/goal*100)}%"></i></div>`}
const conKey=()=>CSEC[conS][0];
function conList(dir){const r=$('console'),k=conKey(),S=conData[k],li=r.querySelector('.cli:not(.cold)');
  if(dir&&li.children.length&&!conRM()){r.querySelectorAll('.cli.cold').forEach(x=>x.remove());const old=li.cloneNode(true);old.classList.remove('sl','sr');old.classList.add('cold',dir<0?'gr':'gl');old.removeAttribute('role');old.setAttribute('aria-hidden','true');old.style.transform=li.style.transform;li.before(old);setTimeout(()=>old.remove(),360)}
  if(conI[k]===undefined)conI[k]=0;conI[k]=Math.max(-S.q.length,Math.min(S.items.length-1,conI[k]));
  li.innerHTML=S.items.length?S.items.map((it,i)=>`<div class="crow" role="option" data-ci="${i}"><span class="cavw">${it.av}</span><div class="ctx"><span class="ct"><b>${esc(it.t)}</b>${it.m?` <small>· ${esc(it.m)}</small>`:''}</span><div class="cdet"><span class="cd">${esc(it.d||'')}</span>${it.bar!=null?`<div class="cpb"><i style="width:${Math.min(100,it.bar*100)}%"></i></div>`:''}<div class="cpills">${conPills(it,i)}</div></div></div></div>`).join(''):`<p class="cempty">${esc(S.empty||'Nothing here yet.')}</p>`;
  r.querySelector('.cq').innerHTML=S.q.map(([l],i)=>`<button type="button" class="cqa" data-cq="${i}">${esc(l)}</button>`).join('');
  if(dir){for(const el of [li,r.querySelector('.cq')]){el.classList.remove('sl','sr');void el.offsetWidth;el.classList.add(dir<0?'sl':'sr')}}
  conSel()}
function conPills(it,i){const c=conCfg();
  if(it.sw)return it.sw.map(([k,n,g,a])=>`<button type="button" class="cpill csw ${c.th===k?'on':''}" data-cth="${k}" aria-pressed="${c.th===k}" title="${esc(n)}"><i style="background:linear-gradient(160deg,${g[0]},${g[1]} 50%,${g[2]})"><em style="background:${a}"></em></i>${esc(n)}</button>`).join('');
  if(it.own){const cc=conColours(c),g=cc.c;return ['Top','Middle','Bottom'].map((l,j)=>`<label class="cpill ccol">${l}<input type="color" data-cown="${j}" value="${esc(g[j])}"></label>`).join('')+`<label class="cpill ccol">Highlight<input type="color" data-cown="a" value="${esc(cc.a)}"></label>`}
  if(it.bgf)return `<label class="cpill pri" for="cbgf">${c.bg?'Change photo':'Choose photo'}</label>${c.bg?`<button type="button" class="cpill" data-cbgrm>Remove</button><label class="cpill crng">Colour over it<input type="range" min="0" max="90" step="5" data-cdim value="${c.bgdim??55}"></label>`:''}`;
  return (it.p||[]).map(([l],j)=>`<button type="button" class="cpill ${j===0?'pri':''}" data-cp="${i}:${j}">${esc(l)}</button>`).join('')}
/* move the highlight without rebuilding, so it slides */
function conSel(){const r=$('console');if(!r)return;const k=conKey(),i=conI[k]??0;
  r.querySelectorAll('.cic').forEach((b,j)=>{b.classList.toggle('on',j===conS);b.setAttribute('aria-selected',j===conS);b.tabIndex=j===conS?0:-1});
  r.style.setProperty('--sel',conS);if(document.activeElement?.classList?.contains('cic'))r.querySelector('.cic.on')?.focus({preventScroll:true});
  r.querySelectorAll('.cli:not(.cold)>.crow').forEach((el,j)=>{const d=j-i;el.classList.toggle('on',d===0);el.setAttribute('aria-selected',d===0);el.style.setProperty('--o',d<0?0:d===0?1:[0,.85,.65,.45,.3,.18][d]??.08);el.classList.toggle('gone',d<0)});
  const li=r.querySelector('.cli:not(.cold)');li.style.transform=`translateY(${-Math.max(0,i)*CROW}px)`;
  li.querySelectorAll('.crow').forEach(el=>{if(!el.classList.contains('on')){el.style.height='';return}const g=el.cloneNode(true);g.classList.add('cghost');g.style.height='auto';li.append(g);const h=Math.ceil(g.getBoundingClientRect().height);g.remove();el.style.height=h+'px'});
  r.querySelectorAll('.cdots i').forEach((d,j)=>d.classList.toggle('on',j===conS));
  const n=conData[k].items.length;r.querySelector('.cpos').textContent=n>1?`${Math.max(0,i)+1} of ${n}`:'';
  r.querySelector('.cchev.l').classList.toggle('off',conS===0);r.querySelector('.cchev.r').classList.toggle('off',conS===CSEC.length-1);
  r.querySelectorAll('.cqa').forEach((b,j)=>b.classList.toggle('on',i<0&&j===conData[k].q.length+i));
  r.querySelector('.cq').classList.toggle('lit',i<0);
  r.classList.toggle('setmode',k==='set')}
function conRefresh(){if(!conOn)return;conData=conBuild();conHead();conLook();if(document.activeElement?.closest?.('#console input'))return;conList()}
function conMove(ds,di){const k=conKey();
  if(ds){const n=Math.max(0,Math.min(CSEC.length-1,conS+ds));if(n===conS)return;conS=n;conClick();conList(ds);try{localStorage.setItem('tlm-cons',conS)}catch(e){}return}
  const S=conData[k],i=conI[k]??0,n=Math.max(-S.q.length,Math.min(S.items.length-1,i+di));if(n===i)return;conI[k]=n;conClick();conSel()}
function conEnter(){const k=conKey(),S=conData[k],i=conI[k]??0;
  if(i<0){S.q[S.q.length+i]?.[1]();return}
  const it=S.items[i];if(!it)return;
  if(it.cycle){const ks=it.sw.map(x=>x[0]),c=conCfg(),n=ks[(ks.indexOf(c.th)+1)%ks.length];conSet({th:n});return}
  if(it.bgf){$('cbgf').click();return}
  if(it.own){$('console').querySelector('.cli:not(.cold) .crow.on input')?.focus();return}
  if(it.p?.length){const c=it.k&&conCfg();if(it.k&&it.p.length===2)return conSet({[it.k]:!c[it.k]});it.p[0][1]()}}
function conWire(r){
  r.addEventListener('click',e=>{const t=e.target;let b;
    if(b=t.closest('[data-cexit]'))return conExit();
    if(t.closest('[data-cjump]'))return conJump('');
    if(t.closest('[data-cjclose]')||t.classList.contains('cjump'))return conJumpClose();
    if(b=t.closest('[data-cjs]')){conJumpClose();conGoTo(+b.dataset.cjs);return}
    if(b=t.closest('[data-cjr]')){const[s,i]=b.dataset.cjr.split(':').map(Number);conJumpClose();conGoTo(s,i);return}
    if(b=t.closest('[data-cchev]')){conMove(+b.dataset.cchev,0);return}
    if(b=t.closest('[data-cs]')){const n=+b.dataset.cs;if(n!==conS){const d=n-conS;conS=n;conClick();conList(d)}return}
    if(b=t.closest('[data-cq]')){conData[conKey()].q[+b.dataset.cq]?.[1]();return}
    if(b=t.closest('[data-cth]')){conSet({th:b.dataset.cth});return}
    if(t.closest('[data-cbgrm]')){conSave({bg:null});return}
    if(b=t.closest('[data-cp]')){const[i,j]=b.dataset.cp.split(':').map(Number);const it=conData[conKey()].items[i];if(conI[conKey()]!==i){conI[conKey()]=i;conSel()}it?.p?.[j]?.[1]();return}
    if(b=t.closest('.crow')){const i=+b.dataset.ci;if(conI[conKey()]!==i){conI[conKey()]=i;conClick();conSel()}}});
  r.addEventListener('input',e=>{const t=e.target;
    if(t.dataset.cown!==undefined){const c=conCfg(),g=[...(c.th==='custom'?c.c:conColours(c).c)];let a=c.th==='custom'?c.a:conColours(c).a;if(t.dataset.cown==='a')a=t.value;else g[+t.dataset.cown]=t.value;
      r.style.setProperty('--c1',g[0]);r.style.setProperty('--c2',g[1]);r.style.setProperty('--c3',g[2]);r.style.setProperty('--ca',a);r._own={c:g,a}}
    if(t.dataset.cdim!==undefined)r.style.setProperty('--wash',t.value/100)});
  r.addEventListener('change',e=>{const t=e.target;
    if(t.dataset.cown!==undefined&&r._own){const o=r._own;r._own=null;t.blur();conSave({th:'custom',c:o.c,a:o.a})}
    if(t.dataset.cdim!==undefined)conSave({bgdim:+t.value});
    if(t.id==='cbgf'){const f=t.files[0];t.value='';if(!f)return;if(!assets){conNote('Photo uploads aren’t available right now. Try again in a moment.');return}
      conNote('Uploading your photo…');shrink(f,2200).then(b=>assets.upload(b)).then(res=>{conSave({bg:res.id});conNote('Background set')}).catch(()=>conNote('That upload didn’t work. Try again.'))}});
  /* phone: the bar and list follow your finger, then settle; a quick flick can move several */
  let tg=null;
  const stepPx=()=>parseFloat(getComputedStyle(r).getPropertyValue('--step'))||120;
  r.addEventListener('touchstart',e=>{if(e.touches.length>1||e.target.closest('input,.cjump')){tg=null;return}const p=e.touches[0],now=performance.now();tg={x:p.clientX,y:p.clientY,lx:p.clientX,ly:p.clientY,lt:now,vx:0,vy:0,ax:null,dx:0,dy:0}},{passive:true});
  const follow=(dx,dy)=>{const k=conKey(),S=conData[k],i=conI[k]??0;
    if(tg.ax==='x'){if((conS===0&&dx>0)||(conS===CSEC.length-1&&dx<0))dx*=.3;r.style.setProperty('--dx',dx+'px')}
    else{const lo=-S.q.length,hi=S.items.length-1;if((i<=lo&&dy>0)||(i>=hi&&dy<0)||(i<=0&&dy>0))dy*=.35;r.querySelector('.cli:not(.cold)').style.transform=`translateY(${-Math.max(0,i)*CROW+dy}px)`}};
  r.addEventListener('touchmove',e=>{if(!tg)return;e.preventDefault();const p=e.touches[0],now=performance.now(),dt=Math.max(1,now-tg.lt);
    tg.vx=Math.max(-4,Math.min(4,tg.vx*.4+(p.clientX-tg.lx)/Math.max(8,dt)*.6));tg.vy=Math.max(-4,Math.min(4,tg.vy*.4+(p.clientY-tg.ly)/Math.max(8,dt)*.6));tg.lx=p.clientX;tg.ly=p.clientY;tg.lt=now;tg.dx=p.clientX-tg.x;tg.dy=p.clientY-tg.y;
    if(!tg.ax&&Math.hypot(tg.dx,tg.dy)>8){tg.ax=Math.abs(tg.dx)>Math.abs(tg.dy)?'x':'y';r.classList.add('drag')}
    if(tg.ax&&!conRM())follow(tg.dx,tg.dy)},{passive:false});
  r.addEventListener('touchend',e=>{if(!tg)return;const g=tg;tg=null;if(performance.now()-g.lt>90){g.vx=0;g.vy=0}const p=e.changedTouches[0];g.dx=p.clientX-g.x;g.dy=p.clientY-g.y;
    if(!g.ax&&Math.hypot(g.dx,g.dy)>30)g.ax=Math.abs(g.dx)>Math.abs(g.dy)?'x':'y';
    r.classList.remove('drag');r.style.setProperty('--dx','0px');if(!g.ax)return;
    const fl=v=>Math.abs(v)>2.4?2:Math.abs(v)>1.1?1:0;
    if(g.ax==='x'){const st=stepPx();let n=Math.round(-g.dx/st);if(n&&Math.sign(-g.vx)===Math.sign(n))n+=Math.sign(n)*fl(g.vx);if(!n&&Math.abs(g.dx)>30)n=g.dx<0?1:-1;if(n)conMove(Math.max(-3,Math.min(3,n)),0);else conSel()}
    else{let n=Math.round(-g.dy/CROW);if(!n&&Math.abs(g.dy)>24)n=g.dy<0?1:-1;if(Math.sign(-g.vy)===Math.sign(n))n+=Math.sign(n)*fl(g.vy)*2;if(!n&&Math.abs(g.dy)>24)n=g.dy<0?1:-1;if(n)conMove(0,n);else conSel()}});
  r.addEventListener('touchcancel',()=>{tg=null;r.classList.remove('drag');r.style.setProperty('--dx','0px');conSel()});
  /* trackpad and mouse wheel: add up the scroll so small nudges don't jump */
  let wx=0,wy=0,wt=0,wlast=0;
  r.addEventListener('wheel',e=>{if(e.target.closest('input,.cjump'))return;e.preventDefault();const now=performance.now();if(now-wt>220){wx=0;wy=0}wt=now;wx+=e.deltaX;wy+=e.deltaY*(e.deltaMode===1?30:1);
    if(Math.abs(wx)>70&&Math.abs(wx)>Math.abs(wy)&&now-wlast>260){conMove(wx>0?1:-1,0);wx=0;wy=0;wlast=now}
    else if(Math.abs(wy)>48&&now-wlast>70){conMove(0,wy>0?1:-1);wy=0;wlast=now}},{passive:false});
  /* search box */
  const q=r.querySelector('#cjq');
  q.addEventListener('input',()=>conJumpDraw());
  q.addEventListener('keydown',e=>{const res=[...r.querySelectorAll('.cjr')],i=res.findIndex(x=>x.classList.contains('on'));
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!res.length)return;const n=e.key==='ArrowDown'?Math.min(res.length-1,i+1):Math.max(0,i-1);res.forEach((x,j)=>x.classList.toggle('on',j===n));res[n].scrollIntoView({block:'nearest'})}
    else if(e.key==='Enter'){e.preventDefault();(res[i]||res[0])?.click()}})}
document.addEventListener('keydown',e=>{
  if(!conOn){/* Tab opens it on a laptop, but only when nothing on the page has focus, so keyboard users can still tab through the map */
    if(e.key==='Tab'&&!e.shiftKey&&!e.altKey&&!e.metaKey&&!e.ctrlKey&&(document.activeElement===document.body||!document.activeElement)&&!$('ov').classList.contains('on')&&LAY()!=='phone'){e.preventDefault();conEnter0()}return}
  const t=e.target,inField=t.matches?.('input,textarea,select');
  if(e.key==='Escape'){e.preventDefault();if(conJumpOpen())conJumpClose();else if(inField)t.blur();else conExit();return}
  if(conJumpOpen())return;
  if(!inField&&(e.key==='/'||(e.key==='k'&&(e.metaKey||e.ctrlKey)))){e.preventDefault();conJump('');return}
  if(!inField&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&/^[a-z]$/i.test(e.key)){e.preventDefault();conJump(e.key);return}
  if(inField)return;
  const m={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(m){e.preventDefault();conMove(...m);return}
  if((e.key==='Enter'||e.key===' ')&&!t.closest?.('.cpill,.cqa,.cexit,label')){e.preventDefault();conEnter();return}
  if(/^[1-4]$/.test(e.key)){const p=$('console').querySelectorAll('.cli:not(.cold) .crow.on .cpill')[+e.key-1];if(p){e.preventDefault();p.click()}}},true);
function conEnter0(){const r=conEnsure();conOn=true;try{conS=Math.max(0,Math.min(CSEC.length-1,+localStorage.getItem('tlm-cons')||1));localStorage.setItem('tlm-con','1')}catch(e){}
  r.hidden=false;document.body.classList.add('con-on');conData=conBuild();conHead();conLook();conList();conClock();clearInterval(conTick);conTick=setInterval(conClock,2000);
  requestAnimationFrame(()=>{r.classList.add('in');r.querySelector('.cic.on')?.focus({preventScroll:true})})}
function conExit(){const r=$('console');if(!r||!conOn)return;conOn=false;clearInterval(conTick);try{localStorage.removeItem('tlm-con')}catch(e){}
  r.classList.remove('in');document.body.classList.remove('con-on');setTimeout(()=>{if(!conOn)r.hidden=true},matchMedia('(prefers-reduced-motion:reduce)').matches?0:260)}
/* PS3-style notification, top right */
function conNote(msg,sub){const n=$('console')?.querySelector('.cnote');if(!n)return;const el=document.createElement('div');el.className='cn';el.innerHTML=`<b>${esc(msg)}</b>${sub?`<small>${esc(sub)}</small>`:''}`;n.append(el);requestAnimationFrame(()=>el.classList.add('in'));setTimeout(()=>{el.classList.remove('in');setTimeout(()=>el.remove(),400)},3200)}
/* sounds: off unless turned on */
var conAC=null;
function conBeep(f,dur,vol,type='sine',f2){if(!conCfg().snd)return;try{conAC=conAC||new (window.AudioContext||window.webkitAudioContext)();const o=conAC.createOscillator(),g=conAC.createGain(),t=conAC.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(conAC.destination);o.start(t);o.stop(t+dur+.02)}catch(e){}}
const conClick=()=>conBeep(1650,.035,.025,'triangle');
const conChime=()=>{conBeep(880,.35,.05,'sine');setTimeout(()=>conBeep(1320,.45,.04,'sine'),90)};
/* it stays on if you left it on */
{const t=setInterval(()=>{if(!items.length)return;clearInterval(t);try{if(localStorage.getItem('tlm-con')&&!conOn)conEnter0()}catch(e){}},300)}
$('conbtn')?.addEventListener('click',()=>conEnter0());
/* search and jump: every section's things in one list */
const conRM=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const conJumpOpen=()=>!!$('console')&&!$('console').querySelector('.cjump').hidden;
function conJump(pre){const r=$('console'),j=r.querySelector('.cjump'),q=r.querySelector('#cjq');j.hidden=false;q.value=pre||'';conJumpDraw();requestAnimationFrame(()=>{j.classList.add('in');q.focus();q.setSelectionRange(q.value.length,q.value.length)})}
function conJumpClose(){const r=$('console'),j=r?.querySelector('.cjump');if(!j||j.hidden)return;j.classList.remove('in');r.querySelector('#cjq').blur();setTimeout(()=>{if(!j.classList.contains('in'))j.hidden=true},conRM()?0:200);r.querySelector('.cic.on')?.focus({preventScroll:true})}
function conJumpDraw(){const r=$('console'),q=r.querySelector('#cjq').value.trim().toLowerCase(),box=r.querySelector('.cjres');
  r.querySelectorAll('.cjs').forEach((b,i)=>{b.classList.toggle('on',i===conS);b.hidden=!!q&&!CSEC[i][1].toLowerCase().includes(q)});
  if(!q){box.innerHTML='';return}
  const hits=[];CSEC.forEach(([k,l,ic],s)=>{const S=conData[k];if(!S)return;
    S.items.forEach((it,i)=>{const t=String(it.t||'').toLowerCase(),d=String(it.d||'').toLowerCase()+' '+String(it.m||'').toLowerCase();const sc=t.startsWith(q)?3:t.split(/\s+/).some(w=>w.startsWith(q))?2.5:t.includes(q)?2:d.includes(q)?1:0;if(sc)hits.push({sc,s,i,t:it.t,d:it.d,ic})});
    S.q.forEach(([lab],qi)=>{const t=lab.toLowerCase();if(t.includes(q))hits.push({sc:t.startsWith(q)?1.5:.8,s,i:-(S.q.length-qi),t:lab,d:'Quick action',ic})})});
  hits.sort((a,b)=>b.sc-a.sc);
  box.innerHTML=hits.length?hits.slice(0,40).map((h,n)=>`<button type="button" class="cjr ${n===0?'on':''}" role="option" data-cjr="${h.s}:${h.i}"><span class="cjic">${CI(h.ic)}</span><span class="cjt"><b>${esc(h.t)}</b><small>${esc(CSEC[h.s][1])}${h.d?' · '+esc(h.d):''}</small></span></button>`).join(''):`<p class="cjno">Nothing matches “${esc(q)}”.</p>`}
function conGoTo(s,i){const d=s-conS,k=CSEC[s][0];if(i!==undefined)conI[k]=i;if(d){conS=s;conClick();conList(d);try{localStorage.setItem('tlm-cons',conS)}catch(e){}}else{conClick();conSel()}}
}
