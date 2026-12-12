"""Original procedural surface, signage and exhibition textures, generated from primitives."""
from pathlib import Path
import math, random
import numpy as np
from PIL import Image,ImageDraw,ImageFont
rng=np.random.default_rng(1960)
random.seed(1926)
pi=np.pi
out=Path('data')
def col(rgb):return np.array(rgb,dtype=np.float32)
def linear(a,b,t):
 if hasattr(t,'shape') and t.ndim==2:t=t[...,None]
 return a*(1-t)+b*t
def save(name,rgb,quality=94):
 im=rgb if isinstance(rgb,Image.Image) else Image.fromarray(np.clip(rgb,0,255).astype('uint8'))
 im.save(out/(name+'.jpg'),quality=quality,subsampling=0,optimize=True)
def font(size,bold=600,serif=False):
 f=ImageFont.truetype('research/fonts/'+('NanumMyeongjo.ttf' if serif else 'NotoSansKR.ttf'),size)
 if not serif:f.set_variation_by_axes([bold])
 return f
def grid(w,h):
 x,y=np.meshgrid(np.arange(w,dtype='f')/w,np.arange(h,dtype='f')/h)
 return x,y
def noise(w,h,n,m=None):
 m=m or n
 a=rng.standard_normal((m,n)).astype('f')
 # Periodic cubic interpolation without a border seam.
 from scipy.ndimage import map_coordinates
 x,y=grid(w,h)
 return map_coordinates(a,[y*m,x*n],order=3,mode='grid-wrap')
def multiscale(w,h,n,oct=4,p=.56):
 return sum(noise(w,h,n*2**j)*p**j for j in range(oct))
