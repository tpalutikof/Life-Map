/* ===== Strava import (free bulk export: zip, activities.csv, gpx) ===== */
const sacts=()=>by('sact').filter(a=>a.date).sort((a,b)=>a.date.localeCompare(b.date));
const isRun=a=>a.stype==='run',isRide=a=>a.stype==='ride';
function stypeOf(t){t=(t||'').toLowerCase();return /run/.test(t)?'run':/ride|cycl|bike/.test(t)?'ride':/walk/.test(t)?'walk':/hike/.test(t)?'hike':'other'}
function csvRows(txt){const rows=[];let r=[],f='',q=false;for(let i=0;i<txt.length;i++){const c=txt[i];
  if(q){if(c==='"'){if(txt[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
  else if(c==='"')q=true;else if(c===','){r.push(f);f=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&txt[i+1]==='\n')i++;r.push(f);rows.push(r);r=[];f=''}else f+=c}
  if(f||r.length){r.push(f);rows.push(r)}return rows}
const MO={jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11};
function stravaDate(s){s=(s||'').trim();let m=s.match(/^([A-Za-z]{3})\w* (\d{1,2}),? (\d{4}),? (\d{1,2}):(\d{2})(?::(\d{2}))? ?([AP]M)?/i);
  if(m){let hh=+m[4];if(m[7]){const pm=/p/i.test(m[7]);if(pm&&hh<12)hh+=12;if(!pm&&hh===12)hh=0}return new Date(Date.UTC(+m[3],MO[m[1].toLowerCase()],+m[2],hh,+m[5],+(m[6]||0)))}
  m=s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);if(m)return new Date(Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5]));const d=new Date(s);return isNaN(d)?null:d}
function parseActivitiesCsv(txt){const rows=csvRows(txt);if(rows.length<2)return[];const H=rows[0].map(h=>h.trim());
  const ix=n=>H.indexOf(n),all=n=>H.map((h,i)=>h===n?i:-1).filter(i=>i>=0);
  const di=all('Distance'),mt=all('Moving Time'),el=all('Elevation Gain'),et=all('Elapsed Time');
  const num=v=>{const n=parseFloat(String(v||'').replace(/,/g,''));return isFinite(n)?n:0};
  return rows.slice(1).filter(r=>r.length>3&&r[ix('Activity ID')]).map(r=>{const d=stravaDate(r[ix('Activity Date')]);if(!d)return null;
    let km=num(r[di[0]]);const m2=di[1]!=null?num(r[di[1]]):0;if(m2>0)km=m2/1000;
    const secs=num(r[mt[mt.length-1]])||num(r[mt[0]])||num(r[et[0]]);
    return{sid:r[ix('Activity ID')],date:ymd(d),title:r[ix('Activity Name')]||'Activity',type:r[ix('Activity Type')]||'',km:+km.toFixed(2),secs:Math.round(secs),elev:Math.round(num(r[el[el.length-1]])||num(r[el[0]])),gear:r[ix('Activity Gear')]||'',file:r[ix('Filename')]||''}}).filter(Boolean)}
function encPoly(pts){let out='',pl=0,pn=0;const enc=v=>{v=v<0?~(v<<1):v<<1;let s='';while(v>=0x20){s+=String.fromCharCode((0x20|(v&0x1f))+63);v>>=5}return s+String.fromCharCode(v+63)};
  for(const[la,lo]of pts){const a=Math.round(la*1e5),b=Math.round(lo*1e5);out+=enc(a-pl)+enc(b-pn);pl=a;pn=b}return out}
function decPoly(s){const pts=[];let i=0,la=0,lo=0;while(i<s.length){for(const k of[0,1]){let r=0,sh=0,b;do{b=s.charCodeAt(i++)-63;r|=(b&0x1f)<<sh;sh+=5}while(b>=0x20);const d=(r&1)?~(r>>1):(r>>1);if(k===0)la+=d;else lo+=d}pts.push([la/1e5,lo/1e5])}return pts}
function gpxPoints(txt){const pts=[];const re=/<trkpt[^>]*?lat="([-\d.]+)"[^>]*?lon="([-\d.]+)"|<trkpt[^>]*?lon="([-\d.]+)"[^>]*?lat="([-\d.]+)"/g;let m;while(m=re.exec(txt)){const la=+(m[1]??m[4]),lo=+(m[2]??m[3]);if(isFinite(la)&&isFinite(lo))pts.push([la,lo])}
  if(pts.length<2)return'';const step=Math.max(1,Math.floor(pts.length/160));const s=pts.filter((_,i)=>i%step===0);s.push(pts[pts.length-1]);return encPoly(s)}
