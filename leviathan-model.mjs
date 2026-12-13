// GENERERT av mvbuild/make_unitlib.py fra Datasenter 1:1 (Armada Leviathan). Ikke rediger for hånd.
import * as THREE from 'three';
const V3=THREE.Vector3,labelsEl=document.createElement('div'),anchors=[],reduce=true;
let cur=null,focused=null,showCh=true,showDims=false,showSat=false,showMap=false,showInside=false,cutOn=false,explode=0,openDoors=false;
let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
function cv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')];}
function tx(c,rep){const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;}return t;}
function doorTex(){const [c,g]=cv(192,640);g.fillStyle='#202325';g.fillRect(0,0,192,640);g.fillStyle='#2c3033';g.fillRect(0,0,192,16);g.fillRect(0,616,192,24);g.fillRect(0,0,10,640);g.fillRect(182,0,10,640);
  g.fillStyle='#0f1112';for(let y=26;y<606;y+=6)for(let x=18;x<176;x+=6)g.fillRect(x,y,3,3);g.fillStyle='#5a5f62';g.fillRect(160,270,6,70);return tx(c);}
function rearTex(){const [c,g]=cv(192,640),[e,ge]=cv(192,640);g.fillStyle='#141618';g.fillRect(0,0,192,640);ge.fillStyle='#000';ge.fillRect(0,0,192,640);
  let y=18;while(y<610){const u=[10,10,10,20,20,30][Math.floor(rnd()*6)];if(rnd()<0.85){g.fillStyle=rnd()<0.5?'#2a2e31':'#33373a';g.fillRect(12,y,168,u-2);
    g.fillStyle='#1c1f21';for(let x=20;x<120;x+=8)g.fillRect(x,y+2,4,u-6);const cols=['#3ee08f','#3ee08f','#4aa3ff','#ffb547'];
    for(let k=0;k<3;k++){ge.fillStyle=cols[Math.floor(rnd()*4)];ge.fillRect(140+k*10,y+3,4,3);}}y+=u;}return [tx(c),tx(e)];}
function corrTex(){const [c,g]=cv(128,128);for(let x=0;x<128;x++){const v=Math.round(212+34*Math.sin(x/128*Math.PI*4));g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x,0,1,128);}return tx(c,true);}
function fanTex(){const [c,g]=cv(256,256);g.fillStyle='#24272a';g.fillRect(0,0,256,256);g.fillStyle='#16181a';g.beginPath();g.arc(128,128,112,0,7);g.fill();
  g.strokeStyle='#4a4f53';g.lineWidth=3;for(let r=24;r<112;r+=14){g.beginPath();g.arc(128,128,r,0,7);g.stroke();}
  for(let a=0;a<8;a++){g.beginPath();g.moveTo(128,128);g.lineTo(128+110*Math.cos(a*Math.PI/4),128+110*Math.sin(a*Math.PI/4));g.stroke();}
  g.fillStyle='#3a3f43';g.beginPath();g.arc(128,128,20,0,7);g.fill();return tx(c,true);}

function panelTex(){const [c,g]=cv(128,512);g.fillStyle='#d5d9d6';g.fillRect(0,0,128,512);g.strokeStyle='#9aa09c';g.lineWidth=3;g.strokeRect(4,4,120,504);
  for(const y of[150,330]){g.beginPath();g.moveTo(4,y);g.lineTo(124,y);g.stroke();}
  g.fillStyle='#2a2e31';g.fillRect(30,40,68,40);g.fillStyle='#3ee08f';g.fillRect(36,48,30,8);g.fillStyle='#55595c';for(const y of[230,420])g.fillRect(104,y,8,46);
  [['#3ee08f',30],['#e0413e',50],['#ffb547',70]].forEach(([col,x])=>{g.fillStyle=col;g.beginPath();g.arc(x,108,6,0,7);g.fill();});return tx(c);}
function upsTex(){const [c,g]=cv(128,512);g.fillStyle='#2b2f33';g.fillRect(0,0,128,512);g.fillStyle='#1b1e21';for(let y=200;y<500;y+=8)g.fillRect(14,y,100,4);
  g.fillStyle='#0d1f2a';g.fillRect(24,50,80,56);g.fillStyle='#4aa3ff';g.fillRect(30,58,50,6);g.fillRect(30,72,36,6);g.fillStyle='#3ee08f';g.fillRect(30,86,20,6);return tx(c);}
function batTex(){const [c,g]=cv(256,512);g.fillStyle='#1d2023';g.fillRect(0,0,256,512);
  for(let r=0;r<6;r++)for(let k=0;k<4;k++){const x=10+k*61,y=12+r*82;g.fillStyle='#3a3f44';g.fillRect(x,y,55,70);g.fillStyle='#c33a2f';g.fillRect(x+8,y+4,8,6);g.fillStyle='#111';g.fillRect(x+38,y+4,8,6);}return tx(c);}
function hxTex(){const [c,g]=cv(256,64);for(let x=0;x<256;x+=4){g.fillStyle=x%8?'#9aa3a8':'#7d868b';g.fillRect(x,0,4,64);}return tx(c);}
const std=(color,metalness=.4,roughness=.5,extra={})=>new THREE.MeshStandardMaterial({color,metalness,roughness,...extra});
const corr=corrTex(), fan=fanTex();
const M={
  frame:std(0x2b2e31,.6,.42), rackSide:std(0x1a1c1e,.3,.6), rackTop:std(0x24272a,.3,.55),
  tray:std(0xb9bec2,.85,.32), bus:std(0x8e9398,.7,.38), box:std(0x16181a,.3,.5),
  red:std(0xc33a2f,.3,.45), blue:std(0x2f6fd0,.3,.45), yellow:std(0xd5ad33,.2,.5), grey:std(0x6d7276,.5,.45), black:std(0x0f1011,.2,.7),
  led:new THREE.MeshBasicMaterial({color:0x3ee08f}),
  glass:new THREE.MeshPhysicalMaterial({color:0xd6ecf3,roughness:.06,metalness:0,transparent:true,opacity:.17,side:THREE.DoubleSide,depthWrite:false,envMapIntensity:1.3}),
  doorGlass:new THREE.MeshPhysicalMaterial({color:0x1e272b,roughness:.1,metalness:.1,transparent:true,opacity:.5,side:THREE.DoubleSide,depthWrite:false}),
  skin:new THREE.MeshStandardMaterial({color:0xdfe3df,metalness:0,roughness:.8,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false}),
  roof:new THREE.MeshStandardMaterial({color:0xdfe3df,metalness:0,roughness:.8,transparent:true,opacity:.12,side:THREE.DoubleSide,depthWrite:false}),
  slab:std(0xc9cdc9,0,.9), person:std(0xd9dcd8,0,.7),
  it:std(0x30353a,.45,.55,{map:corr}), power:std(0xa39b8c,.4,.55,{map:corr}), cool:std(0xb7c6cf,.4,.5,{map:corr}),
  gen:std(0x566049,.4,.55,{map:corr}), up:std(0x5b6168,.45,.55,{map:corr}),
  coolFlat:std(0xb7c6cf,.4,.5), fanTop:std(0xffffff,.3,.6,{map:fan}), louver:std(0x3b3f43,.5,.5),
  front:std(0xffffff,.35,.55,{map:doorTex()})
};
Object.assign(M,{floor:std(0x3a3e41,.2,.8),lamp:new THREE.MeshBasicMaterial({color:0xf4f7f5}),trafo:std(0x59646b,.5,.45),olive:std(0x5d6650,.4,.5),hx:std(0xffffff,.6,.4,{map:hxTex()}),panelBody:std(0xd5d9d6,.3,.6)});
M.rear=[0,1,2].map(()=>{const [m,e]=rearTex();return std(0xffffff,.3,.6,{map:m,emissive:0xffffff,emissiveMap:e,emissiveIntensity:1.4});});
const rackMats=[M.rackSide,M.rackSide,M.rackTop,M.rackSide,M.front,M.rear[0]];
const cduMats=[M.coolFlat,M.coolFlat,M.rackTop,M.coolFlat,M.coolFlat,M.coolFlat];
const nvlMats=[M.rackSide,M.rackSide,M.rackTop,M.rackSide,M.front,M.rear[1]], stdMats=[M.rackSide,M.rackSide,M.rackTop,M.rackSide,M.front,M.rear[2]];
const swFront=std(0xffffff,.3,.6,{map:panelTex()}), upsBody=std(0x2b2f33,.3,.55), batBody=std(0x1d2023,.3,.6);
const swMats=[M.panelBody,M.panelBody,M.panelBody,M.panelBody,swFront,M.panelBody];
const upsMats=[upsBody,upsBody,upsBody,upsBody,std(0xffffff,.3,.55,{map:upsTex()}),upsBody];
const batMats=[batBody,batBody,batBody,batBody,std(0xffffff,.3,.6,{map:batTex()}),batBody];

/* ---------- helpers ---------- */
function mesh(geo,mat,p,x=0,y=0,z=0,sh=true){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=sh;m.receiveShadow=sh;p.add(m);return m;}
const box=(w,h,d,mat,p,x,y,z)=>mesh(new THREE.BoxGeometry(w,h,d),mat,p,x,y,z);
function bar(p,x0,y0,z0,x1,y1,z1,t=0.07,mat=M.frame){return box(Math.max(Math.abs(x1-x0),t),Math.max(Math.abs(y1-y0),t),Math.max(Math.abs(z1-z0),t),mat,p,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2);}
function cylX(p,r,len,mat,x,y,z){const m=mesh(new THREE.CylinderGeometry(r,r,len,14),mat,p,x,y,z);m.rotation.z=Math.PI/2;return m;}
function cylY(p,r,y0,y1,mat,x,z){return mesh(new THREE.CylinderGeometry(r,r,y1-y0,14),mat,p,x,(y0+y1)/2,z);}
function cylZ(p,r,len,mat,x,y,z){const m=mesh(new THREE.CylinderGeometry(r,r,len,14),mat,p,x,y,z);m.rotation.x=Math.PI/2;return m;}
function plane(w,h,mat,p,x,y,z,rx=0,ry=0){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);m.position.set(x,y,z);m.rotation.set(rx,ry,0);m.renderOrder=2;p.add(m);return m;}
function grp(p,x=0,y=0,z=0,ry=0){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;p.add(g);return g;}
// box with UVs in metres so corrugation and fans tile at true size
function mGeo(w,h,d,tile=0.6,topTile){const g=new THREE.BoxGeometry(w,h,d),uv=g.attributes.uv,sz=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
  for(let f=0;f<6;f++){const t=(f===2&&topTile)?topTile:tile;for(let k=0;k<4;k++){const i=f*4+k;uv.setXY(i,uv.getX(i)*sz[f][0]/t,uv.getY(i)*sz[f][1]/t);}}return g;}
