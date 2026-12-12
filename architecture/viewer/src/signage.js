import * as T from 'three';
export const FORMATS={
 flat:{name:'일반 전개도',size:[4728,5760],channel:'uv',camera:'tower'},
 front75f:{name:'아나몰픽 · Front 75F',size:[3000,3840],channel:'uv3',camera:'front75f'},
 back75f:{name:'아나몰픽 · Back',size:[2100,3840],channel:'texcoord_4',camera:'back75f'},
 bakerFront:{name:'Baker UV · Front',size:[3000,3840],channel:'uv1',camera:'front75f'},
 bakerBack:{name:'Baker UV · Back',size:[2100,3840],channel:'uv2',camera:'back75f'}
};
const {PI,cos,sin}=Math;
function makeGrid(mode){
 const def=FORMATS[mode],aspect=def.size[0]/def.size[1];
 const c=document.createElement('canvas');c.height=1920;c.width=Math.round(c.height*aspect);
 const back=def.camera==='back75f';
 const w=c.width,h=c.height,x=w*(back ? .55 : .5),y=h/2,ctx=c.getContext('2d');
 ctx.fillStyle='#091525';ctx.fillRect(0,0,w,h);
 ctx.lineWidth=2;
 const unit=w/16;
 for(let i=-29;i<=29;i++){
  const color=i%4?'#295773':'#6f98ab';ctx.strokeStyle=color;
  ctx.beginPath();ctx.moveTo(0,y+unit*i);ctx.lineTo(w,y+unit*i);
  ctx.moveTo(x+unit*i,0);ctx.lineTo(x+unit*i,h);ctx.stroke()
 }
 const cols=['#3dd6e6','#38a4e9','#4978db','#8062d4','#e5826e','#ffb665'];
 const depth=Math.min(w,h)*(back ? .248 : .305);
 for(let i=0;i<36;i++){
  const k=i/36,d=depth*(1-.724*k);
  ctx.lineWidth=i%6===0?6:1.1;
  ctx.strokeStyle=cols[Math.min(5,Math.floor(k*6))];
  ctx.strokeRect(x-d,y-d,d*2,d*2);
 }
 for(let i=0;i<4;i++){
  const a=(i+.5)*PI/2;
  ctx.strokeStyle='#e0ffff';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(x+depth*1.414*cos(a),y+depth*1.414*sin(a));
  ctx.lineTo(x+depth*.4*cos(a),y+depth*.4*sin(a));ctx.stroke();
 }
 ctx.fillStyle='#172e49';ctx.beginPath();ctx.arc(x,y,depth*.539,0,2*PI);ctx.fill();
 const sphere=ctx.createRadialGradient(x-depth*.198,y-depth*.228,0,x,y,depth*.526);
 sphere.addColorStop(0,'#fff9dd');sphere.addColorStop(.21,'#ffc773');sphere.addColorStop(.65,'#e86341');sphere.addColorStop(1,'#4f2637');
 ctx.fillStyle=sphere;ctx.beginPath();ctx.arc(x,y,depth*.516,0,2*PI);ctx.fill();
 ctx.strokeStyle='#ffffff';ctx.lineWidth=2;const safeW=w*(back ? .143 : .285);
 ctx.strokeRect(x-safeW,y-h*.395,safeW*2,h*.79);
 ctx.textAlign='center';ctx.fillStyle='#eaf7ff';ctx.font='700 '+w*.058+'px Arial';
 ctx.fillText(mode==='flat'?'LUUX':def.camera==='front75f'?'FRONT 75F':'BACK',x,y-h*.299);
 ctx.font='400 '+w*.037+'px Arial';ctx.fillStyle='#85d3ea';ctx.fillText(def.size.join(' × '),x,y+h*.309,safeW*1.84);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.flipY=false;tex.anisotropy=8;return tex
}
export function mediaMapping(screen){
 if(!screen)return {set(){},grid(){},restore(){},dispose(){},mode:'flat'};
 const g=screen.mesh.geometry,base=g.getAttribute('uv'),m=screen.material;
 const uvSet={flat:base};
 for(const [k,def]of Object.entries(FORMATS)){
  uvSet[k]=g.getAttribute(def.channel)||(k==='back75f'?g.getAttribute('uv4'):null);
  if(!uvSet[k]||uvSet[k].count!==base.count)throw Error('LUUX UV 데이터를 확인해 주세요. '+def.channel+' / '+Object.keys(g.attributes).join(','));
 }
 let mode='flat',test=false,guide=null,source=m.map;
 function set(key){
  if(!Object.hasOwn(FORMATS,key))throw Error('지원하지 않는 전광판 형식입니다.');
  mode=key;
  g.setAttribute('uv',uvSet[mode]);
  if(test){guide?.dispose();guide=makeGrid(mode);m.map=guide}
  m.needsUpdate=true
 }
 function grid(on){
  test=!!on;
  guide?.dispose();guide=null;
  if(test){guide=makeGrid(mode);m.map=guide}
  else m.map=source;
  m.needsUpdate=true
 }
 function content(t){source=t;grid(false)}
 function restore(){content(screen.original);set('flat')}
 return {set,content,restore,grid,uvSet,get mode(){return mode},get source(){return source},get test(){return test},dispose(){guide?.dispose();g.setAttribute('uv',base);m.map=screen.original}};
}
export function inferMapping(width,height){
 const r=width/height;
 for(const key of ['front75f','back75f','flat']){
  const [w,h]=FORMATS[key].size;
  if(Math.abs((r*h)/w-1)<.007)return key;
 }
 return 'flat'
}
