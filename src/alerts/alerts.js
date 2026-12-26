// Alert switches and Windows notifications.

/* ---------- alerts ---------- */
const AL={on:{jobs:true,orders:true,pi:true,stock:true,corp:true,loss:true,watch:true,mail:true,skills:true,wallet:true,tray:false},seen:new Set()};
const alCfg=()=>Object.assign({piHrs:6,skHrs:24,ordDays:2,wallet:0,sound:'chime'},S.settings.alertCfg||{});
function loadAlerts(){
  Object.assign(AL.on,S.settings.alerts||{});AL.seen=new Set(S.settings.alertSeen||[]);AL.prime=!S.settings.alertSeen;
  for(const el of document.querySelectorAll('#alertOpts [data-al]'))el.checked=!!AL.on[el.dataset.al];
  {const c=alCfg();$('cfgPi').value=String(c.piHrs);$('cfgSk').value=String(c.skHrs);$('cfgOrd').value=String(c.ordDays);$('cfgWal').value=c.wallet||'';$('cfgSnd').value=c.sound}
  D.setTray?.(AL.on.tray);
}
function saveAlerts(){S.settings.alerts=AL.on;S.settings.alertSeen=[...AL.seen].slice(-800);saveSettings()}
function alertOnce(key,title,body,kind){if(AL.seen.has(key))return;if(AL.prime){AL.seen.add(key);return}AL.seen.add(key);log('info','Alert: '+title+' · '+body);
  if(!kind||AL.on[kind]){D.notify?.(title,body);playSound()}
  for(const d of dests())if(kind&&d[kind])pushTo(d,title,body,kind).catch(e=>log('warn','Could not send to '+(d.name||d.type),e));
  saveAlerts()}
const wants=kind=>AL.on[kind]||dests().some(d=>d[kind]);
