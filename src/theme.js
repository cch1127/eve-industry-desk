// Applies the saved colour theme before anything else draws.
const THEMES=[['photon','EVE Photon'],['amarr','Amarr gold'],['caldari','Caldari steel'],['gallente','Gallente green'],['minmatar','Minmatar rust'],['trig','Triglavian red'],['classic','Classic (original)']];
function applyTheme(t){if(!THEMES.some(x=>x[0]===t))t='photon';document.documentElement.dataset.theme=t;try{localStorage.setItem('eidTheme',t)}catch{}}
applyTheme((()=>{try{return localStorage.getItem('eidTheme')}catch{return null}})()||'photon');
