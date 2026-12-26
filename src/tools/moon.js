// Tools: moon scan value.

/* ---------- moon scan value ---------- */
async function mvRun(){
  const moons=[];let cur=null;
  for(const raw of $('mvIn').value.split(/\r?\n/)){if(!raw.trim())continue;const c=raw.split('\t').map(x=>x.trim());
    const ore=c.find((x,i)=>i>0&&/^\d+$/.test(x)&&S.names[+x]),fr=c.map(Number).find(x=>x>0&&x<=1);
    if(ore&&fr){if(!cur){cur={name:'Moon',ores:[]};moons.push(cur)}cur.ores.push([+ore,fr]);continue}
    if(!raw.startsWith('\t')&&c[0]&&!/^Moon\s*$/i.test(c[0])&&!/Moon Product/i.test(raw)){cur={name:c[0],ores:[]};moons.push(cur)}}
  const ms=moons.filter(m=>m.ores.length);if(!ms.length){$('mvOut').innerHTML='<p class="dim">No moon ores found. Copy the survey result from the Probe Scanner and paste it here.</p>';return}
  const hk=$('mvHub').value,y=(+$('mvYield').value||80)/100,rate=+$('mvRate').value||30000,hrs=(+$('mvDays').value||7)*24;
  const ids=new Set();for(const m of ms)for(const [o] of m.ores){ids.add(o);for(const [x] of S.reproc[o]||[])ids.add(x)}
  $('mvOut').innerHTML='<p class="dim">Pricing…</p>';try{await prices([...ids])}catch(e){}
  const res=ms.map(m=>{let perH=0;const parts=m.ores.map(([o,fr])=>{const units=rate*fr/(S.tv[o]||10),v=oreValues(o,units,hk,y).best||0;perH+=v;return [o,fr,v]});return {m,perH,parts:parts.sort((a,b)=>b[2]-a[2])}}).sort((a,b)=>b.perH-a.perH);
  $('mvOut').innerHTML='<div class="scroll" style="margin-top:12px"><table><thead><tr><th>Moon</th><th class="num">Per hour of extraction</th><th class="num">Per '+(hrs/24)+'-day chunk</th><th class="num">ISK / m³</th><th>Ores</th></tr></thead><tbody>'+
    res.map(r=>'<tr><td>'+esc(r.m.name)+'</td><td class="num">'+short(r.perH)+'</td><td class="num"><b>'+short(r.perH*hrs)+'</b></td><td class="num">'+fmt2(r.perH/rate)+'</td><td style="font-size:12.5px">'+r.parts.map(([o,fr,v])=>esc(S.names[o]||o)+' '+Math.round(fr*100)+'%').join(', ')+'</td></tr>').join('')+'</tbody></table></div>'+
    '<p class="dim" style="font-size:12.5px;margin:6px 0 0">'+fmt(rate)+' m³ per hour × '+fmt(hrs)+' hours = '+fmt(rate*hrs)+' m³ per chunk, before rigs. Prices at '+esc(HUBS.find(h=>h.k===hk)?.n||hk)+', buy orders.</p>';
}
