/** Walkable approaches at both camera stations. Original metric paving, not aerial imagery. */
import {TAU,PI,sin,cos,rng,eachEdge,dist,area} from './mesh.mjs';
import {mat} from './materials.mjs';
import {placement} from './clearance.mjs';
import {writeFileSync} from 'node:fs';
const positions=[];
let allocate;
function locate(type,x,z,reach,radius=.292){
 const p=allocate(x,z,reach,radius,1.26+radius,.623+radius);
 if(p)positions.push([type,...p]);
 return p
}
mat('slatePaver','#998f83',.856);
mat('granitePaver','#c9c5b8',.847);
mat('basaltPaver','#767878',.887);
mat('tactile','#e6ab3c',.658);
mat('gully','#4b5559',.68,.242);
mat('inlay','#98734b',.55,.46);
mat('trellis','#67645c',.7,.25);
mat('walnutRail','#946343',.644,.13);
mat('mirrorPool','#57747a',.185,.256,{water:true});
const rnd=rng(56057);
function inside(p,x,z){
 let ok=false;
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const a=p[i],b=p[j];
  if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])ok=!ok;
 }
 return ok;
}
function lay(g,patches){
 for(const [p,...holes]of patches){
  const minx=Math.min(...p.map(a=>a[0])),maxx=Math.max(...p.map(a=>a[0]));
  const minz=Math.min(...p.map(a=>a[1])),maxz=Math.max(...p.map(a=>a[1]));
  const north=minz<-76;
  const width=north?.889:.782,depth=north?.722:.521;
  function accepts(x,z){return inside(p,x,z)&&!holes.some(h=>inside(h,x,z))}
  for(let j=Math.floor(minz/depth);j<=Math.ceil(maxz/depth);j++){
   const z=j*depth;
   for(let i=Math.floor(minx/width);i<=Math.ceil(maxx/width);i++){
    const x=i*width+((j&1)&&!north?.391:0);
    if(!accepts(x,z))continue;
    if(!accepts(x-width/2,z-depth/2)||!accepts(x+width/2,z-depth/2)||!accepts(x-width/2,z+depth/2)||!accepts(x+width/2,z+depth/2))continue;
    const m=north?(j%10===0||i%11===0?'slatePaver':'granitePaver'):(j%5===0?'slatePaver':'granitePaver');
    const tone=.758+rnd()*.192,top=.202+rnd()*.003;
    const w=width-.008,d=depth-.008;
    g.box('paverEdge',x,.145,z,w,.097,d,tone);
    // Shallow chamfer: four planar bevels and a separate walking face.
    g.tile(m,x,top,z,w-.019,d-.019,tone);
    const loop=(w,d,h)=>[[x-w/2,h,z+d/2],[x+w/2,h,z+d/2],[x+w/2,h,z-d/2],[x-w/2,h,z-d/2]];
    const low=loop(w,d,.193),high=loop(w-.019,d-.019,top);
    for(let k=0;k<4;k++)g.quad(m,low[k],low[(k+1)%4],high[(k+1)%4],high[k],null,tone);
    g.mark('pavingSlabs')
   }
  }
 }
}
function tactileRibbon(g,a,b,y=.218){
 g.wall(a,b,w=>{
  const cnt=Math.max(1,Math.round(w/.304));
  for(let k=0;k<cnt;k++){
   const x=(k+.5)*w/cnt;
   g.box('tactile',x,y-.02,0,w/cnt-.007,.036,.301);
   if(k===0||k===cnt-1){
    for(let j=-1;j<=1;j++)for(let m=-1;m<=1;m++)g.post('trafficYellow',x+.079*j,y-.003,.079*m,.019,.011,6);
   }else for(const d of [-.088,0,.088])g.box('trafficYellow',x,y+.001,d,w/cnt-.033,.009,.031);
  }
 })
}
function spillGrille(g,lo,hi,x){
 g.box('gully',x,.208,(lo+hi)/2,.261,.021,hi-lo);
 for(let i=lo+.014;i<hi;i+=.081)g.box('zinc',x,.223,i,.217,.013,.029);
 for(const dx of [-.132,.132])g.box('steelDark',x+dx,.226,(lo+hi)/2,.019,.014,hi-lo)
}
function seat(g,x,z,l,a=0){
 g.at(x,.203,z,a,()=>{
  const n=Math.ceil(l/1.929);
  for(let j=0;j<=n;j++)g.box('granite',j*l/n,.164,0,.286,.328,.592);
  for(let i=0;i<7;i++)g.box('walnutRail',l*.5,.421,(i-3)*.092,l+.123,.103,.08,.856+.123*rnd());
  for(let j=0;j<=n;j++)for(let i=-1;i<=1;i++)g.post('steelDark',l*j/n,.47,i*.188,.012,.005,7)
 });
}
function plazaLight(g,x,z,h=5.6){
 g.post('rail',x,.179,z,.114,h,12,.072);
 g.post('zinc',x,.21,z,.185,.745,14,.132);
 g.post('lamp',x,h-.261,z,.178,.462,16);
 g.post('steelDark',x,h+.196,z,.274,.081,20,.216);
 for(let j=0;j<4;j++)g.post('steelDark',x+.178*cos(j*PI/2),h-.261,z+.178*sin(j*PI/2),.021,.46,6);
}
function northPlaza(g){
 // Stone-edged fan and dark central channel in front of the monument.
 const outlines=[[-83.27,-150.21],[-72.37,-150.21],[-74.68,-114.34],[-79.74,-114.34]];
 const rect=[[-82.47,-149.39],[-73.19,-149.39],[-75.28,-115.42],[-79.12,-115.42]];
 g.slab('bridgeStone',outlines,.144,.169,1,'stone',3.6);
 g.slab('basaltPaver',rect,.301,.028,1,'basaltPaver');
 g.flat('mirrorPool',rect,.349);
 for(let i=0;i<2;i++){
  const a=outlines[i===0?0:1],b=outlines[i===0?3:2];
  g.wall(a,b,l=>{
   for(let k=0;k<34;k++){
    const u=l*(k+.5)/34;
    g.box('granite',u,.337,0,l/34-.012,.289,.343,.729+.253*rnd());
    g.box('concrete',u,.502,0,l/34-.01,.057,.369)
   }
  })
 }
 for(let j=0;j<9;j++){
  g.box('zinc',-77.44,.385,-132.15+.718*j,4.344,.056,.047);
  for(let i=-2;i<=2;i++)g.post('alu',-77.44+i*.802,.369,-132.15+.718*j,.073,.049,9);
 }
 for(let j=0;j<7;j++)g.box('zinc',-77.44+(j-3)*.706,.388,-129.26,.045,.057,5.91);
 g.box('stone',-77.56,.456,-139.31,4.322,.224,8.294);
 for(let k=0;k<6;k++){
  const r=1.891-k*.156;
  g.ring(k%2?'granite':'steelDark',-77.56,-140.45,r-.121,r,.565,.034,0,TAU,44);
 }
 g.post('stone',-77.56,.562,-140.45,.885,.095,40);
 g.box('basaltPaver',-77.56,.592,-136.953,2.371,.062,1.528);
 for(let j=0;j<6;j++)g.box('inlay',-77.55,.627,-137.44+j*.171,1.96,.013,.029);
 for(let i=0;i<6;i++){
  const z=-147.57+i*6.71;
  if(i!==2)seat(g,-96.07,z,3.78,PI/2);
  if(i%2===0)plazaLight(g,-94.78,z)
 }
 for(let i=0;i<6;i++)g.box('basaltPaver',-88.146,.213,-109.833-i*7.35,10.929,.023,.158);
 for(const sx of [-94.4,-90.2,-86.1,-82.1,-78.23]){
  const p=locate('stonePost',sx,-99.186,1.23);
  if(!p)continue;
  const [x,z]=p;
  g.post('granite',x,.18,z,.149,.711,12);
  g.post('brass',x,.851,z,.154,.045,12);
 }
 tactileRibbon(g,[-92.56,-154.266],[-92.56,-101.832]);
 tactileRibbon(g,[-92.56,-101.832],[-77.691,-101.832]);
 spillGrille(g,-148.1,-108.51,-84.63);
 for(const z of [-114.07,-128,-143.51])g.at(-94.67,0,z,0,()=>{
  g.post('blackIron',0,.22,0,.076,2.22,12);
  g.box('ash',0,1.792,0,1.148,.956,.113);
  g.box('zinc',0,1.813,.061,1.037,.835,.039);
  g.box('deepPlaque',0,1.813,.086,1.014,.807,.025);
  g.text('letter','광화문광장',0,2.011,.103,.897,.146,.018);
  for(let i=0;i<5;i++)g.box('alu',-.024,1.832-i*.072,.104,.636-i*.046,.012,.008);
 });
 // Orange and white pavement chevrons and reflectors at the end of the median.
 for(const s of [-1,1])for(let j=0;j<7;j++){
  const y=.212;
  g.box('gully',-90.51+j*.874,y,-97.323+s*.171,.807,.029,.331);
  for(let i=0;i<6;i++)g.box('steel',-90.821+j*.874+i*.127,.232,-97.323+s*.171,.038,.012,.301)
 }
}
function hotel(g){
 // Stone fascia of the hotel, covered drop-off and two pavement build-outs.
 const x=-90.64;
 for(let j=0;j<8;j++)g.box('stone',x+.142,.294+j*.471,113,.371,.455,4.46,.879+.11*rnd());
 for(const z of [127.54,139.774]){
  for(const dx of [.6,4.46]){
   g.post('sandPillar',x+dx,.16,z,.254,4.158,18);
   for(const h of [.222,.677,3.706])g.post('bronze',x+dx,h,z,.317,.066,18)
  }
 }
 g.roundBox('coal',x+2.746,4.342,133.544,5.971,.342,14.39,.072,1);
 g.box('gold',x+2.746,4.477,133.544,6.074,.051,14.446);
 g.box('steelDark',x+2.746,4.739,133.544,6.054,.471,14.42);
 g.at(x+5.816,4.718,133.544,-PI/2,()=>g.text('letter','KOREANA   HOTEL',0,0,0,5.46,.364,.049,{spacing:.17}));
 for(let j=0;j<25;j++){
  const z=126.74+j*.559;
  g.box('walnutRail',x+2.64,4.163,z,5.37,.061,.062);
  for(const dx of [1.6,3.27,4.857])g.post('lamp',x+dx,4.129,z,.071,.031,10)
 }
 for(let j=0;j<6;j++){
  g.box('granite',x+1.365,.209,128.54+j*1.92,2.5,.098,1.844);
  g.box('zinc',x+2.632,.26,128.54+j*1.92,.024,.038,1.783)
 }
 for(const start of [112.8,124.818,142.361,157.93]){
  const p=locate('planter',-82.14,start,2.5,.781);
  if(!p)continue;
  const [u,z]=p;
  g.post('granite',u,.166,z,.53,.459,16,.704);
  g.post('field',u,.613,z,.609,.189,16);
  for(let j=0;j<26;j++){
   const a=j*2.4;
   g.ball(j%3?'hedge':'field',u+.48*cos(a),.75+rnd()*.28,z+.48*sin(a),.228,.186,.22,7,.701+rnd()*.274);
  }
 }
 for(const [z,n]of [[112.33,3],[132.9,4],[161.04,3]]){
  for(let j=0;j<n;j++){
   const v=z+2.083*j,u=v<123?-79.729:v<147?-78.417:-77.052;
   const p=locate('railH',u,v,1.02);
   if(!p)continue;
   const [tx,tz]=p;
   g.post('rail',tx,.171,tz,.071,.861,12);
   g.post('steel',tx,.957,tz,.074,.059,12)
  }
 }
 for(const z of [110.06,126.49,141.14,160.74]){
  const p=locate('pedestrianLamp',-83.468,z,2.42,.369);
  if(p)plazaLight(g,...p,5.23);
 }
 tactileRibbon(g,[-88.151,104.04],[-88.151,127.0]);
 tactileRibbon(g,[-88.151,141.24],[-88.151,168.45]);
 spillGrille(g,103.1,127,-87.69);
 spillGrille(g,140.32,167.92,-87.69);
 for(const z of [119.6,152.63]){
  seat(g,-83.787,z-1.38,3.657,PI/2);
  const p=locate('taxi',-80.61,z,1.15);
  if(p)g.at(p[0],.17,p[1],0,()=>{
   g.post('zinc',0,0,0,.083,4.22,12,.063);
   g.post('steelDark',0,0,0,.146,.387,12);
   for(const a of [0,PI])g.at(0,0,0,a,()=>{
    g.box('warmwhite',0,3.63,.08,1.206,.724,.07);
    g.box('cobalt',0,3.63,.123,1.154,.665,.035);
    g.text('letter','택시',0,3.746,.15,.689,.232,.012);
    g.text('letter','TAXI',0,3.486,.15,.516,.164,.012);
   })
  })
 }
}
mat('bridgeStone','#b8b3aa',.79);
mat('sandPillar','#beb19c',.738);
mat('deepPlaque','#173b40',.49,.19);
export function accessiblePaving(g,data){
 allocate=placement(data).snap;
 g.group('G09_DroppedKerbs',()=>{
  for(const t of data.ramps){
   const q=t.map(([x,y,z])=>[x,.159+(y-.159)*1.7,z]);
   if(area(q.map(p=>[p[0],p[2]]))>0)q.reverse();
   g.tri('concrete',...q,.857+.091*rnd());
  }
  for(const curve of data.rampTactile)g.path(curve,l=>{
   const n=Math.max(1,Math.round(l/.302));
   for(let i=0;i<n;i++){
    const x=(i+.5)*l/n;
    g.box('tactile',x,.132,0,l/n-.006,.038,.305);
    if(l/n<.176)continue;
    for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)g.post('trafficYellow',x+k*.073,.15,j*.075,.019,.008,6);
   }
  });
 });
 g.group('G10_ApproachPavers',()=>lay(g,data.tileRegions));
 g.group('G11_SquareSouthEnd',()=>northPlaza(g));
 g.group('G12_KoreanaWalk',()=>hotel(g));
 writeFileSync('checks/public-xy.json',JSON.stringify(positions));
 g.counts.roadElevation=-.095;g.counts.sidewalkElevation=.159;
}

