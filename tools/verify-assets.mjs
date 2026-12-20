#!/usr/bin/env node
// Read-only checks for the source assets. Run after npm ci in source/.
// Regenerate stats.json when exporting layers and dimensions.json / mesh-data.json
// when replacing plates or maps. Geometry counts and image hashes come from
// those manifests. Only viewer contracts (layers, media slots, Baker layout,
// named profiles and image formats) are fixed here. Update them with the viewer.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import { gunzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { join, extname } from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const source = join(root, 'source')
const pub = join(source, 'public')
const viewer = join(root, 'architecture/viewer/src')
const input = join(source, 'input')
const requireSource = createRequire(new URL('../source/package.json', import.meta.url))
const json = file => JSON.parse(readFileSync(file, 'utf8'))
const plates = ['front','sweet','sweetDusk','sweetNight','back','backNight']
const layers = 'Donga Ilmin Lumi Koreana Ground Stream City Streets Planting Traffic People'.split(' ')
const screens = { Donga:'LUUX', Ilmin:'ILMIN_LED', Lumi:'LUMI_LED', Koreana:'K_VISION', KoreanaSide:'K_VISION_SIDE' }
const seen = new Set()
let sharp, loader, lib, baker, context = 'dependencies'
let images = 0, textures = 0, triangles = 0, drawn = 0, blocks = 0

function vector(a, n) {
  assert(Array.isArray(a) && a.length === n && a.every(Number.isFinite), 'invalid vector')
}
function finite(data, label) {
  for (let i = 0; i < data.length; i++) {
    if (!Number.isFinite(data[i])) throw Error(label + ' non-finite value at ' + i)
  }
}
function indices(data, count, label) {
  assert(data.length > 0 && data.length % 3 === 0, label + ' triangle count')
  for (let i = 0; i < data.length; i++) {
    if (data[i] >= count) throw Error(label + ' out-of-range vertex at index ' + i)
  }
}
function checkProfiles() {
  context = '3D profiles'
  assert.deepEqual([...lib.LAYERS].sort(), [...layers].sort())
  assert.deepEqual(lib.rigs, json(join(viewer,'rigs.json')))
  assert.deepEqual(lib.AVENUE, json(join(viewer,'boulevard-views.json')))
  assert(Object.keys(lib.VIEWS).length >= 41)
  for (const [id,v] of Object.entries(lib.VIEWS)) {
    context = 'camera ' + id
    vector(v.eye,3); vector(v.target,3)
    assert(v.label && v.eye.some((x,i) => x !== v.target[i]) && v.fov > 0 && v.fov < 180)
    if (v.gate) {
      vector(v.gate,2); vector(v.quaternion,4)
      assert(v.gate.every(x => x > 0) && v.near > 0 && Math.abs(Math.hypot(...v.quaternion)-1) < 1e-5)
    } else assert(v.fit > 0)
  }
  for (const id of ['front75f','back75f']) {
    assert.equal(lib.rigs[id].mode,id)
    assert.deepEqual(lib.rigs[id].gate,lib.FORMATS[id].size)
  }
  for (const [id,material] of Object.entries(screens)) {
    context = 'screen ' + id
    const s = lib.SCREENS[id]
    assert.equal(s.material, material)
    assert.equal(s.segments.reduce((a,b)=>a+b), s.size[0])
    if (s.zones) assert.equal(s.zones.reduce((a,b)=>a+b), s.size[1])
    if (s.view) assert(lib.VIEWS[s.view])
  }
  context = 'district.json'
  const d = json(join(pub,'3d/district.json'))
  assert.equal(d.origin.radius,lib.RADIUS)
  assert.equal(d.origin.latitude,lib.ORIGIN.lat)
  assert.equal(d.origin.longitude,lib.ORIGIN.lon)
  assert(d.buildings.length && d.trees.length && d.license && d.attribution)
}