// ISO container: length along x
const ISO={f20:6.058,f40:12.192,f45:13.716,W:2.438,HC:2.896};
function lift(o,dy,dx=0,dz=0){o.userData.p0=o.position.clone();o.userData.d=new V3(dx,dy,dz);cur.lifts.push(o);return o;}
// movable elements: registered during build, wrapped in a pivot at their centre so they can be moved and rotated
function mov(list,g,key,name){const m={g,key,name};list.push(m);return m;}
function applyMovs(host,list,L){host.updateMatrixWorld(true);const mv=(L.opts&&L.opts.moves)||{};
  for(const m of list){const h=m.host||host;h.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(m.g);if(bb.isEmpty())continue;const c=h.worldToLocal(bb.getCenter(new V3()));c.y=0;
    const pv=new THREE.Group();pv.position.copy(c);h.add(pv);pv.updateMatrixWorld(true);pv.attach(m.g);pv.userData.mov=m;pv.userData.movL=L;m.pv=pv;m.c0=c.clone();
    if(m.g.userData.p0)m.g.userData.p0=m.g.position.clone();
    const o=mv[m.key]||(m.part&&m.key.includes(':')&&!m.key.startsWith('c:')?mv['c:'+m.key.split(':')[1]]:null);if(o){pv.position.x+=o.dx;pv.position.z+=o.dz;pv.rotation.y=o.r||0;if(o.mx)pv.scale.x=-1;if(o.mz)pv.scale.z=-1;}}}
// module/container shell: floor, walls, roof, frame, end doors. Roof and +z wall are removed in section view.
function shell(p,L,W,H,mat,x,y,z,ry=0,o={}){if(cur&&cur.light){const g=grp(p,x,y,z,ry);mesh(mGeo(L,H,W),mat,g,0,H/2,0);return g;}
  const g=grp(p,x,y,z,ry),t=0.05,hw=H-0.15,yc=0.15+hw/2;
  mesh(new THREE.BoxGeometry(L,0.15,W),M.black,g,0,0.075,0);
  mesh(mGeo(L,hw,t),mat,g,0,yc,-W/2+t/2); mesh(mGeo(t,hw,W),mat,g,-L/2+t/2,yc,0);
  const fr=mesh(mGeo(L,hw,t),mat,g,0,yc,W/2-t/2), rf=mesh(mGeo(L,t,W),mat,g,0,H-t/2,0); cur.cut.push(fr,rf);
  if(o.frame!==false){const e=0.06;for(const sz of[-1,1]){bar(g,-L/2,H-e,sz*(W/2-e),L/2,H-e,sz*(W/2-e),0.12);for(const sx of[-1,1])bar(g,sx*(L/2-e),0,sz*(W/2-e),sx*(L/2-e),H,sz*(W/2-e),0.12);}
    for(const sx of[-1,1])bar(g,sx*(L/2-e),H-e,-W/2,sx*(L/2-e),H-e,W/2,0.12);}
  if(o.cast)for(const sx of[-1,1])for(const sy of[0,1])for(const sz of[-1,1])box(0.18,0.13,0.18,M.black,g,sx*(L/2-0.07),sy?H-0.06:0.06,sz*(W/2-0.07));
  if(o.doors!==false){const w=W/2-0.03,h=H-0.25;for(const hz of[1,-1]){const piv=grp(g,L/2+0.03,0.12,hz*(W/2-0.02)),lf=grp(piv,0,0,-hz*w/2);
      mesh(mGeo(0.05,h,w),mat,lf,0,h/2,0);for(const zz of[-0.3,0.3])cylY(lf,0.02,0.1,h-0.1,M.grey,0.04,zz*w);cur.doors.push({piv,dir:-hz});}}
  else mesh(mGeo(t,hw,W),mat,g,L/2-t/2,yc,0);
  if(o.inside){const ig=grp(g,0,0.15,0);o.inside(ig,L-2*t,W-2*t,H-0.3);if(o.explode!==false)lift(ig,H*0.95);}
  if(o.explode!==false){lift(rf,H*2.1);lift(fr,0,0,W*0.9);}
  return g;}
function container(p,L,mat,x,y,z,ry=0,inside,W=ISO.W,H=ISO.HC){return shell(p,L,W,H,mat,x,y,z,ry,{cast:true,inside});}
function drycooler(p,L,W,H,x,y,z,ry=0){if(cur&&cur.light){const g=grp(p,x,y,z,ry);g.userData.noise='dc';mesh(mGeo(L,H,W,0.6,1.4),[M.coolFlat,M.coolFlat,M.fanTop,M.coolFlat,M.coolFlat,M.coolFlat],g,0,H/2,0);return g;}
  const g=grp(p,x,y,z,ry),leg=0.6;g.userData.noise='dc';
  for(const sx of[-1,1])for(const sz of[-1,1])bar(g,sx*(L/2-0.1),0,sz*(W/2-0.1),sx*(L/2-0.1),leg,sz*(W/2-0.1),0.1);
  mesh(mGeo(L,H-leg,W,0.6,1.4),[M.coolFlat,M.coolFlat,M.fanTop,M.coolFlat,M.coolFlat,M.coolFlat],g,0,leg+(H-leg)/2,0);return g;}
function fanDeck(p,L,W,y,x,z){mesh(mGeo(L,0.5,W,0.6,1.4),[M.coolFlat,M.coolFlat,M.fanTop,M.coolFlat,M.coolFlat,M.coolFlat],p,x,y+0.25,z);}
function tower(p,x,y,z){box(3,2.2,2.3,M.coolFlat,p,x,y+1.1,z);cylY(p,0.95,y+2.2,y+2.75,M.coolFlat,x,z);mesh(new THREE.CylinderGeometry(0.85,0.85,0.02,24),M.fanTop,p,x,y+2.76,z);}
function genset(p,L,x,z,ry=0){const g=container(p,L,M.gen,x,0,z,ry,gensetInterior);cylY(g,0.18,ISO.HC,ISO.HC+1.6,M.grey,-L/4,0);cylY(g,0.18,ISO.HC,ISO.HC+1.6,M.grey,L/4,0);return g;}
function rackRow(p,n,x0,z,face,mats=rackMats,w=0.6,d=1.2,h=2.2){const im=new THREE.InstancedMesh(new THREE.BoxGeometry(w,h,d),mats,n),o=new THREE.Object3D();
  for(let i=0;i<n;i++){o.position.set(x0+w/2+i*w,h/2,z);o.rotation.y=face>0?0:Math.PI;o.updateMatrix();im.setMatrixAt(i,o.matrix);}im.castShadow=im.receiveShadow=true;p.add(im);return im;}
function hall(p,L,W,H,x,z,skins){const g=grp(p,x,0,z),n=Math.max(2,Math.round(L/6));
  for(let i=0;i<=n;i++){const xx=-L/2+i*L/n;for(const s of[-1,1])bar(g,xx,0,s*W/2,xx,H,s*W/2,0.3);bar(g,xx,H,-W/2,xx,H,W/2,0.25);}
  for(const s of[-1,1])bar(g,-L/2,H,s*W/2,L/2,H,s*W/2,0.25);
  skins.push(plane(L,H,M.skin,g,0,H/2,W/2),plane(L,H,M.skin,g,0,H/2,-W/2),plane(W,H,M.skin,g,-L/2,H/2,0,0,Math.PI/2),plane(W,H,M.skin,g,L/2,H/2,0,0,Math.PI/2),plane(L,W,M.roof,g,0,H,0,-Math.PI/2));
  const s=mesh(new THREE.BoxGeometry(L+0.6,0.04,W+0.6),M.slab,g,0,0.02,0);s.castShadow=false;return g;}
function person(p,x,z){const g=grp(p,x,0,z),m=M.person,dk=M.rackSide;
  for(const s of[-1,1]){box(0.11,0.08,0.27,dk,g,s*0.1,0.04,0.03);mesh(new THREE.CylinderGeometry(0.06,0.075,0.88,10),m,g,s*0.1,0.52,0);
    const a=mesh(new THREE.CylinderGeometry(0.04,0.05,0.62,8),m,g,s*0.235,1.14,0);a.rotation.z=s*0.06;mesh(new THREE.SphereGeometry(0.045,8,6),m,g,s*0.25,0.8,0);}
  box(0.34,0.16,0.2,m,g,0,1.0,0);mesh(new THREE.CylinderGeometry(0.19,0.16,0.48,12),m,g,0,1.24,0).scale.z=0.6;box(0.44,0.08,0.22,m,g,0,1.46,0);
  mesh(new THREE.CylinderGeometry(0.05,0.055,0.09,8),m,g,0,1.53,0);mesh(new THREE.SphereGeometry(0.115,14,10),m,g,0,1.685,0).scale.set(0.85,1,0.95);return g;}
// dimension lines
function dim(D,x0,z0,x1,z1,y,text){const dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz);if(len<0.05)return;
  const ml=new THREE.Mesh(new THREE.BoxGeometry(len,0.04,0.04),M.dim);ml.position.set((x0+x1)/2,y,(z0+z1)/2);ml.rotation.y=-Math.atan2(dz,dx);D.add(ml);
  for(const [x,z] of[[x0,z0],[x1,z1]]){const t=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.6,0.05),M.dim);t.position.set(x,y,z);D.add(t);}
  label(D,text,(x0+x1)/2,y+0.2,(z0+z1)/2,'dim');const an=anchors[anchors.length-1];an.grp=D;if(D.userData.sup)an.supA=true;}
function dimV(D,x,z,y0,y1,text){const ml=new THREE.Mesh(new THREE.BoxGeometry(0.04,y1-y0,0.04),M.dim);ml.position.set(x,(y0+y1)/2,z);D.add(ml);
  for(const y of[y0,y1]){const t=new THREE.Mesh(new THREE.BoxGeometry(0.6,0.05,0.05),M.dim);t.position.set(x,y,z);D.add(t);}label(D,text,x,(y0+y1)/2,z,'dim');const an=anchors[anchors.length-1];an.grp=D;if(D.userData.sup)an.supA=true;}
function dimGroup(p,sup){const D=grp(p);D.visible=showDims;D.userData.sup=!!sup;cur.dimGroups.push(D);return D;}
const mm=v=>String(Math.round(v*100)/100).replace('.',',')+' m';
// swept path for an articulated semi (tractor wheelbase 3,8 m, kingpin 0,5 m ahead of drive axle, trailer kingpin–axle 8,3 m)
// poses are simulated forward; the result is rasterised into a canvas so overlapping footprints form one clean envelope
const VEH={wb:3.8,fo:1.45,ro:0.9,w:2.55,kp:0.5,lt:8.3,tfo:1.6,tlen:13.9};
function simTruck(x,z,th,cmds,step=0.2){let psi=th;const P=[{x,z,th,psi}],e=VEH.kp,Lt=VEH.lt;
  for(const c of cmds){const rv=c[0]==='S'?c[1]<0:c[3]===-1,curv=c[0]==='S'?0:Math.sign(c[2])/c[1]*(rv?-1:1),len=c[0]==='S'?Math.abs(c[1]):c[1]*Math.abs(c[2]),n=Math.max(1,Math.ceil(len/step)),ds=(rv?-1:1)*len/n;
    for(let i=0;i<n;i++){const dth=curv*ds;psi+=(Math.sin(th-psi)*ds+e*Math.cos(th-psi)*dth)/Lt;x+=Math.cos(th+dth/2)*ds;z+=Math.sin(th+dth/2)*ds;th+=dth;P.push({x,z,th,psi});}}
  return P;}
