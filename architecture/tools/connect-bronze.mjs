// Derive the moving sections of the supplied bronze assembly without
// exporting its textures, sword or a second copy of the fixed body.
// node architecture/tools/connect-bronze.mjs <StatuePose> <new.json>
import fs from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import * as T from '../../source/node_modules/three/build/three.module.js'
import {GLTFLoader} from '../../source/node_modules/three/examples/jsm/loaders/GLTFLoader.js'
const [folder,dst]=process.argv.slice(2)
const info=JSON.parse(fs.readFileSync(new URL('../../editions/dots/yi-stats.json',import.meta.url)))
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1})
const V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion(),rad=Math.PI/180
async function load(k,name){
 const bytes=fs.readFileSync(join(folder,name))
 assert.equal(createHash('sha256').update(bytes).digest('hex'),info.source[k])
 return (await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer,'')).scene
}
const fixed=await load('fixed','Yi_Statue.glb'),scene=await load('rig','Yi_Statue_Rig.glb')
scene.updateMatrixWorld(true)
let skin
scene.traverse(o=>{if(o.isSkinnedMesh)skin=o})
const joint=n=>scene.getObjectByName('mixamorig'+n)
const point=n=>joint(n).getWorldPosition(V())
const direction=(a,b)=>point(b).sub(point(a)).normalize()
function turn(name,delta){
 const o=joint(name)
 const p=o.parent.getWorldQuaternion(Q())
 o.quaternion.premultiply(p.clone().invert().multiply(delta).multiply(p)).normalize()
 o.updateMatrixWorld(true)
}
function orient(n,end,toward){turn(n,Q().setFromUnitVectors(direction(n,end),toward.normalize()))}
function basis(x,y){
 const z=V().crossVectors(x,y).normalize()
 return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,V().crossVectors(z,x),z))
}
const arm='LeftArm',fore='LeftForeArm',hand='LeftHand'
const chain=[arm,fore,hand]
const bind=chain.map(n=>({p:point(n).toArray(),q:joint(n).getWorldQuaternion(Q()).invert()}))
// Reproduce the existing event casting's fitting, including the wrist roll.
const posedHand=basis(direction(hand,hand+'Middle1'),direction(hand+'Pinky1',hand+'Index1'))
const palmDir=V(.81,.18,.55).normalize()
const delta=basis(palmDir,V(.55,0,-.81)).multiply(posedHand.invert())
const foreOriginal=joint(fore).getWorldQuaternion(Q()),handOriginal=joint(hand).getWorldQuaternion(Q())
orient(arm,fore,V(.84,-.47,.29))
// Split forearm roll between elbow and wrist while retaining the fitted fingers.
const forward=V(.612,.34,.715).normalize()
const align=Q().setFromUnitVectors(direction(fore,hand),forward).multiply(joint(fore).getWorldQuaternion(Q()))
const rolled=delta.clone().multiply(foreOriginal)
const axis=direction(fore,hand).applyQuaternion(joint(fore).getWorldQuaternion(Q()).invert()).applyQuaternion(rolled)
rolled.premultiply(Q().setFromUnitVectors(axis,forward))
turn(fore,align.slerp(rolled,.63).multiply(joint(fore).getWorldQuaternion(Q()).invert()))
turn(hand,delta.multiply(handOriginal).multiply(joint(hand).getWorldQuaternion(Q()).invert()))
const pivot=point('Neck').lerp(point('Head'),.43)
const look=Q().setFromEuler(new T.Euler(-13*rad,56*rad,-2*rad,'YXZ'))
const rotations=bind.map((a,i)=>joint(chain[i]).getWorldQuaternion(Q()).multiply(a.q))
const links=bind.map(({p},i)=>({p,q:(i?rotations[i-1].clone().invert().multiply(rotations[i]):rotations[i]).toArray()}))
const {position,normal}=fixed.children[0].geometry.attributes
const {skinIndex,skinWeight}=skin.geometry.attributes
const data=[],smooth=T.MathUtils.smoothstep
assert.equal(position.count,skinIndex.count)
const ids=skin.skeleton.bones.map(b=>chain.findIndex(name=>b.name.startsWith('mixamorig'+name)))
for(let i=0;i<position.count;i++){
 const v=V().fromBufferAttribute(position,i)
 const beard=smooth(v.z,.082,.104)*(1-smooth(Math.abs(v.x),.025,.062))
 const head=smooth(v.y,.707-.018*beard,.777-.047*beard)*(1-smooth(Math.abs(v.x),.083,.154))
 const w=[0,0,0]
 if(v.x>0&&v.y>=.4)for(let j=0;j<4;j++){
  const which=ids[skinIndex.getComponent(i,j)]
  if(which>=0)w[which]+=skinWeight.getComponent(i,j)
 }
 if(!head&&!w.some(x=>x>0))continue
 data.push(i,...v.toArray().map(x=>Math.round(x*1e6)),...V().fromBufferAttribute(normal,i).toArray().map(x=>Math.round(x*32767)),...[head,...w].map(x=>Math.round(x*65535)))
}
const bytes=Buffer.from(Int32Array.from(data).buffer).toString('base64')
console.log('Body vertices',position.count,'moving',data.length/11,'weights',ids.filter(i=>i>=0).length)
fs.writeFileSync(dst,JSON.stringify({count:position.count,links,helmet:{p:pivot.toArray(),q:look.toArray()},bytes})+'\n',{flag:'wx'})
