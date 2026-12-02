import {platePair} from './plate-snap.mjs';
export function clearanceIssue(units,previous=[],minimum=0){
 const old=new Map(previous.map(u=>[u.id,u]));
 for(let i=0;i<units.length;i++)for(let j=i+1;j<units.length;j++){
  const a=units[i],b=units[j];if((a.level||0)!==(b.level||0))continue;
  const f=platePair(a,b),prior=old.has(a.id)&&old.has(b.id)?platePair(old.get(a.id),old.get(b.id)):null;
  const cost=p=>p? p.overlap?minimum+(p.overlapDepth||.001):Math.max(0,minimum-p.distance):0;
  if(cost(f)>cost(prior)+1e-5)return `${a.id} og ${b.id}: ${f.overlap?'betongplatene overlapper':'fri avstand '+f.distance.toFixed(2)+' m er under valgt minsteavstand '+minimum+' m'}. Forrige plassering er beholdt.`;
 }return null;
}
// Expand only the automatic pattern, before local edits. Never move edited units behind the user's back.
export function spacePattern(units,minimum){
 if(units.length<2)return;const base=units.map(u=>({...u})),cx=base.reduce((n,u)=>n+u.x,0)/base.length,cy=base.reduce((n,u)=>n+u.y,0)/base.length;
 const at=k=>base.map(u=>({...u,x:cx+(u.x-cx)*k,y:cy+(u.y-cy)*k})),clear=k=>!clearanceIssue(at(k),[],minimum);
 if(clear(1))return;let lo=1,hi=1.25;while(hi<32&&!clear(hi))hi*=1.5;if(!clear(hi))return;
 for(let i=0;i<22;i++){const mid=(lo+hi)/2;if(clear(mid))hi=mid;else lo=mid;}const solved=at(hi+1e-6);units.forEach((u,i)=>{u.x=solved[i].x;u.y=solved[i].y;});
}
