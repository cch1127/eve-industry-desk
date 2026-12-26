// The Skills page.

/* ---------- skills ---------- */
const KEY_SKILLS=[['Industry','4% faster manufacturing per level'],['Advanced Industry','3% faster manufacturing and research per level'],['Mass Production','+1 manufacturing slot per level'],['Advanced Mass Production','+1 manufacturing slot per level'],['Laboratory Operation','+1 research slot per level'],['Advanced Laboratory Operation','+1 research slot per level'],['Reactions','4% faster reactions per level'],['Mass Reactions','+1 reaction slot per level'],['Advanced Mass Reactions','+1 reaction slot per level'],['Accounting','11% less sales tax per level'],['Broker Relations','0.3% lower broker fee per level'],['Advanced Broker Relations','cheaper order updates'],['Science','needed for invention and research'],['Research','faster time research'],['Metallurgy','faster material research'],['Interplanetary Consolidation','+1 planet per level'],['Command Center Upgrades','bigger colonies'],['Planetology','better extractor surveys'],['Trade','+4 market orders per level'],['Retail','+8 market orders per level'],['Wholesale','+16 market orders per level'],['Tycoon','+32 market orders per level']];
const ROMAN=['0','I','II','III','IV','V'];
function renderSkills(){
  let ow=$('skOwner').value;if(ow==='all'||!ow)ow=String(PI.active||'');
  const ch=PI.chars.find(c=>String(c.id)===ow),d=ch&&PI.data.get(ch.id);
  if(!d||!d.skillsFull){$('skSum').innerHTML='<p class="dim">'+(PI.chars.length?'No skill data yet. Sync the pilot first.':'Connect a pilot to see skills.')+'</p>';$('skGroups').innerHTML='';$('skQueue').innerHTML='';$('skAdvice').innerHTML='';$('skCompareCard').hidden=true;return}
  const F=d.skillsFull,t=$('skq').value.trim().toLowerCase();
  const at5=F.list.filter(x=>x[1]>=5).length;
  $('skSum').innerHTML=[[(F.total/1e6).toFixed(1)+'m','skill points'],[fmt(F.unalloc),'unallocated'],[String(F.list.length),'skills trained'],[String(at5),'at level V']].map(x=>'<div><b style="display:block;font:800 22px/1.1 \'Exo 2\',sans-serif">'+esc(x[0])+'</b><small class="dim">'+esc(x[1])+'</small></div>').join('');
  const now=Date.now(),q=skillQueue(d)||[];
  $('skQueue').innerHTML=!d.queueOk?'<p class="dim" style="font-size:13px">Tick "Skill queue" on the Pilots page (and add esi-skills.read_skillqueue.v1 to your CCP app) to see training.</p>':q.length?'<table>'+q.map(x=>{const end=x.end;return '<tr><td>'+esc(S.names[x.skill_id]||'Skill')+' '+ROMAN[x.finished_level]+'</td><td class="num">'+(end?(end>now?cdh(end):'done'):'paused')+'</td><td class="num dim" style="font-size:12.5px">'+(end&&end>now?new Date(end).toLocaleString([], {weekday:'short',hour:'2-digit',minute:'2-digit'}):'')+'</td></tr>'}).join('')+'</table>':'<p class="dim">Nothing in training.</p>';
  const have=Object.fromEntries(F.list.map(x=>[x[0],x[1]]));
  $('skAdvice').innerHTML=KEY_SKILLS.map(([n,e])=>{const id=S.byName.get(n);if(!id)return '';const l=have[id]||0;return l<5?'<li><b>'+esc(n)+'</b> '+ROMAN[l]+' → '+ROMAN[l+1]+'<span class="dim" style="font-size:12.5px;display:block">'+esc(e)+'</span></li>':''}).join('')||'<li>All key industry and trade skills are at V.</li>';
  // every published skill in EVE (category 16), with this pilot's levels where trained
  if(!S.allSkills){S.allSkills=[];for(const k in S.tg){const id=+k;if(S.groups[S.tg[k]]?.[1]===16&&S.pub[id]&&S.names[id])S.allSkills.push(id)}}
  const mine=new Map(F.list.map(x=>[x[0],x])),show=$('skShow').value;
  const ids=new Set([...S.allSkills,...mine.keys()]);
  const groups=new Map();for(const id of ids){const x=mine.get(id),n=S.names[id]||'Skill '+id;
    if(show==='trained'&&!x||show==='untrained'&&x)continue;if(t&&!n.toLowerCase().includes(t))continue;
    const g=S.groups[S.tg[id]]?.[0]||'Other';(groups.get(g)||groups.set(g,[]).get(g)).push(x?{n,a:x[1],tr:x[2],sp:x[3]}:{n,a:0,tr:0,sp:0,no:1})}
  $('skGroups').innerHTML=[...groups].sort((a,b)=>a[0].localeCompare(b[0])).map(([g,list])=>'<details'+(t?' open':'')+'><summary>'+esc(g)+' <span class="dim" style="font-weight:400">('+list.filter(x=>!x.no).length+' of '+list.length+' trained, '+fmt(list.reduce((a,x)=>a+x.sp,0))+' SP)</span></summary>'+list.sort((a,b)=>a.n.localeCompare(b.n)).map(x=>'<div class="sk'+(x.no?' no':'')+'"><span>'+esc(x.n)+'</span><span class="lv">'+[1,2,3,4,5].map(i=>'<i class="'+(i<=x.a?'f':i<=x.tr?'t':'')+'"></i>').join('')+'</span><span class="num dim">'+(x.no?'not trained':fmt(x.sp)+' SP')+'</span></div>').join('')+'</details>').join('')||'<p class="dim">No skills match.</p>';
  $('skCompareCard').hidden=PI.chars.length<2;
  if(PI.chars.length>1){const cs=PI.chars.map(c=>({c,k:Object.fromEntries((PI.data.get(c.id)?.skillsFull?.list||[]).map(x=>[x[0],x[1]]))}));
    $('skCompare').innerHTML='<thead><tr><th>Skill</th>'+cs.map(x=>'<th class="num">'+esc(x.c.name)+'</th>').join('')+'</tr></thead><tbody>'+KEY_SKILLS.map(([n])=>{const id=S.byName.get(n);if(!id)return '';return '<tr><td>'+esc(n)+'</td>'+cs.map(x=>{const l=x.k[id]||0;return '<td class="num'+(l>=5?' pos':l===0?' dim':'')+'">'+ROMAN[l]+'</td>'}).join('')+'</tr>'}).join('')+'</tbody>'}
}
