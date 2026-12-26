// Finding a build system and its cost index.

/* ---------- find a build system ---------- */
const secClass=s=>{const r=Math.round(s*10)/10;return r>=0.5?'hs':r>0?'ls':'ns'};
const secColor=s=>{const r=Math.max(0,Math.round(s*10)/10);return ['#f00000','#d73000','#f04800','#f06000','#d77700','#efef00','#8fef2f','#00f000','#00ef47','#48f0c0','#2fefef'][Math.round(r*10)]};
function findSystems(){
  const near=S.sysByName.get($('sfNear').value.trim().toLowerCase())||sysOf();
  if(!near){$('sfSum').textContent='Type an exact system name to search around.';$('sfTab').innerHTML='';return}
  if(!$('sfNear').value.trim())$('sfNear').value=near.n;
  if(!S.gateAdj||!S.gateAdj.size){$('sfSum').textContent='Stargate data is missing. Click Settings > Data > Re-download once, then try again.';$('sfTab').innerHTML='';return}
  const maxJ=Math.max(0,Math.min(40,Math.floor(v('sfJumps')))),want=$('sfSec').value;
  const ok=s=>{const c=secClass(s.sec);return want==='any'||want===c||(want==='hl'&&c!=='ns')};
  // walk the gate map; highsec-only searches only route through highsec
  const dist=new Map([[near.id,0]]),q=[near.id];
  while(q.length){const a=q.shift(),d=dist.get(a);if(d>=maxJ)continue;
    for(const b of S.gateAdj.get(a)||[]){if(dist.has(b))continue;const s=S.sysById.get(b);if(!s)continue;if(want==='hs'&&secClass(s.sec)!=='hs')continue;dist.set(b,d+1);q.push(b)}}
  const bp=cur&&S.products.get(cur.pid),react=bp&&bp.act===11,act=react?'reaction':'manufacturing';
  let rows=[];
  for(const [id,j] of dist){const s=S.sysById.get(id);if(!s||!ok(s))continue;const ci=S.ci.get(id);if(!ci||ci[act]==null)continue;rows.push({s,j,idx:ci[act]})}
  if(react)rows=rows.filter(x=>x.s.sec<0.45);
  const base=calc(),st=STRUCTS[$('struct').value];
  for(const x of rows){x.sm=secMult(x.s);if(base)x.job=base.eiv*(x.idx*(1-st.cost/100)+v('ftax')/100+SCC/100)}
  const sortBy=$('sfSort').value,key=x=>sortBy==='jumps'?x.j:sortBy==='idx'?x.idx:sortBy==='job'&&base?x.job:x.idx;
  rows.sort((a,b)=>key(a)-key(b)||a.j-b.j);
  if(base&&sortBy==='profit'){
    // profit also moves with security (rig bonus), so work it out properly for the cheapest candidates
    rows=rows.slice(0,60);for(const x of rows){const r=calc(x.s);x.profit=r.mixed.profit;x.time=r.time}
    rows.sort((a,b)=>(b.profit??-Infinity)-(a.profit??-Infinity)||a.j-b.j);
  }
  rows=rows.slice(0,30);
  if(base)for(const x of rows)if(x.profit===undefined){const r=calc(x.s);x.profit=r.mixed.profit;x.time=r.time}
  const curSys=sysOf(),here=base&&curSys?calc(curSys).mixed.profit:null;
  $('sfSum').textContent=dist.size.toLocaleString()+' systems within '+maxJ+' jumps of '+near.n+', '+rows.length+' shown'+(bp?' for '+S.names[cur.pid]+' ('+act+' index)':' (manufacturing index; pick a product to see job cost and profit)')+'. Profit uses mixed sourcing, your structure, rigs, skills and taxes, and the rig bonus for each system\'s security.';
  if(!rows.length){$('sfTab').innerHTML='<tbody><tr><td class="dim">No systems match. Try more jumps or a wider security setting.</td></tr></tbody>';return}
  $('sfTab').innerHTML='<thead><tr><th>System</th><th class="num">Sec</th><th class="num">Jumps</th><th class="num">Cost index</th>'+(base?'<th class="num">Job cost</th><th class="num">Build time</th><th class="num">Profit</th><th class="num">vs '+esc(curSys?curSys.n:'current')+'</th>':'')+'<th></th></tr></thead><tbody>'+
    rows.map(x=>{const isCur=curSys&&x.s.id===curSys.id,d=here!=null&&x.profit!=null?x.profit-here:null;
      return '<tr'+(isCur?' class="cur"':'')+'><td>'+esc(x.s.n)+(x.sm>1?' <span class="dim" style="font-size:12px">rigs ×'+x.sm+'</span>':'')+'</td><td class="num sec" style="color:'+secColor(x.s.sec)+'">'+x.s.sec.toFixed(1)+'</td><td class="num">'+x.j+'</td><td class="num">'+(x.idx*100).toFixed(2)+'%</td>'+
      (base?'<td class="num">'+short(x.job)+'</td><td class="num">'+(x.time?dur(x.time):'—')+'</td><td class="num '+(x.profit<0?'neg':'pos')+'">'+short(x.profit)+'</td><td class="num '+(d<0?'neg':d>0?'pos':'dim')+'">'+(d==null?'—':(d>0?'+':'')+short(d))+'</td>':'')+
      '<td>'+(isCur?'<span class="dim">current</span>':'<button class="ghost" data-use="'+esc(x.s.n)+'" style="padding:3px 10px;font-size:12px">Use</button>')+'</td></tr>'}).join('')+'</tbody>';
}
