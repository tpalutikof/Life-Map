/* training */
const KIND={kg:{l:'Weights (kg × reps)',f:[['reps','reps'],['kg','kg']]},bw:{l:'Bodyweight (reps)',f:[['reps','reps']]},time:{l:'Timed (seconds)',f:[['sec','sec']]},cardio:{l:'Cardio (km + minutes)',f:[['km','km'],['min','min']]}};
const exKind=id=>KIND[get(id)?.kind]?get(id).kind:'kg';
const fmtSet=(k,s)=>k==='kg'?`${s.reps??'?'} × ${s.kg??'?'} kg`:k==='bw'?`${s.reps??'?'} reps`:k==='time'?`${s.sec??'?'} s`:`${s.km??'?'} km${s.min?' in '+s.min+' min':''}`;
const fmtPlan=(k,r)=>k==='cardio'?fmtSet(k,r):`${r.n||1} × `+(k==='kg'?`${r.reps??'?'} @ ${r.kg??'?'} kg`:k==='bw'?`${r.reps??'?'}`:`${r.sec??'?'} s`);
const wkDates=()=>by('workout').map(w=>w.date).filter(Boolean).sort();
const trainHeat=()=>1-Math.exp(-decay([...wkDates(),...by('sact').map(a=>a.date)],10)/2.2);
function exHist(ex){const k=exKind(ex);return by('workout').filter(w=>w.date&&(w.sets||[]).some(s=>s.ex===ex)).sort((a,b)=>a.date.localeCompare(b.date)).map(w=>{const ss=w.sets.filter(s=>s.ex===ex);let v=0,v2=0;
  for(const s of ss){if(k==='kg'){v=Math.max(v,+s.kg||0);v2=Math.max(v2,(+s.kg||0)*(1+(+s.reps||0)/30))}else if(k==='bw')v=Math.max(v,+s.reps||0);else if(k==='time')v=Math.max(v,+s.sec||0);else v+=+s.km||0}
  return{date:w.date,v:Math.round(v*10)/10,v2:Math.round(v2*10)/10,ss}})}
