import * as T from 'three'

// No targets are bound while drawing the scene. Keep the display pipeline,
// including unlit signs, the depth portrait and the post-scene iris, intact.
export function filmQuality(renderer,w,h,settings){
 if(!settings)return null
 const {samples=1,core=1,glow=1,rays=1,radius=1}=settings
 const inside=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max
 if(![1,4].includes(samples)||!inside(core,0,2)||!inside(glow,0,3)||!inside(rays,0,2)||!inside(radius,.75,1.5))
  throw Error('개발자 옵션 값을 확인하세요.')
 const profile={samples,core,glow,rays,radius}
 if(samples===1)return profile
 const gl=renderer.getContext()
 const limit=Math.min(renderer.capabilities.maxTextureSize,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))
 const [maxW,maxH]=gl.getParameter(gl.MAX_VIEWPORT_DIMS)
 if(![w,h].every(x=>Number.isInteger(x)&&x>=16&&x<=limit)||w>maxW||h>maxH||w*h>16777216)
  throw Error('3D 출력 크기를 줄여 주세요.')
 const planes=Array.from({length:4},()=>new T.FramebufferTexture(w,h))
 const mat=new T.ShaderMaterial({
  depthTest:false,depthWrite:false,toneMapped:false,
  uniforms:{images:{value:planes}},
  vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`
   uniform sampler2D images[4];
   void main(){
    ivec2 p=ivec2(gl_FragCoord.xy);
    vec4 sum=sRGBTransferEOTF(texelFetch(images[0],p,0))
            +sRGBTransferEOTF(texelFetch(images[1],p,0))
            +sRGBTransferEOTF(texelFetch(images[2],p,0))
            +sRGBTransferEOTF(texelFetch(images[3],p,0));
    gl_FragColor=sRGBTransferOETF(sum*.25);
   }`
 })
 const mesh=new T.Mesh(new T.PlaneGeometry(2,2),mat),eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
 mesh.frustumCulled=false
 const base=new T.Matrix4(),inverse=new T.Matrix4()
 function paint(camera,draw){
  base.copy(camera.projectionMatrix)
  inverse.copy(camera.projectionMatrixInverse)
  try{
   for(let i=0;i<4;i++){
    const m=camera.projectionMatrix.copy(base)
    // Perspective projection, in output-pixel units. Preserve gate and shift.
    m.elements[8]+=((i&1)? .5:-.5)/w
    m.elements[9]+=((i&2)? .5:-.5)/h
    camera.projectionMatrixInverse.copy(m).invert()
    draw()
    if(renderer.getRenderTarget()||gl.drawingBufferWidth!==w||gl.drawingBufferHeight!==h||gl.isContextLost())
     throw Error('GPU 출력 실패 · 크기를 줄여 주세요.')
    renderer.copyFramebufferToTexture(planes[i])
   }
   renderer.render(mesh,eye)
   if(gl.getError()!==gl.NO_ERROR)throw Error('GPU 출력 실패 · 크기를 줄여 주세요.')
  }finally{
   camera.projectionMatrix.copy(base)
   camera.projectionMatrixInverse.copy(inverse)
  }
 }
 return {...profile,paint,dispose(){
  for(const t of planes)t.dispose()
  mat.dispose();mesh.geometry.dispose()
 }}
}
