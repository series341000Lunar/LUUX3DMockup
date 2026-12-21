// node architecture/tools/connect-usd.mjs samples.json outputFolder
// The R12 panel maps are relative to the USD. Other meshes share class definitions.
import {extras} from './connect-extras.mjs'
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {MeshoptDecoder} from '../../source/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js'

const [input,folder]=process.argv.slice(2)
assert(input && folder,'Usage: node architecture/tools/connect-usd.mjs samples.json outputFolder')
const {fps,start,actors,frames}=JSON.parse(readFileSync(input,'utf8'))
assert(Number.isInteger(start) && fps>0 && Number.isFinite(fps) && actors.length && frames.length)
for(const [i,f] of frames.entries()){
  if(f.lights!=null){
    assert(Array.isArray(f.lights) && f.lights.length===actors.length,'Light count at '+(start+i))
    for(const [j,p] of f.lights.entries()){
      assert(Array.isArray(p) && p.length===7 && p.every(Number.isFinite) &&
        p.slice(3,6).every(c=>c>=0 && c<=1) && p[6]>=0 && Number.isFinite(2*p[6]),
        'Invalid light at frame '+(start+i)+' actor '+j)
    }
  }
  assert(f.matrices.length===actors.length && f.eyes.length===actors.length,'Actor count at '+(start+i))
  const {fov,near,far}=f.camera
  assert([fov,near,far].every(Number.isFinite) && fov>0 && fov<180 && near>0 && far>near,'Camera at '+(start+i))
}

const glb=gunzipSync(readFileSync(new URL('../../editions/dots/People.glb.gz',import.meta.url)))
const end=20+glb.readUInt32LE(12)
const doc=JSON.parse(glb.subarray(20,end))
const bin=glb.subarray(end+8)
await MeshoptDecoder.ready
const decoded=new Map()
// People.glb shares one compressed triangle buffer across many meshes.
function accessor(id,type,components){
  const a=doc.accessors[id], v=doc.bufferViews[a.bufferView]
  const T={5126:Float32Array,5121:Uint8Array,5123:Uint16Array,5125:Uint32Array}[a.componentType]
  assert(T && a.type===type && !a.sparse)
  if(!decoded.has(v)){
    const c=v.extensions?.EXT_meshopt_compression
    const data=new Uint8Array(v.byteLength)
    if(c){
      const offset=c.byteOffset??0
      MeshoptDecoder.decodeGltfBuffer(data,c.count,c.byteStride,bin.subarray(offset,offset+c.byteLength),c.mode,c.filter)
    }else{
      assert.equal(v.buffer,0)
      const offset=v.byteOffset??0
      data.set(bin.subarray(offset,offset+v.byteLength))
    }
    decoded.set(v,data)
  }
  assert(!v.byteStride || v.byteStride===components*T.BYTES_PER_ELEMENT)
  return new T(decoded.get(v).buffer,a.byteOffset??0,a.count*components)
}
const tuple=a=>'('+a.join(', ')+')'
const vec3=(a,stride=3,scale=1)=>'['+Array.from({length:a.length/stride},(_,i)=>
  tuple(Array.from(a.subarray(i*stride,i*stride+3),x=>Number((x*scale).toPrecision(9))))).join(', ')+']'
