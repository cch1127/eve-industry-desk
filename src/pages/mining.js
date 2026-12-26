// The Mining page.

/* ---------- mining ---------- */
function oreValues(type,qty,hk,y){ // value as ore (buy orders) and refined at yield y
  const p=S.prices.get(type)?.[hk],ore=p&&p.buy!=null?p.buy*qty:null;
  const mats=S.reproc[type];let ref=null;
  if(mats){ref=0;const units=Math.floor(qty/(S.tp[type]||1));for(const [m,q] of mats){const mp=S.prices.get(m)?.[hk];ref+=Math.floor(units*q*y)*(mp?.buy||0)}}
  return{ore,ref,best:Math.max(ore??0,ref??0)};
}
function miningLine(){
  const since=Date.now()-864e5;let m3=0,v=0;const hk=$('mnHub')?.value||'jita',y=(+$('mnYield')?.value||80)/100;
  for(const d of PI.data.values())for(const x of d.mining||[])if(new Date(x.date).getTime()>=since-864e5){m3+=(S.tv[x.type_id]||0)*x.quantity;v+=oreValues(x.type_id,x.quantity,hk,y).best}
  return m3?'\nMining (last day of ledger): '+fmt(m3)+' m³ ≈ '+short(v)+' ISK':'';
}
let charNames={};
async function charNamesFor(ids){
  const need=[...new Set(ids)].filter(id=>!charNames[id]&&!PI.chars.some(c=>c.id===id));
  for(const c of PI.chars)charNames[c.id]=c.name;
  for(let i=0;i<need.length;i+=500){try{const r=await esi('/universe/names',JSON.stringify(need.slice(i,i+500)));for(const x of r)charNames[x.id]=x.name}catch(e){log('warn','Miner names',e)}}
}
async function renderMining(){
  if(!$('mnHub').options.length)$('mnHub').innerHTML=HUBS.map(h=>'<option value="'+h.k+'">Prices: '+esc(h.n)+'</option>').join('');
  const ow=$('mnOwner').value,hk=$('mnHub').value,y=(+$('mnYield').value||0)/100;
  const rows=[];for(const [id,d] of PI.data)if(ow==='all'||String(id)===ow)for(const x of d.mining||[])rows.push({...x,owner:id});
  const obs=[];for(const [cid,c] of PI.corps||[])for(const o of c.observers||[])obs.push({...o,corp:c.label,via:c.via});
  const okAny=[...PI.data.values()].some(d=>d.miningOk);
  const ids=new Set();for(const x of rows)ids.add(x.type_id);for(const o of obs)for(const e of o.entries)ids.add(e.type_id);
  for(const t of [...ids])for(const [m] of S.reproc[t]||[])ids.add(m);
  if(ids.size)try{await prices([...ids])}catch(e){log('warn','Mining prices',e)}
  // totals
  const ore=new Map(),pil=new Map(),sys=new Map(),days=new Map();let T={q:0,m3:0,ore:0,ref:0,best:0};
  for(const x of rows){const m3=(S.tv[x.type_id]||0)*x.quantity,v=oreValues(x.type_id,x.quantity,hk,y);
    const add=(map,k,init)=>{const e=map.get(k)||{...init,q:0,m3:0,ore:0,ref:0,best:0};e.q+=x.quantity;e.m3+=m3;e.ore+=v.ore??0;e.ref+=v.ref??0;e.best+=v.best;if(x.date>(e.last||''))e.last=x.date;map.set(k,e)};
    add(ore,x.type_id,{});add(pil,x.owner,{});add(sys,x.solar_system_id,{});add(days,x.date,{});
    T.q+=x.quantity;T.m3+=m3;T.ore+=v.ore??0;T.ref+=v.ref??0;T.best+=v.best}
  const nd=days.size||1;
  $('mnSum').innerHTML=rows.length?[[fmt(T.m3)+' m³','mined'],[short(T.best)+' ISK','value (better of ore or refined)'],[short(T.best/nd),'ISK per mining day'],[short(T.ore),'as ore'],[short(T.ref),'refined at '+(y*100).toFixed(1)+'%'],[String(ore.size),'ore types']].map(x=>'<div><b style="display:block;font:800 22px/1.1 \'Exo 2\',sans-serif">'+esc(x[0])+'</b><small class="dim">'+esc(x[1])+'</small></div>').join(''):'<p class="dim">'+(okAny?'No mining in the last 30 days.':PI.chars.length?'Tick "Mining ledger" on the Pilots page, make sure esi-industry.read_character_mining.v1 is on your CCP application, and log in again.':'Connect a pilot to see mining.')+'</p>';
  const dl=[...days].sort((a,b)=>a[0]<b[0]?-1:1),mx=Math.max(1,...dl.map(([,x])=>x.best));
  $('mnDays').innerHTML=dl.length?'<div style="font-size:12.5px">'+dl.map(([day,x])=>'<div style="display:grid;grid-template-columns:70px minmax(0,1fr) 90px 80px;gap:8px;align-items:center;margin:2px 0"><span class="dim">'+esc(day.slice(5))+'</span><div style="height:10px;background:var(--field);border-radius:3px"><i style="display:block;height:100%;width:'+(x.best/mx*100)+'%;background:var(--teal);border-radius:3px"></i></div><span class="num dim">'+fmt(x.m3)+' m³</span><span class="num">'+short(x.best)+'</span></div>').join('')+'</div>':'';
  $('mnPilots').innerHTML=pil.size?'<thead><tr><th>Pilot</th><th class="num">m³</th><th class="num">Value</th><th class="num">Last</th></tr></thead><tbody>'+[...pil].sort((a,b)=>b[1].best-a[1].best).map(([id,x])=>'<tr><td>'+esc(ownerName(id))+'</td><td class="num">'+fmt(x.m3)+'</td><td class="num">'+short(x.best)+'</td><td class="num dim">'+esc((x.last||'').slice(5))+'</td></tr>').join('')+'</tbody>':'';
  $('mnSys').innerHTML=sys.size?'<thead><tr><th>System</th><th class="num">m³</th><th class="num">Value</th></tr></thead><tbody>'+[...sys].sort((a,b)=>b[1].best-a[1].best).map(([id,x])=>'<tr><td>'+esc(S.sysById?.get(id)?.n||'System '+id)+'</td><td class="num">'+fmt(x.m3)+'</td><td class="num">'+short(x.best)+'</td></tr>').join('')+'</tbody>':'';
  $('mnOre').innerHTML=ore.size?'<thead><tr><th>Ore</th><th class="num">Units</th><th class="num">m³</th><th class="num">As ore</th><th class="num">Refined</th><th>Better</th></tr></thead><tbody>'+[...ore].sort((a,b)=>b[1].best-a[1].best).map(([id,x])=>'<tr><td>'+esc(S.names[id]||'Type '+id)+'</td><td class="num">'+fmt(x.q)+'</td><td class="num">'+fmt(x.m3)+'</td><td class="num">'+short(x.ore)+'</td><td class="num">'+(S.reproc[id]?short(x.ref):'—')+'</td><td class="'+(x.ref>x.ore?'pos':'')+'">'+(S.reproc[id]?(x.ref>x.ore?'Refine':'Sell ore'):'Sell')+'</td></tr>').join('')+'</tbody>':'';
  // corporation observers
  $('mnCorpCard').hidden=!obs.length;
  if(obs.length){
    await charNamesFor(obs.flatMap(o=>o.entries.map(e=>e.character_id)));
    const via=PI.chars.find(c=>c.id===obs[0].via)||PI.chars[0];if(via)try{await locationNames(via,obs.map(o=>o.id))}catch(e){}
    $('mnCorp').innerHTML=obs.map(o=>{const miners=new Map();let tv=0,tm=0;
      for(const e of o.entries){const v=oreValues(e.type_id,e.quantity,hk,y).best,m3=(S.tv[e.type_id]||0)*e.quantity;tv+=v;tm+=m3;const k=e.character_id,mm=miners.get(k)||{v:0,m3:0,ores:new Map()};mm.v+=v;mm.m3+=m3;mm.ores.set(e.type_id,(mm.ores.get(e.type_id)||0)+e.quantity);miners.set(k,mm)}
      return '<details data-k="obs'+o.id+'"><summary style="cursor:pointer;display:flex;gap:10px;padding:6px 0"><b>'+esc(locLabel(o.id))+'</b><span class="dim">'+esc(o.corp)+' · '+miners.size+' miner'+(miners.size===1?'':'s')+' · '+fmt(tm)+' m³</span><span style="margin-left:auto">'+short(tv)+' ISK</span></summary><div class="scroll"><table><thead><tr><th>Miner</th><th>Ores</th><th class="num">m³</th><th class="num">Value</th></tr></thead><tbody>'+
        [...miners].sort((a,b)=>b[1].v-a[1].v).map(([cid,mm])=>'<tr><td>'+esc(charNames[cid]||'Character '+cid)+'</td><td style="font-size:13px">'+[...mm.ores].map(([t,q])=>fmt(q)+' × '+esc(S.names[t]||t)).join(', ')+'</td><td class="num">'+fmt(mm.m3)+'</td><td class="num">'+short(mm.v)+'</td></tr>').join('')+'</tbody></table></div></details>'}).join('');
  }
}
