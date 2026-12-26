// The Hauling and arbitrage page.

/* ---------- arbitrage ---------- */
const AR={rows:null,s:'total',d:-1};
function arbSetup(){
  if($('arFrom').options.length)return;
  const o=HUBS.map(h=>'<option value="'+h.k+'">'+esc(h.n)+'</option>').join('');
  $('arFrom').innerHTML='<option value="any">Any hub</option>'+o;$('arTo').innerHTML='<option value="any">Any hub</option>'+o;$('arTo').value='any';$('arFrom').value='jita';
  const n={};for(const id in S.pub)if(S.mkt[id]&&S.names[id]){const c=catOf(+id);if(c!=='Blueprint')n[c]=(n[c]||0)+1}
  $('arCat').innerHTML='<option value="all">All categories</option>'+Object.entries(n).sort((a,b)=>b[1]-a[1]).map(([c,k])=>'<option value="'+esc(c)+'">'+esc(c)+' ('+k+')</option>').join('');
}
async function arBook(h,id,type){
  const out=[];
  for(let page=1;page<20;page++){const arr=await esi('/markets/'+h.reg+'/orders?order_type='+type+'&type_id='+id+'&page='+page);
    for(const x of arr)if(x.location_id===h.st&&x.volume_remain>0)out.push([x.price,x.volume_remain]);if(arr.length<1000)break}
  return out.sort((a,b)=>type==='sell'?a[0]-b[0]:b[0]-a[0]);
}
async function runArb(){
  const from=$('arFrom').value,to=$('arTo').value,cat=$('arCat').value,sm=$('arSell').value;
  const rate=+$('arRate').value||0,coll=(+$('arColl').value||0)/100,cargo=+$('arCargo').value||1,isk=+$('arIsk').value||Infinity,minM=(+$('arMargin').value||0)/100,days=+$('arDays').value||1;
  const ids=Object.keys(S.pub).map(Number).filter(id=>S.mkt[id]&&S.names[id]&&S.tv[id]&&catOf(id)!=='Blueprint'&&(cat==='all'||catOf(id)===cat));
  const froms=from==='any'?HUBS:HUBS.filter(h=>h.k===from),tos=to==='any'?HUBS:HUBS.filter(h=>h.k===to);
  $('arGo').disabled=true;$('arInfo').textContent='Pricing '+ids.length.toLocaleString()+' items at 5 hubs…';
  try{
    await prices(ids,false,true);
    const tax=salesTax()/100,best=new Map();
    for(const id of ids){const p=S.prices.get(id);if(!p)continue;const vol=S.tv[id];
      for(const f of froms){const src=p[f.k];if(!src||src.sell==null||!src.sv)continue;
        for(const t of tos){if(t.k===f.k)continue;const dst=p[t.k];if(!dst)continue;const sp=sm==='sell'?dst.sell:dst.buy;if(sp==null)continue;
          const fee=sm==='sell'?brokerFor(t.k)/100+tax:tax,ship=vol*rate+src.sell*coll,net=sp*(1-fee)-src.sell-ship,m=net/(src.sell+ship);
          if(net<=0||m<minM)continue;
          const units=Math.floor(Math.min(src.sv,cargo/vol,isk/src.sell));if(units<1)continue;
          const score=net*units,b=best.get(id);if(!b||score>b.score)best.set(id,{id,f,t,buy:src.sell,sell:sp,net,m,perM3:net/vol,units,score,vol})}}}
    const top=[...best.values()].sort((a,b)=>b.score-a.score).slice(0,200);
    $('arInfo').textContent='Checking trade volume for the best '+top.length+'…';
    $('arInfo').textContent='Checking order books and trade volume for the best '+top.length+'…';
    let n=0;await pool(top,6,async r=>{
      try{const h=await history(r.t.reg,r.id),l=h.slice(-30);r.dv=l.length?l.reduce((a,x)=>a+x.volume,0)/30:0}catch(e){r.dv=null}
      try{r.srcBook=await arBook(r.f,r.id,'sell');if(sm==='buy')r.dstBook=await arBook(r.t,r.id,'buy')}catch(e){r.bookErr=true;log('warn','Order book for '+S.names[r.id]+' failed',e)}
      if(++n%25===0)$('arInfo').textContent='Checking order books and trade volume… '+n+'/'+top.length});
    for(const r of top){
      const cap=Math.floor(Math.min(cargo/r.vol,r.dv==null?Infinity:r.dv*days));
      if(r.bookErr||!r.srcBook){r.qty=Math.max(0,Math.min(r.units,cap));r.total=r.net*r.qty;r.invest=r.buy*r.qty;r.m3=r.vol*r.qty;r.est=true;continue}
      // Walk the real orders: cheapest sell orders at the source first, and (for instant selling) highest buy orders at the destination.
      // Every unit bought must still meet your minimum margin after fees and shipping.
      const sb=r.srcBook.map(x=>[...x]),db=sm==='buy'?(r.dstBook||[]).map(x=>[...x]):null;
      const fee=sm==='sell'?brokerFor(r.t.k)/100+tax:tax;let q=0,cost=0,rev=0,ship=0,maxP=0,i=0,k=0;
      while(q<cap&&i<sb.length){
        const [p]=sb[i],sp=db?(db[k]?db[k][0]:null):r.sell;if(sp==null)break;
        const sh=r.vol*rate+p*coll,net=sp*(1-fee)-p-sh;if(net<=0||net/(p+sh)<minM)break;
        let take=Math.min(sb[i][1],cap-q,Math.floor((isk-cost)/p));if(db)take=Math.min(take,db[k][1]);if(take<1)break;
        q+=take;cost+=take*p;rev+=take*sp*(1-fee);ship+=take*sh;maxP=p;
        sb[i][1]-=take;if(!sb[i][1])i++;if(db){db[k][1]-=take;if(!db[k][1])k++}
      }
      r.qty=q;r.invest=cost;r.total=rev-cost-ship;r.m3=r.vol*q;
      if(q){r.buy=cost/q;r.maxBuy=maxP;r.sell=rev/q/(1-fee);r.net=r.total/q;r.m=r.total/(cost+ship);r.perM3=r.net/r.vol}
      r.onSale=r.srcBook.reduce((a,x)=>a+x[1],0);
    }
    AR.rows=top;AR.meta={n:ids.length,found:best.size};renderArb();
  }catch(e){log('error','Arbitrage scan failed',e);$('arInfo').textContent='Scan failed: '+e.message}
  $('arGo').disabled=false;
}
function renderArb(){
  if(!AR.rows)return;const minV=+$('arVol').value||0;
  const rows=AR.rows.filter(r=>r.qty>0&&(r.dv==null||r.dv>=minV));
  const key={n:r=>S.names[r.id].toLowerCase(),net:r=>r.net,m:r=>r.m,perM3:r=>r.perM3,dv:r=>r.dv??-1,total:r=>r.total,invest:r=>r.invest}[AR.s];
  rows.sort((a,b)=>{const x=key(a),y=key(b);return (x<y?-1:x>y?1:0)*AR.d});
  const cols=[['n','Item'],['','Route'],['','Buy','num'],['','Sell','num'],['net','Profit/unit','num'],['m','Margin','num'],['perM3','Profit/m³','num'],['dv','Daily vol','num'],['','Qty','num'],['invest','Invest','num'],['total','Profit','num'],['','']];
  $('arTab').innerHTML='<thead><tr>'+cols.map(c=>'<th'+(c[0]?' data-s="'+c[0]+'" style="cursor:pointer"':'')+(c[2]?' class="num"':'')+'>'+c[1]+(AR.s===c[0]&&c[0]?(AR.d>0?' ▲':' ▼'):'')+'</th>').join('')+'</tr></thead><tbody>'+
    (rows.length?rows.slice(0,150).map((r,i)=>'<tr><td>'+esc(S.names[r.id])+'<small class="dim" style="display:block">'+esc(catOf(r.id))+' · '+fmt(r.m3)+' m³</small></td><td style="font-size:13px;white-space:nowrap">'+esc(r.f.n.split(' ')[0])+' → '+esc(r.t.n.split(' ')[0])+'</td><td class="num">'+fmt2(r.buy)+(r.est?'<small class="dim" style="display:block">estimate</small>':r.maxBuy&&r.maxBuy>r.buy*1.0001?'<small class="dim" style="display:block">avg · up to '+fmt2(r.maxBuy)+'</small>':'')+'</td><td class="num">'+fmt2(r.sell)+'</td><td class="num pos">'+fmt2(r.net)+'</td><td class="num">'+(r.m*100).toFixed(1)+'%</td><td class="num">'+fmt(r.perM3)+'</td><td class="num">'+(r.dv==null?'—':r.dv<10?r.dv.toFixed(1):fmt(r.dv))+'</td><td class="num">'+r.qty.toLocaleString()+(r.onSale!=null?'<small class="dim" style="display:block">of '+r.onSale.toLocaleString()+' listed</small>':'')+'</td><td class="num">'+short(r.invest)+'</td><td class="num"><b>'+short(r.total)+'</b></td><td><button class="ghost" data-arcalc="'+AR.rows.indexOf(r)+'" style="padding:4px 10px;font-size:13px">Calculate</button></td></tr>').join(''):'<tr><td colspan="12" class="dim">No deals pass your filters. Lower the margin or volume, or widen the routes.</td></tr>')+'</tbody>';
  $('arInfo').textContent=rows.length+' deals from '+AR.meta.n.toLocaleString()+' items · quantity comes from the real sell orders at the buy hub: it only counts units listed there that still make your minimum margin after fees and shipping (Buy shows the average price you would pay and the highest order you would need to take), capped by cargo, ISK and what sells in '+$('arDays').value+' days'+($('arSell').value==='buy'?'; instant selling walks the destination buy orders the same way':'')+' · fees use your builder pilot\'s skills';
}
