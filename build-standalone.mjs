// Run with Node from the checkout. Reuse the parent import map in the 1:1 frame.
import {readFileSync,writeFileSync} from 'node:fs';
import {dirname,join} from 'node:path/posix';
const read=name=>readFileSync(new URL('./'+name,import.meta.url),'utf8').replace(/\r/g,'').replace(/\n?$/,'\n');
const b64=s=>Buffer.from(s).toString('base64');
const imports={},files=new Set(['app2.mjs','vendor/three.module.js']);
for(const file of files){
 const src=read(file).replace(/((?:from\s*|import\s*\(?\s*)['"])\.\/([\w./-]+\.(?:js|mjs))(['"])/g,(_,lead,name,quote)=>{
  const target=join(dirname(file),name);
  files.add(target);
  return lead+'fossefall/'+target+quote;
 });
 imports[file==='vendor/three.module.js'?'three':'fossefall/'+file]='data:text/javascript;base64,'+b64(src);
}
const html=read('index.html')
 .replace('href="./"','href="#"')
 .replace(/<link rel="stylesheet" href="vendor\/leaflet.css">[\s\S]*?<script src="vendor\/leaflet.js"><\/script>/,()=>'<style>'+read('vendor/leaflet.css')+'\n'+read('style.css')+'</style><script>'+read('vendor/leaflet.js')+'\n</script>')
 .replace('<script type="module" src="app2.mjs"></script>',()=>'<script>window.FOSSEFALL_1TIL1_B64="'+b64(read('datasenter-1til1.html').replace('const REF={scene:',()=> 'window.FOSSEFALL_SETESDAL='+read('setesdal-ref.json').trim()+';const REF={scene:'))+'";</script><script type="importmap">'+JSON.stringify({imports})+'</script><script type="module">import "fossefall/app2.mjs";</script>');
if(!html.includes('FOSSEFALL_1TIL1_B64')||html.includes('src="vendor/leaflet.js"'))throw Error('Kontroller malen');
writeFileSync(new URL('./enkeltfil.html',import.meta.url),html);
console.log('Moduler',files.size,'HTML',html.length);
