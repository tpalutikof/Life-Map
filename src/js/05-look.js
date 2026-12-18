/* look: themes, header photo, image uploads */
const SKINS={earthen:{n:'Earthen',c:['#b9541d','#2e1f15','#c28417','#7a4a93','#6c8a65']},map:{n:'Map orange',c:['#f07a2b','#1d1a17','#1d74b8','#c2366f','#2f7d3e']},forest:{n:'Forest',c:['#2f6b3a','#18231b','#2a7fa8','#b5547a','#3f8f4a']},peugeot:{n:'Peugeot',c:['#b9a3e3','#1d1830','#6f7686','#7d5bc4','#39ff88']},night:{n:'Night',c:['#24324a','#0f1218','#6db3ec','#f07aa8','#6cc27b']},
  paper:{n:'Paper',c:['#1c1a16','#fbf8f1','#d2402a','#2c5d8f','#4f7a4a'],f:['fraunces','worksans']},sunset:{n:'Sunset',c:['#ff7a59','#2b1622','#e0457b','#6f5bd6','#3f9b77'],f:['bricolage','dmsans']},
  ocean:{n:'Ocean',c:['#0f6e84','#0f2a33','#f07a2b','#1d74b8','#2d9c7a'],f:['space','inter']},matcha:{n:'Matcha',c:['#8aa77a','#1f2a1c','#c4663c','#3d7a8c','#4f8a46'],f:['jakarta','jakarta']}};
/* fonts: a few to start with, loaded only when picked, plus your own uploaded font files */
const FONTS={barlowc:['Barlow Condensed','"Barlow Condensed",Barlow,sans-serif'],barlow:['Barlow','Barlow,system-ui,sans-serif'],
  inter:['Inter','Inter,system-ui,sans-serif','Inter:wght@400;500;600;700'],dmsans:['DM Sans','"DM Sans",system-ui,sans-serif','DM+Sans:wght@400;500;600;700'],
  manrope:['Manrope','Manrope,system-ui,sans-serif','Manrope:wght@400;500;600;700'],outfit:['Outfit','Outfit,system-ui,sans-serif','Outfit:wght@400;500;600;700'],
  jakarta:['Plus Jakarta Sans','"Plus Jakarta Sans",system-ui,sans-serif','Plus+Jakarta+Sans:wght@400;500;600;700'],worksans:['Work Sans','"Work Sans",system-ui,sans-serif','Work+Sans:wght@400;500;600;700'],
  nunito:['Nunito (rounded)','Nunito,system-ui,sans-serif','Nunito:wght@400;600;700'],atkinson:['Atkinson Hyperlegible (easiest to read)','"Atkinson Hyperlegible",system-ui,sans-serif','Atkinson+Hyperlegible:wght@400;700'],
  space:['Space Grotesk','"Space Grotesk",system-ui,sans-serif','Space+Grotesk:wght@400;500;600;700'],bricolage:['Bricolage Grotesque','"Bricolage Grotesque",system-ui,sans-serif','Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,700'],
  fraunces:['Fraunces','Fraunces,Georgia,serif','Fraunces:opsz,wght@9..144,400;9..144,600;9..144,700'],playfair:['Playfair Display','"Playfair Display",Georgia,serif','Playfair+Display:wght@400;600;700'],
  lora:['Lora','Lora,Georgia,serif','Lora:wght@400;500;600;700'],sourceserif:['Source Serif','"Source Serif 4",Georgia,serif','Source+Serif+4:opsz,wght@8..60,400;8..60,600;8..60,700']};
const ufam=id=>'uf_'+String(id).replace(/\W/g,'');
const fontCss=k=>typeof k==='string'&&k.startsWith('u:')?`"${ufam(k.slice(2))}",system-ui,sans-serif`:(FONTS[k]||FONTS.barlow)[1];
const fLoaded=new Set();
function loadFont(k){if(!k||fLoaded.has(k))return;fLoaded.add(k);
  if(k.startsWith('u:')){const id=k.slice(2);fetch(blob(id)).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>new FontFace(ufam(id),b).load()).then(f=>document.fonts.add(f)).catch(()=>fLoaded.delete(k));return}
  const sp=FONTS[k]?.[2];if(!sp)return;const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family='+sp+'&display=swap';document.head.append(l)}
