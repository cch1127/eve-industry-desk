// Build-or-buy decisions for each component.

/* ---------- build or buy ---------- */
const BB={choice:new Map()}; // type id -> 'build' | 'buy' chosen by hand
function priceOf(id){ // cheapest unit price across hubs, using the "buy materials via" setting
  const p=S.prices.get(id);if(!p)return null;const bm=$('buymode').value;let best=null;
  for(const h of HUBS){const x=p[h.k];if(!x)continue;const u=bm==='sell'?x.sell:(x.buy==null?null:x.buy*(1+brokerFor(h.k)/100));if(u!=null&&(best==null||u<best))best=u}
  return best;
}
function facility(){const st=STRUCTS[$('struct').value],sys=sysOf(),sm=secMult(sys),ci=sys&&S.ci.get(sys.id)||{};return{st,sm,ci,ftax:v('ftax')}}
function buildUnit(id,depth,memo){
  if(memo.has(id))return memo.get(id);
  const b=S.products.get(id);if(!b||depth>4){memo.set(id,null);return null}
  memo.set(id,null); // guards against loops
  const F=facility(),react=b.act===11,me=react?0:Math.min(10,Math.max(0,v('compme')));
  const mult=(1-me/100)*(1-(react?0:F.st.me)/100)*(1-v('rigme')*F.sm/100);
  let cost=0,eiv=0;
  for(const m of S.mats.get(b.bp+':'+b.act)||[]){
    const buy=priceOf(m.id),build=buildUnit(m.id,depth+1,memo),u=build!=null&&(buy==null||build<buy)?build:buy;
    if(u==null){memo.set(id,null);return null}
    cost+=m.q*mult*u;eiv+=m.q*(S.adj.get(m.id)||0);
  }
  const idx=F.ci[react?'reaction':'manufacturing']||0;
  cost+=eiv*(idx*(1-F.st.cost/100)+F.ftax/100+SCC/100);
  const unit=cost/b.qty;memo.set(id,unit);return unit;
}
function bbRows(mats){
  const memo=new Map(),rows=[];
  for(const m of mats){if(!S.products.has(m.id))continue;
    const buyU=priceOf(m.id),buildU=buildUnit(m.id,1,memo),auto=buildU!=null&&(buyU==null||buildU<buyU)?'build':'buy';
    const choice=BB.choice.get(m.id)||auto;
    rows.push({id:m.id,qty:m.buy??m.qty,buyU,buildU,auto,choice:buildU==null?'buy':choice})}
  return rows;
}
function renderBB(r){
  const rows=r.bb;$('bbCard').hidden=!rows.length;if(!rows.length)return;
  let save=0;
  $('bbTab').tBodies[0].innerHTML=rows.map(x=>{const b=S.products.get(x.id),sv=x.choice==='build'&&x.buyU!=null&&x.buildU!=null?(x.buyU-x.buildU)*x.qty:0;save+=sv;
    const sub=(S.mats.get(b.bp+':'+b.act)||[]).slice(0,6).map(m=>esc(S.names[m.id]||m.id)).join(', ');
    return '<tr><td>'+esc(S.names[x.id]||x.id)+'<small>'+(b.act===11?'reaction':'built')+' from '+sub+'</small></td><td class="num">'+x.qty.toLocaleString()+'</td><td class="num">'+fmt2(x.buyU)+'<small>'+fmt(x.buyU==null?null:x.buyU*x.qty)+'</small></td><td class="num">'+fmt2(x.buildU)+'<small>'+fmt(x.buildU==null?null:x.buildU*x.qty)+'</small></td><td>'+(x.buildU==null?'<span class="dim">Buy (no price data to build)</span>':'<button class="pill'+(x.choice==='build'?' on':'')+'" data-bb="'+x.id+'">'+(x.choice==='build'?'Build':'Buy')+'</button>'+(x.choice!==x.auto?' <span class="dim" style="font-size:12px">(cheaper: '+x.auto+')</span>':''))+'</td><td class="num '+(sv>0?'pos':sv<0?'neg':'')+'">'+(sv?short(sv):'—')+'</td></tr>'}).join('');
  $('bbSum').textContent=save?'Building the components marked Build '+(save>0?'saves ':'costs an extra ')+short(Math.abs(save))+' ISK'+($('useBB').checked?', already counted in the profit above.':'. Tick the box above to count it in the profit.'):'Buying everything is cheapest right now.';
}