function readBaker() {
  context = 'input/baker.bin'
  const raw = readFileSync(join(input,'baker.bin'))
  const count = raw.readUInt32LE(0), faces = raw.readUInt32LE(4)
  // source/tools/geometry.py samples this LUT as 70 rows of 386 vertices.
  assert.equal(count,70*386)
  assert.equal(faces,69*385*2)
  const end = 8 + count*13*4
  assert.equal(raw.length,end+faces*6)
  const values = new Float32Array(raw.buffer,raw.byteOffset+8,count*13)
  const index = new Uint16Array(raw.buffer,raw.byteOffset+end,faces*3)
  finite(values,context); indices(index,count,context)
  return { values,index,count }
}

function luux(g) {
  const channels = ['uv','uv1','uv2','uv3','texcoord_4']
  assert.deepEqual(['flat','bakerFront','bakerBack','front75f','back75f'].map(k=>lib.FORMATS[k].channel),channels)
  assert.equal(g.attributes.position.count,baker.count)
  assert.equal(g.index.count,baker.index.length)
  for (const [j,key] of channels.entries()) {
    const uv = g.attributes[key]
    assert(uv?.itemSize === 2, 'missing '+key)
    for (let i=0; i<baker.count; i++) {
      const p = 13*i+3+j*2
      if (Math.abs(uv.getX(i)-baker.values[p]) > 1e-5 || Math.abs(uv.getY(i)-baker.values[p+1]) > 1e-5)
        throw Error(key+' differs from baker.bin at vertex '+i)
    }
  }
  // Meshopt may cyclically rotate a triangle. Preserve its winding.
  const a = g.index.array, b = baker.index
  for (let i=0; i<a.length; i+=3) {
    const k = a[i]===b[i] ? 0 : a[i+1]===b[i] ? 1 : 2
    if (a[i+k]!==b[i] || a[i+(k+1)%3]!==b[i+1] || a[i+(k+2)%3]!==b[i+2])
      throw Error('LUUX topology differs from baker.bin at face '+i/3)
  }
}

