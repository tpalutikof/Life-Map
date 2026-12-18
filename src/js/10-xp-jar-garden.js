/* XP, levels, streaks and the weekly marble jar */
const XK={task:['Task done',10,'var(--blu)'],easy:['Easy win',10,'#7fb069'],hobby:['Hobby session',15,'var(--grn)'],people:['Catch-up',20,'var(--pnk)'],train:['Workout',25,'#e8743b'],phd:['Research log',15,'#8a6fd1'],win:['Good thing',5,'#f2c14e'],quest:['Quest complete',100,'#e8a317'],ms:['Milestone',150,'#d7263d'],cook:['Meal cooked',15,'#d9622b'],srun:['Run (Strava)',20,'#ff7a32'],sride:['Ride (Strava)',20,'#4aa3f0'],swalk:['Walk or hike (Strava)',10,'#7bbf6a'],side:['Side quest bonus',10,'#2bb3a3'],reflect:['Weekly look-back',15,'#c77dab'],ach:['Achievement',25,'#e8a317'],jar:['Full jar bonus',50,'#ffd700']};
const tsDay=x=>x.ts?ymd(new Date(x.ts)):null;
const xpv=k=>{const v=setDoc().xpw?.[k];return Number.isFinite(+v)&&v!==''&&v!=null?+v:XK[k][1]};
function xpLog(){const L=[],t=T(),push=(d,k,lab,s)=>{if(d&&d<=t)L.push({d,k,xp:xpv(k),lab,s})};
  for(const x of by('todo'))if(x.done)push(x.doneAt||tsDay(x),x.easy?'easy':'task',x.title,'dis');
  for(const x of by('phdtodo'))if(x.done)push(x.doneAt||tsDay(x),x.easy?'easy':'task',x.title,'wis');
  for(const x of by('wins')){const q=/^Finished: /.test(x.title);push(x.date||tsDay(x),q?'quest':'win',x.title,q?(SK[x.skill]?x.skill:'cra'):'wel')}
  for(const x of by('workout'))push(x.date,'train',x.title||'Workout',workoutSkill(x));
  for(const e of by('event')){if(e.hobby&&get(e.hobby))push(e.date,'hobby',e.title,hobbySkill(get(e.hobby)));if(e.people?.length)push(e.date,'people',e.title,'soc')}
  for(const x of by('phdlog'))push(x.date,'phd',x.title,'wis');
  for(const x of by('meal'))push(x.date,'cook',x.title,'coo');
  for(const a of by('sact')){const k=a.stype==='run'?'srun':a.stype==='ride'?'sride':(a.stype==='walk'||a.stype==='hike')?'swalk':'srun';push(a.date,k,a.title,a.stype==='ride'?((+a.km||0)>=40?'exp':'agi'):(a.stype==='walk'||a.stype==='hike')?'exp':'agi')}
  for(const x of by('bjob'))if(x.done)push(x.doneAt||tsDay(x),'task','Bike job: '+x.title,'cra');
  for(const x of by('side'))push(x.date,'side','Side quest: '+x.title,SK[x.skill]?x.skill:'wel');
  for(const x of by('week'))if(x.note)push(x.date,'reflect','Weekly look-back','wel');
  for(const[k,d]of Object.entries(setDoc().ach||{}))push(d,'ach','Achievement: '+(ACHN[k]||k),'wel');
  for(const x of by('phdms'))if(x.done)push(x.date||tsDay(x),'ms',x.title,'wis');
  return L.sort((a,b)=>a.d.localeCompare(b.d))}