function truckCorners(p){const c=Math.cos(p.th),s2=Math.sin(p.th),w=VEH.w/2,kx=p.x+c*VEH.kp,kz=p.z+s2*VEH.kp,c2=Math.cos(p.psi),s3=Math.sin(p.psi);
  const rect=(ox,oz,cc,ss,f,b)=>[[f,w],[f,-w],[-b,-w],[-b,w]].map(([a,d])=>[ox+cc*a-ss*d,oz+ss*a+cc*d]);
  return {tr:rect(p.x,p.z,c,s2,VEH.wb+VEH.fo,VEH.ro),tl:rect(kx,kz,c2,s3,VEH.tfo,VEH.tlen-VEH.tfo)};}
function sweptMesh(par,poses,text){const segs=Array.isArray(poses[0])?poses:[poses];poses=segs.flat();let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;const fp=poses.map(truckCorners);
  for(const f of fp)for(const q of[...f.tr,...f.tl]){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}
  x0-=1;z0-=1;x1+=1;z1+=1;const ppm=Math.min(8,1400/Math.max(x1-x0,z1-z0)),W=Math.ceil((x1-x0)*ppm),H=Math.ceil((z1-z0)*ppm);
  const A=document.createElement('canvas');A.width=W;A.height=H;const a=A.getContext('2d');a.fillStyle='#000';
  const poly=(g,pts)=>{g.beginPath();pts.forEach(([x,z],i)=>{const px=(x-x0)*ppm,pz=(z-z0)*ppm;i?g.lineTo(px,pz):g.moveTo(px,pz);});g.closePath();};
  for(const f of fp){poly(a,f.tr);a.fill();poly(a,f.tl);a.fill();}
  const src=a.getImageData(0,0,W,H).data,C=document.createElement('canvas');C.width=W;C.height=H;const g=C.getContext('2d'),img=g.createImageData(W,H),d=img.data;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;if(src[i+3]<128)continue;
    const edge=x<2||y<2||x>W-3||y>H-3||src[i+3-8]<128||src[i+3+8]<128||src[i+3-8*W]<128||src[i+3+8*W]<128;d[i]=edge?190:226;d[i+1]=edge?96:146;d[i+2]=edge?20:52;d[i+3]=edge?245:80;}
  g.putImageData(img,0,0);
  // centre path of drive axle, dashed, and vehicle outline at start and end
  g.strokeStyle='rgba(120,60,10,.9)';g.lineWidth=Math.max(1,ppm*0.12);g.setLineDash([ppm*0.8,ppm*0.6]);for(const sg of segs){g.beginPath();sg.forEach((p,i)=>{const px=(p.x-x0)*ppm,pz=(p.z-z0)*ppm;i?g.lineTo(px,pz):g.moveTo(px,pz);});g.stroke();}g.setLineDash([]);
  for(const sg of segs)for(const p of[sg[0],sg[sg.length-1]]){const f=truckCorners(p);poly(g,f.tr);g.stroke();poly(g,f.tl);g.stroke();}
  const tex=new THREE.CanvasTexture(C);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,z1-z0),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  m.rotation.x=-Math.PI/2;m.position.set((x0+x1)/2,0.07,(z0+z1)/2);m.renderOrder=4;par.add(m);
  if(text){label(par,text,(x0+x1)/2,0.8,(z0+z1)/2);const an=anchors[anchors.length-1];an.grp=par;if(par.userData.supS)an.supA=true;}
  return {mesh:m,fp,box:[x0,z0,x1,z1]};}
// vehicles: EU tractor unit, tank semi-trailer, 45 ft container chassis (overall ≤ 16,5 m, width 2,55 m)
const MV={cab:std(0xe9ecea,.35,.35),glass:std(0x1a2228,.6,.12),tire:std(0x121314,0,.92),hub:std(0xb8bcbf,.75,.3),wL:new THREE.MeshBasicMaterial({color:0xfdfbe8}),rL:new THREE.MeshBasicMaterial({color:0xd23a2e}),tank:std(0xdfe2e0,.65,.28)};
function wheel(p,x,z,dual){const w=dual?0.62:0.36;cylZ(p,0.51,w,MV.tire,x,0.51,z);cylZ(p,0.27,w+0.04,MV.hub,x,0.51,z);}
function tractor(p,x,z){const g=grp(p,x,0,z);box(5.9,0.3,0.9,M.black,g,-0.3,0.95,0);
  box(2.25,2.55,2.5,MV.cab,g,1.75,2.4,0);box(0.04,1.05,2.2,MV.glass,g,2.89,3.0,0);for(const s of[-1,1]){box(1.1,0.75,0.04,MV.glass,g,2.15,3.05,s*1.26);box(0.15,0.3,0.12,M.black,g,2.95,3.0,s*1.4);}
  box(0.06,0.85,1.5,M.grey,g,2.9,1.75,0);box(0.3,0.45,2.5,M.black,g,2.82,0.75,0);for(const s of[-1,1])box(0.03,0.16,0.3,MV.wL,g,2.98,0.95,s*0.95);
  box(0.9,0.35,2.4,MV.cab,g,0.25,3.6,0);for(const s of[-1,1]){cylX(g,0.3,1.2,MV.hub,0.25,0.85,s*1.0);}
  box(1.0,0.1,1.0,M.grey,g,-1.6,1.25,0);wheel(g,2.0,1.05,false);wheel(g,2.0,-1.05,false);for(const xx of[-1.2,-2.5])for(const s of[-1,1])wheel(g,xx,s*0.95,true);
  for(const s of[-1,1])box(2.0,0.08,0.7,M.black,g,-1.85,1.15,s*0.95);return g;}
function tankTrailerParts(T,dx){const len=12.4,tx=-1.0-len/2+dx,tg=new THREE.CylinderGeometry(1,1,len-1.2,32).rotateZ(Math.PI/2).scale(1,1,1.2);
  const t=new THREE.Mesh(tg,MV.tank);t.position.set(tx,2.3,0);t.castShadow=true;T.add(t);
  for(const e of[-1,1]){const d=new THREE.Mesh(new THREE.SphereGeometry(1,24,12).scale(0.4,1,1.2),MV.tank);d.position.set(tx+e*(len-1.2)/2,2.3,0);d.castShadow=true;T.add(d);}
  for(let i=0;i<5;i++)cylY(T,0.28,3.25,3.38,MV.hub,tx-4.6+i*2.3,0);box(len-1.6,0.04,0.45,M.grey,T,tx,3.33,0);
  for(const xx of[tx-5,tx+5]){cylY(T,0.025,3.33,4.2,M.ypipe,xx,0.25);}box(len-1.6,0.04,0.04,M.ypipe,T,tx,4.2,0.25);
  box(len,0.25,1.0,M.black,T,tx,1.2,0);box(1.1,0.95,2.3,M.panelBody,T,tx+1.6,0.95,0);for(const xx of[tx-1.4,tx-2.7,tx-4.0])for(const s2 of[-1,1])wheel(T,xx,s2*0.95,true);
  box(0.15,0.4,2.5,M.black,T,tx-len/2,0.75,0);for(const s2 of[-1,1]){box(0.04,0.15,0.3,MV.rL,T,tx-len/2-0.08,0.8,s2*1.0);box(0.12,0.9,0.12,M.grey,T,-2.6+dx,0.6,s2*0.8);}}
function fuelTruck(p,x,z){const T=tractor(p,x,z);tankTrailerParts(T,0);return T;}
function containerTruck(p,x,z){const T=tractor(p,x,z),len=13.9,tx=-1.0-len/2;for(const s of[-1,1])box(len,0.3,0.2,M.black,T,tx,1.2,s*0.5);
  for(let i=0;i<8;i++)box(0.15,0.15,2.45,M.black,T,tx-len/2+0.6+i*1.8,1.3,0);for(const xx of[tx-4.0,tx-5.3,tx-6.6])for(const s of[-1,1])wheel(T,xx,s*0.95,true);
  for(const s of[-1,1]){box(0.04,0.15,0.3,MV.rL,T,tx-len/2-0.05,0.85,s*1.0);box(0.12,0.9,0.12,M.grey,T,-2.6,0.6,s*0.8);}return T;}
const rep=(t,n)=>Array(n).fill(t);
function instBoxes(p,w,h,d,mat,arr){if(!arr.length)return;const im=new THREE.InstancedMesh(new THREE.BoxGeometry(w,h,d),mat,arr.length),o=new THREE.Object3D();arr.forEach((a,i)=>{o.position.set(a[0],a[1],a[2]);o.updateMatrix();im.setMatrixAt(i,o.matrix);});im.castShadow=true;p.add(im);return im;}
function instCylY(p,r,h,mat,arr){if(!arr.length)return;const im=new THREE.InstancedMesh(new THREE.CylinderGeometry(r,r,h,10),mat,arr.length),o=new THREE.Object3D();arr.forEach((a,i)=>{o.position.set(a[0],a[1],a[2]);o.updateMatrix();im.setMatrixAt(i,o.matrix);});p.add(im);return im;}
M.dim=new THREE.MeshBasicMaterial({color:0x0b6e4f});M.tp=std(0x2348c8,.35,.45);M.sp=std(0xeef0ee,.3,.55);M.ypipe=std(0xf2b51e,.3,.45);
const TYPES={tp:{w:.6,d:1.2,h:2.2,m:M.tp},sp:{w:1.2,d:1.2,h:2.2,m:M.sp},nvl:{w:.6,d:1.07,h:2.24,m:nvlMats},std:{w:.6,d:1.2,h:2.0,m:stdMats},cdu:{w:.6,d:1.2,h:2.0,m:cduMats},irc:{w:.3,d:1.2,h:2.0,m:cduMats},
  sw:{w:.8,d:.8,h:2.2,m:swMats},ups:{w:.8,d:.9,h:2.0,m:upsMats},bat:{w:1.0,d:.6,h:1.9,m:batMats}};
