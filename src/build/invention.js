// Invention chance, cost and decryptors.

/* ---------- invention ---------- */
const INV={use:null};
const skillLvl=(id,fallback)=>pilotOn()&&PI.skills?(PI.skills[id]||0):fallback;
function renderInv(r){
  const bp=r.bp,iv=S.invBy.get(bp.bp);$('invCard').hidden=!iv||bp.act!==1;if($('invCard').hidden)return;
  $('invFrom').textContent='Invented from '+(S.names[iv.t1]||'T1 blueprint');
  const enc=iv.skills.find(id=>/Encryption Methods/i.test(S.names[id]||''))??iv.skills[0],sci=iv.skills.filter(id=>id!==enc);
  if(!$('invSkills').dataset.for||$('invSkills').dataset.for!=String(bp.bp)){$('invSkills').dataset.for=bp.bp;
    $('invSkills').innerHTML=[...sci,enc].map(id=>'<div class="n" style="width:auto;min-width:150px"><label for="isk'+id+'">'+esc(S.names[id]||'Skill '+id)+'</label><input id="isk'+id+'" type="number" min="0" max="5" value="4"></div>').join('');
    for(const el of $('invSkills').querySelectorAll('input'))el.addEventListener('input',()=>render())}
  const lv=id=>{const el=$('isk'+id),x=skillLvl(id,null);if(x!=null){el.value=x;el.disabled=true}else el.disabled=false;return x??(+el.value||0)};
  const s1=lv(sci[0]),s2=sci[1]!=null?lv(sci[1]):0,e=lv(enc);
  const F=facility(),base=S.mats.get(bp.bp+':1')||[];
  const eivRun=base.reduce((a,m)=>a+m.q*(S.adj.get(m.id)||0),0)*0.02;
  const invJob=eivRun*((F.ci.invention||0)*(1-F.st.cost/100)+F.ftax/100+SCC/100);
  let cores=0,miss=false;for(const [id,q] of iv.mats){const u=priceOf(id);if(u==null)miss=true;else cores+=u*q}
  const matUnit=me=>{let c=0;for(const m of base){const u=priceOf(m.id);if(u==null)return null;c+=m.q*(1-me/100)*(1-F.st.me/100)*(1-v('rigme')*F.sm/100)*u}return c/bp.qty};
  const opts=[{id:0,n:'No decryptor',prob:1,runs:0,me:0,te:0},...Object.entries(S.dec).map(([id,d])=>({id:+id,n:S.names[id]||'Decryptor '+id,...d}))].map(o=>{
    const P=Math.min(1,iv.prob*(1+(s1+s2)/30+e/40)*o.prob),runs=Math.max(1,iv.q+o.runs),me=2+o.me,te=4+o.te;
    const dp=o.id?priceOf(o.id):0,attempt=dp==null?null:cores+dp+invJob,perCopy=attempt==null?null:attempt/P,perUnit=perCopy==null?null:perCopy/(runs*bp.qty);
    const mu=matUnit(me);return{...o,P,runs,me,te,perCopy,perUnit,mu,total:perUnit==null||mu==null?null:perUnit+mu}});
  const best=opts.filter(o=>o.total!=null).sort((a,b)=>a.total-b.total)[0];
  $('invTab').tBodies[0].innerHTML=opts.map(o=>'<tr'+(best&&o.id===best.id?' class="best"':'')+'><td>'+esc(o.n)+(best&&o.id===best.id?' <span class="pos" style="font-size:12px">cheapest</span>':'')+'</td><td class="num">'+(o.P*100).toFixed(1)+'%</td><td class="num">'+o.runs+'</td><td class="num">'+o.me+' / '+o.te+'</td><td class="num">'+short(o.perCopy)+'</td><td class="num">'+fmt2(o.perUnit)+'</td><td class="num">'+fmt2(o.mu)+'</td><td class="num"><b>'+fmt2(o.total)+'</b></td><td>'+(o.perUnit==null?'':'<button class="pill'+(INV.use&&INV.use.pid===cur.pid&&INV.use.id===o.id?' on':'')+'" data-inv="'+o.id+'">'+(INV.use&&INV.use.pid===cur.pid&&INV.use.id===o.id?'In use':'Use')+'</button>')+'</td></tr>').join('');
  INV.opts=opts;
  $('invSum').textContent=(miss?'Some datacore prices are missing. ':'')+'Chance uses '+(pilotOn()?activeChar().name+"'s":'the')+' skills: base '+(iv.prob*100).toFixed(0)+'% × (1 + science levels ÷ 30 + encryption ÷ 40) × decryptor. '+(INV.use&&INV.use.pid===cur.pid?'Profit above includes invention at '+fmt2(INV.use.perUnit)+' ISK per unit ('+INV.use.n+'). ':'Click Use to set ME/TE from that decryptor and count invention cost in the profit. ')+'Invention job cost is estimated.';
}

async function selectProduct(pid,form){
  cur={pid};
  const bp=S.products.get(pid);
  if(form)applyForm(form);
  $('pname').textContent=S.names[pid]||'Type '+pid;
  $('psub').textContent=(bp.act===11?'Reaction':'Manufacturing')+' · '+(S.names[bp.bp]||'Blueprint')+' · '+bp.qty+' per run';
  $('me').disabled=$('te').disabled=bp.act===11;
  applyOwnedBP(bp);
  $('q').value='';$('qres').style.display='none';
  loadIcon(pid);
  setTimeout(buildHistory,0);
  const ids=new Set([pid]);
  const walk=(t,d)=>{const b=S.products.get(t);if(!b||d>4)return;for(const m of S.mats.get(b.bp+':'+b.act)||[]){ids.add(m.id);walk(m.id,d+1)}};
  walk(pid,0);
  const iv=S.invBy.get(bp.bp);if(iv){for(const [m] of iv.mats)ids.add(m);for(const k in S.dec)ids.add(+k)}
  if(INV.use&&INV.use.pid!==pid)INV.use=null;
  try{curPrices=await prices([...ids]);render()}catch(e){status('Price fetch failed: '+e.message)}
  saveSettings();
}
async function loadIcon(pid){
  $('picon').removeAttribute('src');
  const f='icon_'+pid+'.png';
  try{
    if(!(await D.fs.exists(P(f))))await D.download('https://images.evetech.net/types/'+pid+'/icon?size=64',P(f));
    const b=await D.fs.readFile(P(f),'base64');if(cur&&cur.pid===pid)$('picon').src='data:image/png;base64,'+b;
  }catch(e){}
}
