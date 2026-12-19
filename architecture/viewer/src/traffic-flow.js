import roads from './traffic-roads.json' with {type:'json'}

// Seconds on the traffic clock. The traffic-light plan is a visual simulation.
export const SPEEDS=[1,2,4,8,16]
export const cycle=110
export function junction(x,z){
 if(x>80)return z< -42?4:3
 return z< -35?0:z>100?2:1
}
export const offsets=[0,11,103,13,107]
// Parallel pedestrians and through traffic share green. Leave 9 seconds
// between greens for amber and traffic already inside the intersection.
export const greens={ns:[0,53],ew:[62,101]}
function pedestrian(s,[from,to]){
 if(s<from||s>=to)return 'stop'
 return s<to-4||s%1<.55?'walk':'blink'
}
function vehicle(s,[from,to]){
 return s<from||s>=to+3?'stop':s<to?'go':'amber'
}
export function phaseAt(t,id){
 const s=(t+offsets[id])%cycle
 return {
  ns:vehicle(s,greens.ns),ew:vehicle(s,greens.ew),
  pedNS:pedestrian(s,greens.ns),pedEW:pedestrian(s,greens.ew),
  seconds:s
 }
}
// All four vehicle headings use increasing distance along the lane. Sample the
// same centerlines as the road mesh, easing the headings through its corners.
function line(name,northSouth){
 const j=northSouth?1:0
 const points=roads[name].filter((p,i,a)=>!i||p[j]>a[i-1][j])
 return a=>{
  let k=1
  while(k<points.length-1&&points[k][j]<a)k++
  const p=points[k-1],q=points[k],f=(a-p[j])/(q[j]-p[j])
  return p[1-j]+(q[1-j]-p[1-j])*f
 }
}
const center={
 sejong:line('Sejong-daero',true),jong:line('Jong-ro',false),
 streamN:line('Cheonggyecheon-ro N',false),streamS:line('Cheonggyecheon-ro S',false),
 mugyo:line('Mugyo-ro',true)
}
const desc={
 // No stop bars on Sejong-daero through lanes at Cheonggye Plaza.
 sejong:{axis:'ns',lanes:4,min:-181,max:182,v:11.8,stops:[[-111,-56,0],[148,173,2]]},
 jong:{axis:'ew',lanes:4,min:-177,max:182,v:10.8,stops:[[-85,-33,0],[113,166,4]]},
 streamN:{axis:'ew',lanes:2,min:-44,max:192,v:8.2,stops:[[-23,-12,1],[113,150,3]]},
 streamS:{axis:'ew',lanes:2,min:-40,max:184,v:8.2,stops:[[-25,-14,1],[113,150,3]]},
 mugyo:{axis:'ns',lanes:1,min:-81,max:140,v:9.5,stops:[[-104,-62,4],[10,72,3]]}
}
const mod=(s,n)=>s-Math.floor(s/n)*n
function makeLane(name,sign,id){
 const {axis,min,max,v,stops}=desc[name],ns=axis==='ns'
 const from=sign>0?min:max,length=max-min
 const limit=v*(1-.047*id),curve=center[name]
 const distance=u=>(u-from)*sign
 const gates=stops.map(([plus,minus,intersection])=>({
  at:distance(sign>0?plus:minus),exit:distance(sign>0?minus:plus),intersection
 }))
 for(const gate of gates){
  gate.end=Math.min(length-limit*.8,...gates.filter(g=>g.at>gate.at).map(g=>g.at))
 }
 function cross(u){
  if(name==='sejong'){
   // Four through lanes per direction on the narrower north approach.
   const blend=Math.max(0,Math.min(1,(u+110)/60))
   return curve(u)-sign*((1.58+3.08*id)*(1+blend*.055))
  }
  if(name==='jong')return curve(u)+sign*(3.14+3.04*id)
  if(name==='mugyo')return curve(u)-sign*1.62
  return curve(u)+(id-.5)*3.1
 }
 function sample(s){
  const u=from+sign*s,base=cross(u),a=sign*3,b=cross(u+a*.5)-cross(u-a*.5)
  return ns?[base,u,Math.atan2(a,b)]:[u,base,Math.atan2(b,a)]
 }
 return {name,sign,id,axis,length,limit,loop:length+limit,gates,sample,distance,list:[]}
}
const step=1/10
export function buildFlow(vehicles){
 const lanes=[],groups=new Map()
 for(const [i,v] of vehicles.entries()){
  const {x,z,dx,dz}=v
  const ns=Math.abs(dz)>Math.abs(dx)
  const name=ns?(x<60?'sejong':'mugyo'):(z< -40?'jong':z<30?'streamN':'streamS')
  const sign=Math.sign(ns?dz:dx)
  const tag=name+sign
  if(!groups.has(tag)){
   const list=Array.from({length:desc[name].lanes},(_,k)=>makeLane(name,sign,k))
   groups.set(tag,list);lanes.push(...list)
  }
  const choices=groups.get(tag)
  const u=ns?z:x
  const ideal=Math.abs((ns?x:z)-center[name](u))
  const pref=name==='jong'?(ideal-3.14)/3.04:name==='sejong'?ideal/3.1-.5:0
  const score=l=>l.list.length+Math.abs(l.id-pref)*.52
  const lane=choices.reduce((a,b)=>score(b)<score(a)?b:a)
  lane.list.push({i,half:v.half,at:lane.distance(u)})
 }
 const count=vehicles.length
 // Cache fixed-step simulation states; seek from the nearest earlier sample.
 // There is no dependence on animation frame rate or playback direction.
 let current=new Float64Array(count*2),next=current.slice(),tick=0
 const checkpoints=new Map()
 for(const l of lanes){
  l.list.sort((a,b)=>a.at-b.at)
  const n=l.list.length
  for(let j=0;j<n;j++){
   const car=l.list[j],leader=l.list[(j+1)%n]
   car.leader=leader.i
   car.length=car.half+leader.half+1.5
   current[car.i*2]=l.length*(j+.1+((car.i*31)%11)*.058)/n
   current[car.i*2+1]=l.limit
  }
 }
 function advance(from,to,time){
  const lights=offsets.map((_,j)=>phaseAt(time,j))
  for(const l of lanes)for(const car of l.list){
   const i=car.i*2,j=car.leader*2,p=from[i],v=from[i+1]
   const separation=mod(from[j]-p,l.loop)-car.length
   let room=car.i===car.leader?Infinity:Math.max(0,separation)
   // Reserve the entry slot before crossing the boundary. Queue on the
   // visible approach, never inside the one-second off-screen interval.
   if(p<l.length&&p>l.length-l.limit*2.5&&room+Math.min(1,(l.length-p)/l.limit)*from[j+1]<l.loop-p+.85)
    room=Math.min(room,Math.max(0,l.length-p-l.limit*.65))
   const braking=4.4
   let desired=Math.min(l.limit,Math.sqrt(from[j+1]**2+2*braking*room),room/1.05)
   for(const g of l.gates){
    const gap=g.at-p-car.half
    if(gap<-.00001)continue
    if(lights[g.intersection][l.axis]==='go'){
     if(gap>24||g.end<g.exit+14)continue
     // Reserve downstream queue space before entering the junction, even
     // when the next signal or a busy re-entry is holding the queue.
     let free=g.end-g.exit-2*car.half
     for(const other of l.list){
      const at=from[2*other.i]
      if(at>p&&at-other.half<g.end)free-=2*other.half+1.5
     }
     if(free>=0)continue
    }
    room=Math.min(room,Math.max(0,gap))
    desired=Math.min(desired,Math.sqrt(2*braking*room))
   }
   const speed=p>=l.length?l.limit:Math.max(0,Math.min(v+step*2.75,Math.max(v-step*braking,desired),room/step))
   to[i]=mod(p+speed*step,l.loop)
   to[i+1]=speed
  }
 }
 function swap(){const a=current;current=next;next=a}
 // Seed realistic queues, including a traffic-light stop at the intersection.
 for(let i=0;i<cycle/step;i++){advance(current,next,i*step);swap()}
 checkpoints.set(0,current.slice())
 advance(current,next,0)
 function seek(time){
  const target=Math.floor(time/step+1e-8)
  if(target<tick){
   let k=target-target%300
   while(!checkpoints.has(k))k-=300
   current.set(checkpoints.get(k));tick=k;advance(current,next,k*step)
  }
  while(tick<target){
   swap();tick++
   if(tick%300===0&&!checkpoints.has(tick)&&checkpoints.size<2100)checkpoints.set(tick,current.slice())
   advance(current,next,tick*step)
  }
  const u=Math.min(1,Math.max(0,time/step-tick))
  for(const l of lanes)for(const car of l.list){
   const i=2*car.i
   const s=mod(current[i]+u*mod(next[i]-current[i],l.loop),l.loop)
   const [x,z,angle]=l.sample(Math.min(s,l.length))
   const fade=Math.max(0,Math.min(1,Math.min(s,l.length-s)/(l.limit*.72)))
   Object.assign(vehicles[car.i],{s,x,z,angle,fade,speed:current[i+1]+u*(next[i+1]-current[i+1])})
  }
 }
 return {lanes,vehicles,seek}
}