// a line-up of cabinets: rear plane at zBack, fronts toward face
function lineup(p,items,x0,zBack,face){const pos={};let x=x0;for(const t of items){const T=TYPES[t];(pos[t]=pos[t]||[]).push(x+T.w/2);x+=T.w;}
  const RG=grp(p);if(cur)(cur.racks=cur.racks||[]).push({piv:RG,k:((cur.racks.length*3)%8)/7});p=RG;
  const o=new THREE.Object3D();for(const t in pos){const T=TYPES[t],im=new THREE.InstancedMesh(new THREE.BoxGeometry(T.w,T.h,T.d),T.m,pos[t].length);
    pos[t].forEach((xx,i)=>{o.position.set(xx,T.h/2,zBack+face*T.d/2);o.rotation.set(0,face>0?0:Math.PI,0);o.updateMatrix();im.setMatrixAt(i,o.matrix);});im.castShadow=im.receiveShadow=true;p.add(im);}
  return {x1:x,pos};}
function floor(g,L,W){const f=mesh(new THREE.BoxGeometry(L,0.02,W),M.floor,g,0,0.01,0);f.castShadow=false;}
function lamp(g,L,H,z=0){const m=new THREE.Mesh(new THREE.BoxGeometry(L*0.8,0.02,0.06),M.lamp);m.position.set(0,H-0.02,z);g.add(m);}
function itInterior(g,L,W,H,rows){floor(g,L,W);const top=Math.min(H-0.12,2.62);
  for(const r of rows){const zB=r.zBack??(-W/2+0.1),f=r.face??1,x0=r.x0??(-L/2+0.3),{x1,pos}=lineup(g,r.items,x0,zB,f),xm=(x0+x1)/2,len=x1-x0;
    box(len,0.02,0.4,M.tray,g,xm,top,zB+f*0.55);for(const e of[-1,1])box(len,0.06,0.01,M.tray,g,xm,top+0.03,zB+f*0.55+e*0.2);
    cylX(g,0.045,len,M.red,xm,top-0.14,zB+f*0.12);cylX(g,0.045,len,M.blue,xm,top-0.14,zB+f*0.25);
    const bz=zB+f*1.02;box(len,0.1,0.14,M.bus,g,xm,top-0.05,bz);if(pos.nvl)instBoxes(g,0.18,0.24,0.14,M.box,pos.nvl.map(x=>[x,top-0.25,bz]));}
  lamp(g,L,H);}
function trafo(p,x,z,s=1){const g=grp(p,x,0,z);g.scale.setScalar(s);box(1.7,0.12,1.1,M.frame,g,0,0.06,0);box(1.3,1.5,0.8,M.trafo,g,0,0.87,0);
  for(const sz of[-1,1])for(let i=0;i<7;i++)box(0.03,1.2,0.22,M.trafo,g,-0.54+i*0.18,0.85,sz*0.5);
  for(const xx of[-0.4,0,0.4]){cylY(g,0.05,1.62,1.95,M.panelBody,xx,0.15);cylY(g,0.08,1.95,1.99,M.panelBody,xx,0.15);}return g;}
function pump(p,x,z){box(1.0,0.14,0.45,M.frame,p,x,0.07,z);cylX(p,0.17,0.5,M.blue,x-0.2,0.36,z);const v=mesh(new THREE.CylinderGeometry(0.21,0.21,0.22,16),M.blue,p,x+0.25,0.36,z);v.rotation.x=Math.PI/2;cylY(p,0.06,0.36,0.9,M.grey,x+0.25,z);}
function hx(p,x,z){for(const e of[-1,1])box(0.1,1.5,0.75,M.blue,p,x+e*0.55,0.75,z);mesh(new THREE.BoxGeometry(1.0,1.25,0.6),M.hx,p,x,0.72,z);box(1.3,0.06,0.08,M.frame,p,x,1.55,z);}
function powerInterior(g,L,W,H,o={}){floor(g,L,W);let x0=-L/2+0.3;
  if(o.trafo){trafo(g,-L/2+1.2,-W/2+0.75);x0=-L/2+2.4;}
  const av=L/2-0.5-x0,k=Math.max(2,Math.floor(av*0.45/0.8)),u=Math.max(1,Math.floor(av*0.3/0.8)),b=Math.max(1,Math.floor(av*0.25/1.0));
  const {x1}=lineup(g,[...rep('sw',k),...rep('ups',u),...rep('bat',b)],x0,-W/2+0.1,1);
  box(x1-x0+(o.trafo?1.6:0),0.16,0.22,M.bus,g,(x0+x1)/2-(o.trafo?0.8:0),H-0.25,-W/2+0.4);
  if(W>3.3){lineup(g,[...rep('ups',Math.max(1,u-1)),...rep('bat',b+1)],x0,W/2-0.1,-1);}
  lamp(g,L,H);}
function coolInterior(g,L,W,H){floor(g,L,W);const zb=-W/2+0.45,n=Math.max(2,Math.min(4,Math.floor((L-3)/1.4)));
  for(let i=0;i<n;i++)pump(g,-L/2+0.9+i*1.3,zb);
  const xh=-L/2+0.9+n*1.3+0.4;hx(g,xh,zb+0.1);if(L>9)hx(g,xh+1.6,zb+0.1);
  cylY(g,0.33,0,1.6,M.red,L/2-0.9,W/2-0.55);
  cylX(g,0.07,L-0.6,M.red,0,1.95,-W/2+0.22);cylX(g,0.07,L-0.6,M.blue,0,2.2,-W/2+0.4);
  for(const xx of[-L/2+0.6,L/2-0.6]){cylY(g,0.07,1.95,H,M.red,xx,-W/2+0.22);cylY(g,0.07,2.2,H,M.blue,xx,-W/2+0.4);}
  lineup(g,['sw'],L/2-1.5,W/2-0.1,-1);lamp(g,L,H);}
function gensetInterior(g,L,W,H){floor(g,L,W);box(L-1.2,0.35,W-0.5,M.black,g,0.3,0.175,0);
  box(3.2,1.1,1.1,M.olive,g,-0.4,0.9,0);for(let i=0;i<8;i++)box(0.3,0.18,0.38,M.grey,g,-1.8+i*0.4,1.54,0);
  cylX(g,0.55,1.5,M.olive,2.0,0.95,0);box(0.5,2.1,W-0.4,M.coolFlat,g,-L/2+0.4,1.05,0);
  mesh(new THREE.BoxGeometry(0.02,1.8,W-0.6),M.fanTop,g,-L/2+0.66,1.05,0);
  cylY(g,0.12,1.6,H,M.grey,-1.0,0.2);cylY(g,0.12,1.6,H,M.grey,0.6,0.2);lineup(g,['sw'],L/2-1.4,-W/2+0.1,1);lamp(g,L,H);}
function cablingInterior(g,L,W,H){floor(g,L,W);
  for(const sz of[-1,1])for(const y of[0.9,1.7]){box(L-0.4,0.02,0.5,M.tray,g,0,y,sz*(W/2-0.35));box(L-0.4,0.07,0.01,M.tray,g,0,y+0.035,sz*(W/2-0.1));box(L-0.4,0.07,0.01,M.tray,g,0,y+0.035,sz*(W/2-0.6));}
  for(const zz of[-0.2,0.2])box(L-0.4,0.18,0.14,M.bus,g,0,H-0.3,zz);
  const d=[];for(let x=-L/2+0.6;x<L/2-0.4;x+=1.2)for(const zz of[-0.2,0.2])d.push([x,(H-0.4)/2,zz]);instCylY(g,0.04,H-0.4,M.black,d);lamp(g,L,H);}
function contain(p,x0,x1,zc,half,h){const L=x1-x0,xm=(x0+x1)/2;
  for(const x of[x0,x1])for(const s of[-1,1])bar(p,x,0,zc+s*half,x,h,zc+s*half,0.05);
  for(const s of[-1,1])bar(p,x0,h,zc+s*half,x1,h,zc+s*half,0.05);
  cur.skins.push(plane(L,2*half,M.glass,p,xm,h,zc,-Math.PI/2));for(const x of[x0,x1])cur.skins.push(plane(2*half,h,M.doorGlass,p,x,h/2,zc,0,Math.PI/2));
  cylX(p,0.06,L-0.2,M.red,xm,h-0.25,zc-0.25);cylX(p,0.06,L-0.2,M.blue,xm,h-0.25,zc+0.25);}
const hotRows=(items,half=0.6)=>[{items,zBack:-half,face:-1},{items,zBack:half,face:1}];

