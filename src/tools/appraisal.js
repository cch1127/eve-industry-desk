// Tools: cargo appraisal.

/* ---------- cargo appraisal ---------- */
let AP=null;
async function apRun(){
  const {items,unknown}=parseItems($('apIn').value);if(!items.size){$('apOut').innerHTML='<p class="dim">Nothing recognised. Paste items copied from EVE.</p>';return}
  $('apOut').innerHTML='<p class="dim">Pricing '+items.size+' items…</p>';
  try{await prices([...items.keys()])}catch(e){$('apOut').innerHTML='<p class="neg">Could not get prices: '+esc(e.message)+'</p>';return}
  const T={};let m3=0;for(const h of HUBS)T[h.k]={buy:0,sell:0};
  const rows=[...items].map(([id,q])=>{const p=S.prices.get(id)||{};m3+=(S.tv[id]||0)*q;for(const h of HUBS){T[h.k].buy+=(p[h.k]?.buy||0)*q;T[h.k].sell+=(p[h.k]?.sell||0)*q}return {id,q,p}}).sort((a,b)=>(b.p.jita?.sell||0)*b.q-(a.p.jita?.sell||0)*a.q);
  const best=HUBS.slice().sort((a,b)=>T[b.k].buy-T[a.k].buy)[0];
  AP={rows,T,m3};
  $('apOut').innerHTML='<div class="htiles" style="margin:12px 0"><div class="htile"><b>'+short(T.jita.sell)+'</b><span>Jita sell value</span></div><div class="htile"><b>'+short(T.jita.buy)+'</b><span>Jita buy value</span></div><div class="htile"><b>'+fmt(m3)+'</b><span>m³</span></div><div class="htile"><b>'+esc(best.n.split(' ')[0])+'</b><span>best hub to sell instantly</span></div></div>'+
    '<div class="scroll"><table><thead><tr><th>Hub</th><th class="num">Sell orders (list it)</th><th class="num">Buy orders (instant)</th></tr></thead><tbody>'+HUBS.map(h=>'<tr><td>'+esc(h.n)+'</td><td class="num">'+fmt(T[h.k].sell)+'</td><td class="num">'+fmt(T[h.k].buy)+'</td></tr>').join('')+'</tbody></table></div>'+
    '<div class="scroll" style="margin-top:12px"><table><thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Jita sell each</th><th class="num">Jita buy each</th><th class="num">Value (Jita sell)</th></tr></thead><tbody>'+rows.slice(0,300).map(r=>'<tr><td>'+esc(S.names[r.id]||r.id)+'</td><td class="num">'+fmt(r.q)+'</td><td class="num">'+fmt2(r.p.jita?.sell||0)+'</td><td class="num">'+fmt2(r.p.jita?.buy||0)+'</td><td class="num">'+fmt((r.p.jita?.sell||0)*r.q)+'</td></tr>').join('')+'</tbody></table></div>'+
    (unknown.length?'<p class="dim" style="font-size:12.5px">Not recognised: '+esc(unknown.slice(0,20).join(', '))+(unknown.length>20?' …':'')+'</p>':'');
}
