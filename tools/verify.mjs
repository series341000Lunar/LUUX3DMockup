#!/usr/bin/env node
import {execFileSync,spawnSync} from 'node:child_process'
import {appendFileSync,copyFileSync,existsSync,mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {basename,dirname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {selectRun,describe} from './verify-plan.mjs'
import {inventory,checkCode,checkViewer,checkRelease,paths} from './verify-release.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
process.chdir(root)
const flags=process.argv.slice(2)
const dir=resolve('.work/verify')
let selection
try{selection=selectRun(flags,dir)}
catch(err){console.error(err.message);process.exit(2)}
const {mode,staged,committing,plan,suites,target,retryOf,retryIds}=selection
if(mode==='--list'){console.log(describe());process.exit(0)}
if(mode==='--self-test'){
  const test=spawnSync(process.execPath,['tools/verify-self-test.mjs'],{stdio:'inherit',windowsHide:true,timeout:300000})
  if(test.error)console.error(test.error.message)
  process.exit(test.status??2)
}
const start=Date.now()
mkdirSync(dir,{recursive:true})
const reportDir=mkdtempSync(join(dir,'run-'))
const edition=selection.retryEdition||process.env.LUUX_EDITION||'event'
assert(['event','regular'].includes(edition),'LUUX_EDITION must be event or regular')
const summary={edition,mode,staged,target,retryOf,retryIds,pid:process.pid,node:process.version,
  started:new Date().toISOString(),plan,checks:[],status:'RUNNING'}
const journal=(event,id)=>appendFileSync(join(reportDir,'progress.jsonl'),JSON.stringify({at:new Date().toISOString(),event,id})+'\n')
const record=()=>writeFileSync(join(reportDir,'summary.json'),JSON.stringify(summary,null,2)+'\n')
function check(id,fn){
  assert.equal(id,plan[summary.checks.length],'Unexpected check ID or order')
  const t=Date.now()
  const row={id,status:'RUNNING'}
  summary.checks.push(row);journal('start',id);record()
  console.log('['+summary.checks.length+'/'+plan.length+'] '+id)
  try{
    row.details=fn()
    assert(typeof row.details?.then!=='function','Checks must finish synchronously')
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
  const res=spawnSync(process.execPath,[script,...argv],{cwd,env:{...process.env,LUUX_EDITION:edition},encoding:'utf8',windowsHide:true,timeout:300000,maxBuffer:8*1024**2})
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
let src=join(tmp,'source')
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
    summary.fileCount=initial.files.length
    return checkCode(initial.files)
  }))return
  if(plan.includes('self-test'))check('self-test',()=>run('self-test',root,'tools/verify-self-test.mjs'))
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
  if(!check('release',()=>{
    const report=checkRelease(tmp)
    if(edition==='event'&&report.event)src=join(tmp,'event/source')
    return report
  }))return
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
console.log('LUUX verification · '+edition+' · '+reportDir)
if(retryOf)console.log('Retry '+retryOf+' · '+retryIds.join(', '))
if(target)console.log(mode+' '+target+' · '+suites.map(([id])=>id).join(', '))
try{
  verify()
  const checks=join(src,'checks')
  if(existsSync(checks))for(const name of paths(checks)){
    if(/(\.json|studio-check-(web|offline)\/(proof[01]|on-air)\.png|video\/(city|legacy)\.mp4|fail(ed|ure)?\.png|\/(?:camera|walk-[a-z]+)\.png)$/.test(name))copy(join(checks,name),join(reportDir,'evidence',name))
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
