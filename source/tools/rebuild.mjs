// Regenerate nine layers from prepared geography, typography, LUUX UVs,
// pedestrian poses and materials. Rebuilding does not require a 3D editor.
import {spawnSync} from 'node:child_process';
import {mkdirSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
mkdirSync('.work',{recursive:true});
function run(bin,args){
 const p=spawnSync(bin,args,{stdio:'inherit',windowsHide:true});
 if(p.error)throw p.error;
 if(p.status!==0)throw Error(bin+' exited with code '+p.status);
}
const windows=process.platform==='win32';
if(process.env.AO!=='off'&&!existsSync(windows?'.work/ao.exe':'.work/ao')){
 if(windows)run('cmd.exe',['/d','/c','tools\\compile-ao.cmd']);
 else run('c++',['-O3','-std=c++17','-pthread','tools/ao.cpp','-o','.work/ao']);
}
for(const scene of ['donga','ilmin','ground','stream','city','street','trees','traffic','people']){
 run(process.execPath,['--max-old-space-size=10000','tools/model/'+scene+'.mjs']);
}
run(process.execPath,['--max-old-space-size=10000','tools/assemble.mjs']);

