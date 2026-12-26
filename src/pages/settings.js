// The Settings page and interface size.

/* ---------- Settings + interface scale ---------- */
const ZOOMS=[['auto','Auto (fit to screen)'],['0.8','80%'],['0.9','90%'],['1','100% (default)'],['1.1','110%'],['1.25','125%'],['1.5','150%'],['1.75','175%'],['2','200%']];
let zoomCur=1;
function autoZoom(){ // size the UI for the window: real width = CSS width x current zoom
  const w=window.innerWidth*zoomCur;return w<1150?0.85:w<1500?0.95:w<1900?1:w<2300?1.1:w<2900?1.25:w<3500?1.5:1.75}
function applyZoom(){
  const pref=(S.settings&&S.settings.zoom)||'1',z=pref==='auto'?autoZoom():+pref||1;
  if(Math.abs(z-zoomCur)<0.001)return;zoomCur=z;
  if(window.desk?.setZoom)window.desk.setZoom(z);else document.documentElement.style.zoom=z;
  if($('zoomNote'))$('zoomNote').dataset.z=Math.round(z*100);
  if(settingsOn())renderSettings();
}
const settingsOn=()=>$('settingsView')&&$('settingsView').style.display!=='none';
function renderSettings(){
  $('themeSel').value=document.documentElement.dataset.theme||'photon';
  for(const b of $('themeSw').children)b.setAttribute('aria-pressed',b.dataset.th===$('themeSel').value);
  $('zoomSel').value=(S.settings&&S.settings.zoom)||'1';
  $('syncMin').value=String(S.settings?.syncMin??30);
  $('zoomSel').options[0].text='Auto (now '+Math.round(zoomCur*100)+'%)';
  $('setMini').checked=$('shell').classList.contains('mini');
}
function bindSettings(){
  const SW={photon:'#5fb7d4',amarr:'#e3b452',caldari:'#80b4e8',gallente:'#4fd4a3',minmatar:'#e3774a',trig:'#ff5446',classic:'#3fc1c9'};
  $('themeSw').innerHTML=THEMES.map(([k,n])=>'<button data-th="'+k+'" title="'+esc(n)+'" aria-label="'+esc(n)+'" style="background:'+SW[k]+'"></button>').join('');
  $('themeSw').onclick=e=>{const b=e.target.closest('[data-th]');if(!b)return;$('themeSel').value=b.dataset.th;$('themeSel').dispatchEvent(new Event('change'))};
  $('zoomSel').innerHTML=ZOOMS.map(([v,n])=>'<option value="'+v+'">'+n+'</option>').join('');
  $('zoomSel').onchange=()=>{S.settings.zoom=$('zoomSel').value;saveSettings();applyZoom();renderSettings()};
  $('syncMin').onchange=()=>{S.settings.syncMin=+$('syncMin').value;saveSettings();showNextSync();status($('syncMin').value==='0'?'Pilots sync only when you click Sync':'Pilots sync every '+$('syncMin').selectedOptions[0].text)};
  $('setMini').onchange=()=>{$('shell').classList.toggle('mini',$('setMini').checked);S.settings.railMini=$('setMini').checked;saveSettings()};
  $('settingsView').addEventListener('click',e=>{const b=e.target.closest('[data-click]');if(b)$(b.dataset.click).click()});
  let rt;window.addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(((S.settings&&S.settings.zoom)||'1')==='auto')applyZoom()},200)});
  window.addEventListener('keydown',e=>{if(!e.ctrlKey||e.altKey)return;const k=e.key;
    if(k==='='||k==='+'||k==='-'||k==='0'){e.preventDefault();const steps=[0.8,0.9,1,1.1,1.25,1.5,1.75,2];
      let z=k==='0'?'1':String(k==='-'?steps.slice().reverse().find(x=>x<zoomCur-0.001)||0.8:steps.find(x=>x>zoomCur+0.001)||2);
      S.settings.zoom=z;saveSettings();applyZoom();status('Interface size: '+(z==='auto'?'Auto ('+Math.round(zoomCur*100)+'%)':Math.round(+z*100)+'%'));if(settingsOn())renderSettings()}});
}
