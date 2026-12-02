import {rect} from './spatial.mjs';
import {samplePath,inPolygons} from './geo.mjs';
import {accessAreas,gateClear} from './parking-edit.mjs';
import * as THREE from 'three';
import {finishedElevation,elevation} from './engine.mjs';
import {planeZ} from './civil.mjs';
export function civilScene(v,r,s,t){const c=r.civil,g=v.group,z=p=>finishedElevation(p.x,p.y,s,t,r),surface=(name,ring,color,lift=.12)=>{const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(ring.flatMap(p=>[p.x,(z(p)??0)+lift,p.y]),3));const indices=[];for(let i=1;i<ring.length-1;i++)indices.push(0,i,i+1);geo.setIndex(indices);geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,v.mat(color));mesh.name=name;g.add(mesh);};
 if(r.siteAccess?.suggestion)v.path(g,'Uavklart_forbindelse_til_kartlagt_vei',r.siteAccess.suggestion.map(p=>[p.x,p.y,(z(p)??0)+.3]),'#b77b3b',.2,true);
 for(const b of r.parking.banks){surface('Parkering_'+(b.external?'utenfor':'innenfor')+'_sikring',b.polygon,'#959f9d');for(const poly of accessAreas(b))surface('Parkering_tilkomst',poly,'#939e9f');for(const p of b.slots){surface('Bilplass_'+p.id,p.polygon,p.accessible?'#6c9ca7':b.external?'#a5b1ad':'#c0b08b',.16);v.path(g,'Bilplassmerking_'+p.id,[...p.polygon,p.polygon[0]].map(q=>[q.x,q.y,(z(q)??0)+.17]),'#fff3d0',.055);v.text(g,p.id+(p.accessible?' HC':''),p.x,p.y,(z(p)??0)+.4,.8);}}
 for(const gate of r.parking.gates){v.text(g,'PORT '+gate.id,gate.x,gate.y,(z(gate)??0)+3,1.4);const points=[-1,1].map(side=>({x:gate.x+side*Math.cos(gate.angle)*gate.width/2,y:gate.y+side*Math.sin(gate.angle)*gate.width/2}));for(const p of points)v.box(g,'Portstolpe_'+gate.id,p.x,p.y,(z(p)??0)+1.2,.3,.3,2.4,'#b99145');v.path(g,'Portbom_'+gate.id,points.map(p=>[p.x,p.y,(z(p)??0)+1.5]),'#c69c44',.1);}
 for(const p of c.pads){if(c.active&&p.workOffset>0){const ring=rect(p,p.w+2*p.workOffset,p.d+2*p.workOffset),points=samplePath([...ring,ring[0]],2);if(points.every(q=>!c.parcel||inPolygons(q,c.parcel)))v.path(g,'Arbeidsflate_'+p.id,points.map(q=>[q.x,q.y,(z(q)??p.z)+.1]),'#b79c6b',.08,true);}const a=p.access;if(!a)continue;v.path(g,'Fundamenttilkomst_'+p.id,a.map(q=>[q.x,q.y,(z(q)??0)+.16]),p.accessGrade>s.maxGrade?'#bd5345':'#d8bd8b',.15,true);}
 const pts=c.utility.path.filter(p=>z(p)!=null);if(pts.length){v.path(g,'Kulvert_2m_fra_veikant_konsept',pts.map(p=>[p.x,p.y,z(p)-s.utilityDepth-s.utilityWidth/2]),'#277c9c',s.utilityWidth/2);v.path(g,'Kulvert_rontgen_trase',pts.map(p=>[p.x,p.y,z(p)+.3]),c.utility.conflicts?'#ba7043':'#2889a3',.15,true);}
}
