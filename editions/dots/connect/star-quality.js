import {Vector4} from 'three'

// Only the authored emitters opt in. Leave the renderer, exposure and the
// program used by every other material (including text) untouched.
const materials=new Set()
const tune={value:new Vector4(1,1,1,1)}
let active=false
function compileStar(shader){
 shader.uniforms.starTune=tune
 shader.fragmentShader='uniform vec4 starTune;\n'+shader.fragmentShader
 if(this.isSpriteMaterial){
  // The warm highlight and the soft radial skirt share a painted texture.
  // Change the gain after the sprite's own colour transform, before fog.
  shader.fragmentShader=shader.fragmentShader.replace('#include <colorspace_fragment>',`
   #include <colorspace_fragment>
   vec2 q=abs(vMapUv-.5)*2.;
   float r=length(q);
   float edge=smoothstep(.09,.32,r);
   // The painted white spike is wider near the centre. Follow its coverage
   // so that lowering ray gain never draws a dark cross over the warm glow.
   float spike=smoothstep(.72,.985,texture2D(map,vMapUv).b);
   float halo=starTune.y*exp(edge*min(r,1.)*3.*(1.-1./starTune.w));
   gl_FragColor.rgb*=mix(starTune.x,mix(halo,starTune.z,spike),edge);
  `)
 }
}
function variant(m){
 if(active){
  m.defines={...m.defines,LUUX_STAR:1}
  m.onBeforeCompile=compileStar
 }else{
  delete m.defines.LUUX_STAR
  delete m.onBeforeCompile
 }
 m.needsUpdate=true
}
export function starMaterial(m){
 materials.add(m)
 m.addEventListener('dispose',()=>materials.delete(m))
 if(active)variant(m)
 return m
}
export function setStarQuality({core=1,glow=1,rays=1,radius=1}={}){
 tune.value.set(core,glow,rays,radius)
 const enabled=core!==1||glow!==1||rays!==1||radius!==1
 if(active===enabled)return
 active=enabled
 for(const m of materials)variant(m)
}
