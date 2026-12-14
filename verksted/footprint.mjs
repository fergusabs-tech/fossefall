// Foundations are concept geometry. OEM envelope remains a separate reference.
export function moduleBounds(modules,margin=.5){
 const points=modules.flatMap(m=>[-1,1].flatMap(x=>[-1,1].map(y=>({x:m.x+x*m.w/2*Math.cos(m.angle||0)-y*m.d/2*Math.sin(m.angle||0),y:m.y+x*m.w/2*Math.sin(m.angle||0)+y*m.d/2*Math.cos(m.angle||0)}))));
 const xs=points.map(p=>p.x),ys=points.map(p=>p.y),minX=Math.min(...xs)-margin,maxX=Math.max(...xs)+margin,minY=Math.min(...ys)-margin,maxY=Math.max(...ys)+margin;
 return {x:(minX+maxX)/2,y:(minY+maxY)/2,w:maxX-minX,d:maxY-minY};
}
export function padBox(u){const p=u.pad;if(!p)return {...u};const a=u.angle||0;const {pad,envelopeW,envelopeD,...rest}=u;return {...rest,x:u.x+p.x*Math.cos(a)-p.y*Math.sin(a),y:u.y+p.x*Math.sin(a)+p.y*Math.cos(a),w:p.w,d:p.d};}
// Existing consumers request nominal w/d (+ a clearance). Resolve that request
// against the individual module envelope. +1 is the 0.5 m foundation rim.
export function resolveRect(u,w,d){if(!u.pad)return {pose:u,w,d};return {pose:padBox(u),w:u.pad.w-1+w-u.envelopeW,d:u.pad.d-1+d-u.envelopeD};}
