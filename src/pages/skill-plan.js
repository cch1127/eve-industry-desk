// Skill plans and training time.

/* ---------- skill plan ---------- */
const ATTR={164:'charisma',165:'intelligence',166:'memory',167:'perception',168:'willpower'};
const spAt=(rank,l)=>l<=0?0:Math.ceil(250*rank*Math.pow(2,2.5*(l-1)));
const splan=()=>S.settings.skillPlan||(S.settings.skillPlan=[]);
let SPPICK=null;
function spPilot(){let ow=$('skOwner').value;if(ow==='all'||!ow)ow=String(PI.active||'');const ch=PI.chars.find(c=>String(c.id)===ow);return {ch,d:ch&&PI.data.get(ch.id)}}
function spAdd(id,lvl,have){ // add a skill level with prerequisites first; have = levels already planned or trained
  const dg=S.sdog?.[id];if(dg)for(const [pid,pl] of dg[3])spAdd(pid,pl,have);
  for(let l=(have.get(id)||0)+1;l<=lvl;l++){splan().push({id,lvl:l});have.set(id,l)}
}
function spHave(){const {d}=spPilot(),have=new Map();for(const x of d?.skillsFull?.list||[])have.set(x[0],x[2]);for(const p of splan())have.set(p.id,Math.max(have.get(p.id)||0,p.lvl));return have}
function renderSkillPlan(){
  if(!$('spTab'))return;const {ch,d}=spPilot(),imp=+$('spImp').value||0;
  const A=d?.attrs,att=k=>(A?A[ATTR[k]]||17:20)+imp;
  $('spAttr').textContent=ch?(A?'Attributes: Int '+att(165)+' · Mem '+att(166)+' · Per '+att(167)+' · Wil '+att(168)+' · Cha '+att(164):'Sync '+ch.name+' to read attributes (using 20 each)'):'';
  const list=splan();if(!list.length){$('spTab').innerHTML='<tbody><tr><td class="dim">Your plan is empty.</td></tr></tbody>';return}
  if(!S.sdog||!Object.keys(S.sdog).length){$('spTab').innerHTML='<tbody><tr><td class="dim">Skill data is still downloading (Settings > Data > Re-download if this stays).</td></tr></tbody>';return}
  const cur=new Map(),spIn=new Map();for(const x of d?.skillsFull?.list||[]){cur.set(x[0],x[2]);spIn.set(x[0],x[3])}
  let t=Date.now(),tot=0,rows='';
  list.forEach((p,i)=>{const dg=S.sdog[p.id]||[1,165,166,[]],rank=dg[0],rate=att(dg[1])+att(dg[2])/2;
    const done=(cur.get(p.id)||0)>=p.lvl;let sec=0;
    if(!done){const from=Math.max(spAt(rank,p.lvl-1),spIn.get(p.id)||0);sec=Math.max(0,spAt(rank,p.lvl)-from)/rate*60;spIn.set(p.id,spAt(rank,p.lvl));cur.set(p.id,p.lvl)}
    tot+=sec;t+=sec*1000;
    rows+='<tr'+(done?' class="dim"':'')+'><td class="num dim">'+(i+1)+'</td><td>'+esc(S.names[p.id]||'Skill '+p.id)+' '+ROMAN[p.lvl]+'<small class="dim" style="display:block">rank '+rank+' · '+(ATTR[dg[1]]||'?')+' / '+(ATTR[dg[2]]||'?')+'</small></td><td class="num">'+(done?'trained':dur(sec))+'</td><td class="num dim">'+(done?'':new Date(t).toLocaleString([], {month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}))+'</td><td><button class="ghost" data-sprm="'+i+'" style="padding:3px 10px;font-size:12px">Remove</button></td></tr>'});
  $('spTab').innerHTML='<thead><tr><th class="num">#</th><th>Skill</th><th class="num">Time</th><th class="num">Done by</th><th></th></tr></thead><tbody>'+rows+'</tbody><tfoot><tr><td></td><td><b>Total</b></td><td class="num"><b>'+dur(tot)+'</b></td><td class="num dim">'+new Date(t).toLocaleDateString()+'</td><td></td></tr></tfoot>';
}