const unitOf=k=>k==='kg'?'kg':k==='bw'?'reps':k==='time'?'s':'km';
let progEx=null;
function vTrain(){
  const ws=by('workout').sort((a,b)=>(b.date||'').localeCompare(a.date||'')),ds=new Set(wkDates()),ht=trainHeat();
  const wk=ws.filter(w=>w.date>=add(T(),-6)&&w.date<=T()).length,m30=ws.filter(w=>w.date>=add(T(),-29)&&w.date<=T()).length;
  let bars='';const now=today(),mon=add(T(),-((now.getDay()+6)%7));
  for(let i=11;i>=0;i--){const a=add(mon,-7*i),b=add(a,6),n=ws.filter(w=>w.date>=a&&w.date<=b).length;bars+=`<div class="wb" title="Week of ${nice(a)}: ${n}"><span>${n||''}</span><i style="height:${Math.min(100,n*25)}%;background:${hc(Math.min(1,n/4))}"></i><small>${i%2?'':pd(a).getDate()+' '+MON[pd(a).getMonth()]}</small></div>`}
  const exs=by('exercise').sort((a,b)=>a.title.localeCompare(b.title));
  if(!progEx||!get(progEx)){const c={};for(const w of ws)for(const s of w.sets||[])c[s.ex]=(c[s.ex]||0)+1;progEx=Object.keys(c).sort((a,b)=>c[b]-c[a])[0]||exs[0]?.id||null}
  const hist=progEx?exHist(progEx):[],pk=progEx?exKind(progEx):'kg',best=hist.length?Math.max(...hist.map(x=>x.v)):null;
  const plBig=W().plans?.mode==='cards';
  const plTiles=by('plan').map(p=>{const r=p.rows||[];return `<div class="plc plt"><b class="fit" data-pled="${esc(p.id)}">${esc(p.title)}</b><small>${r.length} exercise${r.length===1?'':'s'}${r.length?': '+esc(r.slice(0,3).map(x=>get(x.ex)?.title||'?').join(', '))+(r.length>3?'…':''):''}</small><div class="acts"><button class="chip sm pri" data-startplan="${esc(p.id)}">Start</button><button class="chip sm" data-pled="${esc(p.id)}">Edit</button></div></div>`}).join('');
  const plans=plBig?null:plTiles,plansBig=by('plan').map(p=>`<div class="plc"><div class="ln"><h3 data-pled="${esc(p.id)}">${esc(p.title)}</h3></div>${p.note?`<div class="n">${esc(p.note)}</div>`:''}<ul>${(p.rows||[]).map(r=>`<li><span>${esc(get(r.ex)?.title||'?')}</span><b>${fmtPlan(exKind(r.ex),r)}</b></li>`).join('')}</ul><div class="acts"><button class="chip pri" data-startplan="${esc(p.id)}">Start workout</button><button class="chip" data-pled="${esc(p.id)}">Edit plan</button></div></div>`).join('');
  const lib=exs.map(x=>{const hh=exHist(x.id),k=exKind(x.id),b=hh.length?Math.max(...hh.map(y=>y.v)):null;return `<div class="li"><span class="bul" style="--c:var(--acc)"></span><span class="tt" data-ed="${esc(x.id)}">${esc(x.title)}</span><span class="sd">${b!==null?'Best '+b+' '+unitOf(k):KIND[k].l.split(' ')[0]}</span>${x.note?`<span class="n">${esc(x.note)}</span>`:''}</div>`}).join('');
  const rec=ws.slice(0,8).map(w=>{const ss=w.sets||[],exn=new Set(ss.map(s=>s.ex)).size,vol=ss.reduce((a,s)=>a+(+s.kg||0)*(+s.reps||0),0);return `<div class="ag" style="--c:var(--acc)"><span class="tm">${pd(w.date).getDate()} ${MON[pd(w.date).getMonth()]}</span><div><div class="tt" data-wked="${esc(w.id)}">${esc(w.title||'Workout')}</div><div class="n">${exn} exercise${exn===1?'':'s'} · ${ss.length} sets${vol?' · '+Math.round(vol).toLocaleString()+' kg moved':''}</div></div><span></span></div>`}).join('');
  return `<div class="hd"><h2>Training ${heatTag(ht)}</h2><button class="chip" data-new="exercise">+ Exercise</button><button class="chip" data-plnew>+ Plan</button><button class="chip pri" data-wnew>Log a workout</button></div>
  <div class="tstats"><div><b>${wk}</b>this week</div><div><b>${m30}</b>last 30 days</div><div><b>${streak(ds)}</b>week streak</div><div><b>${ws.length}</b>workouts total</div></div>
  <div class="two"><section class="pbox"><div class="hd"><h2>Progress</h2><select class="chip" id="pxs" aria-label="Exercise">${exs.map(x=>`<option value="${esc(x.id)}" ${x.id===progEx?'selected':''}>${esc(x.title)}</option>`).join('')}</select></div>
  <p class="sub">${hist.length?`Best ${pk==='kg'?'weight':pk==='bw'?'reps':pk==='time'?'hold':'distance'}: <b>${best} ${unitOf(pk)}</b> · last time: ${esc(hist[hist.length-1].ss.map(s=>fmtSet(pk,s)).join(', '))}${pk==='kg'?' · dashed line is estimated one-rep max':''}`:'Log this exercise in a workout and your progress line appears here.'}</p>
  <div class="fig pfig"><svg id="pch" role="img" aria-label="Progress chart"></svg></div></section>
  <section><div class="hd"><h2>Workouts per week</h2></div><div class="wbars">${bars}</div></section></div>
  <div class="hd" style="margin-top:32px"><h2>Plans</h2>${by('plan').length?vtog('plans',plBig?'cards':'grid',['grid','cards']):''}</div><div class="plg ${plBig?'':'plgs'}">${(plBig?plansBig:plans)||'<p class="empty">Make a plan to reuse your favourite sessions.</p>'}</div>
  <div class="lg" style="margin-top:32px"><section class="lc"><h2>Recent workouts</h2>${rec||'<p class="empty">No workouts logged yet. Hit "Start workout" on a plan.</p>'}</section><section class="lc"><h2>Exercise library <button class="chip" data-new="exercise">+ Add</button></h2>${lib}</section></div>`;
}
function drawProg(){
  const s=$('pch');if(!s)return;const W=s.clientWidth,H=s.clientHeight;if(!W)return;
  const hh=progEx?exHist(progEx):[],k=progEx?exKind(progEx):'kg';
  if(!hh.length){s.innerHTML=`<text x="${W/2}" y="${H/2}" text-anchor="middle" class="ax">No sessions logged yet</text>`;return}
  const ml=40,mr=W<520?16:56,mt=16,mb=28,vals=hh.flatMap(x=>k==='kg'?[x.v,x.v2]:[x.v]);
  let lo=Math.min(...vals),hi=Math.max(...vals);if(lo===hi){lo=lo*.8;hi=hi*1.2||1}const pdg=(hi-lo)*.1;lo=Math.max(0,lo-pdg);hi+=pdg;
  const t0=+pd(hh[0].date),t1=+pd(hh[hh.length-1].date);
  const X=d=>t1===t0?(ml+W-mr)/2:ml+(W-ml-mr)*(+pd(d)-t0)/(t1-t0),Y=v=>mt+(H-mt-mb)*(1-(v-lo)/(hi-lo));
  let g='';for(let i=0;i<=3;i++){const v=lo+(hi-lo)*i/3,y=Y(v);g+=`<line x1="${ml}" x2="${W-mr}" y1="${y}" y2="${y}" stroke="var(--line)"/><text x="${ml-6}" y="${y+4}" text-anchor="end" class="ax">${Math.round(v)}</text>`}
  const line=(key,dash)=>`<path d="${hh.map((x,i)=>(i?'L':'M')+X(x.date).toFixed(1)+' '+Y(x[key]).toFixed(1)).join(' ')}" fill="none" stroke="var(--acc)" stroke-width="${dash?2:3}" ${dash?'stroke-dasharray="5 5" opacity=".7"':''}/>`;
  if(k==='kg')g+=line('v2',1);g+=line('v');
  g+=hh.map(x=>`<circle cx="${X(x.date)}" cy="${Y(x.v)}" r="4.5" fill="var(--acc)" stroke="var(--bg)" stroke-width="2"><title>${nice(x.date)}: ${x.v} ${unitOf(k)}</title></circle>`).join('');
  const L=hh[hh.length-1];if(W>=520)g+=`<text x="${X(L.date)+8}" y="${Y(L.v)+4}" class="lv">${L.v} ${unitOf(k)}</text>`;
  g+=`<text x="${ml}" y="${H-6}" class="ax">${nice(hh[0].date)}</text>`;if(hh.length>1)g+=`<text x="${W-mr}" y="${H-6}" text-anchor="end" class="ax">${nice(L.date)}</text>`;
  s.innerHTML=g;
}
const ro2=new ResizeObserver(()=>{if(view==='training')drawProg()});ro2.observe($('view'));
document.addEventListener('change',e=>{if(e.target.id==='pxs'){progEx=e.target.value;render()}});

