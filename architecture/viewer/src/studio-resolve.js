import * as T from 'three'

// Resolve the close-up glass into a fixed single-sample framebuffer. On some
// ANGLE/D3D drivers MSAA alpha resolves at a mullion varied by one code value.
// Use four fixed pixel centres at HD and below. Bound memory on UHD exports.
export function studioResolve(renderer,w,h){
 const scale=w*h<=2400000&&Math.max(w,h)*2<=renderer.capabilities.maxTextureSize?2:1
 const target=new T.WebGLRenderTarget(w*scale,h*scale,{samples:0,depthBuffer:true})
 // Three r187 uses its display-target branch for an offscreen surface with
 // the same tone map, SRGB transform and unlit media handling as the canvas.
 target.isXRRenderTarget=true
 target.texture.colorSpace=renderer.outputColorSpace
 target.texture.internalFormat='RGBA8'
 const screen=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const mat=new T.ShaderMaterial({
  uniforms:{image:{value:target.texture}},toneMapped:false,depthTest:false,depthWrite:false,
  vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `uniform sampler2D image;
   void main(){
    ivec2 p=ivec2(gl_FragCoord.xy)*${scale};
    vec4 a=texelFetch(image,p,0);
    ${scale===2?'a=(a+texelFetch(image,p+ivec2(1,0),0)+texelFetch(image,p+ivec2(0,1),0)+texelFetch(image,p+ivec2(1,1),0))*.25;':''}
    gl_FragColor=a;
   }`
 })
 const tile=new T.Mesh(new T.PlaneGeometry(2,2),mat)
 tile.frustumCulled=false;screen.add(tile)
 return {paint(scene,camera){
  try{
   renderer.setRenderTarget(target)
   renderer.render(scene,camera)
  }finally{renderer.setRenderTarget(null)}
  renderer.render(screen,eye)
 },dispose(){target.dispose();tile.geometry.dispose();mat.dispose()}}
}
