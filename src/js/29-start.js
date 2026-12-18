/* routing */
const VIEWS=['home','calendar','people','hangouts','hobbies','training','cooking','garage','phd','skills','ach','weeks','lists'];
function route(){let h=location.hash.slice(1);{const m=h.match(/spotify=(\w+)/);if(m){h='home';history.replaceState(null,'','#home');setTimeout(()=>toast({ok:'Spotify connected. Your music will show up in a moment.',cancelled:'Spotify wasn’t connected.',expired:'That Spotify sign-in had expired. Try Connect again.'}[m[1]]||'Spotify didn’t connect. Check the Redirect URI in your Spotify app matches exactly, then try again.',m[1]!=='ok'),600);if(m[1]==='ok')setTimeout(loadSp,1500)}}if(h==='hangouts'){history.replaceState(null,'','#people');h='people';setTimeout(()=>document.querySelector('.hgw')?.scrollIntoView({behavior:'smooth',block:'start'}),150)}view=VIEWS.includes(h)?h:'home';render();if(cur?.arr)requestAnimationFrame(()=>{if(cur?.arr){packHome();drawArrange()}});if(view!=='home')window.scrollTo({top:0})}
addEventListener('hashchange',route);

/* start */
{const t=today();calM=new Date(t.getFullYear(),t.getMonth(),1);selDay=T()}
const norm=x=>x.sec==='ahead'?{...x,sec:'event',look:true}:x;
function goLocal(){if(mode!=='wait')return;mode='local';try{items=(JSON.parse(localStorage.getItem(LS))||[]).map(norm)}catch(e){items=[]}render();status('Saved in this browser only for now.')}
const timer=setTimeout(goLocal,window.SITE?864e5:10000);
route();
(async()=>{
  try{db=await window.claude?.use?.('db')}catch(e){db=null}
  if(!db){clearTimeout(timer);goLocal();return}
  db.collection('items').onSnapshot(snap=>{
    clearTimeout(timer);
    if(mode==='local'&&items.some(x=>x.ts))return;
    mode='db';items=overlay(snap.docs.map(d=>norm({...d.data(),id:d.id})));render();flush();
    status(items.length?'Everything here is saved to your map. Click any name or title to edit it.':'Your map is empty. Add the first thing above.');
  },()=>{clearTimeout(timer);goLocal()});
})();
}