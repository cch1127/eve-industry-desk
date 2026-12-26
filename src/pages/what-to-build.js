// The What to build page.

/* ---------- scanner ---------- */
const SC={rows:null,s:'iph',d:-1,hist:new Map()};
function scanSetup(){
  if($('scCat').options.length)return;
  const n={};for(const [pid] of S.products)if(S.pub[pid]&&S.mkt[pid]){const c=catOf(pid);n[c]=(n[c]||0)+1}
  $('scCat').innerHTML='<option value="all">All categories</option>'+Object.entries(n).sort((a,b)=>b[1]-a[1]).map(([c,k])=>'<option value="'+esc(c)+'">'+esc(c)+' ('+k+')</option>').join('');
  $('scHub').innerHTML=HUBS.map(h=>'<option value="'+h.k+'">'+esc(h.n)+'</option>').join('');
}
async function histVol(reg,id){
  const k=reg+':'+id,c=SC.hist.get(k);if(c&&Date.now()-c.t<6*36e5)return c.v;
  const h=await esi('/markets/'+reg+'/history?type_id='+id);
  const last=h.slice(-30),v=last.length?last.reduce((a,x)=>a+x.volume,0)/30:0;
  SC.hist.set(k,{t:Date.now(),v});return v;
}
async function runScan(){
  const cat=$('scCat').value,tech=$('scTech').value,owned=$('scOwned').checked,hk=$('scHub').value,hub=HUBS.find(h=>h.k===hk),dME=+$('scME').value||0;
  let cands=[...S.products].filter(([pid,b])=>S.pub[pid]&&S.mkt[pid]&&S.names[pid]&&(cat==='all'||catOf(pid)===cat)&&(tech==='all'||String(S.tech[pid]||1)===tech)&&(!owned||bestOwned(b.bp)));
  if(!cands.length){$('scTab').tBodies[0].innerHTML='<tr><td class="dim">Nothing matches those filters.</td></tr>';return}
  $('scGo').disabled=true;$('scInfo').textContent='Pricing '+cands.length.toLocaleString()+' items and their materials…';
  try{
    const ids=new Set();for(const [pid,b] of cands){ids.add(pid);for(const m of S.mats.get(b.bp+':'+b.act)||[])ids.add(m.id);const iv=S.invBy.get(b.bp);if(iv)for(const [m] of iv.mats)ids.add(m)}
    await prices([...ids],false,true);
    const form=getForm(),rows=[];
    for(const [pid,b] of cands){
      const ob=bestOwned(b.bp),t2=(S.tech[pid]||1)===2&&S.invBy.has(b.bp);
      const me=ob?ob.material_efficiency:t2?2:dME,te=ob?ob.time_efficiency:t2?4:Math.min(20,dME*2);
      const j=jobFor(pid,{...form,runs:1,me,te,frac:true});if(!j)continue;
      let mc=0,ok=true;for(const m of j.mats){const u=priceOf(m.id);if(u==null){ok=false;break}mc+=u*m.qty}
      const rev=unitRevAt(pid,hk);if(!ok||rev==null)continue;
      const inv=t2&&!ob?inventionUnit(pid):0;if(inv==null)continue;
      const cost=(mc+j.job)/j.out+inv,profit=rev-cost;
      rows.push({pid,n:S.names[pid],cat:catOf(pid),tech:S.tech[pid]||1,cost,rev,profit,margin:profit/rev,iph:j.time?profit*j.out/(j.time/3600):0,per:j.out,ob,inv,vol:null});
    }
    rows.sort((a,b)=>b.iph-a.iph);
    const top=rows.filter(r=>r.profit>0).slice(0,150);
    $('scInfo').textContent='Checking trade volume for the '+top.length+' best…';
    let n=0;await pool(top,6,async r=>{try{r.vol=await histVol(hub.reg,r.pid)}catch(e){r.vol=null}if(++n%25===0)$('scInfo').textContent='Checking trade volume… '+n+'/'+top.length});
    SC.rows=top;SC.meta={total:cands.length,priced:rows.length,hub:hub.n};
    renderScan();
  }catch(e){log('error','Scan failed',e);$('scInfo').textContent='Scan failed: '+e.message}
  $('scGo').disabled=false;
}
function renderScan(){
  if(!SC.rows)return;
  const minV=+$('scVol').value||0,rows=SC.rows.filter(r=>r.vol==null||r.vol>=minV);
  const key={n:r=>r.n.toLowerCase(),profit:r=>r.profit,margin:r=>r.margin,iph:r=>r.iph,vol:r=>r.vol??-1,cost:r=>r.cost}[SC.s];
  rows.sort((a,b)=>{const x=key(a),y=key(b);return (x<y?-1:x>y?1:0)*SC.d});
  const cols=[['n','Item'],['cat','Category'],['cost','Cost / unit','num'],['profit','Profit / unit','num'],['margin','Margin','num'],['iph','ISK / hour','num'],['vol','Daily volume','num'],['bp','Blueprint'],['','']];
  $('scTab').tHead.innerHTML='<tr>'+cols.map(c=>'<th'+(c[0]&&c[0]!=='cat'&&c[0]!=='bp'?' data-s="'+c[0]+'" style="cursor:pointer"':'')+(c[2]?' class="num"':'')+(SC.s===c[0]?' aria-sort="'+(SC.d>0?'ascending':'descending')+'"':'')+'>'+c[1]+(SC.s===c[0]?(SC.d>0?' ▲':' ▼'):'')+'</th>').join('')+'</tr>';
  $('scTab').tBodies[0].innerHTML=rows.length?rows.slice(0,100).map(r=>'<tr><td>'+esc(r.n)+(r.tech>1?' <span class="dim" style="font-size:12px">T'+r.tech+'</span>':'')+'</td><td style="font-size:13px">'+esc(r.cat)+'</td><td class="num">'+fmt2(r.cost)+'</td><td class="num pos">'+fmt2(r.profit)+'</td><td class="num">'+(r.margin*100).toFixed(1)+'%</td><td class="num"><b>'+short(r.iph)+'</b></td><td class="num">'+(r.vol==null?'—':r.vol<10?r.vol.toFixed(1):fmt(r.vol))+'</td><td style="font-size:13px">'+(r.ob?(isBPO(r.ob)?'Own BPO':'Own copy')+' ME'+r.ob.material_efficiency:r.inv?'Invent (ME2)':'ME '+$('scME').value)+'</td><td><button class="ghost" data-open="'+r.pid+'" style="padding:4px 10px;font-size:13px">Open</button></td></tr>').join(''):'<tr><td colspan="9" class="dim">Nothing profitable with enough volume. Lower the minimum volume or widen the filters.</td></tr>';
  $('scInfo').textContent='Priced '+SC.meta.priced.toLocaleString()+' of '+SC.meta.total.toLocaleString()+' items · selling in '+SC.meta.hub+' · '+rows.length+' profitable with at least '+minV+' sold per day (30-day average). Volume is from the hub\'s region.';
}
