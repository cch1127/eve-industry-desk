// Price history charts.

/* ---------- price history ---------- */
const HIST=new Map();
async function history(reg,type){
  const k=reg+':'+type,c=HIST.get(k);if(c&&Date.now()-c.t<6*36e5)return c.d;
  const d=await esi('/markets/'+reg+'/history?type_id='+type);HIST.set(k,{t:Date.now(),d});return d;
}
function chartSVG(data,w){
  const h=190,pt=14,pb=50,pl=4,pr=4,ph=h-pt-pb,vh=36;
  const xs=i=>pl+(w-pl-pr)*(data.length<2?0.5:i/(data.length-1));
  const lo=Math.min(...data.map(d=>d.lowest??d.average)),hi=Math.max(...data.map(d=>d.highest??d.average)),rng=hi-lo||hi||1;
  const ys=v=>pt+ph-(v-lo)/rng*ph,vmax=Math.max(1,...data.map(d=>d.volume));
  const band='M'+data.map((d,i)=>xs(i).toFixed(1)+','+ys(d.highest??d.average).toFixed(1)).join('L')+'L'+data.map((d,i)=>xs(i).toFixed(1)+','+ys(d.lowest??d.average).toFixed(1)).reverse().join('L')+'Z';
  const line='M'+data.map((d,i)=>xs(i).toFixed(1)+','+ys(d.average).toFixed(1)).join('L');
  const bw=Math.max(1,(w-pl-pr)/data.length-1);
  const bars=data.map((d,i)=>'<rect x="'+(xs(i)-bw/2).toFixed(1)+'" y="'+(h-6-d.volume/vmax*vh).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+(d.volume/vmax*vh).toFixed(1)+'" style="fill:var(--bar)"><title>'+esc(d.date)+': '+d.volume.toLocaleString()+' traded</title></rect>').join('');
  const dots=data.map((d,i)=>'<circle cx="'+xs(i).toFixed(1)+'" cy="'+ys(d.average).toFixed(1)+'" r="6" fill="transparent"><title>'+esc(d.date)+': avg '+fmt2(d.average)+' (low '+fmt2(d.lowest)+', high '+fmt2(d.highest)+')</title></circle>').join('');
  return '<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Price and volume history"><path d="'+band+'" style="fill:var(--teal)" opacity=".13"/><path d="'+line+'" fill="none" style="stroke:var(--teal)" stroke-width="2"/>'+bars+dots+
    '<text x="'+(w-4)+'" y="12" text-anchor="end" style="fill:var(--dim)" font-size="11">'+esc(short(hi))+'</text><text x="'+(w-4)+'" y="'+(pt+ph)+'" text-anchor="end" style="fill:var(--dim)" font-size="11">'+esc(short(lo))+'</text>'+
    '<text x="4" y="'+(h-vh-12)+'" style="fill:var(--dim)" font-size="11">'+esc(data[0].date)+'</text><text x="'+(w-4)+'" y="'+(h-vh-12)+'" text-anchor="end" style="fill:var(--dim)" font-size="11">'+esc(data[data.length-1].date)+'</text></svg>';
}
const HISTREQ={};
async function showHistory(el,type,hk,days,extra){
  const key=type+':'+hk+':'+days;HISTREQ[el.id]=key;
  const hub=HUBS.find(h=>h.k===hk)||HUBS[0];
  if(!type){el.innerHTML='';return}
  el.innerHTML='<p class="dim">Loading market history…</p>';
  let d;try{d=await history(hub.reg,type)}catch(e){if(HISTREQ[el.id]===key)el.innerHTML='<p class="dim">No market history available.</p>';return}
  if(HISTREQ[el.id]!==key)return;
  const data=d.slice(-days);if(!data.length){el.innerHTML='<p class="dim">No trades in '+esc(hub.n.split(' ')[0])+'\'s region in this period.</p>';return}
  const w=Math.max(320,el.clientWidth||700),last=data[data.length-1].average,ago=n=>{const x=d[d.length-1-n];return x?x.average:null};
  const ch=n=>{const a=ago(n);return a?((last-a)/a*100):null},vol30=d.slice(-30).reduce((a,x)=>a+x.volume,0)/30,vol7=d.slice(-7).reduce((a,x)=>a+x.volume,0)/7;
  const pc=v=>v==null?'—':'<b class="'+(v<0?'neg':'pos')+'">'+(v>=0?'+':'')+v.toFixed(1)+'%</b>';
  el.innerHTML=chartSVG(data,w)+'<div class="hs"><span>Last average <b>'+fmt2(last)+'</b></span><span>7 days '+pc(ch(7))+'</span><span>30 days '+pc(ch(30))+'</span><span>90 days '+pc(ch(90))+'</span><span>Volume <b>'+fmt(vol30)+'</b>/day (30d), <b>'+fmt(vol7)+'</b>/day (7d)'+(vol7>vol30*1.3?' <span class="pos">rising</span>':vol7<vol30*0.7?' <span class="neg">falling</span>':'')+'</span>'+(extra?extra(vol30):'')+'<span class="dim">'+esc(hub.n.split(' ')[0])+' region</span></div>';
}
function histSetup(){for(const id of ['hHub','hHub2'])if(!$(id).options.length)$(id).innerHTML=HUBS.map(h=>'<option value="'+h.k+'">'+esc(h.n)+'</option>').join('')}
function buildHistory(){
  histSetup();if(!cur){$('histCard').hidden=true;return}$('histCard').hidden=false;
  const out=S.products.get(cur.pid)?.qty*Math.max(1,+$('runs').value||1);
  showHistory($('histBuild'),cur.pid,$('hHub').value,+$('hRange').value,vol=>vol?'<span>Your '+fmt(out)+' units ≈ <b>'+(out/vol).toFixed(1)+' days</b> of trading</span>':'');
}
