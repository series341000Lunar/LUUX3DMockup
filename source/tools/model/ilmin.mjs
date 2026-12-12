/**
 * Ilmin Museum of Art • a new modular reconstruction.
 * Frame: X runs south along Sejong-daero, Z points out to the west.
 * Left to right the central oriel lies in the fourth of nine facade bays.
 */
import {Model,PI,TAU,cos,sin,hypot,rng,arc,dist,eachEdge,samples,mix2,lerp,clamp} from './mesh.mjs';
import {mat,styles,glazing} from './materials.mjs';
import {guard,door,ladder,unit,fan,satellite,ladderRack} from './details.mjs';
import {write} from './write.mjs';
const g=new Model('Ilmin',styles),rnd=rng(1926);
const W=37.44,D=18.38;
const profile=[4.18,4.29,4.03,4.04,4.07,4.23,3.87,4.2,4.53];
const lines=[0];for(const width of profile)lines.push(lines.at(-1)+width);
const bayX=lines[3]+profile[3]*.5;
const pier=[1,2,2,0,2,2,1,2,2];
const floors=[1.24,5.52,9.78,14.04,18.3];
const height=22.54;
mat('sandTile','#d8b78f',.83);
mat('tileRidge','#e1c49e',.79);
mat('carved','#ccaf88',.87);
mat('smokedBronze','#50433b',.42,.45);
mat('sash','#574f42',.39,.4);
mat('shadowInlay','#7c6752',.81);
mat('jamb','#b49775',.82);
mat('bracket','#937052',.59,.28);
mat('doorWood','#734f33',.49,.12);
mat('stained','#536c68',.46,.36);
glazing('antiquePane','#4c504f',.195,.44);
glazing('antiqueDark','#33393c',.2,.48);
glazing('antiqueBrass','#706252',.24,.35);
glazing('roofFrit','#a2b6b2',.34,.32);
// Rectangular wall pieces terminate at actual window reveals. Continuous UV
// across the adjoining pieces avoids visible seams in the ceramic bond.
function wall(x0,x1,y0,y1,z=0,t=1,depth=.46){
 const w=x1-x0,h=y1-y0;if(w<.0001||h<.0001)return;
 g.box('jamb',(x0+x1)/2,(y0+y1)/2,z-depth/2-.004,w,h,depth,t);
 g.panel('ilminTiles',(x0+x1)/2,(y0+y1)/2,z,w,h,t,[x0/2.16,-y1/2.16,x1/2.16,-y0/2.16])
}
function cast(x,y,z,w,h,d,material='stoneFace',t=1){
 g.box('warmStone',x,y,z-d/2-.004,w,h,d,t);
 g.panel(material,x,y,z,w,h,t,[(x-w/2)/3.6,(-y-h/2)/3.6,(x+w/2)/3.6,(-y+h/2)/3.6]);
}
function stack(x0,x1,y0,y1,z,grain=.06,deep=.022){
 // Fired tile faces on the piers, each with a recessed joint and a struck edge.
 const n=Math.max(1,Math.round((x1-x0)/grain));
 const rows=Math.max(1,Math.round((y1-y0)/.217));
 const w=(x1-x0)/n,h=(y1-y0)/rows;
 g.box('mortar',(x1+x0)/2,(y1+y0)/2,z-.09,x1-x0,y1-y0,.18);
 for(let i=0;i<n;i++){
  const x=x0+i*w;
  for(let j=0;j<rows;j++){
   const y=y0+h*j,depth=deep*(.8+rnd()*.2);
   g.box('tileRidge',x+w*.5,y+h*.5,z+depth*.48,w-.0027,h-.0035,depth,.715+.254*rnd());
   g.mark('raisedTiles')
  }
 }
}
function pilaster(x,w=1.03,variant=0){
 g.mark('pilasters');
 const cap=21.51;
 const depth=variant===1?.189:.254;
 for(const s of [-1,1]){
  g.box('brick',x+s*w*.44,10.99,depth*.25,w*.226,19.82,depth*.65);
  g.box('sill',x+s*w*.48,10.97,depth*.57,.037,19.86,.027);
  g.box('tileRidge',x+s*w*.40,10.99,depth*.62,.056,19.89,.097);
 }
 for(let i=0;i<3;i++)cast(x,.196+i*.409,depth+.045,w*1.105,.396,depth+.056);
 g.box('carved',x,11.03,depth*.455,w*.74,19.84,depth*.89);
 stack(x-w*.361,x+w*.361,1.227,20.83,depth-.034);
 g.box('brickLight',x,1.28,depth,w*.78,.104,.058);
 for(let i=0;i<3;i++){
  g.box('jamb',x,20.72+i*.137,depth*.55,w*(1.07-i*.06),.112,depth*1.27);
  g.box('brickLight',x,20.77+i*.137,depth*.68,w*(1.11-i*.065),.036,depth*1.33);
 }
 for(const s of [-1,1]){
  cast(x+s*w*.32,21.08,depth+.068,w*.19,.538,depth+.122);
  cast(x+s*w*.32,21.367,depth+.088,w*.21,.066,depth+.154);
 }
 cast(x,21.145,depth+.14,w*.378,.731,depth+.11);
 g.box('limestone',x,cap+.023,depth*.71,w*.49,.066,depth*1.684);
 for(let j=-1;j<=1;j++)g.box('carved',x+w*j*.09,21.153,depth+.157,.027,.49,.053);
}
function sash(x,y,z,w,h,ornate=true,lobby=false,alt=false){
 g.mark('windowOpenings');
 const m=lobby?'bronze':'sash';
 const sill=lobby?.074:.057;
 const b=y+h-(lobby?.53:.687);
 const glass=rnd()>.44?'antiquePane':'antiqueDark';
 const dark=.55+.43*rnd();
 // Window casing inside a 24 cm recess. Independent panes, head, stops & sill.
 g.box('void',x,y+h*.5,z-.276,w+.01,h+.012,.114);
 for(const s of [-1,1]){
  const q=x+s*(w*.5-.016);
  g.box('sill',q,y+h*.5,z-.123,.038,h,.271);
  g.box(m,q-s*.049,y+h*.5,z-.161,.094,h,.131);
  g.box('bracket',q-s*.056,y+h*.5,z-.088,.021,h,.018);
  g.box('smokedBronze',q-s*.11,y+h*.5,z-.149,.028,h-.15,.044);
 }
 g.box('sill',x,y+h-.02,z-.113,w,.052,.264);
 g.box('sill',x,y+.016,z-.111,w,.062,.277);
 const bar=(height,hh)=>g.box(m,x,height,z-.136,w-.026,hh,.097);
 bar(y+sill,.094);bar(y+h-.084,.139);bar(b,.143);
 g.box('bracket',x,b+.027,z-.065,w+.02,.061,.065);
 g.box('tileRidge',x,b+.055,z-.039,w+.015,.025,.063,.84);
 const pairs=lobby?3:2;
 const inner=w-.204,span=inner/pairs;
 for(let j=0;j<pairs;j++){
  const xp=x-inner*.5+span*(j+.5);
  g.panel(glass,xp,(y+b)/2,z-.179,span-.013,b-y-.101,dark);
  g.panel('antiqueBrass',xp,(y+h+b)/2,z-.167,span-.019,h+y-b-.119,dark*.91);
  if(j<pairs-1){
   const xx=xp+span/2;
   g.box(m,xx,y+h/2,z-.118,lobby?.077:.05,h-.17,.116);
   g.box('bracket',xx,y+h/2,z-.053,.015,h-.213,.024);
  }
 }
 const mid=y+(b-y)*.5;
 g.box(m,x,mid,z-.122,w-.2,.052,.07);
 g.box('bracket',x,mid+.026,z-.087,w-.195,.014,.016);
 if(ornate){
  g.box('brick',x,y-.075,z+.024,w+.121,.147,.158);
  g.box('sill',x,y-.136,z+.079,w+.168,.052,.116);
  g.box('brickLight',x,y-.031,z+.097,w+.153,.039,.112);
  for(let i=-1;i<=1;i++){
   const u=i*w*.346;
   g.box('carved',x+u,y+h+.049,z+.012,w*.336,.079,.094,.88+rnd()*.11)
  }
 }
 if(lobby){
  g.box('bronze',x,y+.115,z-.081,w-.089,.111,.092);
  for(const s of [-1,1])g.box('zinc',x+s*inner*.374,y+.037,z+.007,.037,.081,.115);
 }
}
function relief(x,y,w,h,z=0){
 g.box('carved',x,y,z+.014,w,h,.054);
 g.box('brickLight',x,y,z+.043,w-.075,h-.098,.047,.94);
 const n=Math.max(3,Math.floor(w/.097));
 for(let i=0;i<n;i++){
  const xx=x+((i+.5)/n-.5)*(w-.085);
  g.box('brick',xx,y,z+.077,(w-.14)/n*.43,h-.19,.031);
  g.box('tileRidge',xx+.009,y,z+.094,.021,h-.217,.016);
 }
 for(const s of [-1,1])g.box('brick',x,y+s*(h*.5-.078),z+.076,w-.131,.038,.061)
}
function grille(x,y,z,w=.52,h=.71){
 g.box('carved',x,y,z,w,h,.063);
 g.box('shadowInlay',x,y,z+.034,w-.079,h-.08,.039);
 for(let i=-1;i<=1;i++)for(let j=-2;j<=2;j++){
  const xx=x+w*.262*i,yy=y+h*.162*j;
  g.torus('brickLight',xx,yy,z+.058,w*.105,.014,'z',12,4);
  g.box('brick',xx,yy,z+.073,.022,.062,.018);
 }
}
function base(w){
 const count=Math.round(w/.977),width=w/count;
 for(let j=0;j<3;j++)for(let i=0;i<count;i++){
  const x=(i+.5)*width;
  cast(x,.196+j*.406,.072,width-.009,.399,.27,'stoneFace',.905+rnd()*.09);
 }
 g.box('warmStone',w/2,.067,.09,w,.134,.177);
 g.box('limestone',w/2,1.206,.061,w,.058,.113);
}

