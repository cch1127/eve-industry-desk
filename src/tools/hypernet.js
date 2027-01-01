// Tools: HyperNet offer planner (selling an item as a HyperNet raffle, or buying nodes).

/* ---------- HyperNet ---------- */
// HyperCores act as the listing fee. CCP doesn't publish the exact formula: it works out to
// roughly 1 HyperCore per (20 × HyperCore price) of offer value, minimum 1. The game shows the
// exact number when you create the offer, so it can be typed in to override the estimate.
const HYPERCORE=52568,HN_MARKUPS=[0,5,10,15,20,30,50];
const HN={id:null};

function hnCores(total,corePrice){
  const typed=+$('hnCores').value;if(typed>0)return typed;
  const step=(+$('hnStep').value||0)*1e6||(corePrice?corePrice*20:0);
  return step?Math.max(1,Math.floor(total/step)):1;
}
function hnOffer(value,nodes,markup,corePrice,fee){
  const raw=value*(1+markup/100)/nodes,step=raw>=1e6?1000:1,node=Math.ceil(raw/step-1e-9)*step,total=node*nodes,cores=hnCores(total,corePrice);
  const coreIsk=cores*(corePrice||0),payout=total*(1-fee/100);
  return {node,total,cores,coreIsk,payout,net:payout-coreIsk};
}

async function hnPick(id){HN.id=id;$('hnItem').value=S.names[id]||'';await hnRun()}

async function hnRun(){
  const out=$('hnOut');
  if(!HN.id&&!(+$('hnValue').value)){out.innerHTML='<p class="dim">Pick an item, or type what it is worth.</p>';return}
  try{await prices([HN.id,HYPERCORE].filter(Boolean))}catch(e){}
  const qty=Math.max(1,+$('hnQty').value||1),p=HN.id?S.prices.get(HN.id)?.jita||{}:{};
  const sell=(p.sell||0)*qty,buy=(p.buy||0)*qty,custom=(+$('hnValue').value||0)*1e6;
  const basis=$('hnBasis').value,value=custom||(basis==='buy'?buy:sell);
  const corePrice=S.prices.get(HYPERCORE)?.jita?.sell||0;
  if(!value){out.innerHTML='<p class="dim">No Jita price for this item. Type what it is worth in the value box.</p>';return}
  const nodes=Math.max(2,Math.round(+$('hnNodes').value||8)),fee=+$('hnFee').value||0,markup=+$('hnMarkup').value||0;
  const typedNode=+$('hnNode').value;
  let o=hnOffer(value,nodes,markup,corePrice,fee);
  if(typedNode>0){const total=typedNode*nodes,cores=hnCores(total,corePrice),coreIsk=cores*corePrice,payout=total*(1-fee/100);o={node:typedNode,total,cores,coreIsk,payout,net:payout-coreIsk}}
  HN.last=o;HN.value=value;HN.nodes=nodes;
  const vsBuy=buy?o.net-buy:null,vsSell=sell?o.net-sell:null;
  // lowest node price where the offer beats selling to buy orders (or the value you typed)
  const floor=custom||buy||value;let be=Math.ceil(floor/nodes);for(let i=0;i<200;i++){const t=be*nodes,c=hnCores(t,corePrice);if(t*(1-fee/100)-c*corePrice>=floor)break;be=Math.ceil(be*1.01)}
  if(be>=1e6)be=Math.ceil(be/1000)*1000;
  const stat=(v,l,cls)=>'<div><b class="'+(cls||'')+'" style="display:block;font:800 22px/1.1 \'Exo 2\',sans-serif">'+v+'</b><small class="dim">'+l+'</small></div>';
  const cls=v=>v==null?'':v>=0?'pos':'neg';
  out.innerHTML=
    '<div style="display:flex;gap:28px;flex-wrap:wrap;margin:14px 0 6px">'+
      stat(fmt(o.node),'ISK per node ('+nodes+' nodes)')+
      stat(short(o.total),'offer total')+
      stat(o.cores+' <small style="font-size:14px">HyperCore'+(o.cores>1?'s':'')+'</small>',corePrice?short(o.coreIsk)+' ISK at Jita':'no Jita price for HyperCores')+
      stat(short(o.payout),'payout if it sells out (after '+fee+'% fee)')+
      stat(short(o.net),'after HyperCores',cls(o.net))+
      (vsBuy!=null?stat(sgn(vsBuy),'vs selling to Jita buy orders',cls(vsBuy)):'')+
      (vsSell!=null?stat(sgn(vsSell),'vs Jita sell price',cls(vsSell)):'')+
    '</div>'+
    '<p class="dim" style="font-size:13px;margin:0 0 4px">Item value used: <b>'+short(value)+'</b> ('+(custom?'typed in':basis==='buy'?'Jita buy':'Jita sell')+(qty>1?', '+qty+' items':'')+'). '+
      'Node price needed to beat '+(custom?'that value':'Jita buy')+': <b>'+fmt(be)+'</b>. '+
      'If not every node sells before the offer ends, you get the item back but lose the HyperCores'+(corePrice?' ('+short(o.coreIsk)+')':'')+'.</p>'+
    '<div class="scroll" style="margin-top:12px"><table><thead><tr><th class="num">Markup</th><th class="num">Per node</th><th class="num">Offer total</th><th class="num">HyperCores</th><th class="num">After fee and cores</th><th class="num">vs Jita buy</th><th class="num">vs Jita sell</th></tr></thead><tbody>'+
    HN_MARKUPS.map(m=>{const r=hnOffer(value,nodes,m,corePrice,fee),b=buy?r.net-buy:null,s=sell?r.net-sell:null;
      return '<tr'+(m===markup&&!typedNode?' style="background:var(--sel)"':'')+'><td class="num">'+m+'%</td><td class="num">'+fmt(r.node)+'</td><td class="num">'+short(r.total)+'</td><td class="num">'+r.cores+'</td><td class="num">'+short(r.net)+'</td><td class="num '+cls(b)+'">'+(b==null?'—':sgn(b))+'</td><td class="num '+cls(s)+'">'+(s==null?'—':sgn(s))+'</td></tr>'}).join('')+
    '</tbody></table></div>';
  hnBuyer(value);
}

// Buying nodes: chance to win and what it's worth on average
function hnBuyer(value){
  const v=(+$('hbValue').value||0)*1e6||value||HN.value||0,n=Math.max(1,+$('hbNodes').value||0),price=+$('hbPrice').value||0,mine=Math.min(n,Math.max(1,+$('hbMine').value||1));
  if(!v||!price||!n){$('hbOut').innerHTML='<p class="dim" style="margin:6px 0 0">Enter the offer\'s node count and node price.</p>';return}
  const chance=mine/n,cost=mine*price,ev=chance*v-cost,fair=v/n;
  $('hbOut').innerHTML='<p style="margin:8px 0 0">'+mine+' of '+n+' nodes = <b>'+(chance*100).toFixed(chance<0.1?1:0)+'%</b> chance to win. Cost '+short(cost)+'. '+
    'On average you '+(ev>=0?'<b class="pos">gain':'<b class="neg">lose')+' '+short(Math.abs(ev))+'</b> per offer like this. '+
    'A fair node price for a '+short(v)+' item is '+fmt(Math.floor(fair))+' ISK'+(price>fair?', this one is '+Math.round((price/fair-1)*100)+'% over.':'.')+'</p>';
}

function bindHypernet(){
  searchBox($('hnItem'),$('hnRes'),allSource,hnPick);
  let t=0;const later=()=>{clearTimeout(t);t=setTimeout(hnRun,150)};
  for(const el of $('hnCard').querySelectorAll('input:not(#hnItem),select'))el.addEventListener('input',later);
  for(const el of $('hbCard').querySelectorAll('input'))el.addEventListener('input',()=>hnBuyer(0));
  $('hbUse').onclick=()=>{if(!HN.last)return;$('hbNodes').value=HN.nodes;$('hbPrice').value=HN.last.node;hnBuyer(HN.value)};
}
