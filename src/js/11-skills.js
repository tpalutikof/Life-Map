/* skills: OSRS-style, levels 1-99 on the RuneScape curve scaled down 10x */
const SK={
 str:{n:'Strength',d:'Gym and weights workouts',c:'#c0563a',i:'<path d="M3 10h2v4H3zM19 10h2v4h-2zM6 8h2v8H6zM16 8h2v8h-2zM8 11h8v2H8z"/>'},
 agi:{n:'Agility',d:'Runs, cardio and sports hobbies',c:'#3f8fd2',i:'<path d="M13 2 5 13h5l-1 9 8-11h-5l1-9z"/>'},
 wis:{n:'Wisdom',d:'Research log, PhD actions and milestones',c:'#8a6fd1',i:'<path d="M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1zM12 6v14" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'},
 soc:{n:'Social',d:'Catch-ups with people',c:'#c2366f',i:'<circle cx="8" cy="8" r="3.2"/><circle cx="16.5" cy="9" r="2.6"/><path d="M2 19c0-3.5 2.7-6 6-6s6 2.5 6 6zM13.5 19c.2-2.2-.4-3.8-1.6-5 1.2-.7 2.6-1 4.6-.6 2.6.6 4 2.6 4 5.6z"/>'},
 cre:{n:'Creativity',d:'Music, guitar, photography, making things',c:'#d9902b',i:'<path d="M9 18.5a2.8 2.3 0 1 1-1.5-2V5l11-2v12.5a2.8 2.3 0 1 1-1.5-2V7.2L9 8.6z"/>'},
 cra:{n:'Crafting',d:'Bike builds, restoration, finished quests',c:'#7f6a4f',i:'<path d="M21 6.5a4.5 4.5 0 0 1-6.2 4.2L6 19.5 4.5 18l8.8-8.8A4.5 4.5 0 0 1 17.5 3l-2.6 2.6 1.4 2.1 2.1 1.4z"/>'},
 exp:{n:'Exploration',d:'Wild camping, trips and getting outside',c:'#3d8a5a',i:'<path d="M2 20 9 8l4 6 2.5-3.5L22 20z"/><circle cx="17" cy="5" r="2"/>'},
 dis:{n:'Discipline',d:'Life to-dos and easy wins',c:'#6b7a8c',i:'<path d="M4 4h16v16H4z" fill="none" stroke="currentColor" stroke-width="2"/><path d="m7.5 12 3 3 6-6.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'},
 coo:{n:'Cooking',d:'Meals you cook, from the recipe book or not',c:'#d9622b',i:'<path d="M3 10h18v2a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7zM1 10h3M20 10h3M8 3c-1 1.5 1 2.5 0 4M12 2.5c-1 1.5 1 2.5 0 4.5M16 3c-1 1.5 1 2.5 0 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'},
 wel:{n:'Wellbeing',d:'Good things, gratitude and full jars',c:'#d65a7e',i:'<path d="M12 20.5S3 15 3 8.8A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 9 2.2C21 15 12 20.5 12 20.5z"/>'}
};
const SKO=Object.keys(SK);
const XPT=(()=>{const t=[0,0];let p=0;for(let l=1;l<99;l++){p+=Math.floor(l+300*Math.pow(2,l/7));t.push(Math.floor(p/4)/10)}return t})();
function skLevel(xp){let l=1;while(l<99&&xp>=XPT[l+1])l++;return l}
const skIcon=(k,s=22)=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="currentColor" aria-hidden="true">${SK[k].i}</svg>`;
function hobbySkill(h){if(h?.skill&&SK[h.skill])return h.skill;const t=(h?.title||'').toLowerCase();
  return /run|tennis|skate|basket|football|5-a-side|swim|cycl|windsurf/.test(t)?'agi':/boulder|climb|gym|lift/.test(t)?'str':/camp|hike|walk|explor|travel/.test(t)?'exp':/bike|restor|build|repair|craft/.test(t)?'cra':'cre'}
function workoutSkill(w){let c=0,o=0;for(const s of w.sets||[]){if(exKind(s.ex)==='cardio')c++;else o++}return c>o?'agi':'str'}
function skillsOf(L){const r={};for(const k of SKO)r[k]={xp:0,n:0};for(const x of L){const s=r[x.s||'wel'];s.xp+=x.xp;s.n++}
  for(const k of SKO){r[k].lvl=skLevel(r[k].xp);const l=r[k].lvl;r[k].next=l<99?XPT[l+1]:null;r[k].from=XPT[l]}return r}
function vSkills(){
  const L=withBonus(xpLog()),S=skillsOf(L),tot=SKO.reduce((a,k)=>a+S[k].lvl,0),txp=L.reduce((a,x)=>a+x.xp,0);
  const tiles=SKO.map(k=>{const s=S[k],f=s.next?(s.xp-s.from)/(s.next-s.from):1;return `<button class="skt" data-sk2="${k}" style="--sc:${SK[k].c}" title="${SK[k].n}: ${Math.floor(s.xp)} XP"><span class="ski">${skIcon(k)}</span><span class="skl"><b>${s.lvl}</b></span><span class="skn">${SK[k].n}</span><span class="skb"><i style="width:${(f*100).toFixed(1)}%"></i></span></button>`}).join('');
  const recent=L.slice(-8).reverse().map(x=>`<div class="jrow"><i style="background:${SK[x.s||'wel'].c}"></i><span><b>${esc(x.lab)}</b><small>${SK[x.s||'wel'].n} · ${x.d===T()?'today':nice(x.d)}</small></span><em>+${x.xp}</em></div>`).join('');
  return `<div class="hd"><h2>Skills</h2></div><p class="sub">Every marble trains a skill. Each skill goes from 1 to 99. Tap one to see how to level it.</p>
  <div class="skwrap"><div class="skp">${tiles}<div class="sktot"><span>Total level</span><b>${tot}</b><small>of ${SKO.length*99} max · ${Math.floor(txp).toLocaleString()} XP</small></div></div>
  <section class="lc"><h2>Recent XP drops</h2>${recent||'<p class="empty">Tick something off to earn your first XP.</p>'}</section></div>`;
}
function openSkill(k){const L=withBonus(xpLog()).filter(x=>(x.s||'wel')===k),S=skillsOf(withBonus(xpLog()))[k];cur={jar:true};
  const feeds=k==='agi'||k==='str'||k==='cre'||k==='cra'||k==='exp'?by('hobbies').filter(h=>hobbySkill(h)===k).map(h=>esc(h.title)):[];
  $('dTitle').innerHTML=`<span style="color:${SK[k].c}">${skIcon(k,26)}</span> ${SK[k].n}`;
  $('dFields').innerHTML=`<p class="jsum">Level <b>${S.lvl}</b> · <b>${Math.floor(S.xp).toLocaleString()}</b> XP${S.next?` · <b>${Math.ceil(S.next-S.xp)}</b> XP to level ${S.lvl+1}`:' · maxed!'}</p>
  <div class="gbar"><i style="width:${S.next?((S.xp-S.from)/(S.next-S.from)*100).toFixed(1):100}%;background:${SK[k].c}"></i></div>
  <p style="margin:12px 0 4px"><b>Trained by:</b> ${SK[k].d}.${feeds.length?` Your hobbies here: ${feeds.join(', ')}.`:''}</p>
  <p class="n" style="color:var(--mut);font-size:14px;margin:0">Change which skill a hobby or quest trains by opening it and picking a skill.</p>
  <h3 class="jday">Recent <span>${S.n} drops total</span></h3>${L.slice(-12).reverse().map(x=>`<div class="jrow"><i style="background:${SK[k].c}"></i><span><b>${esc(x.lab)}</b><small>${x.d===T()?'Today':nice(x.d)}</small></span><em>+${x.xp}</em></div>`).join('')||'<p class="empty">Nothing yet.</p>'}`;
  $('dDel').style.visibility='hidden';$('ov').classList.add('on');document.querySelector('#dlg button[type=submit]').textContent='Close';$('dCancel').style.display='none'}
document.addEventListener('click',e=>{const b=e.target.closest('[data-sk2]');if(b)openSkill(b.dataset.sk2)});
let lastSk=null;
function skillUps(L){const S=skillsOf(L),now={};for(const k of SKO)now[k]=S[k].lvl;
  if(lastSk){const ups=SKO.filter(k=>now[k]>lastSk[k]);if(ups.length)setTimeout(()=>toast(ups.map(k=>`Congratulations, your ${SK[k].n} level is now ${now[k]}.`).join(' '),false),800)}
  lastSk=now;return SKO.reduce((a,k)=>a+now[k],0)}