/* your own themes live in settings.mythemes and work like the built-in ones */
const myThemes=()=>cur?.settings&&cur.my?cur.my:(setDoc().mythemes||[]);
function skinOf(k){if(SKINS[k])return SKINS[k];const t=myThemes().find(x=>x.k===k);return t?{n:t.n,c:['--cov','--ink','--acc','--blu','--grn'].map(v=>t.v[v]||'#888888'),f:t.f,user:true}:null}
function themeFonts(sk,o){const d=skinOf(sk)?.f||['barlowc','barlow'];return[o?.fh||d[0],o?.fb||d[1]]}
const setDoc=()=>items.find(x=>x.id==='settings')||{id:'settings',sec:'settings'};
let previewSkin=null;
function applySkin(){const s=setDoc();let sk=previewSkin||s.skin||'earthen';if(!skinOf(sk))sk='earthen';document.documentElement.dataset.skin=sk;writeCustom(s);try{localStorage.setItem('tlm-skin',sk)}catch(e){}
  {const o=cur?.settings&&cur.skin===sk?cur.cx:((s.custom||{})[sk]||{}),[fh,fb]=themeFonts(sk,o),r=document.documentElement.style;loadFont(fh);loadFont(fb);r.setProperty('--fh',fontCss(fh));r.setProperty('--fb',fontCss(fb));
   try{localStorage.setItem('tlm-font',JSON.stringify({h:fontCss(fh),b:fontCss(fb),l:[fh,fb].map(k=>FONTS[k]?.[2]).filter(Boolean)}))}catch(e){}}
  {const pv=cur?.settings,bid=pv&&'bg' in cur?cur.bg:(LAY()==='phone'?(s.bgP||s.bg):s.bg),dim=pv&&cur.bgdim!=null?cur.bgdim:(s.bgdim??30),cop=pv&&cur.cardop!=null?cur.cardop:(s.cardop??100),fr=pv&&cur.frost!=null?cur.frost:!!s.frost;document.body.style.setProperty('--cardop',cop+'%');document.body.classList.toggle('frost',fr&&cop<100);let L=$('bgimg');
   if(bid){if(!L){L=document.createElement('div');L.id='bgimg';L.setAttribute('aria-hidden','true');document.body.prepend(L)}L.style.setProperty('--bgi',`url("${blob(bid)}")`);L.style.setProperty('--bgd',dim+'%');document.body.classList.add('hasbg')}
   else{L?.remove();document.body.classList.remove('hasbg')}}
  const c=document.querySelector('.cover'),ph=cur?.settings&&'cover' in cur?cur.cover:s.cover;if(ph){c.classList.add('ph');c.style.setProperty('--ph',`url("${blob(ph)}")`)}else{c.classList.remove('ph');c.style.removeProperty('--ph')}}
