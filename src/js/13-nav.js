/* navigation: six sections, some with sub-tabs */
const NAV=[
 ['home','Home',['home'],'<path d="M3 11 12 3l9 8v10h-6v-6H9v6H3z"/>'],
 ['calendar','Calendar',['calendar'],'<path d="M4 5h16v16H4zM4 10h16M9 3v4M15 3v4" fill="none" stroke="currentColor" stroke-width="2"/>'],
 ['people','Social',['people'],'<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-4 3-6.5 7-6.5s7 2.5 7 6.5z"/><circle cx="17" cy="9" r="2.6"/><path d="M17 13.4c3 0 5 2 5 5.6h-4.5c0-2.4-.6-4.2-2-5.5z"/>'],
 ['act','Activities',['hobbies','training','cooking','garage'],'<path d="M13 2 5 13h5l-1 9 8-11h-5l1-9z"/>'],
 ['phd','PhD',['phd'],'<path d="M12 3 1 8.5 12 14l9-4.5V16h2V8.5zM5.5 12.3V16c1.8 2 4 3 6.5 3s4.7-1 6.5-3v-3.7L12 15.5z"/>'],
 ['me','Progress',['skills','ach','weeks','lists'],'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>']];
const SUBN0={};const SUBN={people:'People',hangouts:'Hangouts',hobbies:'Hobbies',training:'Training',cooking:'Cooking',garage:'Garage',skills:'Skills',ach:'Diary',weeks:'Weeks',lists:'Lists'};
const lastSub={};
function navHtml(){return NAV.map(([k,l,vs,ic])=>{const on=vs.includes(view),to=on?view:(lastSub[k]||vs[0]);return `<a href="#${to}" ${on?'aria-current="page"':''}><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ic}</svg>${l}</a>`}).join('')}
function subTabs(){const g=NAV.find(n=>n[2].includes(view));if(!g||g[2].length<2)return '';lastSub[g[0]]=view;return `<nav class="subt" aria-label="${g[1]}">${g[2].map(v=>`<a href="#${v}" ${v===view?'aria-current="page"':''}>${SUBN[v]}</a>`).join('')}</nav>`}

let homeList='todo';try{const s=localStorage.getItem('tlm-hl');if(s)homeList=s}catch(e){}
document.addEventListener('click',e=>{const b=e.target.closest('[data-hl]');if(!b)return;homeList=b.dataset.hl;try{localStorage.setItem('tlm-hl',homeList)}catch(e){}render()});
document.addEventListener('submit',e=>{const f=e.target.closest('[data-hqa]');if(!f)return;e.preventDefault();const v=f.t.value.trim();if(!v)return;const s=f.dataset.hqa;put({id:uid(),sec:s,title:v});setTimeout(()=>document.querySelector(`[data-hqa="${s}"] input`)?.focus(),0)});