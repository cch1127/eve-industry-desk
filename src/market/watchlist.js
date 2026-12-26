// The price watchlist.

/* ---------- price watchlist ---------- */
const watches=()=>S.settings.watch||(S.settings.watch=[]);
let WPICK=null,wLast=0;
const wPrice=w=>{const p=S.prices.get(w.id)?.[w.hub];return p?p[w.side]:null};
const wHit=(w,v)=>v!=null&&(w.op==='below'?v<w.price:v>w.price);
function renderWatch(){
  if(!$('wTab'))return;const list=watches(),hub=k=>HUBS.find(h=>h.k===k)?.n||k;
  $('wTab').innerHTML=list.length?'<thead><tr><th>Item</th><th>Hub</th><th>Watching</th><th class="num">Now</th><th class="num">vs yesterday</th><th class="num">Your price</th><th>Status</th><th></th></tr></thead><tbody>'+list.map((w,i)=>{const v=wPrice(w),hit=wHit(w,v);
    return '<tr><td>'+esc(S.names[w.id]||w.id)+'</td><td>'+esc(hub(w.hub))+'</td><td>'+(w.side==='sell'?'lowest sell':'highest buy')+' '+(w.op==='below'?'below':'above')+'</td><td class="num">'+(v==null?'—':fmt2(v))+'</td><td class="num">'+chgHtml(priceChange(w.id,w.hub,w.side))+'</td><td class="num">'+fmt2(w.price)+'</td><td class="'+(hit?'pos':'dim')+'">'+(v==null?'checking…':hit?'✓ triggered':'waiting')+'</td><td><button class="ghost" data-wrm="'+i+'" style="padding:4px 10px;font-size:13px">Remove</button></td></tr>'}).join('')+'</tbody>':'<tbody><tr><td class="dim">Nothing on your watchlist yet.</td></tr></tbody>';
}
async function checkWatch(force){
  const list=watches();if(!list.length)return;const now=Date.now();if(!force&&now-wLast<5*60e3)return;wLast=now;
  try{await prices(list.map(w=>w.id),true)}catch(e){log('warn','Watchlist prices',e);return}
  const day=new Date().toDateString();
  for(const w of list){const v=wPrice(w);if(!wHit(w,v))continue;const hub=HUBS.find(h=>h.k===w.hub)?.n||w.hub;
    alertOnce('watch:'+w.id+':'+w.hub+':'+w.side+':'+w.op+':'+w.price+':'+day,(S.names[w.id]||'Item')+' '+(w.op==='below'?'below ':'above ')+short(w.price)+' at '+hub.split(' ')[0],
      (w.side==='sell'?'Lowest sell ':'Highest buy ')+fmt2(v)+' ISK at '+hub+' (your price '+fmt2(w.price)+')','watch')}
  if($('hubsView').style.display!=='none')renderWatch();
}
