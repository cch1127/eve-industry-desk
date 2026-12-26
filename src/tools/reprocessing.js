// Tools: reprocessing.

/* ---------- tools: reprocessing ---------- */
let RP=null,lowerNames=null;
function bindTools(){
  $('pzGo').onclick=()=>runPriceList(true);
  for(const id of ['pzBasis','pzHub','pzRate','pzCollPct','pzMarkup','pzFees','pzRound'])$(id).addEventListener('change',()=>{if(PL)runPriceList(true)});
  $('pzTab').addEventListener('change',e=>{const i=e.target.dataset.plmk;if(i==null||!PL)return;PL.rows[+i].mk=e.target.value===''?null:+e.target.value;runPriceList(true)});
  $('pzCopy').onclick=()=>{if(!PL)return;D.copy(PL.rows.filter(r=>r.price!=null).map(r=>S.names[r.id]+': '+fmt2(r.price)+' ISK').join('\n'));status('Price list copied')};
  $('pzCopyCsv').onclick=()=>{if(!PL)return;D.copy(['Item\tQty\tCost\tShipping\tPrice\tProfit'].concat(PL.rows.filter(r=>r.price!=null).map(r=>[S.names[r.id],r.q,r.cost.toFixed(2),r.ship.toFixed(2),r.price.toFixed(2),r.profit.toFixed(2)].join('\t'))).join('\n'));status('Copied: paste it into Excel or Google Sheets')};
  $('pzSave').onclick=()=>{const cur=$('pzSaved').value||'';const name=(cur||('List '+(Object.keys(S.settings.priceLists||{}).length+1)));
    const L=S.settings.priceLists||(S.settings.priceLists={});L[name]={text:$('pzIn').value,basis:$('pzBasis').value,hub:$('pzHub').value,rate:$('pzRate').value,coll:$('pzCollPct').value,markup:$('pzMarkup').value,fees:$('pzFees').value,over:PL?Object.fromEntries(PL.rows.filter(r=>r.mk!=null).map(r=>[r.id,r.mk])):{}};
    saveSettings();plSetup();$('pzSaved').value=name;status('Saved as "'+name+'"')};
  $('pzSaved').addEventListener('change',()=>{const x=(S.settings.priceLists||{})[$('pzSaved').value];if(!x)return;$('pzIn').value=x.text;$('pzBasis').value=x.basis;$('pzHub').value=x.hub;$('pzRate').value=x.rate;$('pzCollPct').value=x.coll;$('pzMarkup').value=x.markup;$('pzFees').value=x.fees;
    PL={rows:Object.entries(x.over||{}).map(([id,mk])=>({id:+id,mk}))};runPriceList(true)});
  $('pzDel').onclick=()=>{const n=$('pzSaved').value;if(!n)return;delete S.settings.priceLists[n];saveSettings();plSetup();status('Deleted "'+n+'"')};
  $('fuelDays').addEventListener('change',()=>{S.settings.fuelDays=+$('fuelDays').value||3;saveSettings();renderCorp()});
  $('byGo').onclick=runBuyback;$('byCopy').onclick=()=>{if(!BBQ)return;D.copy('Buyback quote ('+$('byPct').value+'% of '+$('byBasis').selectedOptions[0].text.toLowerCase()+', '+HUBS.find(h=>h.k===$('byHub').value).n+')\n'+BBQ.map(r=>S.names[r.id]+' x'+r.q+': '+fmt(r.pay)+' ISK').join('\n')+'\nTotal: '+fmt(BBQ.total)+' ISK');status('Quote copied')};
  $('ftList').addEventListener('click',e=>{const b=e.target.closest('[data-ft]');if(b){FT.sel=b.dataset.ft;FT.n=1;renderFits()}});
  $('ftSave').onclick=()=>{const f=parseEFT($('ftPaste').value);if(!f||!f.ship){status('That doesn\'t look like an EFT fit: the first line should be [Ship, Fit name]');return}(S.settings.doctrines=S.settings.doctrines||[]).push({eft:$('ftPaste').value});saveSettings();FT.sel='d'+(S.settings.doctrines.length-1);$('ftPaste').value='';renderFits()};
  $('ftDetail').addEventListener('change',e=>{if(e.target.id==='ftN'){FT.n=+e.target.value||1;renderFits()}if(e.target.id==='ftOwn'){FT.own=e.target.checked;renderFits()}});
  $('ftDetail').addEventListener('click',e=>{
    if(e.target.id==='ftCopy'&&FT.rows){D.copy(FT.rows.filter(r=>r.qty>0).map(r=>S.names[r.id]+' '+r.qty).join('\n'));status('Copied the fit shopping list: paste it into the in-game Multibuy window')}
    if(e.target.id==='ftPlan'&&FT.rows){let n=0;for(const r of FT.rows)if(r.choose&&r.qty>0){const b=S.products.get(r.id),ob=bestOwned(b.bp);(S.settings.plan=S.settings.plan||[]).push({pid:r.id,form:{...getForm(),runs:String(Math.ceil(r.qty/b.qty)),me:String(ob?ob.material_efficiency:10),te:String(ob?ob.time_efficiency:20)}});n++}saveSettings();status(n?'Added '+n+' item(s) to your plan':'Nothing in this fit is cheaper to build')}
    const d=e.target.closest('[data-ftdel]');if(d){S.settings.doctrines.splice(+d.dataset.ftdel,1);FT.sel=null;saveSettings();renderFits();$('ftDetail').innerHTML='<p class="dim">Doctrine deleted.</p>'}});
  for(const id of ['lsOwner','lsKind'])$(id).addEventListener('change',()=>renderLosses());
  searchBox($('stItem'),$('stRes'),allSource,id=>{STPICK=id;$('stItem').value=S.names[id]});
  const stLocs=()=>{const set=new Set();for(const m of (PI.haveLoc||new Map()).values())for(const k of m.keys())set.add(k);const cur=$('stLoc').value;$('stLoc').innerHTML='<option value="">Any station</option>'+[...set].sort().map(k=>'<option'+(k===cur?' selected':'')+'>'+esc(k)+'</option>').join('')};
  $('stMode').onchange=()=>{$('stLocBox').hidden=$('stMode').value==='listed';if(!$('stLocBox').hidden)stLocs()};
  $('stLoc').onfocus=stLocs;
  $('stAdd').onclick=()=>{if(!STPICK)return;const md=$('stMode').value;stocks().push({id:STPICK,target:Math.max(1,+$('stQty').value||1),mode:md,loc:md!=='listed'&&$('stLoc').value?$('stLoc').value:undefined});STPICK=null;$('stItem').value='';saveSettings();renderPlan()};
  $('stTab').addEventListener('click',e=>{const r=e.target.closest('[data-strm]');if(r){stocks().splice(+r.dataset.strm,1);saveSettings();renderPlan();return}
    const p=e.target.closest('[data-stplan]');if(p){const t=stocks()[+p.dataset.stplan],x=stockState(t),b=S.products.get(t.id),ob=bestOwned(b.bp);(S.settings.plan=S.settings.plan||[]).push({pid:t.id,form:{...getForm(),runs:String(Math.ceil(x.short/b.qty)),me:String(ob?ob.material_efficiency:+$('me').value),te:String(ob?ob.time_efficiency:+$('te').value)}});saveSettings();renderPlan();status('Added '+S.names[t.id]+' to your plan')}});
  $('stTab').addEventListener('change',e=>{const i=e.target.dataset.sti;if(i!=null){stocks()[+i].target=Math.max(1,+e.target.value||1);saveSettings();renderPlan();return}
    const m=e.target.dataset.stm;if(m!=null){stocks()[+m].mode=e.target.value;saveSettings();renderPlan()}});
  $('jpOut').addEventListener('click',e=>{const b=e.target.closest('[data-jpopen]');if(b){$('tabBuild').click();$('runs').value=b.dataset.jpruns;selectProduct(+b.dataset.jpopen)}});
  for(const id of ['lpHub','lpMode','lpCorp'])$(id).addEventListener('change',()=>renderLP());
  $('lpBal').addEventListener('click',e=>{const b=e.target.closest('[data-lpc]');if(b){$('lpCorp').value=b.dataset.lpc;renderLP()}});
  $('arGo').onclick=runArb;$('arVol').addEventListener('input',()=>renderArb());
  $('arTab').addEventListener('click',e=>{const c=e.target.closest('[data-arcalc]');if(c){const r=AR.rows[+c.dataset.arcalc];
      $('tabTools').click();const set=(id,v)=>{$(id).value=v};set('mcQty',r.qty);set('mcAcq','sell');set('mcFrom',r.f.k);set('mcTo',r.t.k);set('mcSell',$('arSell').value);set('mcShip','courier');set('mcRate',$('arRate').value);set('mcColl',$('arColl').value);set('mcMin','0');mcPick(r.id);return}
    const th=e.target.closest('th[data-s]');if(th){const k=th.dataset.s;if(AR.s===k)AR.d=-AR.d;else{AR.s=k;AR.d=k==='n'?1:-1}renderArb()}});
  for(const id of ['hHub','hRange'])$(id).addEventListener('change',buildHistory);
  $('hHub2').addEventListener('change',()=>{if(HUBLAST)showHistory($('histHubs'),HUBLAST,$('hHub2').value,90)});
  for(const id of ['mcTo','mcQty'])$(id).addEventListener('change',mcHist);
  searchBox($('mcItem'),$('mcRes'),allSource,mcPick);
  for(const el of $('mc').querySelectorAll('input:not(#mcItem),select'))el.addEventListener('input',()=>{clearTimeout(aT);aT=setTimeout(mcRun,120)});
  $('toMarket').onclick=()=>{const r=calc();if(!r)return;const tot=r.mixed.mc+r.job+(r.inv||0);
    $('mcQty').value=r.out;$('mcAcq').value='own';$('mcCost').value=(tot/r.out).toFixed(2);$('tabTools').click();mcPick(cur.pid);status('Sent '+S.names[cur.pid]+' to the market calculator at '+fmt2(tot/r.out)+' ISK per unit (cheapest materials + job + invention)')};
  $('rpHub').innerHTML=HUBS.map(h=>'<option value="'+h.k+'">'+esc(h.n)+'</option>').join('');
  $('rpGo').onclick=runReproc;
  $('rpCopy').onclick=()=>{if(!RP)return;D.copy(RP.filter(r=>r.better==='reprocess').map(r=>r.n+' '+r.qty).join('\n'));status('Copied the items worth reprocessing')};
  $('scGo').onclick=runScan;
  $('scVol').addEventListener('input',()=>renderScan());
  $('scTab').addEventListener('click',e=>{const o=e.target.closest('[data-open]');if(o){$('tabBuild').click();selectProduct(+o.dataset.open);return}
    const th=e.target.closest('th[data-s]');if(th){const k=th.dataset.s;if(SC.s===k)SC.d=-SC.d;else{SC.s=k;SC.d=k==='n'?1:-1}renderScan()}});
  $('plClear').onclick=()=>{S.settings.plan=[];saveSettings();renderPlan()};
  for(const id of ['plOwn','plRate','plColl'])$(id).addEventListener('input',()=>renderPlan());
  $('plJobs').addEventListener('click',e=>{const b=e.target.closest('[data-plrm]');if(b){S.settings.plan.splice(+b.dataset.plrm,1);saveSettings();renderPlan()}});
  $('plJobs').addEventListener('change',e=>{const i=e.target.dataset.plruns;if(i!=null){S.settings.plan[+i].form.runs=String(Math.max(1,+e.target.value||1));saveSettings();renderPlan()}});
  $('plHubs').addEventListener('click',async e=>{const b=e.target.closest('[data-plcopy]');if(!b)return;const list=PLAN_LISTS[b.dataset.plcopy]||[];await D.copy(list.map(x=>(S.names[x.id]||x.id)+' '+Math.ceil(x.qty)).join('\n'));status('Copied the '+HUBS.find(h=>h.k===b.dataset.plcopy).n+' shopping list: paste it into the in-game Multibuy window')});
  $('trOwner').addEventListener('change',renderTrade);$('trq').addEventListener('input',renderTrade);
  $('trTab').tHead.addEventListener('click',e=>{const th=e.target.closest('th[data-s]');if(!th)return;const k=th.dataset.s;if(TR.s===k)TR.d=-TR.d;else{TR.s=k;TR.d=k==='n'?1:-1}renderTrade()});
}
async function runReproc(){
  if(!lowerNames){lowerNames=new Map();for(const [n,id] of S.byName)lowerNames.set(n.toLowerCase(),id)}
  const items=[],unknown=[];
  for(const raw of $('rpIn').value.split(/\r?\n/)){const line=raw.trim();if(!line)continue;
    let name,qty;const tab=line.split('\t');
    if(tab.length>1){name=tab[0].trim();qty=parseInt(tab[1].replace(/[^\d]/g,''))||1}
    else{const m=/^(.*?)[\s x×]+([\d][\d,. ]*)$/.exec(line);if(m){name=m[1].trim();qty=parseInt(m[2].replace(/[^\d]/g,''))||1}else{name=line;qty=1}}
    const id=lowerNames.get(name.toLowerCase());if(id)items.push({id,n:S.names[id],qty});else unknown.push(name)}
  if(!items.length){$('rpTab').tBodies[0].innerHTML='<tr><td class="dim">No items recognised.'+(unknown.length?' Unknown: '+esc(unknown.slice(0,8).join(', ')):'')+'</td></tr>';return}
  const ids=new Set(items.map(i=>i.id));for(const i of items)for(const [m] of S.reproc[i.id]||[])ids.add(m);
  await prices([...ids]);
  const hk=$('rpHub').value,mode=$('rpMode').value,y=(+$('rpYield').value||0)/100;
  const pr=id=>{const p=S.prices.get(id)?.[hk];return p?(mode==='buy'?p.buy:p.sell):null};
  let tS=0,tR=0,best=0;
  RP=items.map(i=>{const sell=(pr(i.id)??0)*i.qty,mats=S.reproc[i.id],portion=S.tp[i.id]||1,units=Math.floor(i.qty/portion);
    let rep=null;if(mats){rep=0;for(const [m,q] of mats)rep+=Math.floor(units*q*y)*(pr(m)||0)}
    const better=rep!=null&&rep>sell?'reprocess':'sell';tS+=sell;tR+=rep??sell;best+=Math.max(sell,rep??0);return{...i,sell,rep,better,portion}});
  $('rpSum').innerHTML=[[short(tS),'if you sell everything'],[short(best),'choosing the better option per item'],[short(best-tS),'gained by reprocessing the green ones']].map(x=>'<div><b style="display:block;font:800 22px/1.1 \'Exo 2\',sans-serif">'+esc(x[0])+'</b><small class="dim">'+esc(x[1])+'</small></div>').join('');
  $('rpTab').tHead.innerHTML='<tr><th>Item</th><th class="num">Qty</th><th class="num">Sell value</th><th class="num">Reprocess value</th><th>Better</th></tr>';
  $('rpTab').tBodies[0].innerHTML=RP.map(r=>'<tr><td>'+esc(r.n)+(r.portion>1?'<small class="dim" style="display:block">reprocesses in batches of '+r.portion+'</small>':'')+'</td><td class="num">'+r.qty.toLocaleString()+'</td><td class="num">'+fmt(r.sell)+'</td><td class="num">'+(r.rep==null?'can\'t reprocess':fmt(r.rep))+'</td><td class="'+(r.better==='reprocess'?'pos':'')+'">'+(r.better==='reprocess'?'Reprocess':'Sell')+'</td></tr>').join('')+(unknown.length?'<tr><td colspan="5" class="dim">Not recognised: '+esc(unknown.slice(0,12).join(', '))+'</td></tr>':'');
}