// A key controls the interval to its right. Integrate rate instead of
// multiplying absolute time so a speed change never teleports a vehicle.
export function compileTraffic(raw,total,fps){
 if(!Array.isArray(raw)||raw.length>12000)throw Error('교통 키 목록이 잘못되었습니다.')
 const keys=raw.map(({frame,speed})=>{
  if(!Number.isInteger(frame)||frame<0||frame>=total||!SPEEDS.includes(speed))throw Error('교통 키의 배속과 프레임을 확인하세요.')
  return {frame,speed}
 }).sort((a,b)=>a.frame-b.frame)
 const elapsed=[]
 for(let i=0;i<keys.length;i++){
  const a=keys[i-1],b=keys[i]
  if(a?.frame===b.frame)throw Error('같은 프레임에 교통 키가 있습니다.')
  elapsed.push(a?elapsed[i-1]+(b.frame-a.frame)*a.speed/fps:b.frame/fps)
 }
 function at(frame){
  let lo=0,hi=keys.length
  while(lo<hi){const m=lo+hi>>1;if(keys[m].frame<=frame)lo=m+1;else hi=m}
  const i=lo-1
  if(i<0)return {speed:1,seconds:frame/fps}
  return {speed:keys[i].speed,seconds:elapsed[i]+(frame-keys[i].frame)*keys[i].speed/fps}
 }
 return {keys,at}
}
