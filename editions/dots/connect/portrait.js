import * as T from 'three'

// Fixed subpixels avoid driver-dependent MSAA depth resolves during seeks.
export function makePortrait(renderer){
 const size=new T.Vector2()
 const caps=renderer.capabilities
 const nav=globalThis.navigator
 const arm=/arm|aarch64/i.test([nav?.userAgentData?.architecture,nav?.platform,nav?.userAgent].join(' '))
 let disabled=arm || !renderer.isWebGLRenderer || !caps?.isWebGL2 ||
  caps.logarithmicDepthBuffer || caps.reversedDepthBuffer
 let target,mat,scale
 const screen=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const geometry=new T.PlaneGeometry(2,2)

 function release(){
  target?.dispose()
  mat?.dispose()
  screen.clear()
  target=mat=null
 }

 function prepare(w,h){
  const gl=renderer.getContext()
  const limit=Math.min(caps.maxTextureSize,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))
  if(Math.max(w,h)>limit) return false
  scale=w*h<=2400000 && Math.max(w,h)*2<=limit ? 2 : 1
  const width=w*scale,height=h*scale
  target=new T.WebGLRenderTarget(width,height,{
   samples:0,depthTexture:new T.DepthTexture(width,height,T.UnsignedIntType)
  })
  // Match studioResolve. Three applies canvas tone mapping and encoding once.
  target.isXRRenderTarget=true
  target.texture.colorSpace=renderer.outputColorSpace
  target.texture.internalFormat='RGBA8'
  renderer.setRenderTarget(target)
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) return false
  mat=new T.ShaderMaterial({
   toneMapped:false,depthTest:false,depthWrite:false,
   uniforms:{
    image:{value:target.texture},depthMap:{value:target.depthTexture},
    lens:{value:new T.Vector3()}
   },
   vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`
    uniform sampler2D image,depthMap;
    // lens.xy reconstruct focus / view distance directly from window depth.
    uniform vec3 lens;
    float defocus(float d){
     float delta=1.-(lens.x+d*lens.y);
     return smoothstep(.23,1.,delta);
    }
    void main(){
     vec2 uv=gl_FragCoord.xy*float(${scale})/vec2(textureSize(image,0));
     vec4 base=texture(image,uv);
     ivec2 p=ivec2(gl_FragCoord.xy)*${scale};
     float d=texelFetch(depthMap,p,0).r;
     ${scale===2?`
      d=min(d,texelFetch(depthMap,p+ivec2(1,0),0).r);
      d=min(d,texelFetch(depthMap,p+ivec2(0,1),0).r);
      d=min(d,texelFetch(depthMap,p+ivec2(1,1),0).r);`:''}
     float blur=defocus(d);
     float radius=lens.z*blur;
     if(radius<.4){ gl_FragColor=base; return; }

     // Equal-area golden angle disk. Reject nearer samples before normalizing.
     vec2 stepUV=radius*float(${scale})/vec2(textureSize(image,0));
     vec2 dir=vec2(1.,0.);
     vec3 sum=vec3(0.);
     float total=0.;
     for(int i=0;i<48;i++){
      vec2 q=uv+dir*sqrt((float(i)+.5)/48.)*stepUV;
      float b=defocus(textureLod(depthMap,q,0.).r);
      float weight=smoothstep(.22,.85,b/blur);
      vec3 c=textureLod(image,q,0.).rgb;
      sum+=weight*c*c;
      total+=weight;
      dir=mat2(-.73736888,.67549029,-.67549029,-.73736888)*dir;
     }
     vec3 color=sqrt(sum/max(total,.001));
     gl_FragColor=vec4(mix(base.rgb,color,smoothstep(.4,1.5,radius)*smoothstep(0.,4.,total)),base.a);
    }`
  })
  const tile=new T.Mesh(geometry,mat)
  tile.frustumCulled=false
  screen.add(tile)
  return true
 }

 function paint(scene,camera,focus,amount=1){
  if(disabled || !camera.isPerspectiveCamera || !(focus>0) || !(amount>0) ||
     renderer.getRenderTarget() || renderer.xr?.isPresenting || renderer.getScissorTest())
   return renderer.render(scene,camera)
  const {x:w,y:h}=renderer.getDrawingBufferSize(size)
  if(!w || !h) return renderer.render(scene,camera)
  if(!target || target.width!==w*scale || target.height!==h*scale ||
     target.texture.colorSpace!==renderer.outputColorSpace){
   release()
   try{ disabled=!prepare(w,h) }
   catch{ disabled=true }
   finally{ renderer.setRenderTarget(null) }
   if(disabled){
    release()
    return renderer.render(scene,camera)
   }
  }
  const near=focus/camera.near
  mat.uniforms.lens.value.set(near,focus/camera.far-near,12*h/1080*Math.min(1,amount))
  try{
   renderer.setRenderTarget(target)
   renderer.render(scene,camera)
  }finally{renderer.setRenderTarget(null)}
  renderer.render(screen,eye)
 }
 return {paint,dispose(){release();geometry.dispose()}}
}
