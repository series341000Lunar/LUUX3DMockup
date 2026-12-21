// R2 holds its own editorial clock. Each row maps output to authored source
// frames, inclusive. Absolute clocks let arbitrary seeks and excerpts agree.
export const cuts=[
 [0,689,0,689],[690,735,690,735],[736,851,736,779],[852,869,780,797],
 [870,914,798,851],[915,959,852,905],[960,1013,906,962],[1014,1061,963,1019],
 [1062,1066,1020,1024],[1067,1106,1025,1070],[1107,1145,1071,1115],[1146,1193,1116,1169],
 [1194,1212,1170,1191],[1213,1276,1192,1265],[1277,1316,1266,1310],[1317,1349,1311,1349],
 [1350,1369,1350,1369],[1370,1499,1370,1499]
]
export const snap=f=>Math.abs(f-Math.round(f))<1e-6?Math.round(f):f
export function reference(r){
 // Fix the flash to a single integer source frame between the two edits.
 if(r>=960&&r<=1013)return snap(r<=997?906+(r-960)*39/37:945+(r-997)*17/16)
 const [a,b,x,y]=cuts.findLast(c=>c[0]<=r)||cuts[0]
 return snap(x+Math.min(1,Math.max(0,(r-a)/(b-a)))*(y-x))
}
export function output(f){
 const [a,b,x,y]=cuts.findLast(c=>c[2]<=f)||cuts[0]
 return Math.round(a+(f-x)*(b-a)/(y-x))
}
export function revisionFrame(local){
 return Math.min(1499,Math.max(0,snap(630+local*30)))
}
export function flightTime(path,t,frame){
 if(frame==null||path.hero)return t
 if(frame>=705)return (frame-630)/30
 // Remap the head and its tail together, including pre-roll. No particles
 // appear away from the shared bright point when the other visitors arrive.
 const start=Math.max(path.start,(20+9*((path.id*107)%193)/193)/30)
 if(t<=start)return path.start
 const ramp=2.46
 const u=Math.min(1,(t-start)/(ramp-start))
 return t-(start-path.start)*(1-u*u*(3-2*u))
}
