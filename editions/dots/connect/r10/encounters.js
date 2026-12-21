import {makeFelipe} from './felipe.js'
import {makeFelipe12} from '../a2/felipe.js'
import {makeFrog} from './frog.js'
import {makeSelfie10} from './selfie.js'
import {makeMusic} from '../r11/music.js'
import {makeBaker} from '../r11/baker.js'
import {makeCookie} from '../r12/cookie.js'
import {makeFaces} from './faces.js'

// These overrides exist only for one draw. Never advance an actor by dt.
// Restore the masks before the earlier takes restore their own instance data.
export function makeEncounters(context){
 let felipe,felipeA2,frog,selfie,faces,music,baker,cookie
 const stack=[]
 function apply(n,camera,renderer,revised=false,short=false,a2=false){
  function use(rig,pose,version){
   stack.push(rig)
   return rig.apply(n,camera,renderer,pose,version)
  }
  if(n>=285&&n<635)use(a2?(felipeA2??=makeFelipe12(context)):(felipe??=makeFelipe(context)))
  if(n<1030||n>=1502)return
  let actor
  const photo=revised&&camera.userData?.luuxReportPhoto===true
  if(n>=1164&&n<1272)actor=use(frog??=makeFrog(context),revised)
  if(revised&&n>=1272&&n<1317)actor=use(music??=makeMusic(context),photo,short)
  if(n>=1317&&n<1449)actor=use(selfie??=makeSelfie10(context),revised)
  if(photo&&n>=1449)actor=use(baker??=makeBaker(context),true)
  if(photo||(short&&n>=1449)){
   const names=['Connect R2 · travelling star','Connect · responses','Welcome · fingertip','Connect R6 · cheek heart']
   for(const name of names){
    const obj=context.people.getObjectByName(name)
    if(obj?.visible){obj.visible=false;stack.push({restore(){obj.visible=true}})}
   }
  }
  if(short&&n>=1449&&!photo)actor=use(cookie??=makeCookie(context))
  use(faces??=makeFaces(context),actor??null)
 }
 function restore(){
  while(stack.length)stack.pop().restore()
 }
 function dispose(){
  restore()
  for(const rig of [faces,cookie,baker,music,selfie,frog,felipe,felipeA2])rig?.dispose()
 }
 return {apply,restore,dispose}
}
