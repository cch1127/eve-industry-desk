// The Assets page.

/* ---------- assets / inventory ---------- */
let ASel='all',aT,AView='tree',AHold=null;const AOpen=new Set();
const FLAGS={Hangar:'Item hangar',Cargo:'Cargo hold',DroneBay:'Drone bay',FighterBay:'Fighter bay',ShipHangar:'Ship maintenance bay',FleetHangar:'Fleet hangar',Deliveries:'Deliveries',AssetSafety:'Asset safety',CorpseBay:'Corpse bay',HangarAll:'Hangar',Unlocked:'',Locked:'',AutoFit:'',SubSystemBay:'Subsystem bay',QuafeBay:'Quafe bay',InfrastructureHangar:'Infrastructure hangar',StructureFuel:'Fuel bay',Implant:'Implants',Skill:'Skills',Wardrobe:'Wardrobe'};
function flagLabel(f){if(!f)return'';if(f in FLAGS)return FLAGS[f];if(/Slot\d$/.test(f))return'Fitted';if(/^CorpSAG\d$/.test(f))return'Corp hangar '+f.slice(-1);return f.replace(/^Specialized/,'').replace(/([a-z])([A-Z])/g,'$1 $2')}
async function assetNames(ch,assets){
  // Custom names of ships and containers that hold other items
  const ids=new Set(assets.map(a=>a.item_id)),parents=[...new Set(assets.filter(a=>ids.has(a.location_id)).map(a=>a.location_id))];
  const out={};
  for(let i=0;i<parents.length;i+=1000){
    try{const r=await esi('/characters/'+ch.id+'/assets/names',JSON.stringify(parents.slice(i,i+1000)),['Authorization: Bearer '+await access(ch)]);
      for(const x of r)if(x.name&&x.name!=='None')out[x.item_id]=x.name}
    catch(e){console.warn('asset names',e)}
  }
  return out;
}
async function locationNames(ch,ids){
  S.locs=S.locs||await readJ('locations.json',{});
  const sysName=id=>S.systems.find(x=>x.id===id)?.n;
  const now=Date.now(),denied=id=>S.locs[id]?.deny?.[ch.id]&&now-S.locs[id].deny[ch.id]<864e5;
  const need=ids.filter(id=>!S.locs[id]?.n&&!denied(id));
  const stations=need.filter(id=>id>=60000000&&id<64000000);
  for(let i=0;i<stations.length;i+=1000){
    try{const r=await esi('/universe/names',JSON.stringify(stations.slice(i,i+1000)));for(const x of r)S.locs[x.id]={n:x.name}}catch(e){console.warn('station names',e)}
  }
  await pool(need.filter(id=>id>1e12),4,async id=>{
    try{const r=await authGet(ch,'/universe/structures/'+id);S.locs[id]={n:r.name,sys:sysName(r.solar_system_id)}}
    catch(e){const l=S.locs[id]=S.locs[id]||{};l.deny=l.deny||{};l.deny[ch.id]=now;log('info',ch.name+' cannot see the name of structure '+id+' (no docking access); will try again tomorrow')}
  });
  await writeJ('locations.json',S.locs);
}
function locLabel(id,type){
  if(S.locs?.[id]?.n)return S.locs[id].n;
  if(id===2004)return'Asset safety';
  if(id>=30000000&&id<33000000){const s=S.systems.find(x=>x.id===id);return'In space · '+(s?s.n:'system '+id)}
  if(id>1e12)return'Upwell structure (no access) #'+id;
  return'Location #'+id;
}
async function buildInventory(ch,d){
  const raw=d.assetsRaw||[],byId=new Map(raw.map(a=>[a[0],a]));
  const rootOf=a=>{let x=a,guard=0;while(byId.has(x[3])&&guard++<10)x=byId.get(x[3]);return x};
  const roots=new Set(raw.map(a=>rootOf(a)[3]));
  await locationNames(ch,[...roots]);
  const nm=d.assetNames||{};
  const label=it=>nm[it[0]]?'“'+nm[it[0]]+'” ('+(S.names[it[1]]||'item')+')':(S.names[it[1]]||'Type '+it[1]);
  const whereOf=a=>{const parts=[];let x=a,guard=0;
    while(byId.has(x[3])&&guard++<10){const p=byId.get(x[3]);const f=flagLabel(x[4]);parts.unshift(label(p)+(f?' › '+f:''));x=p}
    if(!parts.length)return flagLabel(a[4])||'Hangar';
    const top=flagLabel(x[4]);return (top&&top!=='Item hangar'?top+' › ':'')+parts.join(' › ')};
  const kids=new Set();for(const a of raw)if(byId.has(a[3]))kids.add(a[3]);
  const kindOf=a=>catOf(a[1])==='Ship'&&(a[7]||kids.has(a[0]))?'ship':kids.has(a[0])?'container':'item';
  const chainOf=a=>{const c=[];let x=a,guard=0;while(byId.has(x[3])&&guard++<10){const p=byId.get(x[3]);c.unshift({id:p[0],label:label(p),kind:kindOf(p),flag:flagLabel(x[4])});x=p}return c};
  return raw.map(a=>{const r=rootOf(a),q=a[2]>0?a[2]:1,chain=chainOf(a),kind=kindOf(a);
    return {item:a[0],type:a[1],name:nm[a[0]]?nm[a[0]]+' ('+(S.names[a[1]]||'Type '+a[1])+')':(S.names[a[1]]||'Type '+a[1]),qty:q,bpc:!!a[6],
      kind,label:label(a),parent:byId.has(a[3])?a[3]:null,flag:flagLabel(a[4]),chain,topFlag:flagLabel(rootOf(a)[4]),
      ship:kind==='ship'?a[0]:([...chain].reverse().find(c=>c.kind==='ship')?.id??null),
      loc:r[3],locName:locLabel(r[3],r[5]),where:whereOf(a),val:a[6]?0:q*(S.avg?.get(a[1])||0)}});
}
function haveWhere(type){const m=PI.haveAt?.get(type);if(!m)return'';return[...m].sort((a,b)=>b[1]-a[1]).map(([l,q])=>q.toLocaleString()+' at '+l).join('\n')}
// "Where" line with clickable ships and containers
function whereHTML(i){
  if(!i.chain.length)return esc(i.kind==='ship'?'Ship hangar':i.topFlag||'Hangar')+(i.kind!=='item'?' · <a class="hold" data-hold="'+i.item+'">see contents</a>':'');
  const top=i.topFlag&&i.topFlag!=='Item hangar'&&i.topFlag!=='Hangar'?esc(i.topFlag)+' › ':'';
  return top+i.chain.map(c=>'<a class="hold" data-hold="'+c.id+'">'+esc(c.label)+'</a>'+(c.flag?' › '+esc(c.flag):'')).join(' › ')+(i.kind!=='item'?' · <a class="hold" data-hold="'+i.item+'">see contents</a>':'');
}
function renderTree(mine,t,locs){
  const kids=new Map();for(const i of mine)if(i.parent!=null)(kids.get(i.parent)||kids.set(i.parent,[]).get(i.parent)).push(i);
  const sub=new Map();const total=i=>{if(sub.has(i.item))return sub.get(i.item);let v=i.val;for(const c of kids.get(i.item)||[])v+=total(c);sub.set(i.item,v);return v};
  const match=new Map();const has=i=>{if(match.has(i.item))return match.get(i.item);let m=!t||i.name.toLowerCase().includes(t);if(!m)for(const c of kids.get(i.item)||[])if(has(c)){m=true;break}match.set(i.item,m);return m};
  const hl=n=>{if(!t)return esc(n);const k=n.toLowerCase().indexOf(t);return k<0?esc(n):esc(n.slice(0,k))+'<mark>'+esc(n.slice(k,k+t.length))+'</mark>'+esc(n.slice(k+t.length))};
  const ORDER=['Fitted','Cargo hold','Drone bay','Fighter bay','Fleet hangar','Ship maintenance bay'];
  const det=(k,force)=>'<details data-k="'+k+'"'+(force||AOpen.has(k)?' open':'')+'>';
  const node=i=>{const ch=(kids.get(i.item)||[]).filter(has);
    if(i.kind==='item'&&!ch.length)return '<div class="it"><span>'+hl(i.name)+(i.bpc?' <span class="dim">(copy)</span>':'')+'</span><span class="num">'+i.qty.toLocaleString()+'</span><span class="num">'+short(i.val)+'</span></div>';
    const groups=new Map();for(const c of ch.sort((a,b)=>total(b)-total(a))){const g=c.flag||'Contents';(groups.get(g)||groups.set(g,[]).get(g)).push(c)}
    const gs=[...groups].sort((a,b)=>{const x=ORDER.indexOf(a[0]),y=ORDER.indexOf(b[0]);return (x<0?99:x)-(y<0?99:y)});
    const n=(kids.get(i.item)||[]).length;
    return det('H'+i.item,!!t)+'<summary><span>'+hl(i.label)+'<span class="kb '+i.kind+'">'+(i.kind==='ship'?'Ship':'Container')+'</span> <span class="dim" style="font-size:12.5px">'+n+' item'+(n===1?'':'s')+' inside</span></span><span class="v">'+short(total(i))+' ISK</span></summary><div class="body">'+
      (i.kind==='ship'&&i.val?'<div class="it"><span class="dim">Hull</span><span></span><span class="num">'+short(i.val)+'</span></div>':'')+
      (gs.length?gs.map(([g,list])=>det('F'+i.item+':'+g,!!t)+'<summary class="sub"><span>'+esc(g)+' <span class="dim" style="font-size:12.5px">('+list.length+')</span></span><span class="v">'+short(list.reduce((a,c)=>a+total(c),0))+'</span></summary><div class="body">'+list.map(node).join('')+'</div></details>').join(''):'<div class="it dim">Empty</div>')+
      '<div style="padding:4px 8px"><a class="hold" data-hold="'+i.item+'" style="font-size:12.5px">Show these items in the list</a></div></div></details>'};
  const out=[];
  for(const [loc,l] of locs){if(ASel!=='all'&&String(loc)!==String(ASel))continue;
    const roots=mine.filter(i=>i.parent==null&&i.loc===loc&&has(i));if(!roots.length)continue;
    const ships=roots.filter(i=>i.kind==='ship'),conts=roots.filter(i=>i.kind==='container'),loose=roots.filter(i=>i.kind==='item');
    const sec=(title,list)=>list.length?det('G'+loc+':'+title,!!t)+'<summary class="sub"><span>'+title+' <span class="dim" style="font-size:12.5px">('+list.length+')</span></span><span class="v">'+short(list.reduce((a,i)=>a+total(i),0))+' ISK</span></summary><div class="body">'+list.sort((a,b)=>total(b)-total(a)).slice(0,300).map(node).join('')+(list.length>300?'<div class="it dim">…and '+(list.length-300)+' more. Search to narrow it.</div>':'')+'</div></details>':'';
    out.push(det('L'+loc,ASel!=='all'||!!t||locs.length===1).replace('<details','<details class="loc"')+'<summary><span>'+esc(l.n)+' <span class="dim" style="font-weight:400;font-size:12.5px">'+ships.length+' ship'+(ships.length===1?'':'s')+', '+conts.length+' container'+(conts.length===1?'':'s')+', '+loose.length+' loose item'+(loose.length===1?'':'s')+'</span></span><span class="v">'+short(roots.reduce((a,i)=>a+total(i),0))+' ISK</span></summary><div class="body">'+sec('Ships',ships)+sec('Containers',conts)+sec('Loose items',loose)+'</div></details>');
  }
  $('atree').innerHTML=out.join('')||'<p class="dim">Nothing matches.</p>';
}

