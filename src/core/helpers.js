// Small helpers: number formatting, reading and writing JSON files, timers.

/* ---------- shell helpers ---------- */
async function http(url,body,hdrs,ctype){
  const headers={'X-Compatibility-Date':'2025-12-16'};
  for(const h of hdrs||[]){const i=h.indexOf(':');headers[h.slice(0,i).trim()]=h.slice(i+1).trim()}
  if(body!=null)headers['Content-Type']=ctype||'application/json';
  return D.http({url,body,headers});
}
async function getJSON(url,body,hdrs){const r=await http(url,body,hdrs);if(r.status!==200)throw new Error('HTTP '+r.status+' '+url);return JSON.parse(r.body)}
function esiURL(path,legacy){if(!legacy)return 'https://esi.evetech.net'+path;const [p,q]=path.split('?');return 'https://esi.evetech.net/latest'+p+'/'+(q?'?'+q:'')}
async function esi(path,body,hdrs){try{return await getJSON(esiURL(path),body,hdrs)}catch(e){if(/HTTP (401|403)/.test(e.message))throw e;return await getJSON(esiURL(path,true),body,hdrs)}}
async function pool(items,n,fn){const out=new Array(items.length);let i=0;await Promise.all(Array.from({length:Math.min(n,items.length)},async()=>{while(i<items.length){const k=i++;out[k]=await fn(items[k],k)}}));return out}
const P=f=>DIR+sep+f;
async function readJ(f,def){try{return JSON.parse(await D.fs.readFile(P(f),'utf8'))}catch{return def}}
async function writeJ(f,v){try{await D.fs.writeFile(P(f),JSON.stringify(v),'utf8')}catch(e){console.error(e)}}
async function fresh(f,maxAgeMs){try{const s=await D.fs.stat(P(f));return Date.now()-s.mtimeMs<maxAgeMs}catch{return false}}

function csv(text){
  const rows=[];let row=[],f='',q=false;
  for(let i=0;i<text.length;i++){const c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"')q=true;else if(c===','){row.push(f);f=''}
    else if(c==='\n'){row.push(f.replace(/\r$/,''));rows.push(row);row=[];f=''}else f+=c}
  if(f||row.length){row.push(f);rows.push(row)}
  const h=rows.shift();return rows.filter(r=>r.length>1).map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]])));
}