function level(total){let l=1,need=100,rem=total;while(rem>=need){rem-=need;l++;need=100+(l-1)*50}return{l,rem,need}}
function dayStreak(L){const s=new Set(L.map(x=>x.d));let d=s.has(T())?T():add(T(),-1),n=0;while(s.has(d)){n++;d=add(d,-1)}return n}
function weekOf(d){const x=pd(d);return add(d,-((x.getDay()+6)%7))}
const jarGoal=()=>+setDoc().jarGoal||200;
function withBonus(L){const g=jarGoal(),wk={};for(const x of L)(wk[weekOf(x.d)]=wk[weekOf(x.d)]||[]).push(x);
  const out=[...L];for(const arr of Object.values(wk)){let s=0,n=0;for(const x of arr){s+=x.xp;while(s>=g*(n+1)){n++;out.push({d:x.d,k:'jar',xp:xpv('jar'),lab:jarStyle()==='garden'?(n>1?`Grew tree ${n} this week`:'Grew a tree'):(n>1?`Filled jar ${n} this week`:'Filled the jar'),s:'wel'})}}}
  return out.sort((a,b)=>a.d.localeCompare(b.d))}
/* drop marbles into a box one by one; each settles at the lowest free spot */
function pile(ms,x0,x1,floor,ceil,rnd){const placed=[],over=[];
  for(const m of ms){let best=null;
    for(let x=x0+m.r;x<=x1-m.r;x+=1.5){let y=floor-m.r;
      for(const p of placed){const dx=Math.abs(p.x-x),rr=p.r+m.r;if(dx<rr){const yy=p.y-Math.sqrt(rr*rr-dx*dx);if(yy<y)y=yy}}
      if(!best||y>best.y+.01||(Math.abs(y-best.y)<.01&&rnd()<.3))best={x,y}}
    if(best&&best.y-m.r>=ceil)placed.push({...m,...best});else over.push(m)}
  return{placed,over}}
function jarSplit(week,goal){const base=week.filter(m=>m.k!=='jar'),tot=base.reduce((a,x)=>a+x.xp,0),n=Math.floor(tot/goal),fill=[];let s=0;for(const m of base){if(Math.floor(s/goal)===n)fill.push(m);s+=m.xp}return{n,cur:tot-n*goal,fill,tot}}
/* garden: the same XP grows a tree; each marble is a fruit in its colour. Full trees wait for you to harvest them. */
const jarStyle=()=>setDoc().jarStyle==='garden'?'garden':'jar';
function treeG(cx,base,g,fruits,seed,sc=1){let s=seed;const rnd=()=>(s=s*16807%2147483647)/2147483647;
  const th=(26+92*g)*sc,tw=(5+9*g)*sc,top=base-th,cr=(12+46*g)*sc,leaf='color-mix(in srgb,var(--grn) 80%,#1f5a2a)',leaf2='color-mix(in srgb,var(--grn) 55%,#c9e6a0)';
  const blobs=g<.08?`<path d="M${cx} ${base-6*sc} q-${9*sc} -${8*sc} -${12*sc} -${2*sc} q${6*sc} ${6*sc} ${12*sc} ${2*sc} q${9*sc} -${8*sc} ${12*sc} -${2*sc} q-${6*sc} ${6*sc} -${12*sc} ${2*sc}" fill="${leaf}"/>`:
    `<circle cx="${cx}" cy="${top}" r="${cr}" fill="${leaf}"/><circle cx="${cx-cr*.55}" cy="${top+cr*.25}" r="${cr*.7}" fill="${leaf}"/><circle cx="${cx+cr*.55}" cy="${top+cr*.25}" r="${cr*.7}" fill="${leaf}"/><circle cx="${cx-cr*.25}" cy="${top-cr*.3}" r="${cr*.45}" fill="${leaf2}" opacity=".55"/>`;
  const trunk=g<.08?'':`<path d="M${cx-tw/2} ${base} L${cx-tw*.3} ${top+cr*.3} L${cx+tw*.3} ${top+cr*.3} L${cx+tw/2} ${base}Z" fill="#7a5132"/>`;
  const fr=g<.08?'':fruits.map(m=>{const a=rnd()*Math.PI*2,d=Math.sqrt(rnd())*cr*.95,x=cx+Math.cos(a)*d*1.25,y=top+cr*.1+Math.sin(a)*d*.85,r=Math.min(9,2.6+Math.sqrt(m.xp)*.9)*sc;
    return `<g class="fr"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${XK[m.k][2]}" stroke="rgb(0 0 0/.2)" stroke-width=".6"><title>${esc(XK[m.k][0])}: ${esc(m.lab||'')} (+${m.xp} XP)</title></circle><circle cx="${(x-r*.3).toFixed(1)}" cy="${(y-r*.35).toFixed(1)}" r="${(r*.3).toFixed(1)}" fill="#fff" opacity=".5"/></g>`}).join('');
  return trunk+blobs+fr}
