// External cladding, glazing and LED surfaces. Dimensions in metres.
// Original profiles; no vendor CAD, photographed textures or proprietary internals.
import {Model,TAU,PI,cos,sin,dist,mix2,rng,clamp} from './mesh.mjs'
import {mat,styles,glazing,ink} from './materials.mjs'
import {readFileSync} from 'node:fs'
const geo=JSON.parse(readFileSync('data/public-sites.json','utf8'))
export function site(id){
 const B=geo[id],p=B.outline,hotel=id==='Koreana'
 const a=hotel?mix2(p[3],p[2],.5):p[2],b=hotel?p[2]:p[3]
 const orientation=Math.atan2(b[1]-a[1],b[0]-a[0])
 const g=new Model(id,styles)
 g.counts.publicGeometry={origin:geo.origin,placement:a,orientation,storeys:B.storeys,datum:B.h,outline:B.url,attribution:geo.attribution}
 return {g,place:fn=>g.at(a[0],.16,a[1],orientation,fn)}
}
mat('mediaJoint','#10151d',.56,.23)
mat('mediaRim','#242f3a',.36,.58)
mat('mediaSheet','#424a53',.465,.575)
mat('mediaStud','#8b9ba3',.32,.65)
mat('mediaBack','#222831',.71,.18)
mat('mediaEdge','#636f78',.41,.54)
mat('ivoryPanel','#dfdfd8',.363,.368)
mat('paleJoint','#8d98a3',.71,.19)
mat('metalTrim','#b8c5cb',.251,.711)
mat('blackReveal','#132132',.494,.216)
mat('brightBronze','#cd9c58',.323,.597)
mat('lobbyLight','#ffe7b6',.42,.052,{emissive:'#ffcf86',light:.54})
mat('warmLED','#fff6cc',.36,.064,{emissive:'#ffe393',light:.826})
mat('diffuser','#ffe7c4',.64,.12,{emissive:'#ffab59',light:.16})
mat('venetian','#c0b099',.76,.036)
mat('recessed','#302923',.82,.06)
glazing('shopGlass','#527289',.147,.186,{alpha:.274,double:true})
glazing('bronzeLite','#755d47',.174,.412)
ink('LUMI_LED','art/lumi')
ink('K_VISION','art/k-front')
ink('K_VISION_SIDE','art/k-side')
export function linear(n,from,to){return Array.from({length:n+1},(_,i)=>from+(to-from)*i/n)}
export function moduleEdge(g,x,y,z,w,h,d,m='metalTrim',b=.04){
 for(const sign of [-1,1]){
  g.box(m,x+sign*(w-b)*.5,y,z,b,h,d)
  g.box(m,x,y+sign*(h-b)*.5,z,w-b*2,b,d)
 }
}
export function casing(g,{prefix,style,bottom,height,point,columns,rows,sub=3,depth=.6,edge=.08,lip=.04,endCaps=true,compact=false}){
 const count=columns.length-1
 const top=bottom+height
 const path=[],us=[]
 for(let i=0;i<count;i++){
  const a=columns[i],b=columns[i+1]
  for(let j=0;j<sub;j++){
   const u=a+(b-a)*j/sub
   path.push(point(u,0));us.push(u)
  }
 }
 path.push(point(1,0));us.push(1)
 // glTF: origin top-left; stations increase as seen from the street.
 g.group(prefix+'50_LED',()=>g.band(style,path,bottom,height,{us,rows:rows*2}))
 const row=height/rows
 g.group(prefix+'51_Tiles',()=>{
  for(let i=0;i<count;i++){
   const u=columns[i],v=columns[i+1],p=point((u+v)/2,0),a=point(u,0),b=point(v,0)
   const w=dist(a,b)
   g.at(p[0],bottom,p[1],Math.atan2(b[1]-a[1],b[0]-a[0]),()=>{
    // A visual subdivision, not a specification of the concealed assembly.
    for(let j=0;j<rows;j++){
     const h=row*(j+.5)
     g.box('mediaJoint',0,h,-.083,w-.004,row-.005,.124)
     g.box('mediaBack',0,h,-.174,w*.89,row*.898,.072)
     if(!compact){
      g.box('mediaSheet',0,h,-.216,w*.624,row*.357,.027)
      for(const k of [-1,1]){
       g.box('mediaEdge',k*w*.351,h,-.199,.024,row*.697,.071)
       g.box('mediaJoint',0,h+k*row*.259,-.212,w*.54,.02,.021)
      }
     }
     g.mark('displayCells')
    }
   })
  }
 })
 g.group(prefix+'52_Casing',()=>{
  for(let j=0;j<=rows;j+=2){
   const y=bottom+j*row
   for(let k=0;k<count;k++){
    const p=point(columns[k],.27),q=point(columns[k+1],.27)
    g.beam('mediaRim',[p[0],y,p[1]],[q[0],y,q[1]],.051,.073)
   }
  }
  for(let k=0;k<=count;k++){
   const u=columns[k],p=point(u,.35)
   const [x,z]=p, t=point(u+.00005,.35)
   g.at(x,bottom,z,Math.atan2(t[1]-z,t[0]-x),()=>{
    g.box('mediaSheet',0,height/2,0,.072,height,.082)
    for(const sign of [-1,1])g.box('mediaEdge',sign*.036,height/2,-.033,.019,height,.086)
    if(k%2===0)for(let j=1;j<rows;j+=4){
     g.box('mediaEdge',0,j*row,-.074,.157,.133,.021)
     for(const s of [-1,1])g.rod('mediaStud',[.052*s,j*row,-.082],[.052*s,j*row,-.114],.013,.013,6)
    }
   })
  }
  // Ventilated side and top reveals. Chords on inner radius follow the face.
  for(let k=0;k<count;k++){
   const a=columns[k],b=columns[k+1]
   for(const sign of [-1,1]){
    const y=sign<0?bottom:top
    for(const [delta,r1,r2,m] of [[0,.008,depth,'mediaRim'],[edge,.008,depth,'mediaSheet']]){
     const t=y+sign*delta
     const q=[point(a,r1),point(a,r2),point(b,r2),point(b,r1)].map(([x,z])=>[x,t,z])
     if(sign>0)q.reverse()
     g.quad(m,...q)
    }
    const f=point(a,.026),l=point(b,.026)
    g.beam('mediaRim',[f[0],y+sign*edge/2,f[1]],[l[0],y+sign*edge/2,l[1]],.057,edge)
    const c=point(a,depth),d=point(b,depth)
    g.beam('mediaEdge',[c[0],y+sign*edge/2,c[1]],[d[0],y+sign*edge/2,d[1]],.035,edge)
    for(let j=0;j<4;j++){
     const s=point(a,.14+j*.09),r=point(b,.14+j*.09)
     g.beam('mediaBack',[s[0],y+sign*(edge+.004),s[1]],[r[0],y+sign*(edge+.004),r[1]],.034,.009)
    }
   }
  }
  if(endCaps)for(const u of [0,1]){
   const a=point(u,0),b=point(u,depth)
   g.wall(...(u?[b,a]:[a,b]),w=>{
    const s=u?1:-1
    g.box('mediaRim',w/2,bottom+height/2,0,w,height+2*edge,lip)
    for(let j=0;j<rows;j++){
     const y=bottom+(j+.5)*row
     g.box('mediaSheet',w/2,y,lip*.64,w*.968,row-.016,.034)
     g.box('mediaJoint',w*.53,y,lip*.9,w*.626,row*.728,.027)
     for(let n=-2;n<=2;n++)g.box('mediaRim',w*.53,y+row*.123*n,lip*1.37,w*.617,.018,.034)
     for(const r of [-1,1])g.rod('mediaStud',[w*(.5+r*.419),y,.03],[w*(.5+r*.419),y,.051],.011,.011,8)
    }
   })
  }
 })
}
export function terrace(g,x,y,z,r=.45){
 g.post('bronze',x,y,z,.09,.624,16,.884,.061)
 g.post('steelDark',x,y+.012,z,r*.56,.041,24)
 g.post('brass',x,y+.622,z,r,.044,32)
 g.post('stone',x,y+.665,z,r-.013,.025,32)
 for(const s of [1,-1])g.at(x+s*(r+.339),y,z,s*PI/2,()=>{
  g.box('walnut',0,.435,0,.438,.072,.432)
  for(const k of [-1,1])for(const l of [-1,1])g.rod('ash',[k*.216,0,l*.217],[k*.178,.433,l*.178],.016,.014,8)
  g.box('bronze',0,.639,-.204,.424,.376,.039)
  for(let j=0;j<5;j++)g.box('wood',0,.528+j*.064,-.184,.436,.042,.044)
 })
}
export function pendant(g,x,y,z,len=.45,r=.16){
 g.post('ash',x,y-len,z,.009,len,7)
 g.post('gold',x,y-len-.048,z,.063,.088,12)
 g.ball('lobbyLight',x,y-len-r*.85,z,r,r*.835,r,14)
 g.torus('brightBronze',x,y-len-r*.85,z,r+.008,.005,'y',18,5)
}
export function shop(g,x,y,z,w,h,count=3,m='bronze',gl='shopGlass'){
 g.at(x-w/2,y,z,0,()=>{
  const a=w/count
  g.panel('recessed',w/2,h/2,-2.04,w,h)
  g.box('oak',w/2,.033,-1.03,w,.066,2.06)
  g.box('walnut',w/2,h-.038,-1.03,w,.075,2.06)
  for(let j=0;j<count;j++)g.panel(gl,(j+.5)*a,h/2,0,a-.036,h-.019)
  for(let j=0;j<=count;j++){
   g.box('blackReveal',j*a,h/2,.005,.059,h,.085)
   g.box(m,j*a,h/2,.046,.041,h,.06)
  }
  for(const sy of [.075,h*.783,h-.042])g.box(m,w/2,sy,.022,w,.061,.067)
  g.box('warmLED',w/2,h-.133,-.456,w-.054,.031,.031)
 })
}