let regularBuilding
function checkBuilding(doc,accessors,event){
  const hash=createHash('sha256')
  let triangles=0
  // Reference ranges in the full model: preserve only the edge bands,
  // ventilation hardware and control boxes in the mixed service batches.
  const ranges={
    D11_LUUX_Perimeter:{beamGrey:[0,9240],zinc:[0,0]},
    D11_LUUX_Service:{zincEdge:[0,0],beamGrey:[0,0],alu:[11256,96],steel:[3120,6960],zinc:[0,96]}
  }
  for (const mesh of doc.meshes){
    for(const p of mesh.primitives){
      const material=doc.materials[p.material].name
      if(mesh.name==='D11_LUUX_Bracing'){
        if(event)assert.notEqual(material,'zinc','Unexpected diagonal brace')
        triangles+=accessors[p.indices].count/3
        continue
      }
      let first=0,last=accessors[p.attributes.POSITION].count
      let indices=accessors[p.indices].array
      const range=ranges[mesh.name]?.[material]
      if(range){
        const [start,count]=range
        if(event)assert.equal(indices.length,3*count,mesh.name+' '+material)
        else{
          if(!count)continue
          indices=indices.slice(3*start,3*(start+count))
          first=indices.reduce((a,b)=>Math.min(a,b))
          last=indices.reduce((a,b)=>Math.max(a,b))+1
          indices=indices.map(n=>n-first)
        }
        // Meshopt can change the first vertex of a triangle after trimming
        // the batch. Canonicalize the cycle without reversing its winding.
        indices=indices.slice()
        for(let j=0;j<indices.length;j+=3){
          const a=indices[j],b=indices[j+1],c=indices[j+2]
          if(b<a&&b<c)indices.set([b,c,a],j)
          else if(c<a&&c<b)indices.set([c,a,b],j)
        }
      }
      hash.update(JSON.stringify([mesh.name,material]))
      for(const [name,index] of Object.entries({...p.attributes,indices:p.indices})){
        const attr=accessors[index]
        const arr=name==='indices'?indices:attr.array.subarray(first*attr.itemSize,last*attr.itemSize)
        hash.update(name).update(Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength))
      }
    }
  }
  assert.equal(triangles,event?19452:138624,'Unexpected internal frame geometry')
  const digest=hash.digest('hex')
  if(event) assert.equal(digest,regularBuilding,'An event mesh outside the intended LUUX frame edits changed')
  else regularBuilding=digest
}
let regularStreet
function checkMonument(doc,accessors,event) {
  const mounts=doc.nodes.filter(n=>n.name==='Yi_Monument')
  assert.equal(mounts.length,1)
  assert.equal(mounts[0].extras.pose,event?'welcome':'standing')
  assert.equal(mounts[0].children.length,2)
  const unchanged=createHash('sha256'),body=createHash('sha256'),parts={}
  for(const mesh of doc.meshes) for(const p of mesh.primitives) {
    const name=doc.materials[p.material].name
    assert.notEqual(name,'statueBronze','Old figure still present')
    if(name==='statueTrim'||name.startsWith('Yi_'))parts[name]=(parts[name]||0)+accessors[p.indices].count/3
    unchanged.update(mesh.name+':'+name)
    for(const [key,i] of Object.entries({indices:p.indices,...p.attributes})){
      const posed=name==='Yi_Patina'&&(key==='POSITION'||key==='NORMAL')
      const a=accessors[i]
      const hash=posed?body:unchanged
      hash.update(key)
      hash.update(a.isInterleavedBufferAttribute?a.data.array:a.array)
    }
  }
  assert.deepEqual(parts,{statueTrim:12,Yi_Patina:23029,Yi_Scabbard:908,Yi_ChasedHilt:28620})
  const stable=unchanged.digest('hex'),pose=body.digest('hex')
  if(event){
    assert.equal(stable,regularStreet.stable,'Street, sword or UVs differ between editions')
    assert.notEqual(pose,regularStreet.pose,'Missing Dots pose')
  }else regularStreet={stable,pose}
}
async function model(id, stats, override, screensSeen=seen) {
  context = stats ? '3d/models/'+id+'.glb.gz' : 'input/Merged_Full_Format_v2.glb'
  const raw = stats ? gunzipSync(readFileSync(override||join(pub,context))) : readFileSync(join(source,context))
  if (stats) assert.equal(raw.length,stats.bytes)
  assert.equal(raw.toString('ascii',0,4),'glTF')
  assert.equal(raw.readUInt32LE(4),2)
  assert.equal(raw.readUInt32LE(8),raw.length)
  const bin = 20+raw.readUInt32LE(12)
  assert.equal(raw.toString('ascii',16,20),'JSON')
  assert.equal(raw.readUInt32LE(bin+4),0x004e4942)
  assert.equal(bin+8+raw.readUInt32LE(bin),raw.length)
  const doc = JSON.parse(raw.subarray(20,bin))
  assert.equal(doc.asset.version,'2.0')
  assert(doc.buffers.every(b=>!b.uri) && (doc.images??[]).every(img=>!img.uri && doc.bufferViews[img.bufferView]), 'expected self-contained GLB')
  assert(doc.buffers[0].byteLength <= raw.length-bin-8)
  let compressed = 0
  for (const v of doc.bufferViews) {
    const c = v.extensions?.EXT_meshopt_compression
    if (c) {
      assert.equal(c.byteStride*c.count,v.byteLength)
      compressed++
    }
    const block = c ?? v
    assert(block.buffer === 0 && (block.byteOffset??0)+block.byteLength <= doc.buffers[0].byteLength,'invalid buffer span')
  }
  if (stats) assert(compressed > 0,'no compressed geometry')
  blocks += compressed
  const before = textures
  const {scene,parser} = await loader.parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),'')
  // Include compressed views even when a node isn't visible in the default scene.
  await parser.getDependencies('bufferView')
  await parser.getDependencies('texture')
  assert.equal(textures-before,doc.images?.length??0,'embedded image failed to decode or unused')
  const accessors = await parser.getDependencies('accessor')
  if(id==='Donga')checkBuilding(doc,accessors,!!override)
  if(id==='Streets')checkMonument(doc,accessors,!!override)
  for (const [i,a] of accessors.entries()) {
    assert(a.count > 0 && a.count === doc.accessors[i].count)
    if (a.array instanceof Float32Array) finite(a.array,'accessor '+i)
  }
  let base=0, instances=0
  scene.updateMatrixWorld(true)
  scene.traverse(o=>{
    if (!o.isMesh) return
    const g=o.geometry, a=g.attributes, mat=o.material
    finite(o.matrixWorld.elements,o.name)
    assert(a.position?.itemSize===3 && a.normal?.itemSize===3 && g.index, o.name+' missing indexed attributes')
    for (const [key,attr] of Object.entries(a)) {
      assert.equal(attr.count,a.position.count,o.name+' '+key)
      if (/^(uv|texcoord)/.test(key)) assert.equal(attr.itemSize,2)
    }
    if (o.isInstancedMesh) {
      assert(o.count>0 && o.instanceMatrix.count===o.count)
      finite(o.instanceMatrix.array,o.name)
    }
    indices(g.index.array,a.position.count,o.name)
    base+=g.index.count/3
    instances+=g.index.count/3*(o.isInstancedMesh?o.count:1)
    if (!mat.userData.screen) return
    const key=Object.keys(screens).find(k=>screens[k]===mat.name)
    assert(key && !screensSeen.has(key) && a.uv, 'unexpected or duplicate screen '+mat.name)
    assert.equal(lib.SCREENS[key].layer??key,id)
    for (const component of ['getX','getY']) {
      let min=Infinity,max=-Infinity
      for (let i=0;i<a.uv.count;i++) {
        const x=a.uv[component](i)
        min=Math.min(min,x); max=Math.max(max,x)
      }
      assert(max-min>1e-5,mat.name+' collapsed UVs')
    }
    screensSeen.add(key)
    if (key==='Donga') luux(g)
  })
  assert(base>0)
  if (stats) {
    assert.equal(base,stats.triangles)
    assert.equal(instances,stats.drawnTriangles)
    triangles+=base; drawn+=instances
  } else {
    const cams=json(join(input,'cameras.json'))
    for (const [key,rig] of Object.entries({front:'mockFront',sweet:'mockSweet',back:'mockBack',backNight:'mockNight'})) {
      const c=cams[key]
      vector(c.pos,3); vector(c.rot,3)
      assert.equal(c.fov,lib.rigs[rig].fov)
      for (const panel of ['LUUX','ILMIN']) {
        if (panel==='ILMIN' && !key.startsWith('back')) continue
        const node=doc.nodes.find(n=>n.name===panel+'_'+c.suffix)
        vector(node.scale,3); vector(node.translation,3)
        assert(doc.meshes[node.mesh].primitives[0].attributes.TEXCOORD_0 != null)
      }
    }
  }
}

