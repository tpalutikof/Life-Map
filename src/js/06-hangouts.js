/* hangouts: invite links friends answer without signing up (website only; data lives in Supabase tables, not items) */
let hangs=[],hangErr='',hpick={},hangSub=false;
const hWhen=o=>o.day?nice(o.day)+(o.start_time?' · '+o.start_time.slice(0,5):''):(o.label||'');
const hLab=o=>o.kind==='when'?hWhen(o)+(o.day&&o.label?' · '+o.label:''):o.label;
async function loadHangs(){if(!window.SB)return;
  const q=()=>SB.from('hangouts').select('*,hangout_options(*),hangout_replies(id,name,votes,comment,updated_at,seen)').order('created_at',{ascending:false});
  let {data,error}=await q();
  /* after the phone wakes up the sign-in can be a moment behind, which comes back as nothing; refresh it and ask again before believing an empty list */
  if(error||!(data||[]).length){try{await SB.auth.refreshSession()}catch(e){}await new Promise(r=>setTimeout(r,1200));({data,error}=await q())}
  if(error){if(!hangs.length)hangErr='Could not load hangouts right now.';return}
  if(!(data||[]).length&&hangs.length&&!loadHangs.sure){loadHangs.sure=true;setTimeout(loadHangs,4000);return}
  loadHangs.sure=false;hangs=data||[];hangErr='';if(view==='people'||view==='home')render();
  if(!hangSub){hangSub=true;let t=0;const again=()=>{clearTimeout(t);t=setTimeout(loadHangs,400)};
    SB.channel('hangouts').on('postgres_changes',{event:'*',schema:'public',table:'hangout_replies'},again).on('postgres_changes',{event:'*',schema:'public',table:'hangout_options'},again).subscribe()}}
