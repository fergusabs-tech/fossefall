import {driftParts,arrivalParts} from './arrival-form.mjs';
import {plateLabel} from './plate-snap.mjs';
import {GLTFExporter} from './vendor/GLTFExporter.js';
import {rect} from './spatial.mjs';
import {civilScene} from './civil-scene.mjs';
import {finishedElevation} from './engine.mjs';
import {clearanceVolumes,buildingVolume} from './clearance.mjs';
import {roadScene} from './roads-scene.mjs';
import * as THREE from 'three';
import {OrbitControls} from './vendor/OrbitControls.js';
import {RoomEnvironment} from './vendor/addons/environments/RoomEnvironment.js';
import {elevation,transform} from './engine.mjs';
import {inPolygons,localPolygons,toLocal,toGeo} from './geo.mjs';
import {terrainMap,worldPixel,mapFrame} from './map-texture.mjs';
import {noiseColor} from './noise.mjs';
import {allTrees,treeConflict} from './trees.mjs';import {leviathanModel,gensetModel} from './leviathan-model.mjs';import {armadaGeometry} from './layout.mjs';import {naturalPoints} from './editor-context.mjs';
// V0.18: tegnestil for presentasjonen (samme uttrykk som aksonometriene i designmanualen):
// hvite volumer, tynne mørke linjer og aksentfargen #5d788f som eneste farge (GPU-containerne).
const TEGN_LINJE=new THREE.LineBasicMaterial({color:0x282b26,transparent:true,opacity:.55});
// Skog fra Kartverkets topokart: der kartet som ligger på terrenget viser skog (lys grønn), settes representative trær.
// Brukes når OpenStreetMap ikke har skogflater for området. Trær holdes unna anlegg, vei, sikringssone og utbyttingsspor.
function mapForestTrees(data,site,b,s,t,result,exchange){const c=data.canvas,fr=data.frame;if(!data.loaded)return [];let px;try{px=c.getContext('2d').getImageData(0,0,c.width,c.height).data;}catch{return [];}
 const inner=result.logistics?.securityInner?.length>2?[[result.logistics.securityInner]]:null,ex=(exchange||[]).flatMap(p=>p.poses.filter((_,i)=>i%4===0)),out=[];
 const area=(b.maxX-b.minX)*(b.maxY-b.minY),spacing=Math.max(7,Math.sqrt(area/6000));
 for(const p of naturalPoints(b,spacing,6000)){const w=worldPixel(toGeo(p,site.origin),fr.zoom),x=Math.floor(w.x-fr.tl.x),y=Math.floor(w.y-fr.tl.y);if(x<0||y<0||x>=c.width||y>=c.height)continue;
  let green=0;for(const [dx,dy] of [[0,0],[2,0],[-2,0],[0,2],[0,-2]]){const xx=Math.min(c.width-1,Math.max(0,x+dx)),yy=Math.min(c.height-1,Math.max(0,y+dy)),i=(yy*c.width+xx)*4,r=px[i],gg=px[i+1],bb=px[i+2];if(gg>=r+6&&gg>=bb+6&&gg>130&&gg<250)green++;}
  if(green<3)continue;if(inner&&inPolygons(p,inner))continue;if(ex.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<9))continue;if(treeConflict(p,s,result,site,t,true))continue;const ground=finishedElevation(p.x,p.y,s,t,result);if(ground==null)continue;
  out.push({x:p.x,y:p.y,ground,height:7+(p.variation??Math.random())*9,source:'Skog i Kartverkets topokart (representativt)'});if(out.length>=1500)break;}
 return out;}