// Reproduce the linear sampling in source/tools/geometry.py::direct.
// The last four LUUX components must refer to the same front/back calibration.
function checkMapUV(v,i) {
  const x=Math.min(385,Math.max(0,v[i+3]*385))
  const y=Math.min(69,Math.max(0,(1-v[i+4])*69))
  const l=Math.floor(x), r=Math.ceil(x), top=Math.floor(y), bottom=Math.ceil(y)
  for (let j=0;j<4;j++) {
    const row=n=>baker.values[(n*386+l)*13+9+j]*(1-(x-l))+baker.values[(n*386+r)*13+9+j]*(x-l)
    const sample=row(top)*(1-(y-top))+row(bottom)*(y-top)
    if (Math.abs(sample-v[i+5+j])>1e-5) throw Error('Baker map UV mismatch at vertex '+i/9)
  }
}

function legacy() {
  context='legacy manifests'
  const meta=json(join(source,'src/mesh-data.json'))
  const dims=json(join(source,'src/dimensions.json'))
  for (const key of plates) {
    context='full/'+key+'.jpg'
    const jpg=readFileSync(join(pub,context))
    const digest=createHash('sha1').update('blob '+jpg.length+'\0').update(jpg).digest('hex')
    assert.equal(digest,dims[key].source,'regenerate dimensions.json for a new plate')
    context='maps/'+key+'.bin.gz'
    const raw=gunzipSync(readFileSync(join(pub,context)))
    const info=meta[key]
    assert.equal(raw.length,info.bytes)
    assert.equal(info.panels.length,2)
    let pos=0
    for (const [slot,p] of info.panels.entries()) {
      assert.equal(p.components,slot?5:9)
      const v=new Float32Array(raw.buffer,raw.byteOffset+pos,p.n*p.components)
      finite(v,context)
      pos+=v.byteLength
      const ix=new Uint16Array(raw.buffer,raw.byteOffset+pos,p.triangles*3)
      indices(ix,p.n,context)
      pos=Math.ceil((pos+ix.byteLength)/4)*4
      const bounds=[Infinity,Infinity,-Infinity,-Infinity]
      for (let i=0;i<v.length;i+=p.components) {
        if (slot===0) checkMapUV(v,i)
        if (!(v[i+2]>0)) throw Error('invalid panel depth')
        for (let j=0;j<2;j++) {
          bounds[j]=Math.min(bounds[j],v[i+j])
          bounds[j+2]=Math.max(bounds[j+2],v[i+j])
        }
      }
      vector(p.bbox,4)
      assert(bounds.every((x,k)=>Math.abs(x-p.bbox[k])<1e-5),'panel bbox mismatch')
    }
    assert.equal(pos,raw.length)
    for (const group of Object.values(info.occluders)) for (const polygon of group) {
      assert(polygon.length>=3)
      for (const point of polygon) vector(point,2)
    }
  }
  return dims
}

