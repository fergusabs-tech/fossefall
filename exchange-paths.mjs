// Utbyttingsspor: sporingskurver for vogntog med 45 fots containerchassis, fra veien og inn til enden av hver
// container (GPU og kraft). Kurvene planlegges som korteste bue–rett–bue-bane (Dubins, valgt radius) som går
// tangentielt inn i veien, og simuleres så med trekkvogn + semitrailer. Alle sporene tegnes som én flate,
// så overlappende grener ikke flimrer mot hverandre.
import * as THREE from 'three';
import {roadWorkingValues} from './vehicle-profiles.mjs';
import {rect,ringsIntersect} from './spatial.mjs';
import {samplePath} from './geo.mjs';

export const VEH={wb:3.8,fo:1.45,ro:0.9,w:2.55,kp:0.5,lt:8.3,tfo:1.6,tlen:13.9};
const TAU=Math.PI*2,mod=a=>((a%TAU)+TAU)%TAU;

export function simTruck(x,y,th,cmds,step=.5){let psi=th;const P=[{x,y,th,psi}],e=VEH.kp,Lt=VEH.lt;
 for(const c of cmds){const rv=c[0]==='S'?c[1]<0:false,curv=c[0]==='S'?0:Math.sign(c[2])/c[1],len=c[0]==='S'?Math.abs(c[1]):c[1]*Math.abs(c[2]);if(len<1e-6)continue;const n=Math.max(1,Math.ceil(len/step)),ds=(rv?-1:1)*len/n;
  for(let i=0;i<n;i++){const dth=curv*ds;psi+=(Math.sin(th-psi)*ds+e*Math.cos(th-psi)*dth)/Lt;x+=Math.cos(th+dth/2)*ds;y+=Math.sin(th+dth/2)*ds;th+=dth;P.push({x,y,th,psi});}}
 return P;}

export function truckCorners(p){const c=Math.cos(p.th),s=Math.sin(p.th),w=VEH.w/2,kx=p.x+c*VEH.kp,ky=p.y+s*VEH.kp,c2=Math.cos(p.psi),s2=Math.sin(p.psi);
 const rect=(ox,oy,cc,ss,f,b)=>[[f,w],[f,-w],[-b,-w],[-b,w]].map(([a,d])=>[ox+cc*a-ss*d,oy+ss*a+cc*d]);
 return [rect(p.x,p.y,c,s,VEH.wb+VEH.fo,VEH.ro),rect(kx,ky,c2,s2,VEH.tfo,VEH.tlen-VEH.tfo)];}

// Korteste CSC-bane mellom to poser (x, y, retning). Returnerer kommandoer for simTruck og lengde.
export function dubins(a,b,r){const L=(p,s)=>({x:p.x-s*r*Math.sin(p.th),y:p.y+s*r*Math.cos(p.th)});let best=null;
 for(const [t0,t1] of [[1,1],[-1,-1],[1,-1],[-1,1]]){const c0=L(a,t0),c1=L(b,t1),dx=c1.x-c0.x,dy=c1.y-c0.y,d=Math.hypot(dx,dy),psi=Math.atan2(dy,dx);let th,S;
  if(t0===t1){th=psi;S=d;}else{if(d<2*r)continue;S=Math.sqrt(d*d-4*r*r);th=psi+t0*Math.atan2(2*r,S);}
  const a1=t0>0?mod(th-a.th):mod(a.th-th),a2=t1>0?mod(b.th-th):mod(th-b.th),len=r*(a1+a2)+S;
  if(!best||len<best.len)best={len,cmds:[['A',r,t0*a1],['S',S],['A',r,t1*a2]]};}
 return best;}

function pointAt(cmds,start,dist){let {x,y,th}=start;for(const c of cmds){const len=c[0]==='S'?c[1]:c[1]*Math.abs(c[2]);if(dist<=len){if(c[0]==='S')return {x:x+Math.cos(th)*dist,y:y+Math.sin(th)*dist};const k=Math.sign(c[2])/c[1],t2=th+k*dist;return {x:x+(Math.sin(t2)-Math.sin(th))/k,y:y-(Math.cos(t2)-Math.cos(th))/k};}
  if(c[0]==='S'){x+=Math.cos(th)*len;y+=Math.sin(th)*len;}else{const k=Math.sign(c[2])/c[1],t2=th+c[2];x+=(Math.sin(t2)-Math.sin(th))/k;y-=(Math.cos(t2)-Math.cos(th))/k;th=t2;}dist-=len;}return {x,y};}

