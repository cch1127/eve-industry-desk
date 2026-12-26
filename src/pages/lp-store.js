// The LP store page.

/* ---------- LP store ---------- */
const LPC=new Map();
async function renderLP(){
  if(!$('lpHub').options.length)$('lpHub').innerHTML=HUBS.map(h=>'<option value="'+h.k+'">Prices: '+esc(h.n)+'</option>').join('');
  const bal=new Map();for(const [id,d] of PI.data)for(const x of d.lp||[]){const e=bal.get(x.corporation_id)||[];e.push([id,x.loyalty_points]);bal.set(x.corporation_id,e)}
  await charNamesFor([...bal.keys()]);
  const okAny=[...PI.data.values()].some(d=>d.lpOk);
  $('lpBal').innerHTML=bal.size?[...bal].sort((a,b)=>b[1].reduce((s,x)=>s+x[1],0)-a[1].reduce((s,x)=>s+x[1],0)).map(([c,l])=>'<button class="pill'+(String(c)===$('lpCorp').value?' on':'')+'" data-lpc="'+c+'">'+esc(charNames[c]||'Corp '+c)+': '+fmt(l.reduce((s,x)=>s+x[1],0))+' LP'+(l.length>1||PI.chars.length>1?' <span class="dim">('+l.map(([id,v])=>esc(ownerName(id).split(' ')[0])+' '+short(v)).join(', ')+')</span>':'')+'</button>').join(''):'<p class="dim">'+(okAny?'No loyalty points yet.':'Tick "Loyalty points" on the Pilots page and log in again to see your LP.')+'</p>';
  const prev=$('lpCorp').value;$('lpCorp').innerHTML='<option value="">Choose a corporation…</option>'+[...bal.keys()].map(c=>'<option value="'+c+'">'+esc(charNames[c]||'Corp '+c)+'</option>').join('');
  if(prev&&[...$('lpCorp').options].some(o=>o.value===prev))$('lpCorp').value=prev;else if(bal.size)$('lpCorp').value=String([...bal].sort((a,b)=>b[1].reduce((s,x)=>s+x[1],0)-a[1].reduce((s,x)=>s+x[1],0))[0][0]);
  const corp=+$('lpCorp').value;if(!corp){$('lpTab').innerHTML='<tbody><tr><td class="dim">Pick a corporation.</td></tr></tbody>';return}
  let offers=LPC.get(corp);
  if(!offers||Date.now()-offers.t>6*36e5){$('lpTab').innerHTML='<tbody><tr><td class="dim">Loading the LP store…</td></tr></tbody>';try{offers={t:Date.now(),d:await esi('/loyalty/stores/'+corp+'/offers')};LPC.set(corp,offers)}catch(e){$('lpTab').innerHTML='<tbody><tr><td class="neg">Could not load this LP store: '+esc(e.message)+'</td></tr></tbody>';return}}
  const ids=new Set();for(const o of offers.d){ids.add(o.type_id);for(const r of o.required_items||[])ids.add(r.type_id)}
  try{await prices([...ids])}catch(e){}
  const hk=$('lpHub').value,mode=$('lpMode').value,tax=salesTax()/100,br=mode==='sell'?brokerFor(hk)/100:0,have=(bal.get(corp)||[]).reduce((s,x)=>s+x[1],0);
  const rows=[];for(const o of offers.d){if(!o.lp_cost||catOf(o.type_id)==='Blueprint')continue;const p=S.prices.get(o.type_id)?.[hk],sp=p?(mode==='sell'?p.sell:p.buy):null;if(sp==null)continue;
    let req=0,ok=true;for(const r of o.required_items||[]){const u=S.prices.get(r.type_id)?.[hk]?.sell;if(u==null){ok=false;break}req+=u*r.quantity}if(!ok)continue;
    const rev=sp*o.quantity*(1-tax-br),net=rev-o.isk_cost-req;rows.push({o,net,iskLp:net/o.lp_cost,times:Math.floor(have/o.lp_cost)})}
  rows.sort((a,b)=>b.iskLp-a.iskLp);
  const hub=HUBS.find(h=>h.k===hk);await pool(rows.slice(0,30),6,async r=>{try{const h=await history(hub.reg,r.o.type_id),l=h.slice(-30);r.dv=l.length?l.reduce((a,x)=>a+x.volume,0)/30:0}catch(e){r.dv=null}});
  $('lpTab').innerHTML='<thead><tr><th>Item</th><th class="num">LP</th><th class="num">ISK</th><th>Also needs</th><th class="num">Sells for</th><th class="num">ISK / LP</th><th class="num">Daily vol</th><th class="num">You can buy</th></tr></thead><tbody>'+rows.slice(0,200).map(r=>'<tr><td>'+(r.o.quantity>1?r.o.quantity+' × ':'')+esc(S.names[r.o.type_id]||r.o.type_id)+'</td><td class="num">'+fmt(r.o.lp_cost)+'</td><td class="num">'+short(r.o.isk_cost)+'</td><td style="font-size:12.5px">'+((r.o.required_items||[]).map(x=>x.quantity+' × '+esc(S.names[x.type_id]||x.type_id)).join(', ')||'—')+'</td><td class="num">'+short(r.net+r.o.isk_cost)+'</td><td class="num '+(r.iskLp<0?'neg':'pos')+'"><b>'+fmt(r.iskLp)+'</b></td><td class="num">'+(r.dv==null?'—':r.dv<10?r.dv.toFixed(1):fmt(r.dv))+'</td><td class="num">'+(r.times?r.times+'× = '+short(r.net*r.times):'—')+'</td></tr>').join('')+'</tbody>';
}
