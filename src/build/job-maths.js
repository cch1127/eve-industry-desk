// Job maths shared by the plan and What to build.

/* ---------- shared job maths (plan, scanner) ---------- */
function jobFor(pid,o){
  const bp=S.products.get(pid);if(!bp)return null;
  const react=bp.act===11,st=STRUCTS[o.struct]||STRUCTS.station,sys=S.sysByName.get(String(o.sys||'').toLowerCase()),sm=secMult(sys),ci=sys&&S.ci.get(sys.id)||{};
  const me=react?0:+o.me||0,te=react?0:+o.te||0,runs=Math.max(1,+o.runs||1);
  const mult=(1-me/100)*(1-(react?0:st.me)/100)*(1-(+o.rigme||0)*sm/100);
  const base=S.mats.get(bp.bp+':'+bp.act)||[];
  const mats=base.map(m=>({id:m.id,qty:o.frac?m.q*runs*mult:Math.max(runs,Math.ceil(Math.round(m.q*runs*mult*100)/100))}));
  const eiv=base.reduce((a,m)=>a+m.q*runs*(S.adj.get(m.id)||0),0);
  const job=eiv*((ci[react?'reaction':'manufacturing']||0)*(1-st.cost/100)+(+o.ftax||0)/100+SCC/100);
  const time=(S.times.get(bp.bp+':'+bp.act)||0)*runs*(1-te/100)*(1-st.te/100)*(1-(+o.rigte||0)*sm/100)*skillTime(bp.bp+':'+bp.act,react).m;
  return {bp,react,mats,eiv,job,time,out:bp.qty*runs};
}
const catOf=id=>{const g=S.groups[S.tg[id]];return g?S.cats[g[1]]||'Other':'Other'};
function unitRevAt(id,hk){const p=S.prices.get(id)?.[hk];if(!p)return null;const tax=salesTax()/100,br=brokerFor(hk)/100;return $('sellmode').value==='sell'?(p.sell==null?null:p.sell*(1-br-tax)):(p.buy==null?null:p.buy*(1-tax))}
function bestOwned(bpId){let b=null;for(const x of PI.bps||[])if(x.type_id===bpId&&(!b||isBPO(x)>isBPO(b)||x.material_efficiency>b.material_efficiency))b=x;return b}
function inventionUnit(pid){ // cost per unit of inventing a T2 copy with no decryptor
  const bp=S.products.get(pid),iv=bp&&S.invBy.get(bp.bp);if(!iv)return null;
  const enc=iv.skills.find(id=>/Encryption Methods/i.test(S.names[id]||''))??iv.skills[0],sci=iv.skills.filter(id=>id!==enc);
  const P=Math.min(1,iv.prob*(1+(skillLvl(sci[0],4)+(sci[1]!=null?skillLvl(sci[1],4):0))/30+skillLvl(enc,4)/40));
  let c=0;for(const [id,q] of iv.mats){const u=priceOf(id);if(u==null)return null;c+=u*q}
  return c/P/(iv.q*bp.qty);
}
