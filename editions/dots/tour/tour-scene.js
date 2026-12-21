import * as T from 'three'
import {makeCredits} from './connect/a2/credits.js'
import {duration as body} from './connect/r12/program.js'
import {field} from './connect/r12/interview.js'
import {makeFieldReport,makeTitle} from './connect/r11/report.js'
import {exposure} from './connect/r9/program.js'
import {makeSky,makeOpening} from './connect/r9/sky.js'
import {makePortrait} from './connect/portrait.js'
import {surface,displays,drawFlight,layoutDisplay,drawWall} from './memo-paint.js'

// Display-only props. These never enter the saved note list or alter an upload.
const line=(p,ink=0,w=17)=>({p,ink,w})
const text=(label,y=260,w=63)=>({text:label,p:[360,y],w,ink:0,max:437})
const arc=(x,y,r,a,b)=>Array.from({length:33},(_,i)=>{
 const t=a+(b-a)*i/32
 return [x+r*Math.cos(t),y+r*Math.sin(t)]
}).flat()
const notes=[
 {id:'tour-01',paper:1,ops:[text('오늘도 웃자!',226),line([300,326,300,364]),line([416,326,416,364]),line(arc(358,351,126,.35,2.79)),line([242,379,212,400],1),line([471,379,501,400],1)]},
 {id:'tour-02',paper:0,ops:[text('한 걸음씩',283),line([213,439,296,357,354,402,471,304],3,25),line([415,304,474,302,472,369],3,22)]},
 {id:'tour-03',paper:3,ops:[text('좋아해, 서울',290,56),line(arc(324,401,38,Math.PI,.06).concat(arc(399,401,38,Math.PI,6.28),[360,482,286,402]),1,19)]},
 {id:'tour-04',paper:2,ops:[text('다시 시작!',315),line([269,427,343,489,450,380],3,26)]}
]
function texture(canvas,flipY){
 const m=new T.CanvasTexture(canvas)
 m.colorSpace=T.SRGBColorSpace;m.flipY=flipY;m.anisotropy=4
 return m
}
export function tourScene({groups,screens,mapping,onAir,hover,popScene,materials,renderer}){
 const wall=groups.People?.getObjectByName('Plaza_MemoWall')
 let fieldReport,report,title,bg,ink,wallMap,led,layout,previous,portrait,sky,opening,credits
 function paintCity(scene,camera,cue){
  const arrival=cue?.revision>=736&&cue.revision<870
  if(!cue?.focus||(!arrival&&cue.local<=5)||cue.local>=18.88)return renderer.render(scene,camera)
  portrait??=makePortrait(renderer)
  const strength=cue.local<13+5/30?.91:cue.local<14.7?.28:cue.local<16.2?.14:.46*(1-T.MathUtils.smoothstep(cue.local,18,18.88))
  const portraitShot=cue.r10Frame>=1164&&cue.r10Frame<1449
  portrait.paint(scene,camera,cue.focus,cue.reportFrame!=null?.33:portraitShot?.54:arrival?.63:strength*T.MathUtils.smoothstep(cue.local,5,5.47))
 }
 function prepare(){
  if(led)return
  const board=surface(1600,656)
  drawWall(board.getContext('2d'),notes)
  wallMap=texture(board,true)
  bg=surface(...displays.Donga.size).getContext('2d')
  ink=surface(...displays.Donga.size).getContext('2d')
  led=texture(ink.canvas,false)
 }
 function paint(effect,local){
  if(effect==='city'||effect==='wall')return screens.Donga.original
  const page=effect==='finale'?1:0
  if(previous!==page){
   previous=page
   layout=layoutDisplay(bg,'Donga',page?notes.slice(0,1):notes,page,2)
  }
  const t=effect==='posted'?layout.end:Math.min(layout.end,Math.max(0,(local-.32)*1000))
  if(t!==layout.drawn){
   drawFlight(ink,layout,t)
   layout.drawn=t;led.needsUpdate=true
  }
  return led
 }
 function render(cue,camera,draw){
  if(!cue)return draw()
  if(cue.a2Frame>=body){
   credits??=makeCredits()
   return credits.draw(renderer,cue.a2Frame)
  }
  const {time,local}=cue,effect=cue.effect==='a2'?'r12':cue.effect
  const launch=effect==='connect'||effect==='revision'||effect==='r3'||effect==='r4'||effect==='r5'||effect==='r6'||effect==='r7'||effect==='r8'||effect==='r9'||effect==='r9b'||effect==='r10'||effect==='r11'||effect==='r12'
  if(!launch)prepare()
  const clock=launch?Math.min(29,local):time
  const real=cue.master!=null?(cue.master-750)/30:cue.revision==null?clock:(cue.revision-630)/30
  const wave=launch&&clock>=13+5/30-1e-7&&clock<14.7
  const ambient=cue.reportFrame!=null?real+cue.reportFrame/30:cue.r10Frame>=1317&&cue.r10Frame<1449?real+Math.max(0,cue.r10Frame-1370)/30:real
  onAir.movie(wave?(cue.master!=null?.96+(cue.master-1187)/30:clock-12.2):Math.max(0,ambient));hover.movie(ambient);popScene?.movie(Math.max(0,ambient))
  const board=screens.Donga,g=board.mesh.geometry
  const maps=Object.values(screens).map(s=>[s,s.material.map])
  // Keep the handoff above the statue readable against the two bright
  // commercial displays. Return to normal as the camera clears the plaza.
  const gains=[]
  if(cue.master>=1326&&cue.master<1410){
   const gain=.18+.82*T.MathUtils.smoothstep(cue.master,1382,1410)
   for(const {material} of [screens.Lumi,screens.Koreana,screens.KoreanaSide]){
    for(const tint of [material.color,material.emissive])if(tint?.isColor)gains.push([tint,tint.clone()])
   }
   for(const [tint,base] of gains)tint.copy(base).multiplyScalar(gain)
  }
  const uv=g.attributes.uv,water=materials.time.value
  const shown=wall?.visible,old=wall?.material.map,emission=wall?.material.emissiveMap
  try{
   materials.time.value=ambient
   if(wall&&!launch){
    wall.visible=true
    wall.material.map=wall.material.emissiveMap=wallMap
   }
   g.setAttribute('uv',mapping.uvSet.flat)
   for(const [s] of maps)s.material.map=s.original
   if(cue.r9Frame!=null&&cue.r8Frame>=1850&&cue.r8Frame<2027){
    sky??=makeSky(groups.People);sky.apply(cue.r8Frame)
   }
   if(cue.reportFrame!=null){
    if(cue.r12Frame!=null){
     fieldReport??=makeFieldReport(groups.People,field)
     return fieldReport.render(renderer,camera,cue.reportFrame,draw)
    }
    report??=makeFieldReport(groups.People)
    return report.render(renderer,camera,cue.reportFrame,draw)
   }
   if(launch){
    const result=hover.connect(clock,screens,draw,renderer,camera,cue.revision,real,cue.master,cue.output,effect==='r5'||effect==='r6'||effect==='r7'||effect==='r8'||effect==='r9'||effect==='r9b'||effect==='r10'||effect==='r11'||effect==='r12',cue.r6Frame,cue.r7Frame,cue.r8Frame,cue.r9Frame,cue.r10Frame,cue.r11Frame,cue.r12Frame,cue.a2Frame!=null)
    if(cue.r9Frame<90){
     opening??=makeOpening()
     opening.draw(renderer,cue.r9Frame)
     if(cue.r11Frame!=null){
      title??=makeTitle()
      title.draw(renderer,1-exposure(cue.r11Frame))
     }
    }
    return result
   }
   board.material.map=paint(effect,local)
   return draw()
  }finally{
   sky?.restore()
   if(wall){wall.visible=shown;wall.material.map=old;wall.material.emissiveMap=emission}
   for(const [tint,base] of gains)tint.copy(base)
   for(const [s,map] of maps)s.material.map=map
   g.setAttribute('uv',uv);materials.time.value=water
  }
 }
 return {render,paint:paintCity,exposure,dispose(){credits?.dispose();fieldReport?.dispose();report?.dispose();title?.dispose();opening?.dispose();sky?.dispose();portrait?.dispose();hover.dispose();wallMap?.dispose();led?.dispose()}}
}