/* ---------- labels ---------- */
function label(p,text,x,y,z,kind='part'){const o=new THREE.Object3D();o.position.set(x,y,z);p.add(o);const el=document.createElement('div');el.className='lb'+(kind==='dim'?' dm':'')+(kind==='name'?' nm':'');el.textContent=text;labelsEl.appendChild(el);anchors.push({o,el,layer:cur,kind});return o;}
function buildLeviathan(o){if((o.levels||1)>1)return buildLeviathanStack(o);
  const nIT=o.nIT??2,nPW=o.nPW??2,nCO=o.nCO??2,nDC=o.nDC??4,cGap=o.cGap??0,found=o.found||'pier',hP=o.platH??1.0,W=ISO.W,itU=1.77*nIT/2;
  const order=[...rep('P',Math.ceil(nPW/2)),...rep('I',nIT),...rep('P',Math.floor(nPW/2))],nB=order.length,blockW=nB*W+(nB-1)*cGap;
  const P=new THREE.Group(),n=o.units||1,L=ISO.f45,FX=36.3,FZ=Math.max(13.6,blockW+3.8),gap=o.gap??9,chD=o.chD??3,chC=Math.max(1,o.chR??2),mAlt=o.mirrorAlt||'none',mid=roadPos==='mid',mRow=!!o.mirrorRow||mid,rowGap=o.rowGap??3,lk=!o.unlink,perRow=Math.max(1,Math.min(n,o.perRow||12)),nb=Math.ceil(n/perRow),bGap=o.blockGap??32,sT=o.slabT??0.3,sM=o.slabM??1,yT=o.ySlabT??0.3,yM=o.ySlabM??1;
  const chG=mAlt==='x'?1:Math.max(1,Math.min(6,o.chG??1));
  const itItems=['cdu',...rep('nvl',4),...rep('std',2)],ox=1.2,cz=FZ/2,par=o.coolPos==='par',cg=o.coolGap??0,cx=ox+L+1.25+W/2,cEnd=par?ox+L:cx+W/2,UZ=FZ+gap,D=dimGroup(P);
  const zB0=cz-blockW/2,zB1=cz+blockW/2,zI=i=>zB0+W/2+i*(W+cGap),coolTot=nCO*ISO.f20+(nCO-1)*0.3,zC=j=>par?zB1+cg+W/2+j*(W+0.3):cz-coolTot/2+ISO.f20/2+j*(ISO.f20+0.3);
  const czc=par?zC(0):cz,baseZ=par?(zC(0)+zC(nCO-1))/2:cz,bH=found==='slab'?sT:found==='pier'?hP:0.45;
  cur.chYard=[];const st={total:0,yards:0},NU0=n*(mRow?2:1),LT=NU0>16;cur.light=LT||!!cur.forceLight;cur.genUnits=[];cur.blocks=[];cur.mids=[];
  const yardDims=n1=>{const N=n1>1?(nDC-1)*n1+1:nDC,cols=Math.min(N,chC),rows=Math.ceil(N/cols);return {N,cols,rows,YW:cols*6+(cols-1)*1.2,YD:rows*2.3+(rows-1)*0.8};};
  // one yard: pad, coolers, pipes from each cooling container (zs) to the yard header
  function yard(Y,zs,n1,zc,primary,j){const y=yardDims(n1),x0=cEnd+chD,z0=zc-y.YD/2,hx=x0-0.8;
    const yp=mesh(new THREE.BoxGeometry(y.YW+2*yM,yT,y.YD+2*yM),M2.conc,Y,x0+y.YW/2,yT/2,zc);yp.castShadow=false;
    for(let i=0;i<y.N;i++){const r=Math.floor(i/y.cols),c=i%y.cols;drycooler(Y,6,2.3,2.5,x0+c*7.2+3,yT,z0+r*3.1+1.15);}
    const ph=Math.max(sT,yT);if(!LT)for(const zu of zs){const len=Math.max(0.2,hx-cEnd);cylX(Y,0.12,len,M.red,cEnd+len/2,ph+1.0,zu+0.3);cylX(Y,0.12,len,M.blue,cEnd+len/2,ph+1.35,zu-0.3);}
    const zmin=Math.min(...zs,z0)-0.4,zmax=Math.max(...zs,z0+y.YD)+0.4;if(!LT){cylZ(Y,0.16,zmax-zmin,M.red,hx,ph+1.0,(zmin+zmax)/2);cylZ(Y,0.16,zmax-zmin,M.blue,hx-0.4,ph+1.35,(zmin+zmax)/2);}
    if(primary&&j===0){dim(D,x0,z0-1.6,x0+y.YW,z0-1.6,0.15,`Kjølere ${mm(y.YW)}`);dim(D,x0+y.YW+1.6,z0,x0+y.YW+1.6,z0+y.YD,0.15,mm(y.YD));
      dim(D,x0-yM,z0-yM-2.6,x0+y.YW+yM,z0-yM-2.6,0.15,`Betongplate kjølere ${mm(y.YW+2*yM)} × ${mm(y.YD+2*yM)} × ${mm(yT)}`);dimV(D,x0+y.YW+yM+0.3,z0-yM,0,yT,mm(yT));st.yPad=[y.YW+2*yM,y.YD+2*yM];
      label(Y,`Kjølergård: ${y.N} tørrkjølere for ${n1} ${n1>1?'enheter':'enhet'} (${y.rows} rekker × ${y.cols})`,x0+y.YW/2,3.4,zc);anchors[anchors.length-1].grp=Y;}
    st.total+=y.N;st.yards++;return x0+y.YW;}
  const zLo=Math.min(zB0,par?1e9:cz-coolTot/2),zHi=Math.max(par?zC(nCO-1)+W/2:zB1,par?-1e9:cz+coolTot/2),sx0=ox-sM,sx1=cEnd+sM,sz0=zLo-sM,sz1=zHi+sM;
  const GS=GEN[genType].unit,nGU=Math.ceil(itU*1.22/GS.gMW);
  function row(Rg,primary,rid,K0,K1){let xmax=cEnd;const y1=yardDims(1),xU=cEnd+chD+y1.YW;
    for(let k=K0;k<K1;k++){const U=grp(Rg,0,0,(k-K0)*UZ),odd=k%2===1;
      if(mAlt==='z'&&odd){U.position.z=(k-K0)*UZ+FZ;U.scale.z=-1;}
      if(mAlt==='x'&&odd){U.position.x=xU;U.scale.x=-1;}
      const me=mov(cur.movs,U,rid+k,`Enhet ${rid}${k+1}`);cur.feeds.push({m:me,dir:mid?0:mRow?(rid==='A'?-1:1):(mAlt==='x'&&odd?1:-1)});
      const uid=rid+k,part=(g,p,nm)=>{const m=mov(cur.movs,g,lk?'c:'+p:uid+':'+p,`${nm}, ${lk?'alle enheter følger':'bare Enhet '+rid+(k+1)}`);m.host=g.parent;m.part=true;m.uid=uid;return m;};
      // foundation: concrete slab, raised steel deck on columns (as Armada shows), or point footings
      if(found==='slab'){const pad=mesh(new THREE.BoxGeometry(sx1-sx0,sT,sz1-sz0),M2.conc,U,(sx0+sx1)/2,sT/2,(sz0+sz1)/2);pad.castShadow=false;pad.receiveShadow=true;}
      else if(found==='pier'){const dk=box(sx1-sx0,0.2,sz1-sz0,M.frame,U,(sx0+sx1)/2,hP-0.1,(sz0+sz1)/2);dk.receiveShadow=true;
        const xs=[],zs2=[sz0+0.3,sz1-0.3];for(let x=sx0+0.3;x<sx1-0.2;x+=LT?9:3.4)xs.push(x);xs.push(sx1-0.3);if(!LT)for(let i=0;i<=nB;i++)zs2.push(zB0+i*(W+cGap)-(i===nB?cGap:0));
        const col=[],ft=[];for(const x of xs)for(const z of zs2){col.push([x,(hP-0.2)/2,z]);ft.push([x,0.12,z]);}instBoxes(U,0.25,hP-0.2,0.25,M.black,col);instBoxes(U,0.7,0.24,0.7,M2.conc,ft);
        if(!LT){for(const x of[sx0+1.0,sx1-1.0])flight(U,x,sz1+hP*1.5,sz1,0,hP,1.0);railX(U,sx0,sx1,hP,sz0+0.05);railZ(U,sz0,sz1,hP,sx0+0.05);railZ(U,sz0,sz1,hP,sx1-0.05);
          for(const [xa,xb] of[[sx0,sx0+0.5],[sx0+1.5,sx1-1.5],[sx1-0.5,sx1]])railX(U,xa,xb,hP,sz1-0.05);}}
      else{const pads=[];const add=(x0,x1,z0,z1)=>{for(const x of[x0+0.4,(x0+x1)/2,x1-0.4])for(const z of[z0+0.3,z1-0.3])pads.push([x,0.22,z]);};
        for(let i=0;i<nB;i++)add(ox,ox+L,zI(i)-W/2,zI(i)+W/2);for(let j=0;j<nCO;j++){if(par)add(ox+L-ISO.f20,ox+L,zC(j)-W/2,zC(j)+W/2);else add(cx-W/2,cx+W/2,zC(j)-ISO.f20/2,zC(j)+ISO.f20/2);}instBoxes(U,0.8,0.44,0.8,M2.conc,pads);}
      const C=grp(U,0,bH,0);let iI=0,iP=0;
      order.forEach((t,i)=>{const z=zI(i),ex=(i-(nB-1)/2)*2.6;
        if(t==='I'){part(lift(container(C,L,M.it,ox+L/2,0,z,0,(g,l,w,h)=>itInterior(g,l,w,h,[{items:itItems}])),0,0,ex),'it'+iI,`IT-container ${iI+1}`);iI++;}
        else{part(lift(container(C,L,M.power,ox+L/2,0,z,0,(g,l,w,h)=>powerInterior(g,l,w,h)),0,0,ex),'pow'+iP,`Kraftcontainer ${iP+1}`);iP++;}});
      for(let j=0;j<nCO;j++){if(par)part(lift(container(C,ISO.f20,M.cool,ox+L-ISO.f20/2,0,zC(j),0,coolInterior),0,0,5+j*2.6),'cool'+j,`Kjølecontainer ${j+1}`);
        else part(lift(container(C,ISO.f20,M.cool,cx,0,zC(j),Math.PI/2,coolInterior),0,3.5,0),'cool'+j,`Kjølecontainer ${j+1}`);}
      if(!LT&&!par){cylZ(C,0.1,blockW,M.red,ox+L+0.45,2.0,cz);cylZ(C,0.1,blockW,M.blue,ox+L+0.8,2.0,cz);}
      if(genAt==='unit')for(let j=0;j<nGU;j++){const zg=sz0-genDist-GS.gW/2,xg=ox+genAlong+GS.gLen/2+j*(GS.gLen+2),Gg=grp(U,xg,0,zg,genRot*Math.PI/180);
        container(Gg,GS.gLen,M.gen,0,0,0,0,gensetInterior,GS.gW,GS.gH);const sx=-GS.gLen/2+1.5;cylY(Gg,0.3,GS.gH,stackH,M.grey,sx,0);cylY(Gg,0.34,stackH-0.05,stackH+0.12,M.black,sx,0);
        Gg.userData.noise='gen';part(Gg,'gen'+(j||''),'Aggregat');cur.genUnits.push(Gg);if(primary&&k===K0&&!j){label(Gg,`Aggregat ${f1(GS.gMVA)} MVA ved enheten, ${mm(genDist)} fra kraftcontaineren`,0,GS.gH+1.2,0);dim(D,ox+genAlong,sz0,ox+genAlong,sz0-genDist,0.15,mm(genDist));}}
      if(mAlt==='x'){const Y=grp(U);Y.visible=showCh;cur.chYard.push(Y);part(Y,'yard','Kjølergård');xmax=Math.max(xmax,yard(Y,[baseZ],1,baseZ,primary&&k===0,0));}
      if(primary&&k===K0){const iFirst=order.indexOf('I'),pFirst=order.indexOf('P');
        if(iFirst>=0)label(C,`IT: ${nIT} × 45 fot, 4 × GB300 NVL72 à 200 kW + 2 nettverk i hver`,ox+L/2-2,ISO.HC+0.5,zI(iFirst));if(pFirst>=0)label(C,`Kraft: ${nPW} × 45 fot, UPS-basert fordeling`,ox+L/2-2,ISO.HC+0.5,zI(pFirst));
        label(C,`Kjøling: ${nCO} × 20 fot${par?', parallelt':' på tvers ved enden'}`,par?ox+L-ISO.f20/2:cx,ISO.HC+0.6,baseZ);
        dim(D,ox,sz1+1.2,ox+L,sz1+1.2,0.15,'13,72 m (45 fot)');dim(D,ox-1.4,zB0,ox-1.4,zB1,0.15,`${nB} containere: ${mm(blockW)}`);
        if(!par)dim(D,cx+W/2+0.6,cz-coolTot/2,cx+W/2+0.6,cz+coolTot/2,0.15,`${nCO} × 20 fot: ${mm(coolTot)}`);if(cGap>0.05)dim(D,ox+L/2,zI(0)+W/2,ox+L/2,zI(1)-W/2,0.15,mm(cGap));
        dim(D,cEnd,sz0-0.8,cEnd+chD,sz0-0.8,0.15,`${chD} m til kjølergård`);dimV(D,ox-0.6,sz0-0.6,bH,ISO.HC+bH,'2,90 m');
        if(found==='slab'){dim(D,sx0,sz0-2.6,sx1,sz0-2.6,0.15,`Betongplate ${mm(sx1-sx0)} × ${mm(sz1-sz0)} × ${mm(sT)}`);dimV(D,sx0-0.4,sz0-0.4,0,sT,mm(sT));}
        else if(found==='pier'){dim(D,sx0,sz0-2.6,sx1,sz0-2.6,0.15,`Stålplattform ${mm(sx1-sx0)} × ${mm(sz1-sz0)}`);dimV(D,sx0-0.4,sz0-0.4,0,hP,`Plattform ${mm(hP)}`);}
        else dimV(D,sx0-0.4,sz0-0.4,0,0.45,'Punktfundament 0,45 m');
        dim(D,sx0-2.6,sz0,sx0-2.6,sz1,0.15,mm(sz1-sz0));dimV(D,ox+L/2,sz0-0.6,0,ISO.HC+bH,`Topp ${mm(ISO.HC+bH)} over terreng`);
        if(n>1)dim(D,ox+L/2,sz1,ox+L/2,UZ+sz0,0.15,`${mm(UZ+sz0-sz1)} mellom enheter`);
        if(nIT===2&&nPW===2&&cGap<0.05){const fp=[[0,0],[FX,0],[FX,FZ],[0,FZ]].map(([a2,c2])=>new V3(a2,0.07,c2));U.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(fp),new THREE.LineBasicMaterial({color:0x7f8a86})));
          label(U,'Armadas fotavtrykk 36,3 × 13,6 m',FX-7,0.6,FZ);}}}
    if(mAlt!=='x'){const yards=Math.ceil((K1-K0)/chG);
      for(let jj=0;jj<yards;jj++){const k0=K0+jj*chG,k1=Math.min(K1,k0+chG)-1,zs=[],j=Math.floor(K0/chG)+jj;for(let k=k0;k<=k1;k++)zs.push((k-K0)*UZ+((mAlt==='z'&&k%2)?FZ-baseZ:baseZ));
        const Y=grp(Rg);Y.visible=showCh;cur.chYard.push(Y);{const ym=mov(cur.movs,Y,lk&&chG===1?'c:yard':rid+'y'+j,`Kjølergård ${rid}${j+1}${lk&&chG===1?', alle følger':''}`);ym.part=true;ym.uid=rid+j;}
        xmax=Math.max(xmax,yard(Y,zs,k1-k0+1,(Math.min(...zs)+Math.max(...zs))/2,primary,jj));}}
    return xmax;}
  // blocks: rows of at most perRow units, repeated side by side along x with a gap for road and transformers
  const xm=sx0-2-roadW/2;let xPrev=0;
  for(let bi=0;bi<nb;bi++){const K0=bi*perRow,K1=Math.min(n,K0+perRow),BG=grp(P);
    const RA=grp(BG),xA=row(RA,bi===0,'A',K0,K1);
    if(mRow){const RB=grp(BG,mid?2*xm:2*xA+rowGap,0,0);RB.scale.x=-1;row(RB,false,'B',K0,K1);if(!mid&&bi===0)dim(D,xA,-1.6,xA+rowGap,-1.6,0.15,`${rowGap} m mellom kjølergårdene`);
      if(bi===0)label(RB,'Speilvendt kopi av rekken',ox+L/2,ISO.HC+2.2,cz);}
    BG.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(BG),offX=bi===0?0:xPrev+bGap-bb.min.x;BG.position.x=offX;
    cur.blocks.push({x0:bb.min.x+offX,x1:bb.max.x+offX,K0,K1});if(mid)cur.mids.push(xm+offX);xPrev=bb.max.x+offX;
    if(bi===1)dim(D,cur.blocks[0].x1,-3,cur.blocks[1].x0,-3,0.15,`${mm(bGap)} mellom blokkene`);}
  const NU=n*(mRow?2:1);
  cur.extraInfo=`${nb>1?`Anlegget er delt i ${nb} blokker med inntil ${perRow} enheter per rekke og ${mm(bGap)} mellom blokkene. `:''}${LT?'Med så mange enheter tegnes containere og kjølere forenklet uten innmat, så modellen holder seg rask. ':''}${genAt==='unit'?`Hver enhet har sitt eget aggregat (${f1(GS.gMVA)} MVA, ${genType==='compact'?'kompakt':'container'}) ${mm(genDist)} fra kraftcontaineren${genDist<8?', under 8 m, så det trengs brannskille eller dokumentasjon etter TEK17 § 11-6':''}. `:''}Hver enhet er satt sammen av ${nIT} IT-, ${nPW} kraft- og ${nCO} kjølecontainere med ${nDC} tørrkjølere${cGap<0.05?', tett i tett som i Armadas illustrasjoner':`, med ${mm(cGap)} mellom containerne`}, på ${found==='slab'?'betongplate':found==='pier'?`stålplattform ${mm(hP)} over terreng`:'punktfundament'}. Totalt ${NU} ${NU>1?'enheter':'enhet'}: ${f1(itU*NU)} MW IT og ${(288*nIT*NU).toLocaleString('no')} GPU-er, med ${st.total} tørrkjølere i ${st.yards} ${st.yards>1?'kjølergårder':'kjølergård'} ${chD} m fra containerne og ${chC} per rekke. ${mAlt==='x'?'Annenhver enhet er speilvendt i lengderetningen, så kjølergårdene står vekselvis på hver side. Da får hver enhet sin egen kjølergård. ':mAlt==='z'?'Annenhver enhet er speilvendt på tvers, så enhetene står parvis rygg mot rygg. ':''}${mRow?`Rekken er kopiert og speilvendt, slik at kjølergårdene står side om side med ${rowGap} m mellom. Trafo, aggregater, lagertank og støysoner er dimensjonert for dobbel kapasitet. `:''}${chG>1?'Ved samling regner jeg med felles reserve: 3 per enhet pluss 1 per kjølergård (antatt). ':'Hver kjølergård for én enhet har 4 kjølere (3+1, antatt). '}Varm luft fra kjølergårder som står tett side om side kan gå tilbake inn i naboens kjølere, så avstand og vindretning må vurderes. Armada må bekrefte maks rørlengde og om kjølekretser kan kobles på felles samlerør. Betongplate under hver enhet: ${mm(sx1-sx0)} × ${mm(sz1-sz0)}, ${mm(sT)} tykk, med ${mm(sM)} kant utenfor containerne. Egen plate under ${st.yards>1?'hver kjølergård':'kjølergården'}: ${st.yPad?`${mm(st.yPad[0])} × ${mm(st.yPad[1])}, `:''}${mm(yT)} tykk med ${mm(yM)} kant.${chD-sM-yM>0.05?` Det er ${mm(chD-sM-yM)} mellom platene.`:' Platene møtes eller overlapper ved denne avstanden.'} Platetykkelse og fundamentering må dimensjoneres av RIB etter Armadas lastdata. Enheten fungerer som en komponent: flytter du IT-, kraft- eller kjølecontaineren eller kjølergården i én enhet med «Innhold i enhet», følger alle enhetene etter${lk?'':', men nå er lenken brutt og hver enhet redigeres for seg'}.${mRow&&mAlt==='x'?' Med speilvendt rekke og kjølere vekselvis legges alle trafoer på yttersidene, fordi gangen mellom rekkene er for trang.':''}`;
  cur.coolN=st.total;person(P,mid?sx0-0.8:-1.5,4);cur.light=LT||!!cur.forceLight;return P;}
