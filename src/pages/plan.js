// The Production plan page.

/* ---------- plan ---------- */
async function renderPlan(){
  try{renderStock();renderPlanner()}catch(e){log('error','Stock/planner',e)}
  const plan=S.settings.plan||[];
  if(!plan.length){$('plJobs').tBodies[0].innerHTML='<tr><td colspan="6" class="dim">Your plan is empty.</td></tr>';$('plSum').innerHTML='';$('plHubs').innerHTML='';return}
  const jobs=plan.map(x=>({x,j:jobFor(x.pid,x.form)})).filter(o=>o.j);
  const ids=new Set();for(const {j} of jobs)for(const m of j.mats)ids.add(m.id);
  try{await prices([...ids])}catch(e){log('warn','Plan prices',e)}
  const need=new Map();let outVol=0;
  $('plJobs').tBodies[0].innerHTML=jobs.map(({x,j},i)=>{let c=0;for(const m of j.mats){need.set(m.id,(need.get(m.id)||0)+m.qty);c+=(priceOf(m.id)||0)*m.qty}outVol+=(S.tv[x.pid]||0)*j.out;
    return '<tr><td>'+esc(S.names[x.pid]||x.pid)+'</td><td class="num"><input data-plruns="'+i+'" type="number" min="1" value="'+esc(x.form.runs)+'" style="width:90px;text-align:right;padding:4px 8px"></td><td class="num">'+esc(x.form.me)+'</td><td>'+esc(x.form.sys)+'</td><td class="num">'+fmt(c)+'</td><td><button class="ghost" data-plrm="'+i+'" style="padding:4px 10px;font-size:13px">Remove</button></td></tr>'}).join('');
  const own=$('plOwn').checked&&PI.assets;
  const by={};let total=0,vol=0,have=0;
  for(const [id,q] of need){const h=own?Math.min(q,PI.assets.get(id)||0):0,qty=q-h;have+=h*(priceOf(id)||0);if(qty<=0)continue;
    let best=null,bk=null;for(const hb of HUBS){const p=S.prices.get(id)?.[hb.k];if(!p)continue;const u=$('buymode').value==='sell'?p.sell:(p.buy==null?null:p.buy*(1+brokerFor(hb.k)/100));if(u!=null&&(best==null||u<best)){best=u;bk=hb.k}}
    const k=bk||'none';(by[k]=by[k]||[]).push({id,qty,u:best,m3:(S.tv[id]||0)*qty});}
  const rate=+$('plRate').value||0,coll=(+$('plColl').value||0)/100;let ship=0;
  $('plHubs').innerHTML=Object.entries(by).map(([k,list])=>{const hub=HUBS.find(h=>h.k===k),isk=list.reduce((a,x)=>a+(x.u||0)*x.qty,0),m3=list.reduce((a,x)=>a+x.m3,0),sh=hub?m3*rate+isk*coll:0;total+=isk;vol+=m3;ship+=sh;
    return '<div class="card" style="margin-bottom:12px;background:var(--panel2)"><div class="bar2"><h3 style="font-size:18px;margin-right:auto">'+(hub?'Buy in '+esc(hub.n):'No price at any hub')+'</h3><span class="dim" style="font-size:13px">'+short(isk)+' ISK · '+fmt(m3)+' m³'+(hub?' · courier ≈ '+short(sh):'')+'</span>'+(hub?'<button class="ghost" data-plcopy="'+k+'">Copy multibuy</button>':'')+'</div><div class="scroll"><table><thead><tr><th>Material</th><th class="num">Qty</th><th class="num">Unit</th><th class="num">Total</th><th class="num">m³</th></tr></thead><tbody>'+
      list.sort((a,b)=>(b.u||0)*b.qty-(a.u||0)*a.qty).map(x=>'<tr><td>'+esc(S.names[x.id]||x.id)+'</td><td class="num">'+Math.ceil(x.qty).toLocaleString()+'</td><td class="num">'+fmt2(x.u)+'</td><td class="num">'+fmt(x.u==null?null:x.u*x.qty)+'</td><td class="num">'+fmt(x.m3)+'</td></tr>').join('')+'</tbody></table></div></div>'}).join('');
  PLAN_LISTS=by;
  $('plSum').innerHTML=[[short(total)+' ISK','to buy'],[short(have),'already in your hangars'],[fmt(vol)+' m³','to haul in'],[short(ship),'courier estimate'],[fmt(outVol)+' m³','finished products']].map(x=>'<div><b style="display:block;font:800 22px/1.1 \'Exo 2\',sans-serif">'+esc(x[0])+'</b><small class="dim">'+esc(x[1])+'</small></div>').join('');
}
let PLAN_LISTS={};
