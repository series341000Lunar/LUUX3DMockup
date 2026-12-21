// R12 adds two animated citizens, a rigid biscuit and seven spatial panels.
// The panel artwork is baked here. The live refractive backdrop stays in WebGL.
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'

export function extras({frames,start,folder,vec3,animated,transform}){
 if(!frames.some(f=>f.performance))return ''
 function clip(get){
  const first=frames.findIndex(f=>get(f))
  const samples=frames.filter(get).map(get)
  if(!samples.length)return null
  assert(samples.every((s,i)=>get(frames[first+i])===s))
  return {samples,at:first+start}
 }
 function show(at,length){
  const keys=[]
  if(at>start)keys.push(start+': "invisible"')
  keys.push(at+': "inherited"',(at+length)+': "invisible"')
  return 'token visibility = "invisible"\n        token visibility.timeSamples = { '+keys.join(', ')+' }'
 }
 const xyz=p=>vec3(Float32Array.from(p))
 function mesh(label,track,staticMesh=false){
  const {samples,at}=track,f=samples[0]
  const {indices,rgb}=f
  assert(indices.length%3===0&&indices.every(i=>i>=0&&i<f.points.length/3))
  const attr=(name,key,metadata='')=>staticMesh?name+' = '+xyz(f[key])+metadata:
   animated(name,s=>xyz(s[key]),metadata,samples,at)
  return `
    def Mesh "${label}"
    {
        uniform token subdivisionScheme = "none"
        ${staticMesh?'':show(at,samples.length)}
        int[] faceVertexCounts = [${Array(indices.length/3).fill(3).join(',')}]
        int[] faceVertexIndices = [${indices.join(',')}]
        ${attr('point3f[] points','points')}
        ${attr('normal3f[] normals','normals',' (interpolation = "vertex")')}
        color3f[] primvars:displayColor = ${xyz(rgb)} (interpolation = "${rgb.length===3?'constant':'vertex'}")
        ${transform(s=>s.matrix,samples,at)}
    }`
 }
 const music=clip(f=>f.performance?.label==='Music'?f.performance:null)
 const baker=clip(f=>f.performance?.label==='Baker'?f.performance:null)
 let body=''
 if(music)body+=mesh('SameBeat',music)
 if(baker){
  body+=mesh('Baker',baker)
  const parts=baker.samples[0].details
  body+=`
    def Xform "Cookie"
    {
        ${show(baker.at,baker.samples.length)}
        ${parts.map((part,i)=>mesh('Part_'+i,{samples:[part],at:baker.at},true)).join('\n')}
    }`
 }
 const art=join(folder,'FieldReport')
 const names=new Set(frames.flatMap(f=>Object.keys(f.report?.panels||{})))
 for(const name of names){
  assert(/^(post_[0-4]|line_[01])$/.test(name))
  const {samples,at}=clip(f=>f.report?.panels?.[name])
  const [x,y]=samples[0].size.map(n=>n/2)
  mkdirSync(art,{recursive:true})
  const bytes=Buffer.from(samples[0].png,'base64')
  assert.equal(bytes.readUInt32BE(0),0x89504e47)
  writeFileSync(join(art,name+'.png'),bytes)
  const path='/Connect/Encounters/'+name+'/Glass'
  body+=`
    def Mesh "${name}" (
        prepend apiSchemas = ["MaterialBindingAPI"]
    )
    {
        ${show(at,samples.length)}
        ${transform(s=>s.matrix,samples,at)}
        uniform token subdivisionScheme = "none"
        uniform bool doubleSided = true
        int[] faceVertexCounts = [4]
        int[] faceVertexIndices = [0, 1, 2, 3]
        point3f[] points = [(-${x}, -${y}, 0), (${x}, -${y}, 0), (${x}, ${y}, 0), (-${x}, ${y}, 0)]
        texCoord2f[] primvars:st = [(0,0), (1,0), (1,1), (0,1)] (interpolation = "vertex")
        rel material:binding = <${path}>
        def Material "Glass"
        {
            token outputs:surface.connect = <${path}/Surface.outputs:surface>
            def Shader "UV"
            {
                uniform token info:id = "UsdPrimvarReader_float2"
                string inputs:varname = "st"
                float2 outputs:result
            }
            def Shader "Image"
            {
                uniform token info:id = "UsdUVTexture"
                asset inputs:file = @./FieldReport/${name}.png@
                token inputs:sourceColorSpace = "sRGB"
                float2 inputs:st.connect = <${path}/UV.outputs:result>
                ${animated('float4 inputs:scale',s=>'(1,1,1,'+s.opacity+')','',samples,at)}
                float3 outputs:rgb
                float outputs:a
            }
            def Shader "Surface"
            {
                uniform token info:id = "UsdPreviewSurface"
                color3f inputs:diffuseColor.connect = <${path}/Image.outputs:rgb>
                float inputs:opacity.connect = <${path}/Image.outputs:a>
                token outputs:surface
            }
        }
    }`
 }
 return '  def Xform "Encounters"\n  {'+body+'\n  }'
}
