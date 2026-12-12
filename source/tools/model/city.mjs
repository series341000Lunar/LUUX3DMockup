/** OSM metric footprints plus purpose-built facade families for the surrounding blocks. */
import {readFileSync} from 'node:fs';
import {Model,PI,TAU,cos,sin,hypot,abs,max,min,sqrt,rng,arc,dist,eachEdge,samples,mix2,lerp,area,clamp} from './mesh.mjs';
import {mat,styles,glazing,ink} from './materials.mjs';
import {unit,guard,ladder,roofCooler,door} from './details.mjs';
import {write} from './write.mjs';
const g=new Model('City',styles);
const data=JSON.parse(readFileSync('data/district.json','utf8'));
const random=rng(593);
mat('postWhite','#e6e6e1',.57,.18);
mat('postWhite2','#c1ccce',.43,.31);
mat('postBlue','#263f58',.29,.42);
glazing('postGlass','#294760',.177,.53);
mat('kyoboBronze','#986950',.59,.31);
mat('copper','#b5805a',.51,.25);
mat('cherry','#44343a',.39,.43);
mat('truffle','#73584d',.41,.17);
glazing('kyoboGlass','#415d79',.15,.55);
glazing('blueGlass','#5c7b93',.17,.59);
glazing('inkGlass','#253646',.16,.47);
glazing('aquaGlass','#6c959a',.14,.58);
glazing('tinGlass','#677b84',.22,.46);
glazing('rustGlass','#595f66',.185,.43);
glazing('sfcGlass','#374355',.185,.4);
mat('towerLavender','#837c7e',.68,.08);
mat('sfcPanel','#caba9f',.76,.09);
mat('sfcSill','#a18c73',.73,.15);
mat('creamStone','#ded5c4',.83);
mat('postBeige','#b8a593',.87);
mat('bevel','#918e88',.8,.13);
mat('mossGlass','#546c68',.26,.39);
mat('oldCream','#cabfb1',.88);
mat('slab','#bbbab1',.79);
mat('acoustic','#413e39',.69);
mat('terra','#9c7860',.83);
mat('brickOffice','#936e5d',.86);
mat('plaster','#d8d8cf',.83);
mat('charcoal','#424952',.72,.16);
mat('blackTower','#292e32',.49,.43);
mat('skMetal','#778b8f',.41,.36);
mat('hyundaiBlue','#394857',.32,.29);
mat('redStone','#8f7063',.87);
mat('agedBronze','#45524b',.74,.34);
mat('sand','#c5ac8d',.81);
mat('rubyShade','#8f3d2f',.65);
mat('jade','#21564e',.64);
mat('danchung','#508779',.61);
mat('traditionalRoof','#434c53',.7,.1);
mat('turquoise','#59aba6',.45,.2);
mat('greyTile','#909596',.67,.21);
mat('caramel','#c0a683',.64);
mat('deepGreen','#334640',.54,.25);
mat('neon','#ff7339',.6,0,{emissive:'#f6601f',light:.34});
const tags=['KYOBOLIFE','POST','SFC','SK','SQUARE','SEOUL','B1','CAFE'];
const genericPalettes=[
 ['stone','zinc','greyGlass'],['terra','warmStone','bay'],['slab','charcoal','sea'],['postBeige','slab','inkGlass'],['redStone','bronze','rustGlass'],
 ['creamStone','granite','greyGlass'],['bevel','steelDark','storm'],['plaster','concrete','teal'],['brickOffice','truffle','antique'],['ash','steel','blueGlass']
];
const palettes={
 post:['postWhite','postWhite2','postGlass'],kyobo:['kyoboBronze','cherry','kyoboGlass'],sk:['skMetal','charcoal','aquaGlass'],
 insurance:['postWhite2','zinc','storm'],premier:['creamStone','cherry','rustGlass'],sfc:['sfcPanel','sfcSill','sfcGlass'],
 arch:['postBeige','bronze','inkGlass'],cheonggye11:['postBeige','truffle','greyGlass'],dtower:['charcoal','blackTower','tinGlass'],
 hyundai:['postWhite2','steel','aquaGlass'],apart:['bevel','steel','blueGlass'],press:['plaster','tan','storm'],
 koreana:['oldCream','bevel','greyGlass'],gwanghwamun:['ash','steelDark','blueGlass'],sekwang:['postBeige','truffle','greyGlass'],
 pressWest:['warmStone','bronze','greyGlass'],council:['plaster','sill','greyGlass'],info:['slab','concrete','sea'],
 police:['slab','postWhite2','greyGlass'],narrow:['postBeige','warmStone','greyGlass'],stone:['concrete','stone','bay']
};
glazing('antique','#495859',.21,.45); mat('tan','#a29a88',.66);
const r=(min=.62,max=.96)=>lerp(min,max,random());
function rect(corners){
 const a=corners.reduce(([X,Z],[x,z])=>[X+x/corners.length,Z+z/corners.length],[0,0]);return a;
}
function inPoly(pt,p){
 let inside=false;
 eachEdge(p,([x,z],[X,Z])=>{
  if((z>pt[1])!==(Z>pt[1])&&pt[0]<(X-x)*(pt[1]-z)/(Z-z)+x)inside=!inside
 },true);return inside;
}
function wallPlate(name,path,low,high,material,top='roof'){
 if(path.length<3||high<=low)return;
 g.slab(material,path,low,high-low,.93,top,5.6);
 g.path(path,(l,i)=>{
  g.box('zinc',l*.5,high+.051,0,l+.056,.114,.283);
  g.box(material,l*.5,high+.281,.002,l+.019,.419,.228);
  g.box('steel',l*.5,high+.515,.01,l+.056,.067,.275)
 },true);
}
function sign(text,x,y,z,w,h,background='ash',front='letter'){
 g.box(background,x,y,z,w+.79,h+.621,.13);
 g.text(front,text,x,y,z+.086,w,h,.114,{spacing:.119});
}
function shop(w,h,trim,glass,sub=true,signage=false){
 const n=Math.max(1,Math.round(w/2.31)),s=w/n;
 for(let i=0;i<n;i++){
  g.panel(glass,s*(i+.5),h*.5,.027,s-.077,h-.16,r(.57,.827));
  g.box(trim,s*i,h*.5,.101,.112,h-.05,.29);
  if(i%3===0&&h>3.42)g.box(trim,s*i,h*.46,.163,.254,h*.9,.436);
 }
 g.box(trim,w*.5,h*.781,.152,w,.117,.23);
 g.box('granite',w*.5,.222,.109,w,.344,.303);
 if(sub&&w>6.61){
  const width=Math.min(7.1,w*.58);
  g.box('coal',w*.5,Math.min(4.12,h-.25),1.021,width+.22,.333,2.33);
  g.box('alu',w*.5,Math.min(4.12,h-.25)+.13,1.06,width+.25,.126,2.39);
  const hh=Math.min(3.126,h*.727);
  door(g,w*.5,.184,.373,Math.min(w*.44,3.736),hh,trim,glass);
  if(signage&&w<32){
   const t=tags[Math.floor(random()*tags.length)];
   sign(t,w*.5,Math.min(4.12,h-.25),2.232,2.65,.267,'charcoal');
  }
 }
}
function boxGrid(w,y,h,n,levels,trim,glass,extra={}){
 if(n<1||levels<1||w<.22)return;
 const sw=w/n,sh=h/levels;
 const size=extra.size||.093;
 for(let j=0;j<levels;j++){
  for(let i=0;i<n;i++){
   const x=(i+.5)*sw,tone=r(.54,.96),base=y+j*sh;
   g.panel(glass,x,base+sh*.5,.039,sw-.042,sh-.061,tone);
   if(extra.spandrel)g.panel(extra.spandrel,x,base+.544,.048,sw-.093,.916,.81+.179*random());
   if(extra.division)g.box(trim,x,base+sh*.64,.059,sw,.045,.051);
  }
  g.box(trim,w*.5,y+sh*j,.087,w,.13,.176);
 }
 for(let i=0;i<=n;i++)g.box(trim,i*sw,y+h*.5,.082,size,h,.233);
}
function bands(w,h,F,y0,paint,material,glass,type,n){
 const step=(h-y0)/F,sw=w/n;
 for(let j=0;j<F;j++){
  const bottom=y0+j*step;
  const sp=type==='kyobo'?.49:type==='post'?.477:.367,band=step*sp;
  g.box(paint,w*.5,bottom+band*.5,.066,w,band,.12,r(.879,.99));
  g.box(material,w*.5,bottom+band,.084,w,.086,.207);
  for(let i=0;i<n;i++){
   const x=sw*(i+.5);
   g.panel(glass,x,bottom+(step+band)*.5,.039,sw-.017,step-band-.032,r(.57,.94));
   g.box(material,i*sw,bottom+(step+band)*.5,.074,.049,step-band,.134);
   if(type==='kyobo'||type==='post'){
    g.box(type==='kyobo'?'truffle':'postWhite2',i*sw,bottom+band*.5,.13,.018,band,.018);
    if(i%3===1&&j%4===(i%4))g.panel('greyGlass',x,bottom+band+.397,.046,sw-.119,.676,r(.44,.81));
   }
  }
  if(type==='post'||type==='kyobo'){
   g.box('steelDark',w*.5,bottom+band+.71,.083,w,.043,.096);
   g.box(material,w*.5,bottom+.047,.116,w,.05,.058);
  }
  if(type==='post')g.box('postWhite2',w*.5,bottom+band*.5,.138,w,.027,.02);
 }
}
function punched(w,y,h,nF,paint,trim,glass,pitch=2.44,columns=false){
 const n=max(1,Math.round(w/pitch)),s=w/n,step=h/nF;
 if(w<.9)return;
 for(let j=0;j<nF;j++){
  const base=y+j*step,hh=step*(columns?.676:.595);
  const sill=base+step*.247;
  g.box(paint,w/2,base+step*.124,.117,w,step*.249,.26,r(.855,.97));
  g.box(paint,w/2,(sill+hh+base+step)/2,.111,w,step-(sill+hh-base)+.025,.263);
  for(let i=0;i<n;i++){
   const x=(i+.5)*s,span=s*(columns?.623:.533);
   g.panel(glass,x,sill+hh*.5,.047,span+.051,hh+.018,r(.5,.956));
   if(j%3===1&&i%2)g.panel('tinGlass',x,sill+hh*.828,.058,span-.072,hh*.344,.488);
   if(n<12||columns)g.box(trim,x,sill+hh*.51,.073,.041,hh,.073);
   g.box(trim,x,sill-.016,.211,span+.044,.074,.152);
  }
 }
 for(let i=0;i<=n;i++){
  const edge=!i||i===n,span=s*(columns?.378:.468);
  g.box(paint,i*s+(edge?(i===0?1:-1)*span*.25:0),y+h*.5,.118,span*(edge?.5:1),h,.284,r(.846,.992));
  if(columns&&i&&i<n&&i%3===0)g.box(paint,i*s,y+h*.5,.258,span*.865,h,.27);
 }
}

