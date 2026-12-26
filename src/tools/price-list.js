// Tools: price list.

/* ---------- price list ---------- */
let PL=null;
const roundUp4=p=>{if(p<=0)return 0;if(p<100)return Math.ceil(p*100)/100;const st=Math.pow(10,Math.floor(Math.log10(p))-3);return Math.ceil(p/st-1e-9)*st};
function plSetup(){
  if(!$('pzHub').options.length)$('pzHub').innerHTML=HUBS.map(h=>'<option value="'+h.k+'">'+esc(h.n)+'</option>').join('');
  const L=S.settings.priceLists||{};$('pzSaved').innerHTML='<option value="">Saved lists…</option>'+Object.keys(L).sort().map(n=>'<option>'+esc(n)+'</option>').join('');
}
async function runPriceList(keep){
  const {items,unknown}=parseItems($('pzIn').value);
  if(!items.size){$('pzTab').innerHTML='<tbody><tr><td class="dim">No items recognised.'+(unknown.length?' Unknown: '+esc(unknown.slice(0,8).join(', ')):'')+'</td></tr></tbody>';$('pzSum').innerHTML='';return}
  const basis=$('pzBasis').value,hk=$('pzHub').value,ids=new Set(items.keys());
  if(basis==='build'){const walk=(t,d)=>{const b=S.products.get(t);if(!b||d>3)return;for(const m of S.mats.get(b.bp+':'+b.act)||[]){ids.add(m.id);walk(m.id,d+1)}};for(const t of items.keys())walk(t,0)}
  await prices([...ids]);
  const rate=+$('pzRate').value||0,coll=(+$('pzCollPct').value||0)/100,fees=(+$('pzFees').value||0)/100,round=$('pzRound').checked,memo=new Map();
  const over=keep&&PL?Object.fromEntries(PL.rows.filter(r=>r.mk!=null).map(r=>[r.id,r.mk])):{};
  const rows=[...items].map(([id,q])=>{const p=S.prices.get(id)?.[hk];
    let cost=basis==='sell'?p?.sell:basis==='buy'?p?.buy:basis==='avg'?S.avg?.get(id):null;
    if(basis==='build'){const b=p?.sell??null,bu=buildUnit(id,1,memo);cost=bu!=null&&(b==null||bu<b)?bu:b}
    const vol=S.tv[id]||0,ship=vol*rate+(cost??0)*coll,mk=over[id]??null,m=(mk??(+$('pzMarkup').value||0))/100;
    const raw=cost==null?null:(cost+ship)*(1+m)/(1-fees),price=raw==null?null:round?roundUp4(raw):raw;
    const profit=price==null?null:price*(1-fees)-cost-ship;
    return{id,q,cost,vol,ship,mk,price,profit}});
  PL={rows,unknown};
  let tc=0,ts=0,tv=0,tp=0,te=0;for(const r of rows){if(r.price==null)continue;tc+=r.cost*r.q;ts+=r.ship*r.q;tv+=r.vol*r.q;tp+=r.profit*r.q;te+=r.price*r.q}
  $('pzSum').innerHTML=[[short(tc),'cost of goods'],[short(ts),'shipping ('+fmt(tv)+' m³)'],[short(te),'selling everything at these prices'],[short(tp),'profit after fees','pos']].map(x=>'<div><b class="'+(x[2]||'')+'" style="display:block;font:800 22px/1.1 \'Exo 2\',sans-serif">'+esc(x[0])+'</b><small class="dim">'+esc(x[1])+'</small></div>').join('');
  $('pzTab').innerHTML='<thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Cost each</th><th class="num">m³ each</th><th class="num">Shipping each</th><th class="num">Markup %</th><th class="num">Charge each</th><th class="num">Profit each</th><th class="num">Total</th></tr></thead><tbody>'+
    rows.map((r,i)=>'<tr><td>'+esc(S.names[r.id])+'</td><td class="num">'+fmt(r.q)+'</td><td class="num">'+fmt2(r.cost)+'</td><td class="num dim">'+(r.vol<1?r.vol.toFixed(2):fmt(r.vol))+'</td><td class="num">'+fmt2(r.ship)+'</td><td class="num"><input data-plmk="'+i+'" type="number" step="0.5" placeholder="'+esc($('pzMarkup').value)+'" value="'+(r.mk??'')+'" style="width:80px;text-align:right;padding:4px 8px"></td><td class="num"><b>'+fmt2(r.price)+'</b></td><td class="num pos">'+fmt2(r.profit)+'</td><td class="num">'+fmt(r.price==null?null:r.price*r.q)+'</td></tr>').join('')+
    (unknown.length?'<tr><td colspan="9" class="dim">Not recognised: '+esc(unknown.slice(0,10).join(', '))+'</td></tr>':'')+'</tbody>';
}
