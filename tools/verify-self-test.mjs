#!/usr/bin/env node
// Exercise the real CLI against disposable, deterministic inputs only.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {copyFileSync,existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {basename,dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {browserChecks} from './verify-manifest.mjs'

const work=fileURLToPath(new URL('../.work',import.meta.url))
mkdirSync(work,{recursive:true})
const box=mkdtempSync(join(work,'cli-test-'))
const reports=join(box,'.work/verify')
const read=file=>JSON.parse(readFileSync(file,'utf8'))
const put=(name,text)=>{
  const file=join(box,name)
  mkdirSync(dirname(file),{recursive:true})
  writeFileSync(file,text)
}
function setup(){
  mkdirSync(join(box,'tools'))
  for(const name of ['verify.mjs','verify-manifest.mjs','verify-plan.mjs'])
    copyFileSync(fileURLToPath(new URL(name,import.meta.url)),join(box,'tools',name))
  const scripts=['architecture/tools/publish-3d-source.mjs','source/tools/build.mjs','source/tools/verify-coordinates.mjs',
    ...new Set(browserChecks.map(([,script])=>'source/tools/'+script))]
  put('tools/verify-release.mjs',`
    export function inventory(staged){
      return {files:${JSON.stringify(scripts)},fingerprint:'fixture',tree:staged?'fixture-tree':null}
    }
    export function checkCode(){return process.env.FAIL_ID==='code'?Promise.resolve():{}}
    export function checkViewer(){return {}}
    export function checkRelease(){return {}}
    export function paths(){return []}
  `)
  for(const file of [...scripts,'tools/verify-assets.mjs','tools/verify-self-test.mjs']){
    const rows=browserChecks.filter(([,script])=>file==='source/tools/'+script)
    put(file,`
      import {appendFileSync} from 'node:fs'
      const suite=${JSON.stringify(rows)}.find(([,script,...args])=>JSON.stringify(args)===JSON.stringify(process.argv.slice(2)))
      const id=suite?.[0]??${JSON.stringify(file)}
      appendFileSync(process.env.TRACE,id+'\\n')
      if(id===process.env.FAIL_ID) process.exitCode=1
    `)
  }
}