function strip(x,w,count,{side=false,plain=false}={}){
 const left=x-w/2,right=x+w/2;
 g.at(left,0,0,0,()=>base(w));
 if(count===0){wall(left,right,1.222,20.91);return}
 for(let j=0;j<5;j++){
  const y=floors[j],h=j?2.485:2.606,x0=j?y-1.775:1.218;
  const mull=j===0&&count===2;
  const n=mull?1:count;
  const a=plain?.89:mull?2.263:count===1?.935:.993;
  const centers=n===1?[x]:[x-.674,x+.674];
  let last=left;
  for(const center of centers){
   wall(last,center-a/2,y,y+h);
   sash(center,y,0,a,h,true,mull,side);
   last=center+a/2;
   if(j>1&&!plain)relief(center,y-.891,a*.93,1.318);
  }
  wall(last,right,y,y+h);
  const low=j===0?1.213:floors[j-1]+(j===1?2.606:2.485);
  wall(left,right,low,y);
  if(j===1&&!plain)grille(x,4.714,.056,.459,.676);
 }
 wall(left,right,floors[4]+2.485,20.99);
}
function cornice(w,h=height){
 wall(0,w,20.91,h,.019);
 const courses=[
   [20.71,.039,.058,'jamb'],[20.78,.057,.112,'brickLight'],[20.857,.069,.066,'sill'],
   [20.95,.103,.133,'brickLight'],[21.049,.047,.115,'carved'],[22.153,.056,.09,'brickLight'],
   [22.258,.108,.179,'sill'],[22.332,.054,.227,'warmStone'],[22.415,.102,.274,'stone'],[22.53,.136,.313,'limestone']
 ];
 for(const [y,s,d,m]of courses){
  if(y>h+.02)continue;
  g.box(m,w/2,y,d*.245,w+.039,s,d*1.5)
 }
 if(h<height)return;
 for(let k=0;k<Math.floor(w/.206);k++)g.box('carved',(k+.5)*.206,22.183,.092,.12,.102,.163,.81+rnd()*.17);
 for(let j=0;j<w;j+=1.06)g.box('sill',j,22.54,.173,.008,.145,.306);
}
function rose(x,y,z,r){
 g.rod('sill',[x,y,z],[x,y,z+.093],r*1.02,r*1.02,64);
 g.rod('warmStone',[x,y,z+.093],[x,y,z+.115],r,r,64);
 for(const k of [1,.84,.43,.19])g.torus(k===.84?'carved':'limestone',x,y,z+.126,r*k,.025,'z',54,8);
 for(let k=0;k<12;k++){
  const a=TAU*k/12;
  g.ball('shadowInlay',x+r*.637*cos(a),y+r*.637*sin(a),z+.134,r*.104,r*.104,.042,12);
  g.ball('tileRidge',x+r*.444*cos(a+.26),y+r*.444*sin(a+.26),z+.144,.045,.045,.046,10)
 }
 g.ball('carved',x,y,z+.139,r*.135,r*.135,.098);
}
function entrance(){
 g.group('I04_Entry_CarvedStone',()=>g.at(bayX,0,0,0,()=>{
  const w=profile[3];
  for(const side of [-1,1]){
   wall(side<0?-w/2:.99,side<0?-.99:w/2,0,4.79);
   cast(side*1.113,2.01,.115,.406,3.62,.314);
   for(let k=0;k<3;k++)g.box(k%2?'brick':'limestone',side*(.974+k*.084),2.05,.16,.082,3.29,.123-k*.018);
   g.box('sill',side*1.06,.641,.049,.412,.649,.312);
   for(let i=0;i<17;i++){
    const y=.773+.177*i;
    g.ball('carved',side*.949,y,.213,.037,.052,.021,8)
   }
   g.box('bronze',side*1.491,2.171,.093,.38,.547,.115);
   g.box('brass',side*1.491,2.171,.16,.314,.493,.033);
   for(let j=0;j<7;j++)g.box('bronze',side*1.491,2.28-j*.034,.182,.16+.074*rnd(),.012,.009);
   const xx=side*1.475;
   g.box('bronze',xx,3.276,.148,.168,.656,.19);
   for(const t of [-1,1]){
    g.post('smokedBronze',xx+.071*t,2.83,.323,.027,.859,10);
    g.box('brass',xx,3.256+t*.388,.32,.27,.067,.189)
   }
   g.box('lamp',xx,3.25,.285,.14,.698,.131);
  }
  wall(-1.01,1.01,3.53,5.29);
  cast(0,3.794,.176,2.62,.5,.275);
  for(let k=0;k<3;k++)g.box(k===1?'carved':'limestone',0,3.53+.092*k,.188,2.032+.123*k,.068,.085);
  for(let i=-6;i<=6;i++)g.box('carved',i*.163,3.901,.204,.056,.13,.05);
  for(let j=0;j<5;j++){
   const w=2.514-j*.084;
   g.box('granite',0,.068+j*.133,1.035-j*.31,w,.139,.327);
   g.box('limestone',0,.118+j*.133,1.19-j*.31,w,.04,.03);
  }
  g.box('gasket',0,2.138,-.438,2.144,2.974,.157);
  for(const side of [-1,1]){
   g.box('jamb',.927*side,2.127,-.134,.124,2.986,.659);
   g.box('doorWood',.43*side,2.143,-.295,.836,2.913,.113);
   g.box('antiqueDark',.43*side,2.12,-.225,.659,2.194,.036);
   g.box('brass',.43*side,1.016,-.205,.71,.076,.068);
   g.box('bracket',.43*side,3.196,-.205,.71,.065,.068);
   for(const yy of [1.54,2.24])g.rod('gold',[.132*side,yy,-.23],[.132*side,yy,-.122],.023,.023,12);
   g.post('gold',.132*side,1.48,-.122,.024,.82,12);
   g.box('brass',.43*side,.798,-.211,.757,.159,.029)
  }
  g.text('bronze','일 민 미 술 관',0,4.353,.037,1.85,.191,.05,{font:'serif',spacing:.13});
 }));
}
function oriel(){
 g.group('I03_Faceted_Oriel',()=>g.at(bayX,0,0,0,()=>{
  const plan=[[-1.721,0],[-.766,1.065],[.766,1.065],[1.721,0]];
  g.slab('smokedBronze',plan,4.82,.196);
  g.slab('bronze',plan.map(([x,z])=>[x*.971,z*.931]),4.726,.104);
  g.slab('darkStone',plan,5.014,.097);
  wall(-2.03,2.03,4.779,height+.316,-.004);
  g.path(plan,(w,i)=>{
   const ww=i===1?.916:.77;
   const l=(w-ww)/2;
   wall(0,l,5.11,20.87);wall(w-l,w,5.11,20.87);
   for(let j=1;j<5;j++){
    const y=floors[j];
    sash(w/2,y,.011,ww,2.485,true);
    const prev=j===1?5.106:floors[j-1]+2.485;
    wall(l,w-l,prev,y);
    if(j>1)relief(w/2,y-.885,ww+.036,1.42,.046);
   }
   wall(l,w-l,20.774,20.993);
   for(const x of [.094,w-.094]){
    g.box('jamb',x,12.986,.035,.15,15.89,.116);
    for(let k=0;k<36;k++)g.box('brickLight',x,5.312+.439*k,.081,.132,.393,.059,.87+.12*rnd());
    for(const s of [-1,1])g.box('sill',x+.061*s,12.986,.102,.019,15.89,.045)
   }
   wall(-.002,w+.002,20.833,22.918,.046);
   for(const [y,h,d]of [[20.802,.077,.137],[20.943,.165,.11],[21.061,.072,.134],[21.155,.062,.103],[22.868,.113,.111],[22.972,.135,.166]]){
    g.box('carved',w*.5,y,.038,w+.092,h,d*1.54);
    g.box('brickLight',w*.5,y+h*.38,.098,w+.084,.022,d)
   }
   if(i===1){
    rose(w/2,21.777,.087,.413);
    g.box('carved',w/2,5.203,.128,.516,.709,.124);
    for(let a=0;a<3;a++)for(let b=0;b<3;b++)g.torus('limestone',w/2+(a-1)*.132,5.187+(b-1)*.173,.195,.064,.013,'z',12,5)
   }
  });
  g.slab('warmStone',plan,22.931,.145);
 }));
}

