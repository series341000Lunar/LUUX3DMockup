import {readFileSync, readdirSync, statSync, existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {join, relative, resolve, sep} from 'node:path'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {buildDots} from './build-dots.mjs'
import {publishedDirs,publishedFiles} from './verify-manifest.mjs'

export const sha = data => createHash('sha256').update(data).digest('hex')
const git = (...args) => execFileSync('git',args,{encoding:'utf8',windowsHide:true,maxBuffer:16*1024**2})
const json = path => JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''))
export function inventory(staged) {
  const args = ['ls-files','-z','--cached']
  if (!staged) args.push('--others','--exclude-standard')
  const names = git(...args).split('\0').filter(Boolean)
  if (staged) {
    assert(!git('ls-files','-u'), 'Unresolved Git index entries')
    assert(!git('diff','--name-only','--'), 'Unstaged changes. Stage the intended files first.')
    assert(!git('ls-files','--others','--exclude-standard'), 'Untracked files. Review before staging.')
  }
  const files = [...new Set(names)].filter(f=>staged || existsSync(f)).sort()
  const id = createHash('sha256')
  for (const path of files) {
    const stat=statSync(path)
    assert(stat.isFile(), 'Unexpected non-file '+path)
    assert(!/(^|\/)(node_modules|\.work|\.env(?:\..*)?|__pycache__)(\/|$)|\.(psd|psb|c4d|max|aep|pem|key|exe|dll)$/i.test(path),'Unexpected local file '+path)
    if(path!=='LUUX_Studio.html')assert(stat.size<100*1024**2,'Review large file '+path)
    id.update(path+'\0'+sha(readFileSync(path))+'\0')
  }
  const fingerprint=id.digest('hex')
  if(staged){
    const pointer=git('show',':LUUX_Studio.html')
    const hash=sha(readFileSync('LUUX_Studio.html'))
    assert(pointer.includes('oid sha256:'+hash+'\nsize '+statSync('LUUX_Studio.html').size+'\n'),'Staged offline HTML must be the corresponding Git LFS pointer')
  }
  return {files,fingerprint,tree:staged?git('write-tree').trim():null}
}
export function checkCode(files){
  const scripts=files.filter(f=>/\.[cm]?js$/.test(f))
  const docs=files.filter(f=>f.endsWith('.json'))
  const python=files.filter(f=>f.endsWith('.py'))
  for(const path of scripts)execFileSync(process.execPath,['--check',path],{windowsHide:true})
  for(const path of docs)json(path)
  if(python.length)execFileSync(process.env.PYTHON||'python',['-c',
    'import ast,pathlib,sys\nfor p in sys.argv[1:]: ast.parse(pathlib.Path(p).read_bytes(),filename=p)',...python],{windowsHide:true})
  for(const dir of ['source','architecture']){
    const pkg=json(dir+'/package.json'),lock=json(dir+'/package-lock.json')
    assert.equal(pkg.version,lock.version,dir+' lockfile version')
    for(const field of ['name','version','dependencies','devDependencies'])
      assert.deepEqual(pkg[field],lock.packages[''][field],dir+' package '+field)
  }
  const media=json('source/package.json').dependencies.mediabunny
  assert.equal(media,json('source/node_modules/mediabunny/package.json').version)
  assert.equal(media,json('source/package-lock.json').packages['node_modules/mediabunny'].version)
  assert.deepEqual(readFileSync('source/public/licenses/Mediabunny.txt'),readFileSync('source/node_modules/mediabunny/LICENSE'))
  for(const dep of ['three','vite','sharp','playwright-core']){
    const version=json('source/package-lock.json').packages['node_modules/'+dep].version
    assert.equal(json('source/node_modules/'+dep+'/package.json').version,version,'Run npm ci in source for '+dep)
    assert.equal(json('architecture/package-lock.json').packages['node_modules/'+dep].version,version,'Viewer dependency '+dep)
  }
  for(const path of ['source/index.html','architecture/viewer/index.html']){
    const text=readFileSync(path,'utf8')
    const ids=[...text.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1])
    assert.equal(new Set(ids).size,ids.length,'Duplicate HTML ID in '+path)
  }
  assert.deepEqual(json('architecture/src/boulevard-views.json'),json('architecture/viewer/src/boulevard-views.json'),'Viewer preset copy is stale')
  return {javascript:scripts.length,json:docs.length,python:python.length}
}
export function paths(dir) {
  return readdirSync(dir,{recursive:true,withFileTypes:true}).filter(e=>e.isFile())
    .map(e=>relative(dir,join(e.parentPath,e.name)).split(sep).join('/')).sort()
}
export function compareFiles(expected,actual,path) {
  const a=readFileSync(expected),b=readFileSync(actual)
  if(a.equals(b))return
  if(path==='seoul200.js'){
    // Only Vite module boundary comments differ between the two checkout layouts.
    const normalize=data=>data.toString().replace(/^\/\/ (?:\.\.\/)+(node_modules\/three\/[^\r\n]+)$/gm,'// $1')
      .replace(/^\/\/ viewer\/(src\/[^\r\n]+)$/gm,'// $1')
    if(normalize(a)===normalize(b))return
  }
  throw Error('Build mismatch: '+path+' ('+sha(a).slice(0,12)+' vs '+sha(b).slice(0,12)+')')
}
export function checkViewer(tmp) {
  const built=join(tmp,'architecture/viewer-dist')
  const assets=paths('source/public/3d')
  assert.deepEqual(paths(built),assets,'Unexpected or stale 3D bundle')
  for(const key of assets)compareFiles(join(built,key),join('source/public/3d',key),key)
  return {viewerFiles:assets.length}
}
export function checkRelease(tmp) {
  const regular=checkSite(join(tmp,'source/dist'),'regular')
  const src=buildDots(tmp,join(tmp,'event'))
  const event=checkSite(join(src,'dist'),'.')
  compareFiles(join(src,'LUUX_Studio.html'),'LUUX_Studio.html','LUUX_Studio.html')
  assert.notEqual(event.people,regular.people,'The regular and event crowds must be different')
  return {event,regular,offlineSHA256:sha(readFileSync('LUUX_Studio.html'))}
}
function checkSite(dir,base) {
  const file=name=>join(base,name)
  const files=[...publishedFiles,...publishedDirs.flatMap(folder=>paths(file(folder)).map(p=>folder+'/'+p))].sort()
  assert.deepEqual(paths(dir),files,'Published files differ from the build')
  for(const name of files)compareFiles(join(dir,name),file(name),file(name))
  const worker=readFileSync(file('sw.js'),'utf8')
  const manifest=JSON.parse(worker.match(/const FILES = (\{[\s\S]*?^\})/m)?.[1]||'null')
  assert(manifest,'Missing service worker manifest')
  assert.deepEqual(Object.keys(manifest).sort(),files.filter(f=>f!=='sw.js'),'Cache file list')
  for(const [name,entry] of Object.entries(manifest)){
    const bytes=readFileSync(file(name)),record=[sha(bytes),bytes.length]
    if(name.endsWith('.gz'))record.push(sha(gunzipSync(bytes)))
    assert.deepEqual(entry,record,'Bad service worker digest '+name)
  }
  for(const page of ['index.html','3d/index.html']){
    const html=readFileSync(file(page),'utf8')
    for(const m of html.matchAll(/(?:\b(?:src|href)=["']|await import\(['"])(\.?\/?[\w-][^"'#:?]+)["']/g)){
      const file=relative('.',resolve(page,'..',m[1])).split(sep).join('/')
      assert(files.includes(file),'Missing local reference '+page+' -> '+file)
    }
  }
  return {published:files.length,cache:Object.keys(manifest).length,people:manifest['3d/models/People.glb.gz'][0]}
}
