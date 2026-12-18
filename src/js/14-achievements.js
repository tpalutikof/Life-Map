/* ===== achievement diary ===== */
const ACH=[
 ['first','First marble','Earn your first XP',c=>c.L.length>0],
 ['comeback','The comeback','Log your first workout',c=>by('workout').length>=1],
 ['road','Back on the road','Log a run or cardio session',c=>by('workout').some(w=>workoutSkill(w)==='agi')||by('event').some(e=>e.hobby&&/run|jog/i.test(get(e.hobby)?.title||''))],
 ['w10','Ten sessions','Log 10 workouts',c=>by('workout').length>=10],
 ['w30','Regular','Log 30 workouts',c=>by('workout').length>=30],
 ['social5','Social butterfly','See 5 different people in 30 days',c=>new Set(by('event').filter(e=>e.date<=T()&&e.date>=add(T(),-29)).flatMap(e=>e.people||[])).size>=5],
 ['catch10','Good company','Log 10 catch-ups',c=>by('event').filter(e=>e.people?.length&&e.date<=T()).length>=10],
 ['chef','Chef’s hat','Log your first cooked meal',c=>by('meal').length>=1],
 ['rec5','Repertoire','Cook 5 different recipes',c=>new Set(by('meal').map(m=>m.recipe).filter(Boolean)).size>=5],
 ['meal25','Home cook','Log 25 meals',c=>by('meal').length>=25],
 ['jar1','Full jar','Fill your jar in a week',c=>c.L.some(x=>x.k==='jar')],
 ['jar4','Four in a row','Fill your jar 4 weeks running',c=>{const w=new Set(c.L.filter(x=>x.k==='jar').map(x=>weekOf(x.d)));return [...w].some(a=>[1,2,3].every(i=>w.has(add(a,-7*i))))}],
 ['easy10','Quick hands','Finish 10 easy wins',c=>[...by('todo'),...by('phdtodo')].filter(x=>x.done&&x.easy).length>=10],
 ['task50','Getting things done','Finish 50 to-dos',c=>[...by('todo'),...by('phdtodo')].filter(x=>x.done).length>=50],
 ['streak7','On a roll','Earn XP 7 days in a row',c=>dayStreak(c.L)>=7],
 ['streak30','Unstoppable','Earn XP 30 days in a row',c=>dayStreak(c.L)>=30],
 ['tl50','Total level 50','Reach total level 50',c=>c.tl>=50],
 ['tl100','Total level 100','Reach total level 100',c=>c.tl>=100],
 ['tl250','Total level 250','Reach total level 250',c=>c.tl>=250],
 ['sk10','Specialist','Get any skill to level 10',c=>SKO.some(k=>c.S[k].lvl>=10)],
 ['sk30','Expert','Get any skill to level 30',c=>SKO.some(k=>c.S[k].lvl>=30)],
 ['allround','All-rounder','Get every skill to level 5',c=>SKO.every(k=>c.S[k].lvl>=5)],
 ['ms','Milestone','Complete a PhD milestone',c=>by('phdms').some(m=>m.done)],
 ['viva','Viva survivor','Mark your viva as done',c=>by('phdms').some(m=>m.done&&/viva/i.test(m.title))],
 ['log10','Lab notebook','Write 10 research log entries',c=>by('phdlog').length>=10],
 ['quest','Quest complete','Finish a quest',c=>by('wins').some(w=>/^Finished: /.test(w.title))],
 ['hobbyall','Dabbler','Log a session of every hobby',c=>by('hobbies').length>=3&&by('hobbies').every(h=>hobDays(h).size>0)],
 ['good10','Glass half full','Put 10 good things in the jar',c=>by('wins').length>=10],
 ['look1','Looking back','Write your first weekly look-back',c=>by('week').some(w=>w.note)],
 ['look4','Reflective','Write 4 weekly look-backs',c=>by('week').filter(w=>w.note).length>=4],
 ['run5','First 5k back','Import or log a run of 5 km or more',c=>by('sact').some(a=>a.stype==='run'&&a.km>=5)],
 ['m100','100 km month','Cover 100 km in a calendar month',c=>{const m={};for(const a of by('sact'))m[a.date.slice(0,7)]=(m[a.date.slice(0,7)]||0)+(+a.km||0);return Object.values(m).some(v=>v>=100)}],
 ['half','Half marathon','Run 21.1 km in one go',c=>by('sact').some(a=>a.stype==='run'&&a.km>=21.0)],
 ['century','Century ride','Ride 100 km in one go',c=>by('sact').some(a=>a.stype==='ride'&&a.km>=100)],
 ['snowdon','Climbed a Snowdon','Climb 1,085 m in total',c=>by('sact').reduce((s,a)=>s+(+a.elev||0),0)>=1085],
 ['side1','Adventurer','Complete a side quest',c=>by('side').length>=1],
 ['side10','Dice master','Complete 10 side quests',c=>by('side').length>=10]
];
const ACHN=Object.fromEntries(ACH.map(a=>[a[0],a[1]]));
let achBusy=false;
function checkAch(){
  if(mode!=='db'||achBusy)return;const s=setDoc(),got=s.ach||{},L=withBonus(xpLog()),S=skillsOf(L),c={L,S,tl:SKO.reduce((a,k)=>a+S[k].lvl,0)};
  const fresh=ACH.filter(a=>!got[a[0]]&&(()=>{try{return a[3](c)}catch(e){return false}})());
  if(!fresh.length)return;achBusy=true;const ach={...got};for(const a of fresh)ach[a[0]]=T();
  put({...s,ach});achBusy=false;
  setTimeout(()=>{pop(fresh.length>1?`${fresh.length} achievements!`:'Achievement unlocked!');toast(fresh.length>1?`Achievements unlocked: ${fresh.map(a=>a[1]).join(', ')}.`:`Achievement unlocked: ${fresh[0][1]}. +${xpv('ach')} XP`,false)},1200);
}
function vAch(){const got=setDoc().ach||{},n=ACH.filter(a=>got[a[0]]).length;
  const tile=a=>{const d=got[a[0]];return `<div class="ach ${d?'on':''}"><div class="medal">${d?'<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M12 2l2.9 6.2 6.6.7-5 4.5 1.4 6.6L12 16.6 6.1 20l1.4-6.6-5-4.5 6.6-.7z"/></svg>':'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>'}</div><div><b>${esc(a[1])}</b><small>${esc(a[2])}</small>${d?`<em>Unlocked ${nice(d)}</em>`:''}</div></div>`};
  return `<div class="hd"><h2>Achievement diary</h2></div><p class="sub"><b>${n}</b> of ${ACH.length} unlocked. Each one is worth +${xpv('ach')} XP.</p>
  <div class="achg">${[...ACH.filter(a=>got[a[0]]).sort((x,y)=>got[y[0]].localeCompare(got[x[0]])),...ACH.filter(a=>!got[a[0]])].map(tile).join('')}</div>`}
