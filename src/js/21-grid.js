/* fit cards into gaps: a masonry grid. Each card spans as many 4px rows as its height;
   'stretch' cards grow down to the next card below them (or the bottom of the grid). */
const HU=4,natH={};
/* cards can be put in any column (1-4 on a laptop, 1-2 on a phone), leaving gaps where you want them */
const NCOL=()=>LAY()==='phone'?2:4,SPAN=(sz,n)=>sz==='s'?1:sz==='m'&&n>2?2:n;
function colOf(c,k){const sz=szOf(c,k),n=NCOL(),sp=SPAN(sz,n);if(sp>=n)return 0;const v=+c.col?.[k];if(v>=1)return Math.min(v,n-sp+1);return c.side?.[k]==='r'?n-sp+1:0}
const gcol=(c,k)=>{const v=colOf(c,k);return v?`grid-column:${v} / span ${SPAN(szOf(c,k),NCOL())};`:''};
function packGrid(g,U,nat){const its=[...g.children];if(!its.length)return;
  const hs=its.map(nat);its.forEach((it,i)=>{const v='span '+Math.max(1,Math.ceil(hs[i]/U));if(it.style.gridRowEnd!==v)it.style.gridRowEnd=v});
  const st=its.filter(i=>i.classList.contains('st'));if(!st.length)return;
  const R=its.map(i=>i.getBoundingClientRect()),gb=g.getBoundingClientRect().bottom;
  st.forEach(it=>{const r=R[its.indexOf(it)];let t=gb;its.forEach((o,j)=>{const q=R[j];if(o!==it&&q.left<r.right-2&&q.right>r.left+2&&q.top>=r.bottom-2)t=Math.min(t,q.top)});
    const v='span '+Math.max(1,Math.round((t-r.top)/U));if(it.style.gridRowEnd!==v)it.style.gridRowEnd=v})}
function measureHome(g){const its=[...g.children];for(const b of g.querySelectorAll(':scope>.hs>.hsmore'))b.remove();for(const e of g.querySelectorAll('[data-more].show'))e.classList.remove('show');
  for(const it of its){it.style.alignSelf='start';for(const c of it.children)c.style.height='auto'}
  const out=its.map(it=>it.offsetHeight);
  for(const it of its){it.style.alignSelf='';for(const c of it.children)c.style.height=''}
  its.forEach((it,i)=>natH[it.dataset.hs]=out[i]);natW=g.clientWidth;return out}
let packRO=null,packQ=0,natW=0;const stripOpen=new Set();
function stripBtns(g){for(const it of g.children){if(!it.classList.contains('w')){it.querySelector(':scope>.hsmore')?.remove();continue}const k=it.dataset.hs,op=stripOpen.has(k);it.classList.toggle('open',op);
  const c=it.firstElementChild,over=c&&c.scrollHeight>c.clientHeight+4;it.classList.toggle('fits',!op&&!over);let b=it.querySelector(':scope>.hsmore');
  if(op||over){if(!b){b=document.createElement('button');b.type='button';b.className='chip hsmore';b.dataset.strip=k;it.append(b)}b.textContent=op?'Show less':'Show more'}else b?.remove()}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-strip]');if(!b)return;const k=b.dataset.strip;stripOpen.has(k)?stripOpen.delete(k):stripOpen.add(k);const g=b.closest('.hgrid');stripBtns(g);packHome()});
/* a stretched card fills its extra room with more detail: hidden bits are shown in order while they still fit */
function reveal(it){const sec=it.firstElementChild;if(!sec||it.children.length>1)return;
  const c=[...it.querySelectorAll('[data-more]')].filter(e=>getComputedStyle(e).display==='none').map((e,i)=>({e,p:+e.dataset.more||1,i})).sort((a,b)=>a.p-b.p||a.i-b.i);
  let skip=null;for(const{e,p}of c){if(p===skip)continue;e.classList.add('show');if(sec.scrollHeight>sec.clientHeight+1){e.classList.remove('show');skip=p}}}
function packHome(){const g=document.querySelector('#view .hgrid');packRO?.disconnect();if(!g)return;
  const run=()=>{packQ=0;if(!g.isConnected)return;const nh=measureHome(g);if(g.classList.contains('pack'))packGrid(g,HU,it=>nh[[...g.children].indexOf(it)]);else for(const it of g.children)it.style.gridRowEnd='';for(const it of g.children)if(it.classList.contains('st'))reveal(it);stripBtns(g)};
  run();packRO=new ResizeObserver(()=>{if(!packQ)packQ=requestAnimationFrame(run)});
  for(const it of g.children)for(const c of it.children)packRO.observe(c);packRO.observe(g)}