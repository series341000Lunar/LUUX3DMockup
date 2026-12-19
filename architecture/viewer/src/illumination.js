import * as T from 'three';
import lamps from './fixtures.json';
import signals from './signals.json';
// Ground illuminance field and soft, depth-tested halos at modelled luminaires.
// Calculated once, independent of the frame rate, with no remote assets.
export function streetLighting(){
 const w=1024,field=new Uint8Array(w*w),pixelsPerMetre=w/540;
 const pos=[],radii=[],axes=[],kinds=[];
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
  pos.push(x,y-.178,z);radii.push(energy);axes.push(0,0);kinds.push(0)
 }
 for(const [x,y,z,u,v,green,r]of signals){
  pos.push(x,y,z);radii.push(r);axes.push(u,v);kinds.push(green?2:1)
 }
 const texture=new T.DataTexture(field,w,w,T.RedFormat,T.UnsignedByteType);
 texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter;texture.needsUpdate=true;
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geometry.setAttribute('luminance',new T.Float32BufferAttribute(radii,1));
 geometry.setAttribute('axis',new T.Float32BufferAttribute(axes,2));
 geometry.setAttribute('kind',new T.Float32BufferAttribute(kinds,1));
 const size={value:1},power={value:0};
 const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{pointSize:size,power},
   vertexShader:`
    #include <common>
    #include <logdepthbuf_pars_vertex>
    attribute float luminance;
    attribute float kind;
    attribute vec2 axis;
    uniform float power;
    uniform float pointSize;
    varying float intensity;
    varying float colorIndex;
    void main(){
     vec4 view=viewMatrix*vec4(position,1.);
     colorIndex=kind;
     intensity=luminance*power;
     if(kind>.5){
       float front=dot(normalize(cameraPosition.xz-position.xz),axis);
       intensity*=smoothstep(.165,.694,front);
       view.z+=.11;
     }
     gl_Position=projectionMatrix*view;
     gl_PointSize=clamp(pointSize*luminance*(kind>.5?.71:1.)/max(2.,-view.z),kind>.5?11.:6.,222.);
     #include <logdepthbuf_vertex>
    }
   `,
   fragmentShader:`
    #include <common>
    #include <logdepthbuf_pars_fragment>
    varying float intensity;
    varying float colorIndex;
    void main(){
     #include <logdepthbuf_fragment>
     float d=length(gl_PointCoord-.5)*2.;
     if(colorIndex>.5){
       vec3 color=colorIndex<1.5?vec3(1.,.066,.02):colorIndex<2.5?vec3(.02,.97,.417):vec3(1.,.52,.035);
       float core=exp(-254.*d*d);
       float halo=exp(-6.3*d*d)*.178+exp(-48.*d*d)*.521+core;
       gl_FragColor=vec4(color+vec3(.63)*core,clamp(halo*intensity*(1.-smoothstep(.7,1.,d)),0.,1.));
       return;
     }
     float k=exp(-4.53*d*d)*.124+exp(-11.6*d)*.74+exp(-124.*d*d)*.91;
     gl_FragColor=vec4(1.,.794,.458,clamp(k*intensity,0.,1.)*(1.-smoothstep(.8,1.,d)));
    }
   `
 });
 const lights=new T.Points(geometry,mat);
 lights.frustumCulled=false;lights.renderOrder=1050;lights.visible=false;
 lights.name='Street lamp bloom';
 lights.onBeforeRender=(r,_s,c)=>{size.value=Math.min(22500,r.domElement.height*c.projectionMatrix.elements[5]*3.08)};
 function syncSignals(states){
  const {position,kind,luminance}=geometry.attributes
  for(let i=0;i<signals.length;i++){
   const [x,y,z,u,v,green,r]=signals[i],state=states[i],k=lamps.length+i
   const shift=y>4?((state==='go'?1.35:state==='amber'?.45:0)-(green?1.35:0)):0
   position.setXYZ(k,x+shift*v,y>4?y:state==='stop'?3.109:2.719,z-shift*u)
   luminance.setX(k,state==='blink'?0:r)
   kind.setX(k,state==='stop'?1:state==='amber'?3:2)
  }
  position.needsUpdate=kind.needsUpdate=luminance.needsUpdate=true
 }
 return {texture,lights,power,syncSignals,dispose(){mat.dispose();texture.dispose();geometry.dispose()}};
}
