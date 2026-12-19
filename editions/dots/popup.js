import * as T from 'three'
import print from './popup-print.json' with {type:'json'}
import {craft,frame,world,white,snow,ink,metal,oak,swatches as paint} from './popup-craft.js'
import {boardFrame,posters} from './creator-board.js'
import {plazaLight} from './popup-light.js'
import placements from './popup-cast.json' with {type:'json'}
import {stageVisitors,dress} from './popup-cast.js'

const P=Math.PI,R=P/2
const [blue,lime,gold,pink,berry,orange]=paint
const light='#ffefcf',pearl='#f5f4f1',dark='#363946',silver='#c4c9d0',rim='#c8cfda',cream='#fff2dc'
const V=(x,y,z)=>new T.Vector3(x,y,z)
export async function makePopup(people,night){
 if(!people)return
 const {at,box,tube,plate,slab,ball,bar,ring,sign,block,shadow,sculpt,place,extrusion,finish}=await craft(people,night)
 let seed=568992
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
 const line=(x,y,z,w,h,d,col=light)=>box(x,y,z,w,h,d,col,'diffuser')
 const post=(x,z,r,h,col=metal)=>tube(x,h/2,z,r,h,col,'steel','y',14)
 // A stand-off letter set made from the same Korean type as the printed signage.
 const profile=print.letters.contours.map(({outer,holes})=>{
  const shape=new T.Shape(outer.map(p=>new T.Vector2(...p)))
  shape.holes=holes.map(loop=>new T.Path(loop.map(p=>new T.Vector2(...p))))
  return extrusion(shape,14,1.25)
 })
 function title(x,y,z,w,colour=ink){
  const s=w/print.letters.width
  for(const g of profile)place(g,x,y,z,colour,'enamel',0,0,0,V(s,s,s))
 }
 // Rounded acrylic badges, also used on the paper trays.
 const shapes=[
  [[-48,5],[-43,22],[-30,29],[-21,44],[-3,48],[13,40],[28,39],[42,28],[42,14],[51,1],[45,-17],[33,-24],[26,-39],[11,-46],[-4,-40],[-17,-45],[-35,-37],[-39,-22],[-49,-12]],
  [[-43,8],[-42,28],[-31,40],[-14,40],[0,29],[14,40],[30,40],[42,28],[43,8],[49,-7],[45,-26],[30,-38],[0,-41],[-30,-38],[-45,-26],[-49,-7]],
  [[-47,-12],[-13,42],[0,47],[13,42],[47,-12],[46,-30],[32,-39],[-32,-39],[-46,-30]],
  [[0,28],[15,41],[35,39],[48,24],[48,6],[23,-35],[0,-45],[-23,-35],[-48,6],[-48,24],[-35,39],[-15,41]]
 ].map(points=>{
  const outline=new T.Shape(),v=points.map(([x,y])=>new T.Vector2(x*.01,y*.01))
  const mid=(a,b)=>a.clone().lerp(b,.5)
  const start=mid(v.at(-1),v[0]);outline.moveTo(start.x,start.y)
  for(let i=0;i<v.length;i++){
   const p=v[i],m=mid(p,v[(i+1)%v.length]);outline.quadraticCurveTo(p.x,p.y,m.x,m.y)
  }
  const geo=new T.ExtrudeGeometry(outline,{depth:1,bevelEnabled:false,curveSegments:3})
  geo.translate(0,0,-.5);return geo
 })
 function badge(id,x,y,z,w,d=.025,horizontal=false,a=0,col=paint[id%4]){
  place(shapes[id%4],x,y,z,col,horizontal&&d<.01?'decal':'enamel',horizontal?-R:0,horizontal?a:0,horizontal?0:a,V(w,w,d))
 }
 function motif(x,y,z,w=.21){
  for(let i=0;i<4;i++)badge(i,x+(i-1.5)*1.22*w,y,z,w,.036,false,[-.17,.06,.08,-.04][i])
 }
 function deck(w,d,col=pearl){
  slab(0,.012,0,w,d,.071,.48,col,'shell',.012)
  slab(0,.05,0,w-.105,d-.105,.016,.45,white)
  shadow(0,.039,0,w*1.4,d*1.32)
 }
 function baseDot(i,x,z,w,h,yaw=0,base=.04){
  const r=w*.643
  at(x,base,z,yaw,()=>{
   shadow(0,.006,0,r*3.44,r*3.4)
   tube(0,h*.5,0,r,h,white,'shell','y',56)
   tube(0,.038,0,r+.011,.044,silver,'steel','y',56)
   tube(0,h-.03,0,r+.008,.036,light,'diffuser','y',56)
   tube(0,h+.001,0,r-.065,.017,'#ebebf2','shell','y',56)
   ring(0,h+.012,0,r-.037,.012,paint[i],'enamel',true)
   sculpt(i,0,h+.012,0,w)
   if(h>.32){
    plate(0,h*.5,r+.006,w*.58,.183,.042,.073,white,'shell')
    sign('label'+i,0,h*.5,r+.030,w*.465,null,0,'print')
   }
   block(0,0,r*2,r*2,r)
  })
 }
 // Bent corner mullions, halo reveal, roof and suspended soffit.
 function pavilion(w,d,h,r){
  deck(w+.09,d+.09)
  const aw=w+.45,ad=d+.47
  slab(0,h-.064,0,aw-.14,ad-.14,.13,r-.07,metal,'steel',.015)
  slab(0,h+.012,0,aw-.07,ad-.07,.053,r-.03,light,'diffuser')
  slab(0,h+.44,0,aw,ad,.823,r,white,'shell',.055)
  slab(0,h+.858,0,aw-.09,ad-.09,.036,r-.03,rim,'steel')
  slab(0,h+.912,0,aw-.038,ad-.038,.088,r,pearl,'shell',.026)
  slab(0,h+.961,0,aw-.41,ad-.41,.026,r*.8,'#e6e9ed')
  slab(0,h-.126,0,w-.33,d-.25,.06,r*.68,'#d6b890','wood')
  for(let i=0;i<Math.floor((w-.99)/.17);i++){
   box(-w/2+.61+i*.17,h-.16,0,.095,.038,d-.87,oak,'wood')
  }
  for(const s of [-1,1]){
   for(const x of [-1,1]){
    const xx=x*(w/2-.36),zz=s*(d/2-.38)
    post(xx,zz,.138,h,white)
    tube(xx,.154,zz,.168,.215,metal,'steel')
    block(xx,zz,.29,.29,.145)
   }
   line(0,h-.184,s*(d/2-.75),w-1.46,.025,.04)
   // Side windows with character-shaped transfers and small steel clips.
   at(s*(w/2-.27),0,0,s*R,()=>{
    const width=d-.81
    box(0,1.44,0,width,2.73,.034,'#e7f3ff','glazing')
    box(0,.22,0,width,.32,.15,white)
    line(0,.115,.081,width,.026,.02)
    for(let i=-1;i<=1;i++)box(i*width*.48,1.545,0,.042,2.32,.068,silver,'steel')
    sign('silhouettes',0,1.58,.045,width*.94,h-.77)
    sign('silhouettes',0,1.58,-.045,width*.94,h-.77,P)
    block(0,0,width,.19)
    sign('chat',0,h+.425,.524,2.13)
   })
   for(let j=0;j<3;j++){
    tube((j-1)*(w*.315),h-.182,s*.883,.108,.031,white,'diffuser')
   }
  }
  box(0,h*.5,-d/2+.31,w-.67,h,.21,white,'shell',.045)
  block(0,-d/2+.31,w-.67,.23)
  at(0,0,-d/2+.198,P,()=>{
   sign('chat',0,h+.435,.475,2.21)
   sign('silhouettes',-w*.308,1.47,.022,1.74,2.06)
   sign('silhouettes',w*.308,1.47,.022,1.74,2.06)
   title(0,1.63,.046,2.38)
   sign('word',0,1.089,.022,1.93)
  })
 }
 function roofToy(i,x,y,z,w,angle){
  at(x,y,z,angle,()=>{
   tube(0,.075,0,w*.58,.15,white,'shell','y',56)
   ring(0,.152,0,w*.544,.022,'#eff8ff','diffuser',true)
   sculpt(i,0,.149,0,w,0,'canopy')
  })
 }
 function register(x,y,z){
  box(x,y+.024,z,.289,.048,.193,metal,'steel',.01)
  box(x,y+.12,z,.06,.192,.051,metal,'steel')
  box(x,y+.26,z,.434,.286,.045,ink,'shell',.02,0,-.15)
  sign('chat',x,y+.26,z+.026,.318,null,0,'led',-.15)
 }
 function counter(x,z,w,h=1,d=.86){
  at(x,0,z,0,()=>{
   slab(0,.137,0,w-.14,d-.09,.18,.15,ink,'steel')
   slab(0,.206,0,w-.1,d-.06,.035,.156,light,'diffuser')
   slab(0,h*.5+.092,0,w,d,h-.179,.169,white,'shell',.018)
   slab(0,h+.016,0,w+.073,d+.07,.071,.186,oak,'wood',.014)
   for(let s of [-1,1])for(let j=0;j<7;j++)box(s*(w/2-.205-j*.042),.566,d/2+.003,.011,h-.331,.012,rim,'steel')
   block(0,0,w+.06,d+.05,.18);shadow(0,.067,0,w*1.42,d*1.61)
  })
 }
 function bag(x,y,z,k,sz=1){
  at(x,y,z,0,()=>{
   const w=.32*sz,h=.394*sz,d=.16*sz
   box(0,h*.5,0,w,h,d,white,'shell',.009)
   box(0,h+.001,0,w-.021,.005,d-.012,'#9b8b77','wood')
   for(const s of [-1,1]){
    const u=.066*sz
    for(const m of [-1,1])bar([m*u,h,s*d*.43],[m*u,h+.099*sz,s*d*.43],.007*sz,ink)
    bar([-u,h+.099*sz,s*d*.43],[u,h+.099*sz,s*d*.43],.007*sz,ink)
   }
   if(k<0)sign('blossom',0,h*.5,d/2+.002,w*.865)
   else sign('icon'+k,0,h*.5,d/2+.002,w*.88)
  })
 }
 function shelf(x,z,w,n=4){
  box(x,1.31,z-.284,w,2.42,.074,'#efe3ce','wood')
  for(let j=0;j<3;j++){
   const y=.51+j*.674
   box(x,y,z,w,.058,.58,oak,'wood',.014)
   line(x,y-.032,z+.22,w-.11,.011,.016)
   for(let k=0;k<n;k++){
    const i=(j*n+k)%6,u=x+(k-(n-1)/2)*(w-.13)/n
    if(j===1){
     sculpt(i,u,y+.036,z,.269,0,'sample')
    }else if(j===0){
     for(let t=0;t<3;t++)box(u,y+.089+.12*t,z,.32,.115,.31,t===1?white:paint[i],'enamel')
    }else bag(u,y+.034,z,k%2?-1:i)
   }
  }
  for(const s of [-1,1])box(x+s*w/2,1.35,z,.058,2.38,.58,white)
 }
 function archTrace(w,h,r,z,thick,col,key='enamel'){
  for(const s of [-1,1]){
   const x=(w/2-r)*s
   bar([w/2*s,.036,z],[w/2*s,h-r,z],thick,col,key)
   for(let i=0;i<10;i++){
    const point=a=>[x+s*r*Math.cos(a),h-r+r*Math.sin(a),z]
    bar(point(i*P/20),point((i+1)*P/20),thick,col,key)
   }
  }
  bar([-w/2+r,h,z],[w/2-r,h,z],thick,col,key)
 }

 // Spring end. Open front service counter with real stock behind the glass.
 at(8.79,0,-1.15,R,()=>{
  pavilion(7.42,4.40,2.93,.67)
  title(0,3.38,2.466,2.51)
  for(const s of [-1,1])motif(s*2.46,3.38,2.455,.269)
  roofToy(0,-.11,3.91,.10,2.72,-.29)
  for(const s of [-1,1]){
   at(s*2.27,0,0,0,()=>shelf(0,-1.44,1.68,4))
   for(let k=0;k<6;k++)slab(s*2.235,3.925+(k%2)*.003,(k-2.5)*.22,1.12,.088,.035,.04,rim,'steel')
  }
  sign('booth',0,1.91,-1.771,2.67,null,0,'led')
  counter(0,1.39,4.88,1.03,.95)
  sign('blossom',0,.626,1.87,.777)
  register(1.51,1.086,1.29)
  for(const [i,x]of [-1.72,-1.34].entries())bag(x,1.084,1.4,i===0?-1:3)
  for(let j=0;j<4;j++)box(-.55+j*.266,1.1,1.65,.228,.038,.32,paint[j],'wood')
  plate(.623,1.253,1.642,.58,.34,.044,.03,white)
  sign('hello',.623,1.266,1.666,.51)
  for(let i=0;i<2;i++){
   const x=-.45+.26*i
   plate(x,1.29,1.358,.218,.312,.03,.015,white)
   sign('pass',x,1.29,1.375,.203)
  }
  baseDot(3,-2.683,3.075,1.38,.35,-.18)
  baseDot(0,2.642,3.035,1.138,.412,.15)
  for(const s of [-1,1]){
   for(let j=0;j<2;j++){
    const x=s*2.28,z=4.27+1.53*j
    tube(x,.037,z,.174,.072,metal,'steel')
    post(x,z,.026,.921)
    tube(x,.875,z,.053,.142,ink,'shell')
    block(x,z,.16,.16,.08)
   }
   box(s*2.28,.873,5.03,.022,.061,1.536,ink)
  }
 })
 // Pastel photo stage. The centre is kept clear for visitors.
 at(18.76,0,-3.98,.03,()=>{
  slab(0,.01,1.20,6.94,3.34,.09,.706,white,'shell',.018)
  slab(0,.055,1.2,6.743,3.15,.016,.665,'#d8e7ff','enamel')
  slab(0,.065,1.2,6.54,2.98,.012,.594,'#f3f6ff')
  plate(0,1.64,0,6.61,3.21,.29,.415,white,'shell',false,.036)
  sign('studio',0,1.619,.151,5.91,2.553)
  block(0,0,6.64,.34)
  plate(0,1.67,-.158,6.336,2.88,.04,.322,white)
  at(0,0,-.184,P,()=>{
   sign('dots',0,1.78,.003,4.34)
   sign('chat',0,.812,.003,1.32)
  })
  for(let i=0;i<3;i++){
   const width=6.59-i*.19
   archTrace(width,3.27-i*.091,.36,.175+i*.047,.063,[blue,white,'#ffacd1'][i],i===1?'diffuser':'enamel')
  }
  for(const s of [-1,1]){
   const xx=2.429*s
   for(const t of [1,-1]){
    const y=1.37+t*.909
    box(xx,y,.165,.302,.023,.018,white)
    box(xx+s*.136,y-t*.134,.165,.023,.281,.018,white)
   }
  }
  tube(0,.079,1.389,1.046,.027,white,'shell','y',58)
  ring(0,.097,1.389,.974,.013,'#a8c5f8','enamel',true)
  baseDot(1,-2.005,1.223,1.32,.42,.15,.08)
  baseDot(2,2.075,1.156,1.222,.44,-.21,.08)
  for(const s of [-1,1]){
   at(s*3.20,0,.64,s*R,()=>{
    plate(0,1.33,0,1.223,2.543,.155,.236,white)
    sign('banner'+(s===1?3:0),0,1.34,.082,.813,2.34)
    block(0,0,1.26,.151)
   })
  }
  plate(0,3.296,.244,2.057,.521,.146,.258,white,'shell',false,.019)
  sign('chat',0,3.30,.321,1.413)
  for(const x of [-.847,.847])tube(x,3.3,.321,.041,.025,pink,'diffuser','z')
  // Floor camera position.
  tube(.02,.042,5.343,.56,.012,blue,'decal','y',56)
  ring(.02,.056,5.343,.508,.014,white,'decal',true)
  slab(.02,.052,5.343,.457,.285,.017,.055,white,'decal')
  tube(.02,.065,5.343,.104,.012,blue,'decal')
  slab(.02,.057,5.189,.184,.079,.016,.033,white,'decal')
 })
 // Cheonggye pavilion: tall wood-framed phone, response wall, memo bar.
 at(38.43,0,-2.88,0,()=>{
  const w=8.28,d=4.10,h=2.847
  pavilion(w,d,h,.64)
  roofToy(3,-1.82,h+.973,0,2.13,.40)
  sign('lab',-2.06,h+.436,2.29,1.47)
  sign('return',1.42,h+.436,2.29,2.63)
  motif(-.666,h+.44,2.29,.131)
  slab(1.96,h+.985,-.05,3.86,1.42,.055,.28,white)
  sign('chat',1.96,h+1.016,-.05,3.762,null,0,'print',-R)
  for(let i=0;i<11;i++)box(1.89,h+.991,-1.71+i*.064,2.86,.046,.024,silver,'steel')
  // Desk-facing memo postage. A second panel faces the promenade.
  plate(1.21,1.74,-1.57,4.28,1.812,.203,.146,oak,'wood',false,.012)
  sign('memo',1.21,1.74,-1.464,4.166,1.707)
  plate(-1.73,1.659,-1.51,1.31,1.68,.123,.083,white)
  for(let i=0;i<4;i++)badge(i,-1.73,1.08+i*.38,-1.415,.33,.039,false,.14*(i-2))
  // Giant phone
  at(-2.502,0,.815,.134,()=>{
   slab(0,.116,0,1.87,1.21,.154,.412,silver,'steel')
   shadow(0,.064,0,2.3,1.8)
   plate(0,1.465,0,1.452,2.618,.313,.245,oak,'wood',false,.027)
   plate(0,1.465,.159,1.258,2.42,.06,.186,ink,'enamel',false,.013)
   sign('screen',0,1.465,.192,1.19,2.351,0,'led')
   box(.734,1.844,0,.031,.206,.035,metal,'steel')
   block(0,0,1.59,.58)
  })
  counter(1.396,1.23,4.042,.929,1.103)
  sign('journal',1.396,.562,1.789,1.057)
  for(let i=0;i<4;i++){
   const x=.295+i*.70
   box(x,1.009,1.19,.613,.057,.738,'#c59262','wood')
   box(x,1.042,1.19,.58,.019,.703,cream,'wood')
   for(let s of [-1,1])for(let m of [-1,1]){
    const k=(i+(m===1?1:0)+(s===1?2:0))%4
    badge(k,x+s*.139,1.083,1.19+m*.167,.212,.068,true,.12)
   }
   bar([x-.183,1.002,1.652],[x+.194,1.002,1.652],.014,ink,'shell')
   bar([x-.183,1.004,1.652],[x-.094,1.004,1.652],.017,white,'shell')
  }
  for(let i=0;i<4;i++){
   const u=i%2===0?-1:1
   badge(i,1.39+u*(1.08+.26*Math.floor(i/2)),.57,1.81,.224,.045,false,(i-1)*.12)
  }
  box(-.935,1.36,-.513,.091,2.61,2.2,pearl)
  block(-.935,-.513,.123,2.2)
  at(-1.538,0,1.321,0,()=>{
   tube(0,.593,0,.406,1.07,white)
   tube(0,1.12,0,.412,.047,oak,'wood')
   sculpt(1,0,1.146,0,.635,.12)
   block(0,0,.82,.82,.41)
  })
 })

 function souvenirCase(x,y,z,id){
  at(x,y,z,0,()=>{
   box(0,.044,0,.221,.087,.202,white,'shell',.009)
   sign('blossom',0,.045,.103,.078)
   box(0,.183,-.091,.207,.204,.01,snow)
   box(0,.278,0,.218,.023,.203,white,'shell',.009)
   box(0,.176,.094,.207,.18,.004,'#edfaff','glazing')
   box(0,.104,0,.093,.041,.083,pearl,'shell',.01)
   for(const s of [-1,1])box(s*.103,.176,0,.004,.18,.186,snow,'glazing')
   sculpt(id,0,.123,0,.132,0,'keycap')
  })
 }
 function dispenser(x,z,yaw,col){
  at(x,0,z,yaw,()=>{
   shadow(0,.067,0,2.17,1.91)
   tube(0,.177,0,.731,.217,metal,'steel','y',52)
   tube(0,.241,0,.75,.058,light,'diffuser','y',52)
   tube(0,.782,0,.747,1.02,pearl,'shell','y',56)
   tube(0,1.29,0,.758,.115,silver,'steel','y',56)
   tube(0,1.985,0,.744,1.295,'#e4f3ff','glazing','y',64,true)
   tube(0,2.65,0,.756,.119,silver,'steel','y',56)
   tube(0,2.74,0,.714,.078,white,'shell','y',56)
   ring(0,2.581,0,.724,.02,light,'diffuser',true)
   ring(0,1.358,0,.725,.021,col,'enamel',true)
   for(const s of [-1,1])tube(s*.736,1.933,0,.015,1.342,metal,'steel','y',10)
   // Layered prize capsules with a pale cap and tinted lower half.
   for(let row=0;row<6;row++){
    const count=row===5?10:18
    for(let j=0;j<count;j++){
     const a=j*2*P/count+row*.167+random()*.035
     const d=.594+random()*.02,xx=d*Math.sin(a),zz=d*Math.cos(a)
     const yy=1.455+row*.175+.048*random()+(row===5?random()*.109:0)
     const tint=paint[Math.floor(random()*4)]
     ball(xx,yy,zz,.202,.207,.202,tint,'enamel',10)
     const side=random()*P*2
     ball(xx+.028*Math.sin(side),yy+.03*(random()>.29?1:-1),zz+.028*Math.cos(side),.175,.166,.177,random()>.28?white:cream,'shell',10)
    }
   }
   for(let f=0;f<3;f++)at(0,0,0,-.867+.05*f,()=>{
    box(0,1.955,.744,f===0?.022:.007,1.16,.005,white,'glazing')
   })
   for(let i=0;i<18;i++){
    const a=i*2.4,d=Math.sqrt(i/18)*.48
    ball(d*Math.cos(a),2.463-random()*.112,d*Math.sin(a),.213,.211,.213,i%4===0?paint[i%3]:white,'shell',10)
   }
   // Dial, coin entry and steel-lined collection chute.
   tube(-.06,.992,.738,.203,.084,ink,'steel','z')
   tube(-.06,.992,.787,.164,.038,white,'shell','z')
   box(-.06,.992,.857,.293,.078,.102,col,'enamel',.027,-.21)
   at(0,0,0,.453,()=>{
    plate(0,1.04,.746,.112,.238,.029,.028,silver,'steel')
    box(0,1.065,.768,.019,.143,.021,ink)
   })
   plate(0,.545,.724,.623,.317,.112,.068,metal,'steel',false,.014)
   plate(0,.55,.784,.567,.265,.022,.042,ink)
   sign('take',0,.583,.801,.488,null,0,'led')
   slab(0,.418,.807,.583,.172,.029,.024,silver,'steel')
   block(0,0,1.69,1.69,.838)
  })
 }
 at(48.17,0,-3.21,0,()=>{
  deck(7.75,3.42)
  at(-1.66,0,0,0,()=>{
   for(const s of [-1,1])post(s*1.63,-.98,.067,3.22,metal)
   slab(0,3.17,-.12,4.02,2.78,.318,.67,white,'shell',.036)
   slab(0,3.006,-.12,3.84,2.64,.048,.66,light,'diffuser')
   plate(0,3.311,1.264,3.581,.706,.164,.343,white,'shell',false,.035)
   sign('capsule',0,3.308,1.351,2.183)
   badge(1,-1.347,3.311,1.372,.37,.082,false,-.17)
   badge(2,1.347,3.311,1.372,.37,.082,false,.21)
   plate(0,1.615,-1.055,3.63,2.95,.15,.246,'#dce8fd','enamel')
   sign('silhouettes',0,1.657,-.958,3.438,2.712)
   sign('prize',0,1.736,-1.14,2.25,null,P)
   block(0,-1.05,3.65,.171)
   dispenser(-.939,.31,-.108,blue)
   dispenser(.934,.31,.117,pink)
  })
  at(2.045,0,0,0,()=>{
   plate(0,1.54,-1.14,3.43,3.045,.31,.194,white,'shell',false,.027)
   shelf(0,-.704,3.18,7)
   block(0,-.998,3.47,1.14)
   slab(0,3.183,-.045,3.67,3.26,.348,.485,white,'shell',.036)
   slab(0,2.996,-.045,3.553,3.13,.044,.483,light,'diffuser')
   for(const s of [-1,1]){
    post(s*1.629,1.126,.073,3.064,white)
    block(s*1.629,1.126,.17,.17,.082)
   }
   plate(0,3.304,1.571,3.58,.729,.164,.343,white,'shell',false,.026)
   sign('pickup',0,3.306,1.657,1.928)
   sign('chat',0,1.64,-1.304,2.54,null,P)
   counter(0,.976,2.792,1.012,.77)
   register(-.75,1.07,.927)
   for(let j=0;j<4;j++)souvenirCase(-.118+.305*j,1.065,1.18,j)
   bag(1.089,1.067,.876,-1)
   sign('dotline',0,.642,1.372,2.044)
   roofToy(5,0,3.36,0,1.437,.22)
  })
 })
 // Gateway: four colour reveals inside a white, walk-through portal.
 at(55.51,0,-.747,R,()=>{
  const w=7.53,h=4.51,r=.88
  const portal=new T.Shape()
  portal.moveTo(-w/2,0);portal.lineTo(-w/2,h-r)
  portal.absarc(-w/2+r,h-r,r,P,R,true)
  portal.lineTo(w/2-r,h);portal.absarc(w/2-r,h-r,r,R,0,true)
  portal.lineTo(w/2,0);portal.lineTo(3.125,0);portal.lineTo(3.125,2.633)
  portal.absarc(2.503,2.633,.622,0,R)
  portal.lineTo(-2.503,3.255);portal.absarc(-2.503,2.633,.622,R,P)
  portal.lineTo(-3.125,0)
  portal.closePath()
  place(extrusion(portal,1.219,.047),0,.04,0,white)
  for(let i=0;i<4;i++)archTrace(6.137,3.2,.62,.425-i*.287,.094,paint[i])
  for(const s of [-1,1]){
   const x=s*3.45
   shadow(x,.041,0,1.804,2.68)
   slab(x,.095,0,1.11,1.88,.22,.24,silver,'steel',.013)
   slab(x,.228,0,1.014,1.745,.058,.23,light,'diffuser')
   block(x,0,1.09,1.83,.237)
   for(const k of [-1,1]){
    at(x,0,k*.62,k===1?0:P,()=>{
     for(let j=0;j<4;j++)badge(j,0,1.08+j*.461,.029,.345,.054,false,(j-2)*.085)
    })
   }
   archTrace(w-.121,h-.016,.83,s*.613,.022,'#fff4df','diffuser')
  }
  title(0,3.928,.691,3.083)
  for(const s of [-1,1]){
   tube(2.523*s,3.918,.637,.364,.082,s<0?'#eaeef4':ink,'shell','z',56)
   if(s<0){
    box(-2.523,3.918,.697,.326,.044,.042,ink)
    box(-2.523,3.918,.697,.044,.326,.042,ink)
   }else{
    box(2.523,3.902,.705,.048,.384,.035,white)
    for(const t of [-1,1])box(2.523+t*.083,4.014,.705,.048,.267,.035,white,'shell',0,t*.78)
   }
  }
  at(0,0,-.625,P,()=>{
   sign('chat',0,3.92,.005,3.737)
   for(const s of [-1,1])motif(s*2.429,3.91,.031,.223)
  })
  for(let i=0;i<4;i++)badge(i,(i-1.5)*1.328,4.62,0,.862,.074,true,-.18)
  for(const s of [-1,1]){
   for(let j=0;j<3;j++){
    const x=s*(2.25-.38*j)
    tube(x,.046,1.227,.088,.01,paint[(j+(s===1?1:0))%4],'decal','y',24)
   }
  }
  baseDot(4,-3.308,1.735,1.113,.389,-.217)
  at(3.15,0,1.863,-.26,()=>{
   slab(0,.086,0,1.425,.853,.14,.169,silver,'steel')
   plate(0,1.122,0,1.361,2.16,.198,.182,white,'shell',false,.024)
   sign('way',0,1.168,.105,1.205,1.85)
   sign('banner3',0,1.211,-.106,.639,1.862,P)
   block(0,0,1.41,.85,.17)
  })
 })

 // Garden gallery. Islands keep the southern part of the promenade open.
 baseDot(4,25.23,1.602,1.16,.403,.42)
 baseDot(5,31.12,1.174,1.15,.385,-.247)
 at(28.2,0,1.163,.059,()=>{
  slab(0,.1,0,3.72,.694,.185,.226,white)
  for(const s of [-1,1])post(1.394*s,0,.051,1.057)
  plate(0,1.05,0,3.69,1.035,.139,.258,white,'shell',false,.026)
  title(0,1.112,.105,1.815)
  for(const s of [-1,1])badge(s>0?3:0,1.399*s,1.062,.132,.41,.112,false,.145)
  sign('word',0,.744,.082,1.49)
  sign('dotline',0,1.07,-.075,3.14,null,P)
  block(0,0,3.72,.68,.226)
 })
 // Thin fabric standards, supported on both hems.
 function flag(x,z,a,k){
  at(x,0,z,a,()=>{
   
   shadow(0,.026,0,1.12,1.02)
   slab(0,.066,0,.705,.664,.111,.127,metal,'steel')
   post(0,0,.036,3.712)
   tube(0,3.734,0,.059,.082,paint[k],'enamel')
   for(const y of [1.265,3.619]){
    bar([-.04,y,0],[.941,y,0],.019,metal)
    ball(.945,y,0,.059,.059,.059,ink)
   }
   const g=new T.PlaneGeometry(.81,2.339,12,12)
   const pos=g.attributes.position
   for(let i=0;i<pos.count;i++)pos.setZ(i,.039*Math.sin(pos.getX(i)*10+k)*Math.cos(pos.getY(i)*1.338))
   g.computeVertexNormals()
   place(g,.479,2.445,.002,white,'print',0,0,0,V(1,1,1),print.uv['banner'+k])
   const back=g.clone().rotateY(P)
   const bpos=back.attributes.position
   for(let i=0;i<bpos.count;i++)bpos.setZ(i,.039*Math.sin(bpos.getX(i)*10+k)*Math.cos(bpos.getY(i)*1.338))
   back.computeVertexNormals()
   place(back,.479,2.445,-.002,white,'print',0,0,0,V(1,1,1),print.uv['banner'+k])
   block(0,0,.701,.668,.12)
  })
 }
 for(const [i,x] of [6.02,16.32,26.42,36.39,46.06,56.22].entries())flag(x,-6.42,.82,i%4)
 for(const [i,x] of [17.32,27.45,37.4,47.64,55.4].entries())flag(x,6.18,1.975,(i+1)%4)
 // Directional dots and inlaid waypoints, no obstruction to pedestrians.
 for(let i=0;i<77;i++){
  const x=5.3+i*.677,z=3.594+.249*Math.sin(x*.572)
  if(x<12.69&&x>10.73||x>16.8&&x<20.54||x>24.65&&x<26.42)continue
  if(i%5===2)badge(Math.floor(i/5)%4,x,.024,z,.325,.005,true,R)
  else tube(x,.024,z,.077,.005,paint[Math.floor(i/5)%4],'decal','y',18)
 }
 for(const [x,z,t,k] of [[14.4,1.77,R,0],[23.1,1.87,R,3],[33.67,2.27,R,1],[44.21,2.42,R,2],[53.28,1.36,R,3]]){
  at(x,0,z,t,()=>{
   tube(0,.024,0,.418,.007,paint[k],'decal','y',42)
   for(const j of [-1,1])at(j*.078,0,-.056,j*.76,()=>box(0,.031,0,.065,.008,.302,white,'decal'))
   box(0,.03,.046,.066,.006,.331,white,'decal')
  })
 }
 for(const [id,x,z,a,h]of placements){
  const y=h+.014
  shadow(x,y,z,1.032,.785)
  block(x,z,.34,.34,.17)
 }
 // A visitor examines a freshly opened capsule.
 at(48.36,0,-1.067,38*P/180,()=>{
  ball(-.017,1.163,.332,.153,.144,.153,blue,'enamel')
  ball(-.017,1.193,.332,.151,.092,.151,white,'shell')
 })
 boardFrame({at,box,bar,tube,block,shadow})
 const site=finish()
 await posters(site,night)
 site.userData.crowd=stageVisitors(people)
 const animate=dress(people)
 plazaLight(site,people,night)
 let elapsed=0,epoch=null
 animate(0)
 return {
  live(now){epoch??=now;elapsed=(now-epoch)*.001;animate(elapsed)},
  movie(t){animate(t)},
  restore(){epoch=performance.now()-elapsed*1000;animate(elapsed)}
 }
}

