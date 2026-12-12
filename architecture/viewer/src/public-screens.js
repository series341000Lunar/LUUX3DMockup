import * as THREE from 'three'
import {hhmm} from './solar.js'
export const COMMERCIAL_SCREENS={
 Lumi:{material:'LUMI_LED',label:'세광빌딩 · LUMI',size:[2192,2976],segments:[192,272,1728],view:'lumiFace',grid:'lumi'},
 Koreana:{material:'K_VISION',label:'코리아나호텔 · K-VISION',size:[2304,6784],segments:[2304],zones:[530,6254],view:'kFront',grid:'k-front'},
 KoreanaSide:{material:'K_VISION_SIDE',label:'K-VISION · 청계천 측면',size:[160,6784],segments:[160],view:'kSide',grid:'k-side',layer:'Koreana'}
}
// Draw a locally generated 530 px header only for a 6254 px media-zone source.
// Keep the actual media as the material's map, including video. No 6K canvas copy.
export function hotelHeader(screen){
 if(!screen)return {mode:()=>{},time:()=>{},dispose:()=>{}}
 const el=document.createElement('canvas');el.width=1152;el.height=265
 const ctx=el.getContext('2d'),map=new THREE.CanvasTexture(el)
 map.flipY=false;map.colorSpace=THREE.SRGBColorSpace
 let text='',enabled=false
 const m=screen.material
 const time=h=>{
  if(!enabled||hhmm(h)===text)return
  text=hhmm(h)
  ctx.fillStyle='#f6f2e6';ctx.fillRect(0,0,1152,265)
  ctx.fillStyle='#112340';ctx.font='700 125px Arial';ctx.fillText('K-VISION',54,182)
  ctx.fillStyle='#335773';ctx.font='600 36px Arial';ctx.fillText('SEOUL   /   KST',780,83)
  ctx.font='700 102px Arial';ctx.fillStyle='#102343';ctx.fillText(text,774,187)
  ctx.fillRect(716,65,3,136)
  map.needsUpdate=true
 }
 function mode(on,h){
  if(enabled===on)return
  enabled=on;text=''
  m.customProgramCacheKey=()=>on?'kv-zone-6254':'kv-full-6784'
  m.onBeforeCompile=s=>{
   if(!on)return
   s.uniforms.clockHeader={value:map}
   s.fragmentShader='uniform sampler2D clockHeader;\n'+s.fragmentShader.replace('#include <map_fragment>',`
     const float hcut=530.0/6784.0;
     vec4 layer;
     if(vMapUv.y<hcut){
       layer=texture2D(clockHeader,vec2(vMapUv.x,vMapUv.y/hcut));
     }else{
       layer=texture2D(map,vec2(vMapUv.x,(vMapUv.y-hcut)/(1.-hcut)));
       #ifdef DECODE_VIDEO_TEXTURE
        layer=sRGBTransferEOTF(layer);
       #endif
     }
     diffuseColor*=layer;
   `)
  }
  time(h);m.needsUpdate=true
 }
 return {mode,time,dispose(){map.dispose()}}
}
