// Killmail details (public data, cached for good).

/* ---------- killmail details (public, cached for good) ---------- */
let KM=null,JH=null;
async function killmailDetails(list){
  KM=KM||await readJ('killmails.json',{});
  const need=list.filter(k=>!KM[k.killmail_id]).slice(0,200);
  if(!need.length)return;
  await pool(need,4,async k=>{try{const r=await esi('/killmails/'+k.killmail_id+'/'+k.killmail_hash);
    KM[k.killmail_id]={t:r.killmail_time,sys:r.solar_system_id,v:{c:r.victim.character_id,corp:r.victim.corporation_id,ship:r.victim.ship_type_id,items:(r.victim.items||[]).map(i=>[i.item_type_id,i.quantity_destroyed||0,i.quantity_dropped||0])},att:(r.attackers||[]).length,fb:(r.attackers||[]).find(a=>a.final_blow)?.character_id||null}}catch(e){}});
  await writeJ('killmails.json',KM);
}
