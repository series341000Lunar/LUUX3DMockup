import {existsSync, readFileSync, readdirSync, statSync} from 'node:fs'
import {basename, dirname, join, resolve} from 'node:path'
import {browserChecks, integrations, preflight} from './verify-manifest.mjs'

const ids=browserChecks.map(([id])=>id)
const known=[...preflight,'self-test',...ids,'unchanged']
const usage=[
  'node tools/verify.mjs [--full | --fast | --only <suite> | --integration <group> | --failed [run-id]] [--staged]',
  'node tools/verify.mjs --list | --self-test | --commit "message"'
].join('\n')

function requirePlan(condition,reason){
  if(!condition)throw Error(reason)
}
export function validateManifest(){
  requirePlan(new Set(known).size===known.length,'Duplicate verification ID')
  const covered=new Set()
  for(const [name,members] of Object.entries(integrations)){
    requirePlan(members.length && new Set(members).size===members.length,'Empty or duplicate group: '+name)
    for(const id of members){
      requirePlan(ids.includes(id),'Unknown suite in '+name+': '+id)
      covered.add(id)
    }
  }
  for(const id of ids)requirePlan(covered.has(id),'No integration group for '+id)
}

export function describe(){
  return [usage,'Fast: '+[...preflight,'unchanged'].join(', '),
    'Full adds: self-test, '+ids.join(', '),'Integration groups:',
    ...Object.entries(integrations).map(([k,v])=>'  '+k+': '+v.join(', '))].join('\n')
}

// Never import a script or arguments from a previous result. Only select known
// IDs from today's manifest. This also handles the original V5 summary format.
export function retryIds(report){
  const {plan,checks,status}=report??{}
  requirePlan(['PASS','FAIL','ERROR','RUNNING'].includes(status),'Unknown report status')
  requirePlan(Array.isArray(plan)&&plan.length&&Array.isArray(checks),'Missing plan or checks')
  requirePlan(new Set(plan).size===plan.length,'Duplicate planned check')
  for(const id of plan)requirePlan(known.includes(id),'Unknown check in report: '+id)
  const rows=new Map()
  for(const row of checks){
    requirePlan(row&&plan.includes(row.id)&&!rows.has(row.id),'Unknown or duplicate result ID: '+row?.id)
    requirePlan(['PASS','FAIL','RUNNING','ERROR','SKIPPED'].includes(row.status),'Unknown check status: '+row.status)
    rows.set(row.id,row.status)
  }
  const pending=plan.filter(id=>rows.get(id)!=='PASS')
  if(status==='PASS'){
    requirePlan(!pending.length,'Invalid PASS report with incomplete or failed checks')
    throw Error('No failed checks in this run. Specify --failed run-... to select an earlier report.')
  }
  requirePlan(pending.length,'No identifiable failed or incomplete checks. Run --full.')
  return pending
}

function previous(dir,requested){
  let run=requested
  if(!run){
    const candidates=existsSync(dir)?readdirSync(dir,{withFileTypes:true})
      .filter(e=>e.isDirectory()&&e.name.startsWith('run-'))
      .map(e=>{
        const path=join(dir,e.name,'summary.json')
        return {name:e.name,time:statSync(existsSync(path)?path:dirname(path)).mtimeMs}
      }):[]
    run=candidates.sort((a,b)=>b.time-a.time)[0]?.name
    requirePlan(run,'No previous verification report. Run --full first.')
  }else if(basename(run)==='summary.json'||run!==basename(run)){
    const folder=resolve(basename(run)==='summary.json'?dirname(run):run)
    requirePlan(dirname(folder)===resolve(dir),'Report must be in .work/verify')
    run=basename(folder)
  }
  requirePlan(/^run-[A-Za-z0-9_-]+$/.test(run),'Invalid verification run ID')
  const path=join(dir,run,'summary.json')
  try{
    const report=JSON.parse(readFileSync(path,'utf8'))
    if(report.status==='RUNNING'&&report.pid!=null){
      requirePlan(Number.isSafeInteger(report.pid)&&report.pid>0,'Invalid report PID')
      let running=true
      try{process.kill(report.pid,0)}catch(e){if(e.code==='ESRCH')running=false}
      requirePlan(!running,'Verification process is still active')
    }
    return {retryOf:run,retryIds:retryIds(report),retryEdition:report.edition}
  }catch(e){throw Error(path+': '+e.message)}
}

export function selectRun(flags,dir){
  validateManifest()
  if(flags.length===1&&['--list','--self-test'].includes(flags[0]))return {mode:flags[0]}
  const committing=flags[0]==='--commit'
  if(committing)requirePlan(flags.length===2&&flags[1].trim()&&!flags[1].startsWith('--'),usage)
  const staged=committing||flags.includes('--staged')
  const args=committing?[]:flags.filter(v=>v!=='--staged')
  requirePlan(flags.filter(v=>v==='--staged').length<=1,usage)
  const [mode='--full',target]=args
  let selected=[],retry={}
  if(mode==='--full'||mode==='--fast'){
    requirePlan(args.length<=1,usage)
    if(mode==='--full')selected=ids
  }else if(mode==='--only'){
    requirePlan(args.length===2&&ids.includes(target),'Expected --only <suite>. See --list.')
    selected=[target]
  }else if(mode==='--integration'){
    requirePlan(args.length===2&&Object.hasOwn(integrations,target),'Expected --integration <group>. See --list.')
    selected=integrations[target]
  }else if(mode==='--failed'){
    requirePlan(args.length<=2&&!target?.startsWith('--'),usage)
    retry=previous(dir,target)
    selected=retry.retryIds
  }else throw Error(usage)
  const suites=browserChecks.filter(([id])=>selected.includes(id))
  const plan=preflight.slice()
  if(mode==='--full'||selected.includes('self-test'))plan.splice(1,0,'self-test')
  plan.push(...suites.map(([id])=>id),'unchanged')
  return {mode,staged,committing,plan,suites,target:mode==='--failed'?undefined:target,...retry}
}
