/* actions */
function newItem(sec,extra){open({id:uid(),sec,title:'',...extra},true)}
document.addEventListener('click',e=>{
  if(e.target.closest('#ov'))return;
  const q=s=>e.target.closest(s);let b;
  if(b=q('[data-new]')){const s=b.dataset.new;newItem(s,s==='event'?{date:b.dataset.date||(view==='calendar'?selDay:T())}:s==='wins'?{date:T(),...(b.dataset.phdwin!==undefined?{phd:true}:{})}:s==='people'?{every:21}:s==='phdlog'?{date:T(),kind:'lab'}:s==='stream'?{status:'active'}:s==='bike'?{status:'project'}:{});return}
  if(b=q('[data-ev]')){const it=get(b.dataset.ev);if(it)open(it);else{const x=extEv.find(z=>z.id===b.dataset.ev);if(x)toast(`${x.title} · ${nice(x.date)}${x.time?' at '+x.time:''}${x.loc?' · '+x.loc.split('\n')[0]:''}. From ${x.src}: change it in your calendar app.`,false)}return}
  if(b=q('[data-pe]')){const it=get(b.dataset.pe);if(it)open(it);return}
  if(b=q('[data-ed]')){const it=get(b.dataset.ed);if(it)open(it);return}
  if(b=q('[data-cal]')){const v=+b.dataset.cal;if(v===0){const t=today();calM=new Date(t.getFullYear(),t.getMonth(),1);selDay=T()}else calM=new Date(calM.getFullYear(),calM.getMonth()+v,1);render();return}
  if(q('[data-rng]')){rangeMode=!rangeMode;rangeA=null;render();return}
  if(b=q('[data-day]')){const s=b.dataset.day;if(rangeMode){if(!rangeA){rangeA=s;render();return}const a=s<rangeA?s:rangeA,z=s<rangeA?rangeA:s;rangeMode=false;rangeA=null;selDay=a;render();newItem('event',z>a?{date:a,end:z}:{date:a});return}selDay=s;render();return}
  if(b=q('[data-q]')){const it=get(b.dataset.id);if(!it)return;const a=b.dataset.q;
    if(a==='done'){put({id:uid(),sec:'wins',title:'Finished: '+it.title,date:T(),skill:SK[it.skill]?it.skill:'cra'});drop(it,true);toast(jarStyle()==='garden'?'That’s fruit on the tree. Well done.':'Into the jar. Well done.',false)}
    else put({...it,prog:Math.max(0,Math.min(100,(+it.prog||0)+(a==='+'?10:-10)))});return}
  if(b=q('[data-n]')){const it=get(b.dataset.id);if(!it)return;const a=b.dataset.n;
    if(a==='plan')newItem('event',{title:'See '+it.title,date:T(),people:[it.id]});
    else if(a==='saw'){put({id:uid(),sec:'event',logged:true,title:'Caught up with '+it.title,date:T(),people:[it.id]});toast('Logged. Nice one.',false)}
    else if(a==='setlast')open(it);
    else if(a==='snooze'){put({...it,snooze:add(T(),7)});toast('Okay, I’ll ask again next week.',false)}
    else if(a==='did'){put({id:uid(),sec:'event',title:it.title,date:T(),hobby:it.id,log:true});toast(it.title+' logged for today.',false)}
    else if(a==='hplan')newItem('event',{title:it.title,date:T(),hobby:it.id});
    return}
  if(q('[data-clear]')){by('todo').filter(x=>x.done).forEach(x=>drop(x,true));return}
});
document.addEventListener('keydown',e=>{const d=e.target.closest?.('[data-day]');if(d&&(e.key==='Enter'||e.key===' ')&&e.target===d){e.preventDefault();selDay=d.dataset.day;render()}});
document.addEventListener('change',e=>{
  const c=e.target.closest('[data-ck]');if(c){const it=get(c.dataset.ck);if(it){const n={...it,done:c.checked};if(c.checked)n.doneAt=T();else delete n.doneAt;put(n);if(c.checked&&it.easy)toast(['Easy win done. Keep it rolling.','Nice, one more off the list.','That was quick. Fancy another?'][Math.floor(Math.random()*3)],false)}return}
  const m=e.target.closest('[data-mv]');if(m&&m.value){const it=get(m.dataset.mv);if(!it)return;const s=m.value;
    if(s==='event'){drop(it,true);newItem('event',{title:it.title,date:T()})}else put({...it,sec:s,...(s==='wins'?{date:T()}:{})})}
});
$('cap').addEventListener('submit',e=>{e.preventDefault();const v=$('capText').value.trim();if(!v)return;const s=$('capSec').value;$('capText').value='';
  if(s==='event'){newItem('event',{title:v,date:T()});return}
  if(s==='phdlog'){newItem('phdlog',{title:v,date:T(),kind:'lab'});return}
  put({id:uid(),sec:s,title:v,...(s==='wins'?{date:T()}:{})});toast('Added to '+{inbox:'the dump',todo:'To do',wins:'the jar'}[s]+'.',false)});
