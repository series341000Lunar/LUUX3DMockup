import * as T from 'three'
// Local falloff on the plaza paving and the visitors. No shadow maps or city-wide lights.
const pools=[
 [9.7,-1.42,4.6,4.4,1],[18.86,-2,4.9,3.44,1.19],[28.15,1.415,4.66,2.7,.69],
 [38.56,-1.73,5.13,3.94,1],[48.12,-2.44,5.41,4.44,.98],[55.56,-.64,3.98,5.39,.91],
 [55.33,2.87,1.95,2.9,.49],[12.45,1.88,2.01,2.18,.34]
]
function poolLights(x,z){
 let energy=0
 for(const [a,b,w,d,p] of pools)energy+=p*Math.exp(-1.33*(((x-a)/w)**2+((z-b)/d)**2))
 return energy
}
export function plazaLight(site,people,night){
 const g=new T.PlaneGeometry(66,21,150,50)
 g.rotateX(-Math.PI/2);g.translate(32,.005,-1)
 const position=g.attributes.position,col=[]
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),z=position.getZ(i),e=poolLights(x,z)
  col.push(.172*e,.139*e,.116*e)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-.5,polygonOffsetUnits:-.75})
 const glow=new T.Mesh(g,mat)
 glow.renderOrder=-3;glow.name='Plaza / pools of light'
 mat.onBeforeRender=()=>{mat.opacity=night.value*.74}
 site.add(glow)
 const visitors=new Set()
 for(const [,,,,items] of site.userData.crowd)visitors.add(people.getObjectByName(items[0][0]).material)
 const effect=(m,key,mode)=>{
  const original=m.onBeforeCompile,cache=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>cache+'-plaza-'+key
  m.onBeforeCompile=function(shader,renderer){
   original.call(this,shader,renderer)
   shader.uniforms.popNight=night
   shader.vertexShader='varying vec3 popPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    vec4 vPlaza=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     vPlaza=instanceMatrix*vPlaza;
    #endif
    vPlaza=modelMatrix*vPlaza;
    vec2 localXZ=vPlaza.xz-vec2(0.,28.63);
    popPoint=vec3(dot(localXZ,vec2(.996304,.085894)),vPlaza.y-.171,dot(localXZ,vec2(-.085894,.996304)));
   `)
   shader.fragmentShader='uniform float popNight; varying vec3 popPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',mode+'\n#include <opaque_fragment>')
  }
  m.needsUpdate=true
 }
 for(const m of visitors)effect(m,'visitors',`
  if(popPoint.x>2.&&popPoint.x<62.&&abs(popPoint.z)<10.) {
   vec3 pn=inverseTransformDirection(normal,viewMatrix);
   float soft=0.;
   ${pools.map(([x,z,w,d,p])=>'{vec2 ds=(popPoint.xz-vec2('+x.toFixed(3)+','+z.toFixed(3)+'))/vec2('+w.toFixed(3)+','+d.toFixed(3)+');soft+='+p.toFixed(3)+'*exp(-1.12*dot(ds,ds));}').join('\n')}
   float wrap=clamp(.68+.24*pn.y+.12*pn.z+.073*pn.x,.31,1.);
   outgoingLight+=diffuseColor.rgb*vec3(1.,.886,.787)*soft*wrap*(.086+.443*popNight)*(.60+.4*smoothstep(0.,1.5,popPoint.y));
  }`)
 for(const o of site.children){
  if(o.name.startsWith('Plaza_Dot_')&&!o.name.endsWith('_tint')){
   o.material=o.material.clone()
   effect(o.material,'figures',`
    vec3 pn=inverseTransformDirection(normal,viewMatrix);
    float nx=dot(pn,normalize(vec3(-.35,.78,.53)));
    float py=clamp(.53+.47*nx,0.,1.);
    float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    outgoingLight+=diffuseColor.rgb*((.035+.17*py)+popNight*(.112+.421*py));
    outgoingLight+=vec3(.049,.045,.049)*(rim*.58+pow(py,18.));`)
  }else if(['Plaza_shell','Plaza_wood','Plaza_enamel','Plaza_steel'].includes(o.name)){
   effect(o.material,o.name,`
    vec3 pn=inverseTransformDirection(normal,viewMatrix);
    float u=clamp(.52+.48*dot(pn,normalize(vec3(.41,.84,.48))),0.,1.);
    float lift=.5+.5*smoothstep(0.,2.56,popPoint.y);
    float ao=.62+.38*smoothstep(-.03,.35,popPoint.y);
    outgoingLight*=ao*(.822+.18*u);
    outgoingLight+=diffuseColor.rgb*vec3(1.,.932,.852)*lift*(.054+.108*popNight)*u;
    ${o.name==='Plaza_wood'?`float timber=sin(81.*popPoint.x+43.*popPoint.z+12.*sin(popPoint.z*1.457+2.6*popPoint.x)+sin(5.*popPoint.y));
      outgoingLight*=.98+.057*timber+.028*sin(2.*timber+49.*popPoint.y);`:''}
   `)
  }
 }
}
