// The Corp page: structures, moon extractions, buyback.

/* ---------- corporation: structures, extractions, buyback ---------- */
const STATE={shield_vulnerable:'Online',armor_reinforce:'Armor reinforced',hull_reinforce:'Hull reinforced',armor_vulnerable:'Armor timer running',hull_vulnerable:'Hull timer running',anchoring:'Anchoring',anchor_vulnerable:'Anchoring (vulnerable)',onlining_vulnerable:'Onlining',deploy_vulnerable:'Deploying',fitting_invulnerable:'Fitting',online_deprecated:'Online',unanchored:'Unanchored',unknown:'Unknown'};
const isReinforced=st=>/reinforce|_vulnerable$/.test(st||'')&&st!=='shield_vulnerable';
async function renderCorp(){
  const now=Date.now(),fd=+$('fuelDays').value||3,cs=[...(PI.corps||new Map()).values()];
  const st=cs.flatMap(c=>(c.structures||[]).map(x=>({...x,corp:c.label})));
  const anyOk=cs.some(c=>c.structOk);
  const fuelLeft=x=>x.fuel_expires?(new Date(x.fuel_expires)-now)/864e5:null;
  st.sort((a,b)=>(fuelLeft(a)??1e9)-(fuelLeft(b)??1e9));
  const low=st.filter(x=>{const f=fuelLeft(x);return f!=null&&f<fd}).length,rf=st.filter(x=>isReinforced(x.state)).length;
  $('csSum').innerHTML=st.length?[[String(st.length),'structures'],[String(low),'fuel under '+fd+' days',low?'neg':''],[String(rf),'reinforced or timer running',rf?'neg':''],[String(st.filter(x=>!x.fuel_expires).length),'no fuel (low power)','']].map(x=>'<div><b class="'+x[2]+'" style="display:block;font:800 22px/1.1 \'Exo 2\',sans-serif">'+esc(x[0])+'</b><small class="dim">'+esc(x[1])+'</small></div>').join(''):'';
  $('csTab').innerHTML=st.length?'<thead><tr><th>Structure</th><th>System</th><th class="num">Fuel left</th><th>State</th><th>Services</th><th class="num">Reinforce hour</th></tr></thead><tbody>'+st.map(x=>{const f=fuelLeft(x),on=(x.services||[]).filter(v=>v.state==='online');
    return '<tr><td>'+esc(x.name||'Structure '+x.structure_id)+'<small class="dim" style="display:block">'+esc(S.names[x.type_id]||'')+' · '+esc(x.corp)+'</small></td><td>'+esc(S.sysById?.get(x.system_id)?.n||x.system_id)+'</td><td class="num '+(f==null?'side-b':f<fd?'neg':f<7?'side-b':'pos')+'">'+(f==null?'No fuel':f<=0?'Out of fuel':cdh(x.fuel_expires,'Out of fuel'))+(x.fuel_expires?'<small class="dim" style="display:block">'+esc(new Date(x.fuel_expires).toLocaleString([], {month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}))+'</small>':'')+'</td><td class="'+(isReinforced(x.state)?'neg':'')+'">'+esc(STATE[x.state]||x.state)+(x.state_timer_end&&new Date(x.state_timer_end)>now?'<small class="dim" style="display:block">'+cdh(x.state_timer_end,'timer ended','timer ends in ')+'</small>':'')+'</td><td style="font-size:12.5px">'+(x.services?.length?on.length+'/'+x.services.length+' online: '+esc(on.map(v=>v.name).join(', ')):'—')+'</td><td class="num">'+(x.reinforce_hour!=null?String(x.reinforce_hour).padStart(2,'0')+':00 EVE':'—')+'</td></tr>'}).join('')+'</tbody>':'<tbody><tr><td class="dim">'+(anyOk?'No structures.':cs.length?'Tick "Corp structures" on the Pilots page and log in again with a character that has the Station Manager role.':'Turn on corporation data on the Pilots page (needs corp roles in game).')+'</td></tr></tbody>';
  // extractions
  const ex=cs.flatMap(c=>(c.extractions||[]).map(x=>({...x,corp:c.label,via:c.via})));
  if(ex.length){S.locs=S.locs||{};const need=ex.map(x=>x.moon_id).filter(id=>!S.locs[id]);await pool(need,4,async id=>{try{S.locs[id]={n:(await esi('/universe/moons/'+id)).name}}catch(e){}});if(need.length)writeJ('locations.json',S.locs)}
  const sname=id=>st.find(x=>x.structure_id===id)?.name||locLabel(id);
  ex.sort((a,b)=>new Date(a.chunk_arrival_time)-new Date(b.chunk_arrival_time));
  $('cmTab').innerHTML=ex.length?'<thead><tr><th>Refinery</th><th>Moon</th><th>Status</th><th class="num">Chunk arrives</th><th class="num">Auto-fractures</th></tr></thead><tbody>'+ex.map(x=>{const arr=new Date(x.chunk_arrival_time),dec=new Date(x.natural_decay_time),ready=arr<=now;
    return '<tr><td>'+esc(sname(x.structure_id))+'<small class="dim" style="display:block">'+esc(x.corp)+'</small></td><td>'+esc(S.locs?.[x.moon_id]?.n||'Moon '+x.moon_id)+'</td><td class="'+(ready?'pos':'')+'">'+(ready?(dec>now?'Ready to fracture':'Fractured'):'Extracting')+'</td><td class="num">'+(ready?'arrived':cdh(arr,'arrived'))+'<small class="dim" style="display:block">'+esc(arr.toLocaleString([], {month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}))+'</small></td><td class="num">'+(dec>now?cdh(dec):'done')+'</td></tr>'}).join('')+'</tbody>':'<tbody><tr><td class="dim">'+(cs.some(c=>c.extrOk)?'No moon extractions running.':'Needs "Corp moon mining" ticked on the Pilots page and a character with the Station Manager or Director role.')+'</td></tr></tbody>';
}
let BBQ=null;
async function runBuyback(){
  const {items,unknown}=parseItems($('byIn').value);if(!items.size){$('byTab').innerHTML='<tbody><tr><td class="dim">No items recognised.</td></tr></tbody>';return}
  const ids=new Set(items.keys());for(const id of items.keys())for(const [m] of S.reproc[id]||[])ids.add(m);
  await prices([...ids]);
  const hk=$('byHub').value,y=(+$('byYield').value||0)/100,pct=(+$('byPct').value||0)/100,basis=$('byBasis').value;
  let tot=0,base=0;
  BBQ=[...items].map(([id,q])=>{const v=oreValues(id,q,hk,y),b=basis==='ore'?(v.ore??0):basis==='ref'?(v.ref??v.ore??0):v.best;tot+=b*pct;base+=b;return{id,q,v,b,pay:b*pct}});
  $('bySum').innerHTML=[[short(base),'value at '+HUBS.find(h=>h.k===hk).n.split(' ')[0]],[short(tot),'to pay ('+(pct*100)+'%)','pos'],[short(base-tot),'corp margin','']].map(x=>'<div><b class="'+x[2]+'" style="display:block;font:800 22px/1.1 \'Exo 2\',sans-serif">'+esc(x[0])+'</b><small class="dim">'+esc(x[1])+'</small></div>').join('');
  $('byTab').innerHTML='<thead><tr><th>Item</th><th class="num">Qty</th><th class="num">As ore</th><th class="num">Refined</th><th class="num">Basis</th><th class="num">Pay</th></tr></thead><tbody>'+BBQ.map(r=>'<tr><td>'+esc(S.names[r.id])+'</td><td class="num">'+fmt(r.q)+'</td><td class="num">'+(r.v.ore==null?'—':short(r.v.ore))+'</td><td class="num">'+(r.v.ref==null?'—':short(r.v.ref))+'</td><td class="num">'+short(r.b)+'</td><td class="num pos">'+fmt(r.pay)+'</td></tr>').join('')+(unknown.length?'<tr><td colspan="6" class="dim">Not recognised: '+esc(unknown.slice(0,10).join(', '))+'</td></tr>':'')+'</tbody>';
  BBQ.total=tot;
}
