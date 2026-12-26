// Quick search (Ctrl+K) and page shortcuts (Ctrl+1 to 9).

/* ---------- quick search (Ctrl+K) and page shortcuts (Ctrl+1..9) ---------- */
const SHORTCUTS=['tabHome','tabTimeline','tabBuild','tabScan','tabHubs','tabOrders','tabIncome','tabAcct','tabSettings'];
let QS={i:0,rows:[]};
function qsOpen(){$('qs').hidden=false;$('qsIn').value='';qsRun();setTimeout(()=>$('qsIn').focus(),0)}
function qsClose(){$('qs').hidden=true}
function qsRun(){
  const q=$('qsIn').value.trim().toLowerCase(),rows=[];
  for(const b of document.querySelectorAll('#rail .grp button'))if(!q||b.title.toLowerCase().includes(q))rows.push({k:'page',id:b.id,n:b.title});
  if(q.length>=2){for(const c of PI.chars)if(c.name.toLowerCase().includes(q))rows.push({k:'pilot',id:c.id,n:c.name});
    let n=0;const starts=[],has=[];for(const id in S.names){const nm=S.names[id];if(!nm||!S.pub?.[id])continue;const l=nm.toLowerCase();if(l.startsWith(q))starts.push(+id);else if(l.includes(q))has.push(+id);if(starts.length>40)break}
    for(const id of [...starts.sort((a,b)=>S.names[a].length-S.names[b].length),...has].slice(0,12))rows.push({k:'item',id,n:S.names[id],build:S.products?.has(id)})}
  QS={i:0,rows:rows.slice(0,20)};qsDraw();
}
function qsDraw(){
  $('qsList').innerHTML=QS.rows.length?QS.rows.map((r,i)=>'<div class="qsr'+(i===QS.i?' on':'')+'" data-qi="'+i+'"><span class="qk">'+(r.k==='page'?'Page':r.k==='pilot'?'Pilot':'Item')+'</span><span class="qn">'+esc(r.n)+'</span>'+(r.k==='item'?'<span class="qa"><button class="ghost" data-qa="prices">Prices</button>'+(r.build?'<button class="ghost" data-qa="build">Build</button>':'')+'</span>':'')+'</div>').join(''):'<p class="dim" style="padding:10px 14px;margin:0">Nothing found.</p>';
  const on=$('qsList').querySelector('.on');if(on)on.scrollIntoView({block:'nearest'});
}
function qsGo(r,act){
  if(!r)return;qsClose();
  if(r.k==='page')$(r.id).click();
  else if(r.k==='pilot'){$('tabAcct').click()}
  else if(act==='build'||(!act&&false)){$('tabBuild').click();selectProduct(r.id)}
  else{$('tabHubs').click();showHub(r.id)}
}
function bindQuick(){
  $('qsIn').oninput=qsRun;
  $('qsIn').onkeydown=e=>{if(e.key==='ArrowDown'){e.preventDefault();QS.i=Math.min(QS.rows.length-1,QS.i+1);qsDraw()}else if(e.key==='ArrowUp'){e.preventDefault();QS.i=Math.max(0,QS.i-1);qsDraw()}
    else if(e.key==='Enter'){e.preventDefault();const r=QS.rows[QS.i];qsGo(r,e.shiftKey&&r?.build?'build':null)}else if(e.key==='Escape')qsClose()};
  $('qsList').addEventListener('click',e=>{const row=e.target.closest('[data-qi]');if(!row)return;const a=e.target.closest('[data-qa]');qsGo(QS.rows[+row.dataset.qi],a?.dataset.qa||null)});
  $('qs').addEventListener('mousedown',e=>{if(e.target.id==='qs')qsClose()});
  $('qsBtn').onclick=qsOpen;
  window.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&!e.altKey&&e.key.toLowerCase()==='k'){e.preventDefault();$('qs').hidden?qsOpen():qsClose();return}
    if(e.key==='Escape'&&!$('qs').hidden){qsClose();return}
    if(e.ctrlKey&&!e.altKey&&!e.shiftKey&&/^[1-9]$/.test(e.key)){const id=SHORTCUTS[+e.key-1];if(id&&$(id)){e.preventDefault();$(id).click()}}});
}
