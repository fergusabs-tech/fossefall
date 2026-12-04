// Eksport av 3D-modell: GLB (med farger og teksturer) og OBJ + MTL pakket i én ZIP.
// Koordinater i meter, Y opp. Usynlige objekter, etiketter og hjelpeobjekter tas ikke med.
import * as THREE from 'three';
import {GLTFExporter} from './vendor/GLTFExporter.js';

const keep=o=>o.visible&&!o.isSprite&&!o.userData?.noExport;
function pruned(root,name,meta={}){const saved=[];root.traverse(o=>{saved.push([o,o.userData]);o.userData=o.userData?.noExport?{noExport:true}:{};});let c;try{c=root.clone(true);}finally{for(const [o,u] of saved)o.userData=u;}c.name=name;c.userData={units:'metres',upAxis:'Y',source:'Fossefall Modulverksted · Armada Leviathan (fane 4)',status:'Konsept. Mål og grensesnitt er ikke verifisert av leverandør.',...meta};
 const prune=n=>{for(const ch of [...n.children]){if(!keep(ch))n.remove(ch);else{const nx=ch.userData?.noExport;ch.userData=nx?{noExport:true}:{};prune(ch);}}};prune(c);c.updateMatrixWorld(true);return c;}

export async function toGLB(root,name='Fossefall',meta){const c=pruned(root,name,meta);return new GLTFExporter().parseAsync(c,{binary:true,onlyVisible:true,maxTextureSize:1024});}

const safe=s=>(s||'obj').replace(/[^A-Za-z0-9_\-æøåÆØÅ]/g,'_');
// OBJ med normaler og ett materiale per farge (MTL). Instanser (trær o.l.) skrives ut som egne objekter.
export function toOBJ(root,name='Fossefall',meta){const c=pruned(root,name,meta);const o=['# '+name+' · Fossefall Modulverksted','# Meter, Y opp. Konsept – ikke leverandørverifisert.','mtllib '+safe(name)+'.mtl'],mats=new Map(),v=new THREE.Vector3(),n=new THREE.Vector3(),nm=new THREE.Matrix3();let vo=1,no=1;
 const matName=m=>{if(!m)return 'standard';const col=m.color?'#'+m.color.getHexString(THREE.SRGBColorSpace):'#cccccc',op=m.transparent?Math.round((m.opacity??1)*100)/100:1,k=col+'_'+op;if(!mats.has(k))mats.set(k,{name:'m'+mats.size+'_'+col.slice(1),col,op});return mats.get(k).name;};
 const emit=(mesh,matrix,label)=>{const g=mesh.geometry,p=g.attributes.position;if(!p)return;const nr=g.attributes.normal,idx=g.index;nm.getNormalMatrix(matrix);o.push('o '+safe(label));
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(matrix);o.push(`v ${v.x.toFixed(4)} ${v.y.toFixed(4)} ${v.z.toFixed(4)}`);}
  if(nr)for(let i=0;i<nr.count;i++){n.fromBufferAttribute(nr,i).applyMatrix3(nm).normalize();o.push(`vn ${n.x.toFixed(3)} ${n.y.toFixed(3)} ${n.z.toFixed(3)}`);}
  const flip=matrix.determinant()<0,mlist=Array.isArray(mesh.material)?mesh.material:[mesh.material],groups=g.groups.length?g.groups:[{start:0,count:idx?idx.count:p.count,materialIndex:0}];
  for(const gr of groups){o.push('usemtl '+matName(mlist[gr.materialIndex]||mlist[0]));for(let i=gr.start;i<gr.start+gr.count;i+=3){let a=idx?idx.getX(i):i,b=idx?idx.getX(i+1):i+1,c2=idx?idx.getX(i+2):i+2;if(flip)[b,c2]=[c2,b];o.push(nr?`f ${a+vo}//${a+no} ${b+vo}//${b+no} ${c2+vo}//${c2+no}`:`f ${a+vo} ${b+vo} ${c2+vo}`);}}
  vo+=p.count;if(nr)no+=nr.count;};
 c.traverse(m=>{if(!m.isMesh||!keep(m))return;if(m.isInstancedMesh){const im=new THREE.Matrix4(),w=new THREE.Matrix4();for(let i=0;i<m.count;i++){m.getMatrixAt(i,im);w.multiplyMatrices(m.matrixWorld,im);emit(m,w,(m.name||'instans')+'_'+i);}}else emit(m,m.matrixWorld,m.name||m.parent?.name||'del');});
 const mtl=['# Materialer · '+name];for(const m of mats.values()){const h=parseInt(m.col.slice(1),16),c3={r:(h>>16&255)/255,g:(h>>8&255)/255,b:(h&255)/255};mtl.push('newmtl '+m.name,`Kd ${c3.r.toFixed(3)} ${c3.g.toFixed(3)} ${c3.b.toFixed(3)}`,'Ka 0 0 0','Ks 0.05 0.05 0.05',`d ${m.op}`,'illum 2','');}
 return {obj:o.join('\n'),mtl:mtl.join('\n')};}

// Minimal ZIP (lagret, ukomprimert) for å levere .obj og .mtl som én fil.
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
const crc32=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;};
export function zip(files){const enc=new TextEncoder(),parts=[],central=[];let off=0;
 for(const [name,data] of files){const nb=enc.encode(name),db=typeof data==='string'?enc.encode(data):new Uint8Array(data),cr=crc32(db),h=new DataView(new ArrayBuffer(30));
  h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);h.setUint32(14,cr,true);h.setUint32(18,db.length,true);h.setUint32(22,db.length,true);h.setUint16(26,nb.length,true);
  parts.push(new Uint8Array(h.buffer),nb,db);const cd=new DataView(new ArrayBuffer(46));cd.setUint32(0,0x02014b50,true);cd.setUint16(4,20,true);cd.setUint16(6,20,true);cd.setUint16(8,0x0800,true);cd.setUint32(16,cr,true);cd.setUint32(20,db.length,true);cd.setUint32(24,db.length,true);cd.setUint16(28,nb.length,true);cd.setUint32(42,off,true);central.push(new Uint8Array(cd.buffer),nb);off+=30+nb.length+db.length;}
 const cs=central.reduce((a,b)=>a+b.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
 return new Blob([...parts,...central,new Uint8Array(e.buffer)],{type:'application/zip'});}

export function objZip(root,name,meta){const {obj,mtl}=toOBJ(root,name,meta),b=safe(name);return zip([[b+'.obj',obj],[b+'.mtl',mtl],['LESMEG.txt',`${name}\nFossefall Modulverksted · Armada Leviathan-enhet fra fane 4.\nEnheter: meter. Y er opp.\nOBJ har farger via MTL (ingen teksturer). Bruk GLB-filen for teksturer og PBR-materialer.\nKonsept – mål og grensesnitt er ikke verifisert av leverandør.\n`]]);}