const meshes=new Map(doc.meshes.map(m=>[m.name,m]))
const classes=new Map(), materials=new Set()
function geometry(name){
  const mesh=meshes.get(name)
  assert(mesh && /^Dot_\w+$/.test(name) && mesh.primitives.length===1,'Unknown Dot mesh '+name)
  const [p]=mesh.primitives
  if(classes.has(name)) return p.material
  const {POSITION,NORMAL,COLOR_0}=p.attributes
  const pos=accessor(POSITION,'VEC3',3), normal=accessor(NORMAL,'VEC3',3)
  const color=accessor(COLOR_0,'VEC4',4), indices=accessor(p.indices,'SCALAR',1)
  assert((p.mode??4)===4 && indices.length%3===0 && indices.every(x=>x<pos.length/3))
  assert(color instanceof Uint8Array && doc.accessors[COLOR_0].normalized && color.every((x,i)=>i%4!==3 || x===255))
  const mat=doc.materials[p.material].pbrMetallicRoughness
  materials.add(p.material)
  classes.set(name,`class Mesh "_${name}"
{
    uniform token subdivisionScheme = "none"
    int[] faceVertexCounts = [${Array(indices.length/3).fill(3).join(',')}]
    int[] faceVertexIndices = [${indices.join(',')}]
    point3f[] points = ${vec3(pos)}
    normal3f[] normals = ${vec3(normal)} (interpolation = "vertex")
    color3f[] primvars:displayColor = ${vec3(color,4,1/255)} (interpolation = "vertex")
    float[] primvars:displayOpacity = [${mat.baseColorFactor?.[3]??1}] (interpolation = "constant")
}
`)
  return p.material
}
function material(id){
  const mat=doc.materials[id].pbrMetallicRoughness
  const path='/Connect/Looks/M'+id
  return `    def Material "M${id}"
    {
        token outputs:surface.connect = <${path}/Surface.outputs:surface>
        def Shader "Color"
        {
            uniform token info:id = "UsdPrimvarReader_float3"
            string inputs:varname = "displayColor"
            float3 outputs:result
        }
        def Shader "Surface"
        {
            uniform token info:id = "UsdPreviewSurface"
            color3f inputs:diffuseColor.connect = <${path}/Color.outputs:result>
            float inputs:opacity = ${mat.baseColorFactor?.[3]??1}
            float inputs:roughness = ${mat.roughnessFactor}
            float inputs:metallic = ${mat.metallicFactor}
            token outputs:surface
        }
    }`
}
// THREE stores columns consecutively. USD row-vector convention needs the
// transpose, so group the original values in fours without reordering.
function matrix(a){
  assert(Array.isArray(a) && a.length===16 && a.every(Number.isFinite),'Invalid world matrix')
  return tuple([0,4,8,12].map(i=>tuple(a.slice(i,i+4))))
}
function animated(attr,get,metadata='',samples=frames,first=start){
  const values=samples.map(get)
  return attr+' = '+values[0]+metadata+'\n        '+attr+'.timeSamples = {\n'+
    values.map((v,i)=>'            '+(first+i)+': '+v+',').join('\n')+'\n        }'
}
function transform(get,samples,first){
  return animated('matrix4d xformOp:transform',f=>matrix(get(f)),'',samples,first)+'\n        uniform token[] xformOpOrder = ["xformOp:transform"]'
}
// R4 has a separate cast for the straight-line burst. Retain every original
// actor's track, with visibility keys instead of splicing unrelated paths.
const fanFrames=frames.filter(f=>f.burst).map(f=>f.burst)
const begin=frames.findIndex(f=>f.burst),finish=begin+fanFrames.length
if(fanFrames.length){
  assert(frames.slice(begin,finish).every(f=>f.burst),'Non-contiguous burst')
  for(const f of fanFrames){
    assert.deepEqual(f.cast,fanFrames[0].cast)
    assert(f.eyes.length===f.cast.length&&f.matrices.length===f.cast.length)
  }
}
function visibility(show){
  const on=show?'"inherited"':'"invisible"',off=show?'"invisible"':'"inherited"'
  const samples=[...(begin>0?[[start,off]]:[]),[start+begin,on],...(finish<frames.length?[[start+finish,off]]:[])]
  return 'token visibility = '+samples[0][1]+'\n      token visibility.timeSamples = { '+samples.map(([f,v])=>f+': '+v).join(', ')+' }'
}
// The bow tie and wink keep the original topology. Capture only those
// vertices during their shots, bracketing each track with the bind shape.
const deformations=new Map()
for(const [i,f] of frames.entries())if(f.deform){
  const {id,part,points,normals}=f.deform
  const actor=actors.find(a=>a.id===id)
  assert(actor&&['Eyes','Body'].includes(part))
  const key=actor.name+(part==='Eyes'?'_eyes':'')
  const {POSITION,NORMAL}=meshes.get(key).primitives[0].attributes
  const label=id+'-'+part
  if(!deformations.has(label)){
    const base={points:accessor(POSITION,'VEC3',3),normals:accessor(NORMAL,'VEC3',3)}
    deformations.set(label,{base,samples:[],first:start+i})
  }
  const {base,samples,first}=deformations.get(label)
  assert.equal(first+samples.length,start+i)
  assert(points.length===base.points.length&&normals.length===base.normals.length&&points.every(Number.isFinite)&&normals.every(Number.isFinite))
  samples.push({points:Float32Array.from(points),normals:Float32Array.from(normals)})
}
function deform(id,label){
  const track=deformations.get(id+'-'+label)
  if(!track)return ''
  const {first,base,samples}=track
  const sequence=[base,...samples,base]
  return '\n        '+animated('point3f[] points',f=>vec3(f.points),'',sequence,first-1)+
    '\n        '+animated('normal3f[] normals',f=>vec3(f.normals),' (interpolation = "vertex")',sequence,first-1)
}
const actorNames=new Set()
function actor({id,name,index,instance,burst},i){
  const label=instance===undefined ? name+'_'+String(i).padStart(3,'0') : instance
  assert(typeof label==='string' && /^[A-Za-z_][A-Za-z0-9_]*$/.test(label),'Invalid USD actor name at '+i)
  assert(!actorNames.has(label),'Duplicate USD actor name '+label)
  actorNames.add(label)
  assert(Number.isSafeInteger(id) && Number.isSafeInteger(index))
  const part=(label,key,track)=>`      def Mesh "${label}" (
          prepend inherits = </_${key}>
          prepend apiSchemas = ["MaterialBindingAPI"]
      )
      {
        rel material:binding = </Connect/Looks/M${geometry(key)}>
        ${transform(f=>f[track][i],burst?fanFrames:frames,burst?start+begin:start)}${deform(id,label)}
      }`
  return `    def Xform "${label}"
    {
      custom int64 actorId = ${id}
      custom int64 sourceIndex = ${index}
      ${!burst&&fanFrames.length&&id<1000?visibility(false):!burst&&frames[0].roof&&id>=1010&&id<=1015?
         animated('token visibility',f=>f.roof[id-1010]?'"inherited"':'"invisible"'):''}
${part('Body',name,'matrices')}
${part('Eyes',name+'_eyes','eyes')}
${meshes.has(name+'_tint')?part('Tint',name+'_tint','matrices'):''}
    }`
}
const dots=actors.map(actor)
const fan=fanFrames.length?`
  def Xform "Burst"
  {
      ${visibility(true)}
${fanFrames[0].cast.map((row,i)=>actor({...row,id:2000+i,instance:row.hero?'Lead_Felipe':'Burst_'+row.name+'_'+i,burst:true},i)).join('\n')}
  }`:''
