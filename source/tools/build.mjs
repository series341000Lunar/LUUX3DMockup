// Assemble a static folder with lazy photo/3D assets and a truly independent
// file:// document. Both use the exact same compositor and V2 scene.
import {readFileSync,writeFileSync,appendFileSync,readdirSync,mkdirSync,cpSync,copyFileSync,statSync,existsSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {build} from 'vite'
import {cacheBuild} from './cache-build.mjs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const read=p=>readFileSync(p,'utf8')
const dist='dist/'
mkdirSync(dist,{recursive:true})
await build({configFile:false,publicDir:false,build:{
 target:'es2022',emptyOutDir:false,outDir:'dist',copyPublicDir:false,minify:true,chunkSizeWarningLimit:1000,
 lib:{entry:'src/main.js',name:'StudioCore',formats:['iife'],fileName:()=> 'app.js'}}})
cpSync('public',dist,{recursive:true})
copyFileSync('index.html',dist+'index.html')
copyFileSync('src/studio.css',dist+'studio.css')
const bridge=read('tools/bridge.js')
const addBridge=page=>page.replace('</body>',()=>'<script>'+bridge+'</script>\n</body>')
writeFileSync(dist+'3d/index.html',addBridge(read('public/3d/index.html')))
const url=(p,mime)=>'data:'+mime+';base64,'+readFileSync(dist+p).toString('base64')
const tag=(id,base64,mime)=>'<script type="application/octet-stream" id="bundle-'+id+'" data-mime="'+mime+'">'+base64+'</script>\n'
const protect=src=>src.replace(/<\/script/gi,'<\\/script')
function standaloneCity(){
 const d=dist+'3d/'
 const html=read('public/3d/index.html')
 const js=read(d+html.match(/<script[^>]+src="\.\/(assets\/[^"]+\.js)"/)[1])
 const css=read(d+html.match(/<link rel="stylesheet"[^>]+href="\.\/(assets\/[^"]+\.css)"/)[1])
  .replaceAll('../assets/site.woff2',url('3d/assets/site.woff2','font/woff2'))
  .replaceAll('../assets/cover.jpg',url('3d/assets/cover.jpg','image/jpeg'))
 const files={}
 for(const [folder,type]of [['views','image/webp'],['guides','image/png']]){
  for(const f of readdirSync(d+'assets/'+folder)){
   const p='assets/'+folder+'/'+f
   files[p]=url('3d/'+p,type)
  }
 }
 files['district.json']=url('3d/district.json','application/json')
 const licenses=read(d+'credits.txt')+'\n'+readdirSync(d+'licenses').map(f=>f+'\n'+read(d+'licenses/'+f)).join('\n')
 files['credits.txt']='data:text/plain;charset=utf-8;base64,'+Buffer.from(licenses).toString('base64')
 let src=html.replace(/<script type="module"[^>]*><\/script>/g,'')
  .replace(/<link rel="stylesheet"[^>]*>/g,()=>'<style>'+css+'</style>')
  .replaceAll('./assets/mark.svg',url('3d/assets/mark.svg','image/svg+xml'))
  .replace('</body>','').replace('</html>','')
 src+='<script>globalThis.__LOCAL_FILES__='+JSON.stringify(files)+'</script>\n'
 for(const f of readdirSync(d+'models').filter(f=>f.endsWith('.glb.gz'))){
  const id=f.split('.')[0]
  src+='<script type="application/octet-stream" id="geo-'+id+'">'+readFileSync(d+'models/'+f).toString('base64')+'</script>\n'
 }
 return addBridge(src+'<script type="module">'+protect(js)+'</script>\n</body></html>')
}
if(!process.argv.includes('--web')){
 const offline='LUUX_Studio.html'
 const css=read('src/studio.css').replaceAll('./art/Seoul.woff2',url('art/Seoul.woff2','font/woff2'))
 const header=read('index.html').split('<script src="./app.js"')[0]
  .replace('<link rel="stylesheet" href="./studio.css">',()=>'<style>'+css+'</style>')
  .replace('./art/icon.svg',url('art/icon.svg','image/svg+xml'))
 writeFileSync(offline,header)
 for(const dir of ['art','photos','maps','thumb','full']){
  for(const file of readdirSync(dist+dir)){
   const mime=({webp:'image/webp',gz:'application/gzip',jpg:'image/jpeg'})[file.split('.').at(-1)]
   if(!mime)continue
   const id=dir+'/'+file
   appendFileSync(offline,tag(id,readFileSync(dist+id).toString('base64'),mime))
  }
 }
 const licenseNames=readdirSync('public/licenses')
 const notice=(existsSync('public/credits.txt')?read('public/credits.txt'):'')+'\n'+licenseNames.map(n=>read('public/licenses/'+n)).join('\n')
 appendFileSync(offline,tag('licenses',Buffer.from(notice).toString('base64'),'text/plain'))
 const city=gzipSync(Buffer.from(standaloneCity()),{level:4})
 appendFileSync(offline,tag('city',city.toString('base64'),'application/gzip'))
 appendFileSync(offline,'<script>'+protect(read(dist+'app.js'))+'</script>\n</body></html>')
 console.log('Standalone',statSync(offline).size)
}
cacheBuild(dist)
