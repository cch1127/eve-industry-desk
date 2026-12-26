// Item search boxes.

/* ---------- search ---------- */
function searchBox(inp,box,source,onPick){
  const go=()=>{const t=inp.value.trim().toLowerCase();if(t.length<2){box.style.display='none';return}
    const hits=[];for(const [id,n,tag] of source()){const l=n.toLowerCase(),i=l.indexOf(t);if(i>=0)hits.push([i===0?0:1,n.length,id,n,tag]);}
    hits.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    box.innerHTML=hits.slice(0,14).map(h=>'<button data-id="'+h[2]+'">'+esc(h[3])+(h[4]?'<small>'+esc(h[4])+'</small>':'')+'</button>').join('')||'<p class="dim" style="padding:8px 10px;margin:0">No match</p>';
    box.style.display='block'};
  inp.addEventListener('input',go);
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'){const b=box.querySelector('button');if(b)b.click()}if(e.key==='Escape')box.style.display='none'});
  box.addEventListener('click',e=>{const b=e.target.closest('button');if(b){box.style.display='none';onPick(+b.dataset.id)}});
  document.addEventListener('click',e=>{if(!box.contains(e.target)&&e.target!==inp)box.style.display='none'});
}
let prodList=null,allList=null;
const prodSource=()=>prodList||(prodList=[...S.products].filter(([id])=>S.names[id]).map(([id,b])=>[id,S.names[id],b.act===11?'reaction':'']));
const allSource=()=>allList||(allList=Object.entries(S.names).filter(([,n])=>n&&!/ Blueprint$| Reaction Formula$/.test(n)).map(([id,n])=>[+id,n,'']));
