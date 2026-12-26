// Sending alerts to Discord, ntfy and Pushover.

/* ---------- Discord, ntfy and Pushover ---------- */
const DCOL={mail:0x80b4e8,skills:0x53d2a5,wallet:0xf0c35a,watch:0x80b4e8,jobs:0x3fc1c9,orders:0xff6b57,pi:0xf0c35a,stock:0xf0c35a,corp:0xff6b57,loss:0xff6b57,summary:0x53d2a5,test:0x8a9bab};
const NTAG={mail:['email'],skills:['books'],wallet:['moneybag'],watch:['eyes'],jobs:['factory'],orders:['chart_with_downwards_trend'],pi:['earth_americas'],stock:['package'],corp:['warning','fuelpump'],loss:['boom'],summary:['bar_chart'],test:['white_check_mark']};
const dests=()=>S.settings.dests||(S.settings.dests=[]);
let pushQ=Promise.resolve();
function pushTo(d,title,body,kind){
  const job=async()=>{
    let r;
    if(d.type==='discord'){
      if(!/^https:\/\/((ptb|canary)\.)?(discord|discordapp)\.com\/api\/webhooks\//.test(d.url||''))throw new Error('That is not a Discord webhook URL');
      const emb={title:title.slice(0,250),color:DCOL[kind]||DCOL.test,timestamp:new Date().toISOString(),footer:{text:'EVE Industry Desk'}};
      if(typeof body==='object'){emb.description=body.headline.slice(0,4000);emb.fields=discordFields(body.sections,5800-emb.description.length-title.length)}else emb.description=String(body).slice(0,4000);
      const payload={username:'EVE Industry Desk',content:d.mention||undefined,allowed_mentions:{parse:['everyone','users','roles']},embeds:[emb]};
      for(let a=0;a<2;a++){r=await D.http({url:d.url,body:JSON.stringify(payload),headers:{'Content-Type':'application/json'}});
        if(r.status!==429)break;let w=1;try{w=JSON.parse(r.body).retry_after||1}catch{}await sleep(Math.min(10,w)*1000+200)}
    }else if(d.type==='ntfy'){
      if(!d.topic)throw new Error('Pick a topic name first');
      const server=(d.server||'https://ntfy.sh').replace(/\/+$/,'');
      const msg=typeof body==='object'?richText(body,true,3900):String(body).slice(0,4000);
      r=await D.http({url:server,body:JSON.stringify({topic:d.topic,title:title.slice(0,250),message:msg,markdown:typeof body==='object',tags:NTAG[kind]||[],priority:kind==='corp'||kind==='loss'?5:kind==='orders'||kind==='pi'?4:3}),headers:{'Content-Type':'application/json'}});
    }else if(d.type==='pushover'){
      if(!d.token||!d.user)throw new Error('Enter the app token and user key');
      r=await D.http({url:'https://api.pushover.net/1/messages.json',body:new URLSearchParams({token:d.token,user:d.user,title:title.slice(0,250),message:(typeof body==='object'?body.compact:String(body)).slice(0,1020),priority:kind==='corp'||kind==='orders'||kind==='pi'||kind==='loss'?'1':'0'}).toString(),headers:{'Content-Type':'application/x-www-form-urlencoded'}});
    }
    if(!r||r.status>=300)throw new Error('HTTP '+(r?r.status:'?')+' '+(r?r.body.slice(0,160):''));
    log('info','Sent to '+(d.name||d.type)+': '+title);
  };
  pushQ=pushQ.then(job,job);return pushQ;
}
