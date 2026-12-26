// Market prices from Fuzzwork and ESI, cached per hub.

/* ---------- market ---------- */
async function hubPricesFuzz(h,ids){
  const r={};for(let i=0;i<ids.length;i+=400)Object.assign(r,await getJSON('https://market.fuzzwork.co.uk/aggregates/?station='+h.st+'&types='+ids.slice(i,i+400).join(',')));
  const o={};for(const id of ids){const x=r[id];if(!x)continue;
    const sell=+x.sell.min,buy=+x.buy.max;
    o[id]={sell:sell>0?sell:null,buy:buy>0?buy:null,sv:+x.sell.volume||0,bv:+x.buy.volume||0}}
  return o;
}
async function hubPricesESI(h,ids){
  const o={};
  await pool(ids,6,async id=>{
    let sell=null,buy=null,sv=0,bv=0;
    for(let page=1;page<20;page++){
      const arr=await esi('/markets/'+h.reg+'/orders?order_type=all&type_id='+id+'&page='+page);
      for(const x of arr){if(x.location_id!==h.st)continue;
        if(x.is_buy_order){bv+=x.volume_remain;if(buy==null||x.price>buy)buy=x.price}
        else{sv+=x.volume_remain;if(sell==null||x.price<sell)sell=x.price}}
      if(arr.length<1000)break;
    }
    o[id]={sell,buy,sv,bv};
  });
  return o;
}
async function prices(ids,force,bulk){
  ids=[...new Set(ids)];
  const now=Date.now(),need=ids.filter(id=>force||!S.prices.has(id)||now-S.prices.get(id).t>5*60e3);
  if(need.length){
    status('Fetching prices at 5 hubs…');
    if(bulk)status('Fetching prices for '+need.length.toLocaleString()+' items at 5 hubs…');
    const res=await pool(HUBS,5,async h=>{try{return await hubPricesFuzz(h,need)}catch(e){if(bulk)throw new Error('Fuzzwork Market is not responding, so a full scan is not possible right now');console.warn('fuzzwork failed, using ESI',e);return await hubPricesESI(h,need)}});
    for(const id of need){const e={t:now};HUBS.forEach((h,i)=>e[h.k]=res[i][id]||{sell:null,buy:null,sv:0,bv:0});S.prices.set(id,e)}
    snapPrices(need).catch(()=>{});
  }
  status('Prices updated '+new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}));
  return Object.fromEntries(ids.map(id=>[id,S.prices.get(id)]));
}
