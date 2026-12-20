import {openStudioView} from './on-air.js';
import {sequence} from './sequence.js';
import './style.css';
import {mountDirector} from './director.js';
import {mount,VIEWS,SCREENS,LAYERS,TIME,FORMATS,rigs,AVENUE,COMMERCIAL_SCREENS} from './seoul.js';
import {hhmm,EVENTS} from './solar.js';
import {inferMapping} from './signage.js';
const byId=id=>document.getElementById(id);
const list=s=>Array.from(document.querySelectorAll(s));
const icons={
 tune:'<path d="M3 6h4m5 0h9M3 12h10m5 0h3M3 18h3m5 0h10"/><circle cx="9.5" cy="6" r="2.4"/><circle cx="15.5" cy="12" r="2.4"/><circle cx="8.5" cy="18" r="2.4"/>',
 rig:'<path d="M2 9V4h5m10 0h5v5m0 6v5h-5M7 20H2v-5"/><circle cx="12" cy="12" r="4"/>',
 sunset:'<path d="M2 17h20M5 21h14M7 17a5 5 0 0 1 10 0M12 2v7m-3-3 3 3 3-3m-12 4 2 2m16-2-2 2"/>',
 play:'<path d="m6 4 13 8-13 8Z" fill="currentColor" />',
 pause:'<path d="M8 5v14M16 5v14" stroke-width="4"/>',
 repeat:'<path d="m16 3 4 4-4 4M4 12V9a2 2 0 0 1 2-2h14M8 21l-4-4 4-4m12-1v3a2 2 0 0 1-2 2H4"/>',
 sky:'<path d="M2 17a4 4 0 0 1 4-4 6 6 0 0 1 12 .5 3.3 3.3 0 0 1 .7 6.5H6a4 4 0 0 1-4-3ZM4 9a3.5 3.5 0 0 1 6-4M2 3l1 1m4-3v1"/>',
 people:'<circle cx="10" cy="7" r="3.6"/><path d="M3 21v-1a7 7 0 0 1 14 0v1m-.5-17a3.5 3.5 0 0 1 0 6.5m2 3.3q4 1.7 3 7"/>',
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
const params=new URLSearchParams(location.protocol==='blob:'?location.hash.slice(1):location.search),embed=params.get('embed')==='1';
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
 if(tab==='cameraSettings')syncCamera();
 if(tab==='media')boardTab(tabsFor(api.current))
 if(tab==='rigs')siteTab(tabsFor(api.current))
 for(const b of list('[data-tab]'))b.setAttribute('aria-expanded',String(b.dataset.tab===tab));
 byId('tips').classList.add('done')
}
function setMenu(show){
 if(embed)return;
 toggle(null);byId('interface').hidden=!show;byId('showUI').hidden=show;api?.requestDraw()
}
const layerDefs=[
 ['Donga','동아미디어센터','tower'],['Ilmin','일민미술관','museum'],['Lumi','세광빌딩 · 루미미디어','tower'],['Koreana','코리아나호텔 · K-VISION','tower'],['City','주변 건물','city'],
 ['Streets','거리 시설물','street'],['Planting','나무와 관목','trees'],['Traffic','차량','traffic'],
 ['Stream','청계천과 스프링','wave'],['Ground','도로와 지형','layers'],['People','보행자','people']
];
const major=['front','tower','museum','plaza','creek','bridge','city'];
const gallery=['front','lumi','koreana',...major.slice(1)]
const detailed=['detail','gallery','roof','north','map'];
const layerNames=Object.fromEntries(layerDefs.map(([id,ko])=>[id,ko]));
Object.assign(layerNames,{Ground:'도로와 지형',Stream:'청계천과 모전교',Reflection:'도시 반사',Light:'조명',Ready:'장면'});
function buttons(){
 const rigBtn=(key,meta)=>'<button data-view="'+key+'"><span>'+VIEWS[key].label+'</span><small>'+meta+'</small><i data-icon="chevron"></i></button>';
 byId('siteShots').innerHTML=['Lumi','Koreana'].map(key=>{
  const label=key==='Lumi'?'세종대로 159 · 세광빌딩':'세종대로 135 · 코리아나호텔'
  const items=Object.keys(AVENUE).filter(k=>AVENUE[k].site===key).map(k=>rigBtn(k,'')).join('')
  return '<div data-station="'+key+'"><h3>'+label+'</h3><div class="riglist">'+items+'</div><button class="inspectSolo" data-inspect="'+key+'">이 건물만 보기</button><p class="note">공개 사진과 지도에 맞춘 검토 시점입니다. 전체 장면은 레이어에서 복원할 수 있습니다.</p></div>'
 }).join('')
 byId('rigPrimary').innerHTML=['front75f','back75f'].map(k=>rigBtn(k,rigs[k].gate.join(' × '))).join('');
 byId('rigPhoto').innerHTML=['mockFront','mockSweet','mockBack','mockNight'].map(k=>rigBtn(k,rigs[k].fov.toFixed(1)+'°')).join('');
 byId('rigDetail').innerHTML=['square','backWalk','squarePlan','hotel','forecourt','hotelPlan','supports'].map(k=>rigBtn(k,'')).join('');
 byId('mapping').innerHTML='<option value="auto">파일 비율로 자동 인식</option>'+Object.entries(FORMATS).map(([id,f])=>'<option value="'+id+'">'+f.name+' · '+f.size.join(' × ')+'</option>').join('');
 for(const [keys,id]of [[gallery,'views'],[detailed,'detailViews']]){
  byId(id).innerHTML=keys.map(k=>'<button data-view="'+k+'" class="'+(id==='views'?'thumb':'detail')+'" title="'+VIEWS[k].label+'"><img alt="" src="'+asset('assets/views/'+k+'.webp')+'"><span>'+VIEWS[k].label+'</span>'+(id==='views'?'':'<i data-icon="chevron"></i>')+'</button>').join('');
 }
 byId('checks').innerHTML=layerDefs.map(([id,ko,svg])=>'<label class="row"><span><i data-icon="'+svg+'"></i>'+ko+'</span><input type="checkbox" class="switch" checked data-layer="'+id+'"></label>').join('');
 for(const [base,box,name]of [['Front75F','3000x3840','Front 75F'],['Back','2100x3840','Back']]){
  const row=document.createElement('div'),label=document.createElement('b');label.textContent=name;row.appendChild(label);
  for(const [tag,text]of [['overlay','투명 가이드'],['visible','흑백 마스크']]){
   const file=base+'_'+box+'_'+tag+'.png',a=document.createElement('a');
   a.download=file;a.href=asset('assets/guides/'+file);a.textContent=text+' ↓';a.title=name+' · '+box+' · '+text;
   a.setAttribute('aria-label',name+' '+text+' 받기');row.appendChild(a)
  }
  byId('matteLinks').appendChild(row)
 }
 byId('inputs').innerHTML=Object.keys(SCREENS).map(id=>{
  const def=SCREENS[id]
  const name=def.label||(id==='Donga'?'동아미디어센터 · LUUX':'일민미술관 옥상');
  const png=def.grid+'-grid.png'
  const controls=def.grid?'<div class="boardTools"><button class="look">시점 보기</button><button class="pattern" aria-pressed="false">격자 보기</button><a download="'+png+'" href="'+asset('assets/guides/'+png)+'">가이드 ↓</a></div>':'';
  const size=SCREENS[id].size.map(x=>x.toLocaleString('ko-KR')).join(' × ');
  return '<section class="clip" id="clip-'+id+'"><h3>'+name+'</h3><span class="small">'+size+' px</span><input multiple type="file" accept=".jpg,.jpeg,.png,.webp,.mp4,.webm,.avif,.mov,.m4v" aria-label="'+name+' 파일"><div class="media-row"><button class="fileAction"><i data-icon="file"></i>파일 선택</button><button class="play" hidden>일시정지</button><button class="restore">초기화</button></div><div class="file-id"></div>'+controls+'</section>';
 }).join('');
 for(const node of list('i[data-icon]'))node.innerHTML=icon(node.dataset.icon);
 if(offline){
  for(const [link,name]of [['dataLink','district.json'],['creditsLink','credits.txt']])byId(link).href=asset(name);
  byId('creditsLink').download='credits.txt'
 }
}
buttons();
byId('reload').onclick=()=>location.reload();

