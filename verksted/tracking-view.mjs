import {planeZ} from './clearance.mjs';
import * as THREE from 'three';
import {elevation,finishedElevation} from './engine.mjs';
import {toGeo} from './geo.mjs';
import {rect} from './spatial.mjs';
import {hull} from './roads.mjs';
// A small independent layer for continuous plan feedback. Detailed drive
// playback owns a separate layer and can be turned on without duplicating it.
export class RoadPreview{
 constructor(model,map){
  this.group=new THREE.Group();this.group.userData.noExport=true;model.scene.add(this.group);
  this.map=map.map;this.layer=L.layerGroup();
 }
 show(on){
  this.group.visible=!!on;
  if(on&&!this.map.hasLayer(this.layer))this.layer.addTo(this.map);
  if(!on&&this.map.hasLayer(this.layer))this.layer.remove();
 }
 clear(){
  this.layer.clearLayers();
  for(const o of this.group.children){o.geometry.dispose();o.material.dispose();}
  this.group.clear();
 }
 draw(sim,proposal,s,terrain,site,r){
  this.clear();
  const z=p=>finishedElevation(p.x,p.y,s,terrain,r)??elevation(p.x,p.y,s,terrain)??0;
  const line=(points,color,lift=.47,guide=false)=>{
   if(points.length<2)return;
   const geom=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(p.x,z(p)+lift,p.y)));
   const obj=new THREE.Line(geom,new THREE.LineBasicMaterial({color,transparent:true,opacity:guide?.98:.85,depthWrite:false,depthTest:!guide}));
   obj.renderOrder=guide?15:8;obj.userData.noExport=true;this.group.add(obj);
   if(site)L.polyline(points.map(p=>{const [lon,lat]=toGeo(p,site.origin);return [lat,lon];}),{weight:guide?2:1.2,color,opacity:.9,interactive:false}).addTo(this.layer);
  };
  if(sim){
   const frames=sim.frames,n=frames[0].wheels.length;
   for(const k of new Set([0,1,n-2,n-1])){
    line(frames.map(f=>f.wheels[k]),k<2?'#007e89':'#184465');
   }
   for(const event of sim.events){
    const first=Math.max(0,event.frame-1),last=Math.min(frames.length,Math.ceil(event.end/sim.step)+2);
    for(const k of new Set([0,1,n-2,n-1]))line(frames.slice(first,last).map(f=>f.wheels[k]),'#e33323',.55,true);
   }
  }
  if(proposal){
   const target=proposal.result;
   if(proposal.compact){
    const contour=target.road;
    line(contour,'#117aab',.75,true);
   }
   for(const id of proposal.ids){
    const u=r.units.find(p=>p.id===id),v=proposal.result.units.find(p=>p.id===id);
    const ring=rect(v,r.w+1,r.d+1),a=Math.atan2(v.y-u.y,v.x-u.x);
    const tip=t=>({x:v.x-5*Math.cos(a+t),y:v.y-5*Math.sin(a+t)});
    const major=!proposal.compact||id===proposal.outliers[0];
    line([...ring,ring[0]],major?'#005cff':'#468cb6',1,true);
    if(!major)continue;
    line([u,v,tip(.48),v,tip(-.48)],'#005cff',1,true);
   }
  }
 }
}

