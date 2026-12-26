// The Orders page and undercut checks.

/* ---------- market orders ---------- */
// Each order is checked against the public order book at its own station or structure
const OV={k:'all',s:'val',d:-1};let oChecking=false;
const BOOK=new Map(); // "region:type" -> {t, at: Map(location -> {sell,buy,ns,nb})}
const TRIED=new Map(); // "region:type" -> last attempt time, so failures aren't retried in a loop
const bookDue=(k,now)=>now-(TRIED.get(k)||0)>5*60e3&&(!BOOK.has(k)||now-BOOK.get(k).t>5*60e3);
async function fetchBook(region,type){
  const at=new Map(); // location -> [[order_id, price, is_buy]]
  for(let page=1;page<30;page++){
    const arr=await esi('/markets/'+region+'/orders?order_type=all&type_id='+type+'&page='+page);
    for(const x of arr)(at.get(x.location_id)||at.set(x.location_id,[]).get(x.location_id)).push([x.order_id,x.price,x.is_buy_order]);
    if(arr.length<1000)break;
  }
  BOOK.set(region+':'+type,{t:Date.now(),at});
}
const SBOOK=new Map(); // structure id -> {t, byType: Map(type -> [[order_id, price, is_buy]])}
async function fetchStructBook(sid){
  const owners=[...new Set((PI.orders||[]).filter(o=>o.location_id===sid).map(o=>o.owner))];
  const chars=[...owners.map(id=>PI.chars.find(c=>c.id===id)),...PI.chars].filter(c=>c&&hasScope(c,'esi-markets.structure_markets.v1')&&c.scopes);
  for(const ch of [...new Set(chars)]){
    try{const all=await authAll(ch,'/markets/structures/'+sid);const byType=new Map();
      for(const x of all)(byType.get(x.type_id)||byType.set(x.type_id,[]).get(x.type_id)).push([x.order_id,x.price,x.is_buy_order]);
      SBOOK.set(sid,{t:Date.now(),byType});return}
    catch(e){log('info','Structure market '+sid+' not readable by '+ch.name+': '+e.message)}
  }
  SBOOK.set(sid,{t:Date.now(),byType:null});
}
function tickStep(p){return p<100?0.01:Math.pow(10,Math.floor(Math.log10(p))-3)} // EVE allows 4 significant digits
function orderStatus(o){
  let list=null;
  if(o.location_id>1e12&&SBOOK.has(o.location_id)){const sb=SBOOK.get(o.location_id);if(sb.byType)list=sb.byType.get(o.type_id)||[]}
  if(!list){const b=BOOK.get(o.region_id+':'+o.type_id);
    if(!b)return{t:'na',l:oChecking?'Checking…':'Not checked'};
    list=b.at.get(o.location_id);
    if(!list)return{t:'na',l:o.location_id>1e12?(SBOOK.has(o.location_id)?'No access to this market':'Market not public'):'No market data'}}
  const mine=new Set((PI.orders||[]).map(x=>x.order_id));
  const self=list.find(x=>x[0]===o.order_id),my=self?self[1]:o.price; // the live price, in case you changed it in game
  const rivals=list.filter(x=>!mine.has(x[0])&&x[2]===!!o.is_buy_order).map(x=>x[1]);
  if(!rivals.length)return{t:'best',l:o.is_buy_order?'Only buy order here':'Only seller here',my};
  if(o.is_buy_order){const best=Math.max(...rivals);if(best>my+1e-6){const st=tickStep(best);return{t:'under',l:'Outbid by '+fmt2(best-my),best,my,sug:+(best+st).toFixed(2)}}return{t:'best',l:'Top buy order',my,best}}
  const best=Math.min(...rivals);if(best<my-1e-6){const st=tickStep(best);return{t:'under',l:'Undercut by '+fmt2(my-best),best,my,sug:+(best-st).toFixed(2)}}
  return{t:'best',l:'Lowest sell order',my,best};
}
async function checkOrderPrices(force){
  if(oChecking||!PI.orders?.length)return;
  const now=Date.now(),pairs=[...new Set(PI.orders.map(o=>o.region_id+':'+o.type_id))].filter(k=>force||bookDue(k,now));
  for(const k of pairs)TRIED.set(k,now);
  const sids=[...new Set(PI.orders.filter(o=>o.location_id>1e12).map(o=>o.location_id))].filter(id=>force||!SBOOK.has(id)||now-SBOOK.get(id).t>5*60e3);
  for(const id of sids){try{await fetchStructBook(id)}catch(e){log('warn','Structure market '+id,e)}}
  if(!pairs.length){renderOrders();return}
  oChecking=true;renderOrders();
  let n=0,fail=0;
  await pool(pairs,6,async k=>{const [r,t]=k.split(':');try{await fetchBook(r,t)}catch(e){fail++;log('warn','Market check failed for '+(S.names[t]||t),e)}
    if(++n%10===0)status('Checking order prices… '+n+'/'+pairs.length)});
  oChecking=false;
  status(fail?'Checked prices ('+fail+' item'+(fail===1?'':'s')+' failed, see Logs)':'Order prices checked');
  renderOrders();alertOrders();
}
function renderOrders(){
  const all=PI.orders,many=PI.chars.length>1;
  if(!all){$('otab').tHead.innerHTML='';$('otab').tBodies[0].innerHTML='<tr><td class="dim">'+(PI.chars.length?'Syncing…':'Connect a pilot on the Pilots page to see orders.')+'</td></tr>';$('osum').innerHTML='';return}
  const ow=$('oOwner').value,t=$('oq').value.trim().toLowerCase(),now=Date.now();
  const base=all.filter(o=>(ow==='all'||String(o.owner)===ow)).map(o=>{const exp=new Date(o.issued).getTime()+o.duration*864e5;
    return {...o,n:S.names[o.type_id]||'Type '+o.type_id,on:ownerName(o.owner),loc:locLabel(o.location_id),exp,val:o.is_buy_order?(o.escrow||0):o.price*o.volume_remain,st:orderStatus(o)}});
  const counts={all:base.length,sell:base.filter(o=>!o.is_buy_order).length,buy:base.filter(o=>o.is_buy_order).length};
  for(const b of $('oKind').querySelectorAll('button')){b.setAttribute('aria-pressed',b.dataset.k===OV.k);b.querySelector('small').textContent=counts[b.dataset.k]}
  const rows=base.filter(o=>(OV.k==='all'||(OV.k==='buy')===o.is_buy_order)&&(!t||o.n.toLowerCase().includes(t)||o.loc.toLowerCase().includes(t)));
  const sellV=base.filter(o=>!o.is_buy_order).reduce((a,o)=>a+o.val,0),escV=base.filter(o=>o.is_buy_order).reduce((a,o)=>a+o.val,0),buyTot=base.filter(o=>o.is_buy_order).reduce((a,o)=>a+o.price*o.volume_remain,0);
  const under=base.filter(o=>o.st.t==='under').length;
  $('osum').innerHTML=[[short(sellV)+' ISK','listed in sell orders',''],[short(escV)+' ISK','held in buy escrow · '+short(buyTot)+' to fill',''],[String(under),under===1?'order undercut or outbid':'orders undercut or outbid',under?'neg':''],[String(base.length),'active orders','']].map(x=>'<div><b class="'+x[2]+'">'+esc(x[0])+'</b><small>'+esc(x[1])+'</small></div>').join('');
  const cols=[['n','Item'],...(many?[['own','Pilot']]:[]),['side','Side'],['price','Price','num'],['rem','Remaining','num'],['val','Value','num'],['st','Status'],['loc','Location'],['exp','Expires','num']];
  $('otab').tHead.innerHTML='<tr>'+cols.map(c=>'<th data-s="'+c[0]+'"'+(c[2]?' class="num"':'')+(OV.s===c[0]?' aria-sort="'+(OV.d>0?'ascending':'descending')+'"':'')+'>'+c[1]+'</th>').join('')+'</tr>';
  const key={n:o=>o.n.toLowerCase(),own:o=>o.on.toLowerCase(),side:o=>o.is_buy_order?1:0,price:o=>o.price,rem:o=>o.volume_remain,val:o=>o.val,st:o=>o.st.t==='under'?0:o.st.t==='best'?1:2,loc:o=>o.loc.toLowerCase(),exp:o=>o.exp}[OV.s]||(o=>o.val);
  rows.sort((a,b)=>{const x=key(a),y=key(b);return (x<y?-1:x>y?1:0)*OV.d||a.n.localeCompare(b.n)});
  const noScope=PI.chars.length&&![...(PI.summary||new Map()).values()].some(x=>x.ordersOk);
  $('otab').tBodies[0].innerHTML=rows.length?rows.map(o=>{const left=(o.exp-now)/1e3;
    return '<tr><td>'+esc(o.n)+'</td>'+(many?'<td>'+esc(o.on)+'</td>':'')+'<td class="'+(o.is_buy_order?'side-b':'side-s')+'">'+(o.is_buy_order?'Buy':'Sell')+'</td><td class="num">'+fmt2(o.price)+(o.st.t==='under'?'<small>best '+fmt2(o.st.best)+'</small>':'')+'</td><td class="num">'+o.volume_remain.toLocaleString()+'<small>of '+o.volume_total.toLocaleString()+'</small></td><td class="num">'+fmt(o.val)+(o.is_buy_order?'<small>escrow</small>':'')+'</td><td><span class="tag '+o.st.t+'">'+esc(o.st.l)+'</span>'+(o.st.sug!=null?'<small>relist at '+fmt2(o.st.sug)+'</small>':'')+'</td><td style="font-size:13.5px;max-width:240px">'+esc(o.loc)+'</td><td class="num">'+(left>0?dur(left):'expired')+'</td></tr>'}).join(''):'<tr><td colspan="'+cols.length+'" class="dim">'+(all.length?'No orders match.':noScope?'No orders yet. If you have orders in game, add the esi-markets.read_character_orders.v1 scope to your CCP app and log in again (see the Pilots page).':'No active orders.')+'</td></tr>';
  if(!oChecking&&all.some(o=>bookDue(o.region_id+':'+o.type_id,now)))checkOrderPrices(false);
  renderContracts();
}