function mainFront(){
 g.group('I01_Sejong_Facade',()=>{
  for(let i=0;i<profile.length;i++){
   if(i!==3)strip(lines[i]+profile[i]*.5,profile[i],pier[i])
  }
  cornice(W);
  for(const x of [0,W])g.box('brick',x+(x?-.04:.04),10.986,.023,.163,19.58,.109);
 });
 g.group('I02_Terracotta_Piers',()=>{
  for(let j=1;j<9;j++){
   if(j===3||j===4)continue;
   pilaster(lines[j],j===6||j===7?1.067:.859);
  }
  for(const x of [lines[3]+.133,lines[4]-.133]){
   g.box('carved',x,11.201,.031,.37,20.01,.176);
   stack(x-.127,x+.127,1.23,21.157,.134);
   cast(x,21.16,.238,.396,.608,.208);
  }
 });
 entrance();oriel();
 g.group('I05_Exhibition',()=>{
  // Vertical text is oriented in the facade plane like the real corner sign.
  const str='ilmin museum of art';
  g.wall([0,-1.25],[0,0],w=>{
   const advance=[...str].map(c=>c==='i'||c==='l'?.124:c==='m'?.388:c===' '? .154:.244);
   let y=13.24;
   for(const [i,ch]of [...str].entries()){
    const key='museum_'+i;
    if(ch!==' '){
     const before=g.partName;
     g.group(key);
     g.text('letter',ch,0,0,0,advance[i],.285,.066);
     const p=g.batch('letter');
     const pt=g.tr;
     // Rotate about local Z using the two in-plane world basis vectors.
     for(let k=0;k<p.p.length;k+=3){
      const x=(p.p[k]-pt[0])*pt[3]+(p.p[k+2]-pt[2])*pt[4],
       h=p.p[k+1]-pt[1],z=-(p.p[k]-pt[0])*pt[4]+(p.p[k+2]-pt[2])*pt[3];
      p.p[k]=pt[0]+(w-.33-h)*pt[3]-(z+.109)*pt[4];
      p.p[k+1]=pt[1]+y+x;
      p.p[k+2]=pt[2]+(w-.33-h)*pt[4]+(z+.109)*pt[3];
      const u=p.n[k]*pt[3]+p.n[k+2]*pt[4],v=p.n[k+1],d=-p.n[k]*pt[4]+p.n[k+2]*pt[3];
      p.n[k]=-v*pt[3]-d*pt[4];p.n[k+1]=u;p.n[k+2]=-v*pt[4]+d*pt[3];
     }
     p.name=before;
     g.group(before);
    }
    y+=advance[i]+.037;
   }
  });
  const x=8.34,w=7.49,b=4.28,h=16.3;
  // Stretched fabric with a subtle sag between edge fixings.
  function point(s,t){
   const slack=Math.sin(s*PI);
   return [x+w*(s-.5),b+h*t-.064*slack,.481+.058*slack*Math.sin(3*PI*t)+.018*Math.cos(s*16*PI+t*4)]
  }
  for(let i=0;i<60;i++)for(let j=0;j<44;j++){
   const a=i/60,B=(i+1)/60,c=j/44,d=(j+1)/44;
   g.quad('ILMIN_poster',point(a,c),point(B,c),point(B,d),point(a,d),[[a,1-c],[B,1-c],[B,1-d],[a,1-d]]);
  }
  for(const edge of [0,1]){
   const c=x+(edge-.5)*w;
   g.post('steelDark',c,b-.12,.46,.024,h+.35,12);
   g.rod('steel',[x-w/2-.15,b+h*edge,.484],[x+w/2+.15,b+h*edge,.484],.055,.055,12);
   for(let k=0;k<22;k++){
    g.torus('steelDark',c+(edge?-.053:.053),b+.22+k*.753,.515,.031,.009,'z',12,4);
    g.rod('steelDark',[c,b+.22+k*.753,.46],[c,b+.22+k*.753,.089],.011,.011,6);
   }
  }
 })
}
function otherFacades(){
 g.group('I06_Jongno_North',()=>{
  g.at(0,0,-D,PI/2,()=>{
   const sizes=[4.21,3.39,3.91,3.63,3.24];
   let cur=0;
   for(const [i,w]of sizes.entries()){
    strip(cur+w*.5,w,[2,1,2,2,1][i],{side:true,plain:i<2});
    if(i>0)pilaster(cur,.797,1);
    cur+=w
   }
   cornice(D);
   // Separate lower cafe doorway on the north face
   door(g,2.6,.115,.117,2.38,3.151,'bronze','antiqueDark','brass');
   g.box('carved',2.6,3.611,.196,3.05,.358,.532);
   g.text('letter','café imA',2.6,3.604,.477,2.04,.204,.053);
   g.box('granite',2.6,.068,.42,2.8,.136,1.017);
  });
 });
 g.group('I07_EastAndSouth',()=>{
  g.at(W,0,0,-PI/2,()=>{
   let x=0;
   for(const [i,w] of [3.7,3.36,3.64,3.88,3.8].entries()){
    strip(x+w/2,w,i<3?2:1,{side:true,plain:true});
    if(i>0)g.box('brick',x,11.2,.096,.632,20,.195);
    x+=w;
   }
   cornice(D)
  });
  g.at(W,0,-D,PI,()=>{
   for(let i=0;i<10;i++){
    strip((i+.5)*W/10,W/10,i%4===3?0:2,{plain:true});
   }
   cornice(W);
   for(let j=0;j<3;j++){
    const dx=9.47+j*10.41;
    g.post('zinc',dx,.18,.106,.084,22.59,12);
    for(let k=0;k<12;k++)g.box('steelDark',dx,k*1.87+.44,.086,.184,.057,.192)
   }
   door(g,13.1,.164,.096,2.05,2.614,'steelDark');
  });
  for(const y of [0,4.571,8.829,13.091,17.353,21.672]){
   g.box('warmStone',W*.5,y+.093,-D*.5,W-.032,.186,D-.033);
  }
  g.box('shade',W*.5,11,-D*.5,W-1.56,21.49,D-1.6);
 });
}