// Tegnestil for den detaljerte Leviathan-modellen: materialene dempes mot papirfargen.
const TEGN_MAT=new WeakMap();
function tegnModell(g){g.traverse(o=>{if(!o.isMesh)return;const one=m=>{if(!m||!m.color)return m;if(TEGN_MAT.has(m))return TEGN_MAT.get(m);const c=m.color.clone(),l=c.r*.3+c.g*.59+c.b*.11,p=new THREE.Color('#f2f0e8').lerp(new THREE.Color(l,l,l),.55).lerp(c,.25),n=new THREE.MeshLambertMaterial({color:p,map:m.map||null,transparent:m.transparent,opacity:m.opacity,side:m.side});TEGN_MAT.set(m,n);return n;};o.material=Array.isArray(o.material)?o.material.map(one):one(o.material);});}
function tegnFarge(color){const c=new THREE.Color(color),hex='#'+c.getHexString();if(['#647e90','#5d788f'].includes(hex))return '#5d788f';const {r,g,b}=c;if(g>r+.06&&g>b+.02)return '#d9ddd0';if(b>r+.08&&b>g)return '#d3dde4';const l=.299*r+.587*g+.114*b;return new THREE.Color().setScalar(.9+.1*l);}
export class ModelView{
 constructor(canvas){
  this.canvas=canvas;this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));this.renderer.setClearColor(globalThis.FOSSEFALL_TEGNESTIL?'#f2f0e8':'#e6ecee');
  this.scene=new THREE.Scene();this.scene.add(new THREE.HemisphereLight(0xffffff,0x72818a,2.2));const sun=new THREE.DirectionalLight(0xffffff,2.8);sun.position.set(-60,110,-70);this.scene.add(sun);
  this.perspective=new THREE.PerspectiveCamera(38,1,.1,5000);this.orthographic=new THREE.OrthographicCamera(-100,100,100,-100,.1,5000);this.camera=this.perspective;this.controls=new OrbitControls(this.camera,canvas);this.controls.enableDamping=true;this.controls.maxPolarAngle=Math.PI*.49;this.controls.target.set(0,0,0);
  this.group=new THREE.Group();this.scene.add(this.group);this.resize=new ResizeObserver(()=>this.size());this.resize.observe(canvas.parentElement);this.size();
  const rayAt=e=>{const b=canvas.getBoundingClientRect(),ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1),this.camera);return ray;};
  canvas.addEventListener('pointerdown',e=>{this.pointerStart=[e.clientX,e.clientY];const ray=rayAt(e),hit=this.selectionGroup&&ray.intersectObjects(this.selectionGroup.children,true).find(h=>h.object.userData.handle),body=ray.intersectObjects(this.group.children,true).find(h=>this.isVisible(h.object)&&this.belongsToSelection(h.object));if((hit||body)&&['placement','rotation'].includes(this.editMode)&&!this.gizmoActive){const point=new THREE.Vector3();ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-(this.selected?.z||0)),point);this.dragOffset=this.editMode==='placement'?{x:this.selected.x-point.x,y:this.selected.y-point.z}:{x:0,y:0};this.dragSelection=true;this.dragPoint=null;this.onGestureStart?.();canvas.setPointerCapture(e.pointerId);}});
  canvas.addEventListener('pointermove',e=>{if(!this.dragSelection)return;const plane=new THREE.Plane(new THREE.Vector3(0,1,0),-(this.selected?.z||0)),point=new THREE.Vector3();if(rayAt(e).ray.intersectPlane(plane,point)){this.dragPoint={x:point.x+(this.dragOffset?.x||0),y:point.z+(this.dragOffset?.y||0)};if(this.handle){this.handle.position.x=this.dragPoint.x;this.handle.position.z=this.dragPoint.y;}if(performance.now()-(this.lastDragPreview||0)>16){this.lastDragPreview=performance.now();this.onSelectedPreview?.(this.dragPoint);}}});
  canvas.addEventListener('pointerup',e=>{if(this.dragSelection){this.dragSelection=false;canvas.releasePointerCapture(e.pointerId);const point=this.dragPoint;if(point)this.onSelectedMove?.(point);else this.onGestureCancel?.();this.dragPoint=null;return;}if(!this.onGroundClick||!this.ground||!this.pointerStart||Math.hypot(e.clientX-this.pointerStart[0],e.clientY-this.pointerStart[1])>5)return;const ray=rayAt(e);if(this.editMode==='object-select'){const object=ray.intersectObjects(this.group.children,true).find(hit=>hit.object.userData.entity&&this.isVisible(hit.object));if(object){this.onEntityPick?.(object.object.userData.entity,e.shiftKey);return;}}const hit=ray.intersectObject(this.ground)[0];if(hit)this.onGroundClick({x:hit.point.x,y:hit.point.z});else if(['guide-edit','polygon-edit','drive-draw','placement','rotation','ruler'].includes(this.editMode)){const point=new THREE.Vector3(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),-this.controls.target.y);if(ray.ray.intersectPlane(plane,point))this.onGroundClick({x:point.x,y:point.z});}});
  canvas.addEventListener('dblclick',e=>{if(!['object-select','pan','probe','placement','rotation'].includes(this.editMode))return;const hit=rayAt(e).intersectObjects(this.group.children,true).find(h=>h.object.userData.entity&&this.isVisible(h.object));if(hit){e.preventDefault();this.onEnterEntity?.(hit.object.userData.entity);}});
  canvas.addEventListener('lostpointercapture',()=>{if(this.dragSelection)this.onGestureCancel?.();});
  canvas.addEventListener('pointercancel',()=>{this.dragSelection=false;this.dragPoint=null;this.onGestureCancel?.();});

  this.frame=()=>{if(this.canvas.clientWidth&&this.canvas.clientHeight&&this.canvas.getClientRects().length){this.controls.update();this.renderer.render(this.scene,this.camera);}requestAnimationFrame(this.frame);};this.frame();
 }

 isVisible(object){for(let o=object;o;o=o.parent)if(!o.visible)return false;return true;}
 belongsToSelection(object){const id=this.selected?.entity;if(!id)return false;for(let o=object;o&&o!==this.group;o=o.parent)if(o.userData.entity===id||(this.selected?.partner&&o.userData.entity===this.selected.partner.entity)||id.startsWith('plateGroup:')&&o.userData.plateGroup===id.slice(11)||id.startsWith('field:')&&o.userData.fieldId===id.slice(6))return true;return false;}
 entityNodes(entity){const nodes=[];this.group.traverse(o=>{if(o.userData.entity===entity||entity?.startsWith('plateGroup:')&&o.userData.plateGroup===entity.slice(11)||entity?.startsWith('field:')&&o.userData.fieldId===entity.slice(6))nodes.push(o);});return nodes.filter(o=>!nodes.some(n=>n!==o&&n.children.includes(o)));}
 beginPreview(entity){this.group.updateMatrixWorld(true);const nodes=[...this.entityNodes(entity),...(this.selected?.partner?this.entityNodes(this.selected.partner.entity):[])],anchors=entity.startsWith('plateGroup:')?this.result.units.filter(u=>u.plateGroup===entity.slice(11)).map(u=>u.id):entity.startsWith('field:')?[entity.slice(6),...this.result.units.filter(u=>u.fieldId===entity.slice(6)).map(u=>u.id)]:entity.startsWith('unit:')?[entity.slice(5)]:[];this.group.traverse(o=>{if(anchors.includes(o.userData.anchor))nodes.push(o);});this.previewNodes=nodes.map(o=>({o,matrix:o.matrixWorld.clone(),local:o.matrix.clone()}));}
 previewTransform(q,target){if(!this.previewNodes)this.beginPreview(q.entity);const delta=new THREE.Matrix4().makeTranslation(target.x,q.z||0,target.y).multiply(new THREE.Matrix4().makeRotationY(-(target.angle-q.angle))).multiply(new THREE.Matrix4().makeTranslation(-q.x,-(q.z||0),-q.y));for(const {o,matrix}of this.previewNodes){const local=o.parent.matrixWorld.clone().invert().multiply(delta).multiply(matrix);local.decompose(o.position,o.quaternion,o.scale);}this.showSelection({...q,...target},this.editMode);}
 cancelPreview(){this.pointerStart=null;for(const {o,local}of this.previewNodes||[])local.decompose(o.position,o.quaternion,o.scale);this.previewNodes=null;this.dragSelection=false;this.dragPoint=null;}
 saveIsolationCamera(){this.savedCamera={camera:this.camera,position:this.camera.position.clone(),target:this.controls.target.clone(),zoom:this.camera.zoom};}
 isolate(entity,focus=true){
  if(this.isolationVisibility)for(const [o,v]of this.isolationVisibility)o.visible=v;
  this.isolationVisibility=null;
  if(!entity){if(this.savedCamera){this.camera=this.savedCamera.camera;this.controls.object=this.camera;this.camera.position.copy(this.savedCamera.position);this.controls.target.copy(this.savedCamera.target);this.camera.zoom=this.savedCamera.zoom;this.camera.updateProjectionMatrix();this.savedCamera=null;}return;}
  const targets=this.entityNodes(entity);if(!targets.length)return;
  if(!this.savedCamera)this.saveIsolationCamera();
  const keep=new Set();for(const t of targets){t.traverse(o=>keep.add(o));for(let o=t.parent;o;o=o.parent)keep.add(o);}
  this.isolationVisibility=[];this.group.traverse(o=>{this.isolationVisibility.push([o,o.visible]);if(!keep.has(o))o.visible=false;});
  if(focus){const box=new THREE.Box3();for(const t of targets)box.expandByObject(t);const center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3()),distance=Math.max(size.x,size.y,size.z,5)*1.6;this.controls.target.copy(center);this.camera.position.copy(center).add(new THREE.Vector3(distance,distance*.8,distance));this.camera.zoom=1;this.camera.updateProjectionMatrix();this.controls.update();}
 }

 // Samme lyssetting av metall og glass som i fane 4: romlys som refleksjon, bare på Leviathan-modellens materialer.
 litModel(g){if(globalThis.FOSSEFALL_TEGNESTIL)return g;try{if(!this.envTex){const pm=new THREE.PMREMGenerator(this.renderer);this.envTex=pm.fromScene(new RoomEnvironment(),.04).texture;pm.dispose();}const done=this.envDone||(this.envDone=new WeakSet());g.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material])if(m&&!done.has(m)&&'envMap' in m){m.envMap=this.envTex;m.envMapIntensity=.9;m.needsUpdate=true;done.add(m);}});}catch{}return g;}
 treeMeshes(g,trees,suffix=''){const trunk=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),this.mat('#87735a'),trees.length),crown=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),this.mat('#ffffff'),trees.length),pose=new THREE.Object3D();trunk.name='Traer_stammer'+suffix;crown.name='Traer_kroner'+suffix;for(const [i,tree]of trees.entries()){const variation=Math.abs(Math.sin(tree.x*12.9898+tree.y*78.233)*43758.5453)%1;pose.position.set(tree.x,tree.ground+tree.height*.28,tree.y);pose.rotation.set(0,0,0);pose.scale.set(.25,tree.height*.56,.25);pose.updateMatrix();trunk.setMatrixAt(i,pose.matrix);pose.position.y=tree.ground+tree.height*.7;pose.rotation.y=variation*Math.PI;pose.scale.set(tree.height*(.24+variation*.1),tree.height*(.32+variation*.12),tree.height*.28);pose.updateMatrix();crown.setMatrixAt(i,pose.matrix);crown.setColorAt(i,new THREE.Color(tree.source==='Plantingsskisse'?'#3e8067':'#597649').multiplyScalar(.85+variation*.3));}trunk.instanceMatrix.needsUpdate=true;crown.instanceMatrix.needsUpdate=true;g.add(trunk,crown);return [trunk,crown];}
 showPlateFeedback(feedback,units=[]){if(this.plateFeedbackGroup){this.plateFeedbackGroup.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();});this.scene.remove(this.plateFeedbackGroup);}const g=new THREE.Group();this.plateFeedbackGroup=g;this.scene.add(g);for(const u of units){const r=rect(u,u.envelopeW+1,u.envelopeD+1);this.path(g,'Valgte_plater',[...r,r[0]].map(p=>[p.x,p.y,(u.z||0)+.5]),'#147a9b',.1,true);}if(!feedback)return;const f=feedback,color=f.overlap||f.tooClose?'#bd354e':f.snapped?'#00875e':'#166ac1',z=Math.max(f.zA,f.zB)+.65,height=this.canvas.clientHeight||600,pixel=this.camera.isOrthographicCamera?(this.camera.top-this.camera.bottom)/(this.camera.zoom*height):2*this.camera.position.distanceTo(new THREE.Vector3(f.from.x,z,f.from.y))*Math.tan(this.camera.fov*Math.PI/360)/height;for(const [name,edge,c]of [['Kant_som_flyttes',f.sourceEdge,'#00a6c8'],['Kant_som_mottes',f.targetEdge,color]])this.path(g,name,edge.map(p=>[p.x,p.y,z]),c,pixel*2);this.path(g,'Fri_avstand',[[f.from.x,f.from.y,z],[f.to.x,f.to.y,z]],color,.09,true);for(const p of [f.from,f.to]){const marker=new THREE.Mesh(new THREE.SphereGeometry(pixel*3,8,6),new THREE.MeshBasicMaterial({color,depthTest:false}));marker.position.set(p.x,z,p.y);g.add(marker);}g.traverse(o=>{if(o.material)o.material.depthTest=false;o.renderOrder=105;});const label=g.children.find(o=>o.isSprite);if(label){const height=this.canvas.clientHeight||600,worldPerPixel=this.camera.isOrthographicCamera?(this.camera.top-this.camera.bottom)/(this.camera.zoom*height):2*this.camera.position.distanceTo(label.position)*Math.tan(this.camera.fov*Math.PI/360)/height;label.scale.set(260*worldPerPixel,34*worldPerPixel,1);label.position.y=z+3;label.center.set(.5,-.3);}}
 showSelection(q,mode){
  this.editMode=mode;this.selected=q;if(!['placement','rotation'].includes(mode)){this.dragSelection=false;this.dragPoint=null;}
  if(this.selectionGroup){this.selectionGroup.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();});this.scene.remove(this.selectionGroup);}
  this.selectionGroup=new THREE.Group();this.scene.add(this.selectionGroup);this.handle=null;if(!q||!['object-select','placement','rotation'].includes(mode))return;
  const z=q.z??0,w=q.pad?q.envelopeW+1:q.w||q.length||10,d=q.pad?q.envelopeD+1:q.d||q.depth||4,points=rect(q,w,d),ring=[...points,points[0]];
  this.path(this.selectionGroup,'Valgt_objekt',ring.map(p=>[p.x,p.y,z+.4]),'#007f98',.2);
  if(mode==='object-select')return;const reach=(q.w||q.length||10)/2+4,a=q.angle||0,x=mode==='rotation'?q.x+Math.cos(a)*reach:q.x,y=mode==='rotation'?q.y+Math.sin(a)*reach:q.y;
  const handle=new THREE.Mesh(new THREE.SphereGeometry(/^(drift|arrival|parking|gate):/.test(q.entity)?2.1:1.2,16,10),new THREE.MeshBasicMaterial({color:mode==='rotation'?'#df8d23':'#007f98',depthTest:false}));handle.position.set(x,z+1.3,y);handle.userData.handle=true;handle.renderOrder=100;this.selectionGroup.add(handle);this.handle=handle;
  this.path(this.selectionGroup,'Redigeringsakse',[[q.x,q.y,z+.5],[x,y,z+.5]],'#007f98',.12,true);
  this.text(this.selectionGroup,mode==='rotation'?'↻':'↔',x,y,z+3,2);
 }
 size(){const r=this.canvas.parentElement.getBoundingClientRect();if(r.width<1||r.height<1)return;this.renderer.setSize(r.width,r.height,false);this.aspect=r.width/r.height;this.perspective.aspect=this.aspect;this.perspective.updateProjectionMatrix();if(this.result)this.fit(this.state.view,this.contextFit);}
 mat(color,opacity=1){if(globalThis.FOSSEFALL_TEGNESTIL)return new THREE.MeshLambertMaterial({color:tegnFarge(color),transparent:opacity<1,opacity,side:THREE.DoubleSide});return new THREE.MeshStandardMaterial({color,roughness:.85,metalness:.08,transparent:opacity<1,opacity,side:THREE.DoubleSide});}
 box(parent,name,x,y,z,w,d,h,color){const geo=new THREE.BoxGeometry(w,h,d),o=new THREE.Mesh(geo,this.mat(color));o.position.set(x,z,y);o.name=name;if(globalThis.FOSSEFALL_TEGNESTIL&&w>.25&&d>.25&&h>.08){const e=new THREE.LineSegments(new THREE.EdgesGeometry(geo),TEGN_LINJE);e.raycast=()=>{};o.add(e);}parent.add(o);return o;}
 path(parent,name,points,color,width=.1,dashed=false){
  if(points.length<2)return;const vs=points.map(p=>new THREE.Vector3(p[0],p[2],p[1]));
  let o;if(dashed){const geo=new THREE.BufferGeometry().setFromPoints(vs);o=new THREE.Line(geo,new THREE.LineDashedMaterial({color,dashSize:1.5,gapSize:.8}));o.computeLineDistances();}
  else {const curve=new THREE.CurvePath();for(let i=1;i<vs.length;i++)curve.add(new THREE.LineCurve3(vs[i-1],vs[i]));o=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(8,points.length*4),width,5,false),this.mat(color));}
  o.name=name;parent.add(o);return o;
 }
 text(parent,txt,x,y,z,size=3,background=null){const c=document.createElement('canvas');c.width=512;c.height=96;const ctx=c.getContext('2d');if(background){ctx.fillStyle=background;ctx.fillRect(0,0,c.width,c.height);}ctx.fillStyle='#263e4d';ctx.font='500 42px Arial';ctx.textAlign='center';const textWidth=ctx.measureText(txt).width;if(textWidth>480)ctx.font='500 '+Math.floor(42*480/textWidth)+'px Arial';ctx.fillText(txt,256,65);const tex=new THREE.CanvasTexture(c);const o=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:false}));o.scale.set(size*5.3,size,1);o.position.set(x,z,y);o.name='label_'+txt;parent.add(o);}
 clear(){
  const disposed=new Set();
  const release=item=>{if(item&&!disposed.has(item)){disposed.add(item);item.dispose?.();}};
  this.group.traverse(o=>{
   if(o.isInstancedMesh)release(o);
   release(o.geometry);
   for(const material of Array.isArray(o.material)?o.material:[o.material]){
    release(material?.map);release(material);
   }
  });
  this.group.clear();
 }
 rebuild(result,s,c,t,site=null,noise=null){
  const revision=this.revision=(this.revision||0)+1;this.previewNodes=null;this.isolationVisibility=null;this.clear();this.result=result;this.state=s;const g=this.group,allBounds=[...(result.drift?.polygon||[]),...(result.arrival?.polygon||[]),...result.road,...(result.logistics?.securityOuter||[]),...(result.parking?.banks.flatMap(b=>b.polygon)||[])],B={minX:Math.min(result.bounds.minX,...allBounds.map(p=>p.x)),maxX:Math.max(result.bounds.maxX,...allBounds.map(p=>p.x)),minY:Math.min(result.bounds.minY,...allBounds.map(p=>p.y)),maxY:Math.max(result.bounds.maxY,...allBounds.map(p=>p.y))},pad=35;this.layoutBounds=B;const parcelPoints=site?.polygons?.flatMap(p=>p[0])||[],terrainBounds=parcelPoints.length?{minX:Math.min(B.minX,...parcelPoints.map(p=>p.x)),maxX:Math.max(B.maxX,...parcelPoints.map(p=>p.x)),minY:Math.min(B.minY,...parcelPoints.map(p=>p.y)),maxY:Math.max(B.maxY,...parcelPoints.map(p=>p.y))}:B;
  const imported=s.terrain==='import'&&t;const minX=imported?t.origin[0]:noise?Math.min(noise.bounds.minX,terrainBounds.minX-pad):terrainBounds.minX-pad,maxX=imported?t.origin[0]+(t.nx-1)*t.spacing:noise?Math.max(noise.bounds.maxX,terrainBounds.maxX+pad):terrainBounds.maxX+pad,minY=imported?t.origin[1]:noise?Math.min(noise.bounds.minY,terrainBounds.minY-pad):terrainBounds.minY-pad,maxY=imported?t.origin[1]+(t.ny-1)*t.spacing:noise?Math.max(noise.bounds.maxY,terrainBounds.maxY+pad):terrainBounds.maxY+pad;
  const positions=[],colors=[],indices=[],uv=[];const resolution=96,bounds={minX,maxX,minY,maxY},frame=site?mapFrame(site.origin,bounds):null;this.groundBounds=bounds;
  for(let j=0;j<=resolution;j++)for(let i=0;i<=resolution;i++){
   const x=minX+(maxX-minX)*i/resolution,y=minY+(maxY-minY)*j/resolution,z=finishedElevation(x,y,s,t,result);
   positions.push(x,z??-3,y);const original=elevation(x,y,s,t),delta=z==null||original==null?0:z-original;const col=new THREE.Color(z==null?'#d6dce0':Math.abs(delta)>.15?(delta>0?'#d6b98e':'#bf9c84'):site&&s.layers.mapTexture?'#ffffff':(globalThis.FOSSEFALL_TEGNESTIL?((i+j)%2?'#e9e6dc':'#edeae1'):((i+j)%2?'#cad8cb':'#cfdbd0')));colors.push(col.r,col.g,col.b);
   if(frame){const pixel=worldPixel(toGeo({x,y},site.origin),frame.zoom);uv.push((pixel.x-frame.tl.x)/frame.width,1-(pixel.y-frame.tl.y)/frame.height);}
  }
  for(let j=0;j<resolution;j++)for(let i=0;i<resolution;i++){
   const x=minX+(maxX-minX)*(i+.5)/resolution,y=minY+(maxY-minY)*(j+.5)/resolution;if(elevation(x,y,s,t)==null)continue;
   const a=j*(resolution+1)+i,b=a+1,cc=a+resolution+1,dd=cc+1;indices.push(a,cc,b,b,cc,dd);
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));if(frame)geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();const ground=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide}));ground.name='Terreng_'+s.terrain;g.add(ground);this.ground=ground;
  this.mapStatus=site?(s.layers.mapTexture?'Laster Kartverket-kart …':'Kartunderlag skjult'):'Importer en tomt for kartunderlag';
  if(site&&s.layers.mapTexture)terrainMap(site.origin,bounds).then(data=>{if(revision!==this.revision)return;const tex=new THREE.CanvasTexture(data.canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;ground.material.dispose();ground.material=new THREE.MeshBasicMaterial({map:tex,vertexColors:true,side:THREE.DoubleSide});this.mapStatus=data.failed?`Kartverket: ${data.failed} kartfliser mangler`:'© Kartverket · kart lagt på terrenget';if(s.layers.trees&&!(site.forestTrees?.length))try{const mt=mapForestTrees(data,site,bounds,s,t,result,this.exchange);this.mapTrees=mt.length;if(mt.length)this.treeMeshes(g,mt,'_skog_fra_kart');}catch{}this.onMapStatus?.(this.mapStatus);}).catch(()=>{if(revision===this.revision){this.mapStatus='Kartunderlag kunne ikke lastes';this.onMapStatus?.(this.mapStatus);}});
  if(noise&&s.layers.noise){const p=[],co=[],ind=[];for(const cell of noise.cells){const rgb=noiseColor(cell.value);if(!rgb)continue;const verts=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>({x:cell.x+a*noise.dx/2,y:cell.y+b*noise.dy/2}));const zs=verts.map(q=>elevation(q.x,q.y,s,t));if(zs.some(z=>z==null))continue;const start=p.length/3;verts.forEach((q,i)=>{p.push(q.x,zs[i]+.18,q.y);const color=new THREE.Color('rgb('+rgb.join(',')+')');co.push(color.r,color.g,color.b);});ind.push(start,start+2,start+1,start,start+3,start+2);}const ng=new THREE.BufferGeometry();ng.setAttribute('position',new THREE.Float32BufferAttribute(p,3));ng.setAttribute('color',new THREE.Float32BufferAttribute(co,3));ng.setIndex(ind);const mesh=new THREE.Mesh(ng,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:s.noiseOpacity,depthWrite:false,side:THREE.DoubleSide}));mesh.name='Stoypixels_konsept';mesh.renderOrder=2;mesh.userData.noExport=true;g.add(mesh);}
  if(s.layers.hazards&&site?.hazards){for(const source of site.hazards.sources){const polys=source.features.flatMap(f=>localPolygons(f.geometry,site.origin)),pos=[],ix=[];if(!polys.length)continue;const n=48,dx=(maxX-minX)/n,dy=(maxY-minY)/n;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=minX+(i+.5)*dx,y=minY+(j+.5)*dy;if(!inPolygons({x,y},polys))continue;const vs=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>({x:x+a*dx/2,y:y+b*dy/2})),zs=vs.map(q=>elevation(q.x,q.y,s,t));if(zs.some(z=>z==null))continue;const start=pos.length/3;vs.forEach((q,k)=>pos.push(q.x,zs[k]+.35,q.y));ix.push(start,start+2,start+1,start,start+3,start+2);}const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));hg.setIndex(ix);const hm=new THREE.Mesh(hg,new THREE.MeshBasicMaterial({color:source.color,transparent:true,opacity:.32,depthWrite:false,side:THREE.DoubleSide}));hm.name='NVE_aktsomhet_'+source.id;hm.userData.noExport=true;g.add(hm);}}
  if(s.layers.trees){const trees=allTrees(s,site,result).map(tree=>({...tree,ground:finishedElevation(tree.x,tree.y,s,t,result)})).filter(tree=>tree.ground!=null);if(trees.length)this.treeMeshes(g,trees);}

  // Metric grid follows the active terrain. Missing elevation is never extrapolated.
  const step=Math.max(10,Math.ceil((maxX-minX)/200)*10);
  if(!site||!s.layers.mapTexture)for(let x=Math.ceil(minX/step)*step;x<maxX;x+=step){let pts=[];for(let y=minY;y<=maxY;y+=(maxY-minY)/40){const z=elevation(x,y,s,t);if(z!=null)pts.push([x,y,z+.015]);}this.path(g,'Metrisk_rutenett',pts,'#b3c3b7',.015,true);}
  if(s.layers.roads){roadScene(this,result,s,t);civilScene(this,result,s,t);}
  if(site){
   for(const polygon of site.polygons)for(const ring of polygon)this.path(g,'Publisert_eiendomsomrade',ring.map(p=>[p.x,p.y,(elevation(p.x,p.y,s,t)??0)+.3]),'#bf8423',.16);

   for(const f of site.buildings?.features||[])for(const poly of localPolygons(f.geometry,site.origin)){const volume=buildingVolume(f,poly,p=>elevation(p.x,p.y,s,t));if(volume.bottom==null||volume.illustrationTop==null)continue;const shape=new THREE.Shape(poly[0].map(p=>new THREE.Vector2(p.x,-p.y)));for(const hole of poly.slice(1))shape.holes.push(new THREE.Path(hole.map(p=>new THREE.Vector2(p.x,-p.y))));const geometry=new THREE.ExtrudeGeometry(shape,{depth:volume.illustrationTop-volume.bottom,bevelEnabled:false});geometry.rotateX(-Math.PI/2);geometry.translate(0,volume.bottom,0);const mesh=new THREE.Mesh(geometry,this.mat('#a3adb3',.7));mesh.name=volume.top==null?'OSM_bygg_ANTATT_hoyde':'OSM_bygg_konservativ_terrengkonvolutt';g.add(mesh);}

  }
  const LEV=s.armada&&s.unitModel!=='boxes'?(()=>{try{const geo=armadaGeometry(s.armada),light=result.units.length>8||!!globalThis.FOSSEFALL_TEGNESTIL;const tpl=leviathanModel(s.armada,{light});this.litModel(tpl);return {geo,tpl,c:geo.modules.find(m=>m[0]==='C')};}catch(e){console.warn('Leviathan-modell feilet',e);return null;}})():null;this.unitModel=LEV?'leviathan':'boxes';
  for(const u of result.units){
   const unit=new THREE.Group();unit.name=u.id;unit.userData.entity="unit:"+u.id;unit.userData.fieldId=u.fieldId;unit.userData.plateGroup=u.plateGroup;unit.position.set(u.x,u.z,u.y);unit.rotation.y=-u.angle;g.add(unit);
   const w=u.pad.w,d=u.pad.d,cx=u.pad.x,cy=u.pad.y,sx=w/36.3,sy=d/13.6;
   if(s.layers.structure){
    if(!LEV)this.box(unit,'Betongdekke_konsept',cx,cy,-.15,w,d,.30,'#bdb8ae');
    for(let ix=-1;ix<=1;ix++)for(let iy=-1;iy<=1;iy++){
     const p=transform({x:cx+ix*w*.47,y:cy+iy*d*.45},u),terrainZ=elevation(p.x,p.y,s,t);if(terrainZ==null)continue;
     const length=Math.max(.20,u.z-terrainZ);this.box(unit,'Soyle_ikke_dimensjonert',cx+ix*w*.47,cy+iy*d*.45,-length/2,.45,.45,length,'#aaa49b');
    }
    if(!LEV)for(let x=-w/2;x<w/2;x+=6)this.path(unit,'Elementfuge',[[cx+x,cy-d/2,.015],[cx+x,cy+d/2,.015]],'#958e81',.025);
   }
   const modules=result.components[Number(u.id.slice(1))-1];
   if(LEV){const inst=LEV.tpl.clone(true),mc=modules.find(m=>m.id==='C'),fx=mc&&LEV.c&&Math.abs(mc.x-LEV.c[2])>.5?-1:1,fz=mc&&LEV.c&&Math.abs(mc.y-LEV.c[3])>.5?-1:1;inst.scale.set(fx,1,fz);inst.position.set(-LEV.geo.ox0*fx,0,-LEV.geo.oz0*fz);inst.userData.entity='unit:'+u.id;if(globalThis.FOSSEFALL_TEGNESTIL)tegnModell(inst);unit.add(inst);}
   if(!LEV)for(const m of modules){const part=new THREE.Group();part.userData.entity="module:"+u.id+":"+m.id;part.position.set(m.x,m.z||0,m.y);part.rotation.y=-m.angle;unit.add(part);this.box(part,m.id+'_illustrasjon',0,0,m.h/2,m.w,m.d,m.h,m.color).userData.entity='module:'+u.id+':'+m.id;
    if(m.id.startsWith('H')){if(s.coolingMode==='deck'){this.box(part,'Teknisk_dekke_UAVKLART',0,0,-.2,m.w+1,m.d+1,.3,'#b1b4b4');for(const x of [-m.w/2,m.w/2])for(const y of [-m.d/2,m.d/2])this.box(part,'Stotte_UAVKLART',x,y,-s.coolingHeight/2,.3,.3,s.coolingHeight,'#a1a6a8');}if(s.coolingMode==='canopy'){this.box(part,'Halvaapent_overbygg_LUFTSTROM_UAVKLART',0,0,s.coolingHeight+.1,m.w+2,m.d+2,.2,'#d7c1a2');for(const x of [-m.w/2-.5,m.w/2+.5])for(const y of [-m.d/2-.5,m.d/2+.5])this.box(part,'Overbygg_stolpe',x,y,s.coolingHeight/2,.2,.2,s.coolingHeight,'#a7a9a0');}}
    if(m.id.startsWith('H'))for(let k=0;k<4;k++){const fan=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,.07,10),this.mat('#465d69'));fan.position.set(-m.w*.34+k*m.w*.225,m.h+.05,0);part.add(fan);}
    if(s.layers.architecture&&['C','P'].includes(m.id[0])){this.box(part,'Arkitektur_takstudie',0,0,5.5,m.w+2,m.d+2,.18,'#d4d9d7');for(let x=-m.w/2;x<m.w/2;x+=.8)this.box(part,'Fallet_lamell',x,-m.d/2-.6,2.7,.11,.3,5.1,'#b49b7e');}
   }
   this.text(unit,u.id,11*sx,-2*sy,3.8,2.3);
   const outline=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2],[-w/2,-d/2]].map(p=>[p[0]+cx,p[1]+cy,.06]);this.path(unit,'Dynamisk_fundamentomriss',outline,'#536a78',.06,true);
   if(s.layers.technical){
    const C=modules.find(m=>m.id==='C'),P=modules.find(m=>m.id==='P'),K=modules.find(m=>m.id==='K');
    if(C&&P&&K)for(const [a,b,col] of [[K,C,'#359dcc'],[C,K,'#d4694f'],[P,C,'#d4a340'],...modules.filter(m=>/^[CP]\d/.test(m.id)).map(m=>[m,m.id[0]==='C'?K:C,m.id[0]==='C'?'#359dcc':'#d4a340']),...modules.filter(m=>m.id.startsWith('H')).map(m=>[m,K,'#37988c'])])this.path(unit,'Koblingsbehov_ikke_OEM_traselost',[[a.x,a.y,(a.z||0)+a.h+.5],[a.x,b.y,(a.z||0)+a.h+.5],[b.x,b.y,(b.z||0)+b.h+.5]],col,.1,true);
   }
  }
  if(s.layers.technical){
   for(const gen of result.generators||[]){const zz=finishedElevation(gen.x,gen.y,s,t,result);if(zz==null)continue;let box;if(LEV){box=this.litModel(gensetModel()).clone(true);box.name='Aggregat_'+gen.id;box.position.set(gen.x,zz+(gen.lift||0),gen.y);if(globalThis.FOSSEFALL_TEGNESTIL)tegnModell(box);g.add(box);}else box=this.box(g,'Aggregat_'+gen.id,gen.x,gen.y,zz+(gen.lift||0)+1.6,10,3,3.2,'#889ca2');box.rotation.y=-gen.angle;box.userData.entity="generator:"+gen.id;box.userData.anchor=gen.anchor;this.text(g,gen.id,gen.x,gen.y,zz+(gen.lift||0)+5,2);const tr=result.transformers.find(t=>t.unitId===gen.unitId);
    if(tr)this.path(g,'Aggregat_til_enhet',[[gen.x,gen.y,zz+(gen.lift||0)+1],[tr.x,tr.y,(result.units.find(u=>u.id===tr.unitId)?.z??zz)+1]],'#bd8749',.08,true);
   }
  }
  if(result.drift){
   const a=result.drift,building=new THREE.Group();
   building.name='D1_Driftsbygg_Setesdal';building.userData.entity='drift:D1';
   building.position.set(a.x,a.z,a.y);building.rotation.y=-a.angle;g.add(building);
   for(const p of driftParts(a)){
    let part;
    if(p.vertices){
     const geo=new THREE.BufferGeometry();
     geo.setAttribute('position',new THREE.Float32BufferAttribute(p.vertices,3));geo.computeVertexNormals();
     part=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:p.color,side:THREE.DoubleSide,roughness:.86}));
     part.name=p.name;part.castShadow=part.receiveShadow=true;building.add(part);
    }else part=this.box(building,p.name,p.x,p.y,p.z,p.b,p.l,p.h,p.color);
    part.userData.entity='drift:D1';
   }
   this.text(building,'D1 · DRIFT',0,0,a.h+2,3);
  }
  if(result.arrival?.placed){
   const a=result.arrival,building=new THREE.Group();building.name='Administrasjon_og_besokssenter';building.userData.entity='arrival:ADM';
   building.position.set(a.x,a.z,a.y);building.rotation.y=-a.angle;g.add(building);
   for(const p of arrivalParts(a)){
    const part=this.box(building,p.name,p.x,p.y,p.z,p.b,p.l,p.h,p.color);
    part.rotation.set(p.tilt,p.yaw||0,0);
    if(p.name!=='Gangforbindelse')part.userData.entity='arrival:ADM';
   }
   this.text(building,'ADM · BESØK',0,0,a.h+2,3);
  }
  for(const p of s.sketchPolygons){const line=[...p.points,p.points[0]].map(q=>[q.x,q.y,(elevation(q.x,q.y,s,t)??0)+.25]);this.path(g,p.name,line,'#8858a0',.15,true);}
  for(const o of clearanceVolumes(result,s,site,p=>elevation(p.x,p.y,s,t)).filter(o=>o.manual)){if(o.bottom==null||o.top==null)continue;const p=o.polygon[0],cx=p.reduce((n,p)=>n+p.x,0)/p.length,cy=p.reduce((n,p)=>n+p.y,0)/p.length,box=this.box(g,o.name,cx,cy,(o.bottom+o.top)/2,Math.hypot(p[1].x-p[0].x,p[1].y-p[0].y),Math.hypot(p[2].x-p[1].x,p[2].y-p[1].y),o.top-o.bottom,'#946b9b');box.rotation.y=-Math.atan2(p[1].y-p[0].y,p[1].x-p[0].x);}
  if(s.layers.noise&&noise?.source?.z!=null)this.text(g,`${s.noiseCount} aggregat · ${s.noiseLevel} dB(A)${s.noiseType==='pressure'?' / '+s.noiseRef+' m':' LwA'}`,noise.source.x,noise.source.y,noise.source.z+5,2.8);
 }
 fit(mode='3d',context=false){this.contextFit=context;
  if(!this.result)return;const B=context&&this.groundBounds?this.groundBounds:(this.layoutBounds||this.result.bounds),size=Math.max(B.maxX-B.minX+80,B.maxY-B.minY+80),cx=(B.minX+B.maxX)/2,cy=(B.minY+B.maxY)/2,zs=(this.result.units||[]).map(u=>u.base).filter(Number.isFinite),zc=zs.length?zs.reduce((a,b)=>a+b,0)/zs.length:0;
  this.camera=mode==='plan'?this.orthographic:this.perspective;this.controls.object=this.camera;this.controls.target.set(cx,zc,cy);
  if(mode==='plan'){const half=size*.56,aspect=this.aspect||1;this.camera.left=-half*Math.max(1,aspect);this.camera.right=-this.camera.left;this.camera.top=half/Math.min(1,aspect);this.camera.bottom=-this.camera.top;this.camera.zoom=1;this.camera.position.set(cx,zc+size*2,cy+.001);this.controls.enableRotate=false;}
  else{const factor=1/Math.min(1,this.aspect||1);this.camera.position.set(cx-size*.65*factor,zc+size*.8*factor,cy+size*.85*factor);this.controls.enableRotate=true;}
  this.camera.far=Math.max(5000,size*10);this.camera.updateProjectionMatrix();this.controls.update();
 }
 async exportGLB(){
  const copy=this.group.clone(true);copy.name='Fossefall_konsept_meter';copy.userData={units:'metres',upAxis:'Y',status:'Concept only; module dimensions, stacking and interfaces are not OEM verified.'};
  const prune=node=>{for(const child of [...node.children]){if(child.userData.noExport||child.isSprite||!child.visible)node.remove(child);else prune(child);}};prune(copy);copy.updateMatrixWorld(true);
  return new GLTFExporter().parseAsync(copy,{binary:true,onlyVisible:true});
 }
 exportOBJ(){
  this.group.updateMatrixWorld(true);let offset=1,out=['# Fossefall Modulverksted — CONCEPT ONLY','# Coordinates in metres. Y up. Unknown dimensions are illustrated.'];
  const exportObject=(o,matrix=o.matrixWorld)=>{if(o.userData.noExport||(!o.isMesh&&!o.isLine))return;const p=o.geometry.attributes.position,idx=o.geometry.index;out.push('o '+o.name.replace(/[^a-zA-Z0-9_-]/g,'_'));const v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(matrix);out.push(`v ${v.x.toFixed(4)} ${v.y.toFixed(4)} ${v.z.toFixed(4)}`);}if(o.isLine){for(let i=1;i<p.count;i++)out.push('l '+(i-1+offset)+' '+(i+offset));}else if(idx){for(let i=0;i<idx.count;i+=3)out.push(`f ${idx.getX(i)+offset} ${idx.getX(i+1)+offset} ${idx.getX(i+2)+offset}`);}else for(let i=0;i<p.count;i+=3)out.push(`f ${i+offset} ${i+1+offset} ${i+2+offset}`);offset+=p.count;};this.group.traverse(o=>{if(o.isInstancedMesh){for(let i=0;i<o.count;i++){const m=new THREE.Matrix4();o.getMatrixAt(i,m);exportObject(o,o.matrixWorld.clone().multiply(m));}}else exportObject(o);});return out.join('\n');
 }
}