try{const k=localStorage.getItem('tlm-skin');if(k&&(SKINS[k]||/^u[a-z0-9]+$/.test(k)))document.documentElement.dataset.skin=k;const cs=localStorage.getItem('tlm-skincss');if(cs){const st=document.createElement('style');st.id='skinx';st.textContent=cs;document.head.append(st)}
  const f=JSON.parse(localStorage.getItem('tlm-font')||'null');if(f){const r=document.documentElement.style;r.setProperty('--fh',f.h);r.setProperty('--fb',f.b);for(const sp of f.l||[]){const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family='+sp+'&display=swap';document.head.append(l)}}}catch(e){}
let assets=null;(async()=>{try{assets=await window.claude?.use?.('assets')}catch(e){assets=null}})();
function imgField(lab,id,key='img'){return `<label>${lab}</label><div class="imgf"><span class="pv ${key==='img'&&cur?.it?.sec==='people'?'round':''}" id="pv_${key}">${id?`<img src="${blob(id)}" alt="">`:'None'}</span><label class="ghost" style="display:inline-grid;place-items:center;margin:0;cursor:pointer;font-weight:600">Choose photo<input type="file" accept="image/*" data-imgkey="${key}" hidden></label>${id?`<button type="button" class="ghost" data-imgrm="${key}">Remove</button>`:''}</div><p class="n" id="imgMsg" style="color:var(--mut);font-size:14px;margin:4px 0 0"></p>`}
async function shrink(f,max){if(!/^image\/(jpeg|png|webp)$/.test(f.type))return f;try{const b=await createImageBitmap(f),s=Math.min(1,max/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*s);c.height=Math.round(b.height*s);c.getContext('2d').drawImage(b,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(x=>r(x||f),'image/jpeg',.86))}catch(e){return f}}
$('dFields').addEventListener('change',e=>{const t=e.target;if(!t.dataset.imgkey||!cur)return;const f=t.files[0];if(!f)return;const key=t.dataset.imgkey;
  if(!assets){$('imgMsg').textContent='Photo uploads are not available right now. Try again in a moment.';return}
  openCrop(f,key,t)});
/* crop: drag to move, pinch / scroll / slider to zoom, inside a frame shaped like where it shows */
function aspectFor(key){if(key==='cover')return 2.5;if(key==='bg')return innerWidth/innerHeight;if(cur?.wset==='status')return 1;const s=cur?.it?.sec;return s==='people'?1:s==='quests'?21/9:16/9}
async function openCrop(file,key,input){
  document.querySelector('.crop')?.remove();
  const msg=$('imgMsg'),url=URL.createObjectURL(file),img=new Image();img.src=url;
  try{await img.decode()}catch(e){}
  if(!img.naturalWidth){msg.textContent='Could not read that photo. Try a JPEG or PNG.';URL.revokeObjectURL(url);input.value='';return}
  const ar=aspectFor(key),round=(cur?.it?.sec==='people'||cur?.wset==='status')&&key==='img',nw=img.naturalWidth,nh=img.naturalHeight;
  const box=document.createElement('div');box.className='crop';
  box.innerHTML=`<p class="n" style="margin:0;color:var(--mut);font-size:14px">Drag to position. Pinch, scroll or use the slider to zoom.</p><div class="cf" style="aspect-ratio:${ar}"></div><label class="cz"><span>Zoom</span><input type="range" min="1" max="5" step="0.01" value="1" aria-label="Zoom"></label><div class="row" style="margin-top:0"><button type="button" class="ghost" data-cc>Cancel</button><span class="sp"></span><button type="button" class="btn" data-cu>Use photo</button></div>`;
  input.closest('.imgf').after(box);
  const F=box.querySelector('.cf'),Z=box.querySelector('input[type=range]');
  img.draggable=false;img.style.width=nw+'px';img.style.height=nh+'px';F.append(img);
  const m=document.createElement('div');m.className='cm'+(round?' round':'');F.append(m);
  cur.uploading=true;msg.textContent='';
  let W=F.clientWidth,H=F.clientHeight,base=Math.max(W/nw,H/nh),z=1,s=base,tx=(W-nw*s)/2,ty=(H-nh*s)/2;
  const apply=()=>{tx=Math.min(0,Math.max(W-nw*s,tx));ty=Math.min(0,Math.max(H-nh*s,ty));img.style.transform=`translate(${tx}px,${ty}px) scale(${s})`};
  const zoomTo=(nz,cx=W/2,cy=H/2)=>{nz=Math.max(1,Math.min(5,nz));const ix=(cx-tx)/s,iy=(cy-ty)/s;z=nz;s=base*z;tx=cx-ix*s;ty=cy-iy*s;Z.value=z;apply()};
  apply();
  const pts=new Map();let pinch=null;
  F.addEventListener('pointerdown',e=>{F.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pts.size===2){const[a,b]=[...pts.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),z}}});
  F.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;const p=pts.get(e.pointerId),dx=e.clientX-p.x,dy=e.clientY-p.y;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pts.size===1){tx+=dx;ty+=dy;apply()}else if(pts.size===2&&pinch){const[a,b]=[...pts.values()],r=F.getBoundingClientRect();zoomTo(pinch.z*Math.hypot(a.x-b.x,a.y-b.y)/pinch.d,(a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top)}});
  const up=e=>{pts.delete(e.pointerId);if(pts.size<2)pinch=null};F.addEventListener('pointerup',up);F.addEventListener('pointercancel',up);
  F.addEventListener('wheel',e=>{e.preventDefault();const r=F.getBoundingClientRect();zoomTo(z*(e.deltaY<0?1.08:1/1.08),e.clientX-r.left,e.clientY-r.top)},{passive:false});
  Z.oninput=()=>zoomTo(+Z.value);
  const done=()=>{box.remove();URL.revokeObjectURL(url);input.value='';if(cur)cur.uploading=false};
  box.querySelector('[data-cc]').onclick=done;
  box.querySelector('[data-cu]').onclick=async()=>{
    const ow=key==='cover'?1800:round?600:1200,oh=Math.round(ow/ar),c=document.createElement('canvas');c.width=ow;c.height=oh;
    c.getContext('2d').drawImage(img,-tx/s,-ty/s,W/s,H/s,0,0,ow,oh);
    msg.textContent='Uploading…';box.querySelectorAll('button').forEach(b=>b.disabled=true);
    try{const bl=await new Promise(r=>c.toBlob(r,'image/jpeg',.88));const res=await assets.upload(bl);if(cur){cur[key]=res.id;const pv=$('pv_'+key);pv.innerHTML=`<img src="${blob(res.id)}" alt="">`;msg.textContent='Ready. Save to keep it.';if(key==='cover'||key==='bg')applySkin()}}
    catch(err){msg.textContent='That upload did not work. Try again.'}
    done()};
}
$('dFields').addEventListener('click',e=>{const b=e.target.closest('[data-imgrm]');if(!b||!cur)return;const k=b.dataset.imgrm;cur[k]=undefined;$('pv_'+k).textContent='None';b.remove();if(k==='cover'||k==='bg')applySkin()});

