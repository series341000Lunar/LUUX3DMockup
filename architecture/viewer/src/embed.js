import {mount as createViewer,loadDistrict as load} from './seoul.js';
export {ORIGIN,RADIUS,LAYERS,SCREENS,VIEWS,FORMATS,TIME,rigs,AVENUE,COMMERCIAL_SCREENS} from './seoul.js';
export {solar,daylight,EVENTS} from './solar.js';
const base=new URL(/* @vite-ignore */ './models/',import.meta.url).href;
// The stand-alone ES module has no CDN dependency. A site can control its
// own Three.js scene via loadDistrict or mount an entire orbit viewer.
export function loadDistrict(options={}){return load({base,...options})}
export async function mount(container,options={}){
 if(typeof container==='string')container=document.querySelector(container);
 if(!container)throw Error('모형을 표시할 요소를 찾을 수 없습니다.');
 const previous=container.style.position;
 if(getComputedStyle(container).position==='static')container.style.position='relative';
 const link=document.createElement('a');
 link.href='https://www.openstreetmap.org/copyright';link.target='_blank';link.rel='noopener';
 link.textContent='© OpenStreetMap contributors';
 Object.assign(link.style,{position:'absolute',bottom:'6px',left:'8px',color:'#344357',background:'#fffe',padding:'2px 5px',font:'11px Arial, sans-serif',borderRadius:'3px',zIndex:2,textDecoration:'none'});
 container.appendChild(link);
 try{
  const viewer=await createViewer(container,{base,...options});
  const free=viewer.dispose;
  viewer.dispose=()=>{free();link.remove();container.style.position=previous};
  return viewer;
 }catch(error){link.remove();container.style.position=previous;throw error}
}
