// Standalone construction of the newly authored public-reference buildings.
import {spawnSync} from 'node:child_process'
import {mkdirSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
for(const dir of ['.work','models','checks','data/art','public/models'])mkdirSync(dir,{recursive:true})
function run(cmd,args){
 const p=spawnSync(cmd,args,{stdio:'inherit',windowsHide:true})
 if(p.error)throw p.error
 if(p.status!==0)throw Error(cmd+' failed: '+p.status)
}
if(process.env.AO!=='off'&&!existsSync(process.platform==='win32'?'.work/ao.exe':'.work/ao')){
 if(process.platform==='win32')run('cmd.exe',['/d','/c','tools\\compile-ao.cmd'])
 else run('c++',['-O3','-std=c++17','-pthread','tools/ao.cpp','-o','.work/ao'])
}
for(const script of ['sign-art','model/lumi','model/koreana','avenue-export','validate-avenue'])run(process.execPath,['--max-old-space-size=11500','tools/'+script+'.mjs'])
