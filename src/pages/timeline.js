// The Timeline page.

/* ---------- timeline ---------- */
const PCOL=['#5fb7d4','#e3b452','#4fd4a3','#e3774a','#b48cff','#ff6fa8','#80b4e8','#c4d65a'];
function pilotColor(name){const i=PI.chars.findIndex(c=>c.name===name);if(i>=0)return pstyle(PI.chars[i].id).color||PCOL[i%PCOL.length];let h=0;for(const ch of String(name))h=(h*31+ch.charCodeAt(0))>>>0;return PCOL[h%PCOL.length]}
function whoChip(name){if(!name)return '<span></span>';const shown=nickOf(name),ini=String(shown).split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();
  return '<span class="who" style="--pc:'+pilotColor(name)+'" title="'+esc(name)+'"><i>'+esc(ini)+'</i>'+esc(shown)+'</span>'}
const TL_TAB={jobs:'tabAcct',pi:'tabPI',skill:'tabSkills',moon:'tabCorp',order:'tabOrders',contract:'tabAcct',fuel:'tabCorp'};
const TL_NAME={jobs:'Job',pi:'Planet',skill:'Skill',moon:'Moon',order:'Order',contract:'Contract',fuel:'Fuel'};
function renderTimeline(){
  const now=Date.now(),day=864e5,rv=$('tlRange').value,lim=rv==='all'?Infinity:now+(+rv||7)*day,want=$('tlKind').value,ev=[];
  {const cur=$('tlWho').value,names=[...new Set([...PI.chars.map(c=>c.name),...[...(PI.corps||new Map()).values()].map(c=>c.label).filter(Boolean)])];$('tlWho').innerHTML='<option value="">Everyone</option>'+names.map(n=>'<option'+(n===cur?' selected':'')+'>'+esc(n)+'</option>').join('');}
  const who=$('tlWho').value;
  const add=(k,t,txt,w)=>{if(!t||isNaN(t))return;if(t>lim)return;if(want&&want!==k)return;if(who&&w!==who)return;ev.push({k,t,txt,who:w})};
  for(const j of PI.jobs||[]){const e=new Date(j.end_date).getTime();if(e<now-day)continue;add('jobs',e,(ACT[j.activity_id]||'Job')+': '+(S.names[j.product_type_id]||S.names[j.blueprint_type_id]||'job')+(j.runs>1?' ×'+j.runs:''),ownerName(j.owner))}
  for(const [id,d] of PI.data){
    for(const c of d.colonies||[])for(const p of c.pins||[])if(p.extractor_details&&p.expiry_time){const e=new Date(p.expiry_time).getTime();if(e<now-2*day)continue;add('pi',e,'Extractor stops on '+(S.locs?.[c.planet_id]?.n||'a planet')+' ('+(S.names[p.extractor_details.product_type_id]||'extraction')+')',ownerName(id))}
    const sq=skillQueue(d)||[];for(const q of sq)if(q.end){const e=q.end;if(e<now)continue;add('skill',e,(S.names[q.skill_id]||'Skill')+' '+ROMAN[q.finished_level]+' trained',ownerName(id))}
    {const last=sq.filter(x=>x.end).map(x=>x.end).pop();if(last&&last>now)add('skill',last,'Skill queue runs out',ownerName(id))}
  }
  for(const o of PI.orders||[]){const e=new Date(o.issued).getTime()+o.duration*day;if(e<now)continue;add('order',e,(o.is_buy_order?'Buy':'Sell')+' order expires: '+(S.names[o.type_id]||o.type_id)+' ('+fmt(o.volume_remain)+' left)',ownerName(o.owner))}
  for(const c of PI.contracts||[]){const e=new Date(c.date_expired).getTime();if(e<now)continue;add('contract',e,'Contract expires: '+(c.title||c.type.replace('_',' ')),ownerName(c.owner||c.issuer_id))}
  for(const cp of (PI.corps||new Map()).values()){
    for(const x of cp.structures||[])if(x.fuel_expires){const e=new Date(x.fuel_expires).getTime();if(e<now-day)continue;add('fuel',e,'Fuel runs out: '+(x.name||'structure'),cp.label)}
    for(const e of cp.extractions||[]){const a=new Date(e.chunk_arrival_time).getTime(),moon=S.locs?.[e.moon_id]?.n||'moon';if(a>=now-day)add('moon',a,'Moon chunk arrives: '+moon,cp.label);const dcy=new Date(e.natural_decay_time).getTime();if(dcy>=now)add('moon',dcy,'Chunk auto-fractures: '+moon,cp.label)}}
  ev.sort((a,b)=>a.t-b.t);
  if(!ev.length){$('tlOut').innerHTML='<p class="dim">'+(PI.chars.length?'Nothing coming up in this range.':'Log in with your pilots to see their jobs, planets, skills and more here.')+'</p>';return}
  let lastDay='',html='';const today=new Date().toDateString(),tmr=new Date(now+day).toDateString();
  for(const e of ev){const dt=new Date(e.t),dk=e.t<=now?'Ready now':dt.toDateString()===today?'Today':dt.toDateString()===tmr?'Tomorrow':dt.toLocaleDateString([], {weekday:'long',month:'short',day:'numeric'});
    if(dk!==lastDay){html+='<div class="tlday">'+esc(dk)+'</div>';lastDay=dk}
    html+='<div class="tlrow'+(e.t<=now?' now':'')+'" data-go="'+TL_TAB[e.k]+'"><span class="w">'+(e.t<=now?'Done':dt.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}))+'</span><span class="k '+e.k+'">'+TL_NAME[e.k]+'</span>'+whoChip(e.who)+'<span>'+esc(e.txt)+'</span><span class="rel">'+(e.t<=now?ago(e.t):cdh(e.t,'ready now','in '))+'</span></div>'}
  $('tlOut').innerHTML=html;
}
