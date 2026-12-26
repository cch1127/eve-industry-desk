// Startup: wires every page together and starts the app.

/* ---------- boot ---------- */
function bind(){
  $('struct').innerHTML=Object.entries(STRUCTS).map(([k,s])=>'<option value="'+k+'">'+esc(s.n)+'</option>').join('');
  $('impl').innerHTML=IMPLANTS.map(([p,n])=>'<option value="'+p+'">'+esc(n)+'</option>').join('');
  $('sfGo').onclick=findSystems;$('sfNear').addEventListener('keydown',e=>{if(e.key==='Enter')findSystems()});
  $('sfTab').addEventListener('click',e=>{const b=e.target.closest('[data-use]');if(!b)return;$('sys').value=b.dataset.use;$('sys').dispatchEvent(new Event('input'));status('Build system set to '+b.dataset.use);findSystems()});
  $('listHub').innerHTML=HUBS.map(h=>'<option value="'+h.k+'">List: '+esc(h.n)+'</option>').join('')+'<option value="mix">List: cheapest per item</option>';
  let t;for(const k of FORM)$(k).addEventListener('input',()=>{clearTimeout(t);t=setTimeout(()=>{render();saveSettings()},150)});
  $('listHub').addEventListener('change',render);
  $('useBB').addEventListener('change',render);
  $('compme').addEventListener('input',()=>{clearTimeout(t);t=setTimeout(render,150)});
  $('bbTab').addEventListener('click',e=>{const b=e.target.closest('[data-bb]');if(!b)return;const id=+b.dataset.bb,row=calc()?.bb.find(x=>x.id===id);if(!row)return;BB.choice.set(id,row.choice==='build'?'buy':'build');render()});
  $('invTab').addEventListener('click',e=>{const b=e.target.closest('[data-inv]');if(!b)return;const o=INV.opts?.find(x=>x.id===+b.dataset.inv);if(!o)return;
    if(INV.use&&INV.use.pid===cur.pid&&INV.use.id===o.id){INV.use=null}else{INV.use={pid:cur.pid,id:o.id,n:o.n,perUnit:o.perUnit};$('me').value=o.me;$('te').value=o.te;$('bpInfo').textContent='Using an invented copy: ME '+o.me+' / TE '+o.te+' ('+o.n+')'}
    render();saveSettings()});
  $('addPlan').onclick=()=>{if(!cur)return;const pl=S.settings.plan||(S.settings.plan=[]);pl.push({pid:cur.pid,form:getForm(),bb:[...BB.choice]});saveSettings();status('Added '+S.names[cur.pid]+' ('+getForm().runs+' runs) to your plan');if(typeof renderPlan==='function')renderPlan()};
  searchBox($('q'),$('qres'),prodSource,pid=>selectProduct(pid));
  searchBox($('hq'),$('hqres'),allSource,showHub);
  $('refresh').onclick=async()=>{try{await loadIndices(true);if(cur){const bp=S.products.get(cur.pid);curPrices=await prices([cur.pid,...(S.mats.get(bp.bp+':'+bp.act)||[]).map(m=>m.id)],true);render()}else status('Indices updated')}catch(e){status('Refresh failed: '+e.message)}};
  $('resde').onclick=async()=>{try{await loadSDE(true);await loadIndices(false);prodList=allList=bp2prod=null;if(!PI.chars.length)await loadPilots();status('Blueprint data refreshed')}catch(e){status(e.message)}};
  $('saveJob').onclick=()=>{if(!cur)return;S.settings.saved.unshift({pid:cur.pid,form:getForm()});S.settings.saved=S.settings.saved.slice(0,30);renderSaved();saveSettings()};
  $('saved').addEventListener('click',e=>{const d=e.target.closest('[data-del]');if(d){S.settings.saved.splice(+d.dataset.del,1);renderSaved();saveSettings();return}
    const b=e.target.closest('button[data-i]');if(b){const j=S.settings.saved[+b.dataset.i];selectProduct(j.pid,j.form)}});
  $('copyList').onclick=async()=>{const r=calc();if(!r)return;const hv=pilotOn()&&$('useAssets').checked;const txt=r.mats.filter(m=>!hv||m.buy>0).map(m=>(S.names[m.id]||m.id)+' '+(hv?m.buy:m.qty)).join('\n');
    try{await D.copy(txt);status('Multibuy list copied: paste it into the in-game Multibuy window')}catch{status('Copy was blocked')}};
  const views={tabHome:'homeView',tabMail:'mailView',tabIncome:'incomeView',tabTimeline:'timelineView',tabSettings:'settingsView',tabNotify:'notifyView',tabBuild:'build',tabHubs:'hubsView',tabAcct:'acctView',tabLogs:'logsView',tabAssets:'assetsView',tabOrders:'ordersView',tabPI:'piView',tabSkills:'skillsView',tabScan:'scanView',tabPlan:'planView',tabTrade:'tradeView',tabTools:'toolsView',tabMining:'miningView',tabArb:'arbView',tabLP:'lpView',tabFits:'fitsView',tabCorp:'corpView',tabLoss:'lossView'};
  const tab=t=>{for(const [b,m] of Object.entries(views)){$(b).setAttribute('aria-selected',b===t);$(m).style.display=b===t?'':'none'}$('app').classList.toggle('nobuild',t!=='tabBuild');window.scrollTo(0,0);if(t==='tabHome')renderHome();if(t==='tabHubs')renderFavs();if(t==='tabMail')openMail();if(t==='tabTimeline')renderTimeline();if(t==='tabHubs')renderWatch();if(t==='tabSettings')renderSettings();if(t==='tabLogs'){logAll=false;renderLogs()}if(t==='tabAssets')renderAssets();if(t==='tabOrders')renderOrders();if(t==='tabScan')scanSetup();if(t==='tabPlan')renderPlan();if(t==='tabTrade')renderTrade();if(t==='tabIncome'){IE_SHOW=200;renderIncome()}if(t==='tabPI')renderPI();if(t==='tabSkills')renderSkills();if(t==='tabMining')renderMining();if(t==='tabTools'){showTool(S.settings.toolTab||'price');mcRun();plSetup();rcSetup()}if(t==='tabArb')arbSetup();if(t==='tabLP')renderLP();if(t==='tabFits')renderFits();if(t==='tabCorp')renderCorp();if(t==='tabLoss')renderLosses()};
  bindTools();
  $('themeSel').innerHTML=THEMES.map(([k,n])=>'<option value="'+k+'">'+esc(n)+'</option>').join('');$('themeSel').value=document.documentElement.dataset.theme||'photon';
  $('themeSel').onchange=()=>{applyTheme($('themeSel').value);S.settings.theme=$('themeSel').value;saveSettings();status('Theme: '+$('themeSel').selectedOptions[0].text)};
  $('railMini').onclick=()=>{const m=!$('shell').classList.contains('mini');$('shell').classList.toggle('mini',m);S.settings.railMini=m;saveSettings();if(settingsOn())renderSettings()};
  $('alertOpts').addEventListener('change',e=>{const k=e.target.dataset.al;if(!k)return;AL.on[k]=e.target.checked;if(k==='tray')D.setTray?.(AL.on.tray);saveAlerts()});
  $('notifyView').addEventListener('click',e=>{
    const a=e.target.closest('[data-adddest]');if(a){const t=a.dataset.adddest;dests().push({type:t,name:t==='discord'?'Discord':'My phone',jobs:true,orders:true,pi:true,stock:true,corp:true,loss:true,watch:true,mail:true,skills:true,wallet:true,summary:t==='discord',server:t==='ntfy'?'https://ntfy.sh':undefined,topic:t==='ntfy'?'eid-'+b64url(crypto.getRandomValues(new Uint8Array(9))).toLowerCase().replace(/[^a-z0-9]/g,''):undefined});saveSettings();renderDests();return}
    const rm=e.target.closest('[data-drm]');if(rm){dests().splice(+rm.dataset.drm,1);saveSettings();renderDests();return}
    const rn=e.target.closest('[data-rnd]');if(rn){dests()[+rn.dataset.rnd].topic='eid-'+b64url(crypto.getRandomValues(new Uint8Array(9))).toLowerCase().replace(/[^a-z0-9]/g,'');saveSettings();renderDests();return}
    const ts=e.target.closest('[data-dtest]');if(ts){const d=dests()[+ts.dataset.dtest];pushTo(d,'Test from EVE Industry Desk','If you can read this, '+(d.name||d.type)+' is set up. You will get alerts here for the ticked events.','test').then(()=>status('Test sent to '+(d.name||d.type)),err=>{status('Test failed: '+err.message);log('warn','Test to '+(d.name||d.type)+' failed',err)});return}
    const sm=e.target.closest('[data-dsum]');if(sm){sendSummary(dests()[+sm.dataset.dsum]).then(()=>status('Summary sent'));return}
    if(e.target.id==='sumNow'){sendSummary().then(()=>status('Summary sent'))}
  });
  $('dests').addEventListener('input',e=>{const i=e.target.dataset.di;if(i==null)return;const d=dests()[+i];if(e.target.dataset.f)d[e.target.dataset.f]=e.target.value.trim();if(e.target.dataset.c)d[e.target.dataset.c]=e.target.checked;saveSettings()});
  $('dailyOn').addEventListener('change',e=>{S.settings.dailyOn=e.target.checked;saveSettings()});
  $('dailyAt').addEventListener('change',e=>{S.settings.dailyAt=e.target.value;S.settings.lastDaily=null;saveSettings()});
  $('alTest').onclick=()=>{D.notify?.('EVE Industry Desk','Alerts are working. You\'ll get one like this when a job finishes or an order is undercut.');log('info','Sent a test alert')};
  D.onTraySync?.(()=>syncPilot(true).catch(e=>log('error','Tray sync',e)));
  setInterval(()=>{try{checkAlerts();checkDaily()}catch(e){log('error','Alerts',e)}},60e3);
  for(const id of ['piOwner','piHub','piTax','piTier'])$(id).addEventListener('input',()=>renderPI());
  for(const id of ['mnOwner','mnHub','mnYield'])$(id).addEventListener('input',()=>{clearTimeout(aT);aT=setTimeout(renderMining,200)});
  $('piSupply').addEventListener('change',e=>{if(e.target.id==='piSupAll'){S.settings.piSupply={0:e.target.checked,1:e.target.checked,2:e.target.checked,3:e.target.checked};saveSettings();renderPI();return}
    const k=e.target.dataset.sup;if(k!=null){const s=S.settings.piSupply||(S.settings.piSupply={});s[k]=e.target.checked}if(e.target.id==='piSame')S.settings.piSame=e.target.checked;saveSettings();renderPI()});
  $('skOwner').addEventListener('change',renderSkills);$('skq').addEventListener('input',()=>renderSkills());$('skShow').addEventListener('change',renderSkills);
  $('incCorp').addEventListener('change',async()=>{await saveChars();await syncPilot(false)});
  $('oKind').addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(b){OV.k=b.dataset.k;renderOrders()}});
  $('oOwner').addEventListener('change',renderOrders);
  $('oq').addEventListener('input',()=>{clearTimeout(aT);aT=setTimeout(renderOrders,150)});
  $('oCheck').onclick=()=>checkOrderPrices(true);
  const oSort=th=>{if(!th)return;const k=th.dataset.s;if(OV.s===k)OV.d=-OV.d;else{OV.s=k;OV.d=k==='n'||k==='own'||k==='loc'||k==='exp'||k==='st'?1:-1}renderOrders()};
  $('otab').tHead.addEventListener('click',e=>oSort(e.target.closest('th[data-s]')));
  $('aq').addEventListener('input',()=>{clearTimeout(aT);aT=setTimeout(renderAssets,150)});
  $('aOwner').addEventListener('change',()=>{ASel='all';AHold=null;renderAssets()});
  $('atree').addEventListener('toggle',e=>{const k=e.target.dataset?.k;if(!k||$('aq').value.trim())return;if(e.target.open)AOpen.add(k);else AOpen.delete(k)},true);
  $('aExpand').onclick=()=>{for(const d of $('atree').querySelectorAll('details')){d.open=true;AOpen.add(d.dataset.k)}};
  $('aCollapse').onclick=()=>{AOpen.clear();for(const d of $('atree').querySelectorAll('details'))d.open=false};
  $('aView').addEventListener('click',e=>{const b=e.target.closest('button[data-v]');if(b){AView=b.dataset.v;AHold=null;renderAssets()}});
  $('assetsView').addEventListener('click',e=>{const h=e.target.closest('[data-hold]');if(h){e.preventDefault();AHold=+h.dataset.hold;ASel='all';renderAssets();$('aHoldBar').scrollIntoView({block:'nearest'});return}
    if(e.target.closest('[data-unhold]')){AHold=null;renderAssets()}});
  $('aSync').onclick=()=>syncPilot(true).catch(e=>status(e.message));
  $('alocs').addEventListener('click',e=>{const b=e.target.closest('button[data-loc]');if(b){ASel=b.dataset.loc;renderAssets()}});
  $('logLevel').onchange=renderLogs;
  $('logCopy').onclick=async()=>{const f=$('logLevel').value;await D.copy(logHeader()+LOG.filter(e=>lvlOk(e,f)).map(logLine).join('\n'));$('logCopy').textContent='Copied';setTimeout(()=>$('logCopy').textContent='Copy logs',1500)};
  $('logClear').onclick=()=>{LOG.length=0;renderLogs()};
  $('logOpen').onclick=()=>D.openPath(DIR).catch(e=>log('error','Could not open folder',e));
  for(const b in views)$(b).onclick=()=>tab(b);
  bindHome();bindSettings();bindExtras();bindMail();
  $('pilot').onclick=()=>tab('tabAcct');
  bindPilot();
}

