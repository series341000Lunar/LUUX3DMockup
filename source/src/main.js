import './style.css';
import {mount,VIEWS,SCREENS,LAYERS} from './seoul.js';
const byId=id=>document.getElementById(id);
const list=s=>Array.from(document.querySelectorAll(s));
const icons={
 sun:'<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
 moon:'<path d="M19.7 14.4a8.2 8.2 0 0 1-10.1-10A8.64 8.64 0 1 0 19.7 14.4Z"/><path d="M16 2.7v5.4M13.3 5.4h5.4m1 2.9v2.9m-1.4-1.4h2.8"/>',
 layers:'<path d="m12 3 10 5-10 5L2 8l10-5ZM2 12l10 5 10-5M2 16l10 5 10-5"/>',
 media:'<rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M8 20h8m-4-3v3M10.2 8l4.5 2.5-4.5 2.6z"/>',
 camera:'<path d="M5 7h2.4l1.5-2.6h6.2L16.6 7H19a2.5 2.5 0 0 1 2.5 2.5v7.8a2.5 2.5 0 0 1-2.5 2.5H5a2.5 2.5 0 0 1-2.5-2.5V9.5A2.5 2.5 0 0 1 5 7Z"/><circle cx="12" cy="13" r="3.8"/>',
 expand:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
 shrink:'<path d="M9 4v5H4m16 0h-5V4M9 20v-5H4m11 5v-5h5"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.3" stroke-width="2.15"/>',
 plus:'<path d="M4 12h16M12 4v16"/>',minus:'<path d="M4 12h16"/>',close:'<path d="m5.5 5.5 13 13m0-13-13 13"/>',
 reset:'<path d="M3.4 11V5m0 6h6M4 10a8.1 8.1 0 1 1 .9 6.2"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 tower:'<path d="M5 21V5l10-3v19m0-12 5 2v10M3 21h19M9 8h2m-2 4h2m-2 4h2"/>',
 museum:'<path d="m2 8 10-5 10 5H2Zm3 3v6m4.5-6v6m5-6v6m4.5-6v6M3 20h18"/>',
 city:'<path d="M3 21V10h6m6-5H9v16m6 0V3M5 14h1m-1 3h1m6-8v1m0 4v1m3-7h6v13M2 21h20"/>',
 trees:'<path d="M12 21v-6m0-12c-3 0-5 2-5 5a5 5 0 1 0 5 8 5 5 0 1 0 5-8c0-3-2-5-5-5ZM8 21h8"/>',
 traffic:'<path d="M4 10 6 5h12l2 5m-16 0-1 2v6h18v-6l-1-2H4Zm2 8v2m12-2v2M6.5 14H8m8 0h1.5"/>',
 street:'<path d="M7 21V4h10m-5.5 1L10 10h9l-1.6-5M4 21h6m4.5-8v2m4.5-2 2 2"/>',
 ring:'<circle cx="12" cy="12" r="8.4" stroke-dasharray="3 3"/><path d="M12 12 18 6"/><circle cx="12" cy="12" r="1"/>',
 wave:'<path d="M2 8q2 3 5 0t5 0 5 0 5 0M2 13q2 3 5 0t5 0 5 0 5 0M2 18q2 3 5 0t5 0 5 0 5 0"/>',
 drag:'<rect x="6" y="2" width="12" height="20" rx="6"/><path d="M12 6v4"/>',
 eye:'<path d="M2 12Q12-3 22 12 12 27 2 12Z"/><circle cx="12" cy="12" r="3.5"/>',
 eyeoff:'<path d="M3 3 21 21M2 12q2-4 5-5m4-2q6-1 11 7l-3 4m-3 2q-8 4-14-6m7-3a4 4 0 0 0 6 6"/>',
 chevron:'<path d="m9 5 7 7-7 7"/>',file:'<path d="M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5"/>'
};
function icon(name){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>'}
const params=new URLSearchParams(location.search),embed=params.get('embed')==='1';
document.body.classList.toggle('embedded',embed);
const offline=!!byId('geo-Donga');
const asset=path=>globalThis.__LOCAL_FILES__?.[path]||'./'+path;
let api=null,tab=null,timer=0,tipsTimer=0;
function toast(text){
 byId('toast').hidden=false;byId('toast').textContent=text;
 clearTimeout(timer);timer=setTimeout(()=>byId('toast').hidden=true,3000)
}
function problem(message){
 byId('error').hidden=false;
 byId('error-message').textContent=message;
 byId('load').hidden=true;
}
function toggle(next){
 if(tab)byId(tab).hidden=true;
 tab=next===tab?null:next;
 if(tab)byId(tab).hidden=false;
 for(const b of list('[data-tab]'))b.setAttribute('aria-expanded',String(b.dataset.tab===tab));
 byId('tips').classList.add('done')
}
function setMenu(show){
 if(embed)return;
 toggle(null);byId('interface').hidden=!show;byId('showUI').hidden=show
}
const layerDefs=[
 ['Donga','동아미디어센터','tower'],['Ilmin','일민미술관','museum'],['City','주변 건물','city'],
 ['Streets','거리 시설물','street'],['Planting','나무와 관목','trees'],['Traffic','차량','traffic'],
 ['Stream','청계천과 스프링','wave'],['Ground','도로와 지형','layers']
];
const major=['front','tower','museum','plaza','creek','bridge','city'];
const detailed=['detail','gallery','roof','north','map'];
const layerNames=Object.fromEntries(layerDefs.map(([id,ko])=>[id,ko]));
Object.assign(layerNames,{Ground:'도로와 지형',Stream:'청계천과 모전교',Reflection:'도시 반사',Light:'조명',Ready:'장면'});
function buttons(){
 for(const [keys,id]of [[major,'views'],[detailed,'detailViews']]){
  byId(id).innerHTML=keys.map(k=>'<button data-view="'+k+'" class="'+(id==='views'?'thumb':'detail')+'" title="'+VIEWS[k].label+'"><img alt="" src="'+asset('assets/views/'+k+'.webp')+'"><span>'+VIEWS[k].label+'</span>'+(id==='views'?'':'<i data-icon="chevron"></i>')+'</button>').join('');
 }
 byId('checks').innerHTML=layerDefs.map(([id,ko,svg])=>'<label class="row"><span><i data-icon="'+svg+'"></i>'+ko+'</span><input type="checkbox" class="switch" checked data-layer="'+id+'"></label>').join('');
 byId('inputs').innerHTML=Object.keys(SCREENS).map(id=>{
  const name=id==='Donga'?'동아미디어센터 · LUUX':'일민미술관 옥상';
  const size=SCREENS[id].size.map(x=>x.toLocaleString('ko-KR')).join(' × ');
  return '<section class="clip" id="clip-'+id+'"><h3>'+name+'</h3><span class="small">'+size+' px</span><input type="file" accept=".jpg,.jpeg,.png,.webp,.mp4,.webm,.avif,.mov,.m4v" aria-label="'+name+' 파일"><div class="media-row"><button class="fileAction"><i data-icon="file"></i>파일 선택</button><button class="play" hidden>일시정지</button><button class="restore">초기화</button></div><div class="file-id"></div></section>';
 }).join('');
 for(const node of list('i[data-icon]'))node.innerHTML=icon(node.dataset.icon);
 if(offline){
  for(const [link,name]of [['dataLink','district.json'],['creditsLink','credits.txt']])byId(link).href=asset(name);
  byId('creditsLink').download='credits.txt'
 }
}
buttons();
byId('reload').onclick=()=>location.reload();

function chooseView(key){
 toggle(null);
 if(['creek','bridge','plaza','map','city'].includes(key)){
  if(!api.groups.Ground.visible)api.show('Ground',true);
  if(!api.groups.Stream.visible)api.show('Stream',true);
 }
 if(['front','tower','detail','roof','north'].includes(key)&&!api.groups.Donga.visible)api.show('Donga',true);
 if(['front','museum','gallery','north'].includes(key)&&!api.groups.Ilmin.visible)api.show('Ilmin',true);
 if(!['city','map'].includes(key)&&api.settings.outline)api.radius(false);
 api.view(key)
}
function mediaEvents(key){
 const area=byId('clip-'+key);
 const q=s=>area.querySelector(s),input=q('input'),play=q('.play'),fileButton=q('.fileAction'),label=q('.file-id'),reset=q('.restore');
 fileButton.onclick=()=>input.click();
 input.onchange=async()=>{
  const file=input.files[0];if(!file)return;
  fileButton.disabled=reset.disabled=play.disabled=true;
  try{
   const {width,height,isMovie}=await api.setScreen(key,file);
   label.textContent=file.name+' · '+width+' × '+height;
   label.title=label.textContent;
   play.hidden=!isMovie;play.textContent='일시정지';
   input.value='';
   if(!api.groups[key].visible)api.show(key,true);
   api.view(key==='Donga'?'tower':'museum');
   toast('전광판에 적용했습니다.');
  }catch(e){input.value='';toast(e.message||'파일을 열 수 없습니다.')}
  finally{fileButton.disabled=reset.disabled=play.disabled=false}
 };
 play.onclick=async()=>{play.textContent=await api.toggleMovie(key)?'일시정지':'재생'};
 reset.onclick=()=>{api.clearScreen(key);label.textContent='';input.value='';play.hidden=true;toast('기본 화면으로 복원했습니다.')}
}
function changed({visible,night,outline,current,water,white,boards,moved}){
 document.body.classList.toggle('night',night);
 for(const el of list('[data-day]'))el.setAttribute('aria-pressed',String((el.dataset.day==='night')===night));
 for(const el of list('[data-layer]'))el.checked=visible[el.dataset.layer];
 for(const el of list('[data-view]'))el.setAttribute('aria-current',String(current===el.dataset.view));
 byId('water').checked=water;byId('ring').checked=outline;
 byId('white').checked=white;byId('boards').checked=boards;
 if(moved)byId('tips').classList.add('done')
}
function connect(){
 const btn=id=>byId(id);
 for(const b of list('[data-view]'))b.onclick=()=>{
  chooseView(b.dataset.view);
  if(b.classList.contains('thumb'))b.scrollIntoView({inline:'nearest',block:'nearest',behavior:'smooth'})
 };
 for(const b of list('[data-day]'))b.onclick=()=>api.setNight(b.dataset.day==='night');
 for(const b of list('[data-tab]'))b.onclick=()=>toggle(b.dataset.tab);
 for(const b of list('[data-dismiss]'))b.onclick=()=>toggle(null);
 for(const input of list('[data-layer]'))input.onchange=()=>api.show(input.dataset.layer,input.checked);
 btn('scene').addEventListener('pointerdown',()=>{if(tab)toggle(null);btn('tips').classList.add('done')});
 const optional=layerDefs.slice(2).map(d=>d[0]);
 btn('isolate').onclick=()=>{
  api.show(['Donga','Ilmin'],true);api.show(optional,false);api.radius(false);api.view('front')
 };
 btn('showall').onclick=()=>{api.show(LAYERS,true);api.boards(true);api.white(false)};
 btn('white').onchange=e=>api.white(e.target.checked);
 btn('boards').onchange=e=>api.boards(e.target.checked);
 btn('water').onchange=e=>api.water(e.target.checked);
 btn('ring').onchange=e=>api.radius(e.target.checked);
 btn('home').onclick=()=>api.view(api.current);
 btn('north').onclick=()=>api.north();
 btn('zoomin').onclick=()=>api.zoom(.74);
 btn('zoomout').onclick=()=>api.zoom(1.36);
 btn('hideUI').onclick=()=>setMenu(false);btn('showUI').onclick=()=>setMenu(true);
 btn('fullscreen').hidden=!document.fullscreenEnabled;
 btn('fullscreen').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{toast('이 환경에서는 전체 화면을 사용할 수 없습니다.')}
 };
 document.addEventListener('fullscreenchange',()=>{
  const name=document.fullscreenElement?'전체 화면 종료':'전체 화면';
  btn('fullscreen').querySelector('i').innerHTML=icon(document.fullscreenElement?'shrink':'expand');
  btn('fullscreen').setAttribute('aria-label',name);btn('fullscreen').title=name+' (F)'
 });
 btn('save').onclick=async()=>{
  btn('save').disabled=true;
  try{
   const data=await api.png();
   const url=URL.createObjectURL(data),a=document.createElement('a');
   a.href=url;a.download='Cheonggye_'+api.current+'_'+(api.settings.night?'Night':'Day')+'.png';
   document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000);
   toast('PNG를 저장했습니다.')
  }catch(e){toast(e.message)}
  finally{btn('save').disabled=false}
 };
 for(const id of Object.keys(SCREENS))mediaEvents(id);
 document.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.target.matches('textarea,[contenteditable=true]'))return;
  const k=e.key.toLowerCase();
  if(k==='escape'){
   if(tab)toggle(null);else if(btn('interface').hidden)setMenu(true);
   return
  }
  if(embed)return;
  if(k==='h'){setMenu(btn('interface').hidden);return}
  if(k==='r'){api.view(api.current);return}
  if(k==='+'||k==='=')return api.zoom(.78);
  if(k==='-')return api.zoom(1.24);
  if(k==='d')return api.setNight(!api.settings.night);
  if(k==='p')return btn('save').click();
  if(k==='f')return btn('fullscreen').click();
  if(/^[1-7]$/.test(k))return chooseView(major[+k-1]);
  if(btn('interface').hidden)return;
  if(k==='l')toggle('layers');
  if(k==='i')toggle('about');
  if(k==='m')toggle('media');
 });
}
async function init(){
 if(location.protocol==='file:'&&!offline)throw Error('배포용 폴더는 웹 서버에서 열거나 동봉된 오프라인 HTML을 사용해 주세요.');
 const compass=byId('north').querySelector('svg');
 api=await mount(byId('scene'),{
  view:params.get('view'),night:params.get('night')==='1',
  error:problem,
  change:changed,
  progress:(f,name)=>{
   byId('meter').style.transform='scaleX('+f+')';
   byId('activity').textContent=f===1?'준비 완료':(layerNames[name]||name)+' 불러오는 중';
   byId('percent').textContent=Math.round(f*100)+'%';
  },
  camera:(cam,aim)=>{
   const angle=Math.atan2(cam.position.x-aim.x,cam.position.z-aim.z);
   compass.style.transform='rotate('+angle+'rad)';
  }
 });
 connect();
 if(params.get('radius')==='1')api.radius(true);
 if(params.get('white')==='1')api.white(true);
 if(params.get('boards')==='0')api.boards(false);
 if(params.get('water')==='0'||matchMedia('(prefers-reduced-motion: reduce)').matches)api.water(false);
 if(params.get('hide'))api.show(params.get('hide').split(',').filter(t=>LAYERS.includes(t)),false);
 window.seoul200=api;
 document.documentElement.dataset.ready='true';
 byId('load').classList.add('done');setTimeout(()=>byId('load').hidden=true,560);
 if(!embed)setMenuInitial(params.get('ui')!=='0');
}
function setMenuInitial(on){
 byId('interface').hidden=!on;byId('showUI').hidden=on;
 const b=document.querySelector('[data-view][aria-current=true]');
 if(b?.classList.contains('thumb'))b.scrollIntoView({block:'nearest',inline:'center'});
 tipsTimer=setTimeout(()=>byId('tips').classList.add('done'),5200)
}
init().catch(e=>{
 console.error(e);
 problem(/WebGL|context/i.test(e.message)?'WebGL 2와 하드웨어 가속을 지원하는 브라우저에서 열어 주세요.':e.message||'모델 파일을 불러올 수 없습니다.');
});

