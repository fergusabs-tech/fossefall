export const MAX_UNITS=283;
export function setCapacity(state,key,value,itPerUnit){
 if(!Number.isFinite(value)||!Number.isFinite(itPerUnit)||itPerUnit<=0)throw Error('Skriv et gyldig kapasitetstall.');
 const count=key==='count'?value:Math.ceil(value/itPerUnit-1e-10);
 if(!Number.isInteger(count)||count<1||count>MAX_UNITS||value<=0)throw Error('Velg 1–'+MAX_UNITS+' enheter, eller IT-effekt opptil '+(MAX_UNITS*itPerUnit).toLocaleString('nb-NO')+' MW.');
 state.count=count;state.targetMW=key==='count'?Math.round(count*itPerUnit*1e6)/1e6:value;
}
