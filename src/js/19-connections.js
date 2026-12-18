/* ---------- connections: weather, Spotify, Letterboxd, Zotero ---------- */
const LX={sp:null,lb:null,zot:null,wx:null},LXerr={};
const conn=()=>setDoc().conn||{},canCall=()=>!!window.mapPhone?.call;
let lxT=0,lxLast=0,lxStarted=false;
function lxDraw(){clearTimeout(lxT);lxT=setTimeout(()=>{if(!cur||cur.arr)render();const w=document.querySelector('[data-conn]');if(w&&cur?.settings)w.outerHTML=connHtml()},60)}
async function loadWx(){const w=conn().wx;if(!w?.lat){LX.wx=null;return}
  try{const j=await(await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${w.lat}&longitude=${w.lon}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&current=temperature_2m,weather_code,is_day&timezone=auto&forecast_days=16`)).json();
    LX.wx={cur:j.current,days:Object.fromEntries((j.daily?.time||[]).map((d,i)=>[d,{c:j.daily.weather_code[i],hi:Math.round(j.daily.temperature_2m_max[i]),lo:Math.round(j.daily.temperature_2m_min[i]),p:j.daily.precipitation_probability_max[i]}]))};LXerr.wx=''}catch(e){LXerr.wx='Couldn’t get the forecast just now.'}lxDraw()}
async function loadSp(){if(!canCall())return;try{LX.sp=await mapPhone.call('sp');LXerr.sp=''}catch(e){LXerr.sp=e.message}lxDraw()}
async function loadLb(){const u=conn().lb;if(!u||!canCall()){LX.lb=null;return}try{LX.lb=(await mapPhone.call('lb',{user:u})).films;LXerr.lb=''}catch(e){LXerr.lb=e.message}lxDraw()}
async function loadZot(){const z=conn().zot;if(!z?.uid||!z?.key||!canCall()){LX.zot=null;return}try{LX.zot=(await mapPhone.call('zot',{uid:z.uid,key:z.key,read:z.read||''})).papers;LXerr.zot=''}catch(e){LXerr.zot=e.message}lxDraw()}
function lxAll(){lxLast=Date.now();loadWx();loadSp();loadLb();loadZot()}
setInterval(()=>{if(document.visibilityState!=='visible'||!lxStarted)return;if(Date.now()-lxLast>15*60e3)lxAll();else if(LX.sp?.connected&&view==='home')loadSp()},3*60e3);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&lxStarted&&Date.now()-lxLast>5*60e3)lxAll()});
/* weather icons from the WMO weather code */
function wxIcon(c,day=1){const sun='<circle cx="12" cy="12" r="4.5" fill="#f2b632"/><g stroke="#f2b632" stroke-width="2" stroke-linecap="round"><path d="M12 2.5v2.5M12 19v2.5M2.5 12h2.5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></g>',moon='<path d="M15 3.5a8.5 8.5 0 1 0 5.5 13.5A7 7 0 0 1 15 3.5z" fill="#b9c3d9"/>',
  cl='<path d="M7 19h10.5a4 4 0 0 0 .3-8 5.5 5.5 0 0 0-10.6 1.4A3.4 3.4 0 0 0 7 19z" fill="#a7b4c2"/>',sm=(x)=>`<g transform="translate(-3 -4) scale(.75)">${x}</g>`;
  const rain='<g stroke="#4a90d9" stroke-width="1.8" stroke-linecap="round"><path d="M9 20.5l-1 2.5M13 20.5l-1 2.5M17 20.5l-1 2.5"/></g>',snow='<g fill="#9cc9f0"><circle cx="9" cy="21.5" r="1.2"/><circle cx="13" cy="22.5" r="1.2"/><circle cx="17" cy="21.5" r="1.2"/></g>',bolt='<path d="M13 17l-2.5 4h2.5l-1.5 3.5 4-5h-2.5l1.5-2.5z" fill="#f2b632"/>';
  const body=c===0?(day?sun:moon):c<=2?sm(day?sun:moon)+cl:c===3?cl:c===45||c===48?cl+'<g stroke="#a7b4c2" stroke-width="1.6" stroke-linecap="round"><path d="M5 21.5h14M7 23.5h10"/></g>':(c>=71&&c<=77)||c===85||c===86?cl+snow:c>=95?cl+bolt:cl+rain;
  return `<svg class="wxi" viewBox="0 0 24 25" aria-hidden="true">${body}</svg>`}
const WXN=c=>c===0?'Clear':c<=2?'Partly cloudy':c===3?'Cloudy':c===45||c===48?'Fog':c>=51&&c<=57?'Drizzle':c>=61&&c<=67?'Rain':c>=71&&c<=77?'Snow':c>=80&&c<=82?'Showers':c===85||c===86?'Snow showers':c>=95?'Thunder':'';
const wxDay=d=>LX.wx?.days?.[d];
const wxTag=d=>{const w=wxDay(d);return w?`<span class="wxt" title="${WXN(w.c)}, ${w.lo}–${w.hi}°${w.p?`, ${w.p}% chance of rain`:''}">${wxIcon(w.c)}${w.hi}°</span>`:''};
function wWeather(){const w=conn().wx,x=LX.wx;if(!w)return `<section class="wwx">${wHead('Weather','weather')}<p class="empty">Set your town in Settings → Connections.</p></section>`;
  if(!x)return `<section class="wwx">${wHead('Weather','weather')}<p class="empty">${LXerr.wx||'Getting the forecast…'}</p></section>`;
  const ds=Object.entries(x.days).slice(0,7);
  return `<section class="wwx"><div class="wxnow">${wxIcon(x.cur.weather_code,x.cur.is_day)}<div><b>${Math.round(x.cur.temperature_2m)}°</b><small>${esc(WXN(x.cur.weather_code))} · ${esc(w.name.split(',')[0])}</small></div></div>
  <div class="wxd">${ds.map(([d,v],i)=>`<div class="${i>=4?'xtra':''}" ${i>=4?'data-more="1"':''}><span>${i===0?'Today':DOW3[pd(d).getDay()]}</span>${wxIcon(v.c)}<b>${v.hi}°</b><small>${v.lo}°${v.p>=30?` · ${v.p}%`:''}</small></div>`).join('')}</div></section>`}
const DOW3=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const fmtMins=m=>m>=60?`${Math.floor(m/60)}h ${m%60}m`:`${m}m`;
function wMusic(){const d=LX.sp,H=wHead('Music','music');
  if(!canCall())return `<section class="wmu">${H}<p class="empty">Spotify works on the website version of your map.</p></section>`;
  if(!d)return `<section class="wmu">${H}<p class="empty">${LXerr.sp?esc(LXerr.sp):'Loading your music…'}</p></section>`;
  if(!d.connected)return `<section class="wmu">${H}<p class="empty">${d.reconnect?'Spotify needs you to sign in again.':'Connect Spotify'} in Settings → Connections.</p></section>`;
  const tops=d.topArtists||[],img=n=>tops.find(a=>a.name===n)?.img,wa=(d.week?.artists||[]).slice(0,8),useWk=wa.length>=3,arts=useWk?wa.map(a=>({name:a.artist,img:img(a.artist)||a.img,sub:`${a.n} play${a.n>1?'s':''}`})):tops.slice(0,8).map(a=>({name:a.name,img:a.img,url:a.url}));
  const tr=(d.week?.tracks?.length>=3?d.week.tracks.map(t=>({name:t.track,artist:t.artist,img:t.img,sub:t.n+'×'})):(d.topTracks||[]).map(t=>({...t,sub:''}))).slice(0,6);
  const nw=d.now;const{a:bins,st}=weekBins((d.daily||[]).map(([x,m])=>[x,m]),8);
  return `<section class="wmu">${H}
  ${nw?`<a class="mnow ${nw.playing?'on':''}" href="${esc(nw.url||'#')}" target="_blank" rel="noopener">${nw.img?`<img src="${esc(nw.img)}" alt="">`:''}<span><small>${nw.playing?'Playing now':'Last played'}</small><b>${esc(nw.track)}</b><em>${esc(nw.artist)}</em></span>${nw.playing?'<i class="eq"><i></i><i></i><i></i></i>':''}</a>`:''}
  <div class="gst"><div><b>${fmtMins(d.week?.mins||0)}</b><small>this week</small></div><div><b>${d.week?.plays||0}</b><small>plays</small></div></div>
  ${arts.length?`<p class="msh">${useWk?'Most played this week':'Your top artists lately'}</p><div class="mar">${arts.map((a,i)=>`<span class="ma ${i>=4?'xtra':''}" ${i>=4?'data-more="1"':''} title="${esc(a.name)}">${a.img?`<img src="${esc(a.img)}" alt="">`:`<i>${esc(a.name[0]||'?')}</i>`}<b>${esc(a.name)}</b>${a.sub?`<small>${a.sub}</small>`:''}</span>`).join('')}</div>`:''}
  ${tr.length?`<div class="xtra" data-more="2"><p class="msh">${d.week?.tracks?.length>=3?'Top tracks this week':'Top tracks lately'}</p>${tr.map(t=>`<div class="mtr">${t.img?`<img src="${esc(t.img)}" alt="">`:''}<span><b>${esc(t.name)}</b><em>${esc(t.artist)}</em></span><small>${t.sub}</small></div>`).join('')}</div>`:''}
  ${(d.daily||[]).length?`<div class="xtra" data-more="3"><p class="msh">Listening, last 8 weeks</p>${gBars(bins,st,'min')}</div>`:''}</section>`}
const stars=r=>r==null?'':'★'.repeat(Math.floor(r))+(r%1?'½':'');
function wFilms(){const H=wHead('Films','films');
  if(!conn().lb)return `<section class="wfl">${H}<p class="empty">Add your Letterboxd username in Settings → Connections.</p></section>`;
  if(!LX.lb)return `<section class="wfl">${H}<p class="empty">${LXerr.lb?esc(LXerr.lb):canCall()?'Loading your films…':'Letterboxd works on the website version of your map.'}</p></section>`;
  const fs=LX.lb,m=fs.filter(f=>f.date&&f.date>=add(T(),-30)).length;
  const slide=W().films?.mode==='slides',fv=fs.slice(0,15),tg=vtog('films',slide?'slides':'grid',['grid','slides']);
  const FH=nav=>`<div class="hd"><h2>Films</h2>${nav&&fv.length>1?`<span class="bnav"><button type="button" class="chip ico" data-bsn="-1" aria-label="Previous film">${IC.prev}</button><button type="button" class="chip ico" data-bsn="1" aria-label="Next film">${IC.next}</button></span>`:''}${tg}<button class="chip" data-wedit="films">Edit</button></div>`;
  if(slide)return `<section class="wfl">${FH(1)}<p class="msh">${m} film${m===1?'':'s'} in the last 30 days</p><div class="bsl one" data-bsl data-sec="7">${fv.map(f=>`<a class="fls" href="${esc(f.link)}" target="_blank" rel="noopener">${f.img?`<img src="${esc(f.img)}" alt="" loading="lazy">`:`<i>${esc(f.title)}</i>`}<span><b class="fit">${esc(f.title)}</b><small>${esc(f.year)}${f.date?' · watched '+nice(f.date):''}${f.rewatch?' · rewatch':''}</small><em>${stars(f.rating)}${f.liked?' <b class="lk">♥</b>':''}</em>${f.review?`<q>${esc(f.review)}</q>`:''}</span></a>`).join('')}</div>${fv.length>1?`<div class="bdots">${fv.map((f,i)=>`<button type="button" data-bsd="${i}" aria-label="Show ${esc(f.title)}" aria-current="${i===0}"></button>`).join('')}</div>`:''}</section>`;
  return `<section class="wfl">${FH(0)}<p class="msh">${m} film${m===1?'':'s'} in the last 30 days</p><div class="flg">${fs.slice(0,18).map((f,i)=>`<a class="fl" data-more="1" href="${esc(f.link)}" target="_blank" rel="noopener" title="${esc(f.title)} (${esc(f.year)})${f.date?' · '+nice(f.date):''}">${f.img?`<img src="${esc(f.img)}" alt="" loading="lazy">`:`<i>${esc(f.title)}</i>`}<span>${stars(f.rating)}${f.liked?' <b class="lk">♥</b>':''}</span></a>`).join('')}</div></section>`}
function papersBody(n=6){const z=LX.zot;if(!conn().zot?.uid)return '<p class="empty">Connect Zotero in Settings → Connections.</p>';if(!z)return `<p class="empty">${LXerr.zot?esc(LXerr.zot):canCall()?'Loading your library…':'Zotero works on the website version of your map.'}</p>`;
  const mo=z.filter(p=>p.added>=add(T(),-30)).length,rd=z.filter(p=>p.read).length,hasRead=!!conn().zot?.read;
  return `<p class="sub" style="margin:0 0 6px">${mo} added in the last 30 days${hasRead?` · ${rd} tagged read`:''}</p>${z.slice(0,n+6).map((p,i)=>`<a class="ppr ${i>=n?'xtra':''}" ${i>=n?'data-more="1"':''} href="${esc(p.url||(p.doi?'https://doi.org/'+p.doi:'#'))}" target="_blank" rel="noopener"><b>${esc(p.title)}</b><small>${esc([p.who,p.year,p.pub].filter(Boolean).join(' · '))}${p.read?' · <em class="rd">read</em>':''}</small><span>${p.added?nice(p.added):''}</span></a>`).join('')||'<p class="empty">Nothing in your library yet.</p>'}`}
function wPapers(){return `<section class="wpp">${wHead('Papers','papers')}${papersBody(4)}</section>`}
/* settings: connections */
function spConnHtml(){const d=LX.sp,cb=window.mapPhone.spCallback();
  if(d?.connected)return `<p class="n cn">Connected. ${fmtMins(d.week?.mins||0)} of music this week. Your plays are saved every 15 minutes, so the stats get richer over time.</p><div class="bkrow"><button type="button" class="ghost" data-cspoff>Disconnect</button><button type="button" class="ghost" data-cspforget>Disconnect and delete my listening history</button></div><p class="n cn" id="c_spm"></p>`;
  return `<p class="n cn">${d?.reconnect?'Spotify signed you out. Press Reconnect to carry on.':'See what you’re listening to, your top artists and minutes per week. Spotify needs you to make a free “app” first (Premium required, takes 2 minutes):'}</p>
  ${d?.setup?`<div class="bkrow"><button type="button" class="btn" data-cspre>Reconnect Spotify</button></div><details style="margin-top:6px"><summary class="n cn">Use a different Spotify app</summary>`:''}
  <ol class="cn cnl"><li>Open <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noopener">developer.spotify.com/dashboard</a>, sign in and press <b>Create app</b>.</li><li>Name it anything (e.g. “My map”). Under <b>Redirect URIs</b> paste this exactly:<div class="crow"><code class="cbx">${esc(cb)}</code><button type="button" class="ghost" data-copy="${esc(cb)}">Copy</button></div></li><li>Tick <b>Web API</b>, agree and save. Then open the app’s <b>Settings</b> and copy the <b>Client ID</b> and <b>Client secret</b> here:</li></ol>
  <div class="crow"><input id="c_spi" placeholder="Client ID" autocomplete="off"><input id="c_sps" placeholder="Client secret" autocomplete="off" type="password"></div><div class="bkrow"><button type="button" class="btn" data-csp>Connect Spotify</button></div>${d?.setup?'</details>':''}<p class="n cn" id="c_spm">${LXerr.sp?esc(LXerr.sp):''}</p>`}
function connHtml(){const c=conn(),site=canCall();
  return `<details class="grp" data-conn ${cur?.cOpen?'open':''}><summary>Connections</summary>
  <h3 class="ch3">${wxIcon(1)} Weather</h3><p class="n cn">Forecasts on your plans, calendar and a Weather card, from Open-Meteo. Free, no account.</p>
  <div class="crow"><input id="c_wx" placeholder="Town or city, e.g. Cambridge" value="${esc(c.wx?.name||'')}"><button type="button" class="ghost" data-cwx>${c.wx?'Change':'Set'}</button></div><p class="n cn" id="c_wxm">${LXerr.wx?esc(LXerr.wx):c.wx?`Forecast for ${esc(c.wx.name)}.`:''}</p>
  ${site?`<h3 class="ch3">Spotify</h3>${spConnHtml()}
  <h3 class="ch3">Letterboxd</h3><p class="n cn">Your recent films and ratings from your public Letterboxd diary.</p><div class="crow"><input id="c_lb" placeholder="Letterboxd username" value="${esc(c.lb||'')}" autocapitalize="off"><button type="button" class="ghost" data-clb>${c.lb?'Update':'Save'}</button></div><p class="n cn" id="c_lbm">${LXerr.lb?esc(LXerr.lb):c.lb&&LX.lb?`Found ${LX.lb.length} recent films.`:''}</p>
  <h3 class="ch3">Zotero</h3><p class="n cn">Papers you add show on the PhD tab and can be graphed. Make a <b>read-only</b> key at <a href="https://www.zotero.org/settings/keys/new" target="_blank" rel="noopener">zotero.org/settings/keys</a> (tick “Allow library access”). Your user ID is the number shown on that page.</p>
  <div class="crow"><input id="c_zu" placeholder="User ID (a number)" value="${esc(c.zot?.uid||'')}" inputmode="numeric"><input id="c_zk" placeholder="API key" value="${esc(c.zot?.key||'')}" autocomplete="off" type="password"></div><div class="crow"><input id="c_zr" placeholder="Tag you use for read papers (optional)" value="${esc(c.zot?.read||'')}"><button type="button" class="ghost" data-czot>${c.zot?'Update':'Save'}</button></div><p class="n cn" id="c_zm">${LXerr.zot?esc(LXerr.zot):c.zot&&LX.zot?`Found ${LX.zot.length} papers from the last year.`:''}</p>`
  :'<p class="n cn">Spotify, Letterboxd and Zotero work on the website version of your map.</p>'}</details>`}
const setConn=patch=>{const s=setDoc();put({...s,conn:{...(s.conn||{}),...patch}})};
$('dFields').addEventListener('toggle',e=>{if(cur?.settings&&e.target.matches('[data-conn]'))cur.cOpen=e.target.open},true);
$('dFields').addEventListener('click',async e=>{if(!cur?.settings)return;let b;const m=id=>$(id)||{};
  if(b=e.target.closest('[data-copy]')){navigator.clipboard?.writeText(b.dataset.copy).then(()=>{b.textContent='Copied'},()=>{});return}
  if(e.target.closest('[data-cwx]')){const q=$('c_wx').value.trim();if(!q)return;m('c_wxm').textContent='Finding it…';
    try{const r=(await(await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name='+encodeURIComponent(q))).json()).results?.[0];if(!r){m('c_wxm').textContent='Couldn’t find that place. Try a bigger town nearby.';return}
      setConn({wx:{name:[r.name,r.admin1||r.country].filter(Boolean).join(', '),lat:+r.latitude.toFixed(3),lon:+r.longitude.toFixed(3)}});setTimeout(loadWx,50)}catch(err){m('c_wxm').textContent='Couldn’t look that up just now.'}return}
  if(e.target.closest('[data-clb]')){const u=$('c_lb').value.trim().replace(/^@/,'').replace(/^https?:\/\/letterboxd\.com\//,'').replace(/\/.*$/,'');setConn({lb:u||undefined});m('c_lbm').textContent=u?'Checking…':'';LXerr.lb='';setTimeout(loadLb,50);return}
  if(e.target.closest('[data-czot]')){const uid=$('c_zu').value.trim(),key=$('c_zk').value.trim(),read=$('c_zr').value.trim();setConn({zot:uid&&key?{uid,key,read}:undefined});m('c_zm').textContent=uid&&key?'Checking…':'';LXerr.zot='';setTimeout(loadZot,50);return}
  if(e.target.closest('[data-csp],[data-cspre]')){const re=!!e.target.closest('[data-cspre]'),id=re?'':$('c_spi').value.trim(),secret=re?'':$('c_sps').value.trim();if(!re&&(!id||!secret)){m('c_spm').textContent='Paste both the Client ID and the Client secret.';return}
    m('c_spm').textContent='Opening Spotify…';try{const r=await mapPhone.call('sp-setup',{id,secret,back:location.origin+location.pathname});location.href=r.url}catch(err){m('c_spm').textContent=err.message}return}
  if(e.target.closest('[data-cspoff]')){await mapPhone.call('sp-off').catch(()=>{});LX.sp=null;loadSp();return}
  if(e.target.closest('[data-cspforget]')){if(!confirm('Disconnect Spotify and delete the listening history saved on your map? This can’t be undone.'))return;await mapPhone.call('sp-forget').catch(()=>{});LX.sp=null;loadSp()}});