/* ===== side-quest dice ===== */
let dice=null,lastDice=null;
const GENERIC=[['Go for a 20-minute walk somewhere new','exp'],['Message a friend you haven’t spoken to in a while','soc'],['Tidy one small area for 10 minutes','dis'],['Write down three good things from today','wel'],['Stretch for 10 minutes','agi'],['Cook something you’ve never made','coo'],['Read for 20 minutes','wis'],['Take five photos of interesting things on your way home','cre'],['Do 3 rounds of 10 push-ups and 10 squats','str'],['Spend 20 minutes on a bike job','cra']];
function dicePool(){const P=[];
  for(const x of [...by('todo'),...by('phdtodo')])if(!x.done&&x.easy)P.push({t:x.title,kind:'task',id:x.id,s:x.sec==='phdtodo'?'wis':'dis',w:3});
  for(const h of by('hobbies')){const ht=hobHeat(h);if(ht<.45)P.push({t:`Spend 20 minutes on ${h.title}`,kind:'hobby',id:h.id,s:hobbySkill(h),w:3})}
  for(const p of by('people')){const s=seen(p),d=s?-dd(s):99;if(d>=10&&!nextWith(p))P.push({t:`Get in touch with ${p.title}: message, call or meet up`,kind:'person',id:p.id,s:'soc',w:2})}
  for(const r of by('recipe')){const last=by('meal').filter(m=>m.recipe===r.id).map(m=>m.date).sort().pop();if(!last||-dd(last)>=21)P.push({t:`Cook ${r.title}`,kind:'recipe',id:r.id,s:'coo',w:2})}
  {const ws=wkDates(),last=ws[ws.length-1];if(by('plan').length&&(!last||-dd(last)>=3)){const pl=by('plan')[Math.floor(Math.random()*by('plan').length)];P.push({t:`Do your ${pl.title} workout`,kind:'plan',id:pl.id,s:'str',w:2})}}
  for(const [t,s] of GENERIC)P.push({t,kind:'gen',s,w:1});
  return P}
function rollDice(){const P=dicePool().filter(x=>x.t!==lastDice);const tot=P.reduce((a,x)=>a+x.w,0);let r=Math.random()*tot;for(const x of P){r-=x.w;if(r<=0){dice=x;break}}dice=dice||P[0];lastDice=dice.t;render()}
function diceHtml(){
  if(!dice)return `<section class="dice"><span class="die">${dieSvg(5)}</span><div><b class="dl">Got a spare hour?</b><b class="ds">Side quest</b><small>Roll a random side quest from your easy wins, cold hobbies, people and recipes.</small></div><button class="btn" data-dice="roll">Roll</button></section>`;
  return `<section class="dice rolled" style="--sc:${SK[dice.s].c}"><span class="die spin">${dieSvg(1+Math.floor(Math.random()*6))}</span><div><small>Side quest · ${SK[dice.s].n} · +${xpv('side')} bonus XP</small><b>${esc(dice.t)}</b><div class="acts" style="margin-top:8px"><button class="chip pri" data-dice="done">Done it</button><button class="chip" data-dice="roll">Reroll</button><button class="chip" data-dice="close">Not now</button></div></div></section>`}
function dieSvg(n){const P={1:[[12,12]],2:[[8,8],[16,16]],3:[[7,7],[12,12],[17,17]],4:[[8,8],[16,8],[8,16],[16,16]],5:[[7,7],[17,7],[12,12],[7,17],[17,17]],6:[[8,7],[16,7],[8,12],[16,12],[8,17],[16,17]]}[n];return `<svg viewBox="0 0 24 24" width="34" height="34"><rect x="2" y="2" width="20" height="20" rx="5" fill="var(--bg)" stroke="currentColor" stroke-width="2"/>${P.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.9" fill="currentColor"/>`).join('')}</svg>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-dice]');if(!b)return;const a=b.dataset.dice;
  if(a==='roll')return rollDice();if(a==='close'){dice=null;return render()}
  if(a==='done'&&dice){const d=dice;dice=null;
    if(d.kind==='task'){const it=get(d.id);if(it)put({...it,done:true,doneAt:T()})}
    else if(d.kind==='hobby'){const h=get(d.id);if(h)put({id:uid(),sec:'event',title:h.title,date:T(),hobby:h.id,log:true})}
    else if(d.kind==='person'){const p=get(d.id);if(p)put({id:uid(),sec:'event',title:'Caught up with '+p.title,date:T(),people:[p.id]})}
    else if(d.kind==='recipe'){const r=get(d.id);if(r)put({id:uid(),sec:'meal',title:r.title,recipe:r.id,date:T()})}
    put({id:uid(),sec:'side',title:d.t,date:T(),skill:d.s});
    if(d.kind==='plan'){const p=get(d.id);if(p)startPlan(p)}
    toast('Side quest complete. Nice one.',false)}});
