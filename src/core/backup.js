// Backup and restore of all app data.

/* ---------- backup and restore ---------- */
async function bkSave(){
  const data=JSON.stringify({app:'eve-industry-desk',kind:'backup',v:1,saved:new Date().toISOString(),version:window.desk?.info?.version||'',settings:S.settings},null,1);
  const name='EVE Industry Desk backup '+new Date().toISOString().slice(0,10)+'.json';
  try{const p=await window.desk.backupSave(name,data);if(p){status('Backup saved to '+p);$('bkMsg').textContent='Last backup: '+p}}catch(e){status('Could not save the backup: '+e.message)}
}
async function bkOpen(){
  const b=$('bkOpen');
  if(!b.dataset.arm){b.dataset.arm=1;b.textContent='Pick the file…';$('bkMsg').textContent='Choose a backup file. Your current settings will be replaced and the app reloads.'}
  delete b.dataset.arm;b.textContent='Restore backup…';
  let txt;try{txt=await window.desk.backupOpen()}catch(e){$('bkMsg').textContent='Could not open it: '+e.message;return}
  if(!txt)return;let j;try{j=JSON.parse(txt)}catch{$('bkMsg').textContent='That file is not a backup from this app.';return}
  if(!j||j.app!=='eve-industry-desk'||!j.settings||typeof j.settings!=='object'){$('bkMsg').textContent='That file is not a backup from this app.';return}
  S.settings=Object.assign({saved:[],form:{}},j.settings);await writeJ('settings.json',S.settings);
  log('info','Restored backup from '+(j.saved||'unknown date'));status('Backup restored. Reloading…');setTimeout(()=>location.reload(),600);
}

