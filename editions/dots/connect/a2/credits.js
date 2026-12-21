import * as T from 'three'
import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import card from './title.json' with {type:'json'}
import {makeSignature} from '../r8/signature.js'
import {logoEnd,opacity} from './program.js'

// The letterforms are the centred luminance crop of the approved UHD
// credit card. They do not depend on fonts, text metrics or network I/O.
export function makeCredits(){
 const bytes=Uint8Array.from(atob(card.gzip),c=>c.charCodeAt(0))
 const map=new T.DataTexture(gunzipSync(bytes),card.width,card.height,T.RedFormat)
 map.flipY=true
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=true;map.needsUpdate=true
 const logo=makeSignature()
 const eye=new T.OrthographicCamera(-1,1,1,-1,0,2),scene=new T.Scene(),size=new T.Vector2()
 eye.position.z=1
 const uniforms={mask:{value:map},scale:{value:new T.Vector2()},level:{value:0},wordmark:{value:false}}
 // Apply the fades in display values, as in the final BT.709 video.
 const material=new T.ShaderMaterial({
  uniforms,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
  vertexShader:`varying vec2 coord;
   void main(){coord=uv-.5;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 coord; uniform sampler2D mask;
   uniform vec2 scale; uniform float level; uniform bool wordmark;
   void main(){
    float text=texture2D(mask,coord*scale+.5).r;
    gl_FragColor=wordmark ? vec4(0.,0.,0.,1.-level) : vec4(vec3(level*text),1.);
   }`
 })
 const board=new T.Mesh(new T.PlaneGeometry(2,2),material)
 board.frustumCulled=false;scene.add(board)
 return {
  draw(renderer,n){
   const {width:w,height:h}=renderer.getDrawingBufferSize(size)
   const unit=Math.min(h/2160,w/2060)
   const clear=renderer.autoClear
   try{
    renderer.autoClear=false
    if(n<logoEnd)logo.draw(renderer,2076,w,h)
    uniforms.wordmark.value=n<logoEnd
    uniforms.level.value=opacity(n)
    uniforms.scale.value.set(w/(card.width*unit),h/(card.height*unit))
    renderer.render(scene,eye)
   }finally{renderer.autoClear=clear}
  },
  dispose(){logo.dispose();board.geometry.dispose();material.dispose();map.dispose()}
 }
}
