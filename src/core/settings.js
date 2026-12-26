// Loading and saving settings.json.

/* ---------- settings ---------- */
const FORM=['runs','me','te','sys','struct','rigme','rigte','ftax','ind','adv','rea','scil','impl','buymode','sellmode','broker','stax'];
const getForm=()=>Object.fromEntries(FORM.map(k=>[k,$(k).value]));
function applyForm(f){for(const k of FORM)if(f&&f[k]!=null)$(k).value=f[k]}
let saveT;function saveSettings(){clearTimeout(saveT);saveT=setTimeout(()=>{S.settings.form=getForm();S.settings.last=cur&&cur.pid;writeJ('settings.json',S.settings)},400)}
function renderSaved(){
  const s=S.settings.saved;
  $('saved').innerHTML=s.length?s.map((j,i)=>'<button data-i="'+i+'">'+esc(S.names[j.pid]||'?')+'<span>'+esc(j.form.runs)+'× · '+esc(j.form.sys)+' <i data-del="'+i+'" title="Remove" style="font-style:normal;margin-left:6px">✕</i></span></button>').join(''):'<p class="dim" style="font-size:13px">Save a job to keep it here.</p>';
}
