// Tools: market cost calculator.

/* ---------- market cost calculator ---------- */
const MC={id:null};
function mcRun(){
  if(!$('mcFrom').options.length){const o=HUBS.map(h=>'<option value="'+h.k+'">'+esc(h.n)+'</option>').join('');$('mcFrom').innerHTML=o;$('mcTo').innerHTML=o+'<option value="struct">Player structure (enter broker fee)</option>'}
  const id=MC.id;if(!id){return}
  const q=Math.max(1,+$('mcQty').value||1),from=$('mcFrom').value,to=$('mcTo').value,acq=$('mcAcq').value,sellMode=$('mcSell').value;
  const px=(t,hk,k)=>{const p=S.prices.get(t)?.[hk];return p?p[k]:null};
  const num=id=>+$(id).value||0,optNum=id=>$(id).value===''?null:+$(id).value;
  // 1. acquisition
  let unit=null,buyBroker=0;
  if(acq==='own')unit=num('mcCost');
  else if(acq==='sell')unit=px(id,from,'sell');
  else{unit=px(id,from,'buy');if(unit!=null)buyBroker=unit*q*brokerFor(from)/100}
  if(unit==null){$('mcKpi').innerHTML='<p class="dim">No '+(acq==='buy'?'buy':'sell')+' orders for '+esc(S.names[id])+' at '+esc(HUBS.find(h=>h.k===from).n)+'. Pick another hub or enter your own cost.</p>';$('mcWf').innerHTML='';$('mcHubs').innerHTML='';return}
  const acqT=unit*q,vol=(S.tv[id]||0)*q;
  const shipFor=dest=>{const ship=$('mcShip').value;if(ship==='none'||dest===from)return{c:0,coll:0,l:dest===from?'Same hub, no shipping':'No shipping'};
    if(ship==='flat')return{c:num('mcFlat'),coll:0,l:'Flat shipping'};
    if(ship==='self'){const trips=Math.max(1,Math.ceil(vol/Math.max(1,num('mcCap'))));return{c:trips*num('mcTrip'),coll:0,l:trips+' trip'+(trips===1?'':'s')+' × '+short(num('mcTrip'))}}
    const reward=Math.max(num('mcMin'),vol*num('mcRate')),coll=acqT*num('mcColl')/100;return{c:reward,coll,l:'Courier: '+fmt(vol)+' m³ × '+fmt(num('mcRate'))+(vol*num('mcRate')<num('mcMin')?' (minimum reward)':'')}};
  const extras=(acqT+0)*(num('mcRisk')/100)+acqT*num('mcCap2')/100*num('mcDays')+num('mcOther');
  const brokerAt=hk=>optNum('mcBroker')??(hk==='struct'?0:brokerFor(hk));
  const taxPct=optNum('mcTax')??salesTax();
  const feesPct=hk=>(sellMode==='sell'?brokerAt(hk)+num('mcRel')*num('mcRelFee'):0)+taxPct; // % of the sale price
  const evalAt=hk=>{const sh=shipFor(hk),cost=acqT+buyBroker+sh.c+sh.coll+extras,f=feesPct(hk)/100,cu=cost/q;
    const be=f<1?cu/(1-f):null,tgt=(1-f-num('mcMargin')/100)>0?cu/(1-f-num('mcMargin')/100):null;
    const mkt=hk==='struct'?null:(sellMode==='sell'?px(id,hk,'sell'):px(id,hk,'buy'));
    const net=mkt==null?null:mkt*(1-f)*q-cost;
    return{sh,cost,cu,f,be,tgt,mkt,net,roi:net==null?null:net/cost}};
  const r=evalAt(to),hubName=to==='struct'?'your structure':HUBS.find(h=>h.k===to).n;
  $('mcKpi').innerHTML=[[fmt2(r.be),'break-even price per unit',''],[fmt2(r.tgt),'price for '+num('mcMargin')+'% margin',''],[r.mkt==null?'—':fmt2(r.mkt),(sellMode==='sell'?'lowest sell':'highest buy')+' at '+hubName,''],[r.net==null?'—':short(r.net),'profit at that price'+(r.roi!=null?' ('+(r.roi*100).toFixed(1)+'% return)':''),r.net==null?'':r.net<0?'neg':'pos'],[fmt(vol)+' m³',fmt(q)+' × '+esc(S.names[id])+' (packaged)','']].map(x=>'<div><b class="'+x[2]+'">'+x[0]+'</b><small>'+x[1]+'</small></div>').join('');
  // waterfall at market price (or break-even if no market)
  const P=r.mkt??r.be,rev=P*q,bro=sellMode==='sell'?rev*brokerAt(to)/100:0,rel=sellMode==='sell'?rev*num('mcRel')*num('mcRelFee')/100:0,tax=rev*taxPct/100;
  const items=[['Purchase / build',acqT,fmt(q)+' × '+fmt2(unit)],['Buy order broker fee',buyBroker,acq==='buy'?brokerFor(from).toFixed(2)+'%':''],['Shipping',r.sh.c,r.sh.l],['Collateral fee',r.sh.coll,r.sh.coll?num('mcColl')+'% of '+short(acqT):''],['Loss risk',acqT*num('mcRisk')/100,num('mcRisk')?num('mcRisk')+'%':''],['Capital tied up',acqT*num('mcCap2')/100*num('mcDays'),num('mcCap2')?num('mcCap2')+'%/day × '+num('mcDays')+' days':''],['Other costs',num('mcOther'),''],
    ['Sell order broker fee',bro,sellMode==='sell'?brokerAt(to).toFixed(2)+'% at '+hubName:''],['Price updates',rel,sellMode==='sell'&&num('mcRel')?num('mcRel')+' × '+num('mcRelFee')+'%':''],['Sales tax',tax,taxPct.toFixed(2)+'%']].filter(x=>x[1]>0||x[0]==='Purchase / build'||x[0]==='Sales tax');
  const all=items.reduce((a,x)=>a+x[1],0),mx=Math.max(...items.map(x=>x[1]),1);
  $('mcWf').innerHTML='<div class="wf"><span class="h">Cost</span><span class="h num">Total</span><span class="h num">Per unit</span>'+items.map(x=>'<span>'+esc(x[0])+(x[2]?' <span class="dim" style="font-size:12px">'+esc(x[2])+'</span>':'')+'</span><span class="num">'+fmt(x[1])+'</span><span class="num dim">'+fmt2(x[1]/q)+'</span><div class="bar"><i style="width:'+(x[1]/mx*100)+'%"></i></div>').join('')+
    '<span class="t">All costs</span><span class="t num">'+fmt(all)+'</span><span class="t num">'+fmt2(all/q)+'</span>'+
    '<span>Sale '+(r.mkt!=null?'at market':'at break-even')+' ('+fmt2(P)+' each)</span><span class="num">'+fmt(rev)+'</span><span class="num dim">'+fmt2(P)+'</span>'+
    '<span class="t">Profit</span><span class="t num '+(rev-all<0?'neg':'pos')+'">'+fmt(rev-all)+'</span><span class="t num '+(rev-all<0?'neg':'pos')+'">'+fmt2((rev-all)/q)+'</span></div>'+
    '<p class="dim" style="font-size:12.5px;margin:10px 0 0">Fees on the sale ('+(r.f*100).toFixed(2)+'% of the price) are why break-even is above your cost per unit of '+fmt2(r.cu)+'.</p>';
  $('mcHubs').innerHTML='<thead><tr><th>Sell at</th><th class="num">Shipping</th><th class="num">Break-even</th><th class="num">Market</th><th class="num">Profit</th></tr></thead><tbody>'+HUBS.map(h=>{const x=evalAt(h.k);return '<tr'+(h.k===to?' style="background:var(--sel)"':'')+'><td>'+esc(h.n)+'</td><td class="num">'+short(x.sh.c+x.sh.coll)+'</td><td class="num">'+fmt2(x.be)+'</td><td class="num">'+fmt2(x.mkt)+'</td><td class="num '+(x.net==null?'dim':x.net<0?'neg':'pos')+'">'+(x.net==null?'—':short(x.net))+'</td></tr>'}).join('')+'</tbody>';
}
async function mcPick(id){MC.id=id;$('mcItem').value=S.names[id]||'';try{await prices([id])}catch(e){}mcRun();mcHist()}
function mcHist(){if(!MC.id)return;const to=$('mcTo').value;showHistory($('histMc'),MC.id,to==='struct'?$('mcFrom').value:to,90,vol=>{const q=+$('mcQty').value||0;return vol?'<span>Your '+fmt(q)+' ≈ <b>'+(q/vol).toFixed(1)+' days</b> of trading</span>':''})}