function diag(p,x0,y0,x1,y1,z,t=0.08){const m=box(Math.hypot(x1-x0,y1-y0),t,t,M.frame,p,(x0+x1)/2,(y0+y1)/2,z);m.rotation.z=Math.atan2(y1-y0,x1-x0);return m;}
function railX(p,x0,x1,y,z){for(const h of[0.55,1.1])box(x1-x0,0.05,0.05,M.ypipe,p,(x0+x1)/2,y+h,z);const a=[];for(let x=x0;x<=x1+0.01;x+=1.5)a.push([x,y+0.55,z]);instBoxes(p,0.05,1.1,0.05,M.ypipe,a);}
function railZ(p,z0,z1,y,x){for(const h of[0.55,1.1])box(0.05,0.05,Math.abs(z1-z0),M.ypipe,p,x,y+h,(z0+z1)/2);}
function flight(p,x,z0,z1,y0,y1,w=1.2){const m=box(w,0.1,Math.hypot(z1-z0,y1-y0),M.grey,p,x,(y0+y1)/2,(z0+z1)/2);m.rotation.x=-Math.atan2(y1-y0,z1-z0);
  for(const e of[-1,1]){const r=box(0.05,0.05,Math.hypot(z1-z0,y1-y0),M.ypipe,p,x+e*w/2,(y0+y1)/2+1,(z0+z1)/2);r.rotation.x=m.rotation.x;}}
