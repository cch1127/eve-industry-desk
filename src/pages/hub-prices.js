// The Hub prices page: compare one item across the trade hubs.

/* ---------- hub compare ---------- */
let HUBLAST=null;
async function showHub(id){
  histSetup();HUBLAST=id;setTimeout(renderFavs,0);showHistory($('histHubs'),id,$('hHub2').value,90);
  $('hq').value='';$('hname').textContent=S.names[id]||'Type '+id;
  const tb=$('htab').tBodies[0];tb.innerHTML='<tr><td colspan="6" class="dim">Loading…</td></tr>';
  try{const p=(await prices([id],true))[id];
    const sells=HUBS.map(h=>p[h.k].sell).filter(x=>x!=null),buys=HUBS.map(h=>p[h.k].buy).filter(x=>x!=null);
    const mn=Math.min(...sells),mx=Math.max(...buys);
    tb.innerHTML=HUBS.map(h=>{const x=p[h.k],sp=x.sell&&x.buy?(x.sell-x.buy)/x.sell*100:null;
      return '<tr><td>'+esc(h.n)+'</td><td class="num'+(x.sell===mn?' low':'')+'">'+fmt2(x.sell)+'</td><td class="num'+(x.buy===mx?' low':'')+'">'+fmt2(x.buy)+'</td><td class="num">'+(sp==null?'—':sp.toFixed(1)+'%')+'</td><td class="num">'+fmt(x.sv)+'</td><td class="num">'+fmt(x.bv)+'</td></tr>'}).join('');
  }catch(e){tb.innerHTML='<tr><td colspan="6" class="neg">'+esc(e.message)+'</td></tr>'}
}
