import * as T from 'three';
// Local headlamps and brake-light reflections at the exact vehicle transforms.
// No video billboard or external texture is used.
export function headlights(group){
 const n=1536,ppm=n/540,rgba=new Uint8Array(n*n*4);
 const points=[],colors=[],vectors=[],seen=new Set();
 function spill(x,z,u,v,tail){
  const reach=tail?4.65:10.41,r=Math.ceil((reach+1.4)*ppm);
  const X=Math.round(x*ppm+n*.5),Z=Math.round(z*ppm+n*.5);
  for(let i=X-r;i<X+r;i++)for(let j=Z-r;j<Z+r;j++){
   const a=((i-X)*u+(j-Z)*v)/ppm,b=(-(i-X)*v+(j-Z)*u)/ppm;
   if(a<0||a>reach)continue;
   const k=(j*n+i)*4;
   const e=(1-a/reach)**1.51*Math.exp(-Math.pow(b/(.47+a*.154),2));
   const c=tail?[143,14,4]:[216,233,255];
   for(let l=0;l<3;l++)rgba[k+l]=Math.min(255,Math.round(rgba[k+l]+c[l]*e));
   rgba[k+3]=255
  }
 }
 group?.traverse(o=>{
  if(!o.isInstancedMesh)return;
  const id=[o.name,o.parent.name,o.geometry?.name].map(t=>t?.match(/^(auto\d+|busBlue|busRed|busGreen)/)?.[0]).find(Boolean);
  if(!id||seen.has(id))return;
  seen.add(id);
  const bus=id.startsWith('bus'),m=new T.Matrix4(),p=new T.Vector3(),dir=new T.Vector3();
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,m);
   for(const side of [-1,1])for(const end of [-1,1]){
    const tail=end===-1;
    p.set((bus?5.598:2.438)*end,bus?.856:.673,(bus?.887:.574)*side).applyMatrix4(m);
    dir.set(end,0,0).transformDirection(m);
    points.push(p.x,p.y,p.z);
    vectors.push(dir.x,dir.z);
    colors.push(...(tail?[1,.127,.036]:[.914,.978,1]));
    spill(p.x,p.z,dir.x,dir.z,tail)
   }
  }
 });
 const lux=new T.DataTexture(rgba,n,n,T.RGBAFormat,T.UnsignedByteType);
 lux.magFilter=T.LinearFilter;lux.minFilter=T.LinearFilter;lux.needsUpdate=true;
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geo.setAttribute('tint',new T.Float32BufferAttribute(colors,3));
 geo.setAttribute('axis',new T.Float32BufferAttribute(vectors,2));
 const power={value:0},sizing={value:1};
 const mat=new T.ShaderMaterial({
  depthWrite:false,transparent:true,blending:T.AdditiveBlending,uniforms:{power,sizing},
  vertexShader:`
   attribute vec3 tint;
   attribute vec2 axis;
   uniform float power,sizing;
   varying vec3 tone;
   varying float magnitude;
   void main(){
    vec4 eye=viewMatrix*vec4(position,1.);
    eye.z+=.112;
    gl_Position=projectionMatrix*eye;
    tone=tint;
    float incidence=dot(normalize(cameraPosition.xz-position.xz),axis);
    float falloff=smoothstep(.09,.88,incidence);
    float distant=smoothstep(12.,61.,-eye.z);
    magnitude=power*(.09+.91*falloff)*(.437+1.28*distant)*(tint.g<.2?.551:1.);
    gl_PointSize=clamp(sizing/max(2.,-eye.z),12.,156.);
   }
  `,
  fragmentShader:`
   varying vec3 tone;
   varying float magnitude;
   void main(){
    vec2 p=gl_PointCoord*2.-1.;
    float d=length(p);
    float halo=(.15*exp(-5.65*d*d)+.468*exp(-42.*d*d)+.76*exp(-185.*d*d));
    halo+=.16*exp(-abs(p.y)*28.)*exp(-abs(p.x)*1.35);
    gl_FragColor=vec4(tone,clamp(halo*magnitude*(1.-smoothstep(.75,1.,d)),0.,1.));
   }
  `});
 const lights=new T.Points(geo,mat);
 lights.onBeforeRender=(r,s,c)=>sizing.value=r.domElement.height*c.projectionMatrix.elements[5]*1.779;
 lights.frustumCulled=false;lights.name='Vehicle lights';lights.renderOrder=1051;
 return {lights,power,lux,dispose(){lights.removeFromParent();lux.dispose();geo.dispose();mat.dispose()}}
}
