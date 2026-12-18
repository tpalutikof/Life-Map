/* imported calendars (iCloud / Outlook links, read through the map's Supabase function) */
const normT=t=>(t||'').toLowerCase().replace(/[^a-z0-9]+/g,'');
function sameThing(a,b){const x=normT(a),y=normT(b);return !!x&&!!y&&(x===y||(Math.min(x.length,y.length)>=4&&(x.includes(y)||y.includes(x))))}
let extEv=[],extFeeds=[],extAt=0,extErr={};
try{const c=JSON.parse(localStorage.getItem('tlm-ext')||'null');if(c){extEv=c.ev||[];extFeeds=c.feeds||[];extAt=c.at||0}}catch(e){}
async function loadExt(force){if(!window.mapPhone||!window.SB)return;if(!force&&Date.now()-extAt<15*60e3)return;
  try{const {data:f}=await SB.from('cal_feeds').select('id,name,url,color,home').order('created_at');extFeeds=f||[];
    if(!extFeeds.length){extEv=[]}else{const r=await mapPhone.ext();extEv=r.events||[];extErr=Object.fromEntries((r.feeds||[]).filter(x=>!x.ok).map(x=>[x.id,x.err]))}
    extAt=Date.now();try{localStorage.setItem('tlm-ext',JSON.stringify({ev:extEv,feeds:extFeeds.map(({url,...x})=>x),at:extAt}))}catch(e){}
    if(['home','calendar'].includes(view))render();drawFeeds()}catch(e){}}
onReady(()=>loadExt(true));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)loadExt()});
const FCOL=['#6db3ec','#b58fd8','#6cc27b','#e6ae4a','#f07aa8'];
function feedsHtml(){return `<details class="grp"><summary>Your calendars on the map</summary><p class="n" style="color:var(--mut);font-size:14px;margin:0 0 6px">Show events from your iPhone (iCloud), Outlook or Google calendars on the map. Read-only: change them in your calendar app. Plans that are in both only show once.</p>
  <div id="feedList"></div>
  <div class="feedadd"><input id="fdName" maxlength="40" placeholder="Name, e.g. Uni Outlook" aria-label="Calendar name"><input id="fdUrl" placeholder="Paste the calendar link (webcal:// or https://…)" aria-label="Calendar link"><button type="button" class="ghost" id="fdAdd">Add</button></div>
  <details class="fdhelp"><summary>How to get the link</summary>
  <p><b>iPhone (iCloud) calendar:</b> open Calendar, tap <i>Calendars</i>, tap ⓘ next to the calendar, turn on <i>Public Calendar</i>, then <i>Share Link… → Copy</i>.</p>
  <p><b>Outlook (personal or uni):</b> on outlook.com or Outlook on the web, open Settings → Calendar → Shared calendars → Publish a calendar. Pick the calendar and <i>Can view all details</i>, press Publish, then copy the <i>ICS</i> link. Some universities switch this off; if there's no Publish option, that's why.</p>
  <p><b>Google:</b> on calendar.google.com, Settings → the calendar → <i>Secret address in iCal format</i>.</p>
  <p>Treat these links like a password: anyone with one can read that calendar.</p></details>
  <p class="n" id="fdMsg" style="color:var(--mut);font-size:14px;margin:4px 0 0"></p></details>`}
function drawFeeds(){const L=$('feedList');if(!L)return;
  L.innerHTML=extFeeds.length?extFeeds.map(f=>{const n=extEv.filter(e=>e.fid===f.id).length,err=extErr[f.id];return `<div class="feedrow"><i style="background:${esc(f.color||'var(--mut)')}"></i><div><b>${esc(f.name)}</b><small>${err?'Couldn’t read it: '+esc(err):n+' events in the next few months'}</small></div><label class="fdhome"><input type="checkbox" data-fdhome="${esc(f.id)}" ${f.home===false?'':'checked'}> Home</label><button type="button" class="chip" data-fdrm="${esc(f.id)}">Remove</button></div>`}).join(''):'<p class="n" style="font-size:14px;margin:0">None yet.</p>'}
