import {goods} from './prizes.json' with {type:'json'}
import {papers,cuts} from './memo-shapes.js'
export {papers}
export const inks=['#17202e','#e03946','#1959df','#16774c','#8236b5','#ffffff']
export const S=720
export function surface(w=S,h=w){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c
}
export function stroke(ctx,op,from=0){
 const {p,w,ink,text}=op
 ctx.save()
 if(text){
  ctx.font='800 '+w+'px "Noto Sans KR","Malgun Gothic",system-ui,sans-serif'
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=inks[ink]
  ctx.fillText(text,p[0],p[1],op.max||Math.min(p[0],S-p[0])*1.91)
 }else{
  ctx.globalCompositeOperation=ink<0?'destination-out':'source-over'
  ctx.lineWidth=w;ctx.lineJoin=ctx.lineCap='round'
  ctx.strokeStyle=ctx.fillStyle=ink<0?'#111':inks[ink]
  ctx.beginPath()
  if(p.length===2){ctx.arc(p[0],p[1],w/2,0,Math.PI*2);ctx.fill()}
  else{
   ctx.moveTo(p[from],p[from+1])
   for(let i=from+2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1])
   ctx.stroke()
  }
 }
 ctx.restore()
}
export function redraw(ctx,ops){
 ctx.clearRect(0,0,S,S)
 for(const op of ops)stroke(ctx,op)
}
const cache=new Map()
export function paint(note){
 if(cache.has(note)){
  const c=cache.get(note);cache.delete(note);cache.set(note,c);return c
 }
 const c=surface(),ctx=c.getContext('2d')
 ctx.save();ctx.clip(cuts[note.paper]);redraw(ctx,note.ops)
 ctx.globalCompositeOperation='destination-over'
 ctx.fillStyle=papers[note.paper];ctx.fillRect(0,0,S,S);ctx.restore()
 if(cache.size>=16)cache.delete(cache.keys().next().value)
 cache.set(note,c)
 return c
}
const txt=(c,t,x,y,size,col='#141823',weight=800)=>{
 c.fillStyle=col;c.font=weight+' '+size+'px "Noto Sans KR","Malgun Gothic",system-ui,sans-serif'
 c.textAlign='center';c.textBaseline='middle';c.fillText(t,x,y)
}
function card(c,n,x,y,size,angle=0){
 c.save();c.translate(x,y);c.rotate(angle)
 const a=-size/2
 c.shadowColor='#1619224d';c.shadowOffsetY=size*.022;c.shadowBlur=size*.045
 c.drawImage(paint(n),a,a,size,size)
 c.shadowColor='transparent'

 c.restore()
}
const friends=goods.map(g=>{const i=new Image();i.src=g.url;return i})
export function drawWall(c,notes){
 const {width:w,height:h}=c.canvas
 const visible=notes.slice(-10).reverse(),num=visible.length
 c.fillStyle='#f6f4ef';c.fillRect(0,0,w,h)
 const rows=num>4?2:1,cols=Math.ceil(num/rows)
 const step=Math.min(h*.925/rows,w*.94/cols),size=step*.977
 for(let j=0;j<num;j++){
  const r=Math.floor(j/cols),slots=Math.min(cols,num-r*cols)
  const x=w*.5+((j%cols)-(slots-1)*.5)*step,y=h*.5+(r-(rows-1)*.5)*step
  card(c,visible[j],x,y,size,.048*Math.sin(43.75*j+1))
 }
 if(num<3||num===5||num===6)for(let i=0;i<2;i++){
  const f=friends[i*3]
  const scale=num===1?.43:.27;if(f.naturalWidth)c.drawImage(f,(i?.93:.07)*w-h*scale/2,h*(.5-scale/2),h*scale,h*scale)
 }
}
export const displays={
 Donga:{name:'동아미디어센터 · LUUX',size:[1576,1920],view:'tower'},
 Ilmin:{name:'일민미술관',size:[1860,576],view:'museum'},
 Lumi:{name:'세광빌딩 · LUMI',size:[1096,1488],view:'lumiFace'},
 Koreana:{name:'코리아나호텔 · K-VISION',size:[864,2544],view:'kFront'}
}

// The saved ID, not frame rate or visit order, selects each note's landing.
function rolls(id){
 let seed=2166136261
 for(let i=0;i<id.length;i++)seed=Math.imul(seed^id.charCodeAt(i),16777619)
 return ()=>{
  seed=(seed+0x6d2b79f5)|0
  let a=Math.imul(seed^(seed>>>15),seed|1)
  a^=a+Math.imul(a^(a>>>7),a|61)
  return ((a^(a>>>14))>>>0)/4294967296
 }
}
const shadows=new Map()
function paperShadow(note){
 if(shadows.has(note.paper))return shadows.get(note.paper)
 const c=surface(288),ctx=c.getContext('2d')
 // The source lies outside the canvas. Only its blurred silhouette remains.
 ctx.shadowColor='#111829';ctx.shadowBlur=10;ctx.shadowOffsetX=288
 ctx.drawImage(paint(note),-264,24,240,240)
 shadows.set(note.paper,c)
 return c
}
function fly(ctx,item,ms){
 const u=Math.min(1,(ms-item.delay)/item.duration)
 if(u<=0)return
 const flight=Math.min(1,u/.74),rest=1-flight
 const ease=rest*rest*(1+.42*flight)
 const press=u<.74?0:Math.sin((u-.74)/.26*Math.PI*1.55)*Math.pow((1-u)/.26,1.5)
 const {x,y,size,angle,dx,dy,spin,bend,note}=item
 const scale=1-.29*ease
 ctx.save()
 ctx.translate(x+dx*ease,y+dy*ease-size*(bend*Math.sin(Math.PI*flight)*rest-.033*press))
 ctx.rotate(angle+spin*ease-.022*press)
 ctx.scale(scale*(1+.055*press),scale*(1-.094*press))
 const shadowScale=size*(1.2+.11*rest)
 ctx.globalAlpha=.2+.12*rest
 ctx.drawImage(paperShadow(note),-shadowScale/2+size*.045*rest,-shadowScale/2+size*(.019+.097*rest),shadowScale,shadowScale)
 ctx.globalAlpha=1
 ctx.drawImage(paint(note),-size/2,-size/2,size,size)
 ctx.restore()
}