function renderAssets(){
  const inv=PI.inv;
  if(!inv){$('alocs').innerHTML='<p class="dim" style="padding:8px">'+(PI.active?'Syncing…':'Connect a pilot on the Pilots page to see assets.')+'</p>';$('atab').tBodies[0].innerHTML='';$('asum').innerHTML='';return}
  const t=$('aq').value.trim().toLowerCase();
  const ow=$('aOwner').value,many=PI.chars.length>1;
  const mine=inv.filter(i=>ow==='all'||String(i.owner)===ow);
  const byItem=new Map(mine.map(i=>[i.item,i]));
  if(AHold!=null&&!byItem.has(AHold))AHold=null;
  const inHold=i=>AHold==null||i.chain.some(c=>c.id===AHold);
  const hits=mine.filter(i=>inHold(i)&&(!t||i.name.toLowerCase().includes(t)));
  for(const b of $('aView').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.v===AView);
  const hold=AHold!=null&&byItem.get(AHold);
  $('aHoldBar').hidden=!hold;
  if(hold){const tot=mine.filter(i=>i.chain.some(c=>c.id===AHold)).reduce((a,i)=>a+i.val,0);
    $('aHoldBar').innerHTML='<span class="chip">Showing what\'s inside <b>'+esc(hold.label)+'</b><span class="dim">'+esc(hold.locName)+' · contents '+short(tot)+' ISK'+(hold.val?' · hull '+short(hold.val):'')+'</span><button class="ghost" data-unhold="1">Show everything</button></span>'}
  const locs=new Map();for(const i of hits){const l=locs.get(i.loc)||{n:i.locName,c:0,q:0,v:0};l.c++;l.q+=i.qty;l.v+=i.val;locs.set(i.loc,l)}
  if(ASel!=='all'&&!locs.has(+ASel))ASel='all';
  const list=[...locs].sort((a,b)=>b[1].v-a[1].v);
  const tot=hits.reduce((a,i)=>a+i.val,0),totQ=hits.reduce((a,i)=>a+i.qty,0);
  const nShips=hits.filter(i=>i.kind==='ship').length,nCont=hits.filter(i=>i.kind==='container').length;
  $('asum').innerHTML=[[short(tot)+' ISK','estimated value'+(t?' of matches':'')],[(t?totQ:hits.length).toLocaleString(),t?'units found':'item stacks'],[list.length.toLocaleString(),list.length===1?'location':'locations'],[String(nShips),nShips===1?'assembled ship':'assembled ships'],[String(nCont),nCont===1?'container':'containers']].map(x=>'<div><b>'+esc(x[0])+'</b><small>'+esc(x[1])+'</small></div>').join('');
  $('alocs').innerHTML='<button data-loc="all" aria-pressed="'+(ASel==='all')+'"><b>All locations</b><small>'+short(tot)+' ISK</small></button>'+
    list.map(([id,l])=>'<button data-loc="'+id+'" aria-pressed="'+(String(id)===String(ASel))+'"><b title="'+esc(l.n)+'">'+esc(l.n)+'</b><small>'+(t?l.q.toLocaleString()+' unit'+(l.q===1?'':'s')+' · ':l.c.toLocaleString()+' stack'+(l.c===1?'':'s')+' · ')+short(l.v)+' ISK</small></button>').join('');
  const rows=(ASel==='all'?hits:hits.filter(i=>String(i.loc)===String(ASel))).slice().sort((a,b)=>b.val-a.val||a.name.localeCompare(b.name));
  const showLoc=ASel==='all',cols=showLoc?4:3;
  $('atab').tHead.innerHTML='<tr><th>Item</th><th class="num">Qty</th>'+(showLoc?'<th>Location</th>':'')+'<th class="num">Est. value</th></tr>';
  $('atab').tBodies[0].innerHTML=rows.length?rows.slice(0,600).map(i=>'<tr><td>'+esc(i.name)+(i.bpc?' <span class="dim">(copy)</span>':'')+'<small>'+(many&&ow==='all'?esc(i.ownerName)+' · ':'')+whereHTML(i)+'</small></td><td class="num">'+i.qty.toLocaleString()+'</td>'+(showLoc?'<td class="loc">'+esc(i.locName)+'</td>':'')+'<td class="num">'+fmt(i.val)+'</td></tr>').join('')+(rows.length>600?'<tr><td colspan="'+cols+'" class="dim">Showing the 600 most valuable of '+rows.length.toLocaleString()+'. Search or pick a location to narrow it.</td></tr>':''):'<tr><td colspan="'+cols+'" class="dim">Nothing matches.</td></tr>';
  const tree=AView==='tree'&&AHold==null;
  $('atabWrap').hidden=tree;$('atreeWrap').hidden=!tree;
  if(tree)renderTree(mine,t,list);
}
