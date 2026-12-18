/* cooking */
const meals=()=>by('meal').filter(m=>m.date).sort((a,b)=>b.date.localeCompare(a.date));
function vCook(){
  const ms=meals(),rs=by('recipe'),mon=weekOf(T()),wk=ms.filter(m=>m.date>=mon&&m.date<=T()).length,m30=ms.filter(m=>m.date>=add(T(),-29)&&m.date<=T()).length;
  const S=skillsOf(withBonus(xpLog())).coo,tried=new Set(ms.map(m=>m.recipe).filter(Boolean)).size;
  const stat=r=>{const c=ms.filter(m=>m.recipe===r.id);return{n:c.length,last:c[0]?.date}};
  const cards=rs.map(r=>({r,...stat(r)})).sort((a,b)=>(b.last||'').localeCompare(a.last||'')||a.r.title.localeCompare(b.r.title)).map(({r,n,last})=>`<div class="rc">${r.img?`<img class="cimg" src="${blob(r.img)}" alt="">`:`<div class="rcph">${skIcon('coo',34)}</div>`}<h3 data-rcp="${esc(r.id)}">${esc(r.title)}</h3><div class="rmeta">${[r.mins?r.mins+' min':'',r.serves?'serves '+r.serves:'',r.tags||''].filter(Boolean).map(esc).join(' · ')}</div><div class="n">${n?`Cooked ${n} time${n===1?'':'s'} · last ${-dd(last)===0?'today':ago(-dd(last))}`:'Not cooked yet'}</div><div class="acts"><button class="chip pri" data-cooked="${esc(r.id)}">Cooked it today</button><button class="chip" data-rcp="${esc(r.id)}">Open</button></div></div>`).join('');
  const log=ms.slice(0,10).map(m=>`<div class="ag" style="--c:#d9622b"><span class="tm">${-dd(m.date)===0?'Today':pd(m.date).getDate()+' '+MON[pd(m.date).getMonth()]}</span><div><div class="tt" data-ed="${esc(m.id)}">${esc(m.title)}</div>${m.note?`<div class="n">${esc(m.note)}</div>`:''}</div>${m.img?`<img src="${blob(m.img)}" alt="" class="mth">`:'<span></span>'}</div>`).join('');
  return `<div class="hd"><h2>Cooking <span class="htag" style="--h:#d9622b">Level ${S.lvl}</span></h2><button class="chip" data-new="recipe">+ Recipe</button><button class="chip pri" data-new="meal">Log a meal</button></div>
  <div class="tstats"><div><b>${wk}</b>meals this week</div><div><b>${m30}</b>last 30 days</div><div><b>${rs.length}</b>recipes</div><div><b>${tried}</b>recipes cooked</div></div>
  <div class="hd"><h2>Recipe book</h2></div><div class="rg">${cards||'<p class="empty">Add your go-to meals and ones you want to try. Each gets a "Cooked it today" button.</p>'}</div>
  <section class="lc" style="margin-top:32px"><h2>Meals cooked</h2>${log||'<p class="empty">Log anything you cook, with or without a recipe. Each meal trains Cooking.</p>'}</section>`;
}
function openRecipe(r){cur={jar:true,rcp:r.id};const st=meals().filter(m=>m.recipe===r.id);
  const ing=(r.ingredients||'').split('\n').map(s=>s.trim()).filter(Boolean),steps=(r.method||'').split('\n').map(s=>s.trim().replace(/^\d+[.)]\s*/,'')).filter(Boolean);
  $('dTitle').textContent=r.title;
  $('dFields').innerHTML=`${r.img?`<img src="${blob(r.img)}" alt="" class="rimg">`:''}<p class="jsum">${[r.mins?r.mins+' min':'',r.serves?'serves '+r.serves:'',r.tags||'',st.length?`cooked ${st.length}×`:'not cooked yet'].filter(Boolean).map(esc).join(' · ')}</p>
  ${ing.length?`<h3 class="jday">Ingredients</h3><ul class="ing">${ing.map(i=>`<li>${esc(i)}</li>`).join('')}</ul>`:''}
  ${steps.length?`<h3 class="jday">Method</h3><ol class="steps">${steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>`:''}
  ${r.note?`<h3 class="jday">Notes</h3><p>${esc(r.note)}</p>`:''}
  <div class="acts" style="margin-top:14px"><button type="button" class="chip pri" data-cooked="${esc(r.id)}">Cooked it today</button><button type="button" class="chip" data-rced="${esc(r.id)}">Edit recipe</button></div>`;
  $('dDel').style.visibility='hidden';$('ov').classList.add('on');document.querySelector('#dlg button[type=submit]').textContent='Close';$('dCancel').style.display='none'}
document.addEventListener('click',e=>{let b;
  if(b=e.target.closest('[data-cooked]')){const r=get(b.dataset.cooked);if(!r)return;if(cur?.jar)close();put({id:uid(),sec:'meal',title:r.title,recipe:r.id,date:T()});toast(`Cooked ${r.title}. Nice.`,false);return}
  if(b=e.target.closest('[data-rced]')){const r=get(b.dataset.rced);close();if(r)open(r);return}
  if(e.target.closest('#ov'))return;
  if(b=e.target.closest('[data-rcp]')){const r=get(b.dataset.rcp);if(r)openRecipe(r)}});