const common=['code','assets','coordinates','rebuild','release']
const camera=['camera-41','orbit','flight','walk','anamorphic','mobile','offline-flight']
const browsers=browserChecks.map(([id])=>id)
const trace=join(box,'trace')
const runs=()=>existsSync(reports)?readdirSync(reports).filter(s=>s.startsWith('run-')):[]
let passed=0, current='setup'
function run(args,expected,fail='',exit=fail?1:0){
  current=args+(fail?' (inject '+fail+')':'')
  const before=runs()
  writeFileSync(trace,'')
  // No inherited Git environment or executable search path. Children use process.execPath.
  const env={...process.env,FAIL_ID:fail,TRACE:trace}
  for(const key in env)if(/^(GIT_|NODE_OPTIONS$|PATH$)/i.test(key))delete env[key]
  env.PATH=box;env.GIT_DIR=join(box,'no-repository')
  const r=spawnSync(process.execPath,['tools/verify.mjs',...args.split(' ')],{
    cwd:box,env,encoding:'utf8',windowsHide:true,timeout:30000
  })
  if(r.error)throw r.error
  assert.equal(r.status,exit,(r.stderr+r.stdout).slice(-900))
  const added=runs().filter(id=>!before.includes(id))
  const calls=readFileSync(trace,'utf8').split('\n').filter(Boolean)
  if(!expected){
    assert.deepEqual(added,[])
    assert.deepEqual(calls,exit===2?[]:['tools/verify-self-test.mjs'])
    passed++;return
  }
  assert.equal(added.length,1)
  const id=added[0], report=read(join(reports,id,'summary.json'))
  const plan=[...common,...expected.filter(id=>id!=='self-test'),'unchanged']
  if(expected.includes('self-test'))plan.splice(1,0,'self-test')
  assert.deepEqual(report.plan,plan)
  if(args.startsWith('--failed run-'))assert.equal(report.retryOf,args.split(' ')[1])
  assert.equal(report.status,fail?'FAIL':'PASS')
  const checked=fail==='code'?['code']:fail==='source/tools/build.mjs'?common.slice(0,4):plan
  assert.deepEqual(report.checks.map(c=>c.id),checked)
  assert.deepEqual(report.skipped,plan.slice(checked.length))
  const failedId=fail==='source/tools/build.mjs'?'rebuild':fail==='tools/verify-self-test.mjs'?'self-test':fail
  for(const check of report.checks)assert.equal(check.status,check.id===failedId?'FAIL':'PASS',check.id)
  assert.deepEqual(calls.filter(x=>browsers.includes(x)),checked.filter(x=>browsers.includes(x)))
  assert.equal(calls.filter(x=>x==='tools/verify-self-test.mjs').length,Number(checked.includes('self-test')))
  passed++;return {id,report}
}
const reject=args=>run(args,null,'',2)
function fixture(id,doc){
  put('.work/verify/'+id+'/summary.json',typeof doc==='string'?doc:JSON.stringify(doc))
  return '--failed '+id
}
function test(){
  setup()
  run('--self-test')
  for(const args of ['--failed','--failed run-absent','--failed ../outside','--only unknown',
    '--integration unknown','--fast --full','--failed --commit blocked','--only orbit --commit blocked'])reject(args)
  run('--fast',[])
  run('--only flight',['flight'])
  reject('--failed')
  const all=run('--integration camera',camera).report
  run('--integration video',['video'])
  run('--integration studio',['walk','led','video','open-studio'])
  run('--integration traffic',['traffic-flow','traffic-timeline','crosswalk','director'])
  run('--integration legacy',['legacy','night','offline'])
  run('--integration signage',['legacy','night','led','anamorphic','signage-sync','offline-sync'])
  run('--integration delivery',['mobile','offline','offline-flight','cache'])
  for(const failed of [['orbit','mobile'],['assets']]){
    const checks=all.checks.map(row=>failed.includes(row.id)?{...row,status:'FAIL'}:row)
    run(fixture('run-'+failed[0],{...all,status:'FAIL',checks}),failed.filter(id=>browsers.includes(id)))
  }
  run('--full',['self-test',...browsers])
  // Git is unavailable in this fixture. A failed self-test must block the commit branch.
  const blocked=run('--commit blocked',['self-test',...browsers],'tools/verify-self-test.mjs')
  assert.equal(blocked.report.staged,true)
  assert.equal(blocked.report.mode,'--full')
  run('--failed '+blocked.id,['self-test'])
  const asyncCheck=run('--fast',[],'code')
  assert.match(asyncCheck.report.checks[0].reason,/synchronously/)
  const broken=run('--only orbit',['orbit'],'orbit')
  run('--self-test')
  assert.equal(run('--failed',['orbit']).report.retryOf,broken.id)
  reject('--failed')
  run('--failed '+broken.id,['orbit'])
  const explicit=run('--failed .work/verify/'+broken.id+'/summary.json --staged',['orbit'])
  assert.equal(explicit.report.retryOf,broken.id)
  assert.deepEqual(explicit.report.retryIds,['orbit'])
  assert.equal(explicit.report.staged,true)
  const skipped=run('--integration camera',camera,'source/tools/build.mjs')
  run('--failed '+skipped.id,camera)
  const old=structuredClone(skipped.report)
  old.status='RUNNING';delete old.pid
  old.checks=old.plan.slice(0,7).map(id=>({id,status:id==='orbit'?'RUNNING':'PASS'}))
  old.skipped=[]
  reject(fixture('run-active',{...old,pid:process.pid}))
  run(fixture('run-paused',old),camera.slice(1))
  old.plan.splice(1,0,'self-test')
  old.checks.splice(1,0,{id:'self-test',status:'FAIL'})
  run(fixture('run-retest',old),['self-test',...camera.slice(1)])
  const {plan,checks}=broken.report
  for(const [id,data] of Object.entries({
    corrupt:'{',invalidPass:{status:'PASS'},empty:{plan:[],checks:[]},duplicate:{plan:[...plan,'orbit']},
    complete:{checks:checks.map(row=>({...row,status:'PASS'}))},
    repeated:{checks:[...checks,checks[0]]},unknown:{plan:[...plan,'bogus']}
  }))reject(fixture('run-'+id,typeof data==='string'?data:{...broken.report,...data}))
}
try {
  test()
  console.log('[self-test] PASS · '+passed+' CLI cases')
}catch(err){
  console.error('[self-test] FAIL · '+current+' · '+passed+' passed / '+(passed+1)+' attempted\n'+err.message)
  process.exitCode=1
}finally{
  if(dirname(box)===work&&basename(box).startsWith('cli-test-'))rmSync(box,{recursive:true,force:true,maxRetries:3})
}
