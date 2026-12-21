// Regenerate the R10 screen texture from a built R10 event stage, without
// capturing the on-screen UI. Run before the final web and HTML build.
// node editions/dots/connect-selfie.mjs <stage-source> <new-output-folder>
import {stage} from '../../source/tools/stage.mjs'
import {resolve,join} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const [, ,stagePath,dest]=process.argv
assert(stagePath&&dest,'Specify the R10 build and a new destination')
const folder=resolve(dest)
process.chdir(resolve(stagePath))
const app=await stage('studio-web-phone-camera',1440,856)
try{
 const {p,f}=app
 assert(await p.evaluate(()=>luuxStudio.camera('visit','r10')))
 await p.evaluate(()=>luuxStudio.camera('pause'))
 const jpeg=await f.evaluate(()=>{
  const api=seoul200,r=api.renderer,people=api.groups.People
  const width=506,height=1012,frame=1374
  const cameraPhone=people.getObjectByName('Phone_Violet_display')
  const draw=r.render
  let projected=false
  api.film('guide',{aspect:width/height})
  api.film('begin',{w:width,h:height,animate:true})
  try{
   r.render=function(scene,c){
    if(scene!==api.scene||!c.isPerspectiveCamera||c===api.camera)return draw.call(this,scene,c)
    const was=c.clone(),world=c.matrixWorld.clone()
    const group=people.getObjectByName('R10 · selfie')
    if(!group?.visible)throw Error('Missing phone and actor pose')
    const marks=group.children.filter(o=>o.isSprite&&o.visible)
    try{
     // The emoji are a motion-graphics layer outside the photograph.
     for(const sprite of marks)sprite.visible=false
     cameraPhone.getMatrixAt(10,world)
     world.premultiply(people.matrixWorld)
     c.position.set(0,.066,-.0056).applyMatrix4(world)
     c.quaternion.setFromRotationMatrix(world.extractRotation(world))
     c.rotateY(.012)
     c.near=.04;c.fov=105;c.aspect=width/height
     c.updateProjectionMatrix()
     c.projectionMatrix.elements[9]-=.32
     c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
     c.updateMatrixWorld(true)
     projected=true
     return draw.call(this,scene,c)
    }finally{
     for(const sprite of marks)sprite.visible=true
     c.copy(was)
    }
   }
   const b=api.film('frame',{w:width,h:height,images:[],time:frame/30})
   const canvas=document.createElement('canvas')
   canvas.width=width;canvas.height=height
   try{canvas.getContext('2d',{alpha:false}).drawImage(b,0,0)}finally{b.close()}
   if(!projected)throw Error('No selfie captured')
   return canvas.toDataURL('image/jpeg',.96)
  }finally{
   r.render=draw
   api.film('end',{})
  }
 })
 assert.deepEqual(app.errors,[])
 assert.deepEqual(app.outside,[])
 mkdirSync(folder,{recursive:true})
 writeFileSync(join(folder,'Selfie_N1374.jpg'),Buffer.from(jpeg.split(',')[1],'base64'),{flag:'wx'})
 writeFileSync(join(folder,'selfie-photo.js'),"// R10 N1374, photographed before the flash. See editions/dots/connect-selfie.mjs.\nexport const photo='"+jpeg+"'\n",{flag:'wx'})
 console.log('Inspect the still before copying selfie-photo.js into editions/dots/connect/r10 and rebuilding.')
}finally{await app.close()}
