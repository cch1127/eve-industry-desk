// Real profit per finished build.

/* ---------- industry results (real profit per build) ---------- */
function renderIndustryResults(ow){
  const ds=[...PI.data].filter(([id])=>ow==='all'||String(id)===ow);
  const built=new Map(),sold=new Map();let feeTot=0,salesTot=0;
  for(const [id,d] of ds){
    for(const j of d.jobsDone||[]){if(j.activity_id!==1&&j.activity_id!==11)continue;const b=S.products.get(j.product_type_id);if(!b)continue;
      const e=built.get(j.product_type_id)||{units:0,jobCost:0,runs:0,me:null};e.units+=j.runs*b.qty;e.runs+=j.runs;e.jobCost+=j.cost||0;
      const ob=(PI.bps||[]).find(x=>x.type_id===j.blueprint_type_id&&x.owner===id);if(ob)e.me=Math.max(e.me??0,ob.material_efficiency);built.set(j.product_type_id,e)}
    for(const x of d.tx||[])if(!x.is_buy){const e=sold.get(x.type_id)||{q:0,v:0};e.q+=x.quantity;e.v+=x.quantity*x.unit_price;sold.set(x.type_id,e);salesTot+=x.quantity*x.unit_price}
    for(const j of d.journal||[])if(j.amount<0&&(j.ref_type==='transaction_tax'||j.ref_type==='brokers_fee'))feeTot+=-j.amount;
  }
  if(!built.size){$('irSum').innerHTML='';$('irTab').innerHTML='<tbody><tr><td class="dim">No manufacturing or reaction jobs delivered in the last 30 days.</td></tr></tbody>';return}
  const ids=new Set();for(const [pid] of built)for(const m of jobFor(pid,{...getForm(),runs:1,me:10,te:20,frac:true})?.mats||[])ids.add(m.id);
  prices([...ids]).then(()=>{if($('tradeView').style.display!=='none')renderIndustryResults2(built,sold,feeTot,salesTot)}).catch(()=>{});
  renderIndustryResults2(built,sold,feeTot,salesTot);
}
function renderIndustryResults2(built,sold,feeTot,salesTot){
  const feeRate=salesTot?feeTot/salesTot:salesTax()/100;let T={c:0,r:0,p:0,stock:0};
  const rows=[...built].map(([pid,e])=>{const j=jobFor(pid,{...getForm(),runs:e.runs,me:e.me??10,te:20,frac:true});let mc=0,ok=true;for(const m of j?.mats||[]){const u=priceOf(m.id);if(u==null){ok=false;continue}mc+=u*m.qty}
    const cu=ok?(mc+e.jobCost)/e.units:null,s=sold.get(pid)||{q:0,v:0},q=Math.min(s.q,e.units),avg=s.q?s.v/s.q:null;
    const rev=avg!=null?avg*q:0,fees=rev*feeRate,profit=cu!=null&&q?rev-fees-cu*q:null,left=e.units-q;
    if(profit!=null){T.p+=profit;T.r+=rev}if(cu!=null){T.c+=cu*e.units;T.stock+=cu*left}
    return{pid,...e,cu,q,avg,fees,profit,left,margin:profit!=null&&rev?profit/rev:null}}).sort((a,b)=>(b.profit??-1e18)-(a.profit??-1e18));
  $('irSum').innerHTML=[[short(T.c),'spent building (estimated)'],[short(T.r),'revenue from those builds'],[short(T.p),'profit on what sold',T.p<0?'neg':'pos'],[short(T.stock),'built but not sold yet (at cost)']].map(x=>'<div><b class="'+(x[2]||'')+'" style="display:block;font:800 22px/1.1 \'Exo 2\',sans-serif">'+esc(x[0])+'</b><small class="dim">'+esc(x[1])+'</small></div>').join('');
  $('irTab').innerHTML='<thead><tr><th>Product</th><th class="num">Built</th><th class="num">Cost / unit</th><th class="num">Sold</th><th class="num">Avg sale</th><th class="num">Fees</th><th class="num">Profit</th><th class="num">Margin</th><th class="num">Unsold</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+esc(S.names[r.pid]||r.pid)+'<small class="dim" style="display:block">'+r.runs+' run'+(r.runs===1?'':'s')+' · ME '+(r.me??'10 (assumed)')+' · job fees '+short(r.jobCost)+'</small></td><td class="num">'+fmt(r.units)+'</td><td class="num">'+fmt2(r.cu)+'</td><td class="num">'+fmt(r.q)+'</td><td class="num">'+fmt2(r.avg)+'</td><td class="num">'+(r.fees?short(r.fees):'—')+'</td><td class="num '+(r.profit==null?'dim':r.profit<0?'neg':'pos')+'">'+(r.profit==null?'—':short(r.profit))+'</td><td class="num">'+(r.margin==null?'—':(r.margin*100).toFixed(1)+'%')+'</td><td class="num">'+fmt(r.left)+'</td></tr>').join('')+'</tbody>';
}
