// The Build page calculator.

/* ---------- calc ---------- */
const v=id=>{const x=parseFloat($(id).value);return isFinite(x)?x:0};
function sysOf(){return S.sysByName.get($('sys').value.trim().toLowerCase())}
function secMult(s){if(!s)return 1;const r=Math.round(s.sec*10)/10;return r>=0.5?1:r>0?1.9:2.1}
function calc(sysO,lite){
  if(!cur||!curPrices)return null;
  const bp=S.products.get(cur.pid),key=bp.bp+':'+bp.act,base=S.mats.get(key)||[];
  const react=bp.act===11,runs=Math.max(1,Math.floor(v('runs'))),st=STRUCTS[$('struct').value],sys=sysO||sysOf(),sm=secMult(sys);
  const me=react?0:Math.min(10,Math.max(0,v('me'))),te=react?0:Math.min(20,Math.max(0,v('te')));
  const sk=id=>pilotOn()&&PI.skills?(PI.skills[id]||0):null;
  const mult=(1-me/100)*(1-(react?0:st.me)/100)*(1-v('rigme')*sm/100);
  const mats=base.map(m=>({id:m.id,base:m.q,qty:Math.max(runs,Math.ceil(Math.round(m.q*runs*mult*100)/100))}));
  const eiv=base.reduce((a,m)=>a+m.q*runs*(S.adj.get(m.id)||0),0);
  const idx=sys&&S.ci.get(sys.id)?S.ci.get(sys.id)[react?'reaction':'manufacturing']||0:0;
  const job=eiv*idx*(1-st.cost/100)+eiv*v('ftax')/100+eiv*SCC/100;
  const T=skillTime(key,react),tb=(S.times.get(key)||0)*runs;
  let time=tb*(1-te/100)*(1-st.te/100)*(1-v('rigte')*sm/100)*T.m;
  const out=bp.qty*runs,tax=salesTax()/100,bm=$('buymode').value,sMode=$('sellmode').value;
  const unitCost=(p,hk)=>{if(!p)return null;const broker=brokerFor(hk)/100;return bm==='sell'?p.sell:(p.buy==null?null:p.buy*(1+broker))};
  const unitRev=(p,hk)=>{if(!p)return null;const broker=brokerFor(hk)/100;return sMode==='sell'?(p.sell==null?null:p.sell*(1-broker-tax)):(p.buy==null?null:p.buy*(1-tax))};
  const have=pilotOn()&&$('useAssets').checked?PI.assets:null;
  for(const m of mats){m.have=have?Math.min(m.qty,have.get(m.id)||0):0;m.buy=m.qty-m.have}
  // Build-or-buy: components chosen to be built cost their build price instead of a hub price
  const bb=lite?[]:bbRows(mats);
  if($('useBB').checked)for(const row of bb)if(row.choice==='build'&&row.buildU!=null){const m=mats.find(x=>x.id===row.id);if(m)m.buildUnit=row.buildU}
  const inv=INV.use&&INV.use.pid===cur.pid?INV.use.perUnit*bp.qty*runs:0;
  const hubs=HUBS.map(h=>{let mc=0,miss=0;
    for(const m of mats){const u=m.buildUnit??unitCost(curPrices[m.id]?.[h.k],h.k);if(u==null)miss++;else mc+=u*m.qty}
    const ur=unitRev(curPrices[cur.pid]?.[h.k],h.k),rev=ur==null?null:ur*out;
    const profit=rev==null?null:rev-mc-job-inv;
    return {h,mc,miss,rev,profit,margin:profit!=null&&rev?profit/rev:null,iph:profit!=null&&time?profit/(time/3600):null}});
  // mixed: cheapest per material, sell at best revenue hub
  let mc=0,miss=0;const srcCount={};
  for(const m of mats){let best=null,bk=null;for(const h of HUBS){const u=m.buildUnit??unitCost(curPrices[m.id]?.[h.k],h.k);if(u!=null&&(best==null||u<best)){best=u;bk=h.k}}
    if(best==null)miss++;else{mc+=best*m.qty;srcCount[bk]=(srcCount[bk]||0)+1}m.bestHub=bk}
  let bestRev=null,revHub=null;for(const x of hubs)if(x.rev!=null&&(bestRev==null||x.rev>bestRev)){bestRev=x.rev;revHub=x.h}
  const mixP=bestRev==null?null:bestRev-mc-job-inv;
  const mixed={h:{k:'mix',n:'Mixed sourcing'},mc,miss,rev:bestRev,profit:mixP,margin:mixP!=null&&bestRev?mixP/bestRev:null,iph:mixP!=null&&time?mixP/(time/3600):null,revHub,srcCount};
  return {bp,react,runs,mats,eiv,idx,job,inv,time,out,hubs,mixed,sys,sm,unitCost,bb,key,st,te,me,tb,T};
}
