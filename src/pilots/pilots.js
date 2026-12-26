// EVE login (SSO), tokens and syncing each pilot from ESI.

/* ---------- pilot (EVE SSO) ---------- */
const SK={ind:3380,adv:3388,rea:45746,acc:16622,bro:3446};
const HUB_OWN={jita:{corp:1000035,fac:500001},amarr:{corp:1000086,fac:500003},dodixie:{corp:1000120,fac:500004},rens:{corp:1000049,fac:500002},hek:{corp:1000057,fac:500002}};
const SCOPE_GROUPS=[
  {k:'core',l:'Skills, blueprints, jobs, assets, wallet',d:'Required. Also powers real profit tracking.',req:1,s:['esi-skills.read_skills.v1','esi-characters.read_blueprints.v1','esi-industry.read_character_jobs.v1','esi-assets.read_assets.v1','esi-wallet.read_character_wallet.v1','esi-characters.read_standings.v1']},
  {k:'structures',l:'Structure names',d:'Names of citadels and engineering complexes',s:['esi-universe.read_structures.v1']},
  {k:'orders',l:'Market orders',d:'Your buy and sell orders',s:['esi-markets.read_character_orders.v1']},
  {k:'structmarkets',l:'Structure markets',d:'Check orders inside structures you can dock in',s:['esi-markets.structure_markets.v1']},
  {k:'queue',l:'Skill queue',d:'What each character is training',s:['esi-skills.read_skillqueue.v1']},
  {k:'planets',l:'Planetary industry',d:'Colonies, extractors and storage',s:['esi-planets.manage_planets.v1']},
  {k:'contracts',l:'Contracts',d:'Your outstanding contracts',s:['esi-contracts.read_character_contracts.v1']},
  {k:'mining',l:'Mining ledger',d:'What each character has mined (30 days)',s:['esi-industry.read_character_mining.v1']},
  {k:'corpmining',l:'Corp moon mining',d:'Who mined what from corp moon drills (needs Accountant role)',s:['esi-industry.read_corporation_mining.v1']},
  {k:'lp',l:'Loyalty points',d:'LP balances for the LP store calculator',s:['esi-characters.read_loyalty.v1']},
  {k:'fittings',l:'Saved fittings',d:'Price and build your saved fits',s:['esi-fittings.read_fittings.v1']},
  {k:'kills',l:'Ship losses',d:'Losses and kills with their ISK value',s:['esi-killmails.read_killmails.v1']},
  {k:'mail',l:'EVE mail',d:'Read your in-game mail on the Mail page',s:['esi-mail.read_mail.v1']},
  {k:'corpstruct',l:'Corp structures',d:'Fuel, timers and services (needs Station Manager role)',s:['esi-corporations.read_structures.v1']},
  {k:'corp',l:'Corporation',d:'Corp hangars, jobs, blueprints, orders (needs director or similar roles)',s:['esi-assets.read_corporation_assets.v1','esi-industry.read_corporation_jobs.v1','esi-corporations.read_blueprints.v1','esi-markets.read_corporation_orders.v1']}];