function gardenSvg(week,goal,mon){const W=250,H=220,base=198,sp=jarSplit(week,goal),g=Math.min(1,sp.cur/goal),done=sp.n,hv=+(setDoc().harv?.[mon]||0);
  const all=week.filter(m=>m.k!=='jar');let acc=0;const per=Array.from({length:done},()=>[]);for(const m of all){const i=Math.floor(acc/goal);if(i<done)per[i].push(m);acc+=m.xp}
  const grown=per.slice(0,4).map((fr,i)=>{const cx=176+(i%2)*46,b=base,sc=.5;const h=i<hv;
    return h?`<g><rect x="${cx-8}" y="${b-12}" width="16" height="12" rx="3" fill="#7a5132"/><ellipse cx="${cx}" cy="${b-12}" rx="8" ry="3" fill="#c49a6c"/><path d="M${cx-4} ${b-28} l5 -6 M${cx+2} ${b-30} l4 -4" stroke="var(--grn)" stroke-width="2" stroke-linecap="round"/><path d="M${cx-1} ${b-12} q0 -12 3 -18" stroke="var(--grn)" stroke-width="2" fill="none"/><path d="M${cx+10} ${b} l4 -16 h22 l4 16z" fill="#b07d3a"/><path d="M${cx+14} ${b-16} q11 -12 22 0" stroke="#8a5e28" stroke-width="2.5" fill="none"/>${fr.slice(0,7).map((m,j)=>`<circle cx="${cx+17+(j%4)*5.5}" cy="${b-18-Math.floor(j/4)*5}" r="3.6" fill="${XK[m.k][2]}"/>`).join('')}</g>`
      :`<g class="ripe" data-harvest="${mon}" role="button" aria-label="Harvest this tree">${treeG(cx,b,1,fr,31+i*7,sc)}</g>`}).join('');
  const ready=Math.max(0,Math.min(done,4)-hv);
  return `<svg viewBox="0 0 ${W} ${H}" class="jsvg gsvg" role="img" aria-label="A tree ${Math.round(g*100)} percent grown${done?`, ${done} full tree${done>1?'s':''}`:''}">
  <ellipse cx="78" cy="${base+6}" rx="70" ry="9" fill="color-mix(in srgb,#7a5132 35%,transparent)"/>
  ${treeG(78,base,g,sp.fill,7)}
  ${grown}
  ${done?`<text x="158" y="22" class="gl">${ready?`${ready} ready to harvest`:`${done} harvested`}</text>${ready?`<text x="158" y="36" class="gl">tap a full tree</text>`:''}`:''}
  <line x1="0" x2="${W}" y1="${base+1}" y2="${base+1}" stroke="color-mix(in srgb,var(--grn) 60%,var(--line))" stroke-width="3"/></svg>`}
document.addEventListener('click',e=>{const t=e.target.closest('[data-harvest]');if(!t)return;e.preventDefault();e.stopPropagation();if(t.classList.contains('going'))return;t.classList.add('going');
  const mon=t.dataset.harvest;setTimeout(()=>{const s=setDoc(),h={...(s.harv||{})};h[mon]=(+h[mon]||0)+1;put({...s,harv:h});toast('Harvested. Lovely.',false)},900)},true);
