#!/usr/bin/env node
import {execFileSync,spawnSync} from 'node:child_process'
import {appendFileSync,copyFileSync,existsSync,mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {basename,dirname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {preflight,browserChecks} from './verify-manifest.mjs'
import {inventory,checkCode,checkViewer,checkRelease,paths} from './verify-release.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
process.chdir(root)
const flags=process.argv.slice(2)
const ids=browserChecks.map(([name])=>name)
const usage='node tools/verify.mjs [--full | --fast | --only <suite>] [--staged] [--list]'
if(flags.includes('--list')){
  console.log(usage+'\nFast: '+preflight.join(', ')+'\nFull adds: '+ids.join(', '));process.exit(0)
}
const committing=flags[0]==='--commit'
if(committing&&(flags.length!==2||!flags[1].trim())){
  console.error('node tools/verify.mjs --commit "message"');process.exit(2)
}
const staged=committing||flags.includes('--staged')
const args=committing?['--full']:flags.filter(v=>v!=='--staged')
const mode=args[0]||'--full'
if(!(['--fast','--full'].includes(mode)&&args.length<=1 || mode==='--only'&&args.length===2&&ids.includes(args[1]))){
  console.error(usage);process.exit(2)
}
const suites=browserChecks.filter(([name])=>mode==='--full'||mode==='--only'&&args[1]===name)
const plan=[...preflight,...suites.map(([name])=>name),'unchanged']
assert.equal(new Set(plan).size,plan.length,'Duplicate verification ID')
const start=Date.now()
const dir=resolve('.work/verify')
mkdirSync(dir,{recursive:true})
const reportDir=mkdtempSync(join(dir,'run-'))
const summary={mode,staged,node:process.version,started:new Date().toISOString(),plan,checks:[],status:'RUNNING'}
const journal=(event,id)=>appendFileSync(join(reportDir,'progress.jsonl'),JSON.stringify({at:new Date().toISOString(),event,id})+'\n')
const record=()=>writeFileSync(join(reportDir,'summary.json'),JSON.stringify(summary,null,2)+'\n')
function check(id,fn){
  const t=Date.now()
  const row={id,status:'RUNNING'}
  summary.checks.push(row);journal('start',id);record()
  console.log('['+summary.checks.length+'/'+plan.length+'] '+id)
  try{
    row.details=fn()
    row.status='PASS'
  }catch(err){
    row.status='FAIL';row.reason=err.message
    console.error(err.stack)
  }finally{
    row.ms=Date.now()-t;console.log('  '+row.status+' '+(row.ms/1000).toFixed(1)+'s')
    journal(row.status,id);record()
  }
  return row.status==='PASS'
}
function run(id,cwd,script,...argv){
  const res=spawnSync(process.execPath,[script,...argv],{cwd,encoding:'utf8',windowsHide:true,timeout:300000,maxBuffer:8*1024**2})
  const log=(res.stdout||'')+(res.stderr||'')
  appendFileSync(join(reportDir,id+'.log'),[script,...argv].join(' ')+'\n'+log+'\n')
  if(res.error)throw res.error
  if(res.status!==0)throw Error(id+' exit '+res.status+' '+(res.signal||'')+'\n'+log.slice(-2400))
  return log.trim().slice(-450)
}
// Nested below source/ so that imports use the locked node_modules. No write
// from Vite, the asset packer or browser tests reaches the checkout's files.
const scratch=resolve('source/.work')
mkdirSync(scratch,{recursive:true})
const tmp=mkdtempSync(join(scratch,'verify-'))
const src=join(tmp,'source')
function copy(path,dest){
  mkdirSync(dirname(dest),{recursive:true});copyFileSync(path,dest)
}
function prepare(files){
  for(const path of files){
    if(/^(source\/(src|tools|input|public)\/|source\/(package\.json|index\.html|checks\/camera-reference\.json)$|architecture\/(viewer|src)\/|architecture\/(package\.json|tools\/publish-3d-source\.mjs)$)/.test(path))copy(path,join(tmp,path))
  }
  mkdirSync(join(src,'previews'),{recursive:true})
}
function verify(){
  let initial
  if(!check('code',()=>{
    initial=inventory(staged)
    summary.fingerprint=initial.fingerprint;summary.tree=initial.tree
    return {...checkCode(initial.files),files:initial.files.length}
  }))return
  check('assets',()=>run('assets',root,'tools/verify-assets.mjs'))
  prepare(initial.files)
  check('coordinates',()=>run('coordinates',src,'tools/verify-coordinates.mjs'))
  const built=check('rebuild',()=>{
    run('rebuild',tmp,'architecture/tools/publish-3d-source.mjs')
    const stats=checkViewer(tmp)
    run('rebuild',src,'tools/build.mjs')
    return stats
  })
  if(!built)return
  check('release',()=>checkRelease(tmp))
  for(const [id,script,...argv] of suites){
    check(id,()=>run(id,src,'tools/'+script,...argv))
  }
  check('unchanged',()=>{
    const current=inventory(staged)
    assert.equal(current.fingerprint,initial.fingerprint,'Files changed during verification. Repeat the run.')
    assert.equal(current.tree,initial.tree,'Git index changed. Repeat the run.')
    return current.fingerprint
  })
}
console.log('LUUX verification · '+reportDir)
try{
  verify()
  const checks=join(src,'checks')
  if(existsSync(checks))for(const name of paths(checks)){
    if(/(\.json|fail(ed|ure)?\.png|\/camera\.png)$/.test(name))copy(join(checks,name),join(reportDir,'evidence',name))
  }
  summary.status=summary.checks.length===plan.length&&summary.checks.every(row=>row.status==='PASS')?'PASS':'FAIL'
}catch(err){
  summary.status='ERROR';summary.reason=err.message;console.error(err.stack)
}finally{
  if(dirname(tmp)===scratch&&basename(tmp).startsWith('verify-')){
    try{rmSync(tmp,{recursive:true,force:true,maxRetries:3})}catch(err){console.warn(err.message)}
  }
  summary.ms=Date.now()-start
  summary.skipped=plan.filter(id=>!summary.checks.some(c=>c.id===id))
  record()
  console.log(summary.status+' · '+summary.checks.filter(r=>r.status==='PASS').length+'/'+plan.length+' · '+join(reportDir,'summary.json'))
  if(summary.status!=='PASS')process.exitCode=summary.status==='FAIL'?1:2
}
if(committing&&summary.status==='PASS'){
  assert.equal(execFileSync('git',['write-tree'],{encoding:'utf8'}).trim(),summary.tree,'Staged tree changed')
  execFileSync('git',['commit','-m',flags[1]],{stdio:'inherit',windowsHide:true})
}