const inRect=(p,u,hw,hd)=>{const c=Math.cos(u.angle),s=Math.sin(u.angle),dx=p.x-u.x,dy=p.y-u.y,lx=dx*c+dy*s,ly=-dx*s+dy*c;return Math.abs(lx-(u.pad?.x||0))<hw&&Math.abs(ly-(u.pad?.y||0))<hd;};

// Containerender (45 fot) i verdenskoordinater, med retning ut fra enheten.
export function containerEnds(result){const out=[];result.units.forEach((u,ui)=>{const ms=result.components?.[ui]||[],c=Math.cos(u.angle),s=Math.sin(u.angle),W=(x,y)=>({x:u.x+x*c-y*s,y:u.y+x*s+y*c});
 for(const m of ms){if(!/^(C|P)\d*$/.test(m.id)||Math.abs(m.w-13.72)>.3)continue;const ma=m.angle||0,ex=m.x-Math.cos(ma)*m.w/2,ey=m.y-Math.sin(ma)*m.w/2,E=W(ex,ey),th=u.angle+ma+Math.PI;out.push({unit:u,id:u.id+'·'+m.id,gpu:m.id.startsWith('C'),x:E.x,y:E.y,th});}});return out;}

// Planlegg ett spor per containerende inn til nærmeste veiflate (hovedsløyfe og adkomstvei).
export function exchangePaths(result,s,{radius=s.closeRoad===false?13:Math.max(13,s.turnRadius||15,s.vehicle?roadWorkingValues(s.vehicle,s.turnRadius).radius:15)}={}){const ends=containerEnds(result);if(!ends.length)return [];
 const roadPts=[];for(const r of [result.road,...(result.siteAccess?.routes||[])]){if(!r||r.length<2)continue;const p=samplePath(r,3);for(let i=0;i<p.length;i++){const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],t=Math.atan2(b.y-a.y,b.x-a.x);roadPts.push({x:p[i].x,y:p[i].y,t});}}
 const fence=result.logistics?.security?.length>3?result.logistics.security:null,inside=p=>{let c=false;for(let i=0,j=fence.length-1;i<fence.length;j=i++){const a=fence[i],b=fence[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)c=!c;}return c;};
 const pads=result.units.map(u=>({u,hw:(u.pad?.w||result.w||40)/2+1,hd:(u.pad?.d||result.d||14)/2+1}));
 const obstacles=[
  ...(result.drift?[{ring:result.drift.polygon}]:[]),
  ...result.units.map(u=>({u,ring:rect(u,result.w+1,result.d+1)})),
  ...(result.generators||[]).map(g=>({ring:rect(g,10,3)}))
 ];
 // Check both bodies at the actual simulation step, including trailer swing.
 function blocked(poses,own){
  for(const p of poses)for(const body of truckCorners(p)){
   const ring=body.map(([x,y])=>({x,y}));
   if(fence&&ring.some(q=>!inside(q)))return true;
   if(obstacles.some(o=>o.u!==own&&ringsIntersect(ring,o.ring)))return true;
  }
  return false;
 }
 const paths=[];
 for(const e of ends){const dir={x:Math.cos(e.th),y:Math.sin(e.th)},rear=12.6,pre=2,start={x:e.x+dir.x*(rear+pre),y:e.y+dir.y*(rear+pre),th:e.th};let best=null;const candidates=[];
  for(const q of roadPts){const dq=Math.hypot(q.x-start.x,q.y-start.y);if(dq>140||dq<6)continue;
   for(const th of [q.t,q.t+Math.PI]){const D=dubins(start,{x:q.x,y:q.y,th},radius);if(!D)continue;let cost=D.len;
    // kollisjon mot bunnplater (egen enhet ignoreres de første metrene der vogntoget står i containerens løp)
    let hit=false,out=0;for(let d=2;d<D.len;d+=3){const p=pointAt(D.cmds,start,d);if(!hit&&pads.some(P=>(P.u!==e.unit||d>10)&&inRect(p,P.u,P.hw,P.hd))){cost+=400;hit=true;}if(fence&&!inside(p))out++;}cost+=out*25;
    candidates.push({cost,D,hit,out});}}
  candidates.sort((a,b)=>a.cost-b.cost);
  const x0=e.x+dir.x*rear,y0=e.y+dir.y*rear;
  for(const candidate of candidates){const poses=simTruck(x0,y0,e.th,[['S',pre],...candidate.D.cmds]);const conflict=candidate.hit||candidate.out>0||blocked(poses,e.unit);const trial={...candidate,poses,conflict};if(!best)best=trial;if(!conflict){best=trial;break;}}
  if(!best){paths.push({id:e.id,gpu:e.gpu,poses:[],length:null,conflict:true,missing:true,reason:'Ingen egnet tilkobling til vei',target:{x:e.x,y:e.y}});continue;}paths.push({id:e.id,gpu:e.gpu,poses:best.poses,length:pre+best.D.len,conflict:best.conflict,missing:false,radius,reason:best.conflict?'Ingen konfliktfri kandidat funnet':null});}
 return paths;}

