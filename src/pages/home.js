// The Home page.

/* ---------- Home ---------- */
const homeOn=()=>$('homeView')&&$('homeView').style.display!=='none';
const HOME_LINK=[[/Net worth|Pilots/,'tabAcct','Pilots'],[/Wallet/,'tabTrade','Trading'],[/Industry/,'tabAcct','Jobs'],[/Market orders/,'tabOrders','Orders'],[/Planetary/,'tabPI','Planets'],[/Mining/,'tabMining','Mining'],[/Contracts/,'tabOrders','Orders'],[/Skills/,'tabSkills','Skills'],[/Stock/,'tabPlan','Production plan'],[/Corp structures|Moon/,'tabCorp','Corp'],[/Losses/,'tabLoss','Kills and losses'],[/Best builds/,'tabScan','What to build']];
const mdHTML=t=>esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/(^|\s)_(.+?)_(?=\s|$)/g,'$1<i>$2</i>').replace(/\u0001(\d+)\u0002/g,(_,ms)=>cdh(+ms,'now'));
function sparkSVG(pts){
  if(pts.length<2)return '<p class="dim" style="font-size:13px;margin:0">Net worth history builds up from now, one snapshot an hour. The chart appears after the second one.</p>';
  const w=640,h=150,xs=pts.map(p=>p.t),ys=pts.map(p=>p.total),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),sy=y1-y0||1;
  const X=t=>(t-x0)/(x1-x0||1)*(w-4)+2,Y=v=>h-6-(v-y0)/sy*(h-16);
  const line=pts.map((p,i)=>(i?'L':'M')+X(p.t).toFixed(1)+' '+Y(p.total).toFixed(1)).join(' ');
  return '<svg class="spark" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" role="img" aria-label="Net worth, last 30 days"><path class="ar" d="'+line+' L'+X(x1).toFixed(1)+' '+h+' L'+X(x0).toFixed(1)+' '+h+' Z"/><path class="ln" d="'+line+'"/></svg><div class="dim" style="display:flex;justify-content:space-between;font-size:11.5px"><span>'+esc(ago(x0))+'</span><span>low '+short(y0)+' · high '+short(y1)+'</span><span>now</span></div>';
}
function renderHome(){
  if(!$('homeView'))return;
  const hr=new Date().getHours(),greet=hr<5?'Fly safe':hr<12?'Good morning':hr<18?'Good afternoon':'Good evening';
  const tile=(n,l,tab,cls)=>'<button class="htile'+(cls?' '+cls:'')+'" data-go="'+tab+'"><b>'+n+'</b><span>'+esc(l)+'</span></button>';
  if(!PI.chars.length){
    $('homeHero').innerHTML='<div><div class="hi">'+greet+', capsuleer</div><div class="nw" style="font-size:34px">Welcome to EVE Industry Desk</div><p class="dim" style="margin:6px 0 0;max-width:640px">Log in with your EVE characters to see net worth, jobs, orders, planets and skills for all of them here. Prices, build costs and hauling deals work without logging in.</p><div class="acts"><button data-go="tabAcct">Log in with EVE Online</button><button class="ghost" data-go="tabBuild">Price a build</button><button class="ghost" data-go="tabHubs">Check hub prices</button></div></div><div></div>';
    $('homeTiles').innerHTML='';$('homeGrid').innerHTML='';return;
  }
  let b;try{b=buildSummary(true)}catch(e){log('warn','Home overview failed',e);b={sections:[],snap:nwNow()||{total:0}}}
  const now=Date.now(),day=864e5,cur=b.snap||{total:0},d24=delta(cur,nwAgo(day)||null,'total'),d7=delta(cur,nwAgo(7*day)||null,'total');
  const lead=PI.chars.find(c=>c.id===PI.active)||PI.chars[0];
  const dl=(d,l)=>d?'<span class="'+(d.v<0?'neg':'pos')+'">'+arrow(d)+dtxt(d)+'</span> <span class="dim">'+l+'</span>':'';
  const hist=(NW.hist||[]).filter(x=>now-x.t<30*day);
  $('homeHero').innerHTML='<div><div class="hi">'+greet+', '+esc(lead.name)+'</div><div class="nw">'+short(cur.total)+'<small>ISK net worth</small></div>'+
    '<div class="dl">'+([dl(d24,'24h'),dl(d7,'7 days')].filter(Boolean).join('')||'<span class="dim">Change shows here after a few hourly snapshots.</span>')+'</div>'+
    '<div class="dim" style="font-size:13px;margin-top:6px">'+PI.chars.length+' pilot'+(PI.chars.length>1?'s':'')+' · wallets '+short(cur.w||0)+' · assets '+short(cur.a||0)+' · orders '+short(cur.o||0)+(cur.corp?' · corp '+short(cur.corp):'')+'</div>'+
    '<div class="acts"><button data-act="sync">Sync now</button><button class="ghost" data-go="tabNotify">Notifications</button></div></div><div>'+sparkSVG(hist)+'</div>';
  // tiles
  const jobs=PI.jobs||[],ready=jobs.filter(j=>new Date(j.end_date)<=now).length,running=jobs.length-ready;
  let idle=0;for(const c of PI.chars){const x=PI.summary?.get(c.id)?.slots;if(x)idle+=(x.m[1]-x.m[0])+(x.s[1]-x.s[0])+(x.r[1]-x.r[0])}
  const ords=PI.orders||[];let under=0;try{under=ords.filter(o=>orderStatus(o).t==='under').length}catch(e){}
  let stopped=0,cols=0;for(const d of PI.data.values())for(const c of d.colonies||[]){cols++;for(const pn of c.pins||[])if(pn.extractor_details&&pn.expiry_time&&new Date(pn.expiry_time)<=now)stopped++}
  let emptyQ=0;for(const c of PI.chars){const d=PI.data.get(c.id);if(d&&d.queueOk&&!(skillQueue(d)||[]).some(x=>x.end&&x.end>now))emptyQ++}
  const sts=[...(PI.corps||new Map()).values()].flatMap(c=>c.structures||[]),lowF=sts.filter(x=>x.fuel_expires&&(new Date(x.fuel_expires)-now)/day<7).length,atk=sts.filter(x=>isReinforced(x.state)).length;
  const T=[tile(ready,'jobs ready to deliver','tabAcct',ready?'good':''),tile(running,'jobs running','tabAcct'),tile(idle,'idle job slots','tabAcct',idle?'warn':''),
    tile(ords.length,'market orders','tabOrders'),tile(under,'undercut or outbid','tabOrders',under?'bad':'')];
  if(cols)T.push(tile(stopped,'PI extractors stopped','tabPI',stopped?'bad':''));
  if(emptyQ)T.push(tile(emptyQ,'empty skill queue'+(emptyQ>1?'s':''),'tabSkills','warn'));
  if(sts.length)T.push(tile(atk||lowF,atk?'structures under attack':'structures low on fuel','tabCorp',atk?'bad':lowF?'warn':''));
  $('homeTiles').innerHTML=T.join('');
  // detail cards from the summary
  $('homeGrid').innerHTML=b.sections.map(x=>{const lk=HOME_LINK.find(([re])=>re.test(x.name));
    return '<section class="card"><h3>'+esc(x.name)+(lk?'<button class="ghost" data-go="'+lk[1]+'">'+esc(lk[2])+' →</button>':'')+'</h3><ul>'+x.lines.map(l=>'<li>'+mdHTML(l)+'</li>').join('')+'</ul></section>'}).join('');
  layoutHome();
}
function layoutHome(){}
function bindHome(){
  setInterval(()=>{if(homeOn()&&!document.hidden)renderHome()},30000);
  $('homeView').addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g){$(g.dataset.go).click();return}
    const a=e.target.closest('[data-act]');if(!a)return;if(a.dataset.act==='sync')syncEverything();if(a.dataset.act==='prices')$('refresh').click()});
}
function discordFields(sections,budget){
  const f=[];let used=0;
  for(const x of sections){let v='';for(const l of x.lines){const add=(v?'\n':'')+l;if((v+add).length>1020){v+='\n…';break}v+=add}
    if(used+v.length+x.name.length>budget)break;used+=v.length+x.name.length;f.push({name:x.name,value:v||'—'})}
  return f.slice(0,25);
}
function richText(b,md,max){let t=b.headline+'\n';for(const x of b.sections)t+='\n'+(md?'**'+x.name+'**':x.name.toUpperCase())+'\n'+x.lines.map(l=>'- '+l).join('\n')+'\n';if(!md)t=t.replace(/\*\*/g,'').replace(/_/g,'');return t.length>max?t.slice(0,max-2)+'…':t}
function summaryText(){return richText(buildSummary(),false,4000)}
async function sendSummary(only){
  const list=only?[only]:dests().filter(d=>d.summary);
  if(!list.length){status('No destination has "Daily summary" ticked');return}
  try{if(PI.orders?.length)await checkOrderPrices(false)}catch(e){}
  try{const ids=new Set();for(const d of PI.data.values()){for(const x of d.mining||[]){ids.add(x.type_id);for(const [m] of S.reproc[x.type_id]||[])ids.add(m)}for(const c of d.colonies||[])for(const p of c.pins||[])for(const x of p.contents||[])ids.add(x.type_id)}
    if(ids.size)await prices([...ids])}catch(e){log('warn','Summary prices',e)}
  recordNW();const b=buildSummary();
  for(const d of list)await pushTo(d,'EVE Industry Desk summary · '+new Date().toLocaleDateString([], {month:'short',day:'numeric'}),b,'summary').catch(e=>{log('warn','Summary to '+(d.name||d.type)+' failed',e);status('Summary failed: '+e.message)});
  if(!only&&b.snap.total){S.settings.lastSummaryNW=b.snap;saveSettings()}
}
function renderDests(){
  const L={discord:'Discord',ntfy:'ntfy',pushover:'Pushover'};
  $('dests').innerHTML=dests().map((d,i)=>{
    const f=(k,label,ph,type)=>'<div><label>'+label+'</label><input data-di="'+i+'" data-f="'+k+'" type="'+(type||'text')+'" value="'+esc(d[k]||'')+'" placeholder="'+esc(ph)+'" autocomplete="off"></div>';
    const fields=d.type==='discord'?f('url','Webhook URL','https://discord.com/api/webhooks/…','password')+f('mention','Mention (optional)','@here or <@your user id>')
      :d.type==='ntfy'?f('topic','Topic name (keep it private)','e.g. eid-7fk29qm4x','password')+f('server','Server','https://ntfy.sh')
      :f('token','App API token','from pushover.net/apps','password')+f('user','Your user key','from your Pushover dashboard','password');
    const help=d.type==='discord'?'In Discord: channel settings → Integrations → Webhooks → New Webhook → Copy Webhook URL.'
      :d.type==='ntfy'?'Install the ntfy app, tap + and subscribe to the same topic name. Anyone who knows the topic can read it, so use the random one.'
      :'Create an application at pushover.net to get an API token; your user key is on your Pushover dashboard.';
    return '<div class="dest"><div class="dh"><span class="tb '+d.type+'">'+L[d.type]+'</span><input data-di="'+i+'" data-f="name" value="'+esc(d.name||'')+'" placeholder="Name" style="width:200px;padding:5px 8px">'+
      '<div class="x">'+(d.type==='ntfy'?'<button class="ghost" data-rnd="'+i+'">Random topic</button>':'')+'<button class="ghost" data-dtest="'+i+'">Test</button><button class="ghost" data-dsum="'+i+'">Send summary</button><button class="ghost" data-drm="'+i+'">Remove</button></div></div>'+
      '<div class="df">'+fields+'</div><p class="dim" style="font-size:12px;margin:6px 0 0">'+esc(help)+'</p>'+
      '<div class="dk">'+[['jobs','Job finished'],['orders','Order undercut or outbid'],['pi','PI extractor stopped'],['stock','Stock below target'],['corp','Corp fuel, reinforcement, moon chunks'],['loss','Ship lost'],['watch','Price watchlist'],['mail','New mail'],['skills','Skill queue low'],['wallet','Low wallet'],['summary','Daily summary']].map(([k,l])=>'<label><input type="checkbox" data-di="'+i+'" data-c="'+k+'"'+(d[k]?' checked':'')+'> '+l+'</label>').join('')+'</div></div>'}).join('');
  $('dailyOn').checked=!!S.settings.dailyOn;$('dailyAt').value=S.settings.dailyAt||'19:00';
}
function renderNWHist(){
  const h=NW.hist;if(h.length<2){$('nwHist').innerHTML=h.length?'<p class="dim" style="font-size:12.5px;margin:0">Net worth history starts now (one snapshot an hour).</p>':'';return}
  const days=new Map();for(const x of h){const d=new Date(x.t),k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');days.set(k,x)}
  const list=[...days].slice(-30),vals=list.map(([,x])=>x.total),mn=Math.min(...vals),mx=Math.max(...vals),rng=mx-mn||1;
  const p24=nwAgo(864e5),cur=h[h.length-1],d=p24?cur.total-p24.total:cur.total-h[0].total;
  $('nwHist').innerHTML='<div style="display:flex;align-items:end;gap:3px;height:60px;margin-bottom:4px">'+list.map(([k,x],i)=>{const prev=i?list[i-1][1].total:x.total;return '<div title="'+esc(k)+': '+short(x.total)+' ISK" style="flex:1;min-width:4px;height:'+(12+(x.total-mn)/rng*48)+'px;background:'+(x.total>=prev?'var(--teal)':'var(--neg)')+';border-radius:2px 2px 0 0;opacity:.85"></div>'}).join('')+'</div><span class="dim" style="font-size:12.5px">Net worth by day ('+list.length+' day'+(list.length===1?'':'s')+' tracked) · <b class="'+(d<0?'neg':'pos')+'">'+sgn(d)+'</b> '+(p24?'in 24h':'since tracking began')+'</span>';
}
function checkDaily(){
  if(!S.settings.dailyOn)return;const d=new Date(),[h,m]=(S.settings.dailyAt||'19:00').split(':').map(Number);
  const today=d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
  if(S.settings.lastDaily!==today&&(d.getHours()>h||(d.getHours()===h&&d.getMinutes()>=m))&&PI.data.size){S.settings.lastDaily=today;saveSettings();sendSummary()}
}
function checkAlerts(){
  const now=Date.now(),day=864e5;
  if(wants('jobs'))for(const j of PI.jobs||[]){const end=new Date(j.end_date).getTime();if(end<=now&&now-end<day)alertOnce('job:'+j.job_id,'Job finished: '+(S.names[j.product_type_id]||S.names[j.blueprint_type_id]||'industry job'),(ACT[j.activity_id]||'Job')+', '+j.runs+' run'+(j.runs===1?'':'s')+' · '+ownerName(j.owner),'jobs')}
  if(wants('pi'))for(const [id,d] of PI.data)for(const c of d.colonies||[])for(const p of c.pins||[]){if(!p.extractor_details||!p.expiry_time)continue;const end=new Date(p.expiry_time).getTime();
    if(end<=now&&now-end<2*day)alertOnce('pi:'+p.pin_id+':'+p.expiry_time,'Extractor stopped on '+(S.locs?.[c.planet_id]?.n||'a planet'),(S.names[p.extractor_details.product_type_id]||'Extraction')+' · '+ownerName(id),'pi')}
  if(AL.prime&&PI.data.size){AL.prime=false;saveAlerts()}
  const dayKey=new Date().toDateString();
  if(wants('stock'))for(const t of stocks()){const x=stockState(t);if(x.short>0)alertOnce('stock:'+t.id+':'+(t.mode||'')+':'+(t.loc||'')+':'+dayKey,'Low stock: '+(S.names[t.id]||t.id),fmt(x.have)+' of '+fmt(t.target)+' '+(t.mode==='total'?'listed or in hangars':t.mode==='hangars'?'in hangars':'listed')+(t.mode!=='listed'&&t.loc?' at '+t.loc:'')+' · short '+fmt(x.short),'stock')}
  if(wants('corp')){const fd=S.settings.fuelDays||3;
    for(const c of (PI.corps||new Map()).values()){
      for(const x of c.structures||[]){const nm=x.name||'Structure '+x.structure_id,sys=S.sysById?.get(x.system_id)?.n||'';
        if(x.fuel_expires){const f=(new Date(x.fuel_expires)-now)/864e5;if(f<fd)alertOnce('fuel:'+x.structure_id+':'+dayKey,'Low fuel: '+nm,(f<=0?'Out of fuel':'Fuel runs out in '+dur(f*86400))+' · '+sys+' · '+c.label,'corp')}
        if(isReinforced(x.state))alertOnce('rf:'+x.structure_id+':'+x.state+':'+(x.state_timer_end||''),'Structure under attack: '+nm,(STATE[x.state]||x.state)+(x.state_timer_end?' · timer ends in '+until(new Date(x.state_timer_end)):'')+' · '+sys+' · '+c.label,'corp')}
      for(const e of c.extractions||[]){const arr=new Date(e.chunk_arrival_time).getTime(),moon=S.locs?.[e.moon_id]?.n||'moon';
        if(arr>now&&arr-now<36e5)alertOnce('moon1h:'+e.structure_id+':'+arr,'Moon chunk in under an hour',moon+' · arrives '+new Date(arr).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})+' · '+c.label,'corp');
        if(arr<=now&&now-arr<day)alertOnce('moon:'+e.structure_id+':'+arr,'Moon chunk ready: '+moon,'Ready to fracture · auto-fractures in '+until(new Date(e.natural_decay_time))+' · '+c.label,'corp')}}}
  if(wants('loss')&&KM){const mine=new Set(PI.chars.map(c=>c.id));for(const d of PI.data.values())for(const [id] of d.kms||[]){const k=KM[id];if(!k||!mine.has(k.v.c)||now-new Date(k.t)>2*day)continue;
    let v=S.avg?.get(k.v.ship)||0;for(const [t,a,b] of k.v.items)v+=(S.avg?.get(t)||0)*(a+b);
    alertOnce('loss:'+id,'Ship lost: '+(S.names[k.v.ship]||'ship'),ownerName(k.v.c)+' · '+(S.sysById?.get(k.sys)?.n||'')+' · about '+short(v)+' ISK · '+k.att+' attacker'+(k.att===1?'':'s')+'\nhttps://zkillboard.com/kill/'+id+'/','loss')}}
  if(wants('watch'))checkWatch();
  const cfg=alCfg(),h=36e5;
  // PI: warn before an extractor stops
  if(wants('pi')&&cfg.piHrs>0)for(const [id,d] of PI.data)for(const c of d.colonies||[])for(const p of c.pins||[]){if(!p.extractor_details||!p.expiry_time)continue;const end=new Date(p.expiry_time).getTime();
    if(end>now&&end-now<cfg.piHrs*h)alertOnce('pisoon:'+p.pin_id+':'+p.expiry_time,'Extractor stops in '+until(end)+' on '+(S.locs?.[c.planet_id]?.n||'a planet'),(S.names[p.extractor_details.product_type_id]||'Extraction')+' · '+ownerName(id)+' · reset it before '+new Date(end).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}),'pi')}
  // skill queues running low or empty
  if(wants('skills'))for(const c of PI.chars){const d=PI.data.get(c.id);if(!d||!d.queueOk)continue;const q=(skillQueue(d)||[]).filter(x=>x.end&&x.end>now),last=q.length?q[q.length-1].end:null;
    if(!q.length)alertOnce('skq0:'+c.id+':'+dayKey,'Skill queue empty: '+c.name,'Nothing is training on '+c.name,'skills');
    else if(last-now<cfg.skHrs*h)alertOnce('skq:'+c.id+':'+dayKey,'Skill queue running low: '+c.name,'Queue runs out in '+until(last)+' · last: '+(S.names[q[q.length-1].skill_id]||'skill')+' '+ROMAN[q[q.length-1].finished_level],'skills')}
  // market orders about to expire
  if(wants('orders')&&cfg.ordDays>0)for(const o of PI.orders||[]){const exp=new Date(o.issued).getTime()+o.duration*day;
    if(exp>now&&exp-now<cfg.ordDays*day)alertOnce('oexp:'+o.order_id,(o.is_buy_order?'Buy':'Sell')+' order expiring: '+(S.names[o.type_id]||'order'),'Expires in '+until(exp)+' · '+fmt(o.volume_remain)+' left · '+locLabel(o.location_id)+' · '+ownerName(o.owner),'orders')}
  // low wallet
  if(wants('wallet')&&cfg.wallet>0)for(const c of PI.chars){const w=PI.summary?.get(c.id)?.wallet;if(w!=null&&w<cfg.wallet)alertOnce('wal:'+c.id+':'+dayKey,'Low wallet: '+c.name,short(w)+' ISK, below your '+short(cfg.wallet)+' limit','wallet')}
  // new EVE mail (checked every 10 minutes)
  if(wants('mail'))checkMailAlerts();
  if(wants('orders')&&PI.orders?.length&&!oChecking&&PI.orders.some(o=>bookDue(o.region_id+':'+o.type_id,now)))checkOrderPrices(false);
}
function alertOrders(){
  if(!wants('orders'))return;
  for(const o of PI.orders||[]){const st=orderStatus(o);if(st.t!=='under')continue;
    const n=S.names[o.type_id]||'order',buy=o.is_buy_order;
    const body=n+': you '+fmt2(st.my)+' · '+(buy?'highest other buyer ':'lowest other seller ')+fmt2(st.best)+' ('+(buy?'+':'−')+fmt2(Math.abs(st.best-st.my))+')\n'+
      'Relist at '+fmt2(st.sug)+' to be '+(buy?'top':'lowest')+' again\n'+locLabel(o.location_id)+' · '+ownerName(o.owner)+' · '+o.volume_remain.toLocaleString()+' of '+o.volume_total.toLocaleString()+' left ('+short(st.my*o.volume_remain)+')';
    alertOnce('ord:'+o.order_id+':'+st.my+':'+st.best,(buy?'Outbid: ':'Undercut: ')+n,body,'orders')}
}
