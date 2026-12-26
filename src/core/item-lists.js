// Reading item lists pasted from EVE.

/* ---------- shared: item lists pasted from EVE ---------- */
function nameToId(n){if(!lowerNames){lowerNames=new Map();for(const [k,id] of S.byName)lowerNames.set(k.toLowerCase(),id)}return lowerNames.get(String(n).trim().toLowerCase())}
function parseItems(text){
  const items=new Map(),unknown=[];
  for(const raw of text.split(/\r?\n/)){const line=raw.trim();if(!line)continue;let name,qty;const tab=line.split('\t');
    if(tab.length>1){name=tab[0].trim();qty=parseInt(tab[1].replace(/[^\d]/g,''))||1}
    else{ // "name qty" or "name x qty"; the name itself may end in a number (e.g. Navy Cap Booster 3200)
      const m=/^(.*\S)\s+(?:[x×]\s*)?(\d[\d,.]*)$/i.exec(line);
      if(nameToId(line)){name=line;qty=1}
      else if(m&&nameToId(m[1].replace(/\s+[x×]$/i,''))){name=m[1].replace(/\s+[x×]$/i,'').trim();qty=parseInt(m[2].replace(/[^\d]/g,''))||1}
      else{name=line;qty=1}}
    const id=nameToId(name);if(id)items.set(id,(items.get(id)||0)+qty);else unknown.push(name)}
  return{items,unknown};
}
