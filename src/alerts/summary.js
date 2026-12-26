// Net worth history and the daily summary.

/* ---------- net worth history + detailed summary ---------- */
let NW={hist:[]};
function nwNow(){
  const sum=PI.summary;if(!sum||!PI.chars.length||sum.size<PI.chars.length)return null;
  const x={t:Date.now(),total:0,w:0,a:0,o:0,c:{},corp:PI.corpSummary?PI.corpSummary.assets+PI.corpSummary.orders:0};
  for(const [id,v] of sum){x.total+=v.total;x.w+=v.wallet||0;x.a+=v.assets;x.o+=(v.sellV||0)+(v.escrow||0);x.c[id]=v.total}
  return x.total>0?x:null;
}
function recordNW(){
  const x=nwNow();if(!x)return;const h=NW.hist,last=h[h.length-1];
  if(last&&x.t-last.t<55*60e3)h[h.length-1]=x;else h.push(x);
  const cut=Date.now()-120*864e5;while(h.length&&h[0].t<cut)h.shift();
  writeJ('networth.json',NW);
}
function nwAgo(ms){const h=NW.hist,target=Date.now()-ms;let best=null;for(const x of h){if(x.t<=target)best=x;else break}return best}
const sgn=v=>(v>=0?'+':'-')+short(Math.abs(v));
const delta=(now,then,k)=>{if(!then)return null;const a=k?now[k]:now,b=k?then[k]:then;return{v:a-b,p:b?(a-b)/Math.abs(b)*100:null}};
const dtxt=d=>d==null?'n/a':sgn(d.v)+(d.p!=null&&isFinite(d.p)?' ('+(d.p>=0?'+':'')+d.p.toFixed(1)+'%)':'');
const arrow=d=>d==null?'':d.v>0?'▲ ':d.v<0?'▼ ':'• ';
const ago=t=>{const s=(Date.now()-t)/1e3;return s<3600?Math.round(s/60)+'m ago':s<864e2?Math.round(s/3600)+'h ago':Math.round(s/864e2)+'d ago'};
const until=t=>dur(Math.max(0,(t-Date.now())/1e3));
// live countdowns: <span class="cd" data-t=ms> ticks every second
const cdFmt=sec=>{sec=Math.max(0,Math.floor(sec));const d=Math.floor(sec/86400),h=Math.floor(sec%86400/3600),m=Math.floor(sec%3600/60),x=sec%60;return d?d+'d '+h+'h '+m+'m '+x+'s':h?h+'h '+m+'m '+x+'s':m+'m '+x+'s'};
const cdh=(t,done,pre)=>{t=+new Date(t);const l=(t-Date.now())/1e3;return '<span class="cd" data-t="'+t+'"'+(done?' data-done="'+esc(done)+'"':'')+(pre?' data-pre="'+esc(pre)+'"':'')+'>'+(l>0?esc(pre||'')+cdFmt(l):esc(done||'done'))+'</span>'};
setInterval(()=>{const now=Date.now();for(const el of document.querySelectorAll('#app>main:not([style*="none"]) .cd, aside .cd, header .cd')){const l=(+el.dataset.t-now)/1e3;el.textContent=l>0?(el.dataset.pre||'')+cdFmt(l):(el.dataset.done||'done');if(l<=0)el.classList.add('cddone')}},1000);
function buildSummary(live){
  const U=live?(t=>'\u0001'+(+new Date(t))+'\u0002'):until; // Home turns these marks into live countdowns
  const now=Date.now(),day=864e5,cur=nwNow()||{total:0,w:0,a:0,o:0,c:{},corp:0},sec=[];
  const first=NW.hist[0],p24=nwAgo(day)||null,p7=nwAgo(7*day),p30=nwAgo(30*day),pl=S.settings.lastSummaryNW||null;
  // headline
  const d24=delta(cur,p24,'total');
  let head='**Net worth: '+short(cur.total)+' ISK** '+(d24?arrow(d24)+dtxt(d24)+' in 24h':'');
  if(!p24&&first)head+='\n(Tracking since '+ago(first.t)+'; '+arrow(delta(cur,first,'total'))+dtxt(delta(cur,first,'total'))+' since then)';
  // 1. net worth
  const nw=['Now: **'+short(cur.total)+'** = wallets '+short(cur.w)+' + assets '+short(cur.a)+' + orders '+short(cur.o)];
  for(const [l,p] of [['24 hours',p24],['7 days',p7],['30 days',p30],['last summary',pl]])if(p)nw.push(arrow(delta(cur,p,'total'))+'vs '+l+': '+dtxt(delta(cur,p,'total'))+(l==='last summary'?' ('+ago(p.t)+')':''));
  if(p24)nw.push('24h by part: wallets '+dtxt(delta(cur,p24,'w'))+' · assets '+dtxt(delta(cur,p24,'a'))+' · orders '+dtxt(delta(cur,p24,'o')));
  if(cur.corp)nw.push('Corporation (separate): '+short(cur.corp)+(p24&&p24.corp?' '+arrow(delta(cur.corp,p24.corp))+dtxt(delta(cur.corp,p24.corp)):''));
  if(NW.hist.length<2)nw.push('_History builds up from now, one snapshot an hour._');
  sec.push({name:'💰 Net worth',lines:nw});
  // 2. per pilot
  const pl2=PI.chars.map(c=>{const x=PI.summary?.get(c.id);if(!x)return null;const b=p24?.c?.[c.id],d=b!=null?{v:x.total-b,p:b?(x.total-b)/b*100:null}:null;
    return {t:x.total,l:arrow(d)+'**'+c.name+'**: '+short(x.total)+(d?' ('+dtxt(d)+')':'')+' · wallet '+short(x.wallet)+', assets '+short(x.assets)+((x.sellV||x.escrow)?', orders '+short((x.sellV||0)+(x.escrow||0)):'')}}).filter(Boolean).sort((a,b)=>b.t-a.t).map(x=>x.l);
  if(pl2.length)sec.push({name:'👥 Pilots',lines:pl2});
  // 3. wallet flow 24h
  const jr=[],txs=[];for(const [id,d] of PI.data){for(const j of d.journal||[])if(now-new Date(j.date)<day)jr.push(j);for(const x of d.tx||[])if(now-new Date(x.date)<day)txs.push(x)}
  if(jr.length||txs.length){
    const byType=new Map();let inn=0,out=0;for(const j of jr){byType.set(j.ref_type,(byType.get(j.ref_type)||0)+j.amount);if(j.amount>0)inn+=j.amount;else out-=j.amount}
    const nice=t=>FEE_TYPES[t]||t.replace(/_/g,' ').replace(/^./,c=>c.toUpperCase());
    const sold=new Map(),bought=new Map();let sales=0,buys=0;for(const x of txs){const v=x.quantity*x.unit_price;if(x.is_buy){buys+=v;bought.set(x.type_id,(bought.get(x.type_id)||0)+v)}else{sales+=v;sold.set(x.type_id,(sold.get(x.type_id)||0)+v)}}
    const w=[arrow({v:inn-out})+'Wallet change: '+sgn(inn-out)+' (in '+short(inn)+', out '+short(out)+')','Market: sold '+short(sales)+', bought '+short(buys)];
    const top=[...byType].sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,6).map(([t,v])=>nice(t)+' '+sgn(v));if(top.length)w.push('Biggest: '+top.join(' · '));
    const ts=[...sold].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([t,v])=>(S.names[t]||t)+' '+short(v));if(ts.length)w.push('Top sales: '+ts.join(', '));
    const tb=[...bought].sort((a,b)=>b[1]-a[1]).slice(0,3).map(([t,v])=>(S.names[t]||t)+' '+short(v));if(tb.length)w.push('Top buys: '+tb.join(', '));
    sec.push({name:'📒 Wallet, last 24h',lines:w});
  }
  // 4. industry
  const jobs=PI.jobs||[],nm=j=>(S.names[j.product_type_id]||S.names[j.blueprint_type_id]||'job')+(j.runs>1?' ×'+j.runs:'');
  const ready=jobs.filter(j=>new Date(j.end_date)<=now),soon=jobs.filter(j=>{const e=new Date(j.end_date);return e>now&&e-now<day}).sort((a,b)=>new Date(a.end_date)-new Date(b.end_date));
  let delivered=0;for(const d of PI.data.values())for(const j of d.jobsDone||[])if(now-new Date(j.end_date)<day)delivered++;
  const byAct={};for(const j of jobs)if(new Date(j.end_date)>now)byAct[ACT[j.activity_id]||'Other']=(byAct[ACT[j.activity_id]||'Other']||0)+1;
  const ind=['Running: '+(Object.entries(byAct).map(([a,n])=>n+' '+a.toLowerCase()).join(', ')||'none')+' · delivered in 24h: '+delivered];
  if(ready.length)ind.push('✅ Ready to deliver ('+ready.length+'): '+ready.slice(0,8).map(j=>nm(j)+' ['+ownerName(j.owner)+']').join(', ')+(ready.length>8?' …':''));
  if(soon.length)ind.push('⏳ Finishing in 24h: '+soon.slice(0,8).map(j=>nm(j)+' in '+U(new Date(j.end_date))).join(', ')+(soon.length>8?' …':''));
  const idle=[];for(const c of PI.chars){const x=PI.summary?.get(c.id)?.slots;if(!x)continue;const m=x.m[1]-x.m[0],sc=x.s[1]-x.s[0],r=x.r[1]-x.r[0];if(m||sc||r)idle.push(c.name+' '+[m&&m+' build',sc&&sc+' science',r&&r+' reaction'].filter(Boolean).join('/'))}
  ind.push(idle.length?'💤 Idle slots: '+idle.join(' · '):'All job slots busy');
  sec.push({name:'🏭 Industry',lines:ind});
  // 5. market
  const ords=PI.orders||[];
  if(ords.length){const sells=ords.filter(o=>!o.is_buy_order),buys2=ords.filter(o=>o.is_buy_order);
    const under=ords.map(o=>({o,st:orderStatus(o)})).filter(x=>x.st.t==='under');
    const exp=ords.filter(o=>{const e=new Date(o.issued).getTime()+o.duration*day;return e-now<3*day});
    const m=[sells.length+' sell ('+short(sells.reduce((a,o)=>a+o.price*o.volume_remain,0))+' listed) · '+buys2.length+' buy ('+short(buys2.reduce((a,o)=>a+(o.escrow||0),0))+' escrow)'];
    m.push(under.length?'⚠️ Undercut/outbid ('+under.length+'): '+under.slice(0,8).map(x=>(S.names[x.o.type_id]||x.o.type_id)+' '+x.st.l.replace(/^(Undercut|Outbid) by /,'by ')+' @ '+locLabel(x.o.location_id).split(' - ')[0]+' (relist '+fmt2(x.st.sug)+')').join(', ')+(under.length>8?' …':''):'All checked orders are the best price');
    if(exp.length)m.push('⌛ Expiring within 3 days: '+exp.slice(0,6).map(o=>(S.names[o.type_id]||o.type_id)).join(', '));
    sec.push({name:'📈 Market orders',lines:m})}
  // 6. PI
  let stop=[],ending=[],cols=0,store=0;
  for(const [id,d] of PI.data)for(const c of d.colonies||[]){cols++;const pn=S.locs?.[c.planet_id]?.n||'planet';
    for(const p of c.pins||[]){for(const x of p.contents||[])store+=x.amount*(S.prices.get(x.type_id)?.jita?.buy||0);
      if(!p.extractor_details||!p.expiry_time)continue;const e=new Date(p.expiry_time).getTime();
      if(e<=now)stop.push(pn+' ['+ownerName(id)+']');else if(e-now<day)ending.push(pn+' in '+U(e))}}
  if(cols)sec.push({name:'🪐 Planetary industry',lines:[cols+(cols===1?' colony':' colonies')+' · storage ≈ '+short(store)+' (Jita buy)',stop.length?'🛑 Stopped extractors ('+stop.length+'): '+stop.slice(0,8).join(', '):'All extractors running',...(ending.length?['⏳ Ending in 24h: '+ending.slice(0,8).join(', ')]:[])]});
  // 7. mining
  const y=(+$('mnYield')?.value||80)/100,hk='jita';let m1=0,v1=0,m7=0,v7=0;const ores=new Map();
  for(const d of PI.data.values())for(const x of d.mining||[]){const age=now-new Date(x.date+'T12:00:00Z');const m3=(S.tv[x.type_id]||0)*x.quantity,v=oreValues(x.type_id,x.quantity,hk,y).best;
    if(age<7*day){m7+=m3;v7+=v;ores.set(x.type_id,(ores.get(x.type_id)||0)+v)}if(age<1.5*day){m1+=m3;v1+=v}}
  if(m7)sec.push({name:'⛏️ Mining',lines:['Last day: '+fmt(m1)+' m³ ≈ '+short(v1)+' · last 7 days: '+fmt(m7)+' m³ ≈ '+short(v7),'Top ores (7d): '+[...ores].sort((a,b)=>b[1]-a[1]).slice(0,4).map(([t,v])=>(S.names[t]||t)+' '+short(v)).join(', ')]});
  // 8. contracts
  const con=PI.contracts||[];
  if(con.length)sec.push({name:'📦 Contracts',lines:[con.length+' outstanding: '+con.slice(0,6).map(c=>(c.title||c.type.replace('_',' '))+' ('+short(c.type==='courier'?c.reward:c.price)+', '+U(new Date(c.date_expired))+' left)').join(', ')]});
  // 9. skills
  const sk=[];for(const c of PI.chars){const d=PI.data.get(c.id);if(!d||!d.queueOk)continue;const q=(skillQueue(d)||[]).filter(x=>x.end&&x.end>now);
    if(!q.length)sk.push('⚠️ '+c.name+': queue empty');else{const fin=q.filter(x=>x.end-now<day);sk.push(c.name+': '+(fin.length?fin.map(x=>(S.names[x.skill_id]||'skill')+' '+ROMAN[x.finished_level]+' in '+U(x.end)).join(', '):'next: '+(S.names[q[0].skill_id]||'skill')+' '+ROMAN[q[0].finished_level]+' in '+U(q[0].end))+' · queue ends in '+U(q[q.length-1].end))}}
  if(sk.length)sec.push({name:'🎓 Skills',lines:sk});
  // 10. best builds, if a scan has run
  // stock
  const sh=stocks().map(t=>({t,x:stockState(t)})).filter(o=>o.x.short>0);
  if(stocks().length)sec.push({name:'📦 Stock targets',lines:[sh.length?'Short ('+sh.length+'): '+sh.slice(0,8).map(o=>(S.names[o.t.id]||o.t.id)+' '+fmt(o.x.have)+'/'+fmt(o.t.target)).join(', '):'All '+stocks().length+' targets met']});
  // corp structures & moons
  const cs=[...(PI.corps||new Map()).values()],sts=cs.flatMap(c=>c.structures||[]);
  if(sts.length){const fd=S.settings.fuelDays||3,lowF=sts.filter(x=>x.fuel_expires&&(new Date(x.fuel_expires)-now)/day<7).sort((a,b)=>new Date(a.fuel_expires)-new Date(b.fuel_expires)),rf=sts.filter(x=>isReinforced(x.state));
    const ln=[sts.length+' structures · '+(rf.length?'⚠️ '+rf.length+' under attack: '+rf.map(x=>(x.name||'structure')+' ('+(STATE[x.state]||x.state)+')').join(', '):'none under attack')];
    ln.push(lowF.length?'⛽ Fuel under 7 days: '+lowF.slice(0,8).map(x=>(x.name||'structure')+' '+U(new Date(x.fuel_expires))).join(', '):'Fuel OK everywhere (7+ days)');
    const noF=sts.filter(x=>!x.fuel_expires).length;if(noF)ln.push(noF+' structure(s) with no fuel (low power)');
    sec.push({name:'🏰 Corp structures',lines:ln})}
  const exs=cs.flatMap(c=>c.extractions||[]).sort((a,b)=>new Date(a.chunk_arrival_time)-new Date(b.chunk_arrival_time));
  if(exs.length){const ready=exs.filter(e=>new Date(e.chunk_arrival_time)<=now&&new Date(e.natural_decay_time)>now),next=exs.filter(e=>new Date(e.chunk_arrival_time)>now);
    sec.push({name:'🌕 Moon extractions',lines:[(ready.length?'Ready to fracture: '+ready.map(e=>S.locs?.[e.moon_id]?.n||'moon').join(', '):'None ready right now'),...(next.length?['Next: '+next.slice(0,5).map(e=>(S.locs?.[e.moon_id]?.n||'moon')+' in '+U(new Date(e.chunk_arrival_time))).join(', ')]:[])]})}
  // losses
  if(KM){const mine=new Set(PI.chars.map(c=>c.id));let l1=0,l7=0,n7=0,k7=0;const big=[];
    for(const d of PI.data.values())for(const [id] of d.kms||[]){const k=KM[id];if(!k)continue;const age=now-new Date(k.t);if(age>7*day)continue;
      let v=S.avg?.get(k.v.ship)||0;for(const [t,a,b] of k.v.items)v+=(S.avg?.get(t)||0)*(a+b);
      if(mine.has(k.v.c)){l7+=v;n7++;if(age<day)l1+=v;big.push([S.names[k.v.ship]||'ship',v])}else k7+=v}
    if(n7||k7)sec.push({name:'💥 Losses and kills (7 days)',lines:['Lost '+n7+' ship'+(n7===1?'':'s')+' worth '+short(l7)+(l1?' ('+short(l1)+' in the last 24h)':'')+' · destroyed '+short(k7),...(big.length?['Biggest: '+big.sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0]+' '+short(x[1])).join(', ')]:[])]})}
  if(SC.rows?.length)sec.push({name:'🔎 Best builds (last scan)',lines:SC.rows.slice().sort((a,b)=>b.iph-a.iph).slice(0,3).map(r=>r.n+': '+short(r.iph)+'/h, '+(r.margin*100).toFixed(0)+'% margin')});
  const compact=('Net worth '+short(cur.total)+(d24?' '+dtxt(d24)+' 24h':'')+'\n'+sec.slice(1).map(x=>x.name.replace(/^\S+ /,'')+': '+x.lines[0].replace(/\*\*/g,'')).join('\n')).slice(0,1020);
  return {headline:head,sections:sec,compact,snap:cur};
}