function jarSvg(week,goal){
  const W=250,H=220,bx=14,by_=62,bw=132,bh=140,inner=(bw-8)*(bh-8);
  const sp=jarSplit(week,goal),unit=inner*.5/goal,base=sp.fill,full=false,done=sp.n;
  let s=7;const rnd=()=>(s=s*16807%2147483647)/2147483647;
  const ms=base.map(m=>({...m,r:Math.max(4.5,Math.sqrt(m.xp*unit/Math.PI))}));
  const{placed,over}=pile(ms,bx+4,bx+bw-4,by_+bh-4,by_+4,rnd);
  const spill=[];
  const ball=m=>`<circle cx="${m.x.toFixed(1)}" cy="${m.y.toFixed(1)}" r="${m.r.toFixed(1)}" fill="${XK[m.k][2]}"><title>${esc(XK[m.k][0])}: ${esc(m.lab)} (+${m.xp} XP)</title></circle><circle cx="${(m.x-m.r*.32).toFixed(1)}" cy="${(m.y-m.r*.34).toFixed(1)}" r="${(m.r*.28).toFixed(1)}" fill="#fff" opacity=".5"/>`;
  const lid=full?'#e8a317':'color-mix(in srgb,var(--cov) 70%,#3a2010)';
  return `<svg viewBox="0 0 ${W} ${H}" class="jsvg" role="img" aria-label="${done} full jar${done===1?'':'s'} this week and ${base.length} marbles in the next">
  <defs><clipPath id="jc"><rect x="${bx+3}" y="${by_-20}" width="${bw-6}" height="${bh+17}" rx="22"/></clipPath></defs>
  ${full?`<circle cx="${bx+bw/2}" cy="${by_-30}" r="40" fill="#f2c14e" opacity=".25"/>`:''}
  <rect x="${bx+14}" y="${by_-28}" width="${bw-28}" height="16" rx="5" fill="${lid}"/>
  <rect x="${bx+20}" y="${by_-13}" width="${bw-40}" height="15" fill="color-mix(in srgb,var(--ink) 8%,var(--bg))" stroke="var(--line)"/>
  <rect x="${bx}" y="${by_}" width="${bw}" height="${bh}" rx="24" fill="color-mix(in srgb,var(--ink) 5%,var(--bg))" stroke="color-mix(in srgb,var(--ink) 30%,var(--bg))" stroke-width="2.5"/>
  <line x1="${bx+bw+4}" x2="${bx+bw+12}" y1="${by_+4+(bh-8)*.22}" y2="${by_+4+(bh-8)*.22}" stroke="var(--mut)" stroke-width="2"/><text x="${bx+bw+14}" y="${by_+8+(bh-8)*.22}" class="gl">goal</text>
  <g clip-path="url(#jc)">${placed.map(ball).join('')}</g>
  <path d="M${bx+12} ${by_+22} q-4 44 0 88" stroke="#fff" stroke-width="5" fill="none" opacity=".45" stroke-linecap="round"/>
  ${done?`<g>${Array.from({length:Math.min(done,6)},(_,i)=>{const x=bx+bw+22+(i%2)*40,y=by_+bh-48-Math.floor(i/2)*56;return `<rect x="${x+6}" y="${y}" width="22" height="7" rx="2" fill="#e8a317"/><rect x="${x}" y="${y+9}" width="34" height="40" rx="9" fill="#f2c14e" stroke="#c98a12" stroke-width="2"/><path d="M${x+6} ${y+16} q-2 12 0 24" stroke="#fff" stroke-width="3" fill="none" opacity=".5" stroke-linecap="round"/>`}).join('')}<text x="${bx+bw+22}" y="${by_-4}" class="gl">${done} full jar${done>1?'s':''}</text></g>`:''}
  <line x1="0" x2="${W}" y1="${by_+bh+1}" y2="${by_+bh+1}" stroke="var(--line)" stroke-width="2"/></svg>`}
