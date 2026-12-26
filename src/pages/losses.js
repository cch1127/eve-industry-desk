// The Kills and losses page.

/* ---------- losses ---------- */
async function renderLosses(){
  KM=KM||await readJ('killmails.json',{});
  const ow=$('lsOwner').value,kind=$('lsKind').value,mine=new Set(PI.chars.map(c=>c.id));
  const seen=new Set(),rows=[];
  for(const [cid,d] of PI.data){if(ow!=='all'&&String(cid)!==ow)continue;for(const [id] of d.kms||[]){if(seen.has(id))continue;seen.add(id);const k=KM[id];if(!k)continue;
    const loss=mine.has(k.v.c),ship=S.avg?.get(k.v.ship)||0;let des=0,drop=0;for(const [t,qd,qp] of k.v.items)
      {const p=S.avg?.get(t)||0;des+=p*qd;drop+=p*qp}
    rows.push({id,k,loss,pilot:loss?k.v.c:cid,ship,des,drop,total:ship+des+drop})}}
  await charNamesFor(rows.map(r=>r.k.v.c).filter(Boolean));
  const L=rows.filter(r=>r.loss),K=rows.filter(r=>!r.loss),lv=L.reduce((a,r)=>a+r.total,0),kv=K.reduce((a,r)=>a+r.total,0);
  const okAny=[...PI.data.values()].some(d=>d.kmsOk);
  $('lsSum').innerHTML=rows.length?[[String(L.length),'losses'],[short(lv)+' ISK','lost','neg'],[String(K.length),'kills'],[short(kv)+' ISK','destroyed','pos'],[kv+lv?(kv/(kv+lv)*100).toFixed(0)+'%':'—','ISK efficiency','']].map(x=>'<div><b class="'+x[2]+'" style="display:block;font:800 22px/1.1 \'Exo 2\',sans-serif">'+esc(x[0])+'</b><small class="dim">'+esc(x[1])+'</small></div>').join(''):'<p class="dim">'+(okAny?'No recent losses or kills.':'Tick "Ship losses" on the Pilots page and log in again.')+'</p>';
  const vis=rows.filter(r=>kind==='all'||(kind==='loss')===r.loss).sort((a,b)=>new Date(b.k.t)-new Date(a.k.t));
  $('lsTab').innerHTML=vis.length?'<thead><tr><th>When</th><th></th><th>Ship</th><th>Pilot</th><th>System</th><th class="num">Value</th><th class="num">Dropped</th><th class="num">Attackers</th><th></th></tr></thead><tbody>'+vis.slice(0,300).map(r=>'<tr><td style="white-space:nowrap">'+esc(new Date(r.k.t).toLocaleString([], {month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}))+'</td><td class="'+(r.loss?'neg':'pos')+'">'+(r.loss?'Loss':'Kill')+'</td><td>'+esc(S.names[r.k.v.ship]||'Ship')+'</td><td>'+esc(r.loss?(charNames[r.k.v.c]||ownerName(r.k.v.c)):(r.k.v.c?(charNames[r.k.v.c]||'Pilot '+r.k.v.c):'NPC or structure'))+(r.loss?'':'<small class="dim" style="display:block">by '+esc(ownerName(r.pilot))+'</small>')+'</td><td>'+esc(S.sysById?.get(r.k.sys)?.n||r.k.sys)+'</td><td class="num '+(r.loss?'neg':'')+'">'+short(r.total)+'</td><td class="num dim">'+short(r.drop)+'</td><td class="num">'+r.k.att+'</td><td><a href="https://zkillboard.com/kill/'+r.id+'/" target="_blank" rel="noopener" style="color:var(--teal);font-size:13px">zKillboard</a></td></tr>').join('')+'</tbody>':'<tbody><tr><td class="dim">Nothing to show.</td></tr></tbody>';
}
