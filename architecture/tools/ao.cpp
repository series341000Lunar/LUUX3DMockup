// Hemisphere visibility for static architectural detail. Run at build time only.
// Fixed cosine-weighted rays, median-split triangle BVH, one scalar per vertex.
#include <cmath>
#include <cstdio>
#include <cstdint>
#include <algorithm>
#include <vector>
#include <thread>
#include <atomic>
#include <numeric>
#include <stdexcept>
#include <fstream>
using namespace std;
struct Vec {
 float x,y,z;
 float &operator[](int i){return (&x)[i];}
 float operator[](int i)const{return (&x)[i];}
 Vec operator+(const Vec& b)const{return {x+b.x,y+b.y,z+b.z};}
 Vec operator-(const Vec& b)const{return {x-b.x,y-b.y,z-b.z};}
 Vec operator*(float w)const{return {x*w,y*w,z*w};}
};
inline float dot(Vec a,Vec b){return a.x*b.x+a.y*b.y+a.z*b.z;}
inline Vec cross(Vec a,Vec b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
inline Vec unit(Vec a){return a*(1.f/sqrtf(max(1e-21f,dot(a,a))));}
inline Vec vmin(Vec a,Vec b){return {min(a.x,b.x),min(a.y,b.y),min(a.z,b.z)};}
inline Vec vmax(Vec a,Vec b){return {max(a.x,b.x),max(a.y,b.y),max(a.z,b.z)};}
struct Bounds{
 Vec mn={1e20f,1e20f,1e20f},mx={-1e20f,-1e20f,-1e20f};
 void grow(const Vec& q){mn=vmin(mn,q);mx=vmax(mx,q);}
 float area()const{Vec s=mx-mn;return s.x*s.y+s.y*s.z+s.x*s.z;}
 bool hit(Vec o,Vec inv,float lim)const{
  float x0=(mn.x-o.x)*inv.x,x1=(mx.x-o.x)*inv.x;
  float y0=(mn.y-o.y)*inv.y,y1=(mx.y-o.y)*inv.y;
  float z0=(mn.z-o.z)*inv.z,z1=(mx.z-o.z)*inv.z;
  return max(max(min(x0,x1),min(y0,y1)),max(min(z0,z1),0.f))<=min(min(max(x0,x1),max(y0,y1)),min(max(z0,z1),lim));
 }
};
struct Node{Bounds bound;int left=-1,right=-1,start=0,count=0,axis=0;};
struct Tri{Vec a,e,f; bool hit(Vec o,Vec d,float& maxT)const{
 Vec p=cross(d,f);float det=dot(e,p);
 if(fabsf(det)<1e-11f)return false;
 Vec s=o-a;
 float q=1.f/det,u=dot(s,p)*q;
 if(u<0||u>1)return false;
 Vec v=cross(s,e);float w=dot(d,v)*q;
 if(w<0||u+w>1)return false;
 float t=dot(f,v)*q;
 if(t<=.0011f||t>=maxT)return false;
 maxT=t;return true;
}};
struct Primitive{Vec midpoint;Bounds bound;uint32_t id;};
vector<Node> nodes;
vector<Tri> tris;
vector<Primitive> refs;
const int BINS=12;
int build(int l,int r){
 int id=(int)nodes.size();nodes.emplace_back();
 Bounds bb,centers;
 for(int i=l;i<r;i++){
  auto& p=refs[i];bb.grow(p.bound.mn);bb.grow(p.bound.mx);centers.grow(p.midpoint);
 }
 nodes[id].bound=bb;
 if(r-l<=7){nodes[id].start=l;nodes[id].count=r-l;return id;}
 Vec s=centers.mx-centers.mn;
 int axis=s.x>s.y?(s.x>s.z?0:2):(s.y>s.z?1:2);
 int mid=(l+r)/2;
 if(s[axis]>1e-5f){
  float amt=(BINS-.001f)/s[axis];
  auto bin=[&](const Primitive& p){return min(BINS-1,max(0,(int)((p.midpoint[axis]-centers.mn[axis])*amt)));};
  Bounds bins[BINS];int counts[BINS]={};
  for(int i=l;i<r;i++){auto& p=refs[i];int j=bin(p);bins[j].grow(p.bound.mn);bins[j].grow(p.bound.mx);counts[j]++;}
  int split=1;float cost=1e30f;
  for(int j=1;j<BINS;j++){
   Bounds a,b;int na=0;
   for(int i=0;i<BINS;i++){
    if(counts[i]==0)continue;
    Bounds& w=i<j?a:b;
    w.grow(bins[i].mn);w.grow(bins[i].mx);
    if(i<j)na+=counts[i];
   }
   float c=na*a.area()+(r-l-na)*b.area();
   if(na>0&&na<r-l&&c<cost){split=j;cost=c;}
  }
  int point=int(partition(refs.begin()+l,refs.begin()+r,[&](const Primitive& p){return bin(p)<split;})-refs.begin());
  if(point>l&&point<r)mid=point;
 }
 int a=build(l,mid),b=build(mid,r);
 nodes[id].axis=axis;nodes[id].left=a;nodes[id].right=b;return id;
}
float trace(Vec o,Vec d,float maxDist){
 Vec inv={1.f/(d.x+1.e-21f),1.f/(d.y+1.e-21f),1.f/(d.z+1.e-21f)};
 int stack[128],top=0;stack[top++]=0;
 while(top){
  auto& n=nodes[stack[--top]];
  if(!n.bound.hit(o,inv,maxDist))continue;
  if(n.count){
   for(int i=n.start;i<n.start+n.count;i++)tris[i].hit(o,d,maxDist);
  }else{
   bool pos=d[n.axis]>0;
   stack[top++]=pos?n.right:n.left;stack[top++]=pos?n.left:n.right;
  }
 }
 return maxDist;
}
template<class T>void get(ifstream& f,T* data,size_t n){
 if(!f.read((char*)data,sizeof(T)*n))throw runtime_error("Truncated input");
}
int main(int argc,char**argv){
 if(argc!=5)return 1;
 ifstream file(argv[1],ios::binary);
 uint32_t n=0,m=0;
 get(file,&n,1);get(file,&m,1);
 vector<Vec> p(n),norm(n);
 get(file,p.data(),n);get(file,norm.data(),n);
 vector<uint32_t> ix(m*3);
 get(file,ix.data(),ix.size());file.close();
 if(!m||!n)return 2;
 refs.resize(m);
 for(uint32_t i=0;i<m;i++){
  Vec a=p[ix[3*i]],b=p[ix[3*i+1]],c=p[ix[3*i+2]];
  auto& r=refs[i];r.id=i;r.midpoint=(a+b+c)*(1/3.f);
  r.bound.grow(a);r.bound.grow(b);r.bound.grow(c);
 }
 nodes.reserve(m);
 build(0,m);
 tris.reserve(m);
 for(auto& r:refs){int i=r.id*3;Vec a=p[ix[i]];tris.push_back({a,p[ix[i+1]]-a,p[ix[i+2]]-a});}
 refs.clear();refs.shrink_to_fit();ix.clear();ix.shrink_to_fit();
 const float radius=float(atof(argv[3]));
 int num=atoi(argv[4]);
 vector<Vec> dirs(num);
 for(int i=0;i<num;i++){
  float s=(i+.5f)/num,a=float(i*2.399963229728653);
  dirs[i]={sqrtf(s)*cosf(a),sqrtf(s)*sinf(a),sqrtf(1.f-s)};
 }
 vector<uint8_t> result(n,255);
 atomic<uint32_t> current(0);
 auto worker=[&](){
  while(true){
   uint32_t first=current.fetch_add(192);
   if(first>=n)break;
   for(uint32_t i=first;i<min(first+192,n);i++){
    Vec nrm=norm[i];
    Vec right=unit(cross(nrm,fabsf(nrm.z)<.86f?Vec{0,0,1}:Vec{1,0,0}));
    Vec up=cross(nrm,right);
    Vec origin=p[i]+nrm*.006f;
    float sum=0;
    for(Vec local:dirs){
     Vec d=right*local.x+up*local.y+nrm*local.z;
     float hit=trace(origin,d,radius);
     float a=max(0.f,1-hit/radius);
     sum+=a*a;
    }
    result[i]=(uint8_t)clamp(int(255*(1-sum/num)+.5f),0,255);
   }
  }
 };
 vector<thread> pool;
 for(int i=0;i<min(12u,max(1u,thread::hardware_concurrency()/2));i++)pool.emplace_back(worker);
 for(auto& t:pool)t.join();
 ofstream out(argv[2],ios::binary);
 out.write((char*)result.data(),result.size());
 return out?0:3;
}