function buildLeviathanStack(o){
  const P=new THREE.Group(),n=o.units||1,Lv=Math.min(o.levels||1,Math.max(1,n)),S=Math.max(1,Math.min(o.stacks||1,Math.ceil(n/Lv))),gapS=o.stackGap??14,org=o.stackOrg||'func',chD=o.chD??3;
  const L=ISO.f45,H=4.0,DZ=7.2,TW=3.4,BW=1.4,DEP=DZ+TW+BW,top=Lv*H,zT=DZ+TW/2,itItems=['cdu','cdu',...rep('nvl',8),...rep('std',4)],D=dimGroup(P);
  const func=org==='func',BX=func?L+1.6:18.6,Rr=10,CH=grp(P);CH.visible=showCh;cur.chYard=CH;
  // drive axle of a parked truck (rear of 45 ft chassis at the gate): gate + chassis length − kingpin overhang − fifth-wheel offset
  const axOff=VEH.tlen-VEH.tfo-VEH.kp,apron=axOff+Rr;
  let tot={roof:0,ground:0,cool:0},gateX=0,svcZ1=0,minGap=0;const per=[];for(let s2=0;s2<S;s2++)per.push(Math.floor(n/S)+(s2<n%S?1:0));
  let unitNo=0;
  for(let si=0;si<S;si++){const ns=per[si];if(!ns)continue;const G=grp(P,0,0,si*(DEP+gapS)),bays=Math.ceil(ns/Lv),totalX=bays*BX,lx0=totalX,lx1=totalX+15.5,lcx=(lx0+lx1)/2;gateX=lx1+0.4;
    const s0=mesh(new THREE.BoxGeometry(lx1+3,0.05,DEP+1),M.slab,G,(lx1-3)/2,0.025,(DZ+TW-BW)/2);s0.castShadow=false;
    // main rack: IT (back row) and power (front row) on every level
    const colX=[];for(let i=0;i<=bays;i++)colX.push(i*BX);
    for(const x of colX)for(const z of[-BW,0,DZ,DZ+TW])bar(G,x,0,z,x,top+0.3,z,0.25);
    for(let l=1;l<=Lv;l++){const y=l*H;for(const z of[-BW,0,DZ,DZ+TW])bar(G,0,y,z,totalX,y,z,0.3);for(const x of colX)bar(G,x,y,-BW,x,y,DZ+TW,0.25);
      box(totalX,0.12,DEP,M.frame,G,totalX/2,y+0.06,(DZ+TW-BW)/2);railX(G,0,totalX,y+0.12,-BW+0.05);}
    for(let i=0;i<bays;i++)for(let l=0;l<Lv;l++)diag(G,i*BX,l*H,(i+1)*BX,(l+1)*H,-BW);
    for(let l=0;l<Lv;l++){const y=l*H+(l?0.12:0.05);for(const z of[DZ+0.9,DZ+TW-0.9])box(totalX+15.5,0.1,0.12,M.bus,G,(totalX+15.5)/2,y+0.05,z);railX(G,0,totalX,y,DZ+TW-0.05);if(si===0)label(G,`Etasje ${l+1}`,-0.5,y+3.2,DZ+TW);}
    const slots=[];
    for(let k=0;k<ns;k++){const l=Math.floor(k/bays),bb=k%bays,x0=bb*BX+0.4,y=l*H+(l?0.12:0.05);unitNo++;
      const it=container(G,L,M.it,x0+L/2,y,4.0+ISO.W/2,0,(g,l2,w,h)=>itInterior(g,l2,w,h,[{items:itItems}]));
      container(G,L,M.power,x0+L/2,y,0.4+ISO.W/2,0,(g,l2,w,h)=>powerInterior(g,l2,w,h));
      if(!func)container(G,ISO.f20,M.cool,x0+L+1.0+ISO.W/2,y,0.4+ISO.f20/2,Math.PI/2,coolInterior);
      slots.push({it,l,b:bb,x:x0+L/2,y,z:4.0+ISO.W/2});}
    // cooling: either one 20 ft container per bay (per unit) or all cooling containers gathered in their own rack at the far end
    const nCh=4*ns;let roofCap,xc0=-2.6;
    if(func){const cols=Math.ceil(ns/(2*Lv)),CW=ISO.f20+0.9,xc1=-2.6;xc0=xc1-cols*CW;
      const cx=[];for(let i=0;i<=cols;i++)cx.push(xc0+i*CW);
      for(const x of cx)for(const z of[-BW,0,DZ,DZ+TW])bar(G,x,0,z,x,top+0.3,z,0.25);
      for(let l=1;l<=Lv;l++){const y=l*H;for(const z of[-BW,0,DZ,DZ+TW])bar(G,xc0,y,z,xc1,y,z,0.3);for(const x of cx)bar(G,x,y,-BW,x,y,DZ+TW,0.25);box(xc1-xc0,0.12,DEP,M.frame,G,(xc0+xc1)/2,y+0.06,(DZ+TW-BW)/2);}
      const s1=mesh(new THREE.BoxGeometry(xc1-xc0+1,0.05,DEP+1),M.slab,G,(xc0+xc1)/2,0.026,(DZ+TW-BW)/2);s1.castShadow=false;
      for(let k=0;k<ns;k++){const l=Math.floor(k/(2*cols)),r=k%(2*cols),c=Math.floor(r/2),zr=r%2?4.0+ISO.W/2:0.4+ISO.W/2,y=l*H+(l?0.12:0.05);
        container(G,ISO.f20,M.cool,xc0+c*CW+CW/2,y,zr,0,coolInterior);}
      roofCap=(o.chRoof===false)?0:4*cols;const nR=Math.min(nCh,roofCap);
      for(let i=0;i<nR;i++){const c=Math.floor(i/4),j=i%4;drycooler(G,6,2.3,2.4,xc0+c*CW+CW/2,top+0.12,-BW+1.35+j*2.95);}
      // headers from the cooling rack to every level of the IT rack
      for(let l=0;l<Lv;l++){const y=l*H+3.1;cylX(G,0.14,totalX-xc1+0.4,M.red,(xc1+totalX)/2,y,-BW+0.35);cylX(G,0.14,totalX-xc1+0.4,M.blue,(xc1+totalX)/2,y+0.35,-BW+0.35);}
      tot.roof+=nR;tot.cool+=ns;
      if(si===0){label(G,`Kjølereol: ${ns} kjølecontainere samlet, ${nR} tørrkjølere på taket`,(xc0+xc1)/2,top+3.2,zT-3);label(G,`IT-reol: ${ns} IT- og ${ns} kraftcontainere`,totalX/2,top+1.4,zT-3);
        dim(D,xc0,-BW-1.2,xc1,-BW-1.2,0.15,`Kjølereol ${mm(xc1-xc0)}`);}}
    else{roofCap=(o.chRoof===false)?0:6*bays;const nR=Math.min(nCh,roofCap);
      for(let i=0;i<nR;i++){const bb=Math.floor(i/6),j=i%6;drycooler(G,6,2.3,2.4,bb*BX+3.3+(j%3)*6.1,top+0.12,0.9+Math.floor(j/3)*3.4);}
      for(let bb=0;bb<bays;bb++){cylY(G,0.12,0,top+0.4,M.red,bb*BX+BX/2-0.4,-BW+0.4);cylY(G,0.12,0,top+0.4,M.blue,bb*BX+BX/2+0.4,-BW+0.4);}
      tot.roof+=nR;if(si===0)label(G,`Kjølere på taket: ${nR}`,totalX/2,top+3.2,2);}
    // remaining dry coolers on a ground yard beyond the stair tower, grouped per rack
    const nG=nCh-Math.min(nCh,roofCap);tot.ground+=nG;
    if(nG){const Y=grp(CH,0,0,si*(DEP+gapS)),perZ=Math.max(1,o.chR&&o.chR>1?Math.min(o.chR,8):Math.floor((DEP+0.6)/2.95)),xs=xc0-2.4-chD,cols2=Math.ceil(nG/perZ);
      const yp=mesh(new THREE.BoxGeometry(cols2*7.2+1,0.3,perZ*2.95+1),M2.conc,Y,xs-cols2*7.2/2+0.6,0.15,-BW+perZ*2.95/2);yp.castShadow=false;
      for(let i=0;i<nG;i++){const c=Math.floor(i/perZ),j=i%perZ;drycooler(Y,6,2.3,2.4,xs-3-c*7.2,0.3,-BW+1.35+j*2.95);}
      if(si===0){label(Y,`Kjølergård: ${nG} tørrkjølere samlet, ${chD} m fra reolen`,xs-cols2*3.6,3.4,zT-3);anchors[anchors.length-1].grp=Y;dim(D,xs+0.6,-BW-2.6,xs+0.6+chD,-BW-2.6,0.15,`${chD} m`);}}
    // stair tower (scaffold product: 2,57 × 1,40 m, 2,0 m lifts)
    const SWd=1.40,SL=2.57,stx0=-SWd-0.3,stx1=-0.3,stz0=-BW,stz1=-BW+SL,nl=Math.ceil(top/2.0);
    for(const x of[stx0,stx1])for(const z of[stz0,stz1])bar(G,x,0,z,x,nl*2.0+1.0,z,0.05,M.grey);
    for(let i=0;i<=nl;i++){const y=i*2.0;for(const x of[stx0,stx1])bar(G,x,y,stz0,x,y,stz1,0.05,M.grey);for(const z of[stz0,stz1])bar(G,stx0,y,z,stx1,y,z,0.05,M.grey);
      if(i<nl){const left=i%2===0,fx=left?stx0+0.34:stx1-0.34;flight(G,fx,left?stz0+0.3:stz1-0.3,left?stz1-0.3:stz0+0.3,y,y+2.0,0.64);box(SWd,0.06,0.3,M.grey,G,(stx0+stx1)/2,y+2.0,left?stz1-0.15:stz0+0.15);}
      railZ(G,stz0,stz1,y,stx0);}
    if(si===0)label(G,'Trappetårn 2,57 × 1,40 m, løft 2,0 m (stillasprodukt)',(stx0+stx1)/2,nl*2.0+1.6,(stz0+stz1)/2);
    // lift tower, platform, hoist, gate
    for(const x of[lx0,lcx,lx1])for(const z of[DZ,DZ+TW])bar(G,x,0,z,x,top+3,z,0.3);
    for(const z of[DZ,DZ+TW])bar(G,lx0,top+3,z,lx1,top+3,z,0.4);for(const x of[lx0,lx1])bar(G,x,top+3,DZ,x,top+3,DZ+TW,0.4);
    for(const x of[lcx-5,lcx+5])box(0.8,0.6,TW-0.6,M.power,G,x,top+2.6,zT);
    const plat=grp(G,lcx,0.05,zT);box(15,0.3,TW-0.3,M.frame,plat,0,0.15,0);for(const z of[-0.8,0.8])box(15,0.1,0.12,M.bus,plat,0,0.35,z);
    box(1.0,1.0,1.6,M.power,plat,7.0,0.8,0);cylZ(plat,0.3,1.2,M.grey,6.3,0.8,0);
    const cables=[];for(const x of[-5,5])for(const z of[-1.2,1.2]){const c=mesh(new THREE.CylinderGeometry(0.03,0.03,1,6).translate(0,0.5,0),M.black,plat,x,0.3,z,false);cables.push(c);}
    plat.userData={cables,top:top+2.3};
    bar(G,lx1+0.2,0,DZ-0.3,lx1+0.2,4.3,DZ-0.3,0.35);bar(G,lx1+0.2,0,DZ+TW+0.3,lx1+0.2,4.3,DZ+TW+0.3,0.35);bar(G,lx1+0.2,4.3,DZ-0.3,lx1+0.2,4.3,DZ+TW+0.3,0.35);
    // truck apron in front of the gate: long enough for the whole vehicle to stand clear of the service road
    const ap=mesh(new THREE.BoxGeometry(apron-roadW/2+0.6,0.04,Math.max(8,DZ+TW+2)),M2.road,G,gateX+(apron-roadW/2)/2,0.03,zT-1);ap.castShadow=false;
    for(const e of[-1,1]){const ln=mesh(new THREE.BoxGeometry(apron-roadW/2-1,0.02,0.12),M2.line,G,gateX+(apron-roadW/2)/2,0.06,zT+e*1.6);ln.castShadow=false;}
    containerTruck(G,lx1+15.9,zT);
    // swept path: leaving the gate and turning onto the service road (reversing in follows the same envelope)
    const sp=sweptMesh(G,simTruck(gateX+axOff,zT,0,[['S',0.4],['A',Rr,Math.PI/2],['S',10]]),si===0?'Sporingskurve vogntog 16,5 m: rygger inn til porten':null);
    // smallest gap that lets the next rack load at the same time: swept envelope must clear a truck parked at the next gate
    let zmax=-1e9;for(const f of sp.fp)for(const q of[...f.tr,...f.tl])if(q[0]<gateX+axOff+VEH.wb+VEH.fo+0.2)zmax=Math.max(zmax,q[1]);minGap=Math.max(minGap,zmax-zT+VEH.w/2+0.5-DEP);
    if(si===0){label(G,'Tunglastheis, Lödige OLYMPUS-type: inntil 20 t, 8 stopp, 30 m',lcx,top+4,zT);label(G,'Port for uttak',lx1+0.4,4.8,zT);label(G,'Overføringsdekk med skinner',totalX/2,2.2+(Lv>1?H:0),DZ+TW/2);
      label(G,`Oppstillingsplass ${mm(apron-roadW/2)} foran porten`,gateX+(apron-roadW/2)/2,1.2,zT-4.5);
      label(G,'Konsept: krever egen brann- og konstruksjonsvurdering',totalX/2,top+5.5,DZ+TW);person(G,lx1+3,DZ+TW+1.5);
      dimV(D,-BW-0.8,-BW,0,H,'4,0 m etasjehøyde');dimV(D,-BW-2.2,-BW,0,top,mm(top));dim(D,0,DZ+TW+1.0,BX,DZ+TW+1.0,0.15,mm(BX)+' fag');
      dim(D,lx0,DZ-1.0,lx1,DZ-1.0,0.15,mm(lx1-lx0)+' heissjakt');dim(D,lx1+0.6,DZ,lx1+0.6,DZ+TW,0.15,mm(TW));dim(D,stx0,stz1+0.6,stx1,stz1+0.6,0.15,'1,40 m');dim(D,stx0-0.6,stz0,stx0-0.6,stz1,0.15,'2,57 m');
      dim(D,gateX,zT-3.2,gateX+apron-roadW/2,zT-3.2,0.15,`${mm(apron-roadW/2)} oppstilling`);
      const sl=slots.find(q=>q.l===Lv-1&&q.b===0)||slots[0],mv=container(G,L,M.it,sl.x,sl.y,sl.z,0);mv.visible=false;
      cur.demo={mv,slot:sl.it,plat,t:-1,pts:[[sl.x,sl.y,sl.z],[sl.x,sl.y,zT],[lcx,sl.y,zT],[lcx,0.4,zT],[lx1+7.95,1.45,zT]],platY:sl.y-0.3};}
    if(si>0)dim(D,lx1+2,(si-1)*(DEP+gapS)+DZ+TW,lx1+2,si*(DEP+gapS)-BW,0.15,`${mm(gapS)} mellom reolene`);
    svcZ1=si*(DEP+gapS)+DZ+TW;}
  // service road along all gates (continues to the internal drive in the support plan)
  const xr=gateX+apron,zr0=-BW-4,zr1=svcZ1+2;const rd=mesh(new THREE.BoxGeometry(roadW,0.04,zr1-zr0),M2.road,P,xr,0.032,(zr0+zr1)/2);rd.castShadow=false;
  for(const e of[-1,1]){const ln=mesh(new THREE.BoxGeometry(0.12,0.02,zr1-zr0),M2.line,P,xr+e*(roadW/2-0.2),0.062,(zr0+zr1)/2);ln.castShadow=false;}
  label(P,`Servicevei ${f1(roadW)} m langs portene`,xr,1.2,(zr0+zr1)/2);dim(D,xr-roadW/2,zr0+1.5,xr+roadW/2,zr0+1.5,0.15,mm(roadW));
  cur.svc={x:xr,w:roadW,z0:zr0,z1:zr1,apronA:S*(apron-roadW/2)*Math.max(8,DZ+TW+2)};
  const gapOk=S<2||gapS>=minGap-0.05;
  cur.extraInfo=`Stablet oppbygning: ${n} enheter i ${S} ${S>1?'reoler':'reol'} med ${Lv} etasjer (${per.join(' + ')} enheter). Etasjehøyde ${String(H).replace('.',',')} m, totalt ca. ${fmt0(top+3)} m med heis. ${func?`IT og kraft står samlet i IT-reolen, og alle ${tot.cool} kjølecontainerne er samlet i en egen kjølereol mellom trappetårnet og kjølergården, med samlerør til hver etasje.`:'Hver enhet har sin egen kjølecontainer på enden av faget.'} Tørrkjølere: ${tot.roof} på tak og ${tot.ground} samlet på bakken${tot.ground?`, ${chD} m fra reolen`:''}. Foran hver heisport er det ${mm(apron-roadW/2)} oppstillingsplass, så hele vogntoget (16,5 m) står utenfor serviceveien når containeren trekkes ut. Serviceveien er ${f1(roadW)} m. Sporingskurven er beregnet med en enkel modell av trekkvogn og semitrailer (akselavstand 3,8 m, kingpin–boggi 8,3 m, svingradius bakaksel ${Rr} m), slik at ytre radius blir ca. 12,5 m. Kurven er tegnet for utkjøring; ved rygging inn følger vogntoget omtrent samme felt.${S>1?` Mellom reolene er det ${mm(gapS)}. ${minGap<=0.5?'Sporingskurven går klar av en bil som står parkert ved naboporten, så to biler kan laste samtidig. Mellomrommet styres da av brannskille, rømning og drift, ikke av kjøringen.':`For at to biler skal kunne laste samtidig ved naboporter trengs minst ca. ${mm(minGap)}${gapOk?', og det er oppfylt.':'. Det er ikke oppfylt nå: øk mellomrommet.'}`}`:''} Uttak: containeren trekkes ut på overføringsdekket, vinsjes inn på heisplattformen, senkes og trekkes ut gjennom porten til vogntoget. Alt er mitt konsept og krever konstruksjons- og brannvurdering (TEK17 kap. 10 og 11) og avklaring med Armada om kjøling, kabling og vekt.`;
  return P;}
