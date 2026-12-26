// The Income and expenses page and the profit chart.

/* ---------- profit over time ---------- */
const PF_CAT=t=>/market_transaction/.test(t)?'market':/brokers_fee|transaction_tax|market_provider_tax/.test(t)?'fees':/industry|manufactur|reprocessing/.test(t)?'industry':/planetary/.test(t)?'planets':/contract/.test(t)?'contracts':/bounty|agent_mission|ess_escrow|corporate_reward|milestone|daily_goal/.test(t)?'rewards':/player_donation|corporation_account_withdrawal|player_trading/.test(t)?'transfers':'other';
const PF_NAME={market:'Market sales and buys',fees:'Broker fees and taxes',industry:'Industry',planets:'Planet taxes',contracts:'Contracts',rewards:'Bounties and rewards',transfers:'Transfers',other:'Other'};
let jhSaveT;
function jDesc(j,d){
  if(j.ref_type==='market_transaction'){const t=(d.tx||[]).find(x=>x.transaction_id===j.context_id);if(t)return (t.is_buy?'Bought ':'Sold ')+fmt(t.quantity)+' × '+(S.names[t.type_id]||'item '+t.type_id)+' at '+fmt2(t.unit_price)+' each'}
  return (j.description||'').replace(/\s+/g,' ').trim()+(j.reason?' · '+j.reason:'');
}
function mergeJournal(){
  if(!JH)return;let n=0;
  for(const k of Object.keys(JH))if(k.endsWith(':undefined')){delete JH[k];n++} // old saves had no entry ids
  for(const [owner,d] of PI.data)for(const j of d.journal||[]){if(j.id==null)continue;const k=owner+':'+j.id,ds=jDesc(j,d);
    if(JH[k]){if(!JH[k][4]&&ds){JH[k][4]=ds;n++}continue}
    JH[k]=[Date.parse(j.date),j.amount||0,j.ref_type||'',owner,ds];n++}
  if(n){clearTimeout(jhSaveT);jhSaveT=setTimeout(()=>writeJ('journal-history.json',JH),1500)}
}
/* ---------- income and expenses ---------- */
const REF_NAME={market_transaction:'Market trade',brokers_fee:'Broker fee',transaction_tax:'Sales tax',market_escrow:'Market escrow',market_provider_tax:'Market provider tax',
  industry_job_tax:'Industry job fee',manufacturing:'Manufacturing',reprocessing_tax:'Reprocessing tax',planetary_import_tax:'Planet import tax',planetary_export_tax:'Planet export tax',planetary_construction:'Planet construction',
  bounty_prizes:'Bounties',ess_escrow_transfer:'ESS payout',agent_mission_reward:'Mission reward',agent_mission_time_bonus_reward:'Mission time bonus',corporate_reward_payout:'Corp reward',milestone_reward_payment:'Milestone reward',daily_goal_payouts:'Daily goal reward',
  player_donation:'Donation',corporation_account_withdrawal:'Corp wallet withdrawal',player_trading:'Player trade',insurance:'Insurance',jump_clone_installation_fee:'Jump clone fee',jump_clone_activation_fee:'Jump clone fee',
  contract_price:'Contract price',contract_reward:'Contract reward',contract_collateral:'Contract collateral',contract_brokers_fee:'Contract broker fee',contract_sales_tax:'Contract sales tax',contract_deposit:'Contract deposit',contract_price_payment_corp:'Contract price (corp)',
  structure_gate_jump:'Jump bridge fee',office_rental_fee:'Office rent',skill_purchase:'Skill purchase',lp_store:'LP store',asset_safety_recovery_tax:'Asset safety fee',docking_fee:'Docking fee',war_fee:'War fee',kill_right_fee:'Kill right fee'};