document.addEventListener('click',async e=>{const t=e.target;if(!window.SB)return;const m=$('fdMsg');
  if(t.id==='fdAdd'){const name=$('fdName').value.trim()||'My calendar',url=$('fdUrl').value.trim();
    if(!/^(webcal|https?):\/\//i.test(url)){m.textContent='That doesn’t look like a calendar link. It should start with webcal:// or https://';return}
    t.disabled=true;m.textContent='Adding…';const {error}=await SB.from('cal_feeds').insert({name,url:url.replace(/^webcal:/i,'https:'),color:FCOL[extFeeds.length%FCOL.length]});t.disabled=false;
    if(error){m.textContent='Couldn’t save it ('+error.message+'). Has the calendar setup been run in Supabase?';return}
    $('fdName').value=$('fdUrl').value='';m.textContent='Reading your calendar…';await loadExt(true);m.textContent=extFeeds.some(f=>extErr[f.id])?'Saved, but one calendar couldn’t be read. Check its link.':'Added. Its events now show on your calendar.'}
  const rm=t.closest?.('[data-fdrm]');if(rm){if(!confirm('Stop showing this calendar on the map?'))return;await SB.from('cal_feeds').delete().eq('id',rm.dataset.fdrm);await loadExt(true)}});
document.addEventListener('change',async e=>{const t=e.target;if(t.dataset?.fdhome&&window.SB){await SB.from('cal_feeds').update({home:t.checked}).eq('id',t.dataset.fdhome);await loadExt(true)}
  if(t.id==='calDue'){put({...setDoc(),caldue:t.checked?undefined:false})}});
$('dFields').addEventListener('input',e=>{if(e.target.id!=='f_date')return;const L=document.querySelector('[data-needdate]');if(L)L.hidden=!e.target.value});
/* phone: notifications and calendar feed (website only) */
function phoneHtml(){const P=window.mapPhone,needInstall=P.ios()&&!P.installed();
  return `<details class="grp"><summary>Notifications</summary><p class="n" id="pnMsg" style="color:var(--mut);font-size:14px;margin:0 0 6px">${needInstall?'On iPhone, notifications only work from the Home Screen app. In Safari tap Share, then Add to Home Screen, open the map from there and come back here.':'Hangout replies and suggestions, the day before and morning of each plan, an hour before timed plans, and deadlines 3 days before and on the day.'}</p>
  ${needInstall?'':`<div class="bkrow"><button type="button" class="ghost" id="pnOn">Turn on</button><button type="button" class="ghost" id="pnTest" hidden>Send a test</button><button type="button" class="ghost" id="pnOff" hidden>Turn off here</button></div>`}
  </details><details class="grp"><summary>Map on your phone's calendar</summary><p class="n" style="color:var(--mut);font-size:14px;margin:0 0 6px">Your plans and deadlines show up in your phone's calendar and keep themselves up to date. Anyone with the link could see your plans, so keep it to yourself.</p>
  <div class="bkrow"><button type="button" class="ghost" id="calApple">iPhone / Mac calendar</button><button type="button" class="ghost" id="calGoogle">Google Calendar</button><button type="button" class="ghost" id="calCopy">Copy link</button></div>
  <button type="button" class="ghost" id="calNew" style="margin-top:6px">Make a new link</button><p class="n" id="calMsg" style="color:var(--mut);font-size:14px;margin:4px 0 0"></p>
  <label class="ezt" style="margin-top:8px;width:max-content;max-width:100%"><input type="checkbox" id="calDue" ${setDoc().caldue===false?'':'checked'}> Include to-dos and PhD actions with a date</label><p class="n" style="color:var(--mut);font-size:14px;margin:4px 0 0">Plans already in your phone's calendar are left out automatically. To keep a single plan, to-do or PhD action off it, open it and tick <i>Leave off my phone calendar</i>.</p>
  </details>${feedsHtml()}`}
async function phoneState(){const P=window.mapPhone,on=$('pnOn');if(!on)return;const st=await P.state().catch(()=>'off'),m=$('pnMsg');
  on.hidden=st==='on'||st==='unsupported'||st==='denied';$('pnTest').hidden=$('pnOff').hidden=st!=='on';
  if(st==='on')m.textContent='On for this device. Hangout replies, upcoming plans and deadlines will arrive here.';
  if(st==='denied')m.textContent='Notifications are blocked for this app. Turn them on in your phone’s Settings → Notifications, then come back.';
  if(st==='unsupported')m.textContent='This browser can’t receive notifications. On iPhone, open the map from your Home Screen.'}
document.addEventListener('click',async e=>{const id=e.target.id,P=window.mapPhone;if(!P||!['pnOn','pnTest','pnOff','calApple','calGoogle','calCopy','calNew'].includes(id))return;
  const m=$('pnMsg'),cm=$('calMsg');
  try{
    if(id==='pnOn'){m.textContent='Asking…';await P.enable();await phoneState();try{await P.test()}catch(err){}}
    if(id==='pnTest'){m.textContent='Sending…';const n=await P.test();m.textContent=n?'Sent. It should pop up in a few seconds.':'Nothing was sent. Try turning notifications off and on again.'}
    if(id==='pnOff'){await P.disable();await phoneState();m.textContent='Off for this device.'}
    if(id.startsWith('cal')){cm.textContent='Getting your link…';const url=await P.calLink(id==='calNew'),web=url.replace(/^https:/,'webcal:');cm.textContent='';
      if(id==='calApple')location.href=web;
      if(id==='calGoogle')window.open('https://calendar.google.com/calendar/r?cid='+encodeURIComponent(web),'_blank','noopener');
      if(id==='calCopy'){try{await navigator.clipboard.writeText(url);cm.textContent='Link copied. In your calendar app, add a subscribed calendar and paste it.'}catch(err){cm.textContent=url}}
      if(id==='calNew')cm.textContent='New link made. The old one has stopped working, so re-add the calendar on your devices.'}
  }catch(err){const t=String(err?.message||err);
    if(id.startsWith('pn'))m.textContent=t==='denied'?'You said no to notifications. To change that, go to your phone’s Settings → Notifications → Map.':t==='dismissed'?'No problem. Tap Turn on whenever you like.':'That didn’t work ('+t+'). If you’ve just set this up, check the Supabase steps were all done.';
    else cm.textContent='Couldn’t get your calendar link ('+t+'). Check the Supabase setup was run.'}});
