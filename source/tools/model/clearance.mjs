// Search on the raised walkway polygons, including inner rings. Large
// objects retain their nominated side of the street, small conflicting
// pieces are omitted rather than straddling a crossing or lowered ramp.
const inside=(x,z,ring)=>{
 let ok=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [a,b]=ring[i],[c,d]=ring[j];
  if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)ok=!ok;
 }
 return ok
};
function regions(rings){
 const cells=rings.map(([p,...holes])=>{
  const x=p.map(a=>a[0]),z=p.map(a=>a[1]);
  return {p,holes,l:Math.min(...x),r:Math.max(...x),t:Math.min(...z),b:Math.max(...z)}
 });
 return (x,z)=>cells.some(c=>x>=c.l&&x<=c.r&&z>=c.t&&z<=c.b&&inside(x,z,c.p)&&!c.holes.some(h=>inside(x,z,h)))
}
export function placement(data){
 const raised=regions(data.raisedSidewalk),build=regions(data.buildings.map(b=>[b.outline])),cycle=regions(data.cycle);
 const free=(x,z)=>raised(x,z)&&!build(x,z)&&!cycle(x,z);
 const occupied=[];
 function clear(x,z,margin=.34,trunk=1.41,space=.58){
  if(!free(x,z))return false;
  if(data.trees.some(([a,b])=>(x-a)**2+(z-b)**2<trunk*trunk))return false;
  if(space&&occupied.some(([a,b])=>(x-a)**2+(z-b)**2<space*space))return false;
  for(let k=0;k<12;k++){
   const angle=k*Math.PI/6;
   if(!free(x+margin*Math.cos(angle),z+margin*Math.sin(angle)))return false
  }
  return true
 }
 function snap(x,z,limit=1.26,margin=.34,trunk=1.41,space=.58){
  const check=(a,b)=>{
   if(!clear(a,b,margin,trunk,space))return null;
   occupied.push([a,b]);return [a,b]
  };
  let p=check(x,z);if(p)return p;
  for(let i=1;i<=Math.ceil(limit/.25);i++){
   const r=Math.min(i*.25,limit),samples=Math.max(12,i*6);
   for(let j=0;j<samples;j++){
    const a=j*2*Math.PI/samples;
    p=check(x+Math.cos(a)*r,z+Math.sin(a)*r);
    if(p)return p
   }
  }
  return null
 }
 return {clear,snap}
}
