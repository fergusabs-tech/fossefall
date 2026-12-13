const essential={
0:'#site-search,#site-status,.search-results,#cancel-fetch',
1:'.staff-controls,[data-key="targetMW"],[data-key="count"],.fact,.note',
2:'#unit-scope,#module-id,[data-key="innerPattern"],#edit-module-move,#edit-module-rotate,#module-align,#module-turn-left,#module-turn-right,#module-stack,#module-ground,#module-reference',
3:'.road-overview,.entrance-edit,.road-fit,#contour-guide,#draw-guide,#compare,#vehicle-profile,[data-key="pattern"],[data-key="gap"],#pad-terrain-fit,[data-key="foundation"],#terrain-meet,#optimize',
5:'.road-overview,.entrance-edit,.arrival,.road-fit,#auto-road,#auto-road-status,#exchange-paths,#exchange-status,[data-key="roadStandard"],#road-standard-fact,[data-key="maxGrade"],[data-key="crossFall"],#vehicle-profile,#site-access-status,#parking-selection,#parking-move,#parking-rotate,#drive-route,#run-drive,#adapt-drive,#draw-drive,#drive-job-status',
6:'#integrate,#project-import,.fact',
7:'[data-check="architecture"],[data-layer="architecture"],#integrate,#to-analysis',
8:'#report-export,#export-assessment,#analysis-map,#final-analysis-status',
9:'[data-key="noiseSource"],[data-armada="coolerLw"],#generator-selection,#place-generator,#optimize-generator,#noise-comparison',
10:'#armada-lock,[data-armada="nIT"],[data-armada="nPW"],[data-armada="nCO"],[data-armada="nDC"],[data-armada="cGap"],[data-armada="found"],[data-armada="platH"],.fact,.tool-help'
};
const titles={0:'Finn et sted.',1:'Ønsket effekt.',2:'Komponer enheten.',3:'Organiser anlegget.',5:'Adkomst og kjøring.',6:'Lås arbeidsvarianten.',7:'Bygg arkitekturen.',8:'Samlet analyse.',9:'Trær og støy.',10:'Datasenter i skala 1:1.'};
export function simplifyPanel(root,step,{title='',icon,open=false,siteLabel='',spacing=null,stacked=false}={}){
 const nodes=[...root.children],basic=document.createElement('section'),advanced=document.createElement('dialog');basic.className='basic-panel';advanced.id='settings-dialog';advanced.className='settings-drawer';advanced.setAttribute('aria-labelledby','settings-title');
 const head=document.createElement('div');head.className='settings-heading';head.innerHTML='<h2 id="settings-title">Avanserte innstillinger · '+title+'</h2><button type="button" id="close-settings" aria-label="Lukk innstillinger">'+icon('close')+'</button>';advanced.append(head);
 const content=document.createElement('div');content.className='settings-content';advanced.append(content);basic.innerHTML='<h1>'+titles[step]+'</h1>';
 let tabs=null;for(const node of nodes){if(node.matches('h1,.eyebrow'))continue;if(node.matches('.subtabs')){tabs=node;continue;}const rule=essential[step]||'nosuchtag';if(node.matches(rule)||node.querySelector(rule))basic.append(node);else content.append(node);}
 const hint=document.createElement('p');hint.className='basic-hint';
 hint.textContent=step===0?(siteLabel||'Kart, terreng, bygg og trær hentes automatisk når du velger tomt.'):step===2?'Velg modul. Innrett, roter eller stable med knappene.':step===3?(spacing==null?'Velg flere enheter for avstandsmål.':'Nærmeste bunnplater: '+spacing.toFixed(1)+' m. Produsentens minsteavstand er uavklart.'):step===9?'Høyttaleren slår støykartet av/på. Trær følger kartgrunnlaget automatisk.':step===8?'Rapportene og kildene samles automatisk her.':step===10?'Sett sammen én enhet. Alle enheter i Strukturer følger, og støykartet bruker tørrkjølerne.':step===1?'Antall enheter regnes ut fra sammensetningen i Datasenter 1:1.':'Detaljer finner du under tannhjulet.';
 if(tabs)basic.prepend(tabs);basic.append(hint);if(stacked&&(step===2||step===3)){const note=document.createElement('p');note.className='note amber';note.textContent='Stabling: skisse, ikke leverandørbekreftet. Kan ikke låses som avklart løsning.';basic.append(note);}
 root.replaceChildren(basic,advanced);if(open)advanced.showModal();return advanced;
}
