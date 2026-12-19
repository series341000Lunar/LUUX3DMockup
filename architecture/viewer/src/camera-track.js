import {Vector3,Quaternion,Matrix4} from 'three'
import {TIME} from './solar.js'
import {compileTraffic} from './traffic-flow.js'

export const rates=[24,25,29.97,30,50,59.94,60]
export const hz=n=>n===29.97?30000/1001:n===59.94?60000/1001:n
const fail=message=>{throw Error(message)}
function number(n,min,max,label){
 if(!Number.isFinite(n)||n<min||n>max)fail(label+' 범위를 확인하세요.')
 return n
}
function array(a,n,label){
 if(!Array.isArray(a)||a.length!==n||!a.every(Number.isFinite))fail(label+' 값이 잘못되었습니다.')
 return a.slice()
}
export function pointAhead(key,distance=25){
 return new Vector3(0,0,-distance).applyQuaternion(new Quaternion().fromArray(key.q))
  .add(new Vector3(...key.eye)).toArray()
}
const aim=(eye,target)=>new Quaternion().setFromRotationMatrix(
 new Matrix4().lookAt(new Vector3(...eye),new Vector3(...target),new Vector3(0,1,0))
).toArray()
function normalize(key,mode,length,map,targeted){
 const {frame,ease='smooth'}=key
 if(!Number.isInteger(frame)||frame<0||frame>=length)fail('키 위치가 테이크 범위를 벗어납니다.')
 if(!['smooth','linear','hold'].includes(ease))fail('보간 방식 오류')
 const eye=array(key.eye,3,'위치')
 if(eye.some(n=>Math.abs(n)>4000))fail('위치가 도시에서 너무 멉니다.')
 const height=mode==='walk'?number(key.height??1.65,.2,12,'지면 위 눈높이'):null
 if(mode==='walk'){
  const h=map.sample(eye[0],eye[2],eye[1]-height)
  if(h==null)fail(frame+'f 위치에서 걸을 수 없습니다.')
  eye[1]=h+height
 }
 const q=new Quaternion()
 let lookAt=key.lookAt===undefined?null:array(key.lookAt,3,'타깃').map(n=>number(n,-8000,8000,'타깃'))
 if(lookAt&&(targeted||!key.q)){
  if(Math.hypot(...eye.map((v,i)=>v-lookAt[i]))<.001)fail('카메라와 타깃을 떨어뜨려 주세요.')
  q.fromArray(aim(eye,lookAt))
 }else{
  q.fromArray(array(key.q,4,'회전'))
  if(q.length()<.00001||!Number.isFinite(q.length()))fail('회전값을 확인하세요.')
  q.normalize()
 }
 if(targeted&&!lookAt)lookAt=pointAhead({eye,q:q.toArray()})
 return {frame,eye,q:q.toArray(),...(lookAt?{lookAt}:{}),...(height?{height}:{}),fov:number(key.fov??50,1,165,'수직 화각'),near:number(key.near??.1,.01,500,'클리핑'),
   offset:array(key.offset??[0,0],2,'투영 이동').map(n=>number(n,-5,5,'투영 이동')),ease}
}

