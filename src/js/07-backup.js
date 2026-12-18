/* backup: export everything (items + photos) as one zip; restore on the website */
function photoIds(){const S=new Set(),walk=v=>{if(!v)return;if(typeof v==='string'){if(v.length>4&&!/\s/.test(v))S.add(v);return}if(Array.isArray(v))return v.forEach(walk);if(typeof v==='object')Object.values(v).forEach(walk)};
  for(const x of items){if(x.img)S.add(x.img);if(x.cover)S.add(x.cover);if(x.id==='settings'){if(x.bg)S.add(x.bg);if(x.bgP)S.add(x.bgP);walk(x.w?.frame);walk(x.w?.btns);for(const f of x.fontfiles||[])S.add(f.id);if(x.w?.status?.img)S.add(x.w.status.img)}}return[...S]}
async function exportBackup(){const msg=$('bkMsg');msg.textContent='Packing your map…';
  try{const Z=await loadJSZip(),z=new Z(),ids=photoIds();let n=0;
    for(const id of ids){try{const r=await fetch(blob(id));if(r.ok&&/image|font|octet|woff|ttf|otf/.test(r.headers.get('content-type')||'image')){z.file('photos/'+encodeURIComponent(id),await r.blob());n++}}catch(e){}msg.textContent=`Packing photos ${n}/${ids.length}…`}
    z.file('items.json',JSON.stringify({v:1,at:new Date().toISOString(),items:items.map(x=>({...clean(x),id:x.id}))}));
    const b=await z.generateAsync({type:'blob'}),name=`tommy-map-backup-${T()}.zip`,f=new File([b],name,{type:'application/zip'});
    const dl=window.SITE?null:await window.claude?.use?.('downloads').catch(()=>null);
    if(dl){try{await dl.save({filename:name,data:b})}catch(err){msg.textContent=err?.code==='declined'?'Backup not saved.':err?.code==='host_unavailable'?'This app cannot save files. Open the map in a browser or on a computer to download it.':'Could not save the backup here. Try in a browser or on a computer.';return}}
    else if(navigator.canShare?.({files:[f]})&&/iPhone|iPad|Android/.test(navigator.userAgent)){await navigator.share({files:[f]}).catch(()=>{})}
    else{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000)}
    msg.textContent=`Backup ready: ${items.length} things and ${n} photos.`}
  catch(e){msg.textContent='Could not make the backup. Try again, or try on a computer.'}}
async function importBackup(file){const msg=$('bkMsg'),bad=t=>{msg.textContent=t};msg.textContent='Reading '+(file.name||'backup')+'…';
  let j=null,photos=[];
  try{const head=new Uint8Array(await file.slice(0,4).arrayBuffer());
    if(head[0]===0x50&&head[1]===0x4b){
      const Z=await loadJSZip();let z;try{z=await Z.loadAsync(file)}catch(e){return bad('That zip could not be opened. It may not have finished downloading. Try saving the backup again.')}
      const names=Object.keys(z.files).filter(k=>!z.files[k].dir&&!/__MACOSX|\/\._/.test(k)),ij=names.find(k=>/(^|\/)items\.json$/.test(k));
      if(!ij)return bad(`That zip has no items.json inside (found: ${names.slice(0,4).join(', ')||'nothing'}). Choose the tommy-map-backup zip.`);
      j=JSON.parse(await z.file(ij).async('string'));const pre=ij.slice(0,-'items.json'.length)+'photos/';
      photos=names.filter(k=>k.startsWith(pre)).map(k=>({id:decodeURIComponent(k.slice(pre.length)),get:()=>z.file(k).async('blob')}))}
    else if(head[0]===0x7b){j=JSON.parse(await file.text())}
    else return bad(`“${file.name}” is not a map backup. Choose the tommy-map-backup zip (or the items.json inside it).`)}
  catch(e){return bad('Could not read that file: '+(e?.message||e))}
  if(!j||!Array.isArray(j.items))return bad('That file is not a map backup.');
  let n=0,fail=0;for(const p of photos){try{await assets.uploadAs(p.id,await p.get());n++}catch(e){fail++}msg.textContent=`Uploading photos ${n}/${photos.length}…`}
  const keep=j.partial||$('bkKeep')?.checked,inc=j.items.filter(x=>x&&x.id).map(norm);
  const st=inc.find(x=>x.id==='settings'),rest=inc.filter(x=>x.id!=='settings');
  if(st){if(keep){const pick=Object.fromEntries(Object.entries(st).filter(([k])=>/^phd/.test(k)||(j.partial&&(j.settingsKeys||[]).includes(k))));if(Object.keys(pick).length)rest.push({...setDoc(),...pick,id:'settings',sec:'settings'})}else rest.push(st)}
  putMany(rest);
  msg.textContent=`${keep?'Added or updated':'Restored'} ${rest.length} things and ${n} photos.${fail?` ${fail} photos did not upload; try restoring again later.`:''}${!photos.length&&!/\.zip$/i.test(file.name)?' (Photos come with the zip, not items.json alone.)':''}`}
document.addEventListener('click',e=>{if(e.target.id==='bkOut')exportBackup()});
document.addEventListener('change',e=>{if(e.target.id==='bkIn'&&e.target.files[0])importBackup(e.target.files[0])});


