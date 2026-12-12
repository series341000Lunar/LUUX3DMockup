import * as T from 'three';
import lamps from './fixtures.json';
// Ground illuminance field and soft, depth-tested halos at modelled luminaires.
// Calculated once, independent of the frame rate, with no remote assets.
export function streetLighting(){
 const w=1024,field=new Uint8Array(w*w),pixelsPerMetre=w/540;
 const pos=[],radii=[];
 for(const [x,y,z,energy] of lamps){
  const cx=x*pixelsPerMetre+w/2,cz=z*pixelsPerMetre+w/2;
  const span=Math.max(5.01,y*1.49)*pixelsPerMetre;
  for(let k=Math.max(0,Math.floor(cz-span));k<Math.min(w,cz+span);k++){
   for(let j=Math.max(0,Math.floor(cx-span));j<Math.min(w,cx+span);j++){
    const d2=((j-cx)**2+(k-cz)**2)/span**2;
    const add=energy*252*Math.max(0,Math.exp(-4.41*d2)-.011);
    field[k*w+j]=Math.min(255,field[k*w+j]+add);
   }
  }
  pos.push(x,y-.178,z);radii.push(energy)
 }
 const texture=new T.DataTexture(field,w,w,T.RedFormat,T.UnsignedByteType);
 texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter;texture.needsUpdate=true;
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geometry.setAttribute('luminance',new T.Float32BufferAttribute(radii,1));
 const size={value:1};
 const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{pointSize:size},
   vertexShader:`
    #include <common>
    #include <logdepthbuf_pars_vertex>
    attribute float luminance;
    uniform float pointSize;
    varying float intensity;
    void main(){
     vec4 view=viewMatrix*vec4(position,1.);
     intensity=luminance;
     gl_Position=projectionMatrix*view;
     gl_PointSize=clamp(pointSize*luminance/max(2.,-view.z),5.,222.);
     #include <logdepthbuf_vertex>
    }
   `,
   fragmentShader:`
    #include <common>
    #include <logdepthbuf_pars_fragment>
    varying float intensity;
    void main(){
     #include <logdepthbuf_fragment>
     float d=length(gl_PointCoord-.5)*2.;
     float k=exp(-3.1*d*d)*.086+exp(-11.6*d)*.588+exp(-246.*d*d)*.67;
     gl_FragColor=vec4(1.,.794,.458,clamp(k*intensity,0.,1.)*(1.-smoothstep(.8,1.,d)));
    }
   `
 });
 const lights=new T.Points(geometry,mat);
 lights.frustumCulled=false;lights.renderOrder=1050;lights.visible=false;
 lights.name='Street lamp bloom';
 lights.onBeforeRender=(r,_s,c)=>{size.value=Math.min(7200,r.domElement.height*c.projectionMatrix.elements[5]*2.72)};
 return {texture,lights,dispose(){mat.dispose();texture.dispose();geometry.dispose()}};
}
