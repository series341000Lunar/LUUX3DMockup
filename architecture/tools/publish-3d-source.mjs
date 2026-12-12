// Rebuild just the 3D player, optionally replacing the two generated GLBs.
import {build} from 'vite'
import {resolve,join} from 'node:path'
import {readdirSync,existsSync,readFileSync,writeFileSync,cpSync,copyFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {gzipSync} from 'node:zlib'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const text=f=>readFileSync(f,'utf8')
const previous=resolve('../source/public/3d')
if(!existsSync(join(previous,'models/City.glb.gz')))throw Error('Place the architecture folder next to source/ first.')
const out=resolve('viewer-dist'),assets=join(previous,'assets')
mkdirSync(out,{recursive:true})
for(const key of ['credits.txt','example.html','district.json','licenses','models'])cpSync(join(previous,key),join(out,key),{recursive:true})
mkdirSync(join(out,'assets'),{recursive:true})
for(const item of readdirSync(assets))if(!/^index-.*\.(js|css)$/.test(item))cpSync(join(assets,item),join(out,'assets',item),{recursive:true})
copyFileSync('src/boulevard-views.json','viewer/src/boulevard-views.json')
const stats=JSON.parse(text('viewer/src/stats.json'))
for(const id of ['Lumi','Koreana']){
 if(!existsSync('public/models/'+id+'.glb'))continue
 const raw=readFileSync('public/models/'+id+'.glb')
 const {drawnTriangles,triangles,bytes}=JSON.parse(text('checks/'+id+'.json'))
 if(raw.length!==bytes)throw Error('Regenerate models before rebuilding the viewer')
 writeFileSync(join(out,'models',id+'.glb.gz'),gzipSync(raw,{level:8}))
 stats[id]={drawnTriangles,triangles,bytes}
}
writeFileSync('viewer/src/stats.json',JSON.stringify(stats))
await build({root:resolve('viewer'),base:'./',configFile:false,publicDir:previous,build:{outDir:out,copyPublicDir:false,emptyOutDir:false,chunkSizeWarningLimit:1100}})
await build({root:resolve('viewer'),configFile:false,publicDir:false,build:{target:'es2022',outDir:out,emptyOutDir:false,chunkSizeWarningLimit:1200,lib:{entry:resolve('viewer/src/embed.js'),formats:['es'],fileName:()=> 'seoul200.js'}}})
console.log('Copy viewer-dist/ into source/public/3d/ after checking the new files.')