/* theme colour overrides, per theme */
const CV=[['--cov','Header'],['--covink','Header text'],['--acc','Highlight'],['--bg','Background'],['--card','Cards'],['--ink','Text'],['--mut','Faint text'],['--line','Lines'],['--pnk','People'],['--grn','Hobbies & goals'],['--blu','Quests & tasks']];
const HEX=/^#[0-9a-f]{6}$/i;
function writeCustom(s){let st=document.getElementById('skinx');if(!st){st=document.createElement('style');st.id='skinx';document.head.append(st)}
  const all={...(s.custom||{})};if(cur?.settings&&cur.cx)all[cur.skin]=cur.cx;
  const mine=myThemes().filter(t=>/^u[a-z0-9]+$/.test(t.k)).map(t=>`:root[data-skin=${t.k}]{color-scheme:${t.dark?'dark':'light'};${Object.entries(t.v||{}).filter(([v,c])=>CV.some(x=>x[0]===v)&&HEX.test(c)).map(([v,c])=>`${v}:${c}`).join(';')}}`).join('\n');
  st.textContent=mine+'\n'+Object.entries(all).map(([k,o])=>skinOf(k)&&o&&Object.keys(o).length?`:root[data-skin=${k}]{${Object.entries(o).filter(([v,c])=>CV.some(x=>x[0]===v)&&HEX.test(c)).map(([v,c])=>`${v}:${c}`).join(';')}${o['--cov']&&!o['--acc']?'':''}}`:'').join('\n');try{localStorage.setItem('tlm-skincss',st.textContent)}catch(e){}}
function cssHex(v){const t=document.createElement('i');t.style.color=`var(${v})`;document.body.append(t);const m=getComputedStyle(t).color.match(/\d+(\.\d+)?/g)||[0,0,0];t.remove();return '#'+m.slice(0,3).map(n=>Math.round(+n).toString(16).padStart(2,'0')).join('')}
function pickersHtml(){return `<div class="cpk">${CV.map(([v,l])=>`<label class="cpr"><input type="color" data-cv="${v}" value="${cssHex(v)}" aria-label="${l}"><span>${l}</span>${cur.cx[v]?'<em>changed</em>':''}</label>`).join('')}</div><button type="button" class="ghost" id="cvreset" style="margin-top:8px">Reset ${esc(skinOf(cur.skin)?.n||'')} colours</button>`}
function drawPickers(){const w=$('cvwrap');if(w)w.innerHTML=pickersHtml()}
$('dFields').addEventListener('input',e=>{const i=e.target.closest('[data-cv]');if(!i||!cur?.settings)return;cur.cx={...cur.cx,[i.dataset.cv]:i.value};writeCustom(setDoc());const em=i.parentElement.querySelector('em');if(!em)i.parentElement.insertAdjacentHTML('beforeend','<em>changed</em>')});
$('dFields').addEventListener('click',e=>{if(e.target.id!=='cvreset'||!cur?.settings)return;cur.cx={};writeCustom(setDoc());drawPickers()});
function openSettings(mode){const s=setDoc();cur={settings:true,mode,my:(s.mythemes||[]).map(t=>({...t})),ff:[...(s.fontfiles||[])],skin:skinOf(s.skin)?s.skin:'earthen',cover:s.cover,bg:LAY()==='phone'?s.bgP:s.bg,bgdim:s.bgdim??30,cardop:s.cardop??100,frost:!!s.frost,cx:{...((s.custom||{})[s.skin||'earthen']||{})}};const xw=s.xpw||{};
  $('dTitle').textContent=mode==='prefs'?'Settings':'Customise';
  $('dFields').innerHTML=mode==='prefs'?`<details class="grp"><summary>XP for each thing</summary><p class="n" style="color:var(--mut);font-size:14px;margin:0 0 6px">Give more XP to whatever feels hard right now. Changes apply to everything, past entries included.</p><div class="xpw">${Object.entries(XK).map(([k,[n,d,c]])=>`<label class="xpr"><i style="background:${c}"></i><span>${n}</span><input type="number" min="0" max="1000" step="5" inputmode="numeric" data-xpk="${k}" value="${esc(xw[k]??d)}" aria-label="XP for ${n}"></label>`).join('')}</div><button type="button" class="ghost" id="xpreset" style="margin-top:8px">Reset XP to defaults</button></details>${window.mapPhone?phoneHtml():''}${connHtml()}<details class="grp"><summary>Backup and sign out</summary><p class="n" style="color:var(--mut);font-size:14px;margin:0 0 6px">One zip with everything on your map and all its photos. Keep it private: it holds your people and notes.</p><div class="bkrow"><button type="button" class="ghost" id="bkOut">Download backup</button>${window.SITE?`<label class="ghost" style="display:inline-grid;place-items:center;margin:0;cursor:pointer;font-weight:600">Restore a backup<input type="file" id="bkIn" hidden></label><button type="button" class="ghost" onclick="if(confirm('Sign out on this device?'))signOut()">Sign out</button>`:''}</div>${window.SITE?'<label class="ezt" style="margin-top:8px;width:max-content;max-width:100%"><input type="checkbox" id="bkKeep" checked> Keep this map\'s theme, layouts and backgrounds</label>':''}<p class="n" id="bkMsg" style="color:var(--mut);font-size:14px;margin:4px 0 0"></p></details>`:`<label>Theme</label><div id="skwrap">${themesHtml()}</div><details class="grp"><summary>Fonts</summary><div id="fwrap">${fontsHtml()}</div></details><details class="grp"><summary>Adjust this theme's colours</summary><p class="n" style="color:var(--mut);font-size:14px;margin:0 0 6px">Changes apply to the selected theme only and preview as you go.</p><div id="cvwrap"></div></details><details class="grp" open><summary>Background and cards</summary>${imgField(LAY()==='phone'?'Background photo (phone)':'Background photo (laptop)',cur.bg,'bg')}<p class="n" style="color:var(--mut);font-size:14px;margin:4px 0 0">The page scrolls over it and the header goes see-through. ${LAY()==='phone'?'Set on your phone, so it\'s cropped to fit a phone screen. Your laptop can have its own.':'Phones use this too unless you set a phone one from your phone.'}</p><label for="bgdim">Darken the background</label><input type="range" id="bgdim" min="0" max="75" step="5" value="${cur.bgdim}" aria-label="Darken the background"><label for="cardop">See-through cards <span class="n" style="color:var(--mut);font-weight:400">(with a background photo)</span></label><div class="rgl"><span>Solid</span><input type="range" id="cardop" min="0" max="100" step="5" value="${100-cur.cardop}" aria-label="How see-through the cards are"><span>None</span></div><label class="ezt" style="margin-top:6px;width:max-content"><input type="checkbox" id="frost" ${cur.frost?'checked':''}> Frosted glass (blurs the photo behind cards)</label></details><details class="grp"><summary>Compact layout</summary><p class="n" style="color:var(--mut);font-size:14px;margin:0 0 8px">Tighter spacing and smaller headings so more fits on screen. Lists show fewer items until you tap Show more.</p><label class="cb"><input type="checkbox" data-cmp="phone" ${(setDoc().compact||{}).phone!==false?'checked':''}>Compact on phone</label><label class="cb"><input type="checkbox" data-cmp="wide" ${(setDoc().compact||{}).wide?'checked':''}>Compact on laptop</label></details><details class="grp"><summary>Stickers</summary><p class="n" style="color:var(--mut);font-size:14px;margin:0 0 8px">Stick your own pictures anywhere on your Home: drag, resize and rotate them, and they stay pinned to the card they’re on.</p><button type="button" class="ghost" data-godecor>Decorate with stickers</button></details><details class="grp"><summary>Header photo</summary>${imgField('Header photo',s.cover,'cover')}</details><p class="n" style="color:var(--mut);font-size:14px">Add photos to people, hobbies and quests by opening them and choosing a picture.</p>`;if(mode==='prefs'&&window.mapPhone){setTimeout(phoneState,0);setTimeout(drawFeeds,0)}
  $('dDel').style.visibility='hidden';$('ov').classList.add('on');drawPickers()}