function fitPoints(buf){const v=new DataView(buf),hs=v.getUint8(0),end=Math.min(buf.byteLength,hs+v.getUint32(4,true));let o=hs;const defs={},pts=[];const S=180/2147483648;
  while(o<end-1){const hd=v.getUint8(o++);
    if(hd&0x80){const lt=(hd>>5)&3,d=defs[lt];if(!d)break;o=readFit(v,o,d,pts,S);continue}
    const lt=hd&15;
    if(hd&0x40){o++;const le=v.getUint8(o++)===0,g=v.getUint16(o,le);o+=2;const n=v.getUint8(o++),f=[];for(let i=0;i<n;i++){f.push([v.getUint8(o),v.getUint8(o+1)]);o+=3}
      let dev=0;if(hd&0x20){const nd=v.getUint8(o++);for(let i=0;i<nd;i++){dev+=v.getUint8(o+1);o+=3}}defs[lt]={le,g,f,dev}}
    else{const d=defs[lt];if(!d)break;o=readFit(v,o,d,pts,S)}}
  return pts}
function readFit(v,o,d,pts,S){let la=null,lo=null;for(const[num,sz]of d.f){if(d.g===20&&(num===0||num===1)&&sz===4){const x=v.getInt32(o,d.le);if(x!==0x7FFFFFFF){if(num===0)la=x*S;else lo=x*S}}o+=sz}o+=d.dev;
  if(la!==null&&lo!==null&&Math.abs(la)<=90&&Math.abs(lo)<=180&&(la||lo))pts.push([la,lo]);return o}
function thinPoly(pts){if(pts.length<2)return'';const step=Math.max(1,Math.floor(pts.length/160));const s=pts.filter((_,i)=>i%step===0);s.push(pts[pts.length-1]);return encPoly(s)}
async function gunzipBuf(buf){const ds=new DecompressionStream('gzip');return await new Response(new Blob([buf]).stream().pipeThrough(ds)).arrayBuffer()}
async function routeFrom(name,getBuf,getText){try{
  if(/\.gpx$/i.test(name))return gpxPoints(await getText());
  if(/\.gpx\.gz$/i.test(name))return gpxPoints(new TextDecoder().decode(await gunzipBuf(await getBuf())));
  if(/\.fit$/i.test(name))return thinPoly(fitPoints(await getBuf()));
  if(/\.fit\.gz$/i.test(name))return thinPoly(fitPoints(await gunzipBuf(await getBuf())));
  }catch(e){}return''}
async function gunzipText(buf){const ds=new DecompressionStream('gzip');const st=new Blob([buf]).stream().pipeThrough(ds);return await new Response(st).text()}
function loadJSZip(){if(window.JSZip)return Promise.resolve(window.JSZip);
  const src=[...(window.SITE?['vendor/jszip.min.js']:[]),'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js','https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js'];
  const one=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=()=>window.JSZip?ok(window.JSZip):no(new Error('zip'));s.onerror=()=>{s.remove();no(new Error('zip'))};document.head.append(s)});
  return src.reduce((p,u)=>p.catch(()=>one(u)),Promise.reject()).catch(()=>{throw new Error('the zip reader could not load. Check your internet connection and try again.')})}
function openStravaImport(){cur={jar:true,simp:true};$('dTitle').textContent='Import activities';
  $('dFields').innerHTML=`<p style="margin:0 0 8px">Choose your Strava export <b>zip</b> or the <b>activities.csv</b> inside it. Only the activities list is read. Activities you already have are skipped.</p>
  <label for="simpBack">How far back</label><select id="simpBack"><option value="90">Last 3 months</option><option value="365" selected>Last year</option><option value="100000">Everything</option></select>
  <label class="ghost" style="display:inline-grid;place-items:center;margin-top:12px;cursor:pointer;font-weight:600">Choose file<input type="file" id="simpFile" accept=".zip,.csv,application/zip,text/csv" hidden></label>
  <p class="n" id="simpMsg" style="color:var(--mut);font-size:14px;margin-top:10px"></p>`;
  $('dDel').style.visibility='hidden';$('ov').classList.add('on');document.querySelector('#dlg button[type=submit]').textContent='Close';$('dCancel').style.display='none'}
