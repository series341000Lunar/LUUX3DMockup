// Original procedural test artwork for the four display surfaces.
// Layout is in native LED pixels. No advertising photograph or external bitmap.
import sharp from 'sharp'
import {mkdirSync,writeFileSync} from 'node:fs'
mkdirSync('data/art',{recursive:true})
mkdirSync('templates',{recursive:true})
const {sin,cos,hypot,PI,pow,atan2,exp,min,max}=Math
const L=(a,b,t)=>a+(b-a)*t
const mix=(p,q,t)=>p.map((a,i)=>L(a,q[i],t))
const sat=a=>min(1,max(0,a))
const rgb=h=>[h>>16,(h>>8)&255,h&255]
const palettes=[[0x1b043c,0x4b1060,0xa71761,0xf44057,0xff8f52,0xffdd88,0xfff9d5],
 [0x051139,0x112f86,0x0969b2,0x00acc3,0x5aefdd,0xbafce3,0xfffdf1]].map(p=>p.map(rgb))
const ramps=palettes.map(p=>Array.from({length:4096},(_,i)=>{const a=i/4096*(p.length-1),j=Math.floor(a);return mix(p[j],p[j+1],a-j)}))
function still(key,w,h){
 const lumi=key==='lumi',side=key==='k-side',ramp=ramps[lumi?0:1]
 const arr=Buffer.alloc(w*h*3)
 const X=lumi?.608:.50
 const distx=side?2304:w
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=(x-(side?160:0))/distx-X,v=(y/h-.5)*h/distx
  let R,G,B
  const t=atan2(v,u),r=hypot(v,u)
  if(lumi){
   const k=exp(-3.3*r*r),a=exp(-15*((v+.33)**2+(u-.07)**2))
   R=26+81*k+27*a;G=8+7*k+16*a;B=48+56*k+26*a
   for(let i=0;i<6;i++){
    const b=t+i*1.0472+.82*r
    const s=.18+.034*i+.18*sin(b*2+1.13*i)+.048*cos(3*b-.66)
    const d=(r-s)/(.13+.058*cos(b+.37*i)+.01*i)
    if(Math.abs(d)>1)continue
    const m=Math.sqrt(1-d*d)
    const k=.46+.18*sin(b+1.4*i)+.184*sin(2*b+.47*i)+.146*d+.074*m+.155*pow(1-m,3)+.18*exp(-38*(d-.63*sin(b))**2)
    const edge=exp(-.079/(1.002-Math.abs(d)))
    const a=.61+.33*edge,glow=.041*(1+sin(236*d+9*b+3*i))+.37*pow(1-m,6)
    const c=ramp[4095*sat(k)|0]
    R=L(R,c[0],a)+glow*114;G=L(G,c[1],a)+glow*130;B=L(B,c[2],a)+glow*104
   }
   const shade=.28+.72*sat((.69-Math.abs(v))*6)
   R*=shade;G*=shade;B*=shade
  }else{
   const base=exp(-.91*(u*u+v*v))
   R=4+12*base;G=12+46*base;B=34+77*base
   for(let i=0;i<6;i++){
    const a=v*2.54-i*.54,b=i*.62
    const d=(u-.47*sin(a+b*.425)-.172*sin(v*3.54+b))/(.52+.08*cos(a+b))
    if(Math.abs(d)>1)continue
    const crest=1-d*d
    const f=.5+.5*cos(166*d+15*a)
    const val=.405+.158*cos(1.47*a)+.162*cos(b+a*1.73)+.151*d+.123*pow(crest,5)+.103*f*f
    const c=ramp[4095*sat(val)|0],alpha=(.273+.59*f*f)*sat(crest*4)
    const rim=.32*exp(-47*crest)*(.61+.38*sin(a))
    R=L(R,c[0],alpha)+180*rim;G=L(G,c[1],alpha)+203*rim;B=L(B,c[2],alpha)+164*rim
   }
   const shade=.13+.87*sat((1.4-Math.abs(v))*2.08)
   R*=shade;G*=shade;B*=shade
  }
  const j=(y*w+x)*3
  arr[j]=min(255,R);arr[j+1]=min(255,G);arr[j+2]=min(255,B)
 }
 return arr
}
const head=(w,h)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'
function type(x,y,text,size,spacing=12,weight=500,fill='#fff'){
 return '<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+size+'" font-family="Arial,sans-serif" fill="'+fill+'" font-weight="'+weight+'" letter-spacing="'+spacing+'">'+text+'</text>'
}
function art(key,w,h){
 let s=head(w,h)
 if(key==='lumi'){
  s+=type(1332,410,'L U M I',250,11,700)+type(1332,551,'M E D I A',83,18,500)
  s+=type(1330,2783,'GWANGHWAMUN',62,17,600)
  s+='<g transform="translate(265,1488) rotate(-90)">'+type(0,0,'L U M I    M E D I A',112,14,700)+'</g>'
 }else if(key==='k-front'){
  s+=type(1152,614,'K-VISION',332,25,650)+type(1152,844,'S E O U L',103,33)
  s+=type(1152,6187,'W A V E',152,30,500)+type(1152,6455,'GWANGHWAMUN',84,22)
 }else{
  for(let i=0;i<5;i++)s+='<g transform="translate(80,'+(765+i*1320)+') rotate(90)">'+type(0,34,'K-VISION',110,11,700)+'</g>'
 }
 return s+'</svg>'
}
for(const [key,w,h,divisions]of [['lumi',2192,2976,[0,192,464,2192]],['k-front',2304,6784,[0,2304]],['k-side',160,6784,[0,160]]]){
 const buf=still(key,w,h)
 await sharp(buf,{raw:{width:w,height:h,channels:3}}).composite([{input:Buffer.from(art(key,w,h))}]).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile('data/art/'+key+'.jpg')
 const line=(x,y,a,b,c,w=4)=>'<path d="M'+x+' '+y+'L'+a+' '+b+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>'
 let s=head(w,h)
 s+='<rect width="100%" height="100%" fill="#091727"/>'
 for(let y=0;y<h;y+=64)s+=line(0,y,w,y,y%320?'#1d3851':'#426289',2)
 for(let x=0;x<w;x+=64)s+=line(x,0,x,h,x%320?'#1d3851':'#426289',2)
 const colors=['#ffae67','#b192ff','#31e0e1']
 for(let i=0;i<divisions.length-1;i++){
  const x=divisions[i],span=divisions[i+1]-x,j=x+span/2,c=colors[i]
  s+=line(x+4,0,x+4,h,c,8)+line(x+span-4,0,x+span-4,h,c,8)
  s+=line(x,4,x+span,4,c,9)+line(x,h-5,x+span,h-5,c,10)
  const word=span+' x '+h
  if(span>350){
   s+=type(j,h*.5,word,142,4,700,c)+type(j,h*.55,'FRONT',84,15,600)
   for(const k of [.25,.75])s+='<circle cx="'+j+'" cy="'+(h*k)+'" r="'+(span*.22)+'" stroke="'+c+'" stroke-width="9" fill="none"/>'
  }else s+='<g transform="translate('+j+','+h*.5+') rotate(-90)">'+type(0,32,(key==='lumi'&&i===0?'BACK':'SIDE')+'   '+word,86,12,700,c)+'</g>'
 }
 if(key==='k-front')s+=line(0,530,w,530,'#fdd',8)+type(w/2,320,'HEADER   530',115)+type(w/2,785,'MEDIA   6254',98)
 s+='</svg>'
 await sharp(Buffer.from(s)).png().toFile('templates/'+key+'-grid.png')
 console.log(key,w,h)
}
