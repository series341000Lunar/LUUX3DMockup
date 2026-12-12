/**
 * Hotel Koreana • 135 Sejong-daero. Local +X points across the boulevard,
 * -Z looks toward the square. 84 m datum and plan from OSM way 377289798.
 * Public-photo cues: narrow recessed spine on south, silver panel seams,
 * blue curtain wall, raised upper glass band, burgundy 135 awnings.
 */
import {PI,TAU,cos,sin,rng,arc,eachEdge} from './mesh.mjs'
import {mat,glazing} from './materials.mjs'
import {site,moduleEdge,terrace,pendant,shop,linear,casing} from './boulevard.mjs'
import {guard,unit,roofCooler,door,ladder} from './details.mjs'
import {write} from './write.mjs'
const {g,place}=site('Koreana'),rnd=rng(197204)
const W=19.815,L=60.668,X=W/2
const podium=9.29,roof=83.85,fh=(roof-podium)/22,cap=roof-3*fh
const panels=16,bay=(L-.888)/panels
glazing('Kglass','#1f3850',.121,.684)
glazing('Kcrystal','#30475b',.124,.61)
glazing('Kcorner','#162e43',.112,.58)
glazing('Kspine','#214959',.177,.483)
glazing('Kpenthouse','#273c52',.145,.645)
glazing('Kentry','#253d4c',.167,.364,{alpha:.34,double:true})
mat('Kback','#1b2934',.236,.438)
mat('Klead','#526476',.363,.62)
mat('Kjamb','#182433',.341,.542)
mat('Ksteel','#96a3b4',.329,.612)
mat('Ksilk','#e4e6e5',.348,.372)
mat('Kanodic','#aab7c4',.381,.525)
mat('Kcool','#cbd2db',.334,.314)
mat('Kskyline','#35475b',.282,.543)
mat('KgoldLetter','#e6c68d',.298,.508,{emissive:'#fff2c5',light:.123})
mat('KsignEdge','#41484e',.47,.58)
mat('Kaegean','#0f1a24',.622,.13)
mat('Kterrazzo','#d0cabb',.686,.119)
mat('Kbalm','#524438',.458,.454)
mat('Kport','#a3402b',.764,.02,{double:true})
mat('KportEdge','#731f1c',.756,.06)
mat('Kvein','#bcae93',.644,.175)
mat('Kmat','#343237',.951)
mat('Kfabric','#f8e4b3',.783,.03)
mat('Klamps','#ffdea1',.327,.112,{emissive:'#fff2c2',light:.727})
function frame(){
 g.group('K01_BaseAndSlabs',()=>{
  g.box('granite',0,.02,L/2,W,.202,L)
  g.box('Kterrazzo',0,.128,L/2,W-.164,.042,L-.136)
  g.box('Kback',0,(roof+podium)/2,L/2,W-.68,roof-podium-.411,L-.39)
  for(let j=0;j<=22;j++){
   const y=podium+j*fh
   g.box('Klead',0,y-.115,L/2,W-.241,.232,L-.214)
  }
  g.box('recessed',0,podium/2,L/2,W-6.9,podium-.112,L-.477)
  for(const z of [.21,L-.21])g.box('Kcool',0,podium/2,z,W-.212,podium,.274)
  for(const y of [4.684,9.064])g.box('concrete',0,y,L/2,W-.191,.257,L-.067)
  g.box('Kcool',0,roof+.016,L/2,W,.138,L)
  for(const s of [-1,1])g.box('Klead',s*(X-.053),(roof+podium)/2,L/2,.056,roof-podium,L-.064)
 })
}
function curtain(w,street){
 // The long facade has three lites per room, two shallow operable casements
 // below a transom, a spandrel and a projecting horizontal pressure cap.
 const lo=.444,flange=street?'Ksteel':'Klead'
 for(let j=0;j<22;j++){
  const base=podium+j*fh,upper=j>=19,yy=base+fh*.5
  for(let i=0;i<panels;i++){
   const xx=lo+(i+.5)*bay
   const proud=upper&&i>0&&i<panels-1
   const D=proud?.748:0
   const shade=street?.893+rnd()*.107:.763+rnd()*.225
   const edge=street?'Kjamb':'Kskyline'
   g.at(xx,base,D,0,()=>{
    g.box('Kback',0,fh/2,-.083,bay-.022,fh-.043,.144)
    if(proud)g.box('Kaegean',0,fh/2,-.411,bay-.015,fh-.064,.595)
    const B=bay-.118,win=B/3
    for(let s=-1;s<=1;s++){
     const x=win*s
     g.panel(upper?'Kpenthouse':i===0||i===panels-1?'Kcorner':(street?'Kglass':'Kcrystal'),x,fh*.567,.014,win-.036,fh*.817,shade)
     g.panel('Kcorner',x,.283,.014,win-.036,.52,.793*shade)
     g.box('Kjamb',x,.545,.039,win-.024,.034,.052)
     g.box('Klead',x,fh-.066,.046,win-.018,.043,.064)
     for(const sgn of [-1,1]){
      g.box(edge,x+sgn*(win/2-.018),fh/2,.043,.031,fh-.075,.093)
      g.box('Klead',x+sgn*(win/2-.023),fh/2,.104,.013,fh-.093,.032)
     }
     if(s!==0&&!upper){
      moduleEdge(g,x,1.079,.068,win-.094,1.009,.053,'Kjamb',.027)
      g.box('Klead',x,1.561,.096,win-.109,.015,.018)
      g.box('Kanodic',x-.287,.61,.101,.137,.019,.021)
     }else if(!upper)g.box('Kjamb',x,1.578,.028,win-.038,.015,.015)
     g.mark('glazedUnits')
    }
    for(const s of [-1,1]){
     const x=s*(bay/2-.032)
     g.box('Klead',x,fh*.5,.038,.064,fh-.017,.145)
     g.box(edge,x,fh*.5,.112,.042,fh-.066,.041)
    }
    // Continuous sill, insulated joint, stepped copings and paired weeps.
    g.box('Kaegean',0,.02,.052,bay-.004,.109,.196)
    g.box(flange,0,.033,.155,bay-.013,.051,.042)
    g.box('Kjamb',0,.094,.124,bay-.008,.023,.105)
    for(const s of [-1,1]){
     g.box('Kjamb',s*bay*.336,.037,.176,.125,.017,.009)
     for(const k of [-1,1])g.box('Ksteel',s*bay*.33+k*.477,.111,.154,.112,.032,.04)
    }
    if(proud&&j===19){
     g.box('Kback',0,-.185,-.356,bay,.404,.942)
     for(let k=0;k<10;k++)g.box('Kjamb',0,-.372,-.682+k*.077,bay-.005,.076,.038)
     for(const k of [-1,1])g.post('warmLED',k*1.071,-.424,-.182,.062,.047,12)
    }
    if(proud&&j===21)g.box('metalTrim',0,fh+.009,-.361,bay,.094,.984)
    if(proud&&(i===1||i===14)){
     const sign=i===1?-1:1
     g.box('Kjamb',sign*bay*.494,fh/2,-.348,.106,fh,.97)
     for(const s of [-1,1])g.box('metalTrim',sign*bay*.507,fh*.5,-.36+s*.334,.084,fh-.01,.042)
    }
   })
   g.mark('roomBays')
  }
 }
 for(const side of [-1,1]){
  const x=side<0?.225:w-.225
  for(let h=0;h<22;h++){
   const yy=podium+fh*(h+.5)
   g.box('Ksilk',x,yy,.066,.431,fh-.012,.273)
   g.box('Kanodic',x-side*.167,yy,.211,.027,fh,.069)
   g.box('Ksteel',x+side*.172,yy,.197,.05,fh,.04)
  }
 }
}
function ends(){
 g.group('K04_SouthPanels',()=>{
  g.at(0,0,L,0,()=>{
   const n=14,w=W/n
   g.box('paleJoint',0,(roof+podium)/2,-.114,W,roof-podium,.202)
   for(let i=0;i<n;i++){
    const xx=-X+w*(i+.5)
    for(let j=0;j<22;j++){
     const yy=podium+fh*(j+.5)
     const slit=j<19&&(i===6||i===7)
     if(!slit){
      g.box('Ksilk',xx,yy,.012,w-.014,fh-.023,.106,.897+rnd()*.094)
      for(const s of [-1,1])g.box('Kcool',xx+s*(w/2-.017),yy,.074,.018,fh-.026,.015)
      g.box('Kanodic',xx,yy-fh/2+.022,.069,w-.025,.019,.016)
     }else{
      g.panel('Kspine',xx,yy,-.002,w-.036,fh-.053)
      moduleEdge(g,xx,yy,.009,w,fh,.067,'Klead',.038)
      g.box('Kjamb',xx,yy,.021,.022,fh,.064)
      g.box('Ksteel',xx,yy-fh*.295,.014,w-.022,.017,.049)
     }
    }
   }
   for(const s of [-1,1]){
    g.box('Klead',w*s,podium+9.5*fh,.041,.057,19*fh,.139)
    g.box('metalTrim',w*s,podium+9.5*fh,.113,.023,19*fh,.033)
   }
   for(let k=0;k<14;k++){
    g.box('Kterrazzo',-X+w*(k+.5),4.618,.062,w-.019,9.205,.105)
    for(let j=0;j<7;j++)g.box('mortar',-X+w*(k+.5),1+j*1.24,.116,w-.014,.012,.012)
   }
   g.box('Ksteel',0,9.227,.206,W,.137,.57)
   for(const [s,y,wid]of [['KOREANA',78.666,13.2],['HOTEL',75.746,9.077]]){
    g.text('KsignEdge',s,0,y,.136,wid,2.062,.381,{spacing:.071,bevel:true})
    g.text('KgoldLetter',s,0,y,.521,wid,2.062,.079,{spacing:.071,bevel:true})
    for(let j=-5;j<=5;j++)g.box('ash',j*wid/12,y,.119,.044,1.135,.077)
   }
  })
 })
 g.group('K05_NorthGable',()=>{
  g.at(0,0,0,PI,()=>{
   g.box('paleJoint',0,41.993,-.111,W,83.874,.205)
   for(let k=0;k<13;k++){
    const x=(k-6)*W/13
    for(let j=0;j<25;j++){
     const t=roof/25
     g.box(j<4?'Kterrazzo':'Kcool',x,(j+.5)*t,.04,W/13-.016,t-.017,.098,.873+rnd()*.118)
     if(j<6)g.box('Kanodic',x,(j+.5)*t,.103,W/13-.02,.015,.021)
    }
   }
   for(const x of [-9.317,8.69])g.post('Ksteel',x,.149,.26,.042,23.397,12)
   for(let j=0;j<=13;j++)g.box('Kanodic',-X+W*j/13,11.61,.141,.044,23.06,.118)
   for(let i=0;i<3;i++){
    const x=-5.664+i*5.728
    g.box('Kaegean',x,3.89,.165,4.885,3.263,.124)
    moduleEdge(g,x,3.89,.274,4.97,3.33,.148,'Klead',.079)
    for(let j=0;j<29;j++)g.box('Klead',x,2.424+j*.106,.252,4.778,.046,.085)
   }
  })
 })
}
function board(){
 const y=23.54,H=60
 // Full front and the Cheonggyecheon-facing eastern return have separate UVs.
 // The 530 px header is part of the 6784 px front display.
 g.at(0,0,0,PI,()=>{
  const z=1.584
  casing(g,{prefix:'K',style:'K_VISION',point:(u,d)=>[-10+20*u,z-d],bottom:y,height:H,columns:linear(36,0,1),rows:106,sub:4,depth:1.412,edge:.116,endCaps:false})
  casing(g,{prefix:'KS',style:'K_VISION_SIDE',point:(u,d)=>[-10+d,z-1.5+1.5*u],bottom:y,height:H,columns:linear(5,0,1),rows:106,sub:3,depth:.498,edge:.09,endCaps:false,compact:true})
  g.group('K53_EndTrims',()=>{
   for(let i=0;i<36;i++){
    const x=-10+(i+.5)*20/36
    for(const h of [y-.093,y+H+.093]){
     g.box('mediaRim',x,h,z-.013,20/36-.006,.175,.043)
     for(const sign of [-1,1])g.rod('mediaStud',[x+.193*sign,h,z+.004],[x+.193*sign,h,z+.017],.009,.009,8)
    }
   }
   // East strip shares the mitred corner with the main display.
   g.box('mediaJoint',-10.001,y+30,z,.018,60.002,.018)
   g.box('mediaRim',-10.016,y+30,z-1.494,.102,60.19,.107)
   g.box('mediaEdge',10.027,y+30,z-.803,.134,60.31,1.649)
   for(let i=0;i<53;i++){
    const cy=y+(i+.5)*60/53
    g.box('mediaSheet',10.105,cy,z-.8,.024,60/53-.023,1.547,.861+.122*rnd())
    if(i%3===1){
     g.at(10.14,cy,z-.79,-PI/2,()=>{
      g.box('mediaJoint',0,0,0,1.134,.748,.024)
      moduleEdge(g,0,0,.019,1.2,.792,.038,'mediaEdge',.041)
      for(let j=0;j<14;j++)g.box('mediaRim',0,-.338+j*.052,.032,1.072,.021,.073)
     })
    }
    for(const k of [-1,1])for(const a of [-1,1])g.rod('mediaStud',[10.1,cy+a*.431,z-.8+k*.665],[10.156,cy+a*.431,z-.8+k*.665],.014,.013,7)
   }
  })
  g.group('K54_MediaFrame',()=>{
   for(let k=0;k<13;k++){
    const x=(k-6)*1.578
    for(const sign of [-1,1])g.box('Ksteel',x,y+30,.762+sign*.094,.163,60.072,.025)
    g.box('mediaSheet',x,y+30,.762,.036,60.071,.192)
    for(let j=0;j<19;j++){
     const cy=y+1.156+j*3.189
     g.box('mediaSheet',x,cy,.549,.108,.118,.933)
     g.box('mediaEdge',x,cy,.148,.322,.406,.068)
     for(const sign of [-1,1])g.beam('mediaEdge',[x,cy+sign*.706,.175],[x,cy,.759],.039,.054)
    }
   }
   for(let j=0;j<21;j++){
    const cy=y+j*3
    g.box('mediaSheet',0,cy,1.123,19.6,.104,.081)
    for(let i=0;i<12;i++)g.beam('Ksteel',[(i-6)*1.578,cy-.001,.824],[(i-5)*1.578,cy+1.442,.824],.052,.053)
   }
  })
  g.group('K55_Soffit',()=>{
   for(let i=0;i<22;i++){
    const x=(i-10.5)*20/22
    g.box('mediaRim',x,y-.18,.829,20/22-.013,.048,1.469)
    g.box('mediaJoint',x,y-.21,.629,.761,.034,.579)
    for(let t=0;t<12;t++)g.box('mediaSheet',x,y-.231,.372+t*.046,.738,.026,.019)
   }
   g.box('Ksteel',0,y-.175,1.566,20.141,.058,.065)
  })
 })
 g.counts.display={name:'K-VISION',material:'K_VISION',pixels:[2304,6784],zones:[530,6254],face:[20,60],side:[1.5,60],sidePixels:[160,6784],sideMaterial:'K_VISION_SIDE',bottom:y+.16}
}
function awning(g,x,y,w){
 g.at(x,y,0,0,()=>{
  const a=1.59
  g.quad('Kport',[-w/2,0,.1],[w/2,0,.1],[w/2,-.874,a],[-w/2,-.874,a])
  for(const s of [-1,1]){
   g.tri('Kport',[s*w/2,0,.093],[s*w/2,-.881,.093],[s*w/2,-.881,a])
   g.beam('KportEdge',[s*w/2,0,.093],[s*w/2,-.881,a],.043,.035)
   g.rod('bronze',[s*(w/2-.056),-1.42,.112],[s*(w/2-.056),-.93,a-.099],.029,.026,8)
  }
  for(let c=-2;c<=2;c++){
   const u=c*w/6
   g.beam('KportEdge',[u,-.008,.097],[u,-.88,a],.018,.012)
   g.box('brightBronze',u,-.978,a-.167,.067,.065,.261)
  }
  g.box('KportEdge',0,-1.01,a,w,.291,.069)
  g.box('Kport',0,-.999,a+.04,w,.252,.023)
  g.box('KgoldLetter',0,-1.099,a+.053,w,.016,.014)
  g.text('Kfabric','135  KITCHEN  &  BAR',0,-.978,a+.056,2.35,.139,.011,{spacing:.13})
  g.box('Klamps',0,-.936,a-.198,w-.214,.039,.053)
 })
}
function drum(x){
 const r=1.42
 g.at(x,.204,-.42,0,()=>{
  for(const s of [0,PI]){
   const p=arc(0,0,r,.668+s,-.668+s,36)
   g.band('Kentry',p,.032,2.87)
   for(let k=0;k<3;k++){
    const [x,z]=p[k*18]
    g.post('Kbalm',x,.016,z,.027,2.91,10)
   }
  }
  const k=.34
  for(let i=0;i<4;i++)g.at(0,0,0,k+i*PI/2,()=>{
   g.box('shopGlass',r*.505,1.438,0,r-.039,2.874,.02)
   g.box('brightBronze',r-.046,1.45,0,.053,2.883,.067)
   for(const y of [.082,1.013,2.81])g.box('Kbalm',r*.5,y,0,r,.069,.064)
   g.rod('metalTrim',[.22,1.02,.089],[1.17,1.02,.089],.017,.017,10)
  })
  g.post('bronze',0,0,0,.098,2.923,24)
  g.post('Kmat',0,-.014,0,r+.167,.04,64)
  for(const t of [.208,.548,.932,1.27])g.torus('Klead',0,.026,0,t,.006,'y',56,5)
  for(const [y,h,mat]of [[2.849,.18,'bronze'],[3.033,.046,'KgoldLetter'],[3.076,.234,'Kbalm'],[3.311,.066,'brass']]){
   g.post(mat,0,y,0,r+.127,h,64)
  }
  for(let i=0;i<12;i++)g.post('lobbyLight',1.143*cos(i*PI/6),2.832,1.143*sin(i*PI/6),.071,.028,12)
 })
}
function streetLobby(){
 const w=L/8
 g.group('K06_LobbyCurtain',()=>{
  for(let i=0;i<8;i++){
   const mid=w*(i+.5)
   if(i!==4){
    shop(g,mid,.182,-.415,w-.34,4.238,4,'Kbalm','Kentry')
    for(let k=0;k<4;k++){
     const x=mid-2.727+k*1.785
     pendant(g,x,4.249,-1.02,.663,.154)
     if(i<3||i>5)terrace(g,x,.155,-1.555,.347)
     else{
      g.box('Kterrazzo',x,.431,-1.39,1.271,.577,.581)
      g.box('oak',x,.713,-1.379,1.322,.11,.648)
     }
    }
    if(i<=2){
     awning(g,mid,4.115,w-.38)
     guard(g,[mid-w*.46,1.053],[mid+w*.46,1.053],.22,.825,1.79,'Kbalm')
     for(let k=0;k<33;k++)g.box('bronze',mid+(k-16)*.211,.643,1.053,.026,.814,.036)
    }
   }else{
    drum(mid)
    for(const s of [-1,1]){
     door(g,mid+s*2.681,.176,-.271,1.917,3.357,'bronze','Kentry','brightBronze')
     g.panel('bronzeLite',mid+s*2.683,3.94,-.287,1.906,.769)
    }
    g.box('Kmat',mid,.168,1.632,6.398,.036,1.068)
    for(let t=0;t<=75;t++)g.box('Klead',mid-3.097+t*.082,.19,1.633,.023,.01,1.032)
   }
   shop(g,mid,4.881,-.261,w-.47,3.552,4,'Kjamb','Kentry')
   // Louvers can be seen behind the glass from the opposite pavement.
   for(let j=0;j<26;j++)g.box('venetian',mid,5.317+j*.104,-.536,w-.552,.034,.074,.75+.174*rnd())
   for(let j=0;j<4;j++){
    const x=mid-2.717+j*1.81
    g.post('brass',x,4.951,-1.965,.061,1.163,12)
    g.box('Klamps',x,6.21,-1.888,.76,.39,.415)
    g.box('brightBronze',x,6.437,-1.888,.826,.042,.468)
    for(let k=0;k<4;k++)g.post('warmLED',x-.667+.45*k,8.337,-1.144,.049,.121,12)
   }
   for(const [h,d]of [[.349,.372],[4.58,.372],[8.61,.46],[8.993,.17]]){
    for(let j=0;j<5;j++)g.box('Kterrazzo',mid-w*.4+j*w/5,h,-.055,w/5-.015,d,.49,.863+.119*rnd())
    g.box('KgoldLetter',mid,h+.5*d,.199,w-.013,.021,.042)
   }
   g.box('Ksteel',mid,9.096,.088,w-.01,.215,.579)
   g.box('Klamps',mid,9.003,.303,w-.11,.018,.055)
   for(let j=0;j<34;j++)g.box('walnut',mid-3.5+j*.212,4.227,-1.205,.064,.091,1.666)
  }
  for(let j=0;j<=8;j++){
   const x=j*w
   g.box('mortar',x,4.588,-.219,.533,8.88,.79)
   for(let k=0;k<12;k++){
    g.box('Kterrazzo',x,.577+.723*k,-.114,.576,.716,.742,.864+rnd()*.118)
    for(const side of [-1,1])g.box('Kvein',x+side*.251,.578+.723*k,.259,.009,.713,.009)
   }
   g.box('Kbalm',x,.293,-.097,.628,.32,.817)
   g.box('Kbalm',x,4.521,-.114,.592,.096,.782)
   if(j<3)g.at(x,0,.307,0,()=>{
    g.rod('ash',[0,3.339,.015],[0,3.339,.514],.043,.043,9)
    g.post('bronze',0,2.23,.476,.028,1.189,12)
    g.ball('Klamps',0,2.612,.48,.161,.392,.171,12)
    for(const h of [2.263,2.973])g.post('gold',0,h,.48,.203,.067,14)
   })
  }
  g.text('KgoldLetter','135',w*1.42,8.622,.287,1.08,.321,.113,{font:'serif',bevel:true})
  g.text('letter','KITCHEN   &   BAR',w*1.92,8.622,.287,5.541,.284,.106,{spacing:.19})
 })
}
function lobbyDepth(){
 g.group('K10_LoungeDetails',()=>{
  // An original, shallow lobby vignette, visible through the exterior glazing.
  // The room and furnishings are indicative, not an as-built interior plan.
  const w=L/8
  for(let i=0;i<8;i++){
   const center=(i+.5)*w,Z=i===4?-3.4:-2.389
   g.at(center,0,Z,0,()=>{
    for(let j=0;j<8;j++){
     const x=(j-3.5)*.914
     g.box(j%3===0?'Kvein':'walnut',x,2.261,.061,.899,4.156,.115,.72+rnd()*.26)
     g.box('brass',x+.436,2.302,.159,.035,3.979,.047)
     if(j%3===1)g.box('diffuser',x,2.789,.14,.551,2.924,.029)
    }
    g.box('Klamps',0,4.112,.256,7.052,.026,.029)
    g.box('Kterrazzo',0,.307,.18,6.914,.277,.064)
    for(let n=0;n<4;n++){
     const a=(n-1.5)*1.817
     g.box('Kbalm',a,1.399,.16,1.438,1.691,.115)
     for(let j=0;j<8;j++)g.box('Kvein',a-.59+j*.167,1.411,.247,.043,1.511,.075)
     g.box('lobbyLight',a,2.33,.213,1.492,.041,.146)
     g.box('KgoldLetter',a,2.293,.255,1.544,.027,.206)
    }
    if(i===4){
     g.box('walnut',0,.753,.544,5.623,1.119,.66)
     g.box('Kterrazzo',0,1.34,.527,5.739,.097,.816)
     for(let j=0;j<27;j++)g.box('gold',(j-13)*.201,.823,.883,.014,.83,.055)
     for(const s of [-1,0,1]){
      const x=s*2.098
      g.post('brightBronze',x,1.361,.54,.025,.392,10)
      g.post('diffuser',x,1.652,.546,.212,.302,22,1,.158)
      g.post('gold',x,1.95,.546,.164,.026,22)
     }
    }
   })
  }
  for(const side of [-1,1]){
   const x=34.11+side*3.597
   g.post('Kbalm',x,.213,.703,.285,.621,24,1,.365)
   g.torus('brightBronze',x,.83,.703,.363,.015,'y',28,6)
   g.post('earth',x,.816,.703,.338,.028,24)
   for(let j=0;j<39;j++){
    const a=j*2.399,r=.112+.265*rnd(),h=.446+1.049*rnd()
    const base=[x+.084*cos(a),.896,.703+.084*sin(a)],tip=[x+r*cos(a),h+.82,.703+r*sin(a)]
    const c=[x+r*.529*cos(a),.945+h*.648,.703+r*.529*sin(a)]
    const l=[c[0]+.051*sin(a),c[1],c[2]-.051*cos(a)],b=[c[0]-.051*sin(a),c[1],c[2]+.051*cos(a)]
    g.rod('field',base,c,.009,.006,5)
    g.tri('field',base,l,tip);g.tri('hedge',tip,b,base)
    g.tri('field',tip,l,base);g.tri('hedge',base,b,tip)
   }
  }
 })
}
function canopy(){
 g.group('K07_PorteCochere',()=>{
  const cx=34.995
  g.at(cx,0,0,0,()=>{
   g.roundBox('Kjamb',0,4.462,2.944,14.34,.542,6.24,.079,2)
   g.roundBox('Kbalm',0,4.723,2.956,14.412,.566,6.29,.065,2)
   for(const y of [4.201,4.442,4.991])g.roundBox('brightBronze',0,y,2.973,14.477,.038,6.314,.016,1)
   g.box('Klead',0,5.045,2.985,14.213,.078,6.061)
   for(let k=0;k<32;k++)g.box('steelDark',-6.921+k*.446,5.091,2.972,.039,.047,6.05)
   for(let k=0;k<65;k++){
    const x=(k-32)*.214
    g.box('walnut',x,4.168,2.914,.124,.066,5.86,.744+.25*rnd())
    if(k%4===2)for(let j=0;j<5;j++){
     const z=.507+j*1.282
     g.post('brightBronze',x,4.111,z,.116,.049,20)
     g.post('lobbyLight',x,4.104,z,.094,.019,20)
    }
   }
   for(const s of [-1,1]){
    for(const z of [.762,4.894]){
     g.post('Kterrazzo',s*6.097,.146,z,.292,4.042,36)
     for(let j=0;j<8;j++)g.torus('Kbalm',s*6.097,.356+j*.513,z,.294,.009,'y',32,5)
     for(const y of [.212,.69,3.949])g.post('bronze',s*6.097,y,z,.326,.116,32)
    }
    g.at(s*7.224,4.666,2.944,-s*PI/2,()=>g.text('letter','KOREANA  HOTEL',0,0,.012,4.633,.32,.062,{spacing:.18,bevel:true}))
    for(let j=0;j<3;j++){
     const x=4.32*s,z=2+j*1.509
     g.post('brass',x,.196,z,.207,.055,22,1,.077)
     g.post('brightBronze',x,.241,z,.044,.907,16)
     g.ball('KgoldLetter',x,1.171,z,.086,.085,.086,10)
     if(j>0)g.pipe('KportEdge',[[x,1.067,z-1.509],[x,.80,z-.754],[x,1.067,z]],.02,8,15)
    }
   }
   g.text('KgoldLetter','KOREANA   HOTEL',0,4.714,6.129,7.163,.378,.087,{spacing:.189,bevel:true})
   g.text('letter','호텔 코리아나',0,4.313,6.112,2.571,.156,.048,{spacing:.198})
  })
 })
}
function service(){
 g.group('K08_WestLobby',()=>{
  for(let i=0;i<10;i++){
   const w=L/10,x=w*(i+.5)
   for(let j=0;j<4;j++)g.box('Kterrazzo',x,1.231+j*2.28,-.187,w-.014,2.267,.287,.85+.121*rnd())
   g.box('Klead',x+w/2,4.68,-.021,.191,9.127,.367)
   if(i>1&&i<6){
    g.box('Kaegean',x,1.846,.03,5.149,3.524,.172)
    for(let j=0;j<32;j++)g.box('Ksteel',x,.239+j*.104,.135,4.942,.096,.039)
    g.box('Klead',x,3.772,.529,5.558,.111,1.443)
   }else door(g,x,.14,0,2.111,2.886,'Klead','Kspine','metalTrim')
   g.box('blackReveal',x,6.774,.038,w-.62,2.725,.14)
   for(let j=0;j<24;j++)g.box('Klead',x,5.576+j*.105,.167,w-.74,.05,.118)
   for(let j=0;j<4;j++)g.box('Ksteel',x+(j-1.5)*1.331,6.795,.231,.069,2.616,.047)
   g.box('warmLED',x,4.61,.165,1.075,.093,.11)
  }
 })
}
function parapet(){
 g.group('K09_ParapetAndPlant',()=>{
  g.at(0,roof+.091,0,0,()=>{
   for(let j=0;j<43;j++)for(let k=0;k<14;k++){
    g.box('granite',(k-6.5)*1.399,.011,.734+j*1.394,1.379,.03,1.371,.691+rnd()*.271)
   }
   const pts=[[-X,.141],[-X,L-.14],[X,L-.14],[X,.141]]
   g.path(pts,l=>{
    g.box('Ksteel',l*.5,.257,0,l,.514,.174)
    g.box('metalTrim',l*.5,.514,0,l,.061,.218)
    for(let j=0;j<l-1;j+=2.66)g.box('Klead',j,.248,.101,.059,.53,.157)
   },true)
   for(const [x,z,w,h,d]of [[-1.789,31.48,10.87,3.129,13.39],[.55,13.682,6.47,2.703,5.221],[-.782,48.231,6.729,2.282,5.546]]){
    g.box('Kcool',x,h/2,z,w,h,d)
    g.box('Klead',x,h,z,w+.135,.175,d+.13)
    g.box('Ksteel',x,h+.104,z,w,.08,d)
    for(const s of [1,-1]){
     g.at(x+s*w/2,0,z,-s*PI/2,()=>{
      g.box('blackReveal',0,h*.53,.077,d-.625,h*.61,.104)
      for(let k=0;k<16;k++)g.box('airVent',0,h*.26+k*h*.036,.142,d-.704,.047,.119)
      for(let i=0;i<6;i++)g.box('metalTrim',(i-2.5)*(d-.655)/5,h*.53,.184,.073,h*.623,.079)
     })
    }
    door(g,x+.814,.066,z+d/2+.101,1.65,2.046,'steelDark','airVent','zinc')
    ladder(g,x-w/2+.692,.033,z+d/2+.187,h+.718)
   }
   for(const [x,z,r]of [[-4.621,6.184,2.049],[1.13,6.195,2.048],[2.651,55.42,2.38],[-3.773,55.395,2.368]]){
    roofCooler(g,x,.163,z,r)
    g.pipe('steel',[[x,.962,z],[x+2.016,.94,z],[x+2.512,.715,z+.19],[x+2.73,.281,z+.671],[x+3.092,.281,z+1.972]],.104,12,19)
   }
   for(let k=0;k<7;k++)for(const s of [-1,1])g.at(s*6.61,.17,18.46+.834*k,-s*PI/2,()=>unit(g,0,0,0,true))
   for(let k=0;k<5;k++)g.at(6.81,.21,28.9+1.595*k,-PI/2,()=>unit(g,0,0,0,true))
   for(const s of [-1,1]){
    const x=7.672*s
    for(let j=0;j<3;j++){
     const u=x+.232*j
     g.rod('Ksteel',[u,.291,2.39],[u,.291,58.32],.086,.086,14)
     for(let t=0;t<16;t++)g.rod('metalTrim',[u,.291,2.93+3.649*t],[u,.291,3.02+3.649*t],.097,.097,12)
    }
    for(let j=0;j<27;j++)g.box('ash',x+.213,.154,3.16+j*2.084,1.055,.173,.137)
    guard(g,[x,44.11],[x,58.999],.041,.811,1.689)
    guard(g,[x,1.03],[x,12.66],.041,.858,1.506)
   }
   for(let i=0;i<5;i++){
    const x=-6.56+i*2.44
    g.post('Ksteel',x,3.202,29.541,.087,2.036+i*.189,12,1,.021)
    g.post('Klead',x,3.191,29.541,.263,.27,16)
   }
   g.post('steel',-5.86,.022,42.714,.093,5.553,20,1,.032)
   for(let k=0;k<3;k++){
    const a=TAU*k/3
    g.rod('steelDark',[-5.86,4.37,42.714],[-5.86+2.047*cos(a),.034,42.714+2.047*sin(a)],.013,.013,6)
   }
  })
 })
}
place(()=>{
 frame()
 for(const s of [1,-1])g.at(s*X,0,s===1?L:0,-s*PI/2,()=>{
  g.group(s===1?'K02_EastCurtain':'K03_WestCurtain',()=>curtain(L,s===1))
  if(s===1){streetLobby();canopy();lobbyDepth()}else service()
 })
 ends();parapet();board()
})
await write(g,{occlusion:{radius:2.28,passes:32,strength:.602}})