$('dFields').addEventListener('change',async e=>{if(e.target.id!=='simpFile'||!cur?.simp)return;const f=e.target.files[0];if(!f)return;const say=t=>$('simpMsg').textContent=t;
  try{let txt='';
    if(/\.zip$/i.test(f.name)||/zip/.test(f.type)){say('Opening the zip… (big exports can take a moment)');const JSZip=await loadJSZip();const zip=await JSZip.loadAsync(f);const n=Object.keys(zip.files).find(k=>/(^|\/)activities\.csv$/i.test(k));if(!n){say('Couldn\u2019t find activities.csv in that zip.');return}txt=await zip.file(n).async('string')}
    else if(/\.csv$/i.test(f.name))txt=await f.text();
    else{say('Choose the Strava zip or activities.csv.');return}
    const acts=parseActivitiesCsv(txt);if(!acts.length){say('That doesn’t look like Strava’s activities.csv.');return}
    const since=add(T(),-(+$('simpBack').value)),have=new Set(by('sact').map(a=>a.sid));
    const out=acts.filter(a=>a.date>=since&&!have.has(a.sid)).map(a=>{const it={id:'sa-'+a.sid,sec:'sact',sid:a.sid,date:a.date,title:a.title,stype:stypeOf(a.type),km:a.km,secs:a.secs,elev:a.elev};if(a.gear)it.gear=a.gear;return it});
    if(!out.length){say(`Found ${acts.length} activities, nothing new to add.`);return}
    putMany(out);say(`Added ${out.length} activit${out.length===1?'y':'ies'}.`)
  }catch(err){say('That file couldn’t be read.')}});
function putMany(list){const now=Date.now();for(const it of list){it.ts=now;const i=items.findIndex(x=>x.id===it.id);if(i<0)items.push(it);else items[i]=it;if(mode==='db')pend[it.id]={op:'set',data:clean(it),at:now}}
  if(mode==='db'){savePend();flush()}else saveLocal();render()}
document.addEventListener('click',e=>{if(e.target.closest('[data-simport]'))openStravaImport()});

/* stats */
const fmtT=s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?`${h}:${pad(m)}:${pad(x)}`:`${m}:${pad(x)}`};
function bestEffort(L,km,lo,hi){let b=null;for(const a of L)if(isRun(a)&&a.km>=lo&&a.km<=hi&&a.secs>0){const t=a.secs/a.km*km;if(!b||t<b.t)b={t,a}}return b}
function stravaSection(){
  const A=sacts();
  const head=`<div class="hd"><h2>Runs &amp; rides</h2><button class="chip pri" data-simport>Import activities</button></div>`;
  if(!A.length)return `<section class="strv">${head}<p class="empty">Import activities.csv from your Strava export to see your 5k and 10k bests, weekly distance and bike mileage.</p></section>`;
  const mon=weekOf(T()),wk=A.filter(a=>a.date>=mon),tot=A.reduce((s,a)=>s+(+a.km||0),0),elev=A.reduce((s,a)=>s+(+a.elev||0),0);
  const r90=A.filter(a=>a.date>=add(T(),-90));
  const b5=bestEffort(A,5,4.8,7),b10=bestEffort(A,10,9.5,13),n5=bestEffort(r90,5,4.8,7),n10=bestEffort(r90,10,9.5,13),b15=bestEffort(A,12,11.5,13.5),n15=bestEffort(r90,12,11.5,13.5),bhm=bestEffort(A,21.0975,20.6,24),nhm=bestEffort(r90,21.0975,20.6,24),lr=A.filter(isRun).sort((a,b)=>b.km-a.km)[0];
  let bars='';const W12=[];for(let i=11;i>=0;i--){const a=add(mon,-7*i),b=add(a,6),L=A.filter(x=>x.date>=a&&x.date<=b);W12.push({a,run:L.filter(isRun).reduce((s,x)=>s+x.km,0),ride:L.filter(isRide).reduce((s,x)=>s+x.km,0)})}
  const mx=Math.max(10,...W12.map(w=>w.run+w.ride));
  bars=W12.map((w,i)=>`<div class="wb" title="Week of ${nice(w.a)}: ${w.run.toFixed(1)} km run, ${w.ride.toFixed(1)} km ride"><span>${Math.round(w.run+w.ride)||''}</span><i style="height:${w.ride/mx*100}%;background:var(--blu);border-radius:0"></i><i style="height:${w.run/mx*100}%;background:var(--acc);border-radius:4px 4px 0 0"></i><small>${i%3?'':pd(w.a).getDate()+' '+MON[pd(w.a).getMonth()]}</small></div>`).join('');
  const pk=(b,km)=>b?` · ${fmtT(b.t/km)}/km`:'';const KM={'5k':5,'10k':10,'12k':12,'Half':21.0975};
  const bestRow=(lab,now,all)=>`<div class="bst5"><span>${lab}</span><b>${now?fmtT(now.t):'—'}</b><small>last 3 months${pk(now,KM[lab])}</small><b class="mut">${all?fmtT(all.t):'—'}</b><small>all-time${pk(all,KM[lab])}${all?` · ${nice(all.a.date)}`:''}</small></div>`;
  return `<section class="strv">${head}
  <div class="tstats"><div><b>${wk.filter(isRun).reduce((s,a)=>s+a.km,0).toFixed(1)}</b>km run this week</div><div><b>${wk.filter(isRide).reduce((s,a)=>s+a.km,0).toFixed(1)}</b>km ridden this week</div><div><b>${(tot/95).toFixed(1)}×</b>Cambridge to London</div><div><b>${(elev/1085).toFixed(1)}</b>Snowdons climbed</div><div><b>${(()=>{const R9=r90.filter(a=>isRun(a)&&a.km>0&&a.secs>0),k=R9.reduce((s,a)=>s+a.km,0);return k?fmtT(R9.reduce((s,a)=>s+a.secs,0)/k):'—'})()}</b>avg pace /km (3 months)</div></div>
  <div class="two"><div><h3 class="sh3">Getting back into it</h3>${bestRow('5k',n5,b5)}${bestRow('10k',n10,b10)}${bestRow('12k',n15,b15)}${bestRow('Half',nhm,bhm)}${lr?`<p style="margin:8px 0 0;font-size:15px">Longest run: <b>${lr.km} km</b> · ${nice(lr.date)}</p>`:''}<p class="n" style="color:var(--mut);font-size:13px;margin:4px 0 10px">Estimated from your average pace on runs of about that length.</p></div>
  <div><h3 class="sh3">Weekly distance <span class="lgd"><i style="background:var(--acc)"></i>run <i style="background:var(--blu)"></i>ride</span></h3><div class="wbars sbars">${bars}</div></div></div>
  <h3 class="sh3" style="margin-top:18px">Running pace <span class="lgd">min/km per run, last 6 months · higher is faster</span></h3><div class="fig pacefig"><svg id="pacech" role="img" aria-label="Running pace per run"></svg></div>
  <h3 class="sh3" style="margin-top:18px">Recent</h3>${A.slice(-5).reverse().map(a=>`<div class="ag" style="--c:${isRun(a)?'var(--acc)':'var(--blu)'}"><span class="tm">${pd(a.date).getDate()} ${MON[pd(a.date).getMonth()]}</span><div><div class="tt">${esc(a.title)}</div><div class="n">${a.km} km · ${fmtT(a.secs)}${isRun(a)&&a.km?` · ${fmtT(a.secs/a.km)}/km`:''}${a.elev?` · ${a.elev} m up`:''}</div></div><span></span></div>`).join('')}</section>`}