def materials():
 w=h=1024
 x,y=grid(w,h)
 fine=rng.normal(size=x.shape).astype('f')
 fine2=rng.normal(size=x.shape).astype('f')
 f=noise(w,h,144)
 g=noise(w,h,64)
 n=multiscale(w,h,7)
 k=multiscale(w,h,16)
 chips=(fine2>1.68)*(fine>0)*39-(fine2< -1.65)*32
 for kind,base,shade in [
 ('asphalt',[69,73,76],n*3.4+k*2.1+f*4+fine*8.5+chips*1.12),
 ('concrete',[188,186,178],n*4+k*3+f*4+fine*7+chips*.58),
 ('travertine',[220,206,181],n*2.6+k*3.8+f*2+fine*5+chips*.4+noise(w,h,12,266)*2),
 ('roughstone',[170,165,153],n*8+k*8+f*8+fine*12+chips*.9),
 ('shore',[134,122,100],n*9+k*11+f*12+fine*15+chips*.78),
 ('roof',[142,149,143],k*3.4+n*5+f*2+fine*5),
 ('lawn',[103,123,63],n*8+g*5+k*5+f*7+fine*9+chips*.62)]:
  rgb=col(base)+shade[...,None]
  if kind=='lawn':rgb+=col([7,-2,-7])*k[...,None]
  if kind=='roof':rgb+=((x%(.125)<.002)|(y%(.25)<.002))[...,None]*-20
  save(kind,rgb,87)
 for name,base,nx,ny,off in [
 ('tiles',[218,190,151],36,10,False),
 ('paving',[183,179,171],10,14,True),
 ('plaza',[193,189,178],8,12,False)]:
  xf=(x*nx+(y*ny//1%2)*(.5 if off else 0))%nx
  yf=y*ny
  a=rng.normal(0,7,(ny,nx))
  shade=a[np.int32(yf)%ny,np.int32(xf)%nx]+fine*5.5+k*2+f*3+n*2.7+chips*.3
  if name=='tiles':shade+=noise(w,h,260,8)*4+np.sin(x*2*pi*180)*1.4
  rgb=col(base)+shade[...,None]
  if name=='tiles':
   rgb+=col([1,3,6])*np.clip(-a[np.int32(yf)%ny,np.int32(xf)%nx]/6,-1,1)[...,None]
  gap=np.minimum((.5-np.abs(xf%1-.5))/nx,(.5-np.abs(yf%1-.5))/ny)
  rgb-=np.clip(1-gap*900,0,1)[...,None]*(62 if name=='tiles' else 71)
  rgb+=np.clip(1-np.abs(gap-.0019)*1350,0,1)[...,None]*15
  save(name,rgb)
def ripple():
 # A stack of translucent, rippled ribbons with two specular highlights.
 w,h=1576,1920
 x,y=grid(w,h)
 X=(x-.59)*1.05;Y=(y-.495)*1.26
 dist=np.sqrt((X+.06)**2+Y**2)
 env=np.exp(-4.5*dist**2)
 rgb=linear(col([6,20,45]),col([27,121,165]),env)+np.exp(-12*((X+.37)**2+(Y-.43)**2))[...,None]*col([15,58,74])
 rgb+=np.exp(-56*((X-.31)**2+(Y+.43)**2))[...,None]*col([21,40,70])
 for i in range(6):
  x2=X*np.cos(.18*i)+Y*np.sin(.18*i)
  y2=Y*np.cos(.18*i)-X*np.sin(.18*i)
  band=np.sin(6.4*x2+1.1*i)*.14 + (.34-i*.133)
  rgb+=np.exp(-abs(y2-band)*12)[...,None]*col([2,10,14])
 # Silk-like toroids. The gradient varies with the local tangent.
 for i,(cx,cy,rx,ry,angle,hue) in enumerate([
   (-.12,-.03,.43,.185,-.68,0),(.01,-.07,.245,.36,.39,1),(-.003,.018,.31,.325,.33,2),
   (.035,.075,.37,.174,-.38,0),(-.07,.0,.29,.305,.38,1)]):
  a=(X-cx)*np.cos(angle)+(Y-cy)*np.sin(angle)
  b=(Y-cy)*np.cos(angle)-(X-cx)*np.sin(angle)
  q=np.arctan2(b/ry,a/rx)
  l=np.sqrt((a/rx)**2+(b/ry)**2)
  target=1+.13*np.sin(3*q+i*.85)+.052*np.cos(5*q+1.2*i)
  half=.22+.11*np.sin(q*2+i+.5)
  v=(l-target)/half
  vis=1/(1+np.exp(np.clip((abs(v)-1)*115,-70,70)))
  wave=.5+.5*np.cos(q*2+i*.86+v*.96)
  sheen=(.5+.5*np.cos(q*3-i+v*.53))**15
  edge=np.clip(1-v**2,0,1)
  threads=.5+.5*np.sin((v+.04*np.cos(q*6))*96)
  lo,hi,glint=[
   ([3,31,77],[23,202,202],[199,255,241]),([39,62,110],[166,208,238],[255,251,230]),([133,51,52],[248,146,78],[255,242,186])][hue]
  band=linear(col(lo),col(hi),(.17+.83*wave)*np.sqrt(edge))
  band=linear(band,col(glint),np.clip(.72*sheen+.25*threads**6+(1-edge)**16*.9,0,1))
  mix=vis*(.82+.16*np.cos(q*2.0+i))
  if i>2:mix*=np.clip(.65+1.25*np.sin(q+i),0,1)
  rgb=linear(rgb,band,mix)
 rgb+=rng.normal(0,1.6,(h,w,1))
 save('luux',rgb,97)
def museum():
 w,h=1860,576
 x,y=grid(w,h)
 bg=linear(col([234,216,190]),col([248,241,211]),y)
 cx=.67;cy=.37
 r=np.sqrt(((x-cx)*w/h)**2+(y-cy)**2)
 rgb=linear(bg,col([237,79,44]),np.clip((.242-r)*600,0,1))
 for i in range(9):
  ph=i*.59
  b=.34+.054*i+.066*np.sin(14*x+ph)+.064*np.sin(21*x+2*i)+.032*np.cos(26*x+ph)
  for f in [19,41,77,145,330,1000]:
   b+=np.sin(2*pi*x*f+12*i+np.cos(17*x))*.013*(10/f)**.65
  v=(y-b)*30
  solid=linear(col([88,132,137]),col([5,43,67]),i/8)
  color=solid+np.clip((y-b)*4.9,0,1)[...,None]*col([30,24,18])
  rgb=linear(rgb,color,np.clip(v*12,0,1)*(.33+.64*i/8))
 rgb+=rng.normal(0,3,(h,w,1))
 img=Image.fromarray(np.uint8(np.clip(rgb,0,255)))
 d=ImageDraw.Draw(img)
 d.text((625,58),'ILMIN     MUSEUM     OF     ART',font=font(38,570),fill='#193d4a')
 d.text((88,74),'일민미술관',font=font(42,680),fill='#123648')
 save('ilmin',img,96)
 w,h=760,2016
 x,y=grid(w,h)
 im=col([239,236,225])+rng.normal(0,2.6,(h,w,1))
 img=Image.fromarray(np.uint8(im.clip(0,255)))
 d=ImageDraw.Draw(img)
 d.text((48,64),'ILMIN',font=font(62,800),fill='#251f1c')
 d.text((715,80),'일민미술관',font=font(35,560),fill='#251f1c',anchor='rt')
 d.line([(48,170),(712,170)],fill='#171a20',width=2)
 d.text((34,185),'물결',font=font(213,serif=True),fill='#20272b')
 d.text((46,411),'RIPPLES',font=font(112,635),fill='#20272b')
 d.ellipse((262,716,678,1132),fill='#e14c2d')
 for j in range(159):
  col0='#192f44' if j<94 else '#185c72'
  d.line([(i,.42*j+1018+4.4*j+205*math.sin(i/194+1.2+j*.014)+23*math.cos(i/75+1.1+j*.045)) for i in range(-5,770,3)],fill=col0,width=3)
 d.line([(48,1830),(712,1830)],fill='#171a20',width=3)
 d.text((49,1867),'ILMIN MUSEUM OF ART',font=font(41,640),fill='#22292c')
 save('banner',img,96)
 img=Image.new('RGB',(768,828),'#36464d')
 d=ImageDraw.Draw(img)
 d.rectangle((45,25,723,760),outline='#f3f1e5',width=10)
 for j,line in enumerate(['여 기 서','채 널 A','뉴 스 함']):
  d.text((385,168+j*215),line,font=font(142,850),anchor='mm',fill='#f8f9ef')
 d.polygon([(333,756),(434,756),(383,821)],fill='#f3f1e5')
 save('frontglass',img)
if __name__=='__main__':
 import sys
 if 'art' not in sys.argv:materials()
 ripple()
 museum()
