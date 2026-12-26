// Mail alerts, alert sounds and the tray tooltip.

/* ---------- new-mail alerts ---------- */
let mailAlertAt=0,mailAlertBusy=false;
async function checkMailAlerts(){
  if(mailAlertBusy||Date.now()-mailAlertAt<10*60e3)return;mailAlertAt=Date.now();mailAlertBusy=true;
  try{for(const c of PI.chars.filter(c=>hasScope(c,MAILSC))){try{await mailFetch(c,false)}catch(e){continue}
      for(const m of MAIL.box.get(c.id)?.list||[]){if(m.is_read||m.from===c.id||Date.now()-Date.parse(m.timestamp)>2*864e5)continue;
        alertOnce('mail:'+c.id+':'+m.mail_id,'New mail for '+c.name,'From '+mName(m.from)+': '+(m.subject||'(no subject)'),'mail')}}}
  finally{mailAlertBusy=false}
  if($('mailView')&&$('mailView').style.display!=='none')renderMailList();
}

/* ---------- alert sounds (made in the app, no sound files) ---------- */
let actx=null;
function playSound(kind){
  const k=kind||alCfg().sound;if(!k||k==='off')return;
  try{actx=actx||new AudioContext();const t0=actx.currentTime,notes={chime:[[880,0,.18],[1318,.14,.35]],ping:[[1568,0,.25]],alarm:[[740,0,.15],[740,.22,.15],[740,.44,.15],[988,.66,.3]]}[k]||[];
    for(const [f,at,len] of notes){const o=actx.createOscillator(),g=actx.createGain();o.type=k==='alarm'?'square':'sine';o.frequency.value=f;
      g.gain.setValueAtTime(0,t0+at);g.gain.linearRampToValueAtTime(k==='alarm'?.08:.18,t0+at+.01);g.gain.exponentialRampToValueAtTime(.001,t0+at+len);o.connect(g).connect(actx.destination);o.start(t0+at);o.stop(t0+at+len+.05)}}catch(e){}
}

/* ---------- tray tooltip: next job, idle slots, unread mail ---------- */
function updateTrayTip(){
  if(!window.desk?.trayTip)return;const now=Date.now(),parts=[];
  const next=(PI.jobs||[]).map(j=>({j,e:new Date(j.end_date).getTime()})).filter(x=>x.e>now).sort((a,b)=>a.e-b.e)[0];
  const ready=(PI.jobs||[]).filter(j=>new Date(j.end_date)<=now).length;
  if(ready)parts.push(ready+' job'+(ready>1?'s':'')+' ready');
  if(next)parts.push('Next: '+(S.names[next.j.product_type_id]||'job')+' in '+until(next.e));
  const unread=PI.chars.reduce((a,c)=>a+(MAIL.box.get(c.id)?.unread||0),0);if(unread)parts.push(unread+' unread mail');
  window.desk.trayTip('EVE Industry Desk'+(parts.length?'\n'+parts.join('\n'):''));
}