let hmArea='home';
document.addEventListener('click',e=>{const b=e.target.closest('[data-hm]');if(!b)return;hmArea=b.dataset.hm;render()});
function drawHeat(c0,area){const c=c0||$('heat');if(!c)return;const hmA=area||hmArea;const W=c.clientWidth,H=c.clientHeight;if(!W)return;const dpr=Math.min(2,devicePixelRatio||1);c.width=W*dpr;c.height=H*dpr;const g=c.getContext('2d');g.scale(dpr,dpr);g.fillStyle='#0b0c12';g.fillRect(0,0,W,H);
  const R=by('sact').filter(a=>a.poly).map(a=>({a,p:decPoly(a.poly)})).filter(r=>r.p.length>1);
  if(!R.length){g.fillStyle='#8a8fa0';g.font='14px Barlow,sans-serif';g.textAlign='center';g.fillText('Routes appear here after importing the full zip',W/2,H/2);return}
  const mx=lo=>lo*Math.PI/180,my=la=>Math.log(Math.tan(Math.PI/4+la*Math.PI/360));
  let use=R;if(hmA==='home'){const st=R.map(r=>r.p[0]).sort((x,y)=>x[0]-y[0]),ml=st[st.length>>1][0],so=R.map(r=>r.p[0][1]).sort((x,y)=>x-y),mo=so[so.length>>1];use=R.filter(r=>Math.abs(r.p[0][0]-ml)<0.25&&Math.abs(r.p[0][1]-mo)<0.4);if(!use.length)use=R}
  const xs=[],ys=[];for(const r of use)for(const[la,lo]of r.p){xs.push(mx(lo));ys.push(my(la))}
  xs.sort((a,b)=>a-b);ys.sort((a,b)=>a-b);const q=(a,f)=>a[Math.min(a.length-1,Math.max(0,Math.round(f*(a.length-1))))];
  const f0=hmA==='home'?.02:0,x0=q(xs,f0),x1=q(xs,1-f0),y0=q(ys,f0),y1=q(ys,1-f0),pad=14,s=Math.min((W-2*pad)/Math.max(1e-9,x1-x0),(H-2*pad)/Math.max(1e-9,y1-y0));
  const ox=(W-(x1-x0)*s)/2,oy=(H-(y1-y0)*s)/2;
  g.globalCompositeOperation='lighter';g.lineJoin=g.lineCap='round';
  for(const[w,a]of[[5,.05],[1.6,.35]])for(const r of use){g.strokeStyle=isRun(r.a)?`rgba(255,120,50,${a})`:`rgba(80,170,255,${a})`;g.lineWidth=w;g.beginPath();r.p.forEach(([la,lo],i)=>{const X=ox+(mx(lo)-x0)*s,Y=oy+(y1-my(la))*s;i?g.lineTo(X,Y):g.moveTo(X,Y)});g.stroke()}
  g.globalCompositeOperation='source-over'}