function constellation(){
  if(!frames.some(f=>f.lights!=null)) return ''
  const ids=actors.map(a=>a.id)
  assert(new Set(ids).size===ids.length,'Duplicate light actor id')
  // Keep all arrays aligned to ids, including before the first active frame.
  const vertex=' (interpolation = "vertex")'
  function track(attr,read,metadata=''){
    const encode=lights=>'['+lights.map(read).join(', ')+']'
    const hidden=encode(actors.map(()=>[0,0,0,0,0,0,0]))
    return animated(attr,f=>f.lights==null?hidden:encode(f.lights),metadata)
  }
  return `
  def Points "Constellation"
  {
        int64[] ids = [${ids.join(', ')}]
        ${animated('token visibility',f=>f.lights?.some(p=>p[6]>0)?'"inherited"':'"invisible"')}
        ${track('point3f[] points',p=>tuple(p.slice(0,3)))}
        ${track('float[] widths',p=>2*p[6],vertex)}
        ${track('color3f[] primvars:displayColor',p=>tuple(p.slice(3,6)),vertex)}
        ${track('float[] primvars:displayOpacity',p=>p[6]>0?1:0,vertex)}
  }`
}
function beacon(key,name,radius){
 if(!frames.some(f=>f[key]?.visible))return ''
 const identity=[1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]
 return `
  def Sphere "${name}"
  {
        double radius = ${radius}
        color3f[] primvars:displayColor = [(1, 0.96, 0.68)] (interpolation = "constant")
        ${animated('token visibility',f=>f[key]?.visible?'"inherited"':'"invisible"')}
        ${transform(f=>f[key]?.matrix??identity)}
  }`
}
const signal=beacon('signal','Signal',1)+beacon('toss','Toss',.08)
 +beacon('hand','HandLight',.08)+beacon('returnLight','ReturnLight',.08)+beacon('roofLight','RoofLight',.08)