function shelf(L,goal){const mon=weekOf(T());let out='',fulls=0,pm=-1;
  for(let i=12;i>=1;i--){const a=add(mon,-7*i),b=add(a,6),wk=L.filter(x=>x.d>=a&&x.d<=b&&x.k!=='jar'),xp=wk.reduce((s,x)=>s+x.xp,0),f=Math.min(1,xp/goal),nj=Math.floor(xp/goal),full=nj>0;fulls+=nj;
    const cnt={};for(const x of wk)cnt[x.k]=(cnt[x.k]||0)+x.xp;const top=Object.entries(cnt).sort((p,q)=>q[1]-p[1]).slice(0,3).map(([k])=>XK[k][2]);
    const fh=Math.round(34*f),stripes=top.map((c,j)=>`<rect x="5" y="${50-fh+j*fh/top.length}" width="24" height="${(fh/top.length+.5).toFixed(1)}" fill="${c}"/>`).join('');
    if(jarStyle()==='garden'){const g=Math.min(1,f),fr=wk.length,r=4+9*g,ty=48-14*g-r*.6,dots=top.map((c,j)=>`<circle cx="${(17+[-5,4,0][j]).toFixed(1)}" cy="${(ty+[1,3,-3][j]).toFixed(1)}" r="2.3" fill="${c}"/>`).join('');
      out+=`<div class="sj tree ${full?'full':''}" data-jar="${a}" role="button" tabindex="0" title="Week of ${nice(a)}: ${xp} XP, ${fr} fruit${fr===1?'':'s'}${full?` · ${nj} tree${nj>1?'s':''} grown`:''}">${nj>1?`<b class="sjn">×${nj}</b>`:''}<svg viewBox="0 0 34 56" width="34" height="56">${xp?`<rect x="${(17-1.2-1.3*g).toFixed(1)}" y="${(ty+r*.4).toFixed(1)}" width="${(2.4+2.6*g).toFixed(1)}" height="${(52-ty-r*.4).toFixed(1)}" fill="#7a5132"/><circle cx="17" cy="${ty.toFixed(1)}" r="${r.toFixed(1)}" fill="${full?'color-mix(in srgb,var(--grn) 80%,#1f5a2a)':'color-mix(in srgb,var(--grn) 45%,var(--bg))'}"/>${full?dots:''}`:`<path d="M17 52v-5m0 0q-4-3-6 0m6 0q4-3 6 0" stroke="var(--mut)" stroke-width="1.5" fill="none" opacity=".6"/>`}</svg><span>${pd(a).getDate()}<br>${pd(a).getMonth()!==pm||i===8?MON[pd(a).getMonth()]:'&nbsp;'}</span></div>`;pm=pd(a).getMonth();continue}
    out+=`<div class="sj ${full?'full':''}" data-jar="${a}" role="button" tabindex="0" title="Week of ${nice(a)}: ${xp} XP${full?` · ${nj} full jar${nj>1?'s':''}`:''}">${nj>1?`<b class="sjn">×${nj}</b>`:''}<svg viewBox="0 0 34 56" width="34" height="56"><rect x="8" y="4" width="18" height="6" rx="2" fill="${full?'#e8a317':'var(--line)'}"/><clipPath id="sc${i}"><rect x="4" y="12" width="26" height="40" rx="8"/></clipPath><g clip-path="url(#sc${i})">${stripes}</g><rect x="4" y="12" width="26" height="40" rx="8" fill="none" stroke="color-mix(in srgb,var(--ink) 30%,var(--bg))" stroke-width="1.5"/></svg><span>${pd(a).getDate()}<br>${pd(a).getMonth()!==pm||i===8?MON[pd(a).getMonth()]:'&nbsp;'}</span></div>`;pm=pd(a).getMonth()}
  return{html:out,fulls}}
