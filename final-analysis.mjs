import {fetchContext} from './context.mjs';
import {fetchPlaceProfile} from './place-profile.mjs';
import {fetchHazards} from './hazards.mjs';
export async function collectFinalSources(site,radius,extent,signal,api={context:fetchContext,profile:fetchPlaceProfile,hazards:fetchHazards}){
 const data={},issues=[];
 const contextJob=(async()=>{try{data.context=await api.context(site.origin,radius,signal);}catch(e){if(signal?.aborted)throw e;issues.push('Stedskart: '+e.message);}
 try{const locality=data.context?.rows?.find(r=>r.category==='settlement')?.name;data.profile=await api.profile(site.origin,signal,locality);}catch(e){if(signal?.aborted)throw e;issues.push('Stedsprofil / SSB: '+e.message);}})();
 const hazardJob=(async()=>{try{data.hazards=await api.hazards(site,extent,signal);}catch(e){if(signal?.aborted)throw e;issues.push('NVE: '+e.message);}})();
 await Promise.allSettled([contextJob,hazardJob]);if(signal?.aborted)throw signal.reason;
 for(const [label,source] of [['Stedsprofil',data.profile],['SSB befolkning',data.profile?.population],['SSB arbeidsplasser',data.profile?.jobs],['Wikipedia',data.profile?.wiki]])if(source&&['error','partial','empty'].includes(source.status))issues.push(label+': '+source.status);
 const sources=[...(data.context?.sources||[]),...(data.hazards?.sources||[])];for(const source of sources)if(['error','partial'].includes(source.status))issues.push((source.name||source.label||source.id)+': '+source.status);
 return {...data,issues,at:new Date().toISOString()};
}
