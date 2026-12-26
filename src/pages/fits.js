// The Fittings page.

/* ---------- fits and doctrines ---------- */
let FT={sel:null};
function parseEFT(text){
  const lines=text.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);if(!lines.length)return null;
  const m=/^\[(.+?),\s*(.*)\]$/.exec(lines[0]);if(!m)return null;
  const ship=nameToId(m[1]);const items=new Map(),unknown=[];
  for(const l of lines.slice(1)){if(/^\[empty/i.test(l))continue;let name=l,qty=1;const x=/^(.*?)\s+x(\d+)$/i.exec(l);if(x){name=x[1];qty=+x[2]}
    const parts=name.split(',').map(z=>z.trim());for(const [i,pn] of parts.entries()){const id=nameToId(pn.replace(/\s*\/offline$/i,''));if(id)items.set(id,(items.get(id)||0)+(i===0?qty:1));else unknown.push(pn)}}
  return{name:m[2]||m[1],ship,items,unknown};
}
function allFits(){
  const out=[];for(const [i,d] of (S.settings.doctrines||[]).entries()){const f=parseEFT(d.eft);if(f)out.push({key:'d'+i,group:'Doctrines',name:f.name,ship:f.ship,items:f.items,unknown:f.unknown,doc:i})}
  for(const [id,d] of PI.data)for(const f of d.fits||[]){const items=new Map();for(const it of f.items||[])items.set(it.type_id,(items.get(it.type_id)||0)+it.quantity);out.push({key:'f'+f.fitting_id,group:ownerName(id),name:f.name,ship:f.ship_type_id,items})}
  return out;
}
async function renderFits(){
  const fits=allFits(),groups=new Map();for(const f of fits)(groups.get(f.group)||groups.set(f.group,[]).get(f.group)).push(f);
  $('ftList').innerHTML=fits.length?[...groups].map(([g,l])=>'<div class="grp" style="color:var(--dim);font-size:12px;font-weight:600;margin:8px 8px 4px">'+esc(g)+'</div>'+l.map(f=>'<button class="ghost" data-ft="'+f.key+'" style="display:block;width:100%;text-align:left;border-color:'+(FT.sel===f.key?'var(--teal)':'transparent')+';margin-bottom:2px"><b style="font-size:14px">'+esc(f.name)+'</b><small class="dim" style="display:block">'+esc(S.names[f.ship]||'Ship')+'</small></button>').join('')).join(''):'<p class="dim" style="padding:8px">'+([...PI.data.values()].some(d=>d.fitsOk)?'No saved fittings.':'Tick "Saved fittings" on the Pilots page to load your in-game fits, or paste one below.')+'</p>';
  const f=fits.find(x=>x.key===FT.sel);if(!f)return;
  const all=new Map(f.items);if(f.ship)all.set(f.ship,(all.get(f.ship)||0)+1);
  const ids=new Set(all.keys());const walk=(t,d)=>{const b=S.products.get(t);if(!b||d>3)return;for(const m of S.mats.get(b.bp+':'+b.act)||[]){ids.add(m.id);walk(m.id,d+1)}};for(const t of all.keys())walk(t,0);
  $('ftDetail').innerHTML='<p class="dim">Pricing…</p>';try{await prices([...ids])}catch(e){}
  const n=Math.max(1,+(FT.n||1)),own=FT.own!==false,memo=new Map();let buyT=0,bestT=0,missing=0;
  const rows=[...all].map(([id,q])=>{const need=q*n,have=own?Math.min(need,PI.assets?.get(id)||0):0,qty=need-have,buy=priceOf(id),build=buildUnit(id,1,memo);
    const best=build!=null&&(buy==null||build<buy)?build:buy;if(buy==null)missing++;buyT+=(buy??0)*qty;bestT+=(best??0)*qty;return{id,q,need,have,qty,buy,build,best,choose:build!=null&&best===build}}).sort((a,b)=>(b.best??0)*b.qty-(a.best??0)*a.qty);
  FT.rows=rows;
  $('ftDetail').innerHTML='<div class="bar2"><h2 style="font-size:22px;margin-right:auto">'+esc(f.name)+' <span class="dim" style="font-weight:400;font-size:14px">'+esc(S.names[f.ship]||'')+'</span></h2>'+(f.doc!=null?'<button class="ghost" data-ftdel="'+f.doc+'">Delete doctrine</button>':'')+'</div>'+
    '<div class="opts"><div class="n" style="width:110px"><label for="ftN">Number of fits</label><input id="ftN" type="number" min="1" value="'+n+'"></div><label class="inl"><input type="checkbox" id="ftOwn"'+(own?' checked':'')+'> Subtract what my pilots own</label><button class="ghost" id="ftCopy">Copy multibuy (to buy)</button><button class="ghost" id="ftPlan">Add buildable items to plan</button></div>'+
    '<div style="display:flex;gap:28px;flex-wrap:wrap;margin:4px 0 12px">'+[[short(buyT),'buying everything'],[short(bestT),'building where cheaper','pos'],[short(buyT-bestT),'saved by building']].map(x=>'<div><b class="'+(x[2]||'')+'" style="display:block;font:800 22px/1.1 \'Exo 2\',sans-serif">'+esc(x[0])+'</b><small class="dim">'+esc(x[1])+'</small></div>').join('')+'</div>'+
    '<div class="scroll"><table><thead><tr><th>Item</th><th class="num">Per fit</th><th class="num">Need</th><th class="num">Have</th><th class="num">Buy each</th><th class="num">Build each</th><th>Cheaper</th><th class="num">Total</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+esc(S.names[r.id]||r.id)+'</td><td class="num">'+r.q+'</td><td class="num">'+fmt(r.need)+'</td><td class="num dim">'+fmt(r.have)+'</td><td class="num">'+fmt2(r.buy)+'</td><td class="num">'+fmt2(r.build)+'</td><td class="'+(r.choose?'pos':'')+'">'+(r.build==null?'Buy':r.choose?'Build':'Buy')+'</td><td class="num">'+fmt((r.best??0)*r.qty)+'</td></tr>').join('')+'</tbody></table></div>'+
    ((f.unknown||[]).length?'<p class="dim" style="font-size:12.5px">Not recognised: '+esc(f.unknown.slice(0,10).join(', '))+'</p>':'')+(missing?'<p class="dim" style="font-size:12.5px">'+missing+' item(s) have no market price at the hubs.</p>':'');
}
