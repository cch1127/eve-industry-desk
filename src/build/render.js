// Drawing the Build page results.

/* ---------- render ---------- */
function render(){
  const r=calc();
  if(!r){return}
  try{renderBB(r);renderInv(r)}catch(e){log('error','Build panels',e)}
  const all=[...r.hubs,r.mixed],ranked=r.hubs.filter(x=>x.profit!=null&&!x.miss).sort((a,b)=>b.profit-a.profit),best=ranked[0];
  const sysTxt=r.sys?r.sys.n+' ('+r.sys.sec.toFixed(2)+') · '+(r.react?'reaction':'manufacturing')+' index '+(r.idx*100).toFixed(2)+'% · rig bonus ×'+r.sm:'Unknown system: type an exact system name for its cost index.';
  $('sysInfo').textContent=sysTxt+' · EIV '+fmt(r.eiv)+' ISK · includes 4% SCC surcharge';
  {const tp=['base '+dur(r.tb)];if(r.te)tp.push('blueprint TE '+r.te+'%');if(r.st.te)tp.push(r.st.n+' '+r.st.te+'%');if(v('rigte'))tp.push('time rig '+(v('rigte')*r.sm).toFixed(1)+'%');for(const [l,p] of r.T.parts)tp.push(l+' '+p+'%');
   $('timeInfo').textContent='Build time: '+tp.join(' · ')+' → '+dur(r.time)+(pilotOn()?' (skills from '+activeChar().name+')':'');
   const mp=[];if(r.me)mp.push('blueprint ME '+r.me+'%');if(!r.react&&r.st.me)mp.push(r.st.n+' '+r.st.me+'%');if(v('rigme'))mp.push('material rig '+(v('rigme')*r.sm).toFixed(2)+'%');
   $('costInfo').textContent='Materials: '+(mp.length?mp.join(' · '):'no reductions')+'. Job cost: EIV × (index '+(r.idx*100).toFixed(2)+'%'+(r.st.cost?' × (1 − '+r.st.cost+'% structure)':'')+' + '+v('ftax')+'% facility tax + '+SCC+'% SCC) = '+fmt(r.job)+' ISK.';
   const w=[];if(r.react&&!r.st.rx)w.push(r.st.n+' cannot run reactions; pick an Athanor or Tatara.');if(!r.react&&!r.st.mf)w.push(r.st.n+' cannot manufacture; pick an engineering complex, citadel or NPC station.');
   if(r.react&&r.sys&&r.sys.sec>=0.45)w.push('Reactions are not allowed in highsec.');
   const ms=missingSkills(r.key);if(ms.length)w.push(activeChar().name+' is missing: '+ms.join(', ')+'.');
   $('structWarn').hidden=!w.length;$('structWarn').textContent=w.join(' ')}
  for(const [id,k] of [['ind',SK.ind],['adv',SK.adv],['rea',SK.rea]]){const x=pilotOn()?(PI.skills[k]||0):null;if(x!=null){$(id).value=x;$(id).disabled=true}else $(id).disabled=false}
  $('scil').disabled=pilotOn();
  const k=[
    ['Best single hub',best?best.h.n:'—',best?'buy and sell there':'no complete prices'],
    ['Profit',best?short(best.profit):'—',best?(best.margin*100).toFixed(1)+'% margin':'',best&&best.profit<0?'neg':'pos'],
    ['ISK / hour',best?short(best.iph):'—','build time '+dur(r.time)],
    ['Mixed sourcing',short(r.mixed.profit),r.mixed.revHub?'sell in '+r.mixed.revHub.n:'',r.mixed.profit<0?'neg':'pos'],
    ['Job install cost',short(r.job),(r.inv?'+ '+short(r.inv)+' invention · ':'')+'for '+r.runs+' run'+(r.runs>1?'s':'')+' → '+r.out.toLocaleString()+' units']];
  $('kpis').innerHTML=k.map(x=>'<div><small>'+esc(x[0])+'</small><b class="'+(x[3]||'')+'">'+esc(x[1])+'</b><small>'+esc(x[2])+'</small></div>').join('');
  const max=Math.max(1,...all.map(x=>Math.abs(x.profit||0)));
  $('hubs').innerHTML=all.map(x=>{
    const w=x.profit==null?0:Math.abs(x.profit)/max*100,isBest=best&&x.h.k===best.h.k;
    const meta=x.profit==null?'no '+($('sellmode').value==='sell'?'sell':'buy')+' orders for the product':'materials '+short(x.mc)+' · revenue '+short(x.rev)+(x.h.k!=='mix'?' · broker '+brokerFor(x.h.k).toFixed(2)+'%':'')+(x.miss?' · '+x.miss+' material'+(x.miss>1?'s':'')+' unpriced':'')+(x.h.k==='mix'&&x.srcCount?' · buys from '+Object.entries(x.srcCount).map(([k,n])=>HUBS.find(h=>h.k===k).n.split(' ')[0]+' '+n).join(', '):'');
    return '<div class="hubrow'+(isBest?' best':'')+'"><div><b>'+esc(x.h.n)+'</b>'+(isBest?' <span class="pos" style="font-size:12px">best</span>':'')+'</div><div><div class="bar"><i class="'+(x.profit<0?'neg':'')+'" style="width:'+w+'%"></i></div><div class="meta">'+esc(meta)+'</div></div><div class="num '+(x.profit<0?'neg':'pos')+'"><b>'+short(x.profit)+'</b><div class="meta">'+(x.margin!=null?(x.margin*100).toFixed(1)+'%':'')+' · '+short(x.iph)+'/h</div></div></div>'}).join('');
  // materials table
  const lh=$('listHub').value||'jita';
  const hv=pilotOn()&&$('useAssets').checked;
  $('mats').tHead.innerHTML='<tr><th>Material</th><th class="num">Qty</th>'+(hv?'<th class="num">Have</th><th class="num">To buy</th>':'')+HUBS.map(h=>'<th class="num">'+esc(h.n.split(' ')[0])+'</th>').join('')+'<th class="num">Total @ '+esc(lh==='mix'?'cheapest':HUBS.find(h=>h.k===lh).n.split(' ')[0])+'</th></tr>';
  let tot=0;
  $('mats').tBodies[0].innerHTML=r.mats.map(m=>{
    const us=HUBS.map(h=>r.unitCost(curPrices[m.id]?.[h.k],h.k));
    const pick=lh==='mix'?us[HUBS.findIndex(h=>h.k===m.bestHub)]:us[HUBS.findIndex(h=>h.k===lh)];
    const bq=hv?m.buy:m.qty;if(pick!=null)tot+=pick*bq;
    return '<tr><td>'+esc(S.names[m.id]||('Type '+m.id))+'</td><td class="num">'+m.qty.toLocaleString()+'</td>'+(hv?'<td class="num dim" title="'+esc(haveWhere(m.id))+'">'+m.have.toLocaleString()+'</td><td class="num">'+m.buy.toLocaleString()+'</td>':'')+us.map((u,i)=>'<td class="num'+(HUBS[i].k===m.bestHub?' low':'')+'">'+fmt2(u)+'</td>').join('')+'<td class="num">'+fmt(pick==null?null:pick*bq)+'</td></tr>'}).join('')+
    '<tr><td><b>Total to spend</b></td><td></td>'+(hv?'<td></td><td></td>':'')+HUBS.map(()=>'<td></td>').join('')+'<td class="num"><b>'+fmt(tot)+'</b></td></tr>';
}