/* workout + plan editors */
function exByName(name){const ex=by('exercise').find(x=>x.title.toLowerCase()===name.toLowerCase())||cur.newEx.find(x=>x.title.toLowerCase()===name.toLowerCase());if(ex)return ex.id;const id=uid();cur.newEx.push({id,sec:'exercise',title:name,kind:'kg'});return id}
const exName=id=>(get(id)||cur?.newEx.find(x=>x.id===id))?.title||'?';
const exK2=id=>{const x=get(id)||cur?.newEx.find(y=>y.id===id);return KIND[x?.kind]?x.kind:'kg'};
function openWk(kind,it,isNew){
  cur={wk:kind,it,isNew,newEx:[],blocks:[]};
  if(kind==='workout'){const m=new Map();for(const s of it.sets||[]){if(!m.has(s.ex))m.set(s.ex,[]);const{ex,...r}=s;m.get(s.ex).push(r)}cur.blocks=[...m].map(([ex,sets])=>({ex,sets}))}
  else cur.blocks=(it.rows||[]).map(r=>({...r}));
  $('dTitle').textContent=kind==='workout'?(isNew?'Log a workout':'Edit workout'):(isNew?'New plan':'Edit plan');
  $('dFields').innerHTML=`<label for="f_title">${kind==='workout'?'Name':'Plan name'}</label><input id="f_title" value="${esc(it.title||'')}" required>${kind==='workout'?`<label for="f_date">Date</label><input type="date" id="f_date" value="${esc(it.date||T())}">`:''}<div id="wb"></div>
  <label for="wx">Add exercise</label><div class="newp"><input id="wx" list="exl" placeholder="Pick or type a new one"><button type="button" class="ghost" id="wxb">Add</button></div><datalist id="exl">${by('exercise').map(x=>`<option value="${esc(x.title)}">`).join('')}</datalist>
  <label for="f_note">Notes</label><textarea id="f_note">${esc(it.note||'')}</textarea>`;
  drawWk();$('dDel').style.visibility=isNew?'hidden':'visible';$('ov').classList.add('on');
  const ax=()=>{const v=$('wx').value.trim();if(!v)return;const id=exByName(v);cur.blocks.push(kind==='workout'?{ex:id,sets:[{}]}:{ex:id,n:3});$('wx').value='';drawWk()};
  $('wxb').onclick=ax;$('wx').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ax()}};
}
function drawWk(){
  const inp=(bi,si,k,l,v)=>`<label class="si"><input type="number" inputmode="decimal" step="any" min="0" data-bi="${bi}" ${si===null?'':`data-si="${si}"`} data-k="${k}" value="${v??''}" aria-label="${l}"><span>${l}</span></label>`;
  $('wb').innerHTML=cur.blocks.map((b,bi)=>{const f=KIND[exK2(b.ex)].f;
    return `<div class="wblk"><div class="ln"><b>${esc(exName(b.ex))}</b><button type="button" class="xb" data-wrm="${bi}" aria-label="Remove exercise">Remove</button></div>${cur.wk==='workout'?b.sets.map((s,si)=>`<div class="setr"><span class="sn">${si+1}</span>${f.map(([k,l])=>inp(bi,si,k,l,s[k])).join('')}<button type="button" class="xb" data-wsd="${bi}:${si}" aria-label="Remove set">×</button></div>`).join('')+`<button type="button" class="chip" data-wadd="${bi}">+ Set</button>`:`<div class="setr">${inp(bi,null,'n','sets',b.n)}${f.map(([k,l])=>inp(bi,null,k,l,b[k])).join('')}</div>`}</div>`}).join('')||'<p class="empty">No exercises yet. Add one below.</p>';
}
$('dFields').addEventListener('input',e=>{const t=e.target;if(!cur?.wk||t.dataset.bi===undefined)return;const b=cur.blocks[+t.dataset.bi],v=t.value===''?undefined:+t.value;if(t.dataset.si!==undefined)b.sets[+t.dataset.si][t.dataset.k]=v;else b[t.dataset.k]=v});
$('dFields').addEventListener('click',e=>{if(!cur?.wk)return;let b;
  if(b=e.target.closest('[data-wrm]')){cur.blocks.splice(+b.dataset.wrm,1);drawWk()}
  else if(b=e.target.closest('[data-wadd]')){const bl=cur.blocks[+b.dataset.wadd];bl.sets.push({...(bl.sets[bl.sets.length-1]||{})});drawWk()}
  else if(b=e.target.closest('[data-wsd]')){const[i,j]=b.dataset.wsd.split(':').map(Number);cur.blocks[i].sets.splice(j,1);if(!cur.blocks[i].sets.length)cur.blocks.splice(i,1);drawWk()}});