let lastXP=null,wasFull=null;
function xpUpdate(){
  const L=withBonus(xpLog()),tot=L.reduce((a,x)=>a+x.xp,0),tl=skillUps(L),lv={l:tl};
  $('lvl').innerHTML=`<a href="#skills"><b>Total level ${tl}</b><span>${Math.floor(tot).toLocaleString()} XP</span></a>`;
  const mon=weekOf(T()),wxp=L.filter(x=>x.d>=mon&&x.k!=='jar').reduce((a,x)=>a+x.xp,0),full=Math.floor(wxp/jarGoal());
  if(lastXP!==null&&tot>lastXP){pop(`+${tot-lastXP} XP`);
    if(wasFull!==null&&full>wasFull)setTimeout(()=>{const gd=jarStyle()==='garden';pop(gd?`Tree grown! +${xpv('jar')} bonus`:`Jar full! +${xpv('jar')} bonus`);toast(gd?(full>1?`That’s tree number ${full} this week. +${xpv('jar')} bonus XP. Harvest it when you like.`:`You grew a tree. +${xpv('jar')} bonus XP. A new sapling’s in the ground.`):(full>1?`That’s jar number ${full} this week. +${xpv('jar')} bonus XP.`:`You filled a jar. +${xpv('jar')} bonus XP. A fresh one’s on the go.`),false)},900);
  }
  lastXP=tot;wasFull=full;return{L,tot,lv};
}
function pop(t){const p=$('xppop');p.textContent=t;p.classList.remove('go');void p.offsetWidth;p.classList.add('go')}
function xpSection(){
  const{L,tot,lv}=xpUpdate(),goal=jarGoal(),mon=weekOf(T()),wk=L.filter(x=>x.d>=mon),base=wk.filter(x=>x.k!=='jar'),wxp=base.reduce((a,x)=>a+x.xp,0),td=base.filter(x=>x.d===T()),st=dayStreak(L),js=jarSplit(wk,goal),full=js.n>0,cx=js.cur;
  const sh=shelf(L,goal);
  const kinds=Object.entries(XK).filter(([k])=>k!=='jar'&&base.some(x=>x.k===k)).map(([k,[n,,c]])=>`<span class="kd"><i style="background:${c}"></i>${n} ×${base.filter(x=>x.k===k).length}</span>`).join('');
  return `<section class="xpbox ${full?'isfull':''}"><div class="hd"><h2>${jarStyle()==='garden'?(full?`${js.n} tree${js.n>1?'s':''} grown`:'This week’s garden'):(full?`${js.n} jar${js.n>1?'s':''} filled`:'This week’s jar')}</h2><label class="gsel"><select id="jstyle" aria-label="Jar or garden"><option value="jar">Jar</option><option value="garden" ${jarStyle()==='garden'?'selected':''}>Garden</option></select></label><label class="gsel">${jarStyle()==='garden'?'Tree':'Jar'} size <select id="jgoal" aria-label="How much XP fills a jar">${[100,150,200,250,300,400,500].map(v=>`<option value="${v}" ${v===goal?'selected':''}>${v} XP</option>`).join('')}</select></label></div>
  <div class="xpg"><button type="button" class="jarbtn" data-jar="${mon}" aria-label="See what's in this week's ${jarStyle()==='garden'?'garden':'jar'}">${jarStyle()==='garden'?gardenSvg(wk,goal,mon):jarSvg(wk,goal)}<span>Tap to see what's ${jarStyle()==='garden'?'growing':'inside'}</span></button><div class="xps">
  <div class="xbig">${cx}<small>/ ${goal} XP</small></div>
  <div class="gbar"><i style="width:${Math.min(100,cx/goal*100)}%"></i></div>
  <div class="ln" data-more="1"><span>${full?`${jarStyle()==='garden'?'Tree':'Jar'} ${js.n+1}`:jarStyle()==='garden'?'Next tree':'To fill it'}</span><b>${goal-cx} XP to ${jarStyle()==='garden'?'grow':'go'}</b></div>
  ${full?`<div class="ln" data-more="1"><span>This week</span><b>${wxp} XP · ${js.n} full</b></div>`:''}
  ${jarStyle()==='garden'?`<div class="ln" data-more="1"><span>Fruit this week</span><b>${base.length}</b></div>`:''}
  <div class="ln" data-more="1"><span>Today</span><b>${td.length?`${td.length>1?`×${td.length} combo`:'1 done'}`:'Nothing yet'}</b></div>
  <div class="ln" data-more="1"><span>Daily streak</span><b>${st} day${st===1?'':'s'}</b></div>
  <div class="ln" data-more="1"><span>${jarStyle()==='garden'?'Trees grown, all time':'Jars filled, all time'}</span><b>${L.filter(x=>x.k==='jar').length}</b></div>
  <div class="ln" data-more="1"><span>Total level</span><b><a href="#skills">${lv.l}</a> · ${Math.floor(tot)} XP</b></div>
  </div></div>${kinds?`<div class="kds" data-more="2">${kinds}</div>`:`<p class="sub" data-more="2" style="margin:8px 0 0">${jarStyle()==='garden'?'Everything you do grows a fruit on this week’s tree: small for tasks, bigger for workouts and catch-ups, huge for finished quests and milestones. When a tree is fully grown you get a bonus, plant a new sapling and can harvest the old one.':'Everything you do drops a marble in: small for tasks, bigger for workouts and catch-ups, huge for finished quests and milestones. Every time a jar fills you get a bonus and a fresh jar.'}</p>`}
  <div class="shelf" data-more="3"><div class="ln"><b>${jarStyle()==='garden'?'The orchard':'The shelf'}</b><span>${sh.fulls+js.n} ${jarStyle()==='garden'?'tree':'jar'}${sh.fulls+js.n===1?'':'s'} ${jarStyle()==='garden'?'grown':'filled'} in 12 weeks${jarStyle()==='garden'?` · ${L.filter(x=>x.k!=='jar'&&x.d>=add(mon,-84)).length} fruit`:''}</span></div><div class="sjs ${jarStyle()==='garden'?'grass':''}">${sh.html}</div></div></section>`;
}

