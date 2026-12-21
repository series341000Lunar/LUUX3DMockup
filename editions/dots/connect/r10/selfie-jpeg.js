import * as T from 'three'

// Synchronous baseline JPEG reader for the single interleaved RGB-camera
// still exported by canvas.toDataURL('image/jpeg'). No image-load race on
// a cold seek. Accept 4:4:4, 4:2:2 and 4:2:0, with or without restarts.
const zig=[0,1,8,16,9,2,3,10,17,24,32,25,18,11,4,5,12,19,26,33,40,48,41,34,27,20,13,6,7,14,21,28,35,42,49,56,57,50,43,36,29,22,15,23,30,37,44,51,58,59,52,45,38,31,39,46,53,60,61,54,47,55,62,63]
const basis=Array.from({length:8},(_,x)=>Array.from({length:8},(_,u)=>
 .5*(u?1:Math.SQRT1_2)*Math.cos((2*x+1)*u*Math.PI/16)))
function check(ok){if(!ok)throw Error('Expected a baseline JPEG from the R10 portrait camera')}
export function decode(url){
 const bytes=Uint8Array.from(atob(url.slice(url.indexOf(',')+1)),c=>c.charCodeAt(0))
 let p=0,width,height,h=1,v=1,restart=0
 const byte=()=>bytes[p++],word=()=>byte()*256+byte()
 const quant=[],codes=[],channels=[]
 check(word()===0xffd8)
 while(p<bytes.length){
  check(byte()===255)
  const tag=byte(),end=p+word()
  check(end>p&&end<=bytes.length)
  if(tag===0xdb){
   while(p<end){
    const id=byte(),q=quant[id]=new Float64Array(64)
    check(id<4)
    for(const k of zig)q[k]=byte()
   }
  }else if(tag===0xc4){
   while(p<end){
    const table=codes[byte()]=new Map(),counts=bytes.slice(p,p+16);p+=16
    let code=1
    for(const count of counts){
     code*=2
     for(let j=0;j<count;j++)table.set(code++,byte())
    }
   }
  }else if(tag===0xc0){
   check(byte()===8);height=word();width=word()
   check(width>0&&height>0&&width*height<=2073600&&byte()===3)
   for(let i=0;i<3;i++){
    const id=byte(),sample=byte(),x=sample>>4,y=sample&15
    check(x>0&&x<=2&&y>0&&y<=2)
    channels.push({id,x,y,q:byte(),dc:0,buf:new Uint8ClampedArray(x*y*64)})
    h=Math.max(h,x);v=Math.max(v,y)
   }
  }else if(tag===0xdd)restart=word()
  else if(tag===0xda){
   check(channels.length===3&&byte()===3)
   for(const c of channels){
    check(byte()===c.id)
    const id=byte();c.low=codes[id>>4];c.high=codes[16+(id&15)]
    check(c.low&&c.high&&quant[c.q])
   }
   check(byte()===0&&byte()===63&&byte()===0)
   break
  }
  p=end
 }
 check(channels[0]?.low)
 let bits=0,value=0
 function bit(){
  if(!bits){
   check(p<bytes.length)
   value=byte();bits=8
   if(value===255)check(byte()===0)
  }
  return (value>>--bits)&1
 }
 function symbol(table){
  let code=1
  for(let i=0;i<16;i++){
   code=2*code+bit()
   if(table.has(code))return table.get(code)
  }
  check(false)
 }
 function receive(size){
  if(!size)return 0
  check(size<=11)
  let a=0
  for(let i=0;i<size;i++)a=a*2+bit()
  return a<1<<(size-1)?a+1-(1<<size):a
 }
 const block=new Float64Array(64),temp=block.slice()
 function unpack(c,bx,by){
  const q=quant[c.q]
  block.fill(0);c.dc+=receive(symbol(c.low));block[0]=c.dc*q[0]
  for(let i=1;i<64;){
   const ac=symbol(c.high)
   if(ac===0)break
   i+=ac>>4;check(i<64)
   const k=zig[i++];block[k]=receive(ac&15)*q[k]
  }
  for(let row=0;row<64;row+=8)for(let x=0;x<8;x++){
   let sum=0
   for(let u=0;u<8;u++)sum+=basis[x][u]*block[row+u]
   temp[row+x]=sum
  }
  for(let y=0;y<8;y++)for(let x=0;x<8;x++){
   let sum=128
   for(let u=0;u<8;u++)sum+=basis[y][u]*temp[u*8+x]
   c.buf[(by*8+y)*8*c.x+bx*8+x]=sum
  }
 }
 const pixels=new Uint8ClampedArray(width*height*4)
 const sample=(c,x,y)=>c.buf[Math.floor(y*c.y/v)*8*c.x+Math.floor(x*c.x/h)]
 let counter=0
 for(let top=0;top<height;top+=8*v)for(let left=0;left<width;left+=8*h){
  if(restart&&counter&&counter%restart===0){
   bits=0;check((word()&0xfff8)===0xffd0)
   for(const c of channels)c.dc=0
  }
  counter++
  for(const c of channels)for(let y=0;y<c.y;y++)for(let x=0;x<c.x;x++)unpack(c,x,y)
  for(let y=0;y<Math.min(8*v,height-top);y++)for(let x=0;x<Math.min(8*h,width-left);x++){
   const i=4*((top+y)*width+left+x)
   const l=sample(channels[0],x,y),b=sample(channels[1],x,y)-128,r=sample(channels[2],x,y)-128
   pixels[i]=l+1.402*r;pixels[i+1]=l-.344136*b-.714136*r;pixels[i+2]=l+1.772*b;pixels[i+3]=255
  }
 }
 const map=new T.DataTexture(new Uint8Array(pixels.buffer),width,height)
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.anisotropy=4;map.needsUpdate=true
 return map
}
