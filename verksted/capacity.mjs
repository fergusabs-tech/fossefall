export const MAX_UNITS=283;
export function capacityPlan(key,raw,itPerUnit){
 const input=String(raw).trim().replace(',','.');
 if(!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(input)||!Number.isFinite(itPerUnit)||itPerUnit<=0)throw Error('Skriv et positivt tall. Du kan bruke komma eller punktum.');
 const value=Number(input);
 if(!Number.isFinite(value)||value<=0||key==='targetMW'&&value<.000001)throw Error('Velg en effekt eller et antall større enn null.');
 if(key==='count'&&(!Number.isInteger(value)||value>MAX_UNITS))throw Error('Velg 1–'+MAX_UNITS+' hele enheter.');
 if(key==='targetMW'&&value>24000)throw Error('Ønsket effekt kan være opptil 24 000 MW.');
 const count=key==='count'?value:Math.ceil(value/itPerUnit-1e-10);
 const installed=Math.round(count*itPerUnit*1e6)/1e6;
 return {count,installed,targetMW:key==='count'?installed:value};
}
export function setCapacity(state,key,value,itPerUnit){
 const p=capacityPlan(key,value,itPerUnit);
 if(p.count>MAX_UNITS)throw Error('Behovet krever '+p.count+' enheter. Modellen kan vise opptil '+MAX_UNITS+'.');
 state.count=p.count;state.targetMW=p.targetMW;
}
