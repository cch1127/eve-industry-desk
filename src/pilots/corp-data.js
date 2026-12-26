// Job slots, planet names and corporation data.

/* ---------- job slots, planet names, corporation ---------- */
const lvl=(skills,name)=>{const id=S.byName.get(name);return id&&skills?(skills[id]||0):0};
function slotsFor(d){
  const k=d.skills;if(!k)return null;
  const used={m:0,s:0,r:0};for(const j of d.jobs||[]){if(j.status!=='active'&&j.status!=='paused')continue;const a=j.activity_id;if(a===1)used.m++;else if(a===9||a===11)used.r++;else used.s++}
  return{m:[used.m,1+lvl(k,'Mass Production')+lvl(k,'Advanced Mass Production')],s:[used.s,1+lvl(k,'Laboratory Operation')+lvl(k,'Advanced Laboratory Operation')],r:[used.r,1+lvl(k,'Mass Reactions')+lvl(k,'Advanced Mass Reactions')],p:[(d.colonies||[]).length,1+lvl(k,'Interplanetary Consolidation')]};
}
async function planetNames(ids){
  S.locs=S.locs||await readJ('locations.json',{});
  const need=ids.filter(id=>!S.locs[id]);if(!need.length)return;
  await pool(need,4,async id=>{try{const r=await esi('/universe/planets/'+id);S.locs[id]={n:r.name}}catch(e){}});
  await writeJ('locations.json',S.locs);
}
const CORP_MINING='esi-industry.read_corporation_mining.v1',CORP_STRUCT='esi-corporations.read_structures.v1';
const CORP_SCOPES=['esi-assets.read_corporation_assets.v1','esi-industry.read_corporation_jobs.v1','esi-corporations.read_blueprints.v1','esi-markets.read_corporation_orders.v1'];
let corpDeny=null;
async function syncCorps(force){
  PI.corps=PI.corps||new Map();corpDeny=corpDeny||await readJ('corp-access.json',{});
  if(!$('incCorp').checked){PI.corps.clear();return}
  const byCorp=new Map();
  for(const ch of PI.chars){const d=PI.data.get(ch.id);if(!d?.corp||d.corp<2000000)continue; // skip NPC corporations
    if(![...CORP_SCOPES,CORP_MINING,CORP_STRUCT].some(sc=>hasScope(ch,sc)&&ch.scopes))continue;(byCorp.get(d.corp)||byCorp.set(d.corp,[]).get(d.corp)).push(ch)}
  for(const id of [...PI.corps.keys()])if(!byCorp.has(id))PI.corps.delete(id);
  for(const [cid,chars] of byCorp){
    const f='corp_'+cid+'.json';let c=await readJ(f,null);
    if(!force&&c&&Date.now()-c.t<30*60e3){PI.corps.set(cid,c);continue}
    let info=null;try{info=await esi('/corporations/'+cid)}catch(e){}
    let got=null;
    for(const ch of chars){
      status('Syncing corporation data via '+ch.name+'…');
      const g=async(path,all,sc)=>{if(!hasScope(ch,sc))return null;const k=ch.id+' '+path.replace(/\/\d+$/,'/{id}');
        if(corpDeny[k]&&Date.now()-corpDeny[k]<(force?36e5:12*36e5))return null; // Sync now re-checks after 1 hour, automatic syncs after 12
        try{const r=all?await authAll(ch,path):await authGet(ch,path);if(corpDeny[k]){delete corpDeny[k];writeJ('corp-access.json',corpDeny)}return r}
        catch(e){if(/HTTP 403/.test(e.message)){if(!corpDeny[k])log('info',ch.name+' has no corp role for '+path.split('/').slice(3).join('/')+'; will check again in 12 hours');corpDeny[k]=Date.now();writeJ('corp-access.json',corpDeny)}else log('info','Corp '+path.split('/').pop()+' failed for '+ch.name+': '+e.message);return null}};
      const base='/corporations/'+cid;
      const [assets,jobs,bps,orders,obs,structs,extr]=await Promise.all([g(base+'/assets',1,CORP_SCOPES[0]),g(base+'/industry/jobs',0,CORP_SCOPES[1]),g(base+'/blueprints',1,CORP_SCOPES[2]),g(base+'/orders',1,CORP_SCOPES[3]),g('/corporation/'+cid+'/mining/observers',1,CORP_MINING),
        g(base+'/structures',1,CORP_STRUCT),g('/corporation/'+cid+'/mining/extractions',0,CORP_MINING)]);
      let observers=null;
      if(obs){observers=[];const since=Date.now()-31*864e5;
        await pool(obs,3,async o=>{const e=await g('/corporation/'+cid+'/mining/observers/'+o.observer_id,1,CORP_MINING);observers.push({id:o.observer_id,type:o.observer_type,last:o.last_updated,entries:(e||[]).filter(x=>new Date(x.last_updated).getTime()>since)})})}
      if(assets||jobs||bps||orders||observers||structs||extr){got={t:Date.now(),via:ch.id,assetsRaw:(assets||[]).map(a=>[a.item_id,a.type_id,a.quantity,a.location_id,a.location_flag,a.location_type,a.is_blueprint_copy?1:0,a.is_singleton?1:0]),jobs:jobs||[],bps:bps||[],orders:orders||[],observers:observers||[],structures:structs||[],extractions:extr||[],structOk:!!structs,extrOk:!!extr};break}
    }
    if(!got){if(c)PI.corps.set(cid,c);continue}
    got.label='['+(info?.ticker||'CORP')+'] '+(info?.name||'Corporation '+cid);
    await writeJ(f,got);PI.corps.set(cid,got);
  }
}