const roH=new ResizeObserver(()=>{if(view==='training')drawHeat();if(view==='home'){const w=$('heatw');if(w)drawHeat(w,'home')}});roH.observe($('view'));
/* garage mileage */
function bikeKm(b){const key=(b.stravaGear||b.title||'').trim().toLowerCase();if(!key)return{km:0,since:0};
  const rides=by('sact').filter(a=>isRide(a)&&a.gear&&a.gear.trim().toLowerCase()===key);
  const lastChain=by('bjob').filter(j=>j.bike===b.id&&j.done&&/chain/i.test(j.title)).map(j=>j.doneAt||'').sort().pop()||'';
  return{km:rides.reduce((s,a)=>s+(+a.km||0),0),since:rides.filter(a=>a.date>lastChain).reduce((s,a)=>s+(+a.km||0),0),n:rides.length}}

function drawPace(){const s=$('pacech');if(!s)return;const W=s.clientWidth,H=s.clientHeight;if(!W)return;
  const R6=sacts().filter(a=>isRun(a)&&a.km>=1&&a.secs>0&&a.date>=add(T(),-182)).map(a=>({d:a.date,p:a.secs/a.km,a}));
  if(R6.length<2){s.innerHTML=`<text x="${W/2}" y="${H/2}" text-anchor="middle" class="ax">Import a few runs to see your pace trend</text>`;return}
  const ml=46,mr=14,mt=12,mb=26,ps=R6.map(x=>x.p);let lo=Math.min(...ps),hi=Math.max(...ps);const pd_=(hi-lo)*.12||30;lo-=pd_;hi+=pd_;
  const t0=+pd(add(T(),-182)),t1=+today(),X=d=>ml+(W-ml-mr)*(+pd(d)-t0)/(t1-t0),Y=p=>mt+(H-mt-mb)*(p-lo)/(hi-lo);
  let g='';for(let i=0;i<=3;i++){const p=lo+(hi-lo)*i/3,y=Y(p);g+=`<line x1="${ml}" x2="${W-mr}" y1="${y}" y2="${y}" stroke="var(--line)"/><text x="${ml-6}" y="${y+4}" text-anchor="end" class="ax">${fmtT(p)}</text>`}
  const avg=R6.map((x,i)=>{const w=R6.slice(Math.max(0,i-4),i+1);return{d:x.d,p:w.reduce((s,y)=>s+y.p*y.a.km,0)/w.reduce((s,y)=>s+y.a.km,0)}});
  g+=`<path d="${avg.map((x,i)=>(i?'L':'M')+X(x.d).toFixed(1)+' '+Y(x.p).toFixed(1)).join(' ')}" fill="none" stroke="var(--acc)" stroke-width="3" stroke-linejoin="round"/>`;
  g+=R6.map(x=>`<circle cx="${X(x.d).toFixed(1)}" cy="${Y(x.p).toFixed(1)}" r="${Math.min(8,3+x.a.km/4).toFixed(1)}" fill="var(--acc)" fill-opacity=".35" stroke="var(--acc)"><title>${nice(x.d)}: ${x.a.km} km at ${fmtT(x.p)}/km</title></circle>`).join('');
  for(let i=0;i<6;i++){const d=add(T(),-182+i*31);g+=`<text x="${X(d)}" y="${H-6}" class="ax" text-anchor="middle">${MON[pd(d).getMonth()]}</text>`}
  s.innerHTML=g}
const roP=new ResizeObserver(()=>{if(view==='training')drawPace()});roP.observe($('view'));