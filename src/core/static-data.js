// CCP static data (items, blueprints, systems) and item names.

/* ---------- static data ---------- */
async function loadSDE(force){
  // CCP's official Static Data Export (sde.evetech.net), boiled down to a small local cache
  let c=await readJ(SDE_CACHE,null),stale=false;
  if(c&&c.v!==5){if(c.v===3||c.v===4)log('info','Static data needs a one-time refresh for research times and skill data');c=null}
  if(c&&!force&&!(await fresh(SDE_CACHE,12*36e5))){
    try{const r=await D.http({url:SDE_INDEX});const idx=JSON.parse(r.body);if(idx.buildNumber&&idx.buildNumber!==c.build){stale=true;log('info','New EVE static data build '+idx.buildNumber+' (have '+c.build+')')}
      else await D.fs.writeFile(P(SDE_CACHE),JSON.stringify(c))}
    catch(e){log('warn','Could not check for new static data, using cached build',c.build)}
  }
  if(!c||stale||force){
    status('Downloading EVE static data from CCP (first run takes a minute)…');
    try{c=await D.sdeBuild()}catch(e){if(c){log('warn','Static data update failed, keeping build '+c.build,e)}else throw e}
    if(c&&!c.cached){c.cached=1;await writeJ(SDE_CACHE,c)}
  }
  S.products.clear();S.mats.clear();S.times.clear();
  for(const [pid,bp,act,qty] of c.products){const ex=S.products.get(pid);if(ex&&ex.act===1)continue;S.products.set(pid,{bp,act,qty})}
  for(const k in c.mats)S.mats.set(k,c.mats[k].map(([id,q])=>({id,q})));
  for(const k in c.times)S.times.set(k,c.times[k]);
  S.names=Object.assign(await readJ(NAMES_FILE,{}),c.names);
  S.systems=c.systems.filter(x=>x[1]).map(([id,n,sec,reg])=>({id,n,sec:+sec||0,reg}));
  S.sysById=new Map(S.systems.map(x=>[x.id,x]));
  Object.assign(S,{inv:c.inv||{},groups:c.groups||{},cats:c.cats||{},tg:c.tg||{},tv:c.tv||{},tp:c.tp||{},tech:c.tech||{},pub:c.pub||{},mkt:c.mkt||{},reproc:c.reproc||{},schem:c.schem||{},dec:c.dec||{},allSkills:null});
  // Reverse lookups: which T1 blueprint invents a T2 blueprint, skill ids by name, PI schematic by output
  S.invBy=new Map();for(const [bp,iv] of Object.entries(S.inv))for(const [p,q,pr] of iv.products)S.invBy.set(p,{t1:+bp,q,prob:pr,...iv});
  S.byName=new Map();for(const [id,n] of Object.entries(c.names))if(S.pub[id]&&!S.byName.has(n))S.byName.set(n,+id);
  S.schemByOut=new Map();for(const [id,x] of Object.entries(S.schem))if(x.out)S.schemByOut.set(x.out[0],{id:+id,...x});
  S.sysByName=new Map(S.systems.map(x=>[x.n.toLowerCase(),x]));
  S.bsk=c.bsk||{};S.rsch=c.rsch||{};S.sdog=c.sdog||{};S.gateAdj=new Map();for(const [a,b] of c.gates||[]){(S.gateAdj.get(a)||S.gateAdj.set(a,[]).get(a)).push(b);(S.gateAdj.get(b)||S.gateAdj.set(b,[]).get(b)).push(a)}
  $('syslist').innerHTML=S.systems.filter(x=>x.id<31000000).map(x=>'<option value="'+esc(x.n)+'">').join('');
  prodList=allList=bp2prod=null;
  log('info','Static data build '+c.build+': '+S.products.size+' buildable items, '+Object.keys(c.names).length+' item names, '+S.systems.length+' systems');
  $('dataInfo').textContent=S.products.size.toLocaleString()+' buildable items · CCP static data build '+c.build+(c.release?' ('+c.release.slice(0,4)+'-'+c.release.slice(4,6)+'-'+c.release.slice(6,8)+')':'')+'. Prices and indices from ESI and Fuzzwork Market.';
}

async function loadIndices(force){
  let adj=await readJ('adjusted.json',null),ci=await readJ('indices.json',null);
  if(force||!adj||!(await fresh('adjusted.json',36e5))){status('Fetching adjusted prices…');adj=await esi('/markets/prices');await writeJ('adjusted.json',adj)}
  if(force||!ci||!(await fresh('indices.json',36e5))){status('Fetching system cost indices…');ci=await esi('/industry/systems');await writeJ('indices.json',ci)}
  S.adj=new Map(adj.map(x=>[x.type_id,x.adjusted_price||0]));
  S.avg=new Map(adj.map(x=>[x.type_id,x.average_price||x.adjusted_price||0]));
  S.ci=new Map(ci.map(x=>[x.solar_system_id,Object.fromEntries(x.cost_indices.map(c=>[c.activity,c.cost_index]))]));
}

/* ---------- item names ---------- */
// v2 cache file: the old one could hold names wrongly marked unknown after a temporary ESI error
const NAMES_FILE='names-v2.json';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function namesBatch(ids){
  // Retry temporary failures (rate limits, server hiccups); only a 404 means an id in the batch is invalid
  for(let a=0;a<4;a++){
    try{const r=await esi('/universe/names',JSON.stringify(ids));for(const x of r)S.names[x.id]=x.name;return true}
    catch(e){const m=/HTTP (\d+)/.exec(e.message),code=m?+m[1]:0;
      if(code===404||code===400)return false;
      await sleep([2000,6000,15000,30000][a])}
  }
  return null; // gave up for now: leave unknown so it's tried again next time
}
async function resolveNames(ids,progress){
  let done=0;const total=ids.length;
  const go=async ids=>{
    const ok=await namesBatch(ids);
    if(ok===false){if(ids.length===1){S.names[ids[0]]=null;return}const h=ids.length>>1;await go(ids.slice(0,h));await go(ids.slice(h))}
  };
  const chunks=[];for(let i=0;i<ids.length;i+=1000)chunks.push(ids.slice(i,i+1000));
  await pool(chunks,2,async c=>{await go(c);done+=c.length;if(progress)status('Naming items… '+Math.round(done/total*100)+'%')});
  await writeJ(NAMES_FILE,S.names);
  prodList=allList=null;
}
// Names for things the pilot owns: always valid ids, so retry any that are still unknown
async function ensureNames(ids){
  const miss=[...new Set(ids)].filter(id=>id&&!S.names[id]);
  if(miss.length)await resolveNames(miss,false);
}