export function drawFlight(ctx,layout,ms){
 ctx.drawImage(layout.background,0,0)
 for(const item of layout.cards)fly(ctx,item,ms)
}

export function layoutDisplay(ctx,key,items,page,pages){
 const {width:w,height:h}=ctx.canvas
 const wide=key==='Ilmin',tall=key==='Koreana'
 const g=ctx.createLinearGradient(0,0,w*.79,h)
 g.addColorStop(0,'#c3e9ff');g.addColorStop(.48,'#fff9ee');g.addColorStop(1,'#ffd3e6')
 ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
 const tag=String(page+1).padStart(2,'0')+' / '+String(pages).padStart(2,'0')
 const mascot=(id,x,y,d,theta=0)=>{
  const f=friends[id]
  if(!f.naturalWidth)return
  ctx.save();ctx.translate(x,y);ctx.rotate(theta);ctx.drawImage(f,-d/2,-d/2,d,d);ctx.restore()
 }
 const num=items.length
 let cx=w*.5,cy=h*.507,spanW=w*.85,spanH=h*.666
 if(wide){
  cx=w*.632;cy=h*.49;spanW=w*.701;spanH=h*.827
  txt(ctx,'닷생본부',w*.115,h*.205,h*.132)
  txt(ctx,'우리의 메모',w*.115,h*.367,h*.061)
  mascot(page%4,w*.115,h*.692,h*.56,-.1)
  txt(ctx,tag,w*.94,h*.92,h*.04)
  if(num===1){mascot((page+1)%4,w*.38,h*.57,h*.51,.1);mascot((page+3)%4,w*.89,h*.47,h*.52,-.13)}
 }else{
  const wrapped=key==='Donga'||key==='Lumi'
  if(wrapped){
   cx=w*(key==='Donga'?.561:.585)
   spanW=w*(key==='Donga'?.714:.74)
   spanH=h*.605;cy=h*.513
  }
  const unit=Math.min(w,h)
  const y=tall?h*.198:h*.092
  txt(ctx,'닷생본부',cx,y,unit*.11,'#171826',960)
  txt(ctx,'우 리 의   메 모',cx,y+unit*.102,unit*.039)
  if(tall)spanH=h*.44

  mascot((page+1)%4,wrapped?cx-w*.295:w*.15,h*.12,unit*(wrapped?.16:.22),-.19)
  mascot((page+3)%4,wrapped?cx+w*.295:w*.865,h*.12,unit*(wrapped?.16:.21),.18)
  if(tall){
   mascot(0,w*.54,h*.076,unit*.385,-.1)
   mascot(3,w*.49,h*.808,unit*.41,.12)
  }else{
   mascot(page%4,cx-w*.256,h*.883,unit*.244,-.09)
   mascot((page+2)%4,cx+w*.256,h*.878,unit*.249,.08)
  }
  txt(ctx,'청계광장',cx,h*.886,unit*.047)
  txt(ctx,tag,cx,h*.94,unit*.035,'#242535',650)
 }
 const cols=wide?num:num===1?1:tall&&num===2?1:2,rows=Math.ceil(num/cols)
 const step=Math.min(spanW/cols,spanH/rows)
 const cards=[]
 let delay=0
 for(let j=0;j<num;j++){
  const r=Math.floor(j/cols),n=Math.min(cols,num-r*cols),col=j%cols
  const note=items[j],rand=rolls(note.id),side=n===1?(rand()<.5?-1:1):Math.sign(col-(n-1)*.5)
  const x=cx+(col-(n-1)*.5+(rand()-.5)*.058)*step
  const y=cy+(r-(rows-1)*.5+(rand()-.5)*.056)*step
  const size=step*(num===1?.966:.925)
  const angle=(rand()-.5)*Math.PI/18
  // Enter from the outside of the cell row to avoid crossing settled notes.
  const vertical=wide||!side||tall
  const dx=vertical?(rand()-.5)*.38*size:(side<0?-size*.59-x:w+size*.59-x)
  const dy=vertical?(r===0?-size*.61-y:h+size*.61-y):size*(r===0?-.31:.22)*(1+rand())
  const spin=(side||1)*(.19+rand()*.23)
  const duration=465+rand()*166
  cards.push({note,x,y,size,angle,dx,dy,spin,delay,duration,bend:.18+rand()*.16})
  delay+=225+rand()*102
 }
 return {background:ctx.canvas,cards,end:Math.max(...cards.map(c=>c.delay+c.duration))}
}
