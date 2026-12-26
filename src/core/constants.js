// Trade hubs, shared settings and the app state object.

const HUBS=[
  {k:'jita',n:'Jita 4-4',st:60003760,reg:10000002},
  {k:'amarr',n:'Amarr VIII',st:60008494,reg:10000043},
  {k:'dodixie',n:'Dodixie IX',st:60011866,reg:10000032},
  {k:'rens',n:'Rens VI',st:60004588,reg:10000030},
  {k:'hek',n:'Hek VIII',st:60005686,reg:10000042}];
const STRUCTS={station:{n:'NPC station',me:0,te:0,cost:0,mf:1,rx:0},raitaru:{n:'Raitaru',me:1,te:15,cost:3,mf:1,rx:0},azbel:{n:'Azbel',me:1,te:20,cost:4,mf:1,rx:0},sotiyo:{n:'Sotiyo',me:1,te:30,cost:5,mf:1,rx:0},citadel:{n:'Astrahus / Fortizar / Keepstar',me:0,te:0,cost:0,mf:1,rx:0},athanor:{n:'Athanor (reactions)',me:0,te:0,cost:0,mf:0,rx:1},tatara:{n:'Tatara (reactions)',me:0,te:25,cost:0,mf:0,rx:1}};
const IMPLANTS=[[0,'None'],[1,"Beancounter BX-801 (1%)"],[2,"Beancounter BX-802 (2%)"],[4,"Beancounter BX-804 (4%)"]];
const SKILL_CORE=new Set([3380,3388,45746]);
const SDE_INDEX='https://sde.evetech.net/tranquility/latest/';
const SDE_CACHE='sde-v3.json';
const UA='EVE-Industry-Desk/1.0 (Claude artifact desktop app)';
const SCC=4;
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>n==null||!isFinite(n)?'—':Math.round(n).toLocaleString('en-US');
const fmt2=n=>n==null||!isFinite(n)?'—':n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const short=n=>{if(n==null||!isFinite(n))return'—';const a=Math.abs(n),s=n<0?'-':'';return a>=1e9?s+(a/1e9).toFixed(2)+'b':a>=1e6?s+(a/1e6).toFixed(2)+'m':a>=1e3?s+(a/1e3).toFixed(1)+'k':s+a.toFixed(0)};
const dur=sec=>{sec=Math.round(sec);const d=Math.floor(sec/86400),h=Math.floor(sec%86400/3600),m=Math.floor(sec%3600/60);return (d?d+'d ':'')+h+'h '+m+'m'};
const status=t=>{$('status').textContent=t;if(t)log('info',t)};

let D,HOME='',DIR='',sep='/';
const S={products:new Map(),mats:new Map(),times:new Map(),names:{},systems:[],sysByName:new Map(),adj:new Map(),ci:new Map(),prices:new Map(),settings:{saved:[],form:{}}};
let cur=null; // {pid}
let curPrices=null;
