/**
 * Segwang, 159 Sejong-daero. Public OSM outline and LPDisplay case photos.
 * Local X goes north along the front; local Z is the plaza side.
 */
import {PI,TAU,cos,sin,arc,mix2,dist,rng} from './mesh.mjs'
import {mat,glazing} from './materials.mjs'
import {site,casing,moduleEdge,linear,terrace,shop,pendant} from './boulevard.mjs'
import {guard,ladder,unit,door} from './details.mjs'
import {write} from './write.mjs'
const {g,place}=site('Lumi')
const random=rng(992562)
mat('oxblood','#70323b',.408,.314)
mat('wineLip','#481d2b',.393,.275)
mat('gild','#fdcb79',.248,.489,{emissive:'#ffb851',light:.287})
mat('sandMica','#b5afa4',.716,.198)
mat('oliveGray','#747877',.56,.168)
mat('roseBronze','#755444',.382,.462)
mat('cocoa','#371d20',.5)
mat('Kblue','#184874',.342,.171)
glazing('sShop','#523937',.204,.293,{alpha:.254,double:true})
glazing('sSmoke','#303d4a',.21,.56)
const body=[[1.12,-.144],[18.84,-.144],[11.29,-15.778],[2.54,-2.57]]
const podium=[[.16,.105],[18.914,.105],[11.29,-15.81],[.56,-2.147],[-.276,-.91]]
const y=8.28,h=29.76,wrap=2.255,r=2.72/wrap,x0=1.02,z0=1.43
const start=[x0-r*sin(wrap),z0-r+r*cos(wrap)]
function led(u,d=0){
 const a=u*21.92
 if(a<1.92)return [start[0]+(a-1.92)*cos(wrap)+sin(wrap)*d,start[1]+(a-1.92)*sin(wrap)-cos(wrap)*d]
 if(a<4.64){
  const t=(4.64-a)/r
  return [x0-(r-d)*sin(t),z0-r+(r-d)*cos(t)]
 }
 return [x0+a-4.64,z0-d]
}
function tower(){
 g.group('L01_MassAndFloors',()=>{
  g.slab('concrete',podium,-.021,.224,1,'granite')
  g.slab('recessed',[[1.36,-2.193],[17.19,-2.193],[11.33,-14.66]],.2,7.66)
  g.slab('paleJoint',body,7.83,29.87,1,'concrete')
  g.slab('wineLip',[[.514,-.114],[18.88,-.112],[11.27,-15.75],[1.73,-2.23]],7.389,.473)
  for(let i=0;i<10;i++)g.slab('oliveGray',body,7.87+2.974*i,.181)
  g.slab('sandMica',body,37.65,.271,1,'concrete')
  const e=[body[1],body[2],body[3],body[0],body[1]]
  g.path(e,w=>{
   g.box('sandMica',w/2,38.102,0,w,.378,.136)
   g.box('metalTrim',w/2,38.294,0,w+.017,.053,.174)
  })
 })
 g.group('L02_PanelledReturn',()=>{
  // Northeast is mostly closed on public plaza photos. Secondary elevations
  // and service openings are inferred within the triangular plan.
  g.wall(body[1],body[2],w=>{
   const n=13,p=w/n
   for(let i=0;i<n;i++)for(let j=0;j<20;j++){
    const m=i===0?'paleJoint':'sandMica',x=(i+.5)*p,A=8.617+j*1.489
    g.box(m,x,A,.029,p-.012,1.474,.081,.824+.155*random())
    if(i>=10&&i<12&&j%2===0){
     g.box('blackReveal',x,A,.103,p-.144,1.25,.149)
     g.panel('sSmoke',x,A,.191,p-.239,1.12)
     moduleEdge(g,x,A,.214,p-.196,1.177,.064,'metalTrim')
     g.box('metalTrim',x,A-.23,.233,p-.226,.037,.063)
    }
   }
   for(let j=0;j<10;j++)g.box('zinc',w*.46,7.893+j*2.978,.071,w*.91,.027,.044)
  })
  for(const [a,b]of [[body[2],body[3]],[body[3],body[0]]])g.wall(a,b,w=>{
   const n=w<4?2:10,p=w/n
   g.box('oliveGray',w/2,22.792,.024,w,29.8,.055)
   for(let j=0;j<10;j++){
    const base=7.891+j*2.976,yy=base+1.657
    for(let k=0;k<n;k++){
     const x=(k+.5)*p
     g.box('sandMica',x,base+.38,.093,p-.015,.733,.147,.914+.08*random())
     g.box('sandMica',x,base+2.687,.093,p-.015,.563,.147,.937)
     g.box('ivoryPanel',x,base+.76,.145,p-.024,.055,.193)
     if(k===0||n<3||k===n-1){
      g.box('sandMica',x,yy-.074,.082,p-.012,1.618,.153,.88)
      if(k===0){
       g.box('void',x,yy,.19,.673,.718,.058)
       moduleEdge(g,x,yy,.226,.691,.746,.046,'steelDark',.036)
       for(let t=0;t<12;t++)g.box('zinc',x,yy-.303+t*.055,.25,.648,.027,.089)
      }
     }else{
      g.box('blackReveal',x,yy-.08,.068,p-.019,1.631,.077)
      g.panel('sSmoke',x,yy-.084,.121,p-.121,1.543,.6+random()*.4)
      moduleEdge(g,x,yy-.084,.157,p-.069,1.616,.118,'bronze',.049)
      g.box('steelDark',x,yy-.081,.169,.044,1.546,.109)
      g.box('bronze',x,yy+.357,.171,p-.111,.047,.11)
      g.box('metalTrim',x,base+.771,.205,p-.02,.046,.325)
      g.mark('secondaryWindows')
     }
    }
    for(let k=0;k<=n;k++)g.box('sandMica',k*p,base+1.45,.152,.106,2.906,.161)
    g.box('zinc',w*.5,base+.039,.179,w,.067,.133)
   }
   for(const x of [.441,w-.331]){
    g.post('steelDark',x,7.9,.291,.068,29.995,16)
    for(let j=0;j<10;j++){
     g.post('zinc',x,8.01+j*2.968,.291,.086,.072,14)
     g.box('steel',x,8.03+j*2.968,.217,.054,.054,.152)
    }
   }
  })
 })
}
function shopfront(){
 const arc2=arc(1.285,-.55,1.413,PI*1.22,PI*.5,44)
 const path=[...arc2,[18.863,.863]]
 function panels(height,H,matName){
  g.band(matName,path,height,H)
  for(const s of [-1,1]){
   const yy=height+(s===1?H:0)
   const plan=[...path,[18.66,-.46],[1.61,-2.173]]
   g.flat('wineLip',plan,yy,1,[],1,s===-1)
   g.path(path,w=>g.box('wineLip',w/2,yy,.003,w,.049,.044))
  }
 }
 g.group('L03_WineCladding',()=>{
  g.path([podium[3],arc2[0]],w=>g.box('oxblood',w/2,5.565,-.062,w+.054,4.801,.152))
  g.wall(podium[3],[.676,-1.011],w=>g.box('cocoa',w/2,1.713,0,w+.087,3.195,.184))
  g.wall([18.863,.863],podium[1],w=>g.box('oxblood',w/2,4.086,0,w+.063,7.842,.146))
  g.box('oxblood',1.126,5.552,.539,1.688,1.942,.48)
  g.box('wineLip',9.477,3.178,.34,18.416,.046,1.01)
  panels(3.17,1.487,'oxblood')
  panels(6.474,1.532,'oxblood')
  g.box('wineLip',9.671,4.57,.898,18.155,.046,.069)
  for(let k=0;k<=17;k++){
   const u=1.31+k*1.024
   for(const v of [3.23,6.56]){
    g.box('wineLip',u,v+.671,.871,.022,1.345,.014)
    if(k%4===1){
     g.box('brightBronze',u,v+.671,.894,.116,1.321,.092)
     g.box('lobbyLight',u,v+.671,.946,.064,1.308,.027)
    }
   }
  }
  g.box('oxblood',2.81,5.582,.848,3.191,1.89,.041)
  g.band('oxblood',arc2,4.641,1.85)
  g.box('oxblood',17.779,5.548,.849,2.17,1.873,.051)
  g.box('brightBronze',10.57,4.674,.878,12.505,.044,.064)
  for(const xx of [8.9,13.052]){
   g.box('limestone',xx,5.559,.67,.78,1.813,.418)
   g.box('warmStone',xx+.31,5.559,.878,.09,1.811,.046)
  }
  g.path([podium[1],podium[2],podium[3]],w=>{
   const n=Math.ceil(w/1.563)
   for(let k=0;k<n;k++){
    const x=(k+.5)*w/n
    g.box('wineLip',x,3.965,.01,w/n,7.533,.165)
    for(let j=0;j<5;j++)g.box('oxblood',x,.94+j*1.49,.136,w/n-.015,1.473,.104,.828+random()*.16)
    if(k%3===1&&k<n-2){
     for(const h of [1.733,5.44]){
      g.box('blackReveal',x,h,.221,w/n-.21,1.886,.074)
      g.panel('bronzeLite',x,h,.266,w/n-.28,1.79)
      moduleEdge(g,x,h,.303,w/n-.224,1.84,.104,'bronze')
     }
    }
   }
  })
 })
 g.group('L04_ShowroomGlazing',()=>{
  g.slab('walnut',[[.339,.308],[18.5,.308],[17.3,-2.41],[1.734,-2.41]],4.412,.177)
  shop(g,10.559,4.646,.617,12.4,1.824,8,'bronze','sShop')
  for(let k=0;k<6;k++){
   terrace(g,5.563+k*1.876,4.58,-.555,.312)
   pendant(g,5.563+k*1.876,6.434,-.481,.344,.156)
  }
  g.box('recessed',9.731,1.729,-1.857,16.19,3.141,.238)
  shop(g,5.56,.182,.145,8.596,3.166,6,'bronze','sShop')
  g.band('sShop',arc(1.299,-.61,.839,PI*1.212,PI*.5,48),.16,3.185)
  for(let j=0;j<=5;j++){
   const a=PI/2+.712*PI*j/5
   g.post('bronze',1.299+.841*cos(a),.196,-.61+.841*sin(a),.04,3.05,10)
  }
  door(g,11.882,.168,.198,3.03,3.099,'brightBronze','shopGlass','gold')
  shop(g,14.94,.158,.188,3.02,3.149,2,'bronze','sShop')
  for(const x of [9.96,13.87,16.873,18.39]){
   g.box('limestone',x,1.74,.384,.744,3.24,1.158)
   for(let j=1;j<6;j++)g.box('mortar',x,.162+.526*j,.965,.734,.011,.009)
  }
  g.box('sandMica',17.89,1.78,.317,2.041,3.367,1.029)
  g.panel('stone',17.835,1.26,.844,1.72,1.771)
  for(let k=0;k<5;k++){
   const x=1.914+k*1.625
   g.box('bronze',x,.559,-.461,1.484,.858,.691)
   g.box('stone',x,1.014,-.461,1.472,.053,.955)
   pendant(g,x,3.111,-.289,.541,.187)
   for(let j=0;j<5;j++){
    g.box(j%2?'cocoa':'gold',x-.454+j*.23,1.151,-.351,.205,.186,.191)
    g.box('brightBronze',x-.454+j*.23,1.185,-.247,.204,.036,.018)
   }
   for(let j=0;j<4;j++){
    const yy=1.311+j*.411
    g.box('oak',x,yy,-1.61,1.56,.054,.32)
    g.box('lobbyLight',x,yy-.033,-1.445,1.462,.015,.018)
    for(let i=0;i<7;i++){
     const a=x-.615+i*.205,b=.09+random()*.224
     g.box(['gild','wineLip','walnut','oxblood','cocoa','bronze'][Math.floor(random()*6)],a,yy+.027+b/2,-1.601,.169,b,.19)
     g.box('brightBronze',a,yy+.027+b/2,-1.504,.014,b,.008)
    }
   }
  }
  for(const x of [10.09,13.842]){
   moduleEdge(g,x,1.54,1.006,.62,1.844,.071,'gold')
   g.panel('cocoa',x,1.54,1.012,.547,1.727)
   for(let n=0;n<3;n++)g.ball(n===2?'brightBronze':'roseBronze',x+.032*(n-1),1.143+.37*n,1.036,.134,.132,.016,14)
  }
  for(let i=0;i<2;i++)g.at(14.523+i*1.02,0,-.434,0,()=>{
   g.post('roseBronze',0,.14,0,.309,.923,28,1,.244)
   g.post('gold',0,1.048,0,.327,.063,28)
   g.box('cocoa',0,1.257,0,.371,.287,.351)
   g.box('gild',0,1.257,.18,.042,.296,.026)
   pendant(g,0,3.139,.037,.47,.129)
  })
  g.box('granite',11.861,.135,1.119,3.261,.119,1.791)
  g.box('recessed',11.862,.201,.863,2.878,.025,1.11)
  for(let k=0;k<44;k++)g.box('brass',10.486+k*.064,.218,.863,.012,.012,1.041)
 })
 g.group('L05_BrassLetters',()=>{
  g.text('gild','GODIVA',12.069,3.938,.954,2.442,.439,.088,{font:'serif',spacing:.106,bevel:true})
  g.text('gild','BELGIUM  1926',12.069,3.512,.982,1.442,.115,.049,{spacing:.18})
  g.text('gild','고디바',7.54,3.925,.96,1.731,.462,.069,{bevel:true})
  g.roundBox('bronze',17.636,1.78,.963,.686,1.878,.117,.039,2)
  g.box('stone',17.636,1.78,1.034,.621,1.818,.033)
  for(const [i,c]of [...'세광빌딩'].entries())g.text('bronze',c,17.633,2.122-.308*i,1.056,.246,.243,.033,{bevel:true})
  g.box('Kblue',17.636,2.473,1.069,.609,.368,.031)
  g.text('letter','159',17.636,2.473,1.091,.497,.221,.023,{bevel:true})
  g.box('gold',17.636,1.021,1.062,.348,.013,.026)
  for(const s of [-1,1])g.rod('brass',[17.636+s*.22,.967,1.057],[17.636+s*.22,.967,1.082],.016,.016,10)
  for(let i=0;i<34;i++){
   const x=1.348+i*.527
   g.post('gold',x,3.158,.733,.082,.057,16)
   g.post('lobbyLight',x,3.145,.733,.057,.028,14)
  }
 })
}
function topDeck(){
 const Y=37.93
 g.group('L06_TriangularRoof',()=>{
  g.box('ivoryPanel',10.75,Y+.899,-6.883,4.777,1.809,4.81)
  g.box('steelDark',10.75,Y+1.772,-6.883,5.047,.141,5.017)
  g.box('zinc',10.75,Y+1.855,-6.883,4.959,.035,4.913)
  for(let i=0;i<9;i++)g.box('paleJoint',8.63+i*.551,Y+.873,-4.471,.017,1.721,.044)
  g.box('ash',9.315,Y+.781,-4.412,.857,1.539,.108)
  for(let i=0;i<17;i++)g.box('mediaEdge',9.315,Y+.135+i*.049,-4.357,.73,.019,.041)
  ladder(g,12.38,Y,-4.261,2.643)
  for(let j=0;j<5;j++){
   const z=-1.326
   unit(g,4.04+j*2.96,Y,z,j%2===1)
   g.pipe('steel',[ [4.04+j*2.96,Y+.16,z-.199],[4.04+j*2.96,Y+.224,z-1.06],[4.35+j*2.96,Y+.228,z-1.55],[4.35+j*2.96,Y+.12,z-2.26] ],.048,8,16)
  }
  for(let j=0;j<2;j++)g.rod('steelDark',[3.335,Y+.13,-3.297-j*.21],[16.22,Y+.13,-3.297-j*.21],.072,.072,12)
  for(let j=0;j<27;j++){
   g.box('zinc',3.29+.494*j,Y+.045,-3.42,.075,.091,.518)
   g.tile('warmStone',3.98+j*.442,Y+.019,-2.598,.431,.374,.8+random()*.178)
  }
  for(const [x,z]of [[13.864,-4.35],[5.487,-4.478],[10.962,-12.195]]){
   g.post('zinc',x,Y,z,.464,.398,30)
   g.post('airVent',x,Y+.38,z,.38,.56,34)
   for(let i=0;i<8;i++)g.torus('alu',x,Y+.401+i*.061,z,.387,.024,'y',26,5)
   g.post('steel',x,Y+.931,z,.51,.171,36,1,.214)
  }
  for(const [a,b]of [[body[1],body[2]],[body[2],body[3]]])guard(g,a,b,Y+.375,.463,1.648,'steelDark')
  for(const [x,z]of [[2.61,-.74],[17.616,-.978]]){
   g.post('steel',x,Y,z,.059,2.069,14,1,.015)
   g.post('zinc',x,Y,z,.248,.202,16)
  }
 })
}
function screen(){
 const cuts=[...linear(4,0,192).slice(0,-1),...linear(34,192,464).slice(0,-1),...linear(36,464,2192)].map(k=>k/2192)
 casing(g,{prefix:'L',style:'LUMI_LED',point:led,columns:cuts,rows:62,sub:4,bottom:y,height:h,depth:.55,edge:.094})
 g.group('L53_CornerTrim',()=>{
  const P=cuts.map(u=>led(u,.551))
  g.path(P,l=>{
   g.box('mediaRim',l*.5,8.036,0,l+.002,.312,.118)
   g.box('mediaRim',l*.5,38.223,0,l+.002,.252,.169)
   for(const h of [7.904,38.362])g.box('mediaEdge',l*.5,h,0,l+.008,.019,.251)
   for(let j=0;j<5;j++)g.box('blackReveal',l*.5,7.952+j*.047,.063,l+.001,.023,.027)
  })
  g.slab('mediaSheet',[...P,[18.63,-.245],[2.448,-2.185]],38.185,.094)
  g.slab('mediaRim',[...P,[18.63,-.245],[2.448,-2.185]],7.942,.097)
  for(const u of [0,1]){
   const a=led(u,.531),b=u?[18.85,-.216]:[2.51,-2.777]
   g.wall(...(u?[b,a]:[a,b]),w=>{
    g.box('mediaRim',w/2,23.128,0,w,30.48,.078)
    for(let j=0;j<31;j++){
     g.box('mediaSheet',w/2,8.417+.964*j,.042,w-.014,.95,.062)
     for(let i=0;i<11;i++)g.box('mediaRim',w/2,8.261+.964*j+.029*i,.092,w*.693,.016,.048)
    }
   })
  }
 })
 g.group('L54_PanelRails',()=>{
  for(let j=0;j<10;j++){
   const h=8.33+j*2.968
   g.box('mediaSheet',9.918,h,.438,16.584,.163,.089)
   for(let i=0;i<13;i++){
    const x=1.87+i*1.349
    g.box('mediaEdge',x,h,.39,.087,.154,1.11)
    g.beam('mediaRim',[x,h-.49,-.131],[x,h,.68],.072,.058)
    g.box('mediaSheet',x,h-.249,-.112,.184,.723,.137)
   }
  }
 })
 g.counts.display={name:'LUMI MEDIA',material:'LUMI_LED',pixels:[2192,2976],segments:[192,272,1728],referenceEnvelope:[22.2,30.5],activeNominal:[21.92,29.76],nominalPitch:10,approxRadius:r,bottom:y+.16}
}
place(()=>{tower();shopfront();topDeck();screen()})
await write(g,{occlusion:{radius:1.88,passes:36,strength:.64}})
