export class History{
 constructor(value,limit=40){this.limit=limit;this.reset(value);}
 reset(value){this.items=[JSON.stringify(value)];this.index=0;}
 record(value){const text=JSON.stringify(value);if(text===this.items[this.index])return;this.items.splice(this.index+1);this.items.push(text);if(this.items.length>this.limit)this.items.shift();this.index=this.items.length-1;}
 get canUndo(){return this.index>0;} get canRedo(){return this.index<this.items.length-1;}
 undo(){if(!this.canUndo)return null;return JSON.parse(this.items[--this.index]);}
 redo(){if(!this.canRedo)return null;return JSON.parse(this.items[++this.index]);}
}
export function snapPoint(p,targets=[],{grid=.5,tolerance=.65,enabled=true}={}){if(!enabled)return {...p};const q={};for(const axis of ['x','y']){const candidate=targets.map(t=>t[axis]).filter(Number.isFinite).sort((a,b)=>Math.abs(a-p[axis])-Math.abs(b-p[axis]))[0];q[axis]=candidate!=null&&Math.abs(candidate-p[axis])<=tolerance?candidate:Math.round(p[axis]/grid)*grid;}return q;}
export const snapAngle=(degrees,enabled=true)=>enabled?Math.round(degrees/15)*15:degrees;
export const measurePath=points=>points.reduce((total,p,i)=>total+(i?Math.hypot(p.x-points[i-1].x,p.y-points[i-1].y):0),0);
export function moduleSnap(p,m,siblings,enabled=true){
 const extent=q=>({x:Math.abs(Math.cos(q.angle))*q.w/2+Math.abs(Math.sin(q.angle))*q.d/2,y:Math.abs(Math.sin(q.angle))*q.w/2+Math.abs(Math.cos(q.angle))*q.d/2}),size=extent(m),targets=[];
 for(const q of siblings){const e=extent(q);targets.push(q);for(const side of [-1,1])for(const edge of [-1,1])targets.push({x:q.x+side*e.x+edge*size.x,y:q.y+side*e.y+edge*size.y});}
 return snapPoint(p,targets,{enabled});
}