function archBay(s,y,end,F,paint,frame,glass){
 const radius=s*.38,centre=end-radius-.74,hh=centre-y;
 g.box(frame,s/2,(y+centre)/2,.053,2*radius+.05,hh,.074);
 for(let j=0;j<F;j++){
  const step=hh/F;
  g.panel(glass,s/2,y+(j+.68)*step,.119,2*radius-.083,step*.514,r(.638,1));
  g.box('steelDark',s/2,y+(j+.56)*step,.158,2*radius,.086,.071);
  g.box('bronze',s/2,y+(j+.958)*step,.146,2*radius,.081,.072);
 }
 g.box('zinc',s*.5,y+hh*.5,.166,.081,hh,.11);
 for(const side of [-1,1]){
  g.box(paint,s*.5+side*s*.44,(y+end)*.5,.27,s*.245,end-y,.58,r(.83,1));
  g.box('creme',s*.5+side*s*.365,(y+end)*.5,.46,.075,end-y,.36)
 }
 const at=(a,depth,R=radius)=>[s*.5+Math.cos(a)*R,centre+Math.sin(a)*R,depth];
 for(let j=0;j<20;j++){
  const a=j*PI/20,b=(j+1)*PI/20;
  g.tri(frame,[s/2,centre,.09],at(a,.09),at(b,.09));
  g.quad('bevel',at(a,.09),at(b,.09),at(b,.41),at(a,.41));
  g.quad(paint,at(a,.42),[s*.5+radius*cos(a),end,.42],[s*.5+radius*cos(b),end,.42],at(b,.42),null,r(.877,.988));
  g.quad('sfcSill',at(a,.445),at(a,.446,radius+.09),at(b,.446,radius+.09),at(b,.445));
 }
}
mat('creme','#f1e9da',.81);
function facade(b,w,index,nz,nx,low,height,levels,paint,trim,glass){
 const type=b.kind,signWall=nz>.8,wide=w>18;
 if(w<.63||height<2.05)return;
 const fh=levels===1?min(height,4.71):Math.min(height/levels*1.315,6.4);
 const y=low+(low>1?0:fh),f=Math.max(1,levels-(low>1?0:1)),h=height-y;
 const n=max(1,Math.round(w/1.69));
 if(low<1)shop(w,fh,trim,glass,w>10.5&&type!=='pavilion'&&(index%3!==2),b.range<167&&type==='infill');
 if(h<1.2||levels===1)return;
 if(type==='post'){
  bands(w,height-4.64,f-1,y,paint,trim,glass,type,n);
  const crown=height-4.67;
  g.box('postBlue',w/2,height-2.336,.07,w,4.67,.208);
  for(let i=0;i<n;i++)g.box('steelDark',(i+.5)*w/n,height-2.284,.215,.082,4.43,.116);
  if(wide){
   const count=signWall||nz<-.77?7:8;
   for(let j=0;j<=count;j++){
    const x=w*(.216+j*.568/count);
    g.box('postWhite',x,y+h*.527,.32,.557,h*.939,.386);
    g.box('postWhite2',x+.31,y+h*.527,.292,.079,h*.938,.42);
   }
   if(signWall||nz<-.76){
    g.text('letter','광화문우체국',w*.531,height-2.249,.489,w*.43,1.954,.123,{spacing:1.06});
    g.box('postWhite',w*.254,height-2.23,.55,3.184,3.067,.143);
    g.text('red','P',w*.254,height-2.23,.671,1.97,1.97,.217)
   }
  }
  g.box('postWhite',w*.5,height-.149,.155,w,.271,.301)
 }else if(type==='kyobo'){
  if(abs(nz)>.76&&wide){
   boxGrid(w,y,h-2.91,n,f,trim,glass,{division:true,size:.096});
   const middle=w*.56;
   for(const k of [-1,1]){
    g.box('cherry',middle+k*w*.091,y+h*.5,.38,.63,h,.796);
    g.box('cherry',w*.5+k*w*.49,y+h*.5,.155,.79,h,.79)
   }
   for(let j=0;j<f*5;j++)g.box('zinc',middle,y+j*(h-3.18)/(f*5),.585,w*.163,.141,.333);
   g.box('cherry',w/2,height-1.612,.302,w,3.266,.709);
   g.text('letter','KYOBO',5.31,height-1.64,.768,7.05,1.359,.209);
   g.ball('turquoise',6.4,height-.474,.823,.8,.386,.146);
  }else{
   bands(w,height-3.39,f,y,paint,trim,glass,type,max(1,Math.round(w/2.03)));
   g.box('kyoboBronze',w/2,height-1.718,.101,w,3.438,.22);
   if(wide&&nx<-.76&&w>25){
    g.text('letter','교보생명',w-5.9,height-1.717,.253,8.59,1.473,.21);
   }
  }
 }else if(type==='sfc'||type==='press'||type==='sekwang'||type==='council'){
  const crown=type==='sfc'?3.57:1.64;
  punched(w,y,h-crown,f,paint,trim,glass,type==='sfc'?3.278:2.41,true);
  g.box(paint,w*.5,height-crown/2,.196,w,crown,.454);
  if(type==='sfc'&&w>25){
   for(let i=0;i<Math.round(w/6.51);i++){
    const x=(i+.5)*w/Math.round(w/6.51);
    g.box('sfcSill',x,height-1.86,.437,5.4,1.944,.086);
    g.box('sfcPanel',x,height-1.793,.489,5.126,1.64,.072);
   }
   if(nz<-.78||w>27){
    sign('SEOUL FINANCE CENTER',w*.52,height-2.22,.92,min(w*.78,30.87),1.474,'charcoal')
   }
  }
  if(type==='press'&&w>25&&nz<-.78)sign('한국프레스센터',w*.5,height-.79,.68,12.16,1.27,'charcoal');
  if(type==='council'&&w>20&&nx>.72)g.text('bronze','서울특별시의회',w*.5,height-1,.68,11.32,.968,.082)
 }else if(type==='premier'||type==='arch'){
  const count=Math.max(1,Math.round(w/4.25));
  if(w>3.92)for(let k=0;k<count;k++)g.at(w*k/count,0,0,0,()=>archBay(w/count,y,height-.62,f,paint,trim,glass));
  else g.box(paint,w/2,y+h*.5,.042,w,h,.226);
  g.box(paint,w/2,height-.493,.166,w+.271,.632,.707);
  if(wide&&type==='premier'&&nz<-.81)sign('Premier Place',w*.56,height-.7,.677,9.818,1.245,'truffle')
 }else if(type==='cheonggye11'||type==='narrow'){
  punched(w,y,h-5.69,f-1,paint,trim,glass,2.13,true);
  if(w>2.45)boxGrid(w,height-5.7,5.61,n,1,trim,'rustGlass',{size:.14});
  for(let i=0;i<=w-3;i+=6.48)g.box(paint,i,height-2.81,.129,.513,5.811,.435);
  g.box('postBeige',w/2,height-.408,.138,w+.32,.836,.491);
  if(nz>.8&&wide)sign('청계 11',w*.4,height-6.49,.47,5.54,.916,'bronze')
 }else if(type==='koreana'||type==='hyundai'||type==='insurance'){
  punched(w,y,h-.893,f,paint,trim,glass,type==='insurance'?2.05:2.836,true);
  if(type==='insurance'&&nz<-.81&&w>16)sign('한국무역보험공사',w*.5,height-2.86,.614,12.44,1.21,'ash');
  if(type==='koreana'&&w>9&&nz<-.77)g.text('red','KOREANA',w*.5,height-2.532,.611,w*.74,1.36,.171);
  if(type==='hyundai'&&w>24)sign('현대해상',w*.5,height-2.86,.62,7.95,1.268,'hyundaiBlue')
 }else if(type==='sk'||type==='dtower'||type==='gwanghwamun'||type==='apart'){
  boxGrid(w,y,h,n,f,trim,glass,{spandrel:type==='sk'?'skMetal':'ash',size:type==='dtower'?.173:.093});
  for(let i=0;i<=n;i+=type==='dtower'?2:4)g.box(paint,w*i/n,y+h*.5,.225,.143,h,.31);
  if(type==='sk'&&nz>.7&&wide)sign('SK',w*.73,height-4.49,.624,4.411,3.27,'steelDark','neon');
  if(type==='gwanghwamun'&&nx>.85&&wide){
   g.box('ash',w/2,height-2.11,.186,w,4.66,.51);
   g.text('letter','동 화 면 세 점',w*.5,height-2.11,.51,17.23,1.411,.128)
  }
 }else if((b.id%4===0||levels<=4)&&w>1.51){
  punched(w,y,h-.6,f,paint,trim,glass,2.32,b.id%2===1);
  if(w>7&&b.id%3===2){
   g.box(b.id%2?'rubyShade':'deepGreen',w*.5,fh-.267,.491,w*.851,.395,1.084);
   g.box('warmStone',w*.5,fh-.52,.982,w*.852,.144,.066)
  }
 }else if(b.id%4===1){
  boxGrid(w,y,h,n,f,trim,glass,{spandrel:paint});
 }else{
  bands(w,height,f,y,paint,trim,glass,type,n)
 }
}