function saveWk(){
  const it={...cur.it,title:$('f_title').value.trim()||(cur.wk==='workout'?'Workout':'Plan'),note:$('f_note').value.trim()};
  const num=o=>{const r={};for(const[k,v]of Object.entries(o))if(v!==undefined&&v!==''&&!isNaN(v))r[k]=+v;return r};
  if(cur.wk==='workout'){it.date=$('f_date').value||T();it.sets=cur.blocks.flatMap(b=>b.sets.map(s=>({ex:b.ex,...num(s)})).filter(s=>Object.keys(s).length>1))}
  else it.rows=cur.blocks.map(b=>({ex:b.ex,...num(b)}));
  const used=new Set((it.sets||it.rows).map(s=>s.ex));for(const x of cur.newEx)if(used.has(x.id))put(x);
  put(it);const w=cur.wk==='workout';close();if(w)toast('Workout logged. Nice work.',false);
}
function startPlan(p){const sets=[];for(const r of p.rows||[]){const{ex,n,...v}=r;for(let i=0;i<(n||1);i++)sets.push({ex,...v})}openWk('workout',{id:uid(),sec:'workout',title:p.title,date:T(),sets},true)}
document.addEventListener('click',e=>{if(e.target.closest('#ov'))return;let b;
  if(b=e.target.closest('[data-startplan]')){const p=get(b.dataset.startplan);if(p)startPlan(p)}
  else if(e.target.closest('[data-wnew]'))openWk('workout',{id:uid(),sec:'workout',title:'',date:T()},true);
  else if(e.target.closest('[data-plnew]'))openWk('plan',{id:uid(),sec:'plan',title:''},true);
  else if(b=e.target.closest('[data-pled]')){const p=get(b.dataset.pled);if(p)openWk('plan',p,false)}
  else if(b=e.target.closest('[data-wked]')){const w=get(b.dataset.wked);if(w)openWk('workout',w,false)}});
