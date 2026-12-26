// Pilot colours and nicknames, the Sync now button and the skill queue schedule.

/* ---------- pilot colours and nicknames ---------- */
const pstyle=id=>(S.settings.pilotStyle||{})[id]||{};
const nickOf=name=>{const c=PI.chars.find(c=>c.name===name);return c&&pstyle(c.id).nick||name};

/* ---------- sync now (everything, keeps the automatic timer) ---------- */
let lastAuto=Date.now(),syncAllBusy=false;
function showNextSync(){const m=+(S.settings?.syncMin??30),el=$('nextSync');if(!el)return;
  if(!m||!PI.chars.length){el.hidden=true;return}el.hidden=false;el.innerHTML='Next sync '+cdh(lastAuto+m*60e3,'soon','in ')}
async function syncEverything(){
  if(syncAllBusy)return;syncAllBusy=true;const b=$('syncNow');b.disabled=true;b.textContent='Syncing…';
  try{
    if(PI.chars.length){await syncPilot(true)}
    await $('refresh').onclick();
    if(PI.orders?.length)await checkOrderPrices(true).catch(e=>log('warn','Undercut check',e));
    await checkWatch(true).catch(()=>{});
    lastAuto=Date.now();showNextSync();status('Everything synced at '+new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}));
  }catch(e){status('Sync failed: '+e.message);log('error','Sync now failed',e)}
  finally{syncAllBusy=false;b.disabled=false;b.textContent='Sync now'}
}

/* ---------- skill queue schedule (skills train one at a time, in queue order) ---------- */
function skillQueue(d){
  if(!d||!d.queueOk)return null;
  const q=(d.queue||[]).slice().sort((a,b)=>(a.queue_position??0)-(b.queue_position??0)),now=Date.now();
  if(!q.some(x=>x.finish_date))return q.map(x=>({...x,end:null}));   // queue paused
  const A=d.attrs,att=k=>(A&&A[ATTR[k]])||20;let t=null;
  return q.map(x=>{
    const f=x.finish_date?Date.parse(x.finish_date):null,s0=x.start_date?Date.parse(x.start_date):null;
    const dg=S.sdog?.[x.skill_id],rate=dg?att(dg[1])+att(dg[2])/2:0;
    const need=x.level_end_sp!=null&&x.training_start_sp!=null?Math.max(0,x.level_end_sp-x.training_start_sp):null;
    const ms=rate&&need!=null?need/rate*6e4:(f&&s0&&f>s0?f-s0:null);
    let end;
    if(t==null)end=f??(ms!=null?now+ms:null);                                  // the skill in training: EVE's time is right
    else{const est=ms!=null?t+ms:null;end=f&&f>t?f:(est??t)} // EVE's time unless it is out of order, then estimate from when the previous one ends
    if(end!=null&&t!=null&&end<t)end=t;if(end!=null)t=end;
    return {...x,end};
  });
}