async function start(){
  try{
    HOME=await D.os.homedir();const plat=await D.os.platform();
    sep=plat==='win32'?'\\':'/';
    DIR=HOME+sep+'.eve-industry-desk';
    await D.fs.mkdir(DIR,{recursive:true});
    try{const st=await D.fs.stat(P('app.log'));if(st.size>2e6)await D.fs.writeFile(P('app.log'),'')}catch{}
    logReady=true;flushLog();log('info','Data folder: '+DIR);
    S.settings=Object.assign({saved:[],form:{}},await readJ('settings.json',{}));
    if(S.settings.theme){applyTheme(S.settings.theme);$('themeSel').value=document.documentElement.dataset.theme}if(S.settings.railMini)$('shell').classList.add('mini');
    applyZoom();
    {const st=S.settings.startTab&&$(S.settings.startTab)?S.settings.startTab:'tabHome';$(st).click();
     $('startTab').innerHTML=[...document.querySelectorAll('#rail .grp button')].map(b=>'<option value="'+b.id+'">'+esc(b.title)+'</option>').join('');$('startTab').value=st;
     $('startTab').onchange=()=>{S.settings.startTab=$('startTab').value;saveSettings();status('The app will open on '+$('startTab').selectedOptions[0].text)}}
    {const v=window.desk?.info?.version;if(v&&S.settings.lastVer&&S.settings.lastVer!==v){log('info','Updated to '+v);setTimeout(()=>status('Updated to '+v+'. See Settings > What\'s new.'),1500)}if(v&&S.settings.lastVer!==v){S.settings.lastVer=v;saveSettings()}}
    loadAlerts();renderDests();KM=await readJ('killmails.json',{});JH=await readJ('journal-history.json',{});if(S.settings.fuelDays)$('fuelDays').value=S.settings.fuelDays;NW=await readJ('networth.json',{hist:[]});
    applyForm(S.settings.form);renderSaved();
    await loadSDE(false);
    try{await loadIndices(false)}catch(e){log('warn','Could not load prices and cost indices',e);status("Couldn't reach EVE's price servers. Click Refresh prices to try again.")}
    if(!/Couldn't/.test($('status').textContent))status('Ready');
    await loadPilots();
    if(S.settings.last&&S.products.has(S.settings.last))selectProduct(S.settings.last);
    if(homeOn())renderHome();
  }catch(e){console.error(e);status(/fetch failed|ENOTFOUND|ECONN|timeout/i.test(e.message)?"Can't reach EVE's data servers. Check your connection, then click Settings > Data > Re-download.":'Error: '+e.message)}
}

async function main(){
  const raw=window.desk;
  const urlOf=u=>{try{const x=new URL(u);return x.host+x.pathname+(x.search?redact(x.search):'')}catch{return u}};
  D={...raw,
    http:async req=>{const t0=performance.now(),m=req.method||(req.body!=null?'POST':'GET');
      try{const r=await raw.http(req);const ms=Math.round(performance.now()-t0);
        log(r.status>=400?'warn':'net',m,urlOf(req.url),'→',r.status,ms+'ms',r.status>=400?'· '+r.body.slice(0,300):'');return r}
      catch(e){log('error',m,urlOf(req.url),'failed:',e);throw e}},
    download:async(url,file)=>{const t0=performance.now();
      try{const c=await raw.download(url,file);log(c===200?'net':'warn','DOWNLOAD',urlOf(url),'→',c,Math.round(performance.now()-t0)+'ms');return c}
      catch(e){log('error','DOWNLOAD',urlOf(url),'failed:',e);throw e}}};
  log('info','App starting',raw.info||'');
  raw.onMainLog?.((l,m)=>log(l,m));
  // automatic updates (installed copy pulls new versions from GitHub Releases)
  const ver=(raw.info&&raw.info.version)||'?';
  const showUpd=st=>{if(!st)return;const p=$('updPill'),vi=$('verInfo');
    const t={checking:'Checking for updates…',current:'Up to date',downloading:'Downloading '+(st.version||'update')+(st.percent?' · '+st.percent+'%':'')+'…',ready:'Update '+st.version+' ready',error:'Update check failed',unsupported:'Updates: install with the Setup .exe to get automatic updates',idle:''}[st.state]||'';
    vi.textContent='Version '+ver+(t?' · '+t:'');
    p.hidden=!(st.state==='downloading'||st.state==='ready');p.classList.toggle('ready',st.state==='ready');
    p.textContent=st.state==='ready'?'Restart to update to '+st.version:'Updating… '+(st.percent||0)+'%';p.disabled=st.state!=='ready';
    if(st.state==='ready'&&!showUpd.told){showUpd.told=1;log('info','Update '+st.version+' downloaded; it installs when you restart or close the app')}
    if(st.state==='error')log('warn','Update check failed: '+(st.message||''))};
  $('verInfo').textContent='Version '+ver;
  const notesURL='https://github.com/cch1127/eve-industry-desk/releases/tag/v'+ver;
  $('whatsNew').onclick=()=>D.openExternal(notesURL);
  $('wipeBtn').onclick=async()=>{const b=$('wipeBtn');
    if(!b.dataset.arm){b.dataset.arm=1;b.textContent='Click again to delete everything and uninstall';$('wipeCancel').hidden=false;$('wipeMsg').textContent='Last chance: this deletes all pilots, tokens and settings.';return}
    b.disabled=true;$('wipeCancel').hidden=true;$('wipeMsg').textContent='Deleting everything…';
    try{const r=await raw.uninstallWipe();$('wipeMsg').textContent=r&&r.installed?'Uninstalling…':'Data deleted. Delete the app file to finish.'}catch(e){$('wipeMsg').textContent='Could not finish: '+e.message;b.disabled=false}};
  $('wipeCancel').onclick=()=>{const b=$('wipeBtn');delete b.dataset.arm;b.textContent='Uninstall and delete everything';$('wipeCancel').hidden=true;$('wipeMsg').textContent=''};
  raw.onUpdate?.(showUpd);raw.updateState?.().then(showUpd).catch(()=>{});
  $('updPill').onclick=()=>raw.updateInstall?.();
  $('updCheck').onclick=async()=>{if(!raw.updateCheck){showUpd({state:'unsupported'});return}$('updCheck').disabled=true;try{showUpd(await raw.updateCheck())}catch(e){showUpd({state:'error',message:e.message})}finally{$('updCheck').disabled=false}};
  raw.onSdeProgress?.(t=>{$('status').textContent=t});
  bind();
  $('app').style.display='grid';
  start();
}
main();