function renderContracts(){
  const ow=$('oOwner').value,list=(PI.contracts||[]).filter(c=>ow==='all'||String(c.owner)===ow).sort((a,b)=>new Date(a.date_expired)-new Date(b.date_expired)),now=Date.now();
  const okAny=[...PI.data.values()].some(d=>d.contractsOk);
  const TYPES={item_exchange:'Item exchange',courier:'Courier',auction:'Auction',loan:'Loan'};
  $('ctab').tBodies[0].innerHTML=list.length?list.map(c=>{const left=(new Date(c.date_expired)-now)/1e3,mine=c.issuer_id===c.owner;
    return '<tr><td>'+esc(c.title||'(no title)')+'<small class="dim" style="display:block">'+(mine?'Issued by you':'Assigned to you')+' · '+esc(c.status.replace('_',' '))+'</small></td><td>'+esc(ownerName(c.owner))+'</td><td>'+esc(TYPES[c.type]||c.type)+'</td><td class="num">'+fmt(c.type==='courier'?c.reward:c.price)+'</td><td class="num">'+(c.collateral?fmt(c.collateral):'—')+'</td><td class="num">'+(c.volume?fmt(c.volume)+' m³':'—')+'</td><td style="font-size:13px;max-width:260px">'+esc(c.start_location_id?locLabel(c.start_location_id):'')+(c.type==='courier'&&c.end_location_id?' → '+esc(locLabel(c.end_location_id)):'')+'</td><td class="num">'+(left>0?cdh(c.date_expired,'expired'):'expired')+'</td></tr>'}).join(''):'<tr><td colspan="8" class="dim">'+(okAny?'No outstanding contracts.':'Tick "Contracts" on the Pilots page, add esi-contracts.read_character_contracts.v1 to your CCP app, and log in again.')+'</td></tr>';
}