$('dFields').addEventListener('click',e=>{const b=e.target.closest('[data-sk]');if(!b||!cur?.settings)return;cur.skin=b.dataset.sk;cur.cx={...((setDoc().custom||{})[cur.skin]||{})};previewSkin=cur.skin;for(const x of document.querySelectorAll('[data-sk]'))x.setAttribute('aria-pressed',x.dataset.sk===cur.skin);applySkin();drawPickers();drawFonts()});
function themesHtml(){return `<div class="sk">${[...Object.entries(SKINS),...cur.my.map(t=>[t.k,skinOf(t.k)])].map(([k,v])=>`<span class="skw"><button type="button" data-sk="${k}" aria-pressed="${cur.skin===k}"><span class="sw">${v.c.map(c=>`<i style="background:${esc(c)}"></i>`).join('')}</span>${esc(v.n)}</button>${v.user?`<button type="button" class="skx" data-skdel="${k}" aria-label="Delete ${esc(v.n)}">×</button>`:''}</span>`).join('')}</div>
  <div class="bkrow" style="margin-top:8px"><button type="button" class="ghost" data-thnew>Save as a new theme</button><button type="button" class="ghost" data-thexp>Export theme</button><label class="ghost flab">Import theme<input type="file" accept=".json,application/json" data-thimp hidden></label></div>
  <div class="thnew" hidden><input id="thname" maxlength="30" placeholder="Name your theme" aria-label="Theme name"><button type="button" class="btn" data-thok>Save theme</button></div><p class="n" id="thmsg" style="color:var(--mut);font-size:14px;margin:6px 0 0">Make one your own: pick colours and fonts below, then save it as a new theme. Export a theme to share it as a file.</p>`}
