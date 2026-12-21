const $=id=>document.getElementById(id)
const levels=['core','glow','rays','radius']
const field=k=>$('film'+k[0].toUpperCase()+k.slice(1))
const presets={
 r9b:[785,959,1308,1561,1852,2093,2145,2190],
 r12:[0,60,408,899,1145,1228,1266,1272,1278,1294,1308,1374,1425,1454,1467,1487,1518,1545,1582,1622,1750,2083,2324,2421],
 r11:[0,60,408,899,1145,1228,1266,1294,1374,1425,1485,1530,1610,1659,1700,1735,1776,1820,1920,2050,2178,2383,2624,2721],
 r10:[408,752,899,1145,1207,1217,1258,1308,1374,1422,1485,1642,1933,2174,2204,2271]
}
export function filmPanel(refresh,trackControls){
 const enable=$('filmDev'),tools=$('filmTools'),frame=$('filmFrame'),range=$('filmRange')
 const pair=$('filmPair'),ab=$('filmAB'),stars=!$('filmStars').hidden
 let saved,program,shots=[]
 function light(values){
  levels.forEach((key,i)=>field(key).value=values[i])
 }
 function restore(){
  if(saved){
   for(const [id,value] of Object.entries(saved))$(id).value=value
   saved=null
   trackControls()
  }
  $('filmRate').disabled=false
  tools.hidden=true
  enable.checked=false
  light([1,1,1,1])
  $('filmSamples').value='4';range.value='one'
 }
 function open(inCity,track){
  restore()
  $('filmDevRow').hidden=!inCity
  program=track
  selectShots(presets[program?.filmVersion]??[])
  frame.value=program?.frame??0
 }
 enable.onchange=()=>{
  if(enable.checked){
   saved=Object.fromEntries(['filmTrack','filmSize','filmW','filmH','filmType','filmRate','filmLength','seqRate','filmEnd'].map(id=>[id,$(id).value]))
   if(program)$('filmTrack').value='timeline'
   $('filmType').value='png'
   frame.value=program?.frame??0
   trackControls()
   tools.hidden=false
  }else restore()
  refresh()
 }
 $('filmUHD').onclick=()=>{
  $('filmSize').value='3840';$('filmType').value='png'
  if(program)$('filmTrack').value='timeline'
  trackControls();refresh()
 }
 $('filmSoft').onclick=()=>{light([.9,1.05,.95,1]);refresh()}
 $('filmReset').onclick=()=>{light([1,1,1,1]);refresh()}
 function selectShots(frames){
  shots=frames
  $('filmShots').replaceChildren()
  for(const n of shots){
   const button=document.createElement('button')
   button.textContent='N'+String(n).padStart(4,'0')
   button.onclick=()=>{frame.value=n;refresh()}
   $('filmShots').append(button)
  }
 }
 function sync(config){
  if(!enable.checked)return
  const timeline=program&&$('filmTrack').value==='timeline'
  if(timeline)$('filmRate').value=String(program.fps)
  $('filmRate').disabled=!!timeline
  const fps=timeline?program.fps:config.fps
  const length=timeline?program.total:Math.ceil(config.seconds*(fps===29.97?30000/1001:fps===59.94?60000/1001:fps)-1e-8)
  if(fps)frame.max=Math.max(0,length-1)
  else frame.removeAttribute('max')
  range.querySelector('[value="all"]').textContent=fps?'전체 · '+length+'f':'전체'
  $('filmShots').hidden=!(stars&&timeline&&shots.length)
  for(const [i,b] of Array.from($('filmShots').children).entries()){
   b.disabled=shots[i]>=length
   b.setAttribute('aria-pressed',String(shots[i]===frame.valueAsNumber))
  }
  return length
 }
 function configure(config,preview=false){
  if(!enable.checked||$('filmDevRow').hidden)return
  const length=sync(config)
  if(program&&$('filmTrack').value==='timeline')config.fps=program.fps
  const quality={samples:+$('filmSamples').value}
  if(stars)for(const key of levels){
   const node=field(key)
   if(!node.checkValidity()||!Number.isFinite(node.valueAsNumber))throw Error('개발자 옵션 값을 확인하세요.')
   quality[key]=node.valueAsNumber
  }
  config.quality=quality
  if(preview||range.value!=='all'){
   if(!frame.checkValidity()||!Number.isInteger(frame.valueAsNumber))throw Error('프레임을 확인하세요.')
   config.start=frame.valueAsNumber
   config.count=preview||range.value==='one'?1:30
  }
  return Math.min(config.count??length,length-(config.start||0))
 }
 function view(which){
  for(const id of ['filmSplit','filmA','filmB'])$(id).setAttribute('aria-pressed',String(which===id))
  pair.firstElementChild.hidden=which==='filmB'
  pair.lastElementChild.hidden=which==='filmA'
 }
 for(const id of ['filmSplit','filmA','filmB'])$(id).onclick=()=>view(id)
 $('filmZoom').onclick=()=>{
  const native=pair.classList.toggle('native')
  if(native&&!pair.firstElementChild.hidden&&!pair.lastElementChild.hidden)view('filmB')
  $('filmZoom').setAttribute('aria-pressed',String(native))
  if(native){
   pair.scrollLeft=(pair.scrollWidth-pair.clientWidth)/2
   pair.scrollTop=(pair.scrollHeight-pair.clientHeight)/2
  }
 }
 $('filmBack').onclick=()=>ab.close()
 function release(){
  for(const id of ['filmBefore','filmAfter'])$(id).width=$(id).height=0
 }
 ab.onclose=release
 function show({start,w,h,quality}){
  pair.classList.remove('native');$('filmZoom').setAttribute('aria-pressed','false')
  view('filmSplit')
  $('filmCaption').textContent='N'+String(start).padStart(4,'0')+' · '+w+' × '+h+' · '+quality.samples+'×'
  ab.showModal()
 }
 return {open,restore,configure,release,show}
}
