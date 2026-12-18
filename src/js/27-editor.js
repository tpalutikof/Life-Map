/* editor */
const F={
  event:{name:'Plan',f:[['title','What'],['date','Date (or first day)','date'],['end','Last day (optional, for multi-day plans)','date'],['time','Time (optional)','time'],['loc','Where (optional)'],['people','Who with','people'],['hobby','Hobby (optional)','hobby'],['look','Something to look forward to','check'],...(window.SITE?[['nophone','Leave off my phone calendar (it’s already in there)','check']]:[]),['note','Notes','area']]},
  people:{name:'Person',f:[['img','Photo','img'],['title','Name'],['note','Who they are'],['every','Nudge me if I haven’t seen them in … days','num'],['last','Last saw them (if not on the calendar)','date'],['bday','Birthday (optional)','date']]},
  hobbies:{name:'Hobby',f:[['title','Hobby'],['skill','Skill it trains','skill'],['note','Notes'],['last','Last did it','date'],['img','Picture (optional)','img']]},
  quests:{name:'Quest',f:[['title','Quest'],['skill','Skill it trains when finished','skill'],['note','Next step','area'],['prog','Progress','range'],['img','Picture (optional)','img']]},
  todo:{name:'To do',f:[['title','Task'],['date','By when (optional)','date'],['easy','Easy win: quick and low effort','check'],...(window.SITE?[['nophone','Leave off my phone calendar','check']]:[])]},
  goals:{name:'Life goal',f:[['title','Goal'],['note','Why it matters','area']]},
  wins:{name:'Good thing',f:[['title','Good thing'],['date','When','date'],['phd','PhD win','check']]},
  phdms:{name:'Milestone',f:[['title','Milestone'],['date','Date (leave blank if not set yet)','date'],['done','Done','check'],['note','Notes','area']]},
  stream:{name:'Workstream',f:[['title','Workstream'],['status','Status','status'],['note','Next step','area'],['prog','Progress','range'],['img','Picture (optional)','img']]},
  phdlog:{name:'Log entry',f:[['title','What happened'],['date','Date','date'],['kind','Type','logkind'],['note','Notes, results, actions','area']]},
  phdtodo:{name:'PhD action',f:[['title','Action'],['date','Due (optional)','date'],['easy','Easy win: quick and low effort','check'],...(window.SITE?[['nophone','Leave off my phone calendar','check']]:[])]},
  phdteam:{name:'Team member',f:[['title','Name'],['note','Role']]},
  settings:{name:'PhD details',f:[['phdTitle','Thesis topic'],['phdStart','PhD start date','date'],['phdEnd','Expected finish','date']]},
  inbox:{name:'Dump',f:[['title','Thought']]},
  bike:{name:'Bike',f:[['title','Name'],['stravaGear','Strava bike name (to count its mileage)'],['img','Photo (optional)','img'],['status','Status','bstatus'],['frame','Frame (e.g. Reynolds 531)'],['colour','Colour / look'],['quest','Linked quest','quest'],['note','Notes','area']]},
  recipe:{name:'Recipe',f:[['title','Recipe name'],['img','Photo (optional)','img'],['mins','Time (minutes)','num'],['serves','Serves','num'],['tags','Tags (e.g. quick, veggie, batch cook)'],['ingredients','Ingredients, one per line','area'],['method','Method, one step per line','area'],['note','Notes','area']]},
  meal:{name:'Meal',f:[['title','What you cooked'],['date','Date','date'],['recipe','From the recipe book (optional)','recipe'],['img','Photo (optional)','img'],['note','Notes','area']]},
  exercise:{name:'Exercise',f:[['title','Exercise'],['kind','Type','kind'],['note','Notes or form cues','area']]}
};
let cur=null;
function open(it,isNew){
  cur={it,isNew,ppl:new Set(it.people||[]),newP:[],img:it.img};const C=F[it.sec];
  $('dTitle').textContent=it.sec==='settings'?C.name:(isNew?'New ':'')+C.name.toLowerCase().replace(/^./,c=>c.toUpperCase()).replace('Phd','PhD');
  $('dFields').innerHTML=C.f.map(([k,lab,ty])=>{const v=esc(it[k]??'');
    if(ty==='area')return `<label for="f_${k}">${lab}</label><textarea id="f_${k}">${v}</textarea>`;
    if(ty==='range')return `<label for="f_${k}">${lab}: <span id="pv">${+it[k]||0}%</span></label><input type="range" id="f_${k}" min="0" max="100" step="5" value="${+it[k]||0}">`;
    if(ty==='check')return `<label class="cb" ${k==='nophone'&&(it.sec==='todo'||it.sec==='phdtodo')?`data-needdate ${it.date?'':'hidden'}`:''}><input type="checkbox" id="f_${k}" ${it[k]?'checked':''}>${lab}</label>`;
    if(ty==='num')return `<label for="f_${k}">${lab}</label><input type="number" id="f_${k}" min="1" max="365" value="${v||(k==='every'?21:'')}">`;
    if(ty==='people')return `<label>${lab}</label><div class="pp" id="pp"></div><div class="newp"><input id="np" placeholder="Add someone new" aria-label="New person name"><button type="button" class="ghost" id="npb">Add</button></div>`;
    if(ty==='img')return imgField(lab,it.img);
    if(ty==='skill'){const cv=it.sec==='hobbies'?hobbySkill(it):(SK[it.skill]?it.skill:'cra');return `<label for="f_${k}">${lab}</label><select id="f_${k}">${SKO.map(s=>`<option value="${s}" ${cv===s?'selected':''}>${SK[s].n}</option>`).join('')}</select>`}
    if(ty==='recipe')return `<label for="f_${k}">${lab}</label><select id="f_${k}"><option value="">None</option>${by('recipe').map(r=>`<option value="${esc(r.id)}" ${it.recipe===r.id?'selected':''}>${esc(r.title)}</option>`).join('')}</select>`;
    if(ty==='bstatus')return `<label for="f_${k}">${lab}</label><select id="f_${k}">${Object.entries(BST).map(([v,[t]])=>`<option value="${v}" ${(it.status||'project')===v?'selected':''}>${t}</option>`).join('')}</select>`;
    if(ty==='quest')return `<label for="f_${k}">${lab}</label><select id="f_${k}"><option value="">None</option>${by('quests').map(q=>`<option value="${esc(q.id)}" ${it.quest===q.id?'selected':''}>${esc(q.title)}</option>`).join('')}</select>`;
    if(ty==='status')return `<label for="f_${k}">${lab}</label><select id="f_${k}">${ST.map(([v,t])=>`<option value="${v}" ${(it.status||'active')===v?'selected':''}>${t}</option>`).join('')}</select>`;
    if(ty==='logkind')return `<label for="f_${k}">${lab}</label><select id="f_${k}">${Object.entries(LK).map(([v,[t]])=>`<option value="${v}" ${(it.kind||'lab')===v?'selected':''}>${t}</option>`).join('')}</select>`;
    if(ty==='kind')return `<label for="f_${k}">${lab}</label><select id="f_${k}">${Object.entries(KIND).map(([v,o])=>`<option value="${v}" ${(it.kind||'kg')===v?'selected':''}>${o.l}</option>`).join('')}</select>`;
    if(ty==='hobby')return `<label for="f_${k}">${lab}</label><select id="f_${k}"><option value="">None</option>${by('hobbies').map(h=>`<option value="${esc(h.id)}" ${it.hobby===h.id?'selected':''}>${esc(h.title)}</option>`).join('')}</select>`;
    return ty?`<label for="f_${k}">${lab}</label><input type="${ty}" id="f_${k}" value="${v}" ${k==='title'?'required':''}>`:`<label for="f_${k}">${lab}</label><textarea class="grow" rows="1" id="f_${k}" ${k==='title'?'required':''}>${v}</textarea>`;
  }).join('');
  const r=$('f_prog');if(r)r.oninput=()=>$('pv').textContent=r.value+'%';
  if($('pp')){drawPP();const addNP=()=>{const v=$('np').value.trim();if(!v)return;const ex=by('people').find(p=>p.title.toLowerCase()===v.toLowerCase());if(ex)cur.ppl.add(ex.id);else{const id=uid();cur.newP.push({id,sec:'people',title:v,every:21});cur.ppl.add(id)}$('np').value='';drawPP()};
    $('npb').onclick=addNP;$('np').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();addNP()}}}
  $('dDel').style.visibility=isNew||it.sec==='settings'?'hidden':'visible';
  $('ov').classList.add('on');setTimeout(()=>($('f_title')||$('dFields').querySelector('input,select,textarea'))?.focus(),30);
}
function drawPP(){$('pp').innerHTML=[...people(),...cur.newP].map(p=>`<button type="button" class="chip" data-pp="${esc(p.id)}" aria-pressed="${cur.ppl.has(p.id)}">${avatar(p,28)}${esc(p.title)}</button>`).join('')}
$('dFields').addEventListener('click',e=>{const b=e.target.closest('[data-pp]');if(!b)return;const id=b.dataset.pp;cur.ppl.has(id)?cur.ppl.delete(id):cur.ppl.add(id);drawPP()});
function close(){$('ov').classList.remove('on','arrmode','fade','peek');$('arrpill')?.remove();$('dlg').classList.remove('arrw');cur=null;document.querySelector('#dlg button[type=submit]').textContent='Save';$('dCancel').style.display='';previewSkin=null;applySkin()}
$('dlg').addEventListener('submit',e=>{e.preventDefault();if(!cur)return;if(cur.saw){saveSaw();return}if(cur.wset){saveWset();return}if(cur.jar){close();return}if(cur.wk){saveWk();return}if(cur.uploading){$('imgMsg').textContent='Still uploading the picture…';return}if(cur.settings){saveSettings();return}const it={...cur.it};
  for(const[k,,ty]of F[it.sec].f){if(ty==='img'){it.img=cur.img;continue}const el=$('f_'+k);
    if(ty==='people'){it.people=[...cur.ppl];continue}
    if(!el)continue;it[k]=ty==='check'?el.checked:ty==='range'||ty==='num'?+el.value:el.value.trim()}
  if(!it.title&&it.sec!=='settings')return;
  if(it.end&&(!it.date||it.end<=it.date))delete it.end;
  if(it.sec==='todo'||it.sec==='phdtodo'){if(!it.easy)delete it.easy;if(!it.date||!it.nophone)delete it.nophone}
  for(const p of cur.newP)if(cur.ppl.has(p.id))put(p);
  if(it.sec==='event'&&!it.date)it.date=T();
  put(it);close();
  if(it.sec==='event'&&view==='calendar'){selDay=it.date;calM=new Date(pd(it.date).getFullYear(),pd(it.date).getMonth(),1);render()}
});
$('dCancel').onclick=close;
$('ov').addEventListener('click',e=>{if(e.target.id==='ov')close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&cur)close()});
$('dDel').onclick=()=>{if(!cur)return;const it=cur.it;close();drop(it)};

let tt;
function toast(msg,undo=true){$('toastMsg').textContent=msg;$('toastUndo').style.display=undo?'':'none';$('toast').classList.add('on');clearTimeout(tt);tt=setTimeout(()=>$('toast').classList.remove('on'),6000)}
$('toastUndo').onclick=()=>{if(lastDel){const r=lastDel;lastDel=null;put(r)}$('toast').classList.remove('on')};
