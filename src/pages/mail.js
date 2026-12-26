// The Mail page (read only).

/* ---------- EVE mail (read only, loaded on demand) ---------- */
const MAIL={box:new Map(),names:null,sel:null,busy:false}; // box: charId -> {list:[], more:true, t, unread}
const MAILSC='esi-mail.read_mail.v1';
async function mailNamesFor(ids){
  if(!MAIL.names)MAIL.names=await readJ('mail-names.json',{});
  const need=[...new Set(ids)].filter(id=>id&&MAIL.names[id]==null);let changed=false;
  for(let i=0;i<need.length;i+=500){try{const r=await esi('/universe/names',JSON.stringify(need.slice(i,i+500)));for(const x of r){MAIL.names[x.id]=x.name;changed=true}}
    catch(e){for(const id of need.slice(i,i+500)){try{const r=await esi('/universe/names',JSON.stringify([id]));MAIL.names[id]=r[0]?.name||'#'+id}catch{MAIL.names[id]='Mailing list'}changed=true}}}
  if(changed)writeJ('mail-names.json',MAIL.names);
}
const mName=id=>PI.chars.find(c=>c.id===id)?.name||MAIL.names?.[id]||'#'+id;
async function mailFetch(ch,older){
  const b=MAIL.box.get(ch.id)||{list:[],more:true};MAIL.box.set(ch.id,b);
  const last=older&&b.list.length?b.list[b.list.length-1].mail_id:null;
  const got=await authGet(ch,'/characters/'+ch.id+'/mail'+(last?'?last_mail_id='+last:''));
  const seen=new Set(b.list.map(m=>m.mail_id));
  for(const m of got)if(!seen.has(m.mail_id))b.list.push({...m,owner:ch.id});
  b.list.sort((x,y)=>y.mail_id-x.mail_id);if(older)b.more=got.length>=50;else if(!b.t)b.more=got.length>=50;b.t=Date.now();
  try{const L=await authGet(ch,'/characters/'+ch.id+'/mail/labels');b.unread=L.total_unread_count||0;b.labels=L.labels||[]}catch{}
  try{const lists=await authGet(ch,'/characters/'+ch.id+'/mail/lists');if(!MAIL.names)MAIL.names=await readJ('mail-names.json',{});for(const l of lists)MAIL.names[l.mailing_list_id]=l.name}catch{}
  await mailNamesFor(got.flatMap(m=>[m.from,...(m.recipients||[]).map(r=>r.recipient_id)]));
}
function mailPilots(){const w=$('mWho').value;return PI.chars.filter(c=>!w||String(c.id)===w)}
async function openMail(force){
  const cur=$('mWho').value;
  $('mWho').innerHTML='<option value="">All pilots</option>'+PI.chars.map(c=>{const b=MAIL.box.get(c.id);return '<option value="'+c.id+'"'+(String(c.id)===cur?' selected':'')+'>'+esc(c.name)+(b&&b.unread?' ('+b.unread+' unread)':'')+'</option>'}).join('');
  if(!PI.chars.length){$('mList').innerHTML='<p class="dim" style="padding:14px">Log in with your pilots on the Pilots page first.</p>';return}
  const todo=mailPilots().filter(c=>hasScope(c,MAILSC)&&(force||!MAIL.box.get(c.id)||Date.now()-MAIL.box.get(c.id).t>10*60e3));
  if(todo.length&&!MAIL.busy){MAIL.busy=true;$('mLoad').disabled=true;$('mInfo').textContent='Loading mail for '+todo.map(c=>c.name).join(', ')+'…';
    await pool(todo,2,async c=>{try{await mailFetch(c,false)}catch(e){log('warn','Mail for '+c.name,e)}});
    MAIL.busy=false;$('mLoad').disabled=false;
    $('mWho').innerHTML='<option value="">All pilots</option>'+PI.chars.map(c=>{const b=MAIL.box.get(c.id);return '<option value="'+c.id+'"'+(String(c.id)===$('mWho').value?' selected':'')+'>'+esc(c.name)+(b&&b.unread?' ('+b.unread+' unread)':'')+'</option>'}).join('')}
  renderMailList();
}
function renderMailList(){
  const ps=mailPilots(),noScope=ps.filter(c=>!hasScope(c,MAILSC)),lab=+$('mLabel').value||0,un=$('mUnread').checked,q=$('mQ').value.trim().toLowerCase();
  let list=ps.flatMap(c=>MAIL.box.get(c.id)?.list||[]);
  if(lab)list=list.filter(m=>(m.labels||[]).includes(lab));if(un)list=list.filter(m=>!m.is_read);
  if(q)list=list.filter(m=>((m.subject||'')+' '+mName(m.from)).toLowerCase().includes(q));
  list.sort((a,b)=>Date.parse(b.timestamp)-Date.parse(a.timestamp));
  const unread=ps.reduce((a,c)=>a+(MAIL.box.get(c.id)?.unread||0),0);
  $('mInfo').innerHTML=(noScope.length?'<span class="neg">'+esc(noScope.map(c=>c.name).join(', '))+' '+(noScope.length>1?'have':'has')+' not given mail permission yet: on the Pilots page tick "EVE mail", then log in again as '+(noScope.length>1?'them':'that pilot')+'.</span> ':'')+
    (unread?'<b>'+unread+' unread</b> · ':'')+list.length+' mail shown. Read-only: reading here does not mark mail as read in EVE.';
  const multi=ps.length>1;
  $('mList').innerHTML=list.length?list.map(m=>'<div class="mrow'+(m.is_read?'':' unread')+(MAIL.sel&&MAIL.sel.mail_id===m.mail_id&&MAIL.sel.owner===m.owner?' sel':'')+'" data-mail="'+m.owner+':'+m.mail_id+'"><span class="su">'+(m.is_read?'':'<span class="dot"></span>')+esc(m.subject||'(no subject)')+'</span><span class="dt">'+new Date(m.timestamp).toLocaleString([], {month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})+'</span><span class="fr">From '+esc(mName(m.from))+(multi?' · to '+esc(mName(m.owner)):'')+'</span><span></span></div>').join(''):
    '<p class="dim" style="padding:14px">'+(MAIL.busy?'Loading…':ps.some(c=>hasScope(c,MAILSC))?'No mail matches.':'No pilots with mail permission.')+'</p>';
  $('mOlder').hidden=!ps.some(c=>MAIL.box.get(c.id)?.more&&MAIL.box.get(c.id)?.list.length);
}
// EVE mail bodies are a small HTML dialect: keep the text, line breaks and web links only
function mailText(html){
  const t=String(html||'').replace(/<br\s*\/?>/gi,'\n').replace(/<\/p>/gi,'\n\n').replace(/<[^>]+>/g,'');
  const d=document.createElement('textarea');d.innerHTML=t;
  return esc(d.value).replace(/\b(https?:\/\/[^\s<]+)/g,'<a href="$1" data-ext="$1">$1</a>');
}
async function readMail(owner,id){
  const ch=PI.chars.find(c=>c.id===owner);const m=(MAIL.box.get(owner)?.list||[]).find(x=>x.mail_id===id);if(!ch||!m)return;
  MAIL.sel=m;renderMailList();
  const head='<div class="mh"><h2>'+esc(m.subject||'(no subject)')+'</h2><div class="dim" style="font-size:13px">From <b style="color:var(--ink)">'+esc(mName(m.from))+'</b> · '+new Date(m.timestamp).toLocaleString()+'<br>To '+esc((m.recipients||[]).map(r=>mName(r.recipient_id)).join(', ')||mName(owner))+' · in '+whoChip(mName(owner))+'</div></div>';
  if(!m.body){$('mRead').innerHTML=head+'<p class="dim">Loading…</p>';try{const full=await authGet(ch,'/characters/'+owner+'/mail/'+id);m.body=full.body||''}catch(e){$('mRead').innerHTML=head+'<p class="neg">Could not load this mail: '+esc(e.message)+'</p>';return}}
  if(MAIL.sel!==m)return;
  $('mRead').innerHTML=head+'<div class="mb">'+mailText(m.body)+'</div>';
}
function bindMail(){
  $('mLoad').onclick=()=>openMail(true);
  $('mWho').onchange=()=>{MAIL.sel=null;$('mRead').innerHTML='<p class="dim">Pick a mail to read it.</p>';openMail(false)};
  for(const id of ['mLabel','mUnread'])$(id).onchange=renderMailList;
  let qt;$('mQ').oninput=()=>{clearTimeout(qt);qt=setTimeout(renderMailList,200)};
  $('mList').addEventListener('click',e=>{const r=e.target.closest('[data-mail]');if(!r)return;const [o,i]=r.dataset.mail.split(':').map(Number);readMail(o,i)});
  $('mRead').addEventListener('click',e=>{const a=e.target.closest('[data-ext]');if(a){e.preventDefault();D.openExternal(a.dataset.ext)}});
  $('mOlder').onclick=async()=>{const b=$('mOlder');b.disabled=true;b.textContent='Loading…';
    await pool(mailPilots().filter(c=>hasScope(c,MAILSC)&&MAIL.box.get(c.id)?.more),2,async c=>{try{await mailFetch(c,true)}catch(e){log('warn','Older mail for '+c.name,e)}});
    b.disabled=false;b.textContent='Load older mail';renderMailList()};
}