function drawThemes(){const w=$('skwrap');if(w)w.innerHTML=themesHtml()}
function fontOpts(sel){const g=(l,ks)=>`<optgroup label="${l}">${ks.map(k=>`<option value="${k}" ${k===sel?'selected':''}>${esc(FONTS[k][0])}</option>`).join('')}</optgroup>`;
  return g('Sans serif',['barlowc','barlow','inter','dmsans','manrope','outfit','jakarta','worksans','nunito','atkinson','space','bricolage'])+g('Serif',['fraunces','playfair','lora','sourceserif'])+(cur.ff.length?`<optgroup label="Your fonts">${cur.ff.map(f=>`<option value="u:${esc(f.id)}" ${'u:'+f.id===sel?'selected':''}>${esc(f.n)}</option>`).join('')}</optgroup>`:'')}
function fontsHtml(){const[fh,fb]=themeFonts(cur.skin,cur.cx);return `<p class="n" style="color:var(--mut);font-size:14px;margin:0 0 6px">For the selected theme. Previews as you choose.</p>
  <label for="fsh">Headings</label><select id="fsh" data-fslot="fh">${fontOpts(fh)}</select><label for="fsb">Everything else</label><select id="fsb" data-fslot="fb">${fontOpts(fb)}</select>
  <div class="fprev"><b>The quick brown fox</b><span>Jumps over the lazy dog. 0123456789</span></div>
  <div class="bkrow" style="margin-top:8px"><label class="ghost flab">Upload a font file<input type="file" accept=".woff2,.woff,.ttf,.otf" data-fup hidden></label>${cur.cx.fh||cur.cx.fb?'<button type="button" class="ghost" data-freset>Use the theme’s own fonts</button>':''}</div>
  <p class="n" id="fmsg" style="color:var(--mut);font-size:14px;margin:6px 0 0">Got a font you love? Upload its .woff2, .woff, .ttf or .otf file and it’ll appear in both lists. Only use fonts you’re allowed to.</p>`}
function drawFonts(){const w=$('fwrap');if(w)w.innerHTML=fontsHtml()}
$('dFields').addEventListener('change',async e=>{if(!cur?.settings)return;const t=e.target;
  if(t.dataset.fslot){cur.cx={...cur.cx,[t.dataset.fslot]:t.value};applySkin();drawFonts();return}
  if(t.matches('[data-fup]')){const f=t.files[0],m=$('fmsg');t.value='';if(!f)return;
    if(f.size>4e6){m.textContent='That font file is over 4 MB. Try a .woff2 version, they’re much smaller.';return}
    try{await new FontFace('fcheck',await f.arrayBuffer()).load()}catch(err){m.textContent='That file doesn’t look like a font this browser can use.';return}
    if(!assets){m.textContent='Uploads aren’t available right now.';return}
    m.textContent='Uploading…';try{const r=await assets.upload(new File([f],f.name,{type:f.type||'font/'+(f.name.split('.').pop()||'woff2')}));const n=f.name.replace(/\.[^.]+$/,'').replace(/[-_]+/g,' ').slice(0,40);cur.ff=[...cur.ff,{id:r.id,n}];cur.cx={...cur.cx,fh:'u:'+r.id};applySkin();drawFonts();$('fmsg').textContent=`Added “${n}” and put it on your headings. Pick it for the rest too if you like.`}
    catch(err){m.textContent='That upload didn’t work. Try again.'}return}
  if(t.matches('[data-thimp]')){const f=t.files[0];t.value='';if(f)importTheme(f)}});
$('dFields').addEventListener('click',e=>{if(!cur?.settings)return;let b;
  if(e.target.closest('[data-freset]')){const{fh,fb,...rest}=cur.cx;cur.cx=rest;applySkin();drawFonts()}
  else if(e.target.closest('[data-thnew]')){const w=document.querySelector('.thnew');w.hidden=false;$('thname').value=(skinOf(cur.skin)?.n||'My')+' (mine)';$('thname').select()}
  else if(e.target.closest('[data-thok]')){const n=$('thname').value.trim()||'My theme';const t=snapTheme(n);cur.my=[...cur.my,t];cur.skin=t.k;cur.cx={};previewSkin=t.k;applySkin();drawThemes();drawPickers();drawFonts();$('thmsg').textContent=`Saved “${n}”. Press Save to keep it.`}
  else if(b=e.target.closest('[data-skdel]')){const k=b.dataset.skdel,t=cur.my.find(x=>x.k===k);if(!t||!confirm(`Delete the theme “${t.n}”?`))return;cur.my=cur.my.filter(x=>x.k!==k);if(cur.skin===k){cur.skin='earthen';cur.cx={...((setDoc().custom||{}).earthen||{})};previewSkin='earthen'}applySkin();drawThemes();drawPickers();drawFonts()}
  else if(e.target.closest('[data-thexp]'))exportTheme()});
/* snapshot what's on screen now (theme + your colour and font changes) as a theme of its own */
function snapTheme(n){const v={};for(const[k]of CV)v[k]=cssHex(k);const[fh,fb]=themeFonts(cur.skin,cur.cx),bg=v['--bg'].slice(1).match(/../g).map(h=>parseInt(h,16)),lum=(.2126*bg[0]+.7152*bg[1]+.0722*bg[2])/255;
  return{k:'u'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),n:n.slice(0,30),v,dark:lum<.45,f:[fh,fb]}}