let roadTight=true, genAt='row', genDist=4, genAlong=1, genRot=0, roadPos='front', roadEnd='circle', genType='compact', trafoDist=10, trafoGroup=3, showFence=true, supDist=12, stackH=10, showSup=true, showZones=true, genMode='unit', fuelH=24, nbDist=30, roadW=6;
const fMVA=v=>String(Math.round(v*100)/100).replace('.',',');
const fmt0=v=>Math.round(v).toLocaleString('no'), f1=v=>String(Math.round(v*10)/10).replace('.',',');
const M2={swept:new THREE.MeshBasicMaterial({color:0xe0912b,transparent:true,opacity:0.28,depthWrite:false,side:THREE.DoubleSide}),fence:new THREE.MeshStandardMaterial({color:0x8d9493,metalness:.5,roughness:.5,transparent:true,opacity:.28,side:THREE.DoubleSide,depthWrite:false}),road:std(0x3b3f42,0,.95),line:new THREE.MeshBasicMaterial({color:0xf4f4f0}),tank:std(0xd9dcd8,.4,.45),nb:std(0xbfc4c0,.1,.85),bund:std(0x9aa09c,0,.9),conc:std(0xb4b1a9,0,.95),red:new THREE.MeshBasicMaterial({color:0xd9483b})};
const GEN={cont:{unit:{gMVA:2.75,gMW:2.2,gLen:ISO.f40,gW:ISO.W,gH:ISO.HC,gName:'40 fots container (Cat 3516C-klasse)'},central:{gMVA:4,gMW:3.2,gLen:ISO.f45,gW:ISO.W,gH:3.2,gName:'45 fots container'}},
  compact:{unit:{gMVA:3,gMW:2.4,gLen:7.6,gW:3.0,gH:3.4,gName:'kompakt kapsling rundt Cummins C3000 D5 (åpent aggregat 5,67 × 2,31 × 2,71 m)'},central:{gMVA:4,gMW:3.2,gLen:8.3,gW:2.8,gH:3.4,gName:'kompakt kapsling rundt mtu 20V4000 DS4000 (åpent aggregat 6,34 × 1,81 × 2,42 m)'}}};
const TPL=new Map();
// Én Leviathan-enhet i fane 4-koordinater (x langs containerne fra fronten, z på tvers, y opp; bakkenivå y=0).
export function leviathanModel(opts,{light=true,trafo=true}={}){const o={...opts,units:1,levels:1,mirrorRow:false,mirrorAlt:'none',copies:[],moves:undefined},key=JSON.stringify([o,light,trafo]);if(TPL.has(key))return TPL.get(key);
 const T={id:'leviathan',opts:o,skins:[],cut:[],doors:[],lifts:[],dimGroups:[],movs:[],feeds:[],racks:[],chYard:null,coolN:0,forceLight:light},keep=cur,gA=genAt;cur=T;genAt='none';let g;try{g=buildLeviathan(o);}finally{cur=keep;genAt=gA;anchors.length=0;}
 for(const d of T.dimGroups){d.visible=false;d.parent?.remove(d);}
 if(trafo){const n=Math.max(o.nIT??2,o.nPW??2),mva=n<=2?3.15*n/2:3.15,cnt=Math.ceil(1.77*n/2*(o.designPue??1.22)/.92/mva-1e-9),k=Math.sqrt(mva/3.15),tl=3.6*k,tw=2.6*k,W=ISO.W,cg=o.cGap||0,nB=(o.nIT??2)+(o.nPW??2),bw=nB*W+(nB-1)*cg,FZ=Math.max(13.6,bw+3.8),z0=FZ/2-bw/2,z1=FZ/2+bw/2,TG=new THREE.Group();TG.name='Trafo';g.add(TG);for(let i=0;i<cnt;i++){const zz=i%2?FZ+.9+tw/2+Math.floor(i/2)*(tw+1.2):-.9-tw/2-Math.floor(i/2)*(tw+1.2),xx=1.2+tl/2;box(tl+1.2,0.3,tw+1.0,M.slab||M.frame,TG,xx+0.4,0.15,zz);box(tl,2.7,tw,M.power,TG,xx,0.3+1.35,zz);box(1.2,2.2,1.0,M.panelBody,TG,xx+tl/2+0.8,1.4,zz);}}
 g.name='Armada_Leviathan_fane4';g.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});g.updateMatrixWorld(true);
 TPL.set(key,g);if(TPL.size>6)TPL.delete(TPL.keys().next().value);return g;}
export const LEVIATHAN_ISO=ISO;
const AUX=new Map();const auxBuild=(key,fn)=>{if(AUX.has(key))return AUX.get(key);const keep=cur;cur={skins:[],cut:[],doors:[],lifts:[],dimGroups:[],movs:[],feeds:[],racks:[],forceLight:true,light:true};const G=new THREE.Group();try{fn(G);}finally{cur=keep;anchors.length=0;}G.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});AUX.set(key,G);return G;};
// Aggregat som i fane 4: kompakt kapsling (container med eksosrør), bakkenivå y=0, sentrert.
export function gensetModel(){return auxBuild('genset',G=>genset(G,GEN.compact.unit.gLen,0,0));}
// Trafostasjon som i fane 4 (trafo på ramme), skalert til en stasjon med betongsokkel.
export function trafoStationModel(){return auxBuild('trafo',G=>{box(5.2,0.3,4.2,M.slab||M.frame,G,0,0.15,0);const t=trafo(G,0,0,2.4);t.position.y=0.3;});}