function openJar(a){
  const b=add(a,6),L=withBonus(xpLog()).filter(x=>x.d>=a&&x.d<=b),goal=jarGoal(),xp=L.filter(x=>x.k!=='jar').reduce((s,x)=>s+x.xp,0),days=[...new Set(L.map(x=>x.d))].sort().reverse();
  cur={jar:true};
  const gd=jarStyle()==='garden';
  $('dTitle').textContent=a===weekOf(T())?(gd?'This week’s garden':'This week’s jar'):`Week of ${nice(a)}`;
  $('dFields').innerHTML=(gd?`<p class="jsum"><b>${L.filter(x=>x.k!=='jar').length}</b> fruit · <b>${xp}</b> XP${xp>=goal?` · <b>${Math.floor(xp/goal)} tree${xp>=2*goal?'s':''} grown</b>`:''} · a tree takes ${goal} XP to grow</p>`:`<p class="jsum"><b>${L.filter(x=>x.k!=='jar').length}</b> marbles · <b>${xp}</b> XP${xp>=goal?` · <b>${Math.floor(xp/goal)} full jar${xp>=2*goal?'s':''}</b>`:''} · jars hold ${goal} XP</p>`)+
   (days.length?days.map(d=>`<h3 class="jday">${d===T()?'Today':nice(d)} <span>+${L.filter(x=>x.d===d).reduce((s,x)=>s+x.xp,0)} XP</span></h3>`+L.filter(x=>x.d===d).map(x=>`<div class="jrow"><i style="background:${XK[x.k][2]}"></i><span><b>${esc(x.lab)}</b><small>${XK[x.k][0]}</small></span><em>+${x.xp}</em></div>`).join('')).join(''):(gd?'<p class="empty">Just a sapling so far. Tick something off and the first fruit appears.</p>':'<p class="empty">Nothing in this jar yet. Tick something off and the first marble drops in.</p>'));
  $('dDel').style.visibility='hidden';$('ov').classList.add('on');
  document.querySelector('#dlg button[type=submit]').textContent='Close';$('dCancel').style.display='none';
}
document.addEventListener('click',e=>{const j=e.target.closest('[data-jar]');if(j&&!e.target.closest('#ov'))openJar(j.dataset.jar)});
document.addEventListener('keydown',e=>{const j=e.target.closest?.('.sj[data-jar]');if(j&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openJar(j.dataset.jar)}});

document.addEventListener('change',e=>{if(e.target.id==='jgoal')put({...setDoc(),jarGoal:+e.target.value});if(e.target.id==='jstyle')put({...setDoc(),jarStyle:e.target.value})});