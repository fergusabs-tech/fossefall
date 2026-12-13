import {icon} from './editor.mjs';
import {pairedEntrance} from './parking-edit.mjs';
const escapeHTML=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function parkingPanel(s,r,selection,mode,linked){
 const a=r.arrival,b=r.drift;
 const objects=[
  ...r.parking.banks.map(b=>({...b,key:'parking:'+b.id,label:b.id+(b.external?' · Inngangsparkering':' · Intern parkering')})).sort((u,v)=>Number(v.external)-Number(u.external)),
  ...(b?[{...b,key:'drift:D1',label:'D1 · Driftsbygg'}]:[]),
  ...(a?.placed?[{...a,key:'arrival:ADM',label:'Administrasjon og besøk'}]:[]),
  ...r.parking.gates.map(g=>({...g,key:'gate:'+g.id,label:'Port '+g.id}))
 ];
 const active=objects.find(o=>o.key===selection),q=active||objects[0];
 const editing=active&&['placement','rotation','object-select'].includes(mode);
 const issues=[...new Set([...(b?.issues||[]),...(a?.issues||[]),...r.parking.editErrors])];
 const first=objects.find(o=>o.key==='parking:'+a?.bankId)||objects.find(o=>o.key.startsWith('parking:'));
 const pair=q&&pairedEntrance(r,...q.key.split(':'));
 const control=(key,label,val)=>`<label>${label}<input id="parking-${key}" type="number" step="any" value="${val.toFixed(3)}"></label>`;
 return `<section class="entrance-edit" aria-label="Inngang og parkering">
 <h2>Driftsbygg · Setesdal</h2>
 <label class="check"><input id="drift-enabled" type="checkbox" ${b?'checked':''}>Eget teknisk driftsbygg</label>
 ${b?`<small>D1 · 34,5 × 13,2 m · høyde 7,9 m<br>Ca. 457 m² fotavtrykk · ${b.manual?'manuelt plassert':'automatisk plassert'}</small>
 <button id="pick-drift" class="wide" aria-pressed="${!!editing&&selection==='drift:D1'}">Flytt driftsbygg</button>`:''}
 <h2>Inngang og parkering</h2>
 <div class="entry-actions">
 <button id="pick-parking" data-target="${first?.key||''}" aria-pressed="${!!editing&&selection.startsWith('parking:')}" ${first?'':'disabled'}>Flytt parkering</button>
 <button id="pick-admin" aria-pressed="${!!editing&&selection==='arrival:ADM'}" ${a?.placed?'':'disabled'}>Flytt adminbygg</button>
 </div>
 ${q?`<label class="field">Velg bygg, parkeringsfelt eller port<select id="parking-selection">${objects.map(o=>`<option value="${o.key}" ${q.key===o.key?'selected':''}>${o.label}${o.manual?' · manuelt':''}</option>`).join('')}</select></label>
 ${pair?`<label class="check"><input id="arrival-linked" type="checkbox" ${linked?'checked':''}>Flytt adminbygg og ${a.bankId} samlet</label>`:''}
 ${editing?`<div class="entry-actions">
 <button id="parking-move" aria-pressed="${mode==='placement'}">${icon('move')}Flytt</button>
 <button id="parking-rotate" aria-pressed="${mode==='rotation'}">${icon('rotate')}Roter</button>
 </div><small>${mode==='rotation'?'Dra det oransje håndtaket eller klikk i ønsket retning.':'Dra det blå håndtaket eller klikk på ønsket plassering.'} Piltaster flytter ${mode==='rotation'?'15°':'50 cm'}. Hold Skift for ${mode==='rotation'?'1°':'10 cm'}.</small>
 <button id="parking-done" class="wide">Ferdig</button>`:''}
 <details><summary>Posisjon, vinkel og tilbakestilling</summary>
 <div class="entry-coords">${control('x','Øst (m)',q.x)}${control('y','Sør (m)',q.y)}${control('angle','Vinkel (°)',q.angle*180/Math.PI)}</div>
 <button id="parking-apply" class="wide primary">Bruk plassering</button>
 <button id="parking-reset" class="wide">Tilbakestill valgt</button>
 <button id="parking-reset-all" class="wide">Tilbakestill alle bygg, parkering og port</button>
 <small>Manuelle plasseringer følger tomtekoordinatene. Porten følger sikringslinjen. Konflikter vises mens du arbeider.</small>
 </details>`:'<small>Ingen felt funnet. Sjekk sikring og plass ved inngangen.</small>'}
 ${!a?.placed?`<small>${escapeHTML(a?.reason||'Mangler plass til administrasjonsbygget.')}</small>`:''}
 ${issues.length?`<div class="status-bad" role="status">${issues.map(escapeHTML).join('<br>')}</div>`:''}
 </section>`;
}