async function visuals(dims) {
  const expected=new Map()
  for (const id of plates) {
    expected.set('full/'+id+'.jpg',[dims[id].width,dims[id].height])
    expected.set('photos/'+id+'.webp',[2376,1584])
    expected.set('thumb/'+id+'.webp',null)
  }
  for (const id of ['city','luux','ilmin','photo']) expected.set('art/'+id+'.webp',null)
  for (const f of ['art/icon.svg','3d/assets/mark.svg','3d/assets/cover.jpg']) expected.set(f,null)
  for (const id of 'front lumi koreana tower museum plaza creek bridge city detail gallery roof north map'.split(' ')) {
    assert(lib.VIEWS[id])
    expected.set('3d/assets/views/'+id+'.webp',null)
  }
  for(const key of ['start','backNight','studio','lumi','kVision','plaza','bridge']){
    expected.set('3d/assets/views/walk-'+key+'.webp',[300,180])
    const tile=await sharp(join(root,'editions/dots/walk-views','walk-'+key+'.webp')).raw().toBuffer({resolveWithObject:true})
    assert.deepEqual([tile.info.width,tile.info.height],[300,180])
  }
  const guides='3d/assets/guides/'
  for (const s of Object.values(lib.SCREENS)) if (s.grid) expected.set(guides+s.grid+'-grid.png',s.size)
  for (const [name,id] of [['Front75F','front75f'],['Back','back75f']]) {
    const size=lib.rigs[id].gate
    for (const type of ['visible','overlay']) expected.set(guides+name+'_'+size.join('x')+'_'+type+'.png',size)
  }
  const originals=new Set(['city.jpg','luux.jpg','ilmin.jpg'])
  for (const path of ['input','public']) {
    const folder=join(source,path)
    for (const entry of readdirSync(folder,{recursive:true})) {
      if (!/\.(jpg|jpeg|png|webp|svg)$/i.test(entry)) continue
      const f=entry.replaceAll('\\','/')
      context=path+'/'+f
      const img=sharp(join(folder,f),{failOn:'warning'})
      const {width,height,format,orientation}=await img.metadata()
      assert.equal(format,extname(f).slice(1).toLowerCase().replace(/^jpg$/,'jpeg'))
      assert(width>0 && height>0 && (!orientation||orientation===1))
      if (path==='input') originals.delete(f)
      if (path==='public') {
        if (expected.get(f)) assert.deepEqual([width,height],expected.get(f))
        if (/^(full|photos|thumb)\//.test(f)) assert.equal(width*2,height*3)
        expected.delete(f)
      }
      // Decode every pixel without holding several large original photos in RAM.
      const {data}=await img.greyscale().raw().toBuffer({resolveWithObject:true})
      if (f.startsWith(guides)) assert(data.some(x=>x!==data[0]),'empty guide')
      images++
    }
  }
  context='visual inventory'
  assert.deepEqual([...expected.keys()],[],'missing images')
  assert.deepEqual([...originals],[],'missing original images')
  for (const rel of ['public/art/Seoul.woff2','public/3d/assets/site.woff2','input/NotoSansKR.ttf']) {
    context=rel
    const b=readFileSync(join(source,rel))
    if (rel.endsWith('.woff2')) {
      assert.equal(b.toString('ascii',0,4),'wOF2')
      assert.equal(b.readUInt32BE(8),b.length)
    } else assert.equal(b.readUInt32BE(0),0x00010000)
  }
}

async function main() {
  sharp=requireSource('sharp')
  const {GLTFLoader}=await import('../source/node_modules/three/examples/jsm/loaders/GLTFLoader.js')
  const {MeshoptDecoder}=await import('../source/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js')
  lib=await import('../source/public/3d/seoul200.js')
  // Use the viewer's glTF loader and real Meshopt decoder. Replace browser bitmap
  // creation only. GLTFLoader catches texture errors, so count successful decodes.
  globalThis.self=globalThis
  globalThis.createImageBitmap=async blob=>{
    const {info}=await sharp(Buffer.from(await blob.arrayBuffer()),{failOn:'warning'}).raw().toBuffer({resolveWithObject:true})
    textures++
    return {width:info.width,height:info.height}
  }
  await MeshoptDecoder.ready
  loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  checkProfiles()
  baker=readBaker()
  await model('input')
  context='3D manifest'
  const stats=json(join(viewer,'stats.json'))
  assert.deepEqual(Object.keys(stats).sort(),[...layers].sort())
  assert.deepEqual(readdirSync(join(pub,'3d/models')).filter(x=>x.endsWith('.glb.gz')).sort(),layers.map(id=>id+'.glb.gz').sort())
  for (const id of layers) await model(id,stats[id])
  assert.deepEqual([...seen].sort(),Object.keys(screens).sort())
  const dots=join(root,'editions/dots')
  const people=json(join(dots,'stats.json'))
  const building=json(join(dots,'donga-stats.json'))
  const regularCount=drawn
  const regularTriangles=triangles
  await model('People',people,join(dots,'People.glb.gz'))
  const eventScreens=new Set()
  await model('Donga',building.stats,join(dots,'Donga.glb.gz'),eventScreens)
  assert.deepEqual([...eventScreens],['Donga'])
  const yi=json(join(dots,'yi-stats.json'))
  await model('Streets',yi.event,join(dots,'Streets.glb.gz'),eventScreens)
  assert.equal(regularCount,17826572)
  assert.equal(drawn-stats.People.drawnTriangles-stats.Donga.drawnTriangles-stats.Streets.drawnTriangles,18207120)
  console.log('[assets] PASS Yi standing and welcome poses, same plinth, street geometry and sword')
  console.log('[assets] PASS regular and Dots crowds, simplified bracing, unchanged remaining building geometry and UVs')
  const dims=legacy()
  await visuals(dims)
  console.log('[assets] PASS '+layers.length+' layers, '+blocks+' Meshopt blocks, '+regularTriangles+' regular triangles ('+regularCount+' instanced), '+seen.size+' screens, '+Object.keys(lib.VIEWS).length+' cameras')
  console.log('[assets] PASS input GLB, Baker UVs, '+plates.length+' legacy photo/map sets, '+images+' images, '+textures+' embedded textures')
}
main().catch(error=>{
  const line=error.stack?.split('\n').find(s=>s.includes('verify-assets.mjs:'))?.trim()
  console.error('[assets] FAIL '+context+' — '+error.message+(line?' ('+line+')':''))
  process.exitCode=1
})