// Validate the route once, in chronological order. A seek never depends on a previous frame.
function ground(a,b,map,budget){
 const [x,y,z]=a.eye,dx=b.eye[0]-x,dz=b.eye[2]-z
 const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.07))
 if((budget.remaining-=count)<0)fail('보행 경로가 너무 깁니다.')
 let h=y-a.height
 const heights=new Float64Array(count+1)
 heights[0]=h
 for(let i=1;i<=count;i++){
  const v=map.sample(x+dx*i/count,z+dz*i/count,h)
  if(v==null||Math.abs(v-h)>.31)fail(a.frame+'–'+b.frame+'f 사이에 장애물이나 단차가 있습니다. 중간 키를 추가하세요.')
  heights[i]=h=v
 }
 if(Math.abs(h+b.height-b.eye[1])>.02)fail('연결되지 않은 두 층입니다. 별도 테이크로 나누세요.')
 return heights
}
const mix=(a,b,t)=>a+(b-a)*t
export function compile(data,getMap){
 if(data?.version!==1||!rates.includes(data.fps)||!Array.isArray(data.takes)||data.takes.length>128)fail('LUUX 카메라 파일 형식을 확인하세요.')
 let total=0,keysTotal=0
 const budget={remaining:500000}
 const segments=data.takes.map((s,i)=>{
  const {mode,frames}=s
  if(!['fly','walk'].includes(mode)||!Number.isInteger(frames)||frames<2||
    typeof s.name!=='string'||!s.name.trim()||s.name.length>64||!Array.isArray(s.keys)||!s.keys.length)fail((i+1)+'번 테이크 설정 오류')
  if((keysTotal+=s.keys.length)>12000)fail('키프레임은 최대 12,000개입니다.')
  const start=total
  total+=frames
  if(total>hz(data.fps)*3600)fail('전체 길이는 1시간 이내로 설정하세요.')
  const map=mode==='walk'?getMap():null
  const targeted=s.targeted??s.keys.some(k=>k.lookAt!==undefined)
  if(typeof targeted!=='boolean')fail('타깃 모드 값이 잘못되었습니다.')
  const keys=s.keys.map(k=>normalize(k,mode,frames,map,targeted)).sort((a,b)=>a.frame-b.frame)
  const heights=[]
  for(let j=1;j<keys.length;j++){
   const a=keys[j-1],b=keys[j]
   if(a.frame===b.frame)fail('같은 프레임에 이미 키가 있습니다.')
   if(map&&a.ease!=='hold')heights[j-1]=ground(a,b,map,budget)
  }
  return {start,heights,take:{mode,name:s.name.trim(),frames,keys,targeted}}
 })
 const raw=data.sun??[]
 if(!Array.isArray(raw)||raw.length>12000)fail('일조 키 목록이 잘못되었습니다.')
 const sun=raw.map(({frame,hour})=>{
  if(!Number.isInteger(frame)||frame<0||frame>=total)fail('일조 키가 타임라인 범위를 벗어납니다.')
  return {frame,hour:number(hour,TIME.min,TIME.max,'서울 시각')}
 }).sort((a,b)=>a.frame-b.frame)
 if(sun.some((k,i)=>k.frame===sun[i-1]?.frame))fail('같은 프레임에 일조 키가 이미 있습니다.')
 const traffic=compileTraffic(data.traffic??[],total,hz(data.fps))
 const project={version:1,fps:data.fps,takes:segments.map(s=>s.take),sun,sunEnabled:data.sunEnabled!==false,
  traffic:traffic.keys,trafficEnabled:data.trafficEnabled!==false}
 const trafficAt=frame=>project.trafficEnabled?traffic.at(frame):{seconds:0,speed:0}
 function hourAt(frame){
  if(!sun.length||!project.sunEnabled)return null
  const i=Math.max(0,sun.findLastIndex(k=>k.frame<=frame)),a=sun[i],b=sun[i+1]
  return b&&frame>a.frame?mix(a.hour,b.hour,(frame-a.frame)/(b.frame-a.frame)):a.hour
 }
 function at(frame){
  if(!total)fail('테이크를 추가하세요.')
  frame=Math.max(0,Math.min(total-1,number(frame,0,Number.MAX_SAFE_INTEGER,'프레임')))
  const index=segments.findLastIndex(s=>s.start<=frame)
  const {take,start,heights}=segments[index],local=frame-start
  const {mode,keys,targeted}=take
  const hour=hourAt(frame)
  let lo=0,hi=keys.length
  while(lo<hi){const mid=lo+hi>>1;if(keys[mid].frame<=local)lo=mid+1;else hi=mid}
  const j=Math.max(0,lo-1),a=keys[j],b=keys[j+1]
  if(!b||local<=a.frame||a.ease==='hold')return {...a,mode,index,local,targeted,hour,traffic:trafficAt(frame)}
  let t=(local-a.frame)/(b.frame-a.frame)
  if(a.ease==='smooth')t=t*t*(3-2*t)
  const eye=a.eye.map((n,i)=>mix(n,b.eye[i],t))
  const path=heights[j]
  const height=path?mix(a.height,b.height,t):undefined
  if(path){
   const p=t*(path.length-1),left=Math.floor(p)
   eye[1]=height+mix(path[left],path[Math.min(left+1,path.length-1)],p-left)
  }
  const lookAt=targeted?a.lookAt.map((v,i)=>mix(v,b.lookAt[i],t)):undefined
  const q=targeted&&Math.hypot(...eye.map((v,i)=>v-lookAt[i]))>.001?aim(eye,lookAt):
   new Quaternion().fromArray(a.q).slerp(new Quaternion().fromArray(b.q),t).toArray()
  return {mode,index,local,eye,q,lookAt,targeted,hour,height,traffic:trafficAt(frame),
    fov:mix(a.fov,b.fov,t),near:mix(a.near,b.near,t),offset:a.offset.map((v,i)=>mix(v,b.offset[i],t))}
 }
 return {project,total,segments,at,hourAt,trafficAt,seconds:total/hz(data.fps)}
}
export function sampleProject(){
 const point=(frame,eye,lookAt,fov)=>({frame,eye,lookAt,fov,near:.25})
 return {version:1,fps:30,sun:[{frame:0,hour:14.5},{frame:110,hour:19.5},{frame:209,hour:21.5}],
  traffic:[{frame:0,speed:1},{frame:45,speed:4},{frame:90,speed:16},{frame:195,speed:2}],takes:[
  {name:'청계광장 상공',mode:'fly',frames:120,keys:[
    point(0,[-101,75,93],[-5,41,-4],52),point(119,[-55,35,78],[-6,47,-4],55)]},
  {name:'붉은 길에서',mode:'walk',frames:90,keys:[
    point(0,[-84.25,1.84,110],[-6,39,-4],57),point(89,[-84.25,1.84,107.5],[-6,55,-4],46)]}
 ]}
}