function rooftop(b,p,h){
 const [cx,cz]=rect(p);
 const bb=[Math.min(...p.map(a=>a[0])),Math.min(...p.map(a=>a[1])),Math.max(...p.map(a=>a[0])),Math.max(...p.map(a=>a[1]))];
 const W=bb[2]-bb[0],D=bb[3]-bb[1];
 if(W<5||D<4.3||!inPoly([cx,cz],p)||h<4)return;
 const rw=min(18.77,W*.33),rd=min(11.6,D*.31),rh=h>40?3.18:1.697;
 const contains=(x,z,w,d)=>[-1,1].every(a=>[-1,1].every(c=>inPoly([x+a*w*.5,z+c*d*.5],p)));
 if(contains(cx,cz,rw+.34,rd+.34)){
  g.box('bevel',cx,h+rh/2,cz,rw,rh,rd);
  g.box('steel',cx,h+rh+.071,cz,rw+.243,.151,rd+.243);
  for(const s of [-1,1]){
   g.box('charcoal',cx,h+rh*.532,cz+s*rd*.5,rw*.629,rh*.5,.129);
   for(let j=0;j<6;j++)g.box('zinc',cx,h+rh*(.314+j*.0693),cz+s*(rd*.5+.08),rw*.65,.044,.105);
  }
  if(h>25){
   g.post('zinc',cx+.6,h+rh,cz,.051,3.52,10);
   for(let j=0;j<3;j++)g.box('steel',cx+.6,h+rh+2.8-j*.277,cz,1.212-j*.173,.048,.068);
   g.ball('redLight',cx+.6,h+rh+3.572,cz,.091,.107,.091,8)
  }
 }
 if(h>15){
  const placements=[];
  for(let i=0;i<64;i++){
   const x=bb[0]+random()*W,z=bb[1]+random()*D,u=h>50?3.66:2.13;
   if((abs(x-cx)<(rw+u)/2+1.35&&abs(z-cz)<(rd+u)/2+1.71)||!contains(x,z,u+.78,u+.84))continue;
   if(placements.some(([X,Z])=>hypot(x-X,z-Z)<u*1.66))continue;
   placements.push([x,z]);
   g.box('zinc',x,h+.45,z,u,.906,u*.812);
   g.box('alu',x,h+.92,z,u+.119,.185,u*.94);
   for(const s of [-1,1]){
    g.post('charcoal',x+s*u*.243,h+1.036,z,u*.204,.089,16);
    g.torus('steelDark',x+s*u*.243,h+1.132,z,u*.146,.027,'y',16,5);
    for(let j=-1;j<=1;j++)g.box('zinc',x+s*u*.243+j*u*.093,h+1.142,z,.044,.033,u*.312);
   }
   if(placements.length>4||placements.length>W*D/167)break;
  }
 }
 if(b.kind==='post'){
  for(const [x,z]of [[10,-31],[34,-48]]){
   g.post('zinc',x,h,z,.134,5.8,12);
   for(let j=0;j<4;j++){
    const a=j*PI/2;
    g.at(x,h,z,a,()=>{
     g.box('alu',0,4.12,1.162,.432,1.774,.237);
     g.box('zinc',0,4.157,.512,.116,.135,1.23);
     g.beam('steel',[0,0,1.541],[0,4,0],.076,.076);
    })
   }
  }
  g.box('postWhite',21,h+.534,-20,29.3,1.24,1.35);
  guard(g,[-5.6,-18.23],[38.64,-18.23],h,.89);
 }
 if(b.kind==='sfc'){
  g.box('sfcSill',44,h+1.32,118,45,2.63,17);
  g.box('sfcPanel',44,h+2.56,118,45.43,.34,17.46);
  g.box('charcoal',44,h+3.7,118,28,2.33,11);
  g.box('concrete',44,h+4.94,118,28.43,.28,11.7);
 }
}
function drawBuilding(b,p,h,f,low=0,baseRoof=true){
 const paint=palettes[b.kind]||genericPalettes[b.id%genericPalettes.length];
 const areaM=abs(area(p));
 if(areaM<=0)return;
 if(area(p)>0)p.reverse();
 wallPlate(b.name,p,low+.099,h,paint[0]);
 eachEdge(p,(a,c,i)=>{
  const dx=c[0]-a[0],dz=c[1]-a[1],l=dist(a,c);
  if(l<.21)return;
  g.wall(a,c,w=>{
   facade(b,w,i,dx/l,-dz/l,low,h,f,...paint);
  });
 },true);
 if(baseRoof)rooftop(b,p,h);
 g.mark('volumes')
}
// Traditional pavilion at the memorial: splayed stone steps, short red columns,
// stacked painted bracket sets, rising eaves and offset roof ridges.
function pavilion(){
 const centre=[-24.62,-111.59];
 g.at(centre[0],0,centre[1],-.029,()=>{
  for(let j=0;j<3;j++){
   g.box('granite',0,.21+j*.182,0,10.27-j*.287,.225,9.82-j*.286);
   g.box('concrete',0,.344+j*.181,0,10.36-j*.287,.088,9.904-j*.286);
  }
  for(let i=0;i<=3;i++)for(let j=0;j<=3;j++){
   if(i>0&&i<3&&j>0&&j<3)continue;
   const x=2.46*(i-1.5),z=2.388*(j-1.5);
   g.post('granite',x,.72,z,.371,.432,14,.29);
   g.post('rubyShade',x,1.04,z,.229,3.916,20,.176);
   for(let k=0;k<4;k++){
    g.box(k%2?'jade':'danchung',x,4.154+k*.228,z,.54+k*.153,.174,1.053+k*.293);
    g.box(k%2?'danchung':'rubyShade',x,4.228+k*.223,z,.86+k*.337,.122,.593+k*.164);
   }
  }
  const square=[[-3.69,3.581],[3.69,3.581],[3.69,-3.581],[-3.69,-3.581]];
  g.path(square,w=>{
   for(let j=0;j<4;j++)g.box(['jade','danchung','rubyShade','danchung'][j],w*.5,4.18+j*.236,0,w+.534,.214,.266);
   g.box('rubyShade',w/2,1.458,0,w,.151,.123);
   for(let i=1;i<28;i++)g.box('rubyShade',i*w/28,1.052,0,.044,.82,.047);
   for(let j=0;j<27;j++)g.box('gold',(j+.5)*w/27,4.42,.133,.081,.091,.022);
  },true);
  for(let j=0;j<4;j++)g.at(0,0,0,j*PI/2,()=>{
   const pos=(s,t)=>[(s-.5)*2*lerp(6.13,1.49,t),5.096+2.86*t*t+.573*(2*s-1)**4*(1-t),lerp(6.13,1.49,t)];
   for(let i=0;i<59;i++){
    const s=i/59,u=(i+1)/59;
    for(let k=0;k<7;k++){
     const t=k/7,v=(k+1)/7;
     const q=[pos(s,t),pos(u,t),pos(u,v),pos(s,v)];
     g.quad('traditionalRoof',...q,null,r(.69,.991));
     g.quad('jade',...q.reverse().map(([x,y,z])=>[x,y-.124,z]));
    }
    if(i%2===0)g.pipe('steelDark',samples(6,t=>pos(s,t)),.064,6,10);
    const a=pos(s,0),b=pos(u,0);
    g.beam('jade',[a[0],a[1]-.108,a[2]],[b[0],b[1]-.108,b[2]],.204,.197);
    g.rod('rubyShade',[a[0],a[1]-.186,a[2]],[a[0]*.716,4.86,a[2]*.712],.068,.068,8);
    g.ball('warmStone',a[0],a[1]-.118,a[2]+.117,.044,.044,.044,6);
   }
   g.pipe('coal',samples(9,t=>pos(0,t)),.135,9,16);
   g.beam('traditionalRoof',pos(0,1),pos(1,1),.228,.301);
   g.tri('traditionalRoof',pos(1,1),pos(0,1),[0,8.312,0]);
  });
  g.box('stone',0,1.231,0,2.539,1.02,1.911);
  g.box('granite',0,2.689,0,1.796,2.675,.621);
  g.box('coal',0,2.739,.321,1.634,2.316,.046);
  g.post('brass',0,8.153,0,.23,.671,16,.051);
  sign('기념비전',0,4.371,3.918,2.61,.573,'coal','gold');
  for(const s of [-1,1])guard(g,[-31*.19,s*5.67],[5.78,s*5.67],.171,.705,1.36,'granite')
 })
}
for(const b of data.buildings){
 g.group((b.name||'Bldg')+'_'+b.id,()=>{
  if(b.kind==='pavilion'){pavilion();g.mark('heritage');g.mark('volumes')}
  else if(b.parts){
   for(const p of b.parts)drawBuilding(b,p.outline,p.h,p.h>95?20:p.floors,p.h>95?16.1:0,p.h>95);
  }else drawBuilding(b,b.outline,b.h,b.floors)
 })
}
g.counts.surroundingBuildings=data.buildings.length;
g.counts.withMappedHeight=data.buildings.filter(b=>b.source==='osm').length;
await write(g,{occlusion:{radius:3.61,passes:24,strength:.669}});