/* the sign-in can finish before this part of the page has loaded (common when the app opens from the Home Screen), so catch up if it already happened */
const onReady=fn=>{if(window.siteReady)setTimeout(fn,0);addEventListener('site-ready',fn)};
onReady(loadHangs);addEventListener('hashchange',()=>{if(window.siteReady&&/^#(people|hangouts|home)/.test(location.hash))loadHangs()});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&window.siteReady)loadHangs()});addEventListener('online',()=>{if(window.siteReady)loadHangs()});
function hangNudges(){return hangs.filter(x=>x.status==='open').map(x=>{const n=(x.hangout_replies||[]).filter(r=>!r.seen);if(!n.length)return '';
  return {k:`hang:${x.id}:${n.length}`,h:`<div class="nudge" style="--c:#d9a441"><p><b>${esc(n.map(r=>r.name).slice(0,3).join(', '))}${n.length>3?' and '+(n.length-3)+' more':''}</b> replied to <b>${esc(x.title)}</b>.</p><div class="acts"><a class="chip pri" href="#hangouts" style="display:inline-grid;place-items:center">See replies</a></div></div>`}}).filter(Boolean)}
function vHang(){
  if(!window.SB)return '<p class="empty">Hangouts work on the website version of your map.</p>';
  const unseen=hangs.flatMap(x=>(x.hangout_replies||[]).filter(r=>!r.seen).map(r=>r.id));
  if(unseen.length)SB.from('hangout_replies').update({seen:true}).in('id',unseen).then(()=>{for(const x of hangs)for(const r of x.hangout_replies||[])r.seen=true});
  const open=hangs.filter(x=>x.status==='open'),past=hangs.filter(x=>x.status!=='open');
  return `<div class="hd"><h2>Hangouts</h2><button class="chip pri" data-hnew>+ Plan a hangout</button></div>
  <p class="sub">Send friends a link. They tick the times and places that work, see who else is coming and can suggest their own. No sign-up for them.</p>
  ${hangErr?`<p class="empty">${hangErr}</p>`:''}
  ${open.length?`<div class="hgx">${open.map(x=>hOpen.has(x.id)?hCard(x):hMini(x)).join('')}</div>`:'<p class="empty">No plans in the works. Start one and send the link round.</p>'}
  ${past.length?`<h3 class="sh3" style="margin-top:22px">Decided</h3><div class="hgx">${past.slice(0,6).map(x=>hOpen.has(x.id)?hCard(x):hMini(x)).join('')}</div>`:''}`}
const hOpen=new Set();
/* the small card: what's leading, who's in, one tap for everything else */
function hMini(x){const O=x.hangout_options||[],Rp=x.hangout_replies||[],ppl=(x.people||[]).map(get).filter(Boolean),fin=x.final||{},nw=Rp.filter(r=>!r.seen).length;
  const lead=k=>{const L=O.filter(o=>o.kind===k);if(!L.length)return '';if(x.status!=='open'){const o=L.find(o=>o.id===fin[k]);return o?`<div class="hml"><span>${k==='when'?'When':'Where'}</span><b>${esc(hLab(o))}</b></div>`:''}
    const sc=L.map(o=>({o,y:Rp.filter(r=>r.votes?.[o.id]==='yes').length})).sort((a,b)=>b.y-a.y)[0];return `<div class="hml"><span>${k==='when'?'When':'Where'}</span><b>${esc(hLab(sc.o))}</b><small>${sc.y?sc.y+' yes':L.length+' option'+(L.length>1?'s':'')}</small></div>`};
  return `<section class="hcard hmini ${x.status!=='open'?'done':''}"><div class="hmh"><h3>${esc(x.title)}</h3>${nw?`<span class="hnew">${nw} new</span>`:''}</div>
  ${ppl.length?`<div class="hppl">${ppl.slice(0,6).map(p=>avatar(p,24)).join('')}${ppl.length>6?`<small>+${ppl.length-6}</small>`:''}</div>`:''}
  ${lead('when')}${lead('where')}
  <p class="hmeta">${Rp.length?Rp.length+' repl'+(Rp.length===1?'y':'ies'):'No replies yet'}</p>
  <div class="acts">${x.status==='open'?`<button class="chip pri" data-hshare="${esc(x.id)}">Share link</button>`:`<button class="chip pri" data-hshare="${esc(x.id)}">Tell everyone</button>`}<button class="chip" data-hmore="${esc(x.id)}">${x.status==='open'?'Replies & pick':'Details'}</button></div><p class="msg" id="hm_${esc(x.id)}"></p></section>`}
function hCard(x){const O=x.hangout_options||[],Rp=(x.hangout_replies||[]).slice().sort((a,b)=>(a.updated_at<b.updated_at?-1:1)),pk=hpick[x.id]||{},fin=x.final||{};
  const ppl=(x.people||[]).map(get).filter(Boolean);
  const grp=k=>{const L=O.filter(o=>o.kind===k).sort((a,b)=>k==='when'?((a.day||'')+(a.start_time||'')).localeCompare((b.day||'')+(b.start_time||'')):0);if(!L.length)return '';
    const best=Math.max(1,...L.map(o=>Rp.filter(r=>r.votes?.[o.id]==='yes').length));
    return `<div class="hgrp"><h4>${k==='when'?'When':'Where'}</h4>${L.map(o=>{const y=Rp.filter(r=>r.votes?.[o.id]==='yes'),m=Rp.filter(r=>r.votes?.[o.id]==='maybe'),n=Rp.filter(r=>r.votes?.[o.id]==='no');
      const chosen=x.status==='open'?pk[k]===o.id:fin[k]===o.id;
      return `<div class="hopt ${chosen?'on':''}"><div class="hol"><b>${esc(hLab(o))}</b>${o.added_by?`<small>suggested by ${esc(o.added_by)}</small>`:''}<div class="hbar"><i style="width:${y.length/best*100}%"></i></div><small>${y.length?'✓ '+esc(y.map(r=>r.name).join(', ')):'No yeses yet'}${m.length?' · maybe '+esc(m.map(r=>r.name).join(', ')):''}${n.length?' · can’t '+esc(n.map(r=>r.name).join(', ')):''}</small></div>${x.status==='open'?`<button class="chip ${chosen?'pri':''}" data-hpick="${esc(x.id)}" data-k="${k}" data-o="${esc(o.id)}">${chosen?'Picked':'Pick'}</button>`:chosen?'<span class="hfin">Chosen</span>':''}</div>`}).join('')}</div>`};
  const needs=['when','where'].filter(k=>O.some(o=>o.kind===k)),ready=needs.length&&needs.every(k=>pk[k]);
  return `<section class="hcard ${x.status!=='open'?'done':''}"><div class="hd"><h2>${esc(x.title)}</h2>${x.status==='open'?`<button class="chip pri" data-hshare="${esc(x.id)}">Share link</button><button class="chip" data-hedit="${esc(x.id)}">Edit</button>`:`<button class="chip" data-hreopen="${esc(x.id)}">Reopen</button><button class="chip pri" data-hshare="${esc(x.id)}">Tell everyone</button>`}<button class="chip" data-hdel="${esc(x.id)}">Delete</button><button class="chip" data-hfold="${esc(x.id)}" aria-label="Make smaller">Less</button></div>
  ${x.note?`<p class="n">${esc(x.note)}</p>`:''}${ppl.length?`<div class="hppl">${ppl.map(p=>avatar(p,26)).join('')}<small>${esc(ppl.map(p=>p.title).join(', '))}</small></div>`:''}
  <p class="hmeta">${Rp.length?Rp.length+' repl'+(Rp.length===1?'y':'ies'):'No replies yet'}${x.status==='open'?' · pick a time and place, then lock it in':''}</p>
  ${grp('when')}${grp('where')}
  ${Rp.length?`<div class="hcom">${Rp.map(r=>{const y=O.filter(o=>r.votes?.[o.id]==='yes').length,any=O.some(o=>r.votes?.[o.id]);return `<p class="hrp"><span><b>${esc(r.name)}</b> ${any?`${y} yes`:'<i>no ticks yet</i>'}${r.comment?` · ${esc(r.comment)}`:''}</span>${x.status==='open'&&any?`<button type="button" class="lnk" data-hclr="${esc(r.id)}" data-h="${esc(x.id)}" title="Clear their ticks so they can answer again from the same link">Clear ticks</button>`:''}</p>`}).join('')}</div>`:''}
  ${x.status==='open'&&ready?`<button class="btn hlock" data-hlock="${esc(x.id)}">Lock it in and add to calendar</button>`:''}
  <p class="msg" id="hm_${esc(x.id)}"></p></section>`}
function hMsg(id,t){const e=$('hm_'+id);if(e)e.textContent=t}
async function hShare(x){const url=new URL('invite.html?t='+x.token,location.href).href,O=x.hangout_options||[],fin=x.final||{},fw=O.find(o=>o.id===fin.when),fp=O.find(o=>o.id===fin.where);
  /* once it's decided, the message says when and where, and the link opens to "It's decided" with an Add to calendar button */
  const text=x.status!=='open'?`${x.title} is on! ${[fw&&hLab(fw),fp&&hLab(fp)].filter(Boolean).join(' at ')||'Date picked'}. Add it to your calendar here:`:`${x.title}: tick what works for you`;
  try{if(navigator.share){await navigator.share({title:x.title,text,url});return}}catch(e){if(e.name==='AbortError')return}
  const msg=x.status!=='open'?text+' '+url:url;
  try{await navigator.clipboard.writeText(msg);hMsg(x.id,x.status!=='open'?'Message copied with the date and link. Paste it into your group chat.':'Link copied. Paste it into a message to your friends.')}catch(e){hMsg(x.id,msg)}}
async function hLock(x){const pk=hpick[x.id]||{},O=x.hangout_options||[],w=O.find(o=>o.id===pk.when),p=O.find(o=>o.id===pk.where);
  const {error}=await SB.from('hangouts').update({status:'final',final:pk}).eq('id',x.id);if(error){hMsg(x.id,'Could not save. Try again.');return}
  if(w?.day){const ev={id:uid(),sec:'event',title:x.title,date:w.day,people:x.people||[],look:true};if(w.start_time)ev.time=w.start_time.slice(0,5);if(p?.label)ev.loc=p.label;if(x.note)ev.note=x.note;put(ev)}
  delete hpick[x.id];await loadHangs();setTimeout(()=>hMsg(x.id,'Locked in and on your calendar. Tap “Tell everyone” to send them the date.'),50)}
document.addEventListener('click',e=>{if(e.target.closest('[data-hotmode]')){const w=W();saveW({hot:{...(w.hot||{}),mode:w.hot?.mode==='cards'?'list':'cards'}})}
  if(e.target.closest('[data-hobmode]')){const w=W();saveW({hob:{...(w.hob||{}),mode:w.hob?.mode==='big'?'small':'big'}})}
  if(e.target.closest('[data-pplmode]')){const w=W();saveW({ppl:{...(w.ppl||{}),mode:w.ppl?.mode==='cards'?'grid':'cards'}})}
  if(e.target.closest('[data-flmode]')){const w=W();saveW({films:{...(w.films||{}),mode:w.films?.mode==='slides'?'grid':'slides'}})}});
/* clear one person's ticks (their comment stays) so they can answer again from the same link */
document.addEventListener('click',async e=>{const b=e.target.closest('[data-hclr]');if(!b||!window.SB)return;const r=hangs.flatMap(x=>x.hangout_replies||[]).find(r=>r.id===b.dataset.hclr);if(!r||!confirm(`Clear ${r.name}'s ticks? Their comment stays, and they can answer again from the same link.`))return;
  const {error}=await SB.from('hangout_replies').update({votes:{}}).eq('id',r.id);if(error){hMsg(b.dataset.h,'Could not clear that. Try again.');return}await loadHangs();setTimeout(()=>hMsg(b.dataset.h,`Cleared. Send ${r.name} the link again and ask them to re-tick.`),50)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-hfor],[data-hmore],[data-hfold]');if(!b||!window.SB)return;
  if(b.dataset.hfor)return hEdit(null,[b.dataset.hfor]);if(b.dataset.hmore){hOpen.add(b.dataset.hmore);render()}else{hOpen.delete(b.dataset.hfold);render()}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-hnew],[data-hedit],[data-hshare],[data-hdel],[data-hpick],[data-hlock],[data-hreopen]');if(!b||!window.SB)return;
  const H=id=>hangs.find(x=>x.id===id);
  if('hnew' in b.dataset)return hEdit(null);
  if(b.dataset.hedit)return hEdit(H(b.dataset.hedit));
  if(b.dataset.hshare)return hShare(H(b.dataset.hshare));
  if(b.dataset.hpick){const id=b.dataset.hpick,k=b.dataset.k,o=b.dataset.o;hpick[id]={...hpick[id]};hpick[id][k]=hpick[id][k]===o?undefined:o;return render()}
  if(b.dataset.hlock)return hLock(H(b.dataset.hlock));
  if(b.dataset.hreopen){await SB.from('hangouts').update({status:'open',final:null}).eq('id',b.dataset.hreopen);return loadHangs()}
  if(b.dataset.hdel){if(!confirm('Delete this hangout and everyone’s replies? Friends’ links will stop working.'))return;await SB.from('hangouts').delete().eq('id',b.dataset.hdel);return loadHangs()}});
function hEdit(x,pre){document.querySelector('.hmod')?.remove();const O=x?.hangout_options||[],sel=new Set(x?.people||pre||[]);
  const wrow=o=>`<div class="hrow" data-oid="${esc(o?.id||'')}"><input type="date" value="${esc(o?.day||'')}" aria-label="Day"><input type="time" value="${esc(o?.start_time?.slice(0,5)||'')}" aria-label="Time (optional)"><button type="button" class="ghost" data-hrm aria-label="Remove">✕</button></div>`;
  const prow=o=>`<div class="hrow" data-oid="${esc(o?.id||'')}"><input type="text" maxlength="120" value="${esc(o?.label||'')}" placeholder="e.g. The Eagle, my place, Grantchester meadows" aria-label="Place"><button type="button" class="ghost" data-hrm aria-label="Remove">✕</button></div>`;
  const W=O.filter(o=>o.kind==='when'),P=O.filter(o=>o.kind==='where');
  const m=document.createElement('div');m.className='hmod';m.innerHTML=`<div class="hbox" role="dialog" aria-modal="true" aria-label="Plan a hangout"><h2>${x?'Edit hangout':'Plan a hangout'}</h2>
  <label>What</label><input id="hT" maxlength="120" value="${esc(x?.title||'')}" placeholder="Pizza and a film">
  <label>Note for friends (optional)</label><textarea id="hN" maxlength="1000" rows="2" placeholder="Bring a board game if you like">${esc(x?.note||'')}</textarea>
  <label>Who's invited</label><p class="hhelp">Tags them on the calendar plan once it's decided. Send them the link yourself.</p><div class="hpp">${by('people').sort((a,b)=>a.title.localeCompare(b.title)).map(p=>`<label class="hpc"><input type="checkbox" value="${esc(p.id)}" ${sel.has(p.id)?'checked':''}>${avatar(p,24)}${esc(p.title)}</label>`).join('')||'<small>Add people on the People page first.</small>'}</div>
  <label>When could it be?</label><div id="hW">${(W.length?W:[null,null]).map(wrow).join('')}</div><button type="button" class="ghost" id="hWadd">+ Another time</button>
  <label>Where could it be? (optional)</label><div id="hP">${(P.length?P:[null]).map(prow).join('')}</div><button type="button" class="ghost" id="hPadd">+ Another place</button>
  <label>Your name on the invite</label><input id="hH" maxlength="40" value="${esc(x?.host_name||localStorage.getItem('tlm-host')||'Tommy')}">
  <p class="msg" id="hEm"></p><div class="hbtns"><button type="button" class="ghost" id="hX">Cancel</button><button type="button" class="btn" id="hS">${x?'Save':'Create and get link'}</button></div></div>`;
  document.body.append(m);$('hT').focus();
  m.addEventListener('click',ev=>{if(ev.target===m||ev.target.id==='hX')m.remove();if(ev.target.closest('[data-hrm]'))ev.target.closest('.hrow').remove();
    if(ev.target.id==='hWadd')$('hW').insertAdjacentHTML('beforeend',wrow());if(ev.target.id==='hPadd')$('hP').insertAdjacentHTML('beforeend',prow());if(ev.target.id==='hS')hSave(x,m)});}
async function hSave(x,m){const msg=$('hEm'),title=$('hT').value.trim();if(!title){msg.textContent='Give it a name.';return}
  const whens=[...$('hW').querySelectorAll('.hrow')].map(r=>{const [d,t]=r.querySelectorAll('input');return{oid:r.dataset.oid,day:d.value,start_time:t.value||null}}).filter(o=>o.day);
  const wheres=[...$('hP').querySelectorAll('.hrow')].map(r=>({oid:r.dataset.oid,label:r.querySelector('input').value.trim()})).filter(o=>o.label);
  if(!whens.length){msg.textContent='Add at least one day.';return}
  const host=$('hH').value.trim()||'Tommy';try{localStorage.setItem('tlm-host',host)}catch(e){}
  const row={title,note:$('hN').value.trim()||null,host_name:host,people:[...m.querySelectorAll('.hpp input:checked')].map(i=>i.value)};
  $('hS').disabled=true;msg.textContent='Saving…';
  try{let id=x?.id;
    if(x){const r=await SB.from('hangouts').update(row).eq('id',id);if(r.error)throw r.error}
    else{const r=await SB.from('hangouts').insert(row).select().single();if(r.error)throw r.error;id=r.data.id}
    const keep=new Set([...whens,...wheres].map(o=>o.oid).filter(Boolean)),gone=(x?.hangout_options||[]).filter(o=>!keep.has(o.id)).map(o=>o.id);
    if(gone.length){const r=await SB.from('hangout_options').delete().in('id',gone);if(r.error)throw r.error}
    for(const o of whens.filter(o=>o.oid)){const r=await SB.from('hangout_options').update({day:o.day,start_time:o.start_time}).eq('id',o.oid);if(r.error)throw r.error}
    for(const o of wheres.filter(o=>o.oid)){const r=await SB.from('hangout_options').update({label:o.label}).eq('id',o.oid);if(r.error)throw r.error}
    const add=[...whens.filter(o=>!o.oid).map(o=>({hangout_id:id,kind:'when',day:o.day,start_time:o.start_time})),...wheres.filter(o=>!o.oid).map(o=>({hangout_id:id,kind:'where',label:o.label}))];
    if(add.length){const r=await SB.from('hangout_options').insert(add);if(r.error)throw r.error}
    m.remove();await loadHangs();if(!x){const h=hangs.find(z=>z.id===id);if(h)hShare(h)}}
  catch(e){msg.textContent='Could not save. Check your connection and try again.';$('hS').disabled=false}}
