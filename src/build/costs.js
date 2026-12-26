// Build time and job cost with every skill, structure and rig modifier.

/* ---------- build time and job cost, every modifier ---------- */
// Manufacturing: Industry 4%/lvl, Advanced Industry 3%/lvl, each required science skill 1%/lvl (T2), Beancounter implant.
// Reactions: Reactions 4%/lvl. Then blueprint TE, structure role bonus and rig (scaled by security).
function skillTime(key,react){
  const parts=[];let m=1;
  const add=(label,pct)=>{if(pct>0){m*=1-pct/100;parts.push([label,pct])}};
  if(react){const l=skillLvl(SK.rea,v('rea'));add('Reactions '+ROMAN[l],4*l)}
  else{
    const li=skillLvl(SK.ind,v('ind')),la=skillLvl(SK.adv,v('adv'));
    add('Industry '+ROMAN[li],4*li);add('Advanced Industry '+ROMAN[la],3*la);
    for(const [id] of (S.bsk&&S.bsk[key])||[]){if(SKILL_CORE.has(id))continue;const l=skillLvl(id,Math.min(5,Math.max(0,v('scil'))));add((S.names[id]||'Skill '+id)+' '+ROMAN[l],l)}
    add((IMPLANTS.find(x=>x[0]===+$('impl').value)?.[1]||'Implant').replace(/ \(.*\)$/,''),+$('impl').value||0);
  }
  return {m,parts};
}
function missingSkills(key){
  if(!pilotOn())return [];
  return ((S.bsk&&S.bsk[key])||[]).filter(([id,l])=>(PI.skills[id]||0)<l).map(([id,l])=>(S.names[id]||'Skill '+id)+' '+ROMAN[l]);
}