function bindExtras(){
  // watchlist
  $('wHub').innerHTML=HUBS.map(h=>'<option value="'+h.k+'">'+esc(h.n)+'</option>').join('');
  searchBox($('wItem'),$('wRes'),allSource,async id=>{WPICK=id;$('wItem').value=S.names[id];try{await prices([id]);const p=S.prices.get(id)?.[$('wHub').value];if(p&&!$('wPrice').value)$('wPrice').value=Math.round(($('wSide').value==='sell'?p.sell:p.buy)||0)}catch(e){}});
  $('wAdd').onclick=()=>{if(!WPICK){status('Pick an item first');return}const price=+$('wPrice').value;if(!(price>0)){status('Enter a price');return}
    watches().push({id:WPICK,hub:$('wHub').value,side:$('wSide').value,op:$('wOp').value,price});WPICK=null;$('wItem').value='';$('wPrice').value='';saveSettings();renderWatch();checkWatch(true)};
  $('wTab').addEventListener('click',e=>{const b=e.target.closest('[data-wrm]');if(b){watches().splice(+b.dataset.wrm,1);saveSettings();renderWatch()}});
  // timeline
  $('tlRange').onchange=renderTimeline;$('tlKind').onchange=renderTimeline;$('tlWho').onchange=renderTimeline;
  $('tlOut').addEventListener('click',e=>{const r=e.target.closest('[data-go]');if(r)$(r.dataset.go).click()});
  // skill plan
  const skillSrc=()=>Object.keys(S.sdog||{}).map(Number).filter(id=>S.names[id]).map(id=>[id,S.names[id],S.groups[S.tg[id]]?.[0]||'']);
  searchBox($('spItem'),$('spRes'),skillSrc,id=>{SPPICK=id;$('spItem').value=S.names[id]});
  $('spAdd').onclick=()=>{if(!SPPICK){status('Pick a skill first');return}spAdd(SPPICK,+$('spLvl').value,spHave());SPPICK=null;$('spItem').value='';saveSettings();renderSkillPlan()};
  $('spBuild').onclick=()=>{if(!cur){status('Open a product on the Build page first');return}const b=S.products.get(cur.pid),need=(S.bsk?.[b.bp+':'+b.act])||[];if(!need.length){status('No skill requirements found for this blueprint');return}
    const have=spHave();for(const [id,l] of need)spAdd(id,l,have);saveSettings();renderSkillPlan();status('Added the skills '+S.names[cur.pid]+' needs')};
  $('spClear').onclick=()=>{S.settings.skillPlan=[];saveSettings();renderSkillPlan()};
  $('spCopy').onclick=async()=>{const t=splan().map(p=>(S.names[p.id]||p.id)+' '+p.lvl).join('\n');try{await D.copy(t);status('Skill plan copied ('+splan().length+' lines)')}catch{status('Copy was blocked')}};
  $('spImp').onchange=renderSkillPlan;$('skOwner').addEventListener('change',renderSkillPlan);
  $('spTab').addEventListener('click',e=>{const b=e.target.closest('[data-sprm]');if(b){splan().splice(+b.dataset.sprm,1);saveSettings();renderSkillPlan()}});
  $('tabSkills').addEventListener('click',()=>setTimeout(renderSkillPlan,0));
  // research
  searchBox($('rcItem'),$('rcRes'),()=>[...S.products.keys()].filter(id=>S.names[id]).map(id=>[id,S.names[id],S.products.get(id).act===11?'reaction':'']),id=>{RCPICK=id;$('rcItem').value=S.names[id];const ob=bestOwned(S.products.get(id).bp);if(ob){$('rcMe0').value=ob.material_efficiency;$('rcTe0').value=ob.time_efficiency}rcRun()});
  for(const id of ['rcMe0','rcMe1','rcTe0','rcTe1','rcCopies','rcCRuns','rcPlan'])$(id).addEventListener('input',()=>rcRun());
  // appraisal + moons
  if(!$('byHub').options.length)$('byHub').innerHTML=HUBS.map(h=>'<option value="'+h.k+'">'+esc(h.n)+'</option>').join('');
  for(const id of ['mvHub'])$(id).innerHTML=HUBS.map(h=>'<option value="'+h.k+'">'+esc(h.n)+'</option>').join('');
  $('apGo').onclick=apRun;$('apCopy').onclick=async()=>{if(!AP){status('Appraise something first');return}const t='Appraisal: '+fmt(AP.m3)+' m³ · Jita sell '+fmt(AP.T.jita.sell)+' · Jita buy '+fmt(AP.T.jita.buy)+' ISK\n'+AP.rows.map(r=>(S.names[r.id]||r.id)+'\t'+r.q+'\t'+fmt((r.p.jita?.sell||0)*r.q)).join('\n');try{await D.copy(t);status('Appraisal copied')}catch{status('Copy was blocked')}};
  $('mvGo').onclick=mvRun;
  bindHypernet();
  // profit
  $('pfBy').onchange=renderProfit;$('pfOwner').onchange=renderProfit;
  for(const id of ['iePeriod','ieWho','ieCat','ieDir'])$(id).onchange=()=>{IE_SHOW=200;renderIncome()};
  let ieT;$('ieQ').oninput=()=>{clearTimeout(ieT);ieT=setTimeout(()=>{IE_SHOW=200;renderIncome()},250)};
  $('incomeView').addEventListener('click',e=>{if(e.target.id==='ieMore'){IE_SHOW+=500;renderIncome();return}
    const r=e.target.closest('[data-ierow]');if(r){$('ieQ').value=refName(r.dataset.ierow);IE_SHOW=200;renderIncome()}});
  // backup
  $('bkSave').onclick=bkSave;$('bkOpen').onclick=bkOpen;
  // alert thresholds and sound
  {const c=alCfg();$('cfgPi').value=String(c.piHrs);$('cfgSk').value=String(c.skHrs);$('cfgOrd').value=String(c.ordDays);$('cfgWal').value=c.wallet||'';$('cfgSnd').value=c.sound}
  for(const id of ['cfgPi','cfgSk','cfgOrd','cfgWal','cfgSnd'])$(id).onchange=()=>{S.settings.alertCfg={piHrs:+$('cfgPi').value,skHrs:+$('cfgSk').value,ordDays:+$('cfgOrd').value,wallet:Math.max(0,+$('cfgWal').value||0),sound:$('cfgSnd').value};saveSettings();status('Alert settings saved')};
  $('sndTest').onclick=()=>playSound($('cfgSnd').value==='off'?'chime':$('cfgSnd').value);
  // favourites
  $('favStar').onclick=()=>{if(!HUBLAST)return;const l=favs(),i=l.indexOf(HUBLAST);if(i>=0)l.splice(i,1);else l.push(HUBLAST);saveSettings();snapPrices([HUBLAST]);renderFavs()};
  $('favBox').addEventListener('click',e=>{const u=e.target.closest('[data-unfav]');if(u){const l=favs();l.splice(l.indexOf(+u.dataset.unfav),1);saveSettings();renderFavs();return}
    const r=e.target.closest('[data-fav]');if(r)showHub(+r.dataset.fav)});
  // tray tooltip
  setInterval(updateTrayTip,60e3);setTimeout(updateTrayTip,5000);
  bindQuick();
  // tools sub-tabs
  $('toolTabs').addEventListener('click',e=>{const b=e.target.closest('[data-tool]');if(b){showTool(b.dataset.tool);S.settings.toolTab=b.dataset.tool;saveSettings()}});
  showTool('price');
}
function showTool(k){
  for(const b of $('toolTabs').children)b.setAttribute('aria-selected',b.dataset.tool===k);
  for(const sec of document.querySelectorAll('#toolsView section[data-tool]'))sec.hidden=sec.dataset.tool!==k;
  if(k==='research')rcRun();
  if(k==='hypernet')hnRun();
}