async function saveFile(name,b,msg){const f=new File([b],name,{type:b.type});
  const dl=window.SITE?null:await window.claude?.use?.('downloads').catch(()=>null);
  if(dl){try{await dl.save({filename:name,data:b});return true}catch(err){if(msg)msg.textContent=err?.code==='declined'?'Not saved.':'Could not save the file here. Try in a browser or on a computer.';return false}}
  if(navigator.canShare?.({files:[f]})&&/iPhone|iPad|Android/.test(navigator.userAgent)){await navigator.share({files:[f]}).catch(()=>{});return true}
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);return true}
async function exportTheme(){const m=$('thmsg'),t=snapTheme(skinOf(cur.skin)?.n||'Theme'),fonts={};m.textContent='Packing the theme…';
  for(const[slot,k]of[['h',t.f[0]],['b',t.f[1]]]){if(!k.startsWith('u:')){fonts[slot]=k;continue}
    try{const r=await fetch(blob(k.slice(2))),bl=await r.blob(),data=await new Promise(res=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.readAsDataURL(bl)});fonts[slot]={n:cur.ff.find(f=>'u:'+f.id===k)?.n||'Font',data}}catch(e){fonts[slot]='barlow'}}
  const out={kind:'map-theme',v:1,name:t.n,dark:t.dark,colours:t.v,fonts},fn=t.n.replace(/[^\w ]+/g,'').trim().replace(/ +/g,'-').toLowerCase()||'theme';
  if(await saveFile(fn+'.theme.json',new Blob([JSON.stringify(out,null,1)],{type:'application/json'}),m))m.textContent=`Exported “${t.n}”. Send the file to someone and they can import it.`}
async function importTheme(f){const m=$('thmsg');m.textContent='Reading the theme…';
  try{const j=JSON.parse(await f.text());if(j?.kind!=='map-theme'||typeof j.colours!=='object')throw 0;
    const v={};for(const[k]of CV)if(HEX.test(j.colours[k]||''))v[k]=j.colours[k];if(Object.keys(v).length<5)throw 0;
    const fk=[];for(const slot of['h','b']){const x=j.fonts?.[slot];if(typeof x==='string'&&FONTS[x]){fk.push(x);continue}
      if(x?.data&&/^data:/.test(x.data)&&assets){try{const bl=await (await fetch(x.data)).blob();await new FontFace('fcheck',await bl.arrayBuffer()).load();const r=await assets.upload(bl);cur.ff=[...cur.ff,{id:r.id,n:String(x.n||'Imported font').slice(0,40)}];fk.push('u:'+r.id);continue}catch(e){}}
      fk.push(slot==='h'?'barlowc':'barlow')}
    const t={k:'u'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),n:String(j.name||'Imported theme').slice(0,30),v,dark:!!j.dark,f:fk};
    cur.my=[...cur.my,t];cur.skin=t.k;cur.cx={};previewSkin=t.k;applySkin();drawThemes();drawPickers();drawFonts();$('thmsg').textContent=`Imported “${t.n}”. Press Save to keep it.`}
  catch(e){m.textContent='That file isn’t a map theme.'}}
$('dFields').addEventListener('click',e=>{if(!cur?.settings||!e.target.closest('[data-godecor]'))return;close();startDecor()});
$('dFields').addEventListener('change',e=>{const t=e.target.closest('[data-cmp]');if(!t||!cur?.settings)return;const s=setDoc();put({...s,compact:{...(s.compact||{phone:true}),[t.dataset.cmp]:t.checked}})});
function saveSettings(){const bgk=LAY()==='phone'?'bgP':'bg',bgv=cur.bg,bgd=cur.bgdim,cop=cur.cardop,frs=cur.frost;const xw={},xin=document.querySelectorAll('[data-xpk]');for(const i of xin){const v=i.value.trim();if(v!==''&&+v!==XK[i.dataset.xpk][1])xw[i.dataset.xpk]=Math.max(0,Math.round(+v))}const s0=setDoc(),s={...s0,[bgk]:bgv,bgdim:bgd,cardop:cop,frost:frs||undefined,skin:cur.skin,mythemes:cur.my,fontfiles:cur.ff,cover:cur.cover,xpw:xin.length?xw:(setDoc().xpw||{}),custom:{...(s0.custom||{}),[cur.skin]:cur.cx||{}}};previewSkin=null;cur=null;$('ov').classList.remove('on');put(s)}

