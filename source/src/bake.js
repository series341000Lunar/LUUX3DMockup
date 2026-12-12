import * as T from 'three';
import {FORMATS} from './signage.js';

/**
 * Unwrap the active LUUX image (or the displayed video frame) onto the
 * 49.25 x 60.00 m LED master. The flat station positions come from Baker.
 * Sampling is unlit. No sky, exposure, overlays, or camera transforms enter
 * this render. Four-by-four tiles avoid a 27 MP depth or multisample buffer.
 */
export async function bakeMaster(renderer,screen,mapping){
 if(!screen||!mapping.uvSet)throw Error('LUUX 데이터를 먼저 불러와 주세요.');
 const [w,h]=FORMATS.flat.size;
 const flat=mapping.uvSet.flat,input=mapping.uvSet[mapping.mode];
 const raster=document.createElement('canvas');
 raster.width=w;raster.height=h;
 const ctx=raster.getContext('2d',{alpha:true,willReadFrequently:true});
 if(!ctx)throw Error('이미지 저장에 사용할 메모리가 부족합니다.');
 const geometry=new T.BufferGeometry();
 const pos=new Float32Array(flat.count*3);
 // readRenderTargetPixels returns row zero first. Use +Y down so row zero
 // is also the top of the final PNG. Source coordinates are glTF UVs.
 for(let i=0;i<flat.count;i++){pos[3*i]=flat.getX(i);pos[3*i+1]=flat.getY(i)}
 geometry.setAttribute('position',new T.BufferAttribute(pos,3));
 geometry.setAttribute('uv',input.clone());
 const index=screen.mesh.geometry.index;
 if(index)geometry.setIndex(index.clone());
 const material=new T.MeshBasicMaterial({map:screen.material.map,side:T.DoubleSide,transparent:true,
  depthTest:false,depthWrite:false,blending:T.NoBlending,toneMapped:false,forceSinglePass:true});
 const card=new T.Mesh(geometry,material);card.frustumCulled=false;
 const world=new T.Scene();world.add(card);
 const camera=new T.OrthographicCamera(0,1,1,0,.1,2);camera.position.z=1;
 const tw=w/4,th=h/4;
 const target=new T.WebGLRenderTarget(tw,th,{colorSpace:T.SRGBColorSpace,depthBuffer:false,stencilBuffer:false,generateMipmaps:false});
 const prior=renderer.getRenderTarget(),clear=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha();
 const bytes=new Uint8Array(tw*th*4);
 const rgba=new ImageData(new Uint8ClampedArray(bytes.buffer),tw,th);
 try{
  renderer.setClearColor(0x000000,0);renderer.setRenderTarget(target);
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){
   camera.left=i/4;camera.right=(i+1)/4;
   camera.bottom=j/4;camera.top=(j+1)/4;
   camera.updateProjectionMatrix();
   renderer.render(world,camera);
   renderer.readRenderTargetPixels(target,0,0,tw,th,bytes);
   ctx.putImageData(rgba,i*tw,j*th)
  }
 }finally{
  renderer.setRenderTarget(prior);
  renderer.setClearColor(clear,alpha);
  target.dispose();material.dispose();geometry.dispose()
 }
 try{
  return await new Promise((resolve,reject)=>raster.toBlob(
   blob=>blob?resolve(blob):reject(Error('전개도를 저장할 수 없습니다. PC 브라우저에서 다시 시도해 주세요.')),'image/png'))
 }finally{raster.width=raster.height=0}
}