export class TrackingView{
 constructor(model,map){this.model=model;this.map=map;this.static=new THREE.Group();this.moving=new THREE.Group();model.scene.add(this.static,this.moving);this.mapStatic=L.layerGroup().addTo(map.map);this.mapMoving=L.layerGroup().addTo(map.map);}
 disposeGroup(group){group.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});group.clear();}
 clear(){this.disposeGroup(this.static);this.disposeGroup(this.moving);this.mapStatic.clearLayers();this.mapMoving.clearLayers();this.sim=null;this.last=null;}
 set(sim,s,terrain,site){this.clear();this.sim=sim;this.state=s;this.terrain=terrain;this.site=site;const z=p=>finishedElevation(p.x,p.y,s,terrain,this.model.result)??0,ll=p=>{const [lon,lat]=toGeo(p,site.origin);return [lat,lon];},verts=[],colors=[],ix=[];
 for(const f of sim.frames)for(const poly of f.sweeps){const at=verts.length/3,c=new THREE.Color(f.issues.length?'#d74b3e':'#26a8ad');for(const p of poly){verts.push(p.x,z(p)+.18,p.y);colors.push(c.r,c.g,c.b);}for(let i=1;i<poly.length-1;i++)ix.push(at,at+i,at+i+1);}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(ix);const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.14,side:THREE.DoubleSide,depthWrite:false}));mesh.userData.noExport=true;this.static.add(mesh);
 for(let wheel=0;wheel<sim.frames[0].wheels.length;wheel++){const points=sim.frames.map(f=>new THREE.Vector3(f.wheels[wheel].x,z(f.wheels[wheel])+.23,f.wheels[wheel].y)),g=new THREE.BufferGeometry().setFromPoints(points),line=new THREE.Line(g,new THREE.LineBasicMaterial({color:wheel<4?'#204f66':'#804b28'}));this.static.add(line);if(site)L.polyline(sim.frames.map(f=>ll(f.wheels[wheel])),{color:wheel<4?'#204f66':'#804b28',weight:1,interactive:false}).addTo(this.mapStatic);}
 if(site){const skip=Math.max(1,Math.ceil(sim.frames.length/600));for(let i=0;i<sim.frames.length;i+=skip){const f=sim.frames[i],last=sim.frames[Math.max(0,i-skip)],bad=sim.frames.slice(Math.max(0,i-skip),i+1).some(f=>f.issues.length);for(let j=0;j<f.sweeps.length;j++)L.polygon(hull([...f.sweeps[j],...last.sweeps[j]]).map(ll),{color:bad?'#d74b3e':'#26a8ad',weight:0,fillOpacity:.16,interactive:false}).addTo(this.mapStatic);}for(const e of sim.events)L.circleMarker(ll(e.point),{radius:4,color:'#c33e30'}).bindTooltip(e.at.toFixed(1)+' m · '+e.issues.join(', ')).on('click',()=>this.onSeek?.(e.at)).addTo(this.mapStatic);}
 this.boxes=sim.frames[0].bodies.map((b,i)=>{const box=this.model.box(this.moving,b.id,0,0,0,b.length,b.width,i===2?.2:s.vehicle.height,i===0?'#246e83':i===1?'#dba944':'#657175');return box;});this.wheels=Array.from({length:sim.frames[0].wheels.length},()=>this.model.box(this.moving,'Hjul',0,0,0,1,.3,1,'#263238'));if(site)this.mapBodies=sim.frames[0].bodies.map(()=>L.polygon([],{color:'#204f66',weight:2,fillOpacity:.9,interactive:false}).addTo(this.mapMoving));this.show(0,false);
 }
 show(at,follow){if(!this.sim)return;let lo=0,hi=this.sim.frames.length-1;while(lo<hi){const mid=Math.floor((lo+hi)/2);if(this.sim.frames[mid].at<at)lo=mid+1;else hi=mid;}const index=lo,f=this.sim.frames[index],z=p=>finishedElevation(p.x,p.y,this.state,this.terrain,this.model.result)??0;
 f.bodies.forEach((b,i)=>{this.boxes[i].position.set(b.x,z(b)+(i===2?.6:this.state.vehicle.height/2+.25),b.y);this.boxes[i].rotation.y=-b.angle;const vertical=f.vertical?.bodies[i];this.boxes[i].visible=!f.vertical||!!vertical;if(vertical){if(!this.boxes[i].userData.clearance){this.boxes[i].geometry.dispose();const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(24),3));g.setIndex([0,2,1,0,3,2,4,5,6,4,6,7,0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7]);this.boxes[i].geometry=g;this.boxes[i].userData.clearance=true;}const a=this.boxes[i].geometry.attributes.position;for(let k=0;k<8;k++){const p=b.polygon[k%4];a.setXYZ(k,p.x,planeZ(vertical,p)+(k<4?vertical.lower:vertical.upper),p.y);}a.needsUpdate=true;this.boxes[i].geometry.computeVertexNormals();this.boxes[i].geometry.computeBoundingSphere();this.boxes[i].position.set(0,0,0);this.boxes[i].rotation.set(0,0,0);}this.boxes[i].material.color.set(f.issues.length?'#bb5148':i===0?'#246e83':i===1?'#dba944':'#657175');if(this.site)this.mapBodies[i].setLatLngs(b.polygon.map(p=>{const [lon,lat]=toGeo(p,this.site.origin);return [lat,lon];})).setStyle({color:f.issues.length?'#b33c32':'#204f66'});});f.wheels.forEach((p,i)=>{this.wheels[i].visible=elevation(p.x,p.y,this.state,this.terrain)!=null;this.wheels[i].position.set(p.x,z(p)+.5,p.y);this.wheels[i].rotation.y=-f.axles[Math.floor(i/2)].angle-(i===2||i===3?f.steer*Math.PI/180:0);});if(follow&&this.last){const delta=new THREE.Vector3(f.rear.x-this.last.x,0,f.rear.y-this.last.y);this.model.camera.position.add(delta);this.model.controls.target.add(delta);}this.last=f.rear;return f;
 }
}
