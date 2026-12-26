// The Planets (PI) page.

/* ---------- planets ---------- */
const PI_BASE={0:5,1:400,2:7200,3:60000,4:1200000};
function piTier(id,seen=0){const sc=S.schemByOut.get(id);if(!sc||seen>5)return 0;return 1+Math.max(...sc.in.map(([x])=>piTier(x,seen+1)))}
async function renderPI(){
  if(!$('piHub').options.length)$('piHub').innerHTML=HUBS.map(h=>'<option value="'+h.k+'">Prices: '+esc(h.n)+'</option>').join('');
  const hk=$('piHub').value,ow=$('piOwner').value;
  const ds=[...PI.data].filter(([id])=>ow==='all'||String(id)===ow);
  const ids=new Set();for(const [,d] of ds)for(const c of d.colonies||[])for(const p of c.pins||[]){if(p.extractor_details?.product_type_id)ids.add(p.extractor_details.product_type_id);for(const x of p.contents||[])ids.add(x.type_id);const sc=p.schematic_id&&S.schem[p.schematic_id];if(sc?.out)ids.add(sc.out[0])}
  for(const sc of Object.values(S.schem||{})){if(sc.out)ids.add(sc.out[0]);for(const [x] of sc.in)ids.add(x)}
  try{await prices([...ids])}catch(e){log('warn','PI prices',e)}
  const pr=(id,m)=>{const p=S.prices.get(id)?.[hk];return p?(m==='buy'?p.buy:p.sell):null};
  const now=Date.now();let cols=0,ext=0,expired=0,soon=0,store=0,daily=0;
  const html=[];
  for(const [cid,d] of ds){if(!d.planetsOk&&!(d.colonies||[]).length)continue;
    for(const c of d.colonies||[]){cols++;
      const ex=(c.pins||[]).filter(p=>p.extractor_details),fac=(c.pins||[]).filter(p=>p.schematic_id),stor=new Map();
      for(const p of c.pins||[])for(const x of p.contents||[])stor.set(x.type_id,(stor.get(x.type_id)||0)+x.amount);
      const exRows=ex.map(p=>{ext++;const e=p.extractor_details,left=p.expiry_time?(new Date(p.expiry_time)-now)/1e3:0,perH=e.cycle_time?e.qty_per_cycle/e.cycle_time*3600:0;
        if(left<=0)expired++;else if(left<12*3600)soon++;else daily+=perH*24*(pr(e.product_type_id,'buy')||0);
        if(left>0&&left<12*3600)daily+=perH*24*(pr(e.product_type_id,'buy')||0);
        return '<tr><td>'+esc(S.names[e.product_type_id]||'Extractor')+'</td><td class="num">'+fmt(perH)+'/h</td><td class="'+(left<=0?'neg':left<12*3600?'side-b':'')+'">'+(left<=0?'Stopped':cdh(p.expiry_time,'Stopped',left<12*3600?'Ends in ':'Runs '))+'</td></tr>'}).join('');
      const fg=new Map();for(const p of fac){const sc=S.schem[p.schematic_id];const k=sc?.out?.[0]||0;fg.set(k,(fg.get(k)||{n:0,sc}));fg.get(k).n++}
      const facRows=[...fg].map(([k,x])=>'<tr><td>'+esc(S.names[k]||x.sc?.n||'Factory')+'</td><td class="num">'+x.n+' × '+(x.sc?(x.sc.out[1]*3600/x.sc.cycle).toFixed(x.sc.cycle>3600?2:0):'?')+'/h</td><td></td></tr>').join('');
      let sv=0;const stRows=[...stor].sort((a,b)=>b[1]*(pr(b[0],'buy')||0)-a[1]*(pr(a[0],'buy')||0)).map(([id,q])=>{const v=q*(pr(id,'buy')||0);sv+=v;return '<tr><td>'+esc(S.names[id]||id)+'</td><td class="num">'+fmt(q)+'</td><td class="num">'+short(v)+'</td></tr>'}).join('');store+=sv;
      const sysN=S.sysById?.get(c.solar_system_id)?.n||'';
      html.push('<div class="colony"><h3>'+esc(S.locs?.[c.planet_id]?.n||(sysN+' planet'))+' <span class="dim" style="font-weight:400;font-size:13px">'+esc(c.planet_type||'')+'</span></h3><div class="meta">'+esc(ownerName(cid))+' · command center level '+c.upgrade_level+' · '+c.num_pins+' structures · data from '+(c.last_update?dur((now-new Date(c.last_update))/1e3)+' ago':'—')+'</div><div class="cgrid">'+
        '<div><b style="font-size:13px">Extractors</b><table>'+(exRows||'<tr><td class="dim">None</td></tr>')+'</table></div>'+
        '<div><b style="font-size:13px">Factories</b><table>'+(facRows||'<tr><td class="dim">None</td></tr>')+'</table></div>'+
        '<div><b style="font-size:13px">Storage · '+short(sv)+' ISK</b><table>'+(stRows||'<tr><td class="dim">Empty</td></tr>')+'</table></div></div></div>')}}
  const anyOk=ds.some(([,d])=>d.planetsOk);
  $('piCols').innerHTML=html.join('')||'<p class="dim">'+(anyOk?'No colonies.':'No colony data. Tick "Planetary industry" on the Pilots page, add esi-planets.manage_planets.v1 to your CCP app, and log in again.')+'</p>';
  $('piSum').innerHTML=[[String(cols),'colonies'],[String(ext),'extractors'],[String(expired),'stopped',expired?'neg':''],[String(soon),'ending within 12h',soon?'side-b':''],[short(store),'ISK in storage'],[short(daily),'ISK/day extracted (about)']].map(x=>'<div><b class="'+(x[2]||'')+'" style="display:block;font:800 22px/1.1 \'Exo 2\',sans-serif">'+esc(x[0])+'</b><small class="dim">'+esc(x[1])+'</small></div>').join('');
  // production profit table
  const tax=(+$('piTax').value||0)/100,tierF=$('piTier').value,rows=[],sup=S.settings.piSupply||{},same=!!S.settings.piSame;
  for(const el of document.querySelectorAll('#piSupply [data-sup]'))el.checked=!!sup[el.dataset.sup];$('piSame').checked=same;
  {const n=[0,1,2,3].filter(k=>sup[k]).length;$('piSupAll').checked=n===4;$('piSupAll').indeterminate=n>0&&n<4}
  for(const [out,sc] of (S.schemByOut||new Map())){const tier=piTier(out);if(tierF!=='all'&&String(tier)!==tierF)continue;
    let cost=0,ok=true,imp=0,inVal=0,valOk=true;
    for(const [x,q] of sc.in){const t=piTier(x),mine=!!sup[t];
      if(!mine){const u=pr(x,'sell');if(u==null){ok=false;break}cost+=u*q}
      if(!(mine&&same))imp+=q*PI_BASE[t]*tax*0.5;
      const b=pr(x,'buy');if(b==null)valOk=false;else inVal+=b*q}
    const ou=pr(out,'buy');if(!ok||ou==null)continue;
    const rev=ou*sc.out[1],exp=sc.out[1]*PI_BASE[tier]*tax,profit=rev-cost-imp-exp,k=86400/sc.cycle;
    const gain=valOk?rev-exp-imp-inVal:null;
    rows.push({out,tier,sc,profit,day:profit*k,gainDay:gain==null?null:gain*k})}
  rows.sort((a,b)=>b.day-a.day);
  $('piCalc').tBodies[0].innerHTML=rows.map(r=>'<tr><td>'+esc(S.names[r.out]||r.sc.n)+'</td><td>P'+r.tier+'</td><td style="font-size:13px">'+r.sc.in.map(([x,q])=>q+' × '+esc(S.names[x]||x)+(sup[piTier(x)]?' <span class="pos" style="font-size:11.5px">(yours)</span>':'')).join(', ')+'</td><td class="num">'+r.sc.out[1]+' per '+(r.sc.cycle/3600>=1?(r.sc.cycle/3600)+'h':(r.sc.cycle/60)+'m')+'</td><td class="num '+(r.profit<0?'neg':'pos')+'">'+fmt(r.profit)+'</td><td class="num '+(r.day<0?'neg':'pos')+'"><b>'+short(r.day)+'</b></td><td class="num '+(r.gainDay==null?'dim':r.gainDay<0?'neg':'pos')+'">'+(r.gainDay==null?'—':short(r.gainDay))+'</td></tr>').join('')||'<tr><td colspan="7" class="dim">No prices yet.</td></tr>';
}
