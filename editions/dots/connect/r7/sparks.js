import * as T from 'three'
import {starMaterial} from '../star-quality.js'
import {diffraction} from '../r3/stars.js'

// Use the actual LED stars' PSF, blue/ivory/amber palette and rare long
// diffraction spikes on three-dimensional, depth-tested points.
export function travellingStars(){
 return starMaterial(new T.ShaderMaterial({
  uniforms:{height:{value:1080},cutoff:{value:0}},transparent:true,depthWrite:false,
  blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:`
   attribute vec3 tint;
   attribute float radius;
   attribute vec2 glint;
   uniform float height;
   varying vec3 hue;
   varying float spike,power;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*p;
    float id=float(gl_VertexID);
    float grain=fract(sin(id*3.14+1.42)*14591.857);
    float temp=fract(sin(id*1.37+.71)*7936.15);
    vec3 col=temp>.76?vec3(1.,.48,.18):temp<.39?vec3(.148,.45,1.):vec3(.61,.785,1.);
    hue=mix(mix(col,vec3(.99,.88,.79),.12),tint,.045);
    float size=height*radius/max(.1,-p.z);
    spike=glint.y*smoothstep(.35,.86,grain)*.72;
    gl_PointSize=clamp(size*(.75+.51*grain)*(1.+2.1*spike),1.,height*.077);
    power=glint.x*(.63+.86*grain+.83*glint.y)*smoothstep(.0,1.9,size);
   }`,
  fragmentShader:`
   ${diffraction}
   uniform float cutoff;
   varying vec3 hue;
   varying float spike,power;
   void main(){
    vec3 c=radiance(abs(gl_PointCoord-.5)*2.,hue,spike,power);
    float a=max(c.r,max(c.g,c.b));
    if(a<=max(.003,cutoff*.33))discard;
    gl_FragColor=vec4(c,min(.87,a*.76));
   }`
 }))
}
