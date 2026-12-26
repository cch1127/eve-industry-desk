// The Trading page (wallet transactions).

/* ---------- trading (wallet) ---------- */
const FEE_TYPES={brokers_fee:'Broker fees',transaction_tax:'Sales tax',industry_job_tax:'Industry job fees',reprocessing_tax:'Reprocessing tax',planetary_import_tax:'PI import tax',planetary_export_tax:'PI export tax',contract_brokers_fee:'Contract broker fees',contract_sales_tax:'Contract sales tax',jump_clone_installation_fee:'Jump clone fees',structure_gate_jump:'Gate fees',manufacturing:'Manufacturing (job installation)',researching_material_productivity:'Research fees',researching_time_productivity:'Research fees',copying:'Copying fees',reverse_engineering:'Invention fees',reaction:'Reaction fees'};
const TR={s:'profit',d:-1};
function renderTrade(){
  try{renderIndustryResults($('trOwner').value)}catch(e){log('error','Industry results',e)}
  const ow=$('trOwner').value,ds=[...PI.data].filter(([id])=>ow==='all'||String(id)===ow).map(([,d])=>d);
  if(!ds.length){$('trSum').innerHTML='<p class="dim">Connect a pilot to see your trading.</p>';$('trTab').tHead.innerHTML='';$('trTab').tBodies[0].innerHTML='';$('trFees').tBodies[0].innerHTML='';$('trDays').innerHTML='';return}
  const it=new Map(),days=new Map(),fees=new Map();let sales=0,buys=0,fee=0,delivered=0;
  for(const d of ds){delivered+=(d.jobsDone||[]).length;
    for(const x of d.tx||[]){const e=it.get(x.type_id)||{bq:0,bi:0,sq:0,si:0},v=x.quantity*x.unit_price,day=x.date.slice(0,10),dd=days.get(day)||{s:0,b:0};
      if(x.is_buy){e.bq+=x.quantity;e.bi+=v;buys+=v;dd.b+=v}else{e.sq+=x.quantity;e.si+=v;sales+=v;dd.s+=v}it.set(x.type_id,e);days.set(day,dd)}
    for(const j of d.journal||[])if(j.amount<0&&FEE_TYPES[j.ref_type]){const l=FEE_TYPES[j.ref_type],f=fees.get(l)||{n:0,v:0};f.n++;f.v+=-j.amount;fee+=-j.amount;fees.set(l,f)}}
  let realized=0;const rows=[...it].map(([id,e])=>{const ab=e.bq?e.bi/e.bq:null,as=e.sq?e.si/e.sq:null,p=ab!=null&&e.sq?e.si-e.sq*ab:null;if(p!=null)realized+=p;return{id,n:S.names[id]||'Type '+id,...e,ab,as,p}});
  $('trSum').innerHTML=[[short(sales),'sales',''],[short(buys),'purchases',''],[short(fee),'fees and taxes','neg'],[short(sales-buys-fee),'net cash flow',sales-buys-fee<0?'neg':'pos'],[short(realized),'trading profit (bought and sold)',realized<0?'neg':'pos'],[String(delivered),'jobs delivered','']].map(x=>'<div><b class="'+x[2]+'" style="display:block;font:800 22px/1.1 \'Exo 2\',sans-serif">'+esc(x[0])+'</b><small class="dim">'+esc(x[1])+'</small></div>').join('');
  const dl=[...days].sort((a,b)=>a[0]<b[0]?-1:1),mx=Math.max(1,...dl.map(([,x])=>Math.max(x.s,x.b)));
  $('trDays').innerHTML=dl.length?'<div style="font-size:12.5px">'+dl.map(([day,x])=>'<div style="display:grid;grid-template-columns:70px minmax(0,1fr) minmax(0,1fr) 80px;gap:8px;align-items:center;margin:2px 0"><span class="dim">'+day.slice(5)+'</span><div style="height:9px;background:var(--field);border-radius:3px;direction:rtl"><i style="display:block;height:100%;width:'+(x.b/mx*100)+'%;background:#7a5a1e;border-radius:3px"></i></div><div style="height:9px;background:var(--field);border-radius:3px"><i style="display:block;height:100%;width:'+(x.s/mx*100)+'%;background:var(--teal);border-radius:3px"></i></div><span class="num '+(x.s-x.b<0?'neg':'pos')+'">'+short(x.s-x.b)+'</span></div>').join('')+'<p class="dim" style="margin:6px 0 0">Daily purchases (left, amber) and sales (right, teal), with net.</p></div>':'<p class="dim">No market transactions in the last 30 days.</p>';
  const t=$('trq').value.trim().toLowerCase(),vis=rows.filter(r=>!t||r.n.toLowerCase().includes(t));
  const key={n:r=>r.n.toLowerCase(),si:r=>r.si,bi:r=>r.bi,profit:r=>r.p??-Infinity}[TR.s];
  vis.sort((a,b)=>{const x=key(a),y=key(b);return (x<y?-1:x>y?1:0)*TR.d});
  const cols=[['n','Item'],['bi','Bought','num'],['si','Sold','num'],['','Avg buy','num'],['','Avg sell','num'],['profit','Profit','num']];
  $('trTab').tHead.innerHTML='<tr>'+cols.map(c=>'<th'+(c[0]?' data-s="'+c[0]+'" style="cursor:pointer"':'')+(c[2]?' class="num"':'')+'>'+c[1]+(TR.s===c[0]?(TR.d>0?' ▲':' ▼'):'')+'</th>').join('')+'</tr>';
  $('trTab').tBodies[0].innerHTML=vis.length?vis.slice(0,500).map(r=>'<tr><td>'+esc(r.n)+'</td><td class="num">'+(r.bq?fmt(r.bi)+'<small class="dim" style="display:block">'+r.bq.toLocaleString()+' units</small>':'—')+'</td><td class="num">'+(r.sq?fmt(r.si)+'<small class="dim" style="display:block">'+r.sq.toLocaleString()+' units</small>':'—')+'</td><td class="num">'+fmt2(r.ab)+'</td><td class="num">'+fmt2(r.as)+'</td><td class="num '+(r.p==null?'dim':r.p<0?'neg':'pos')+'">'+(r.p==null?(r.sq?'built or older stock':'—'):fmt(r.p))+'</td></tr>').join(''):'<tr><td colspan="6" class="dim">No transactions.</td></tr>';
  $('trFees').tBodies[0].innerHTML=fees.size?[...fees].sort((a,b)=>b[1].v-a[1].v).map(([l,f])=>'<tr><td>'+esc(l)+'</td><td class="num">'+f.n+'</td><td class="num neg">'+fmt(f.v)+'</td></tr>').join(''):'<tr><td colspan="3" class="dim">No fees recorded.</td></tr>';
}