$('dFields').addEventListener('input',e=>{if(!cur?.settings)return;const t=e.target;if(t.id==='bgdim')cur.bgdim=+t.value;else if(t.id==='cardop')cur.cardop=100-+t.value;else if(t.id==='frost')cur.frost=t.checked;else return;applySkin()});
$('dFields').addEventListener('change',e=>{if(e.target.id==='frost'&&cur?.settings){cur.frost=e.target.checked;applySkin()}});
$('gear').onclick=()=>openSettings('look');$('prefs').onclick=()=>openSettings('prefs');
{let prev='inbox';$('capSec').addEventListener('focus',e=>prev=e.target.value);$('capSec').addEventListener('change',e=>{if(e.target.value!=='saw'){prev=e.target.value;return}e.target.value=prev;const t=$('capText').value.trim();openSaw();cur.t=t;drawSaw()})}
/* "I saw…": log a catch-up with one or more people from anywhere */
function openSaw(pre){cur={saw:true,sel:new Set(pre||[])};$('dTitle').textContent='Who did you see?';$('dDel').style.visibility='hidden';drawSaw();$('ov').classList.add('on');document.querySelector('#dlg button[type=submit]').textContent='Log it'}
function drawSaw(){const ps=people().slice().sort((a,b)=>(seen(a)||'')<(seen(b)||'')?-1:1),f=(cur.q||'').toLowerCase();
  $('dFields').innerHTML=`${ps.length>8?`<input id="sawq" placeholder="Find someone…" value="${esc(cur.q||'')}" aria-label="Find someone" style="margin-bottom:8px">`:''}<div class="sawg">${ps.filter(p=>!f||p.title.toLowerCase().includes(f)).map(p=>{const s=seen(p);return `<button type="button" class="sawp" data-sawp="${esc(p.id)}" aria-pressed="${cur.sel.has(p.id)}">${avatar(p,34)}<span><b>${esc(p.title)}</b><small>${s?ago(-dd(s)):'not logged yet'}</small></span></button>`}).join('')||'<p class="empty">Add people on the Social tab first.</p>'}</div>
  <label for="sawd">When</label><input type="date" id="sawd" value="${esc(cur.d||T())}" max="${T()}"><label for="sawt">What did you do? <span style="color:var(--mut);font-weight:400">(optional)</span></label><input id="sawt" value="${esc(cur.t||'')}" placeholder="Pub, walk, call…" maxlength="60"><p class="n" id="sawmsg" style="color:var(--mut);font-size:14px;margin:6px 0 0">Pick everyone who was there.</p>`;if(cur.q!=null)$('sawq')?.focus()}
$('dFields').addEventListener('click',e=>{const b=e.target.closest('[data-fkp]');if(!b||cur?.wset!=='folks')return;const id=b.dataset.fkp,i=cur.fk.indexOf(id);if(i>=0)cur.fk.splice(i,1);else cur.fk.push(id);
  for(const x of document.querySelectorAll('[data-fkp]')){const j=cur.fk.indexOf(x.dataset.fkp);x.setAttribute('aria-pressed',j>=0);x.querySelector('small').textContent=j>=0?'#'+(j+1):''}});
$('dFields').addEventListener('click',e=>{const b=e.target.closest('[data-sawp]');if(!b||!cur?.saw)return;const id=b.dataset.sawp;cur.sel.has(id)?cur.sel.delete(id):cur.sel.add(id);b.setAttribute('aria-pressed',cur.sel.has(id))});
$('dFields').addEventListener('input',e=>{if(!cur?.saw)return;if(e.target.id==='sawq'){cur.q=e.target.value;cur.d=$('sawd').value;cur.t=$('sawt').value;drawSaw();const i=$('sawq');i.setSelectionRange(i.value.length,i.value.length)}});
function saveSaw(){const ids=[...cur.sel];if(!ids.length){$('sawmsg').textContent='Tap at least one person.';return}const d=$('sawd').value||T(),t=$('sawt').value.trim(),names=ids.map(id=>get(id)?.title).filter(Boolean);
  const who=names.length>2?names.slice(0,-1).join(', ')+' and '+names[names.length-1]:names.join(' and ');put({id:uid(),sec:'event',logged:true,title:t?`${t} with ${who}`:'Caught up with '+who,date:d,people:ids});if(t&&$('capText').value.trim()===t)$('capText').value='';close();toast('Logged. Nice one.',false)}
document.addEventListener('change',e=>{const t=e.target.closest('[data-pact]');if(!t)return;const id=t.dataset.pact,v=t.value,it=get(id);t.value='';if(!it)return;
  if(v==='hang')hEdit(null,[id]);else if(v==='date')newItem('event',{title:'See '+it.title,date:T(),people:[id]});else if(v==='saw'){put({id:uid(),sec:'event',logged:true,title:'Caught up with '+it.title,date:T(),people:[id]});toast('Logged. Nice one.',false)}else if(v==='sawon')openSaw([id])});
$('arrbtn').onclick=()=>{if(decor)return;if(cur?.arr){close();return}openArrange()};
$('dFields').addEventListener('click',e=>{if(e.target.id!=='xpreset')return;for(const i of document.querySelectorAll('[data-xpk]'))i.value=XK[i.dataset.xpk][1]});


