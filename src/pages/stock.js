// Stock targets and the job planner.

/* ---------- stock targets + job planner ---------- */
let STPICK=null;
const stocks=()=>S.settings.stock||(S.settings.stock=[]);
function stockState(t){
  let listed=0;for(const o of PI.orders||[])if(o.type_id===t.id&&!o.is_buy_order)listed+=o.volume_remain;
  const hang=t.loc?(PI.haveLoc?.get(t.id)?.get(t.loc)||0):(PI.assets?.get(t.id)||0);
  const have=t.mode==='total'?listed+hang:t.mode==='hangars'?hang:listed;return{listed,hang,have,short:Math.max(0,t.target-have)};
}
function renderStock(){
  const list=stocks();
  $('stTab').innerHTML=list.length?'<thead><tr><th>Item</th><th class="num">Target</th><th class="num">Listed</th><th class="num">In hangars</th><th>Count</th><th class="num">Short</th><th></th></tr></thead><tbody>'+list.map((t,i)=>{const x=stockState(t),b=S.products.get(t.id);
    return '<tr><td>'+esc(S.names[t.id]||t.id)+'<small class="dim" style="display:block">'+({total:'listed + hangars',hangars:'in hangars',listed:'listed only'}[t.mode]||'listed only')+(t.mode!=='listed'&&t.loc?' · '+esc(t.loc):'')+'</small></td><td class="num"><input data-sti="'+i+'" type="number" min="1" value="'+t.target+'" style="width:100px;text-align:right;padding:4px 8px"></td><td class="num">'+fmt(x.listed)+'</td><td class="num">'+fmt(x.hang)+'</td><td><select data-stm="'+i+'" style="width:auto;padding:4px 8px;font-size:13px">'+[['listed','Listed'],['hangars','Hangars'],['total','Both']].map(([v,l])=>'<option value="'+v+'"'+(t.mode===v?' selected':'')+'>'+l+'</option>').join('')+'</select></td><td class="num '+(x.short?'neg':'pos')+'">'+(x.short?fmt(x.short):'✓')+'</td><td style="white-space:nowrap">'+(x.short&&b?'<button class="ghost" data-stplan="'+i+'" style="padding:4px 10px;font-size:13px">Add '+Math.ceil(x.short/b.qty)+' runs to plan</button> ':'')+'<button class="ghost" data-strm="'+i+'" style="padding:4px 10px;font-size:13px">Remove</button></td></tr>'}).join('')+'</tbody>':'<tbody><tr><td class="dim">No targets yet.</td></tr></tbody>';
}
function renderPlanner(){
  const out=[],now=Date.now();
  const short=stocks().map(t=>({t,x:stockState(t)})).filter(o=>o.x.short>0&&S.products.has(o.t.id));
  const planItems=S.settings.plan||[];
  for(const c of PI.chars){const x=PI.summary?.get(c.id)?.slots;if(!x)continue;let free=x.m[1]-x.m[0];
    const next=(PI.jobs||[]).filter(j=>j.owner===c.id&&j.activity_id===1&&new Date(j.end_date)>now).sort((a,b)=>new Date(a.end_date)-new Date(b.end_date));
    const owns=pid=>{const b=S.products.get(pid);return b&&(PI.bps||[]).filter(z=>z.owner===c.id&&z.type_id===b.bp).sort((a,b2)=>isBPO(b2)-isBPO(a)||b2.material_efficiency-a.material_efficiency)[0]};
    const cands=[];
    for(const o of short){const bp=owns(o.t.id);if(bp)cands.push({pid:o.t.id,bp,why:'Stock short '+fmt(o.x.short),want:Math.ceil(o.x.short/S.products.get(o.t.id).qty)})}
    for(const p of planItems){const bp=owns(p.pid);if(bp&&!cands.some(z=>z.pid===p.pid))cands.push({pid:p.pid,bp,why:'In your plan',want:+p.form.runs||1})}
    for(const r of (SC.rows||[]).slice().sort((a,b)=>b.iph-a.iph)){const bp=owns(r.pid);if(bp&&!cands.some(z=>z.pid===r.pid))cands.push({pid:r.pid,bp,why:short(r.iph)+' ISK/h','row':r})}
    const picks=[];
    for(const cd of cands){if(free<=0)break;const j=jobFor(cd.pid,{...getForm(),runs:1,me:cd.bp.material_efficiency,te:cd.bp.time_efficiency});if(!j||!j.time)continue;
      let runs=Math.max(1,Math.round(86400/j.time));if(cd.want)runs=Math.min(runs,cd.want);if(!isBPO(cd.bp))runs=Math.min(runs,cd.bp.runs);
      picks.push({...cd,runs,time:j.time*runs,profit:cd.row?cd.row.profit*S.products.get(cd.pid).qty*runs:null});free--}
    out.push('<div class="colony"><h3>'+esc(c.name)+' <span class="dim" style="font-weight:400;font-size:13px">'+(x.m[1]-x.m[0])+' of '+x.m[1]+' manufacturing slots free'+(next.length?' · '+cdh(next[0].end_date,'a slot is free','next frees in '):'')+'</span></h3>'+
      (picks.length?'<table>'+picks.map(p=>'<tr><td>'+esc(S.names[p.pid])+'<small class="dim" style="display:block">'+esc(p.why)+' · '+(isBPO(p.bp)?'BPO':'BPC')+' ME'+p.bp.material_efficiency+'</small></td><td class="num">'+p.runs+' run'+(p.runs===1?'':'s')+'</td><td class="num">'+dur(p.time)+'</td><td class="num pos">'+(p.profit!=null?short(p.profit):'')+'</td><td><button class="ghost" data-jpopen="'+p.pid+'" data-jpruns="'+p.runs+'" style="padding:4px 10px;font-size:13px">Open</button></td></tr>').join('')+'</table>':'<p class="dim" style="margin:0">'+(x.m[1]-x.m[0]?'No suggestions: this pilot owns no blueprints for your stock targets or plan.'+(SC.rows?'':' Run the Scanner for more ideas.'):'All slots busy.')+'</p>')+'</div>');
  }
  $('jpOut').innerHTML=out.join('')||'<p class="dim">Connect a pilot to get suggestions.</p>';
}
