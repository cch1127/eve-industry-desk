// The Logs page: everything the app does is written here and to a log file.

/* ---------- logging ---------- */
const LOG=[],LOG_MAX=3000;let logPending=[],logReady=false,logT;
const redact=t=>String(t)
  .replace(/(\/api\/webhooks\/\d+\/)[\w-]+/gi,'$1***')
  .replace(/("(?:token|user|topic)"\s*:\s*")[^"]+/gi,'$1***')
  .replace(/((?:code|refresh_token|access_token|token|state|code_verifier|code_challenge)=)[^&\s"']+/gi,'$1***')
  .replace(/("(?:refresh_token|access_token|refresh|access|code_verifier)"\s*:\s*")[^"]+/gi,'$1***')
  .replace(/Bearer\s+[\w.\-]+/g,'Bearer ***')
  .replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g,'<jwt>');
const pad=(n,w=2)=>String(n).padStart(w,'0');
function stamp(){const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds())+'.'+pad(d.getMilliseconds(),3)}
function fmtArg(a){if(a instanceof Error)return a.message+(a.stack?'\n'+a.stack.split('\n').slice(1,4).join('\n'):'');if(typeof a==='object'&&a!==null){try{return JSON.stringify(a).slice(0,600)}catch{return String(a)}}return String(a)}
function log(level,...args){
  const e={t:stamp(),l:level,m:redact(args.map(fmtArg).join(' '))};
  LOG.push(e);if(LOG.length>LOG_MAX)LOG.shift();
  logPending.push(e);clearTimeout(logT);logT=setTimeout(flushLog,800);
  if(document.getElementById('logsView')&&$('logsView').style.display!=='none')appendLogLine(e);
}
const logLine=e=>e.t+' '+e.l.toUpperCase().padEnd(5)+' '+e.m;
const lvlOk=(e,f)=>f==='all'||(f==='warn'?e.l!=='info'&&e.l!=='net':e.l==='error');
// Logs page: build lines in one pass, keep at most LOG_SHOW on screen, add new lines in batches
const LOG_SHOW=1000;let logQueue=[],logRaf=0,logAll=false;
const logSpan=e=>{const sp=document.createElement('span');sp.className=e.l==='warn'?'w':e.l==='error'?'e':e.l==='net'?'d':'';sp.textContent=logLine(e)+'\n';return sp};
function appendLogLine(e){logQueue.push(e);if(!logRaf)logRaf=requestAnimationFrame(flushLogView)}
function flushLogView(){logRaf=0;const box=$('logbox'),f=$('logLevel').value,items=logQueue.filter(e=>lvlOk(e,f));logQueue=[];if(!items.length)return;
  const stick=box.scrollTop+box.clientHeight>=box.scrollHeight-30,frag=document.createDocumentFragment();for(const e of items)frag.appendChild(logSpan(e));box.appendChild(frag);
  if(!logAll)while(box.childElementCount>LOG_SHOW+1)box.removeChild(box.children[box.children[0].classList.contains('more')?1:0]);
  if(stick)box.scrollTop=box.scrollHeight}
function renderLogs(){
  const box=$('logbox'),f=$('logLevel').value,list=LOG.filter(e=>lvlOk(e,f)),show=logAll?list:list.slice(-LOG_SHOW),frag=document.createDocumentFragment();
  logQueue=[];if(logRaf){cancelAnimationFrame(logRaf);logRaf=0}
  if(show.length<list.length){const m=document.createElement('button');m.className='ghost more';m.style.cssText='display:block;margin:0 0 8px;font-size:12px;padding:4px 10px';m.textContent='Show all '+list.length.toLocaleString()+' lines (older '+(list.length-show.length).toLocaleString()+' hidden)';m.onclick=()=>{logAll=true;renderLogs()};frag.appendChild(m)}
  for(const e of show)frag.appendChild(logSpan(e));
  box.textContent='';box.appendChild(frag);box.scrollTop=box.scrollHeight;
}
async function flushLog(){if(!logReady||!logPending.length)return;const out=logPending.map(logLine).join('\n')+'\n';logPending=[];try{await D.fs.appendFile(P('app.log'),out)}catch{}}
for(const [k,l] of [['log','info'],['info','info'],['warn','warn'],['error','error']]){const o=console[k].bind(console);console[k]=(...a)=>{o(...a);log(l,...a)}}
window.addEventListener('error',e=>log('error','Uncaught:',e.error||e.message));
window.addEventListener('unhandledrejection',e=>log('error','Unhandled promise:',e.reason));
function logHeader(){const i=window.desk?.info||{};return 'EVE Industry Desk '+(i.version||'?')+' · Electron '+(i.electron||'?')+' · '+(i.platform||'?')+' '+(i.arch||'')+' · copied '+stamp()+'\n'+
  'Data: '+S.products.size+' buildable items, '+Object.keys(S.names).length+' names · pilot: '+(PI.active?(PI.chars.length+' connected, active id '+PI.active):'none')+' · client ID '+(PI.clientId?'set':'not set')+'\n'}