// The correspondent is a dedicated copy. Do not replace one of the 208
// street trajectories or change the stable IDs of the constellation.
function interview(){
 const first=frames.findIndex(f=>f.report)
 if(first<0)return ''
 const samples=frames.filter(f=>f.report)
 assert(samples.every((s,i)=>s===frames[first+i]))
 const open=start+first,close=open+samples.length
 const part=(label,key,field)=>`    def Mesh "${label}" (
      prepend inherits = </_${key}>
      prepend apiSchemas = ["MaterialBindingAPI"]
    )
    {
      rel material:binding = </Connect/Looks/M${geometry(key)}>
      ${transform(f=>f.report[field],samples,open)}
    }`
 return `  def Xform "FieldReport"
  {
    token visibility = "invisible"
    token visibility.timeSamples = { ${start}: "invisible", ${open}: "inherited", ${close}: "invisible" }
    ${part('Alfred','Dot_Alfred','body')}
    ${part('AlfredEyes','Dot_Alfred_eyes','eyes')}
    def Xform "ReporterHead"
    {
      ${transform(f=>f.report.gaze,samples,open)}
    }
  }`
}
const report=interview()
const usd=`#usda 1.0
(
    defaultPrim = "Connect"
    metersPerUnit = 1
    upAxis = "Y"
    framesPerSecond = ${fps}
    timeCodesPerSecond = ${fps}
    startTimeCode = ${start}
    endTimeCode = ${start+frames.length-1}
)
${[...classes.values()].join('\n')}
def Xform "Connect"
{
  def Scope "Looks"
  {
${[...materials].map(material).join('\n')}
  }
${signal}
${fan}
${report}
${extras({frames,start,folder,vec3,animated,transform})}
${constellation()}
  def Camera "Camera"
  {
        uniform token projection = "perspective"
        float horizontalAperture = 36
        float verticalAperture = 20.25
        ${frames[0].camera.offset?animated('float horizontalApertureOffset',f=>18*f.camera.offset[0])+'\n        '+
          animated('float verticalApertureOffset',f=>10.125*f.camera.offset[1]):''}
        ${animated('float focalLength',f=>10.125/Math.tan(f.camera.fov*Math.PI/360))}
        ${animated('float2 clippingRange',f=>tuple([f.camera.near,f.camera.far]))}
        ${transform(f=>f.camera.matrix)}
  }
  def Xform "Dots"
  {
${dots.join('\n')}
  }
}
`
mkdirSync(folder,{recursive:true})
const path=join(folder,'ConnectTheDots.usda')
writeFileSync(path,usd)
console.log(path,actors.length,'actors',frames.length,'frames',classes.size,'mesh prototypes',Buffer.byteLength(usd),'bytes')