// Én drapert flate for alle sporene: feid areal (vogntog + trailer) i veifarge, kant og senterlinje.
export function exchangeMesh(paths,z,{color='#929fa3',edge='#5f6b70',lift=.2}={}){paths=paths.filter(p=>p.poses.length>1);if(!paths.length)return null;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;const fps=paths.map(p=>p.poses.map(truckCorners));
 for(const f of fps)for(const pr of f)for(const r of pr)for(const q of r){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1]);}
 x0-=1;y0-=1;x1+=1;y1+=1;const ppm=Math.min(6,2048/Math.max(x1-x0,y1-y0)),W=Math.max(2,Math.ceil((x1-x0)*ppm)),H=Math.max(2,Math.ceil((y1-y0)*ppm));
 if(typeof document==='undefined')return null;
 const A=document.createElement('canvas');A.width=W;A.height=H;const a=A.getContext('2d');a.fillStyle='#000';
 const poly=(g,pts)=>{g.beginPath();pts.forEach(([x,y],i)=>{const px=(x-x0)*ppm,py=(y-y0)*ppm;i?g.lineTo(px,py):g.moveTo(px,py);});g.closePath();};
 fps.forEach((f,k)=>{if(paths[k].conflict)return;for(const pr of f)for(const r of pr){poly(a,r);a.fill();}});a.fillStyle='#f00';fps.forEach((f,k)=>{if(!paths[k].conflict)return;for(const pr of f)for(const r of pr){poly(a,r);a.fill();}});
 const src=a.getImageData(0,0,W,H).data,C=document.createElement('canvas');C.width=W;C.height=H;const g=C.getContext('2d'),img=g.createImageData(W,H),d=img.data,hx=h=>{const n=parseInt(h.slice(1),16);return {r:(n>>16&255)/255,g:(n>>8&255)/255,b:(n&255)/255};},fc=hx(color),ec=hx(edge),rc=hx('#d9534f'),k=Math.max(1,Math.round(ppm*.25));
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;if(src[i+3]<128)continue;const o=v=>src[v+3]<128;const ed=x<k||y<k||x>=W-k||y>=H-k||o(i-4*k)||o(i+4*k)||o(i-4*k*W)||o(i+4*k*W),c=ed?ec:src[i]>128?rc:fc;d[i]=c.r*255;d[i+1]=c.g*255;d[i+2]=c.b*255;d[i+3]=255;}
 g.putImageData(img,0,0);g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=Math.max(1,ppm*.15);g.setLineDash([ppm*1.5,ppm*1.5]);
 for(const p of paths){g.beginPath();p.poses.forEach((q,i)=>{const px=(q.x-x0)*ppm,py=(q.y-y0)*ppm;i?g.lineTo(px,py):g.moveTo(px,py);});g.stroke();}
 const tex=new THREE.CanvasTexture(C);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;tex.flipY=false;
 const sx=Math.max(2,Math.ceil((x1-x0)/2)),sy=Math.max(2,Math.ceil((y1-y0)/2)),pos=[],uv=[],idx=[];
 for(let j=0;j<=sy;j++)for(let i=0;i<=sx;i++){const x=x0+(x1-x0)*i/sx,y=y0+(y1-y0)*j/sy,h=z({x,y});pos.push(x,(h??0)+lift,y);uv.push(i/sx,j/sy);}
 for(let j=0;j<sy;j++)for(let i=0;i<sx;i++){const q=j*(sx+1)+i;idx.push(q,q+sx+1,q+1,q+1,q+sx+1,q+sx+2);}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);
 const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.5,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-24}));m.renderOrder=3;m.name='Utbyttingsspor_vogntog_45fot';return m;}