function siteTab(id){
 for(const b of list('[data-site]'))b.setAttribute('aria-pressed',String(b.dataset.site===id))
 for(const s of list('[data-station]'))s.hidden=s.dataset.station!==id
 byId('oldShots').hidden=id!=='old'
 byId('rigs').scrollTop=0
}
function boardTab(id){
 for(const b of list('[data-board]'))b.setAttribute('aria-pressed',String(b.dataset.board===id))
 byId('originalTools').hidden=id!=='old'
 byId('kInfo').hidden=id!=='Koreana'
 byId('lumiInfo').hidden=id!=='Lumi'
 for(const k of Object.keys(SCREENS)){
  const group=COMMERCIAL_SCREENS[k]?(SCREENS[k].layer||k):'old'
  byId('clip-'+k).hidden=group!==id
 }
 byId('media').scrollTop=0
}
function tabsFor(key){
 return AVENUE[key]?.site||(['hotel','hotelPlan','forecourt'].includes(key)?'Koreana':'old')
}
function changeGridButton(b,k){
 const on=!!api?.hasGrid(k)
 b.setAttribute('aria-pressed',String(on))
 b.textContent=on?'격자 끄기':'격자 보기'
}
function newControls(){
 const zone=byId('zone')
 zone.onchange=()=>{
  if(api.hasGrid('Koreana'))api.grid('Koreana')
  const raw=api.screens.Koreana.material.map?.image
  const ratio=(raw?.videoWidth||raw?.width)/(raw?.videoHeight||raw?.height)
  api.kMedia(zone.value==='media'||(zone.value==='auto'&&Math.abs(ratio*6254/2304-1)<.007))
 }
 for(const b of list('[data-site]'))b.onclick=()=>siteTab(b.dataset.site)
 for(const b of list('[data-board]'))b.onclick=()=>boardTab(b.dataset.board)
 for(const b of list('[data-inspect]'))b.onclick=()=>{
  const k=b.dataset.inspect
  api.show(LAYERS.filter(x=>x!==k),false)
  api.show(k,true);api.radius(false);api.boards(true);api.housing(false);api.white(false)
  chooseView(k==='Lumi'?'lumi':'koreana')
 }
 for(const [key,def]of Object.entries(COMMERCIAL_SCREENS)){
  const area=byId('clip-'+key),b=area.querySelector('.pattern')
  area.querySelector('.look').onclick=()=>chooseView(def.view)
  b.onclick=async()=>{
   if(api.hasGrid(key)){api.grid(key);return}
   try{
    b.disabled=true
    const img=new Image();img.src=asset('assets/guides/'+def.grid+'-grid.png')
    await img.decode()
    api.grid(key,img);chooseView(key==='Lumi'?'lumiSide':def.view)
   }catch(e){toast('격자를 표시할 수 없습니다.')}
   finally{b.disabled=false}
  }
 }
}
function chooseView(key){
 toggle(null);
 if(['hotel','square','backWalk','forecourt','squarePlan','hotelPlan'].includes(key)){
  api.show(['Ground','Streets','City','People'],true)
 }
 if((rigs[key]||key==='supports')&&!api.groups.Donga.visible)api.show('Donga',true);
 if(rigs[key]&&!api.settings.boards)api.boards(true);
 if(rigs[key]?.mode&&api.settings.guide&&byId('mapping').value==='auto')api.format(rigs[key].mode);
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
  let file=input.files[0];if(!file)return;
  fileButton.disabled=reset.disabled=play.disabled=true;
  try{
   const frames=sequence(input.files)
   if(frames)file=frames[0]
   const mode=key==='Donga'?byId('mapping').value:key==='Koreana'?byId('zone').value:'auto';
   const {width,height,isMovie,format}=await api.setScreen(key,file,mode,frames);
   label.textContent=file.name+(frames?' · '+frames.length+'장 (첫 장 미리보기)':'')+' · '+width+' × '+height;
   label.title=label.textContent;
   play.hidden=!isMovie;play.textContent='일시정지';
   input.value='';
   const layer=SCREENS[key].layer||key
   if(!api.groups[layer].visible)api.show(layer,true);
   if(key==='Donga')byId('mapping').value=mode;
   api.view(key==='Donga'?FORMATS[format].camera:SCREENS[key].view,false);
   toast('전광판에 적용했습니다.');
  }catch(e){input.value='';toast(e.message||'파일을 열 수 없습니다.')}
  finally{fileButton.disabled=reset.disabled=play.disabled=false}
 };
 play.onclick=async()=>{play.textContent=await api.toggleMovie(key)?'일시정지':'재생'};
 reset.onclick=()=>{api.clearScreen(key);if(key==='Koreana')byId('zone').value='auto';if(key==='Donga')byId('mapping').value='auto';label.textContent='';input.value='';play.hidden=true;toast('기본 화면으로 복원했습니다.')}
}
let roadStatus=''
function trafficUpdate(state){
 const {phase:f,cued,speed,running}=state
 if(!f)return
 const key=[f.ns,f.ew,f.pedNS,f.pedEW,cued,speed,running].join('-')
 if(key===roadStatus)return
 roadStatus=key
 const play=byId('trafficPlay'),rate=byId('trafficSpeed')
 play.textContent=cued?'연출 중':running?'교통 정지':'교통 재생'
 play.setAttribute('aria-pressed',String(running))
 rate.value=String(speed);rate.disabled=play.disabled=cued
 const icon=(name,phase)=>'<span>'+name+'<i class="lamp-'+phase+'"></i></span>'
 const cars=icon('남북',f.ns)+icon('동서',f.ew)
 const active=f.pedNS!=='stop'?'남북':f.pedEW!=='stop'?'동서':''
 byId('trafficPhase').innerHTML=cars+icon(active?active+' 보행':'보행',active==='남북'?f.pedNS:f.pedEW)
 if(byId('ctPhase'))byId('ctPhase').innerHTML=cars+icon('남북 보행',f.pedNS)+icon('동서 보행',f.pedEW)
}
function clockUpdate(s,settings){
 if(byId('ctSunHour')){byId('ctSunHour').value=Math.round(s.time*60);byId('ctSunValue').value=hhmm(s.time)}
 byId('localTime').textContent=hhmm(s.time);
 byId('solarPosition').textContent='방위 '+s.azimuth.toFixed(1)+'° · 고도 '+s.altitude.toFixed(1)+'°';
 byId('phase').textContent=s.stage;
 const slider=byId('hour');
 slider.value=Math.round(s.time*60);
 slider.setAttribute('aria-valuetext',hhmm(s.time)+' KST');
 const stage=s.altitude>12?'day':s.altitude> -6?'dusk':'night';
 for(const el of list('[data-day]'))el.setAttribute('aria-pressed',String(el.dataset.day===stage));
}
function framing(){
 if(embed||byId('interface').hidden&&api||params.get('ui')==='0'&&!api)return 0;
 if(innerWidth<651&&innerHeight>innerWidth)return byId('timeline').classList.contains('mini')?264:Math.min(404,innerHeight*.5);
 return innerHeight<570?145:244;
}
function frameGate(dimensions,rig){
 const marker=byId('film');
 if(!dimensions){marker.hidden=true;return}
 marker.hidden=false;
 marker.style.width=dimensions.width+'px';marker.style.height=dimensions.height+'px';
 byId('frameInfo').textContent=rig.label+'    /    '+(rig.gate[0]>100?rig.gate.join(' × '):'3 : 2')+'    /    '+rig.fov+'°';
 byId('frameInfo').hidden=embed||byId('interface').hidden
}
let foldedForWalk=false
function changed({walking,walkPreset,visible,night,outline,current,water,white,boards,moved,clock,running,seconds,repeat,format,guide,panel,contextWhite,lowTrees,reflections,eyeLevel,shell,kMedia}){
 const entering=walking&&!document.body.classList.contains('walking')
 document.body.classList.toggle('walking',!!walking);
 if(entering&&innerWidth<650&&!byId('timeline').classList.contains('mini')){
  byId('minimize').click()
  foldedForWalk=true
 }else if(!walking&&foldedForWalk){
  foldedForWalk=false
  if(byId('timeline').classList.contains('mini'))byId('minimize').click()
 }
 const strip=byId('walkViews')
 if(entering)strip.scrollLeft=0
 if(strip.dataset.current!==(walking&&walkPreset||'')){
  strip.dataset.current=walking&&walkPreset||''
  for(const button of strip.children){
   const selected=button.dataset.walkView===strip.dataset.current
   button.setAttribute('aria-current',String(selected))
   if(selected&&!entering)button.scrollIntoView({block:'nearest',inline:'nearest'})
  }
 }
 byId('walkToggle').setAttribute('aria-pressed',String(!!walking));
 byId('walkToggle').querySelector('span').textContent=walking?'보행 종료':'1인칭 보행';
 document.body.classList.toggle('night',night);
 clockUpdate(clock);
 byId('simple').checked=contextWhite;byId('lowTrees').checked=lowTrees;
 byId('reflections').checked=reflections;
 byId('eyeLevel').checked=eyeLevel;
 byId('face').checked=panel&&boards;
 byId('housing').checked=shell&&boards
 for(const key of Object.keys(COMMERCIAL_SCREENS))changeGridButton(byId('clip-'+key).querySelector('.pattern'),key)
 byId('kInfo').classList.toggle('usesMedia',!!kMedia)
 byId('playSun').innerHTML=icon(running?'pause':'play')+'<span>'+(running?'일시 정지':'재생')+'</span>';
 byId('playSun').setAttribute('aria-label',running?'일시 정지':'선택한 시각부터 재생');
 byId('playSun').title=byId('playSun').getAttribute('aria-label');
 if(![...byId('duration').options].some(o=>+o.value===seconds))byId('duration').add(new Option(seconds+'초',seconds));
 byId('duration').value=seconds;
 byId('sunRepeat').setAttribute('aria-pressed',String(repeat));
 byId('guide').setAttribute('aria-pressed',String(guide));
 byId('guide').textContent=guide?'패턴 끄기':'테스트 패턴';
 byId('formatHint').textContent='적용 중 · '+FORMATS[format].name+' · '+FORMATS[format].size.join(' × ');
 for(const el of list('[data-layer]'))el.checked=visible[el.dataset.layer];
 for(const el of list('[data-view]'))el.setAttribute('aria-current',String(current===el.dataset.view&&!moved));
 byId('moreViews').classList.toggle('selected',detailed.includes(current)&&!moved);
 byId('water').checked=water;byId('ring').checked=outline;
 byId('white').checked=white;byId('boards').checked=boards;
 if(moved)byId('tips').classList.add('done')
}
function syncCamera(){
 const rig=api.activeRig;
 const update=(id,value,text)=>{
  const input=byId(id);
  input.value=value;
  const outside=value<+input.min-1e-6||value>+input.max+1e-6;
  const status=outside?(id==='verticalFov'?'원본 화각':'표면 거리')+' · 조절 범위 밖':'';
  const limit=byId(id+'Limit');
  if(limit&&limit.textContent!==status)limit.textContent=status;
  input.toggleAttribute('data-outside',outside);
  input.setAttribute('aria-valuetext',status?text+' · '+status:text);
  byId(id+'Value').value=text
 };
 const d=api.controls.getDistance(),picked=Math.abs(d-api.settings.orbitDistance)>.001;
 update('orbitDistance',d,Number(d.toFixed(1))+' m');
 update('rotationSpeed',api.settings.rotationSpeed,api.settings.rotationSpeed.toFixed(1)+'×');
 update('verticalFov',api.camera.fov,Number(api.camera.fov.toFixed(1))+'°');
 byId('verticalFov').disabled=!!rig;
 byId('freeCamera').hidden=!rig;
 byId('cameraMode').textContent=api.settings.walking?'1인칭 보행 · 1.65 m':rig?rig.label+' · 보정':api.moved?'자유 시점':VIEWS[api.current].label;
 byId('cameraHelp').textContent=rig?'보정 구도와 PNG 출력을 유지하려면 이 시점에 머무르세요. 자유 시점에서 화각을 바꿀 수 있습니다.':picked?'선택한 표면을 중심으로 회전합니다. 확대하거나 축소하면 설정 거리 '+api.settings.orbitDistance+' m로 돌아갑니다.':'거리가 짧을수록 제자리에서 회전합니다. 표면을 더블클릭하면 그 지점을 중심으로 회전합니다.'
}
function jumpWalk(id){
 toggle(null)
 if(api.walkTo(id)===false)toast('현재 보행할 수 없는 위치입니다.')
}
function connect(){
 const pad=byId('walkStick');
 for(const [i,shot] of api.walkPresets.entries()){
  const key=i+1
  const title=shot.id==='plaza'&&api.memo?'청계광장 · 닷생본부 입구':
   shot.id==='kVision'?'루미미디어 앞 · K-VISION':shot.id==='studio'?'채널A 오픈스튜디오':shot.label
  byId('walkQuick').append(new Option(title,shot.id))
  const button=document.createElement('button')
  button.className='thumb';button.dataset.walkView=shot.id
  button.title=title+' ('+key+')'
  button.setAttribute('aria-label',title)
  button.setAttribute('aria-keyshortcuts',String(key))
  button.innerHTML='<img alt=""><kbd>'+key+'</kbd><span>'+shot.label+'</span>'
  button.querySelector('img').src=asset('assets/views/walk-'+shot.id+'.webp')
  button.onclick=()=>jumpWalk(shot.id)
  byId('walkViews').append(button)
 }
 byId('walkTo').onchange=e=>{jumpWalk(e.target.value);e.target.value=''};
 byId('walkToggle').onclick=()=>{toggle(null);api.walking(!api.settings.walking)};
 pad.onpointerdown=e=>{e.preventDefault();pad.setPointerCapture(e.pointerId);pad.onpointermove(e)};
 pad.onpointermove=e=>{
  if(!pad.hasPointerCapture(e.pointerId))return;
  const b=pad.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
  const scale=Math.max(30,Math.hypot(x,y));
  pad.style.setProperty('--x',x*28/scale+'px');pad.style.setProperty('--y',y*28/scale+'px');
  api.stick(x/scale,-y/scale)
 };
 pad.onlostpointercapture=()=>{pad.removeAttribute('style');api.stick(0,0)};
 const btn=id=>byId(id);
 for(const b of list('[data-view]'))b.onclick=()=>{
  chooseView(b.dataset.view);
  if(b.classList.contains('thumb'))b.scrollIntoView({inline:'nearest',block:'nearest',behavior:'smooth'})
 };
 for(const b of list('[data-day]'))b.onclick=()=>api.setTime(TIME[b.dataset.day]);
 btn('hour').oninput=e=>api.setTime(+e.target.value/60);
 btn('hour').onpointerdown=()=>api.pause();
 btn('duration').onchange=e=>api.duration(+e.target.value);
 btn('playSun').onclick=()=>api.settings.running?api.pause():api.play();
 btn('trafficPlay').onclick=()=>api.traffic.enabled(!api.traffic.state().running)
 btn('trafficSpeed').onchange=e=>api.traffic.rate(+e.target.value)
 btn('restart').onclick=()=>api.play(api.settings.seconds,true);
 btn('sunRepeat').onclick=()=>api.repeat(!api.settings.repeat);
 for(const [id,h]of [['sunrise',EVENTS.rise],['noon',EVENTS.noon],['sunset',EVENTS.set],['endDay',23]])btn(id).onclick=()=>api.setTime(h);
 btn('minimize').onclick=()=>{
  foldedForWalk=false
  const closed=btn('timeline').classList.toggle('mini');
  btn('minimize').setAttribute('aria-expanded',String(!closed));
  btn('minimize').innerHTML=icon(closed?'plus':'minus');
  btn('minimize').title=closed?'시간 조절창 펼치기':'시간 조절창 접기';
  btn('minimize').setAttribute('aria-label',btn('minimize').title);
  api.requestDraw()
 };
 btn('simple').onchange=e=>api.monochrome(e.target.checked);
 btn('lowTrees').onchange=e=>api.lowTrees(e.target.checked);
 btn('reflections').onchange=e=>api.reflections(e.target.checked);
 btn('eyeLevel').onchange=e=>api.eyeLevel(e.target.checked);
 btn('face').onchange=e=>api.face(e.target.checked);
 btn('housing').onchange=e=>api.housing(e.target.checked);
 newControls()
 btn('mapping').onchange=e=>{
  if(e.target.value==='auto'){
   const map=api.mapping.source?.image;
   api.format(inferMapping(map?.videoWidth||map?.width,map?.videoHeight||map?.height));
  }else api.format(e.target.value);
  if(api.settings.guide)api.view(FORMATS[api.settings.format].camera,false);
 };
 let beforeGuide=null;
 btn('guide').onclick=()=>{
  if(!api.settings.guide){
   beforeGuide=api.settings.format;
   if(btn('mapping').value==='auto'&&api.activeRig?.mode)api.format(api.activeRig.mode);
   api.guide(true);api.view(FORMATS[api.settings.format].camera,false);
  }else{
   api.guide(false);
   if(beforeGuide&&btn('mapping').value==='auto')api.format(beforeGuide);
   beforeGuide=null
  }
 };
 btn('goRig').onclick=()=>chooseView(FORMATS[api.settings.format].camera);
 btn('unfold').onclick=async()=>{
  const b=btn('unfold'),label=b.textContent,mode=api.settings.format;
  b.disabled=true;b.textContent='전개도 만드는 중…';
  try{
   await new Promise(r=>setTimeout(r,32));
   const link=document.createElement('a');
   link.href=URL.createObjectURL(await api.masterPNG());
   link.download='LUUX_'+mode+'_4728x5760.png';
   document.body.appendChild(link);link.click();link.remove();
   setTimeout(()=>URL.revokeObjectURL(link.href),20000);
   toast('LUUX 전개도를 저장했습니다.')
  }catch(e){toast(e.message)}
  finally{b.disabled=false;b.textContent=label}
 };
 for(const b of list('[data-tab]'))b.onclick=()=>toggle(b.dataset.tab);
 for(const b of list('[data-dismiss]'))b.onclick=()=>toggle(null);
 for(const input of list('[data-layer]'))input.onchange=()=>api.show(input.dataset.layer,input.checked);
 btn('scene').addEventListener('pointerdown',()=>{if(tab)toggle(null);btn('tips').classList.add('done')});
 const optional=layerDefs.slice(2).map(d=>d[0]);
 btn('isolate').onclick=()=>{
  api.show(['Donga','Ilmin'],true);api.show(optional,false);api.radius(false);api.view('front')
 };
 btn('isolateNew').onclick=()=>{api.show(['Lumi','Koreana'],true);api.show(LAYERS.filter(k=>k!=='Lumi'&&k!=='Koreana'),false);api.radius(false);api.view(tabsFor(api.current)==='Koreana'?'koreana':'lumi',false)}
 btn('isolateFour').onclick=()=>{api.show(['Donga','Ilmin','Lumi','Koreana'],true);api.show(layerDefs.slice(4).map(d=>d[0]),false);api.radius(false);api.view('city',false)}
 btn('showall').onclick=()=>{api.housing(false);api.show(LAYERS,true);api.boards(true);api.face(true);api.white(false);api.monochrome(false);api.reflections(true)};
 btn('white').onchange=e=>api.white(e.target.checked);
 btn('boards').onchange=e=>api.boards(e.target.checked);
 btn('water').onchange=e=>api.water(e.target.checked);
 btn('ring').onchange=e=>api.radius(e.target.checked);
 for(const id of ['orbitDistance','rotationSpeed','verticalFov']){
  const input=btn(id);
  const apply=value=>{api[id](value);syncCamera()};
  input.oninput=()=>apply(input.valueAsNumber);
  // The native thumb can already be at the limit for a wider preset or a
  // picked surface. Touching that same endpoint emits no input event.
  input.onpointerdown=e=>{
   if(input.disabled||e.button!==0||!input.hasAttribute('data-outside'))return;
   apply(input.valueAsNumber);
  };
  input.onkeydown=e=>{
   if(input.disabled||(e.key!=='Home'&&e.key!=='End'))return;
   e.preventDefault();
   apply(e.key==='Home'?+input.min:+input.max);
  };
 }
 btn('resetCamera').onclick=()=>{api.resetCamera();syncCamera()};
 btn('restoreView').onclick=()=>{api.view(api.current,false);syncCamera()};
 btn('freeCamera').onclick=()=>{api.freeCamera();syncCamera()};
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
   a.href=url;a.download='Cheonggye_'+api.current+'_'+hhmm(api.settings.time).replace(':','')+'KST.png';
   document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000);
   toast('PNG를 저장했습니다.')
  }catch(e){toast(e.message)}
  finally{btn('save').disabled=false}
 };
 for(const id of Object.keys(SCREENS))mediaEvents(id);
 document.addEventListener('keyup',e=>api.moveKey(e));
 document.addEventListener('keydown',e=>{
  // Embedded viewers only own movement shortcuts when the canvas has focus.
  if((!embed||e.target===api.renderer.domElement)&&api.moveKey(e)){
   e.preventDefault();return
  }
  if(e.key==='Escape'&&tab==='cameraSettings'){toggle(null);btn('cameraToggle').focus();return}
  if(e.metaKey||e.ctrlKey||e.altKey||e.target.isContentEditable||e.target.closest?.('textarea,select,input,[role="textbox"]'))return;
  const k=e.key.toLowerCase();
  if(k==='escape'){
   if(tab)toggle(null);else if(btn('interface').hidden)setMenu(true);
   return
  }
  if(embed)return;
  if(api.settings.walking&&/^[1-9]$/.test(k)){
   const shot=api.walkPresets[Number(k)-1]
   if(shot&&!e.repeat)jumpWalk(shot.id)
   return
  }
  if(k==='h'){setMenu(btn('interface').hidden);return}
  if(e.code==='KeyR'||k==='r'){api.view(api.current);return}
  if(k==='+'||k==='=')return api.zoom(.78);
  if(k==='-')return api.zoom(1.24);
  if(k==='p')return btn('save').click();
  if(k==='f')return btn('fullscreen').click();
  if(/^[1-9]$/.test(k))return chooseView([...major,'lumi','koreana'][+k-1]);
  if(btn('interface').hidden)return;
  if(k==='c')toggle('cameraSettings');
  if(k==='l')toggle('layers');
  if(k==='i')toggle('about');
  if(k==='m')toggle('media');
  if(k==='v')toggle('rigs');
 });
}
async function init(){
 if(location.protocol==='file:'&&!offline)throw Error('배포용 폴더는 웹 서버에서 열거나 동봉된 오프라인 HTML을 사용해 주세요.');
 const compass=byId('north').querySelector('svg');
 api=await mount(byId('scene'),{
  openStudio:{audience:params.get('onair')!=='0',exhibit:params.get('smile')!=='0',hangul:params.get('logo')==='hangul'},
  view:params.get('view'),night:params.get('night')==='1',
  time:params.has('time')?(params.get('time').includes(':')?params.get('time').split(':').reduce((h,m)=>Number(h)+Number(m)/60):+params.get('time')):undefined,
  simple:params.get('simple')==='1',lowTrees:params.has('trees')?params.get('trees')==='low':undefined,reflections:params.get('reflect')!=='0',eyeLevel:params.get('eye')!=='raw',
  seconds:Number(params.get('seconds'))||30,autoplay:params.get('play')==='1',repeat:params.get('repeat')==='1',
  sun:clockUpdate,traffic:trafficUpdate,framing,gate:frameGate,format:params.get('format'),guide:params.get('guide')==='1',
  error:problem,
  change:changed,
  focus:d=>toast('회전 중심 변경 · '+d.toFixed(1)+' m'),
  progress:(f,name)=>{
   byId('meter').style.transform='scaleX('+f+')';
   byId('activity').textContent=f===1?'준비 완료':(layerNames[name]||name)+' 불러오는 중';
   byId('percent').textContent=Math.round(f*100)+'%';
  },
  camera:(cam,aim)=>{
   if(tab==='cameraSettings'&&api)syncCamera();
   const angle=Math.atan2(cam.position.x-aim.x,cam.position.z-aim.z);
   compass.style.transform='rotate('+angle+'rad)';
  }
 });
 connect();
 if(params.has('format'))byId('mapping').value=api.settings.format;
 if(params.get('face')==='0'||api.current==='supports')api.face(false);
 if(params.get('housing')==='1')api.housing(true);
 if(params.get('solo')==='1'&&AVENUE[api.current])api.show(LAYERS.filter(k=>k!==AVENUE[api.current].site),false)
 if(params.get('radius')==='1')api.radius(true);
 if(params.get('white')==='1')api.white(true);
 if(params.get('boards')==='0')api.boards(false);
 if(params.get('water')==='0'||matchMedia('(prefers-reduced-motion: reduce)').matches)api.water(false);
 if(params.get('hide'))api.show(params.get('hide').split(',').filter(t=>LAYERS.includes(t)),false);
 if(!embed)mountDirector(api,toast)
 openStudioView(api,params.get('studio'));
 window.seoul200=api;
 document.documentElement.dataset.ready='true';
 byId('load').classList.add('done');setTimeout(()=>byId('load').hidden=true,560);
 if(!embed)setMenuInitial(params.get('ui')!=='0');
 api.requestDraw()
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

