// Seoul, 15 July 2026. KST is UTC+09:00. All public time values are decimal
// HOURS in Seoul, independent of the visiting browser's locale or time zone.
// NOAA / Meeus solar coordinates. Azimuth increases clockwise from geographic north.
export const DATE='2026-07-15';
export const SITE={latitude:37.569477583193,longitude:126.97779641524,utcOffset:9};
export const TIME={min:5,day:14.5,dusk:19+40/60,night:21.5,max:23};
const D=Math.PI/180;
const {sin,cos,tan,asin,atan2}=Math;
const baseJD=Date.UTC(2026,6,15)/86400000+2440587.5;
const mod=(x,y)=>((x%y)+y)%y;
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function ease(low,high,v){
 const t=clamp((v-low)/(high-low),0,1);return t*t*(3-2*t)
}
export function hhmm(time){
 const min=Math.round(time*60);
 return String(Math.floor(min/60)).padStart(2,'0')+':'+String(min%60).padStart(2,'0')
}
export function solar(time){
 const {latitude,longitude,utcOffset}=SITE;
 const jd=baseJD+(time-utcOffset)/24,T=(jd-2451545)/36525;
 const L=mod(280.46646+T*(36000.76983+.0003032*T),360)*D;
 const M=(357.52911+T*(35999.05029-.0001537*T))*D;
 const e=.016708634-T*(.000042037+.0000001267*T);
 const C=(sin(M)*(1.914602-T*(.004817+.000014*T))+sin(2*M)*(.019993-.000101*T)+sin(3*M)*.000289)*D;
 const omega=(125.04-1934.136*T)*D;
 const lambda=L+C-(.00569+.00478*sin(omega))*D;
 const eps=(23+(26+(21.448-T*(46.815+T*(.00059-T*.001813)))/60)/60+.00256*cos(omega))*D;
 const decl=asin(sin(eps)*sin(lambda)),y=tan(eps/2)**2;
 const eq=(y*sin(2*L)-2*e*sin(M)+4*e*y*sin(M)*cos(2*L)-.5*y*y*sin(4*L)-1.25*e*e*sin(2*M))*4/D;
 const H=(mod(time*60+eq+4*longitude-60*utcOffset,1440)/4-180)*D;
 const phi=latitude*D;
 const azimuth=mod(180+atan2(sin(H),cos(H)*sin(phi)-tan(decl)*cos(phi))/D,360);
 const altitude=asin(clamp(sin(phi)*sin(decl)+cos(phi)*cos(decl)*cos(H),-1,1))/D;
 const direction=[sin(azimuth*D)*cos(altitude*D),sin(altitude*D),-cos(azimuth*D)*cos(altitude*D)];
 return {time,azimuth,altitude,direction,noon:(720-4*longitude-eq+60*utcOffset)/60}
}
function crossing(altitude,a,b,rising=false){
 for(let i=0;i<36;i++){
  const m=(a+b)/2;
  if((solar(m).altitude<altitude)===rising)a=m;else b=m
 }
 return (a+b)/2
}
export const EVENTS={rise:crossing(-.833,3,8,true),noon:solar(12.64).noon,set:crossing(-.833,18,21),civil:crossing(-6,19,23)};
export function daylight(time){
 const sun=solar(time),a=sun.altitude;
 const day=ease(-4,18,a);
 const evening=ease(23,1.2,a)*(1-ease(.6,-6.75,a));
 const blue=ease(1.65,-6,a)*(1-ease(-6.5,-15,a));
 const night=ease(4,-10.8,a);
 const lamps=ease(6,-5.5,a);
 const direct=ease(-.833,5.4,a)*(.37+.63*ease(0,35,a));
 const stage=a>12?'낮':a>-.833?(time<12?'아침':'저녁'):a>-6?'박명':'밤';
 return {...sun,day,evening,blue,night,lamps,direct,stage};
}
// Lengthen the period around sunset while preserving the physical solar direction.
const curve=[[0,TIME.min],[.32,TIME.day],[.416,16.6],[.512,18.26],[.608,19.25],[.686,19.86],[.7556,20.24],[.827,20.66],[.92,TIME.night],[1,TIME.max]];
export function clockAt(t){
 t=clamp(t,0,1);
 for(let i=1;i<curve.length;i++)if(t<=curve[i][0]){
  const [x,a]=curve[i-1],[y,b]=curve[i];return a+(b-a)*(t-x)/(y-x);
 }
 return TIME.night;
}
export function progressAt(hour){
 for(let i=1;i<curve.length;i++)if(hour<=curve[i][1]){
  const [x,a]=curve[i-1],[y,b]=curve[i];return clamp(x+(y-x)*(hour-a)/(b-a),0,1);
 }
 return 1;
}
