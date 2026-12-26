// Daily price snapshots and favourite items.

/* ---------- price snapshots for "change since yesterday" (favourites and watchlist only) ---------- */
let PSNAP=null;
async function snapPrices(ids){
  if(!PSNAP)PSNAP=await readJ('price-snapshots.json',{});
  const want=new Set([...(S.settings.favs||[]),...(S.settings.watch||[]).map(w=>w.id)]),day=new Date().toISOString().slice(0,10);let ch=false;
  for(const id of ids){if(!want.has(id))continue;const p=S.prices.get(id);if(!p)continue;const e=PSNAP[id]=PSNAP[id]||{};
    if(!e[day]){e[day]={};for(const h of HUBS)e[day][h.k]=[p[h.k]?.sell??null,p[h.k]?.buy??null];ch=true}
    const days=Object.keys(e).sort();while(days.length>8)delete e[days.shift()]}
  if(ch)writeJ('price-snapshots.json',PSNAP);
}
function priceChange(id,hub,side){ // % change of today's price vs the last snapshot before today
  const e=PSNAP?.[id],p=S.prices.get(id)?.[hub]?.[side];if(!e||p==null)return null;const today=new Date().toISOString().slice(0,10);
  const prev=Object.keys(e).filter(d=>d<today).sort().pop();if(!prev)return null;const o=e[prev][hub]?.[side==='sell'?0:1];if(!o)return null;return (p-o)/o*100;
}
const chgHtml=c=>c==null?'<span class="dim">—</span>':'<span class="'+(c>0.05?'pos':c<-0.05?'neg':'dim')+'">'+(c>0?'▲ +':c<0?'▼ ':'')+c.toFixed(1)+'%</span>';

/* ---------- favourite items (Hub prices) ---------- */
const favs=()=>S.settings.favs||(S.settings.favs=[]);
async function renderFavs(){
  const box=$('favBox');if(!box)return;const list=favs();
  $('favStar').hidden=!HUBLAST;if(HUBLAST){const on=list.includes(HUBLAST);$('favStar').textContent=on?'★ Favourite':'☆ Add to favourites';$('favStar').classList.toggle('on',on)}
  if(!list.length){box.innerHTML='<p class="dim" style="margin:0">Star an item below to keep it here with today\'s prices.</p>';return}
  try{await prices(list)}catch(e){}
  box.innerHTML='<div class="scroll"><table><thead><tr><th>Item</th><th class="num">Jita sell</th><th class="num">vs yesterday</th><th class="num">Jita buy</th><th class="num">Cheapest hub</th><th></th></tr></thead><tbody>'+
    list.map(id=>{const p=S.prices.get(id)||{},best=HUBS.filter(h=>p[h.k]?.sell!=null).sort((a,b)=>p[a.k].sell-p[b.k].sell)[0];
      return '<tr data-fav="'+id+'" style="cursor:pointer"><td>'+esc(S.names[id]||id)+'</td><td class="num">'+(p.jita?.sell!=null?fmt2(p.jita.sell):'—')+'</td><td class="num">'+chgHtml(priceChange(id,'jita','sell'))+'</td><td class="num">'+(p.jita?.buy!=null?fmt2(p.jita.buy):'—')+'</td><td class="num">'+(best?esc(best.n.split(' ')[0])+' '+fmt2(p[best.k].sell):'—')+'</td><td><button class="ghost" data-unfav="'+id+'" style="padding:3px 10px;font-size:12px">Remove</button></td></tr>'}).join('')+'</tbody></table></div>';
}