let scopeSel=null; // keys of ticked groups
const selectedScopes=()=>SCOPE_GROUPS.filter(g=>g.req||(scopeSel||[]).includes(g.k)).flatMap(g=>g.s);
const scopesOf=t=>{try{const x=jwt(t).scp;return Array.isArray(x)?x:x?[x]:[]}catch{return null}};
const hasScope=(ch,sc)=>!ch.scopes||ch.scopes.includes(sc);
function renderScopeGroups(){
  if(!scopeSel)scopeSel=['structures','orders'];
  $('scopeGroups').innerHTML=SCOPE_GROUPS.map(g=>'<label><input type="checkbox" data-g="'+g.k+'"'+(g.req||scopeSel.includes(g.k)?' checked':'')+(g.req?' disabled':'')+'><span>'+esc(g.l)+'<small>'+esc(g.d)+'</small></span></label>').join('');
  $('scopeList').textContent=selectedScopes().join(' ');
}
const BUILTIN_CLIENT_ID='52246f037f5d4c129bf21ed7560c6526';
const PORT=8642,CB='http://localhost:'+PORT+'/callback';
const PI={data:new Map(),summary:null,clientId:'',chars:[],active:null,skills:null,assets:null,bps:null,jobs:null,wallet:null,standings:null,pending:null,listener:null,synced:0};
const ACT={1:'Manufacturing',3:'TE research',4:'ME research',5:'Copying',8:'Invention',9:'Reaction',11:'Reaction'};
const pilotOn=()=>!!(PI.active&&PI.skills&&$('usePilot').checked);
const standing=id=>PI.standings?.get(id)||0;
function salesTax(){return pilotOn()?7.5*(1-0.11*(PI.skills[SK.acc]||0)):v('stax')}
function brokerFor(hk){
  if(!pilotOn()||!HUB_OWN[hk])return v('broker');
  const o=HUB_OWN[hk];return Math.max(0,3-0.3*(PI.skills[SK.bro]||0)-0.03*standing(o.fac)-0.02*standing(o.corp));
}
const activeChar=()=>PI.chars.find(c=>c.id===PI.active);
const b64url=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
async function prepLogin(){
  const id=BUILTIN_CLIENT_ID||$('clientId').value.trim();PI.clientId=id;
  $('loginBtn').textContent=PI.chars.length?'Add another pilot':'Log in with EVE Online';
  if(!id){$('loginBtn').href='#';return}
  const verifier=b64url(crypto.getRandomValues(new Uint8Array(32)));
  const challenge=b64url(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));
  const state=b64url(crypto.getRandomValues(new Uint8Array(12)));
  PI.pending={verifier,state};
  $('loginBtn').href='https://login.eveonline.com/v2/oauth/authorize/?'+new URLSearchParams({response_type:'code',redirect_uri:CB,client_id:id,scope:selectedScopes().join(' '),code_challenge:challenge,code_challenge_method:'S256',state});
}
function stopListener(){}
async function listen(){
  const want=PI.pending&&PI.pending.state;
  try{const q=await D.ssoListen(PORT);if(PI.pending&&PI.pending.state===want)finishLogin(q)}
  catch(e){$('ssoMsg').textContent='Could not listen for the login on port '+PORT+' ('+e.message+'). Paste the address from your browser instead.'}
}
async function tokenReq(form){
  const r=await D.http({url:'https://login.eveonline.com/v2/oauth/token',body:new URLSearchParams(form).toString(),headers:{'Content-Type':'application/x-www-form-urlencoded'}});
  if(r.status!==200)throw new Error('EVE SSO said HTTP '+r.status+': '+r.body.slice(0,200));
  return JSON.parse(r.body);
}
function jwt(t){const p=t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(decodeURIComponent(escape(atob(p+'='.repeat((4-p.length%4)%4)))))}
async function finishLogin(qs){
  const q=new URLSearchParams(qs.slice(qs.indexOf('?')));
  const code=q.get('code');
  if(!code){log('warn','Login returned without a code:',qs);$('ssoMsg').textContent='No login code found in that address.';return}
  if(!PI.pending||q.get('state')!==PI.pending.state){$('ssoMsg').textContent='That login link is out of date. Click "Log in with EVE Online" again.';return}
  stopListener();
  try{
    $('ssoMsg').textContent='Finishing login…';
    const r=await tokenReq({grant_type:'authorization_code',code,client_id:PI.clientId,code_verifier:PI.pending.verifier});
    const c=jwt(r.access_token),id=+String(c.sub).split(':').pop();
    const ch={id,name:c.name,refresh:r.refresh_token,access:r.access_token,exp:Date.now()+r.expires_in*1000,scopes:scopesOf(r.access_token)};
    log('info','Logged in '+c.name+' with '+(ch.scopes||[]).length+' permissions');
    PI.chars=PI.chars.filter(x=>x.id!==id);PI.chars.push(ch);if(!PI.active||!PI.chars.some(x=>x.id===PI.active))PI.active=id;
    await saveChars();
    $('pasteRow').hidden=true;$('pasteUrl').value='';$('ssoMsg').textContent='Logged in as '+c.name+' with '+(ch.scopes||[]).length+' permissions. Add another pilot the same way.';
    prepLogin();await syncChar(ch,true);await syncPilot(false);
  }catch(e){log('error','Login failed:',e);$('ssoMsg').textContent='Login failed: '+e.message}
}
async function saveChars(){await writeJ('characters.json',{clientId:PI.clientId,active:PI.active,chars:PI.chars,scopeSel,includeCorp:$('incCorp')?.checked??true})}
const tokenWait=new Map(); // one renewal per pilot at a time: EVE replaces the refresh token on each use
async function access(ch){
  if(ch.access&&ch.exp-60e3>Date.now())return ch.access;
  if(tokenWait.has(ch.id))return tokenWait.get(ch.id);
  const p=(async()=>{
    const r=await tokenReq({grant_type:'refresh_token',refresh_token:ch.refresh,client_id:PI.clientId});
    ch.access=r.access_token;ch.refresh=r.refresh_token||ch.refresh;ch.exp=Date.now()+r.expires_in*1000;ch.scopes=scopesOf(r.access_token)||ch.scopes;await saveChars();
    return ch.access;
  })().finally(()=>tokenWait.delete(ch.id));
  tokenWait.set(ch.id,p);return p;
}
async function authGet(ch,path){return esi(path,null,['Authorization: Bearer '+await access(ch)])}
async function authAll(ch,path){const out=[];for(let p=1;p<50;p++){const a=await authGet(ch,path+(path.includes('?')?'&':'?')+'page='+p);out.push(...a);if(a.length<1000)break}return out}
async function syncChar(ch,force,label){
  const f='pilot_'+ch.id+'.json';
  let d=await readJ(f,null);
  if(force||!d||!d.assetsRaw||!d.orders||d.v!==4||Date.now()-(d.t||0)>15*60e3){
    status('Syncing '+(label||'')+ch.name+'…');
    try{await access(ch)}catch(e){log('warn','Could not refresh the login for '+ch.name,e)}
    const missing=[];
    const g=async(path,all,scope)=>{if(scope&&!hasScope(ch,scope)){missing.push(scope);return null}
      try{return all?await authAll(ch,path):await authGet(ch,path)}catch(e){console.warn(ch.name+' '+path,e);return null}};
    const base='/characters/'+ch.id;
    const since=Date.now()-30*864e5;
    const [skills,bps,jobs,assets,wallet,stand,orders,queue,planets,contracts,tx,journal,pub,mining,lp,fits,kms,attrs]=await Promise.all([
      g(base+'/skills',0,'esi-skills.read_skills.v1'),g(base+'/blueprints',1,'esi-characters.read_blueprints.v1'),
      g(base+'/industry/jobs?include_completed=true',0,'esi-industry.read_character_jobs.v1'),g(base+'/assets',1,'esi-assets.read_assets.v1'),
      g(base+'/wallet',0,'esi-wallet.read_character_wallet.v1'),g(base+'/standings',0,'esi-characters.read_standings.v1'),
      g(base+'/orders',0,'esi-markets.read_character_orders.v1'),g(base+'/skillqueue',0,'esi-skills.read_skillqueue.v1'),
      g(base+'/planets',0,'esi-planets.manage_planets.v1'),g(base+'/contracts',1,'esi-contracts.read_character_contracts.v1'),
      g(base+'/wallet/transactions',0,'esi-wallet.read_character_wallet.v1'),g(base+'/wallet/journal',1,'esi-wallet.read_character_wallet.v1'),
      esi(base).catch(()=>null),g(base+'/mining',1,'esi-industry.read_character_mining.v1'),
      g(base+'/loyalty/points',0,'esi-characters.read_loyalty.v1'),g(base+'/fittings',0,'esi-fittings.read_fittings.v1'),g(base+'/killmails/recent',1,'esi-killmails.read_killmails.v1'),
      g(base+'/attributes',0,'esi-skills.read_skills.v1')]);
    if(kms)try{await killmailDetails(kms)}catch(e){log('warn','Killmail details',e)}
    // planet details (pins, extractors, storage)
    let colonies=null;
    if(planets){colonies=[];await pool(planets,3,async p=>{const det=await g(base+'/planets/'+p.planet_id,0,'esi-planets.manage_planets.v1');colonies.push({...p,pins:det?.pins||[]})})}
    if(!skills&&!bps&&!assets&&wallet==null){log('warn','Could not read any data for '+ch.name+'. Its login may have expired: log in as that character again.');ch.stale=true}else ch.stale=false;
    if(missing.length)log('info',ch.name+' has no permission for: '+[...new Set(missing)].join(', '));
    const allJobs=jobs||null;
    d={v:4,t:skills||assets||wallet!=null?Date.now():d?.t||0,
      corp:pub?.corporation_id||d?.corp||null,
      skills:skills?Object.fromEntries(skills.skills.map(x=>[x.skill_id,x.active_skill_level])):d?.skills||null,
      skillsFull:skills?{total:skills.total_sp,unalloc:skills.unallocated_sp||0,list:skills.skills.map(x=>[x.skill_id,x.active_skill_level,x.trained_skill_level,x.skillpoints_in_skill])}:d?.skillsFull||null,
      attrs:attrs||d?.attrs||null,
      queue:queue||d?.queue||[],queueOk:!!queue||(!!d?.queueOk&&hasScope(ch,'esi-skills.read_skillqueue.v1')),
      bps:bps||d?.bps||[],
      jobs:allJobs?allJobs.filter(j=>j.status==='active'||j.status==='paused'||j.status==='ready'):d?.jobs||[],
      jobsDone:allJobs?allJobs.filter(j=>j.status==='delivered'&&new Date(j.end_date).getTime()>since):d?.jobsDone||[],
      orders:orders||d?.orders||[],ordersOk:!!orders||(!!d?.ordersOk&&hasScope(ch,'esi-markets.read_character_orders.v1')),
      colonies:colonies||d?.colonies||[],planetsOk:!!planets||(!!d?.planetsOk&&hasScope(ch,'esi-planets.manage_planets.v1')),
      contracts:contracts?contracts.filter(c=>c.status==='outstanding'||c.status==='in_progress'):d?.contracts||[],contractsOk:!!contracts||(!!d?.contractsOk&&hasScope(ch,'esi-contracts.read_character_contracts.v1')),
      tx:tx?tx.filter(x=>new Date(x.date).getTime()>since):d?.tx||[],
      mining:mining?mining.filter(x=>new Date(x.date).getTime()>since-864e5):d?.mining||[],
      lp:lp||d?.lp||[],lpOk:!!lp||(!!d?.lpOk&&hasScope(ch,'esi-characters.read_loyalty.v1')),
      fits:fits||d?.fits||[],fitsOk:!!fits||(!!d?.fitsOk&&hasScope(ch,'esi-fittings.read_fittings.v1')),
      kms:kms?kms.map(k=>[k.killmail_id,k.killmail_hash]):d?.kms||[],kmsOk:!!kms||(!!d?.kmsOk&&hasScope(ch,'esi-killmails.read_killmails.v1')),miningOk:!!mining||(!!d?.miningOk&&hasScope(ch,'esi-industry.read_character_mining.v1')),
      journal:journal?journal.filter(x=>new Date(x.date).getTime()>since).map(x=>({id:x.id,date:x.date,ref_type:x.ref_type,amount:x.amount,context_id:x.context_id,description:(x.description||'').slice(0,200),reason:(x.reason||'').slice(0,120)})):d?.journal||[],
      assetsRaw:assets?assets.map(a=>[a.item_id,a.type_id,a.quantity,a.location_id,a.location_flag,a.location_type,a.is_blueprint_copy?1:0,a.is_singleton?1:0]):d?.assetsRaw||[],
      assetNames:assets?await assetNames(ch,assets):d?.assetNames||{},
      wallet:wallet??d?.wallet??null,standings:stand?stand.map(x=>[x.from_id,x.standing]):d?.standings||[]};
    await writeJ(f,d);
  }
  PI.data.set(ch.id,d);
  return d;
}
// Sync every connected character (cached data is reused if under 15 minutes old), then combine
let syncing=null;
async function syncPilot(force){
  if(syncing)return syncing;
  syncing=(async()=>{
    if(!PI.chars.length){PI.data.clear();await combinePilots();return}
    if(!PI.chars.some(c=>c.id===PI.active))PI.active=PI.chars[0].id;
    let n=0;
    await pool(PI.chars,2,async ch=>{try{await syncChar(ch,force,PI.chars.length>1?'('+(++n)+'/'+PI.chars.length+') ':'')}catch(e){log('error','Sync failed for '+ch.name,e)}});
    for(const id of [...PI.data.keys()])if(!PI.chars.some(c=>c.id===id))PI.data.delete(id);
    try{await syncCorps(force)}catch(e){log('error','Corporation sync failed',e)}
    await combinePilots();
    status(PI.chars.length>1?'All '+PI.chars.length+' pilots synced':'Pilot synced');
  })();
  try{await syncing}finally{syncing=null}
}
async function combinePilots(){
  const name=id=>PI.chars.find(c=>c.id===id)?.name||'Pilot '+id;
  const a=PI.data.get(PI.active);
  PI.skills=a?.skills||null;PI.standings=new Map(a?.standings||[]);PI.wallet=a?.wallet??null;PI.synced=a?.t||0;
  PI.bps=[];PI.jobs=[];PI.orders=[];PI.contracts=[];const ids=[];
  for(const [id,d] of PI.data){
    for(const b of d.bps||[]){PI.bps.push({...b,owner:id});ids.push(b.type_id)}
    for(const j of d.jobs||[]){PI.jobs.push({...j,owner:id});ids.push(j.product_type_id,j.blueprint_type_id)}
    for(const x of d.assetsRaw||[])ids.push(x[1]);
    for(const o of d.orders||[]){PI.orders.push({...o,owner:id});ids.push(o.type_id)}
    for(const c of d.contracts||[])PI.contracts.push({...c,owner:id});
  }
  const incCorp=$('incCorp').checked;
  if(incCorp)for(const [cid,c] of PI.corps||[]){
    for(const b of c.bps||[]){PI.bps.push({...b,owner:cid});ids.push(b.type_id)}
    for(const j of c.jobs||[])if(j.status==='active'||j.status==='ready'||j.status==='paused'){PI.jobs.push({...j,owner:cid});ids.push(j.product_type_id,j.blueprint_type_id)}
    for(const o of c.orders||[]){PI.orders.push({...o,owner:cid});ids.push(o.type_id)}
    for(const x of c.assetsRaw||[])ids.push(x[1]);
  }
  for(const b of PI.bps)ids.push(prodOfBP(b.type_id));
  try{await ensureNames(ids)}catch(e){console.warn('names',e)}
  PI.inv=[];PI.summary=new Map();
  for(const [id,d] of PI.data){
    const ch=PI.chars.find(c=>c.id===id);if(!ch)continue;
    let items=[];try{items=await buildInventory(ch,d)}catch(e){log('error','Could not build inventory for '+ch.name,e)}
    for(const it of items){it.owner=id;it.ownerName=ch.name}
    PI.inv.push(...items);
    try{await locationNames(ch,[...new Set((d.orders||[]).map(o=>o.location_id))])}catch(e){console.warn('order locations',e)}
    const assets=items.reduce((s,i)=>s+i.val,0),wallet=d.wallet||0;
    let sellV=0,escrow=0;for(const o of d.orders||[]){if(o.is_buy_order)escrow+=o.escrow||0;else sellV+=o.price*o.volume_remain}
    try{await locationNames(ch,[...new Set((d.contracts||[]).flatMap(c=>[c.start_location_id,c.end_location_id]).filter(Boolean))])}catch(e){}
    PI.summary.set(id,{wallet:d.wallet,assets,sellV,escrow,orders:(d.orders||[]).length,ordersOk:d.ordersOk,total:wallet+assets+sellV+escrow,jobs:(d.jobs||[]).length,bps:(d.bps||[]).length,t:d.t,slots:slotsFor(d)});
  }
  try{await planetNames([...new Set([...PI.data.values()].flatMap(d=>(d.colonies||[]).map(c=>c.planet_id)))])}catch(e){log('warn','Planet names',e)}
  try{const moons=[...new Set([...(PI.corps||new Map()).values()].flatMap(c=>(c.extractions||[]).map(e=>e.moon_id)))].filter(id=>!S.locs?.[id]);
    if(moons.length){S.locs=S.locs||{};await pool(moons,4,async id=>{try{S.locs[id]={n:(await esi('/universe/moons/'+id)).name}}catch(e){}});writeJ('locations.json',S.locs)}}catch(e){}
  PI.corpSummary=null;
  if(incCorp)for(const [cid,c] of PI.corps||[]){
    const via=PI.chars.find(x=>x.id===c.via)||PI.chars[0];if(!via)continue;
    let items=[];try{items=await buildInventory(via,{assetsRaw:c.assetsRaw||[],assetNames:{}})}catch(e){log('error','Corp inventory',e)}
    for(const it of items){it.owner=cid;it.ownerName=c.label}
    PI.inv=(PI.inv||[]).concat(items);
    try{await locationNames(via,[...new Set((c.orders||[]).map(o=>o.location_id))])}catch(e){}
    const cs=PI.corpSummary||(PI.corpSummary={assets:0,orders:0,names:[]});
    cs.assets+=items.reduce((a,i)=>a+i.val,0);cs.orders+=(c.orders||[]).reduce((a,o)=>a+(o.is_buy_order?(o.escrow||0):o.price*o.volume_remain),0);cs.names.push(c.label);
  }
  if(!PI.data.size)PI.inv=null;
  // "Have" counts for the calculator cover every pilot's hangars (no blueprint copies)
  const many=PI.chars.length>1;
  PI.assets=new Map();PI.haveAt=new Map();PI.haveLoc=new Map();
  for(const it of PI.inv||[]){if(it.bpc)continue;PI.assets.set(it.type,(PI.assets.get(it.type)||0)+it.qty);
    {const m2=PI.haveLoc.get(it.type)||new Map();m2.set(it.locName,(m2.get(it.locName)||0)+it.qty);PI.haveLoc.set(it.type,m2)}
    const k=it.locName+(many?' ('+it.ownerName+')':''),m=PI.haveAt.get(it.type)||new Map();m.set(k,(m.get(k)||0)+it.qty);PI.haveAt.set(it.type,m)}
  fillOwnerSelects();
  applyPilot();
  try{checkAlerts()}catch(e){log('error','Alerts',e)}
  try{recordNW();renderNWHist()}catch(e){log('error','Net worth history',e)}
  if($('assetsView').style.display!=='none')renderAssets();
  if($('ordersView').style.display!=='none')renderOrders();
  if(cur){applyOwnedBP(S.products.get(cur.pid));render()}
}
const portraitFail=new Set();
async function portrait(id,img){
  const f='char_'+id+'.jpg';
  if(portraitFail.has(id))return;
  try{if(!(await D.fs.exists(P(f))))await D.download('https://images.evetech.net/characters/'+id+'/portrait?size=128',P(f));
    img.src='data:image/jpeg;base64,'+await D.fs.readFile(P(f),'base64')}catch{portraitFail.add(id)}
}
let bp2prod=null;
const prodOfBP=id=>{if(!bp2prod){bp2prod=new Map();for(const [pid,b] of S.products)if(!bp2prod.has(b.bp))bp2prod.set(b.bp,pid)}return bp2prod.get(id)};
function applyOwnedBP(bp){
  if(!bp){$('bpInfo').textContent='';return}
  if(!pilotOn()||!PI.bps||bp.act===11){$('bpInfo').textContent='';return}
  const all=PI.bps.filter(b=>b.type_id===bp.bp),mine=all.filter(b=>b.owner===PI.active),own=mine.length?mine:all;
  if(!own.length){$('bpInfo').textContent=(PI.chars.length>1?'None of your pilots own':(activeChar()?.name||'Your pilot')+" doesn't own")+' this blueprint, so ME/TE are yours to set.';return}
  own.sort((a,b)=>isBPO(b)-isBPO(a)||b.material_efficiency-a.material_efficiency||b.time_efficiency-a.time_efficiency);
  const b=own[0];$('me').value=b.material_efficiency;$('te').value=b.time_efficiency;
  $('bpInfo').textContent='Using '+(b.owner===PI.active?'your':ownerName(b.owner)+"'s")+' '+(isBPO(b)?'original (BPO)':'copy with '+b.runs+' runs left')+': ME '+b.material_efficiency+' / TE '+b.time_efficiency+(all.length>1?' · your pilots have '+all.length+' of these':'')+(b.owner!==PI.active?' (move it to '+ownerName(PI.active)+' to build with it)':'');
}
function applyPilot(){
  const ch=activeChar(),on=pilotOn(),n=PI.chars.length;
  $('pilotOpts').hidden=!ch;
  $('setup').style.order=n?'9':'';
  $('pilotName').textContent=ch?ch.name:'No pilot connected';
  const tot=[...(PI.summary||new Map()).values()].reduce((s,x)=>s+x.total,0);
  $('pilotSub').textContent=ch?(n>1?n+' pilots · '+short(tot)+' ISK total':(PI.summary?.get(ch.id)?short(PI.summary.get(ch.id).total)+' ISK':''))+(PI.synced?' · synced '+new Date(PI.synced).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}):''):'Log in with EVE Online';
  if(ch)portrait(ch.id,$('pilotImg'));else $('pilotImg').removeAttribute('src');
  for(const [k,id] of [['ind',SK.ind],['adv',SK.adv],['rea',SK.rea]]){$(k).disabled=on;if(on)$(k).value=PI.skills[id]||0}
  $('stax').disabled=$('broker').disabled=on;
  if(on){$('stax').value=salesTax().toFixed(2);$('broker').value=brokerFor('jita').toFixed(2)}
  $('usePilotLbl').textContent=ch?'Use '+ch.name+"'s skills, standings and blueprints":'Use pilot skills, standings and blueprints';
  $('useAssetsLbl').textContent=n>1?'Subtract materials my pilots already own':'Subtract materials I already own';
  $('pilotTax').textContent=on?'Calculator uses '+ch.name+': sales tax '+salesTax().toFixed(2)+'% (Accounting '+(PI.skills[SK.acc]||0)+') · broker fee by hub: '+HUBS.map(h=>h.n.split(' ')[0]+' '+brokerFor(h.k).toFixed(2)+'%').join(', ')+' (Broker Relations '+(PI.skills[SK.bro]||0)+', raw standings)':'';
  renderAcct();
}
const ownerName=id=>PI.chars.find(c=>c.id===id)?.name||PI.corps?.get(id)?.label||'Pilot '+id;
function fillOwnerSelects(){
  const corpOpts=$('incCorp').checked?[...(PI.corps||new Map())].map(([id,c])=>'<option value="'+id+'">'+esc(c.label)+'</option>').join(''):'';
  const opts='<option value="all">All pilots</option>'+PI.chars.map(c=>'<option value="'+c.id+'">'+esc(c.name)+'</option>').join('');
  for(const id of ['bpOwner','aOwner','oOwner','trOwner','piOwner','skOwner','mnOwner','lsOwner']){const el=$(id),v=el.value,withCorp=['bpOwner','aOwner','oOwner'].includes(id);
    el.innerHTML=opts+(withCorp?corpOpts:'');el.value=[...el.options].some(o=>o.value===v)?v:(id==='skOwner'&&PI.active?String(PI.active):'all');el.hidden=PI.chars.length<2&&!(withCorp&&corpOpts)}
}
function renderAcct(){
  mergeJournal();showNextSync();
  if(homeOn())setTimeout(renderHome,0);
  if($('incomeView')&&$('incomeView').style.display!=='none')setTimeout(renderIncome,0);
  if($('timelineView')&&$('timelineView').style.display!=='none')setTimeout(renderTimeline,0);
  if($('skillsView')&&$('skillsView').style.display!=='none')setTimeout(()=>{renderSkills();renderSkillPlan()},0);
  const sum=PI.summary||new Map(),list=PI.chars.map(c=>({c,x:sum.get(c.id)})).sort((a,b)=>(b.x?.total||0)-(a.x?.total||0));
  const T=list.reduce((t,{x})=>{if(x){t.w+=x.wallet||0;t.a+=x.assets;t.o+=x.sellV+x.escrow;t.j+=x.jobs}return t},{w:0,a:0,o:0,j:0});
  const max=Math.max(1,...list.map(({x})=>x?.total||0));
  $('netWorth').innerHTML=PI.chars.length?[[short(T.w+T.a+T.o)+' ISK','estimated net worth'+(PI.chars.length>1?', all pilots':'')],[short(T.w),'in wallets'],[short(T.a),'in assets'],[short(T.o),'in market orders'],[String(PI.chars.length),PI.chars.length===1?'pilot':'pilots'],[String(T.j),'jobs running']].map((k,i)=>'<div'+(i===0?' class="big"':'')+'><b>'+esc(k[0])+'</b><small>'+esc(k[1])+'</small></div>').join(''):'';
  $('chars').innerHTML=list.length?list.map(({c,x})=>'<div class="char'+(c.id===PI.active?' on':'')+'"><img data-pid="'+c.id+'" alt=""><div class="cinfo"><b>'+esc(c.name)+(c.id===PI.active?' <span class="badge">Builder</span>':'')+(c.stale?' <span class="badge warn">Log in again</span>':(c.scopes&&selectedScopes().some(sc=>!c.scopes.includes(sc))?' <span class="badge warn" title="This login is missing some of the permissions you ticked. Log in as this character again.">Log in again for new permissions</span>':''))+'</b>'+
    (x?'<div class="cnum"><span><small>Wallet</small>'+short(x.wallet)+'</span><span><small>Assets</small>'+short(x.assets)+'</span>'+(x.orders?'<span><small>Orders</small>'+short(x.sellV+x.escrow)+'</span>':'')+'<span><small>Total</small><b>'+short(x.total)+'</b></span></div><div class="prog"><i style="width:'+(x.total/max*100)+'%"></i></div><span class="dim" style="font-size:12.5px">'+(x.slots?'Slots: '+x.slots.m[0]+'/'+x.slots.m[1]+' build · '+x.slots.s[0]+'/'+x.slots.s[1]+' science · '+x.slots.r[0]+'/'+x.slots.r[1]+' reactions · '+x.slots.p[0]+'/'+x.slots.p[1]+' planets<br>':'')+x.jobs+' job'+(x.jobs===1?'':'s')+' · '+(x.ordersOk?x.orders+' order'+(x.orders===1?'':'s'):'orders need new permission')+' · '+x.bps+' blueprint'+(x.bps===1?'':'s')+(x.t?' · synced '+new Date(x.t).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}):'')+'</span>':'<span class="dim" style="font-size:13px">Syncing…</span>')+
    '<span class="dim" style="display:block;font-size:12px;margin-top:4px">'+(PI.data.get(c.id)?.t?'Synced '+ago(PI.data.get(c.id).t):'Not synced yet')+'</span>'+'</div><div class="x"><label class="pst" title="Colour for this pilot\'s tags"><input type="color" data-pcol="'+c.id+'" value="'+(pstyle(c.id).color||PCOL[PI.chars.indexOf(c)%PCOL.length])+'"></label><input class="pnick" data-pnick="'+c.id+'" placeholder="Nickname" value="'+esc(pstyle(c.id).nick||'')+'" title="Short name shown on tags">'+(c.id===PI.active?'':'<button data-use="'+c.id+'" title="Use this pilot\'s skills, standings and blueprints in the calculator">Make builder</button>')+'<button class="ghost" data-rm="'+c.id+'">Remove</button></div></div>').join(''):'<p class="dim">No pilots yet. Log in above.</p>';
  for(const im of $('chars').querySelectorAll('img[data-pid]'))portrait(+im.dataset.pid,im);
  const idle={m:0,s:0,r:0};for(const {x} of list)if(x?.slots){idle.m+=x.slots.m[1]-x.slots.m[0];idle.s+=x.slots.s[1]-x.slots.s[0];idle.r+=x.slots.r[1]-x.slots.r[0]}
  $('slotSum').textContent=list.some(({x})=>x?.slots)?'Idle slots: '+idle.m+' manufacturing · '+idle.s+' science · '+idle.r+' reactions':'';
  if(PI.corpSummary)$('netWorth').insertAdjacentHTML('beforeend','<div><b>'+short(PI.corpSummary.assets+PI.corpSummary.orders)+'</b><small>'+esc(PI.corpSummary.names.join(', '))+' (not in net worth)</small></div>');
  const many=PI.chars.length>1||!!PI.corps?.size;
  $('jobs').tHead.innerHTML='<tr>'+(many?'<th>Pilot</th>':'')+'<th>Product</th><th>Activity</th><th class="num">Runs</th><th>Status</th><th class="num">Finishes</th></tr>';
  const jobs=(PI.jobs||[]).slice().sort((a,b)=>new Date(a.end_date)-new Date(b.end_date)),cols=many?6:5;
  $('jobs').tBodies[0].innerHTML=jobs.length?jobs.map(j=>{const end=new Date(j.end_date),st=new Date(j.start_date),left=(end-Date.now())/1e3,pct=Math.min(100,Math.max(0,(Date.now()-st)/(end-st)*100));
    return '<tr>'+(many?'<td>'+esc(ownerName(j.owner))+'</td>':'')+'<td>'+esc(S.names[j.product_type_id]||S.names[j.blueprint_type_id]||'Type '+j.product_type_id)+'</td><td>'+esc(ACT[j.activity_id]||'Activity '+j.activity_id)+'</td><td class="num">'+j.runs+'</td><td>'+(left<=0&&j.status==='active'?'<span class="pos">Ready to deliver</span>':esc(j.status))+'<div class="prog"><i style="width:'+pct+'%"></i></div></td><td class="num">'+(left>0?cdh(end):'done')+'</td></tr>'}).join(''):'<tr><td colspan="'+cols+'" class="dim">'+(PI.active?'No running jobs.':'—')+'</td></tr>';
  renderBPs();
}
const BPV={k:'all',s:'n',d:1};
const isBPO=b=>b.runs===-1&&b.quantity!==-2;
function renderBPs(){
  const ow=$('bpOwner').value,many=PI.chars.length>1;
  const all=(PI.bps||[]).filter(b=>ow==='all'||String(b.owner)===ow).map(b=>({...b,n:S.names[b.type_id]||'Type '+b.type_id,o:isBPO(b),on:ownerName(b.owner)}));
  $('bpOwnerTh').hidden=!many;
  const nO=all.filter(b=>b.o).length;
  const counts={all:all.length,bpo:nO,bpc:all.length-nO};
  for(const b of $('bpKind').querySelectorAll('button')){b.setAttribute('aria-pressed',b.dataset.k===BPV.k);b.querySelector('small').textContent=PI.bps?counts[b.dataset.k].toLocaleString():''}
  for(const th of $('bps').tHead.querySelectorAll('th[data-s]')){if(th.dataset.s===BPV.s)th.setAttribute('aria-sort',BPV.d>0?'ascending':'descending');else th.removeAttribute('aria-sort')}
  const t=$('bpFilter').value.trim().toLowerCase();
  const key={n:b=>b.n.toLowerCase(),own:b=>b.on.toLowerCase(),kind:b=>b.o?0:1,me:b=>b.material_efficiency,te:b=>b.time_efficiency,runs:b=>b.o?Infinity:b.runs}[BPV.s];
  const rows=all.filter(b=>(BPV.k==='all'||(BPV.k==='bpo')===b.o)&&(!t||b.n.toLowerCase().includes(t)))
    .sort((a,b)=>{const x=key(a),y=key(b);return (x<y?-1:x>y?1:0)*BPV.d||a.n.localeCompare(b.n)});
  $('bps').tBodies[0].innerHTML=rows.length?rows.slice(0,400).map(b=>{const pid=prodOfBP(b.type_id);
    return '<tr><td>'+esc(b.n)+'</td>'+(many?'<td>'+esc(b.on)+'</td>':'')+'<td>'+(b.o?'Original':'<span class="dim">Copy</span>')+'</td><td class="num">'+b.material_efficiency+'</td><td class="num">'+b.time_efficiency+'</td><td class="num">'+(b.o?'∞':b.runs.toLocaleString())+'</td><td>'+(pid?'<button class="ghost" data-build="'+pid+'" style="padding:4px 10px;font-size:13px">Price it</button>':'')+'</td></tr>'}).join('')+(rows.length>400?'<tr><td colspan="7" class="dim">Showing 400 of '+rows.length.toLocaleString()+'. Use the filter to narrow it.</td></tr>':''):'<tr><td colspan="7" class="dim">'+(PI.active?'No blueprints match.':'—')+'</td></tr>';
}
async function loadPilots(){
  const d=await readJ('characters.json',{});
  PI.clientId=BUILTIN_CLIENT_ID||d.clientId||'';PI.chars=d.chars||[];PI.active=d.active||PI.chars[0]?.id||null;
  scopeSel=d.scopeSel||null;renderScopeGroups();if($('incCorp'))$('incCorp').checked=d.includeCorp!==false;
  for(const ch of PI.chars)if(!ch.scopes&&ch.access)ch.scopes=scopesOf(ch.access);
  $('clientId').value=PI.clientId;
  if(BUILTIN_CLIENT_ID){$('howto').hidden=true;$('clientId').closest('div').hidden=true}
  else if(!PI.clientId)$('howto').open=true;else $('howto').open=false;
  await prepLogin();
  fillOwnerSelects();
  if(PI.chars.length)await syncPilot(false);else applyPilot();
}
function bindPilot(){
  $('copyScopes').onclick=()=>D.copy(selectedScopes().join(' '));
  $('scopeGroups').addEventListener('change',e=>{const k=e.target.dataset.g;if(!k)return;scopeSel=scopeSel.filter(x=>x!==k);if(e.target.checked)scopeSel.push(k);renderScopeGroups();prepLogin();saveChars()});
  document.querySelector('[data-copy]').onclick=e=>D.copy(e.target.dataset.copy);
  $('clientId').addEventListener('input',()=>{prepLogin();saveChars()});
  $('loginBtn').addEventListener('click',e=>{
    if(!PI.clientId){e.preventDefault();$('howto').open=true;$('ssoMsg').textContent='Paste your Client ID first.';$('clientId').focus();return}
    e.preventDefault();
    log('info','Opening EVE login window, callback',CB,'· asking for',selectedScopes().length,'permissions');
    $('ssoMsg').innerHTML='<b>In the EVE window:</b> pick your character, then click the <b>Authorize</b> button at the bottom of the permission list (scroll down if you don\'t see it). The window closes by itself when it worked. If it doesn\'t, click <b>Use my web browser</b>.';
    D.ssoWindow($('loginBtn').href,CB).then(finishLogin,err=>{
      if(err&&/cancelled/.test(err.message)){$('ssoMsg').textContent='Login window closed.';return}
      $('ssoMsg').textContent='The login window failed, so I opened it in your browser instead.';
      D.openExternal($('loginBtn').href);$('pasteRow').hidden=false;listen();
    });
  });
  $('pasteGo').onclick=()=>finishLogin($('pasteUrl').value.trim());
  $('scopeAll').onclick=()=>{scopeSel=SCOPE_GROUPS.filter(g=>!g.req).map(g=>g.k);renderScopeGroups();prepLogin();saveChars();$('ssoMsg').textContent='All permissions ticked. Now log in as each character.'};
  $('loginExt').onclick=()=>{if(!PI.clientId){$('howto').open=true;$('ssoMsg').textContent='Paste your Client ID first.';return}
    log('info','Opening EVE login in the web browser');D.openExternal($('loginBtn').href);$('pasteRow').hidden=false;
    $('ssoMsg').innerHTML='Log in and click <b>Authorize</b> in your browser. The app picks it up automatically; if your browser ends on a "can\'t connect" page, paste its address below.';listen()};
  $('syncBtn').onclick=()=>syncPilot(true).catch(e=>status(e.message));
  $('bpFilter').addEventListener('input',renderBPs);
  $('bpOwner').addEventListener('change',renderBPs);
  // automatic pilot sync: every 30 minutes by default (Settings > Data > Sync pilots every)
  lastAuto=Date.now();
  setInterval(()=>{const m=+(S.settings.syncMin??30);if(!m||!PI.chars.length||syncing||Date.now()-lastAuto<m*60e3)return;lastAuto=Date.now();showNextSync();syncPilot(false).catch(e=>log('error','Auto-sync failed',e))},60e3);
  showNextSync();
  $('syncNow').onclick=syncEverything;
  $('bpKind').addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(b){BPV.k=b.dataset.k;renderBPs()}});
  const sortBy=th=>{if(!th)return;const k=th.dataset.s;if(BPV.s===k)BPV.d=-BPV.d;else{BPV.s=k;BPV.d=k==='n'||k==='kind'||k==='own'?1:-1}renderBPs()};
  $('bps').tHead.addEventListener('click',e=>sortBy(e.target.closest('th[data-s]')));
  $('bps').tHead.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();sortBy(e.target.closest('th[data-s]'))}});
  $('usePilot').addEventListener('change',()=>{applyPilot();if(cur)applyOwnedBP(S.products.get(cur.pid));render()});
  $('useAssets').addEventListener('change',render);
  $('chars').addEventListener('change',e=>{const c=e.target.dataset.pcol,n=e.target.dataset.pnick;if(!c&&!n)return;const st=S.settings.pilotStyle=S.settings.pilotStyle||{},id=c||n;st[id]=st[id]||{};
    if(c)st[id].color=e.target.value;if(n)st[id].nick=e.target.value.trim().slice(0,20);saveSettings();status('Pilot tag updated')});
  $('chars').addEventListener('click',async e=>{
    const u=e.target.closest('[data-use]'),r=e.target.closest('[data-rm]');
    if(u){PI.active=+u.dataset.use;await saveChars();await combinePilots()}
    if(r){const id=+r.dataset.rm,ch=PI.chars.find(c=>c.id===id);
      try{await D.http({url:'https://login.eveonline.com/v2/oauth/revoke',body:new URLSearchParams({token_type_hint:'refresh_token',token:ch.refresh,client_id:PI.clientId}).toString(),headers:{'Content-Type':'application/x-www-form-urlencoded'}})}catch{}
      PI.chars=PI.chars.filter(c=>c.id!==id);PI.data.delete(id);if(PI.active===id)PI.active=PI.chars[0]?.id||null;
      await saveChars();try{await D.fs.rm(P('pilot_'+id+'.json'))}catch{}
      await combinePilots();render()}
  });
  $('bps').addEventListener('click',e=>{const b=e.target.closest('[data-build]');if(b){$('tabBuild').click();selectProduct(+b.dataset.build)}});
  setInterval(()=>{if($('acctView').style.display!=='none')renderAcct()},60e3);
}