function annex(){
 g.group('I08_Presseum_Link',()=>{
  // South glass addition. The bowed steel facade connects to the museum floors.
  const pts=samples(16,t=>[W+.1+5.74*Math.sin(t*PI/2),-2.4-11.84*t]);
  pts.push([W+5.84,-D+.56],[W,-D+.56]);
  g.path(pts,(w,i)=>{
   const n=Math.max(1,Math.round(w/1.33));
   for(let k=0;k<n;k++){
    const a=k*w/n,len=w/n;
    for(let j=0;j<5;j++){
     const y=[.09,5.48,9.63,13.52,17.38][j],top=[5.48,9.63,13.52,17.38,21.838][j];
     g.panel(j===4?'foggy':'glassClear',a+len*.5,(y+top)/2,0,len-.029,top-y-.041,.87+rnd()*.12);
     g.box('zinc',a+len/2,y,-.02,len+.015,.129,.174);
     g.box('alu',a+len/2,y+.154,.013,len+.012,.084,.113);
     if(j===0||j===4)g.box('zinc',a+len/2,(y+top)/2,-.022,len,.048,.102);
     for(const dy of [.29,top-y-.22])g.rod('steel',[a,y+dy,-.27],[a,y+dy,.044],.034,.034,8);
    }
    g.box('steel',a,11,-.175,.059,21.92,.341);
    g.box('mirror',a,11,.015,.046,21.92,.046);
    if(i%4===0)g.post('alu',a,.14,-.58,.169,21.61,16);
   }
  });
  const plan=[[W,-2.3],...pts];
  for(const y of [0,5.449,9.607,13.494,17.327,21.74]){
   g.slab('steel',plan,y,.209,1,y>20?'roof':'concrete',4);
  }
  for(let j=0;j<4;j++){
   const y=[.12,5.6,9.77,13.69][j];
   const h=[5.47,4.17,3.91,3.878][j];
   g.box('concrete',W+1.57,y+h/2,-14.21,2.67,h,4.6);
   for(let i=0;i<22;i++){
    const z=-8.1-i*.276;
    g.box('warmStone',W+2.09,y+(i+1)*h/22,z,1.53,.144,.331);
    if(i%3===0)g.post('steel',W+2.751,y+(i+1)*h/22,z,.019,1,8);
   }
   g.beam('zinc',[W+2.75,y+1.12,-8.03],[W+2.75,y+1+h,-13.97],.052,.068);
  }
  g.path(pts,w=>g.box('alu',w/2,17.329,.157,w+.021,.281,.362));
  g.wall(pts[1],pts[5],w=>{
   g.box('steelDark',w*.57,16.867,.33,w*1.24,.9,.18);
   g.text('letter','신문박물관 PRESSEUM',w*.57,16.867,.442,w*1.14,.41,.053);
  });
  g.wall(pts[5],pts[9],w=>door(g,w/2,.16,.21,2.42,3.15,'steelDark','greyGlass'));
  g.wall(pts[8],pts[14],w=>{
   g.text('steelDark','일민미술관',w*.5,21.222,.38,w*.79,.956,.208);
   g.text('letter','일민미술관',w*.5,21.222,.6,w*.79,.956,.061);
  })
 })
}
function plant(){
 g.group('I09_Terrace',()=>{
  g.box('roof',W/2,21.849,-D/2,W-.14,.102,D-.21);
  const poly=[[0,0],[W,0],[W,-D],[0,-D]];
  g.path(poly,(w,i)=>{
   g.box('gRock',w*.5,22.076,-.143,w,.56,.265);
   g.box('warmStone',w*.5,22.47,-.13,w,.175,.33);
   if(i===0)guard(g,[.87,-.316],[W-.88,-.316],22.42,.81,1.32,'steel');
  },true);
  const wallW=W-1.29;
  g.box('void',wallW/2+.416,23.834,-10.3,wallW,3.96,11.69);
  g.at(.316,0,-4.18,0,()=>{
   for(let i=0;i<32;i++){
    const w=wallW/32,x=w*(i+.5);
    g.box('roofFrit',x,23.916,0,w-.018,3.962,.166,.86+.14*rnd());
    g.box('zinc',x-w/2,23.971,.1,.039,4.1,.116);
   }
   for(let j=0;j<4;j++)g.box('alu',wallW*.5,22.02+j*1.226,.082,wallW,.067,.116);
   g.box('steel',wallW/2,25.89,.051,wallW+.41,.212,.689);
   g.box('pearl',wallW/2,26.032,.123,wallW+.569,.129,.884);
   g.box('steel',27.87,24.76,.341,14.09,.116,.807);
   g.box('alu',27.87,24.705,.712,14.123,.099,.086);
  });
  g.at(0,0,-D,PI/2,()=>{
   wall(0,D-4.18,22.53,25.838);
   for(const x of [3.13,6.88,10.31]){
    g.box('shadowInlay',x,24.047,.034,1.34,.775,.104);
    g.panel('antiqueDark',x,24.047,.102,1.19,.641);
    for(let i=-2;i<=2;i++)g.box('bronze',x+i*.213,24.003,.122,.038,.677,.055)
   }
  });
  g.box('brick',W/2,24.213,-D+.11,W,3.565,.225);
  g.box('zinc',W-.37,24,-10.91,.659,3.815,13.52);
  g.box('roof',W/2,25.917,-11.221,W,.255,D-4.127);
  for(let k=0;k<6;k++)g.box('zinc',W*.5,26.058,-6.1-k*2.18,W,.04,.054);
  for(let i=0;i<8;i++)unit(g,6.562+i*1.104,21.95,-2.14,false,true);
  for(let j=0;j<3;j++){
   const x=4.85+1.31*j;
   g.box('pearl',x,22.77,-2.89,1.22,1.64,.86);
   g.box('steel',x,23.64,-2.89,1.237,.108,.875);
   g.post('coal',x,23.688,-2.89,.45,.056,32);
   for(let l=-5;l<=5;l++)g.box('zinc',x+l*.071,23.778,-2.89,.037,.053,.649)
  }
  for(let j=0;j<6;j++){
   unit(g,3.6+j*2.01,26.07,-15.09,true,false)
  }
  for(const i of [0,1,2])g.pipe('steel',[[2.6,22.21,-2.78],[2.6,22.14,-1.34+i*.19],[19,22.14,-1.34+i*.19],[19.13,22.51,-3.63],[19,23.88,-4.23]],.058,8,22);
  ladder(g,16.1,21.96,-3.66,4.3);
  satellite(g,31.67,26.05,-8.83,1.53,1.02);
  satellite(g,35.14,26.05,-10.15,1.217,.83);
  for(let k=0;k<5;k++){
   const x=1.677+k*8.49;
   g.post('zinc',x,22.32,-.993,.062,1.69,10);
   g.box('steel',x,23.976,-.88,.53,.28,.35);
   g.box('lamp',x,23.926,-.687,.44,.186,.092);
  }
  guard(g,[.35,-17.91],[W-.4,-17.91],26.051,.86);
 });
}
function screen(){
 const height=9.94,Y=26.76,r=1.362,front=23.09,end=7.56;
 const x0=4.02,z0=-4.44;
 g.at(x0,Y,z0,0,()=>{
  const pts=samples(24,t=>[0,lerp(-end,-r,t)]),uv=samples(24,t=>768*t/3720);
  for(let i=1;i<=64;i++){
   const a=PI-i*PI/128;
   pts.push([r+r*cos(a),-r+r*sin(a)]);
   uv.push((768+264*i/64)/3720)
  }
  for(let i=1;i<=84;i++){
   pts.push([lerp(r,front,i/84),0]);uv.push((1032+2688*i/84)/3720);
  }
  g.group('I10_LED_3720x1152',()=>g.band('ILMIN_LED',pts,0,height,{us:uv,rows:36}));
  g.group('I11_LED_Structure',()=>{
   const plane=[[front,-end],...pts];
   g.slab('coal',plane,-.39,.379,1,'steelDark',3);
   g.slab('coal',plane,height+.01,.193,1,'roof',4.32);
   g.box('zinc',front/2,height*.5,-end,front,height,.157);
   g.box('steelDark',front-.08,height*.5,-end*.5,.142,height,end);
   // The rear shroud follows the inside of the corner. Square support sheets
   // would intersect the LED in the middle of its 90-degree bend.
   g.box('steelDark',(front+r)/2,height*.5,-.195,front-r,height,.177);
   g.box('coal',.204,height*.5,-(end+r)*.5,.134,height,end-r);
   g.band('coal',arc(r,-r,r-.18,PI/2,PI,64),0,height);
   for(let i=0;i<60;i++){
    g.box('steelDark',(.5+i)*front/60,height*.5,-end-.092,.058,height,.062);
   }
   for(let j=0;j<=10;j++){
    const x=front*j/10;
    for(const zz of [-.431,-end+.38])g.box('steelDark',x,-.341,zz,.194,.815,.233);
    g.box('airVent',x,height+.21,-end/2,.053,.031,end-.049)
   }
   g.box('tvFrame',front,height*.5,-.004,.106,height,.101);
   g.box('tvFrame',0,height*.5,-end,.074,height,.153);
   g.at(front,0,-end,PI,()=>ladderRack(g,.14,.015,.141,front-.28,height,.194));
   for(let j=0;j<8;j++){
    g.box('steelDark',front+.007,.662+j*1.219,-end*.5,.054,.146,end);
   }
   ladder(g,front-.83,-.51,-end-.47,height+1.034);
   for(let i=0;i<3;i++){
    const x=front-2.41-i*.45;
    g.post('zinc',x,-.58,-end-.24,.064,height+.754,12)
   }
  });
 });
 g.counts.led={front,side:end,height,pixels:[3720,1152],segments:[768,264,2688],cornerRadius:r,bottom:Y+.16}
}
g.at(-26.87,.16,-58.79,PI/2,()=>{
 mainFront();otherFacades();annex();plant();screen()
});
g.counts.storeys=6;
g.counts.bays=9;
g.counts.facadeMetres=W;
await write(g,{occlusion:{radius:2.07,passes:42}});



