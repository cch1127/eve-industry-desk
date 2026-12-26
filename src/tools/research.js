// Tools: research and copy times.

/* ---------- research and copying ---------- */
const RLVL=[105,250,595,1414,3360,8000,19000,45255,107700,256000];
let RCPICK=null;
function rcSetup(){if(RCPICK)rcRun()}
async function rcRun(){
  if(!RCPICK){$('rcOut').innerHTML='';return}
  const b=S.products.get(RCPICK),r=b&&S.rsch?.[b.bp];
  if(!b||!r){$('rcOut').innerHTML='<p class="dim">No research data for this blueprint'+(S.rsch&&Object.keys(S.rsch).length?'':' yet (static data refresh pending)')+'.</p>';return}
  const cl=(v,a,z)=>Math.max(a,Math.min(z,Math.round(+v||0)));
  const me0=cl($('rcMe0').value,0,10),me1=cl($('rcMe1').value,0,10),te0=cl($('rcTe0').value,0,20),te1=cl($('rcTe1').value,0,20),copies=cl($('rcCopies').value,0,1e6),cruns=Math.max(1,Math.min(r[3]||1e6,cl($('rcCRuns').value,1,1e6))),plan=cl($('rcPlan').value,0,1e9);
  const st=STRUCTS[$('struct').value]||STRUCTS.station,sys=sysOf(),ci=sys&&S.ci.get(sys.id)||{};
  const lv=(id,def)=>skillLvl(id,def),ai=1-0.03*lv(3388,v('adv')),sci=1-st.te/100;
  const meMul=(1-0.05*lv(3409,4))*ai*sci,teMul=(1-0.05*lv(3403,4))*ai*sci,cpMul=(1-0.05*lv(3402,4))*ai*sci;
  const levels=(a,z)=>{let m=0;for(let l=a+1;l<=z;l++)m+=RLVL[l-1]/105;return m};
  const meL=levels(me0,me1),teL=levels(te0/2,te1/2);
  const base=S.mats.get(b.bp+':'+b.act)||[];await prices(base.map(m=>m.id)).catch(()=>{});
  const eiv=base.reduce((a,m)=>a+m.q*(S.adj.get(m.id)||0),0);
  const cost=(idx,mult)=>eiv*0.02*mult*((idx||0)*(1-st.cost/100)+(v('ftax')||0)/100+SCC/100);
  const meT=r[0]*meL*meMul,teT=r[1]*teL*teMul,cpT=r[2]*cruns*copies*cpMul;
  const meC=cost(ci.researching_material_efficiency,meL),teC=cost(ci.researching_time_efficiency,teL),cpC=cost(ci.copying,cruns*copies);
  const matVal=base.reduce((a,m)=>a+m.q*(S.prices.get(m.id)?.jita?.sell||S.adj.get(m.id)||0),0);
  const save=matVal*(me1-me0)/100*plan,net=save-meC;
  const row=(n,t,c,x)=>'<tr><td>'+n+'</td><td class="num">'+(t?dur(t):'—')+'</td><td class="num">'+(c?short(c)+' ISK':'—')+'</td><td class="dim" style="font-size:12.5px">'+x+'</td></tr>';
  $('rcOut').innerHTML='<div class="scroll"><table><thead><tr><th>Job</th><th class="num">Time</th><th class="num">Install cost (est.)</th><th></th></tr></thead><tbody>'+
    row('ME '+me0+' → '+me1,meT,meC,'Metallurgy '+ROMAN[lv(3409,4)])+row('TE '+te0+' → '+te1,teT,teC,'Research '+ROMAN[lv(3403,4)])+row(copies+' cop'+(copies===1?'y':'ies')+' × '+cruns+' runs',cpT,cpC,'Science '+ROMAN[lv(3402,4)]+(r[3]?' · max '+r[3]+' runs per copy':''))+
    '</tbody></table></div><p style="margin:10px 0 0;font-size:14px">Materials for one run cost about <b>'+short(matVal)+' ISK</b> (Jita sell). Going from ME '+me0+' to ME '+me1+' saves about <b>'+short(matVal*(me1-me0)/100)+'</b> per run, so <b>'+short(save)+'</b> over '+fmt(plan)+' runs: '+
    (me1>me0?(net>=0?'<span class="pos">worth it, '+short(net)+' ISK ahead</span>':'<span class="neg">not worth it for that many runs ('+short(-net)+' short)</span>')+(matVal*(me1-me0)/100>0?' · breaks even after '+fmt(Math.ceil(meC/(matVal*(me1-me0)/100)))+' runs.':''):'no ME change.')+'</p>'+
    '<p class="dim" style="font-size:12.5px;margin:6px 0 0">'+esc(st.n)+(sys?' in '+esc(sys.n):'')+' (from the Build page). Times include Advanced Industry and the structure\'s time bonus; costs are estimates from the system cost index, facility tax and SCC surcharge.</p>';
}