const refName=t=>REF_NAME[t]||String(t||'other').replace(/_/g,' ').replace(/^./,c=>c.toUpperCase());
let IE_SHOW=200;
function renderIncome(){
  mergeJournal();if(!$('ieTab'))return;
  const now=Date.now(),day=864e5,per=$('iePeriod').value,since=per==='all'?0:now-(+per)*day,who=$('ieWho').value,cat=$('ieCat').value,dir=$('ieDir').value,q=$('ieQ').value.trim().toLowerCase();
  const curW=who;$('ieWho').innerHTML='<option value="">Everyone</option>'+PI.chars.map(c=>'<option value="'+c.id+'"'+(String(c.id)===curW?' selected':'')+'>'+esc(c.name)+'</option>').join('');
  const curC=cat;$('ieCat').innerHTML='<option value="">All types</option>'+Object.entries(PF_NAME).map(([k,n])=>'<option value="'+k+'"'+(k===curC?' selected':'')+'>'+esc(n)+'</option>').join('');
  const nameOf=id=>PI.chars.find(c=>String(c.id)===String(id))?.name||'Pilot '+id;
  const rows=[];
  for(const [t,amt,rt,owner,ds] of Object.values(JH||{})){
    if(t<since)continue;if(who&&String(owner)!==who)continue;if(cat&&PF_CAT(rt)!==cat)continue;if(dir==='in'&&amt<=0||dir==='out'&&amt>=0)continue;
    const nm=nameOf(owner);if(q&&!(refName(rt)+' '+(ds||'')+' '+nm).toLowerCase().includes(q))continue;
    rows.push({t,amt,rt,owner,ds,nm})}
  rows.sort((a,b)=>b.t-a.t);
  let inc=0,exp=0;const byCat=new Map(),byType=new Map();
  for(const r of rows){if(r.amt>0)inc+=r.amt;else exp-=r.amt;const c=PF_CAT(r.rt),b=byCat.get(c)||{in:0,out:0,n:0};if(r.amt>0)b.in+=r.amt;else b.out-=r.amt;b.n++;byCat.set(c,b);
    const tb=byType.get(r.rt)||{in:0,out:0,n:0};if(r.amt>0)tb.in+=r.amt;else tb.out-=r.amt;tb.n++;byType.set(r.rt,tb)}
  const first=Math.min(...Object.values(JH||{}).map(x=>x[0]));
  $('ieTiles').innerHTML='<div class="htile"><b class="pos">'+short(inc)+'</b><span>income</span></div><div class="htile"><b class="neg">'+short(exp)+'</b><span>expenses</span></div><div class="htile"><b class="'+(inc-exp<0?'neg':'pos')+'">'+sgn(inc-exp)+'</b><span>net</span></div><div class="htile"><b>'+fmt(rows.length)+'</b><span>entries</span></div>';
  $('ieNote').textContent=Object.keys(JH||{}).length?'History saved since '+new Date(first).toLocaleDateString()+'. EVE only keeps 30 days, so older entries are the ones this app saved while syncing.':'';
  const types=[...byType].sort((a,b)=>(b[1].in+b[1].out)-(a[1].in+a[1].out));
  $('ieCats').innerHTML=types.length?'<thead><tr><th>Type</th><th class="num">Entries</th><th class="num">Income</th><th class="num">Expenses</th><th class="num">Net</th></tr></thead><tbody>'+
    types.map(([rt,b])=>'<tr data-ierow="'+esc(rt)+'" style="cursor:pointer"><td>'+esc(refName(rt))+' <small class="dim">'+esc(PF_NAME[PF_CAT(rt)])+'</small></td><td class="num">'+fmt(b.n)+'</td><td class="num pos">'+(b.in?short(b.in):'—')+'</td><td class="num neg">'+(b.out?short(b.out):'—')+'</td><td class="num '+(b.in-b.out<0?'neg':'pos')+'"><b>'+sgn(b.in-b.out)+'</b></td></tr>').join('')+'</tbody>':'<tbody><tr><td class="dim">Nothing in this range.</td></tr></tbody>';
  const show=rows.slice(0,IE_SHOW);
  $('ieTab').innerHTML=rows.length?'<thead><tr><th>When</th><th>Pilot</th><th>Type</th><th>Details</th><th class="num">Amount</th></tr></thead><tbody>'+
    show.map(r=>'<tr><td class="dim" style="white-space:nowrap">'+new Date(r.t).toLocaleString([], {month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})+'</td><td>'+whoChip(r.nm)+'</td><td style="white-space:nowrap">'+esc(refName(r.rt))+'</td><td style="font-size:13px">'+esc(r.ds||'')+'</td><td class="num '+(r.amt<0?'neg':'pos')+'" style="white-space:nowrap"><b>'+sgn(r.amt)+'</b></td></tr>').join('')+'</tbody>'+
    (rows.length>show.length?'<tfoot><tr><td colspan="5"><button class="ghost" id="ieMore">Show '+Math.min(500,rows.length-show.length)+' more of '+fmt(rows.length-show.length)+'</button></td></tr></tfoot>':''):
    '<tbody><tr><td class="dim">'+(PI.chars.length?'No wallet entries match. Sync your pilots, or widen the filters.':'Log in with your pilots to see their income and expenses.')+'</td></tr></tbody>';
  renderProfit();
}
function renderProfit(){
  mergeJournal();if(!$('pfOut'))return;
  const ow=$('pfOwner').value,by=$('pfBy').value,cur=$('pfOwner').value;
  $('pfOwner').innerHTML='<option value="all">All pilots</option>'+PI.chars.map(c=>'<option value="'+c.id+'">'+esc(c.name)+'</option>').join('');$('pfOwner').value=PI.chars.some(c=>String(c.id)===cur)?cur:'all';
  const key=t=>{const d=new Date(t);if(by==='month')return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');const m=new Date(d);m.setHours(0,0,0,0);m.setDate(m.getDate()-((m.getDay()+6)%7));return m.toISOString().slice(0,10)};
  const B=new Map();for(const [t,amt,rt,owner] of Object.values(JH||{})){if(ow!=='all'&&String(owner)!==ow)continue;const k=key(t),b=B.get(k)||{net:0,in:0,out:0,c:{}};b.net+=amt;if(amt>0)b.in+=amt;else b.out-=amt;const c=PF_CAT(rt);b.c[c]=(b.c[c]||0)+amt;B.set(k,b)}
  const ks=[...B.keys()].sort().slice(-26);
  if(!ks.length){$('pfOut').innerHTML='<p class="dim">'+(PI.chars.length?'No wallet history yet. Sync your pilots (needs the wallet permission).':'Log in with your pilots to track profit.')+'</p>';return}
  const mx=Math.max(1,...ks.map(k=>Math.abs(B.get(k).net))),w=Math.max(28,Math.min(70,Math.floor(900/ks.length)));
  const lab=k=>by==='month'?new Date(k+'-01T12:00:00').toLocaleDateString([], {month:'short',year:'2-digit'}):new Date(k+'T12:00:00').toLocaleDateString([], {month:'short',day:'numeric'});
  const H=160,bars=ks.map((k,i)=>{const b=B.get(k),h=Math.abs(b.net)/mx*(H/2-14),x=i*w+4,y=b.net>=0?H/2-h:H/2;return '<rect x="'+x+'" y="'+y.toFixed(1)+'" width="'+(w-8)+'" height="'+Math.max(1,h).toFixed(1)+'" style="fill:var('+(b.net>=0?'--pos':'--neg')+')"><title>'+esc(lab(k))+': '+sgn(b.net)+'</title></rect><text x="'+(x+(w-8)/2)+'" y="'+(H+12)+'" text-anchor="middle" style="fill:var(--dim)" font-size="10">'+esc(lab(k))+'</text>'}).join('');
  const cats=Object.keys(PF_NAME).filter(c=>ks.some(k=>B.get(k).c[c]));
  $('pfOut').innerHTML='<div class="scroll"><svg viewBox="0 0 '+(ks.length*w+8)+' '+(H+18)+'" style="width:100%;max-width:'+(ks.length*w+8)+'px;height:auto;display:block"><line x1="0" x2="'+(ks.length*w+8)+'" y1="'+H/2+'" y2="'+H/2+'" style="stroke:var(--line)"/>'+bars+'</svg></div>'+
    '<div class="scroll" style="margin-top:10px"><table><thead><tr><th>'+(by==='month'?'Month':'Week of')+'</th><th class="num">Net</th><th class="num">In</th><th class="num">Out</th>'+cats.map(c=>'<th class="num">'+esc(PF_NAME[c])+'</th>').join('')+'</tr></thead><tbody>'+
    ks.slice().reverse().map(k=>{const b=B.get(k);return '<tr><td>'+esc(lab(k))+'</td><td class="num '+(b.net<0?'neg':'pos')+'"><b>'+sgn(b.net)+'</b></td><td class="num">'+short(b.in)+'</td><td class="num">'+short(b.out)+'</td>'+cats.map(c=>'<td class="num'+((b.c[c]||0)<0?' neg':'')+'">'+(b.c[c]?sgn(b.c[c]):'—')+'</td>').join('')+'</tr>'}).join('')+'</tbody></table></div>';
}
