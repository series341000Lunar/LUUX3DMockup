import fs from 'node:fs'
import assert from 'node:assert/strict'
import {join} from 'node:path'

// All changes apply to the edition builder's isolated copy. Fail a build
// instead of silently losing a hook when the common editor changes.
export function installTour(dst){
 const viewer='architecture/viewer/src/'
 fs.copyFileSync(new URL('../connect/a2/score.m4a',import.meta.url),join(dst,'source/public/3d/assets/score.m4a'))
 fs.cpSync(new URL('../connect/',import.meta.url),join(dst,viewer,'connect'),{recursive:true})
 function patch(name,edits){
  const file=join(dst,name)
  let js=fs.readFileSync(file,'utf8')
  for(const [pattern,value] of edits){
   assert.equal(js.split(pattern).length,2,'Check tour hook '+name+' '+pattern)
   js=js.replace(pattern,()=>value)
  }
  fs.writeFileSync(file,js)
 }
 for(const file of ['tour-player.js','tour-player.css','tour-scene.js','Seoul-Dots.json','tour-host.js']){
  fs.copyFileSync(new URL(file,import.meta.url),join(dst,file==='tour-host.js'?'source/src/':viewer,file))
 }
 patch('source/tools/build.mjs',[
  ["files['district.json']=", "files['assets/score.m4a']=url('3d/assets/score.m4a','audio/mp4')\n files['district.json']="]
 ])
 patch('source/src/city.js',[
  ["frame.setAttribute('allow','fullscreen')","frame.setAttribute('allow','fullscreen; autoplay')"]
 ])
 fs.copyFileSync(new URL('a2-export.js',import.meta.url),join(dst,'source/src/a2-export.js'))
 patch('source/src/movie.js',[
  ["import {Input,", "import {attachScore} from './a2-export.js'\nimport {Input,"],
  ["count,preview=false},inputs", "count,preview=false,score},inputs"],
  ['let encoder','let encoder,audio'],
  ['await output.start()', 'if(score)audio=await attachScore(score,output,cleanup,signal)\n   await output.start()'],
  ['progress(i+1,total,n/d)', 'if(audio)await audio((i+1)*d/n,i===total-1)\n   progress(i+1,total,n/d)']
 ])
 patch('source/src/film-panel.js',[
  ['export function filmPanel(', 'presets.a2=[...presets.r12,2475,2505,2550,2655,2670]\nexport function filmPanel(']
 ])
 patch('source/index.html', [['id="filmStars" hidden','id="filmStars"']])
 patch('source/src/main.js',[
  ["import {movie}", "import {installTourHost} from './tour-host.js'\nimport {movie}"],
  ["$('filmTrack').value='still'", "if(program?.a2Score)program.filmVersion='a2'\n $('filmTrack').value=program?.a2Score?'timeline':'still'"],
  ['if(!window.showDirectoryPicker)return', `const withScore=useTrack()&&program.a2Score&&!config.count
 $('filmType').querySelector('option[value=mp4]').textContent=withScore?'H.264 MP4 · A2 사운드':'H.264 MP4 · 무음'
 if(!window.showDirectoryPicker)return`],
  ["await city.film('guide',{aspect:w/h})", `if(!preview&&config.format==='mp4'&&useTrack()&&program.a2Score&&!config.count){
    config.score=await window.luuxStudio.camera('scoreURL')
    if(!config.score)throw Error('A2 사운드를 읽을 수 없습니다.')
   }
   await city.film('guide',{aspect:w/h})`],
  ['display().catch(e=>','installTourHost(window.luuxStudio,toast)\ndisplay().catch(e=>']
 ])
 patch('source/tools/bridge.js',[
  ['active=next;', 'if(!next)viewer.director?.leaveTour()\n  active=next;']
 ])
 patch(viewer+'camera-track.js',[
  ['return {start,heights,take:{mode,name:',`const cue=s.cue
  if(cue!==undefined&&!['city','wall','flight','posted','finale','connect','revision','r3','r4','r5','r6','r7','r8','r9','r9b','r10','r11','r12','a2'].includes(cue))fail('전광판 연출을 확인하세요.')
  const newClock=cue==='a2'||cue==='r4'||cue==='r5'||cue==='r6'||cue==='r7'||cue==='r8'||cue==='r9'||cue==='r9b'||cue==='r10'||cue==='r11'||cue==='r12'
  const hasClock=cue==='connect'||cue==='revision'||cue==='r3'||newClock
  const connectOffset=hasClock?number(s.connectOffset??0,newClock?-27.5:cue==='r3'?-25:-21,cue==='a2'?62.5:cue==='r12'?55:cue==='r11'?65:cue==='r10'?50:(cue==='r9'||cue==='r9b')?47.3:cue==='r8'?43.5:cue==='r7'?38.5:cue==='r6'?36.5:newClock?35.5:cue==='r3'?31:29,'닷츠 시퀀스 시작점'):undefined
  const safeWidth=s.safeWidth===undefined?0:number(s.safeWidth,0,1.8,'세로 구도')
  return {start,heights,take:{...(cue?{cue}:{}),...(hasClock?{connectOffset}:{}),...(safeWidth?{safeWidth}:{}),mode,name:`],
  ['return b&&frame>a.frame?mix(a.hour,b.hour,','return !project.sunStep&&b&&frame>a.frame?mix(a.hour,b.hour,'],
  ['const trafficAt=frame=>project.trafficEnabled?traffic.at(frame):{seconds:0,speed:0}',`const origin=data.trafficOrigin==null?0:number(data.trafficOrigin,0,3600,'교통 시작 시각')
 if(origin)project.trafficOrigin=origin
 if(data.sunStep===true)project.sunStep=true
 const trafficTime=segments.every(x=>x.take.cue==='r10'||x.take.cue==='r11'||x.take.cue==='r12'||x.take.cue==='a2')?traffic10(traffic.at,hz(data.fps)):
   segments.every(x=>x.take.cue==='r9b')?trafficB(traffic.at,hz(data.fps)):
   segments.every(x=>x.take.cue==='r9')?trafficClock(traffic.at,hz(data.fps)):traffic.at
 function trafficAt(frame){
  if(!project.trafficEnabled)return {seconds:0,speed:0}
  const value=trafficTime(frame)
  return origin?{...value,seconds:value.seconds+origin}:value
 }`],
  ['return {project,total,segments,at,hourAt,trafficAt,seconds:total/hz(data.fps)}',`function sample(frame){
  const pose=at(frame),effect=segments[pose.index].take.cue, cue=effect==='a2'?'r12':effect
  if(cue)pose.show={effect,safeWidth:segments[pose.index].take.safeWidth||0,time:(segments[pose.index].start+pose.local)/hz(data.fps),local:(segments[pose.index].take.connectOffset||0)+pose.local/hz(data.fps)}
  if(cue==='r4'||cue==='r5'||cue==='r6'||cue==='r7'||cue==='r8'||cue==='r9'||cue==='r9b'||cue==='r10'||cue==='r11'||cue==='r12'){
   Object.assign(pose.show,effect==='a2'?a2Clock(pose.show.local):cue==='r12'?twelfthClock(pose.show.local):cue==='r11'?eleventhClock(pose.show.local):cue==='r10'?tenthClock(pose.show.local):cue==='r9b'?ninthBClock(pose.show.local):cue==='r9'?ninthClock(pose.show.local):cue==='r8'?eighthClock(pose.show.local):cue==='r7'?seventhClock(pose.show.local):cue==='r6'?sixthClock(pose.show.local):outputClock(pose.show.local))
   // The third edit samples a fractional frame across the R2 cut at
   // R689. Both sides are 1:1, so keep the true time on that interval.
   const f=pose.show.revision
   if((cue==='r5'||cue==='r6'||cue==='r7'||cue==='r8'||cue==='r9'||cue==='r9b'||cue==='r10'||cue==='r11'||cue==='r12')&&f>689&&f<690)pose.show.local=(f-630)/30
  }
  if(cue==='r3')Object.assign(pose.show,masterClock(pose.show.local))
  if(cue==='revision'){
   pose.show.revision=revisionFrame(pose.show.local)
   pose.show.local=(reference(pose.show.revision)-630)/30
  }
  if(((cue==='connect'&&pose.show.local>=5)||((cue==='revision'||cue==='r3'||cue==='r4'||cue==='r5'||cue==='r6'||cue==='r7'||cue==='r8'||cue==='r9'||cue==='r9b'||cue==='r10'||cue==='r11'||cue==='r12')&&pose.show.revision>=736))&&pose.lookAt)pose.show.focus=Math.hypot(...pose.eye.map((n,i)=>n-pose.lookAt[i]))
  return pose
 }
 return {project,total,segments,at:sample,hourAt,trafficAt,seconds:total/hz(data.fps)}`]
 ])
 fs.appendFileSync(join(dst,viewer,'camera-track.js'),"\nimport {revisionFrame,reference} from './connect/revision/timing.js'\nimport {masterClock} from './connect/r3/timing.js'\nimport {outputClock} from './connect/r4/timing.js'\nimport {sixthClock} from './connect/r6/timing.js'\nimport {seventhClock} from './connect/r7/program.js'\nimport {eighthClock} from './connect/r8/program.js'\nimport {ninthClock,trafficClock} from './connect/r9/program.js'\nimport {a2Clock} from './connect/a2/program.js'\nimport {twelfthClock} from './connect/r12/program.js'\nimport {eleventhClock} from './connect/r11/program.js'\nimport {tenthClock,traffic10} from './connect/r10/program.js'\nimport {ninthBClock,trafficB} from './connect/r9/retime.js'\n")
 patch(viewer+'director.js',[
  ["import {compile,", "import {mountTour} from './tour-player.js'\nimport {hasA2Score} from './connect/a2/program.js'\nimport {compile,"],
  ['const el=panel(),ctl=api.shotControl','let tour,previewTotal=0\n const el=panel(),ctl=api.shotControl'],
  ['const info=()=>({frame,total:', 'const info=()=>({frame,...(hasA2Score(track)?{a2Score:true}:{}),total:'],
  ['playing=false;cancelAnimationFrame(raf)', 'tour?.sound.pause();playing=false;cancelAnimationFrame(raf)'],
  ['pause();show(n);return info()', 'pause();show(n);if(hasA2Score(track))tour.sound.seek(frame);return info()'],
  ['const t0=performance.now(),base=frame', 'const t0=performance.now(),base=frame,readScore=hasA2Score(track)?tour.sound.play(frame):null'],
  ['const n=base+Math.floor((now-t0)', 'const n=readScore?readScore():base+Math.floor((now-t0)'],
  ['if(n>=track.total-1)pause()', 'if(n>=track.total-(readScore?0:1))pause()'],
  ['disposeLayout:layout.dispose', 'disposeLayout(){tour.sound.dispose();layout.dispose()}'],
  ['function change(data,next=frame,apply=true,remember=true){',`function change(data,next=frame,apply=true,remember=true){
  if(tour?.active())throw Error('자동 시연을 종료하거나 연출에서 열어 주세요.')`],
  ["$('ctPlay').innerHTML=playIcon","$('ctPlay').innerHTML=playIcon;tour?.sync()"],
  ['function update(){',`function update(){
  tour?.sync()
  if($('ctSceneCue'))$('ctSceneCue').value=track.project.takes[current()]?.cue||''`],
  ['const commands={',`function preview(data){
  busy()
  const next=compile(data,ctl.getTerrain)
  const previous={track,frame,open:!el.hidden,layout:layout.active(),folded:el.classList.contains('folded'),playing}
  previewTotal=track.total
  const restoreScene=ctl.checkpoint()
  toggle(false)
  track=next;frame=0;redraw()
  return ()=>{
   pause()
   track=previous.track;frame=previous.frame;previewTotal=0
   redraw()
   if(previous.open){
    toggle(true)
    if(!previous.layout)layout.show(false)
    if(previous.folded)fold(true)
   }
   restoreScene()
   if(previous.playing&&previous.open)play()
  }
 }
 const commands={
  visit:id=>tour.visit(id),leaveTour:()=>tour.finish(),tourProject:()=>tour.project(),scoreURL:()=>hasA2Score(track)?tour.scoreURL():null,`],
  ['const director={...commands',`tour=mountTour(api,{...commands,preview,hadProject:()=>previewTotal>0,
  setCue:value=>safe(()=>edit(t=>{if(value)t.cue=value;else delete t.cue}))
 },toast)
 const director={...commands`],
  ['if(playing&&!el.contains(e.target))pause()', 'if(playing&&!tour.active()&&!el.contains(e.target))pause()']
 ])
 patch(viewer+'seoul.js',[
  ["import {makeHover}", "import {setStarQuality} from './connect/star-quality.js'\nimport {tourScene} from './tour-scene.js'\nimport {makeHover}"],
  ["const shotControl={",`let staging
 const shotControl={
  warmConnect(){render()},
  checkpoint(){
   const state={current,moved,tracked,foot:foot&&{...foot},backup,clipOrigin,beforeNight,
    disabled:LAYERS.filter(id=>groups[id]&&!settings.visible[id]),outline:settings.outline,
    contextWhite:settings.contextWhite,
    facade:{white:settings.white,boards:settings.boards,shell:settings.shell,panel:settings.panel},
    eye:camera.position.clone(),target:controls.target.clone(),up:camera.up.clone(),q:camera.quaternion.clone(),
    near:camera.near,fov:camera.fov,enabled:controls.enabled,hour:settings.time,sun:!!timeline,selectedHour,
    traffic:traffic.state(),walkPreset:settings.walkPreset}
   pause()
   const oldPause=pausedAt
   beforeNight=null;stopMoving()
   prizes.dismiss();memo?.close()
   if(state.disabled.length)show(state.disabled,true)
   if(state.outline)radius(false)
   if(state.contextWhite)monochrome(false,false)
   Object.assign(settings,{white:false,boards:true,shell:false,panel:true})
   refreshFacades()
   if(document.pointerLockElement===canvas)document.exitPointerLock()
   return ()=>{
    stopMoving();motion=null
    current=state.current;moved=state.moved;tracked=state.tracked;foot=state.foot;backup=state.backup
    clipOrigin=state.clipOrigin;beforeNight=state.beforeNight
    settings.walking=!!foot;settings.walkPreset=state.walkPreset
    camera.position.copy(state.eye);camera.up.copy(state.up);camera.quaternion.copy(state.q)
    controls.enabled=state.enabled;controls.target.copy(state.target)
    camera.fov=state.fov;camera.near=state.near;camera.updateProjectionMatrix()
    if(tracked)projectShot(camera,tracked)
    setTime(state.hour);selectedHour=state.selectedHour;pausedAt=oldPause
    if(state.sun)play()
    if(state.disabled.length)show(state.disabled,false)
    if(state.contextWhite)monochrome(true,false)
    if(state.outline)ring.visible=settings.outline=true
    Object.assign(settings,state.facade)
    refreshFacades()
    traffic.sample(state.traffic.seconds,true);traffic.cue(state.traffic.cued?state.traffic:null)
    onAir.restore();hover.restore();popScene?.restore()
    notify();requestDraw()
   }
  },`],
  ['if(options.simple)monochrome(true);',`staging=tourScene({groups,screens,mapping,onAir,hover,popScene,materials,renderer})
 if(options.simple)monochrome(true);`],
  ['c.fov=pose.fov;c.near=pose.near;c.updateProjectionMatrix()',`c.fov=pose.fov;c.near=pose.near;c.updateProjectionMatrix()
  if(pose.show?.safeWidth>c.aspect){
   const zoom=Math.max(c.aspect/pose.show.safeWidth,Math.tan(Math.PI*pose.fov/360)/Math.tan(Math.PI*108/360))
   c.projectionMatrix.elements[0]*=zoom
   c.projectionMatrix.elements[5]*=zoom
  }`],
  ['function render(clean=false){',`function render(clean=false){
  if(tracked?.show&&staging)return staging.render(tracked.show,camera,()=>renderView(clean))
  return renderView(clean)
 }
 function renderView(clean=false){`],
  ['if(performing)onAir.live(now);if(hover.active){hover.live(now);popScene?.live(now)}',`if(!tracked?.show){
    if(performing)onAir.live(now);if(hover.active){hover.live(now);popScene?.live(now)}
   }`],
  ['if(session.sequence){','let showCue=tracked?.show\n    if(session.sequence){'],
  ['const pose=session.sequence(time),eye=session.eye','const pose=session.sequence(time),eye=session.eye;showCue=pose.show'],
  ['projectShot(eye,pose)','eye.aspect=showCue?w/h:camera.aspect;projectShot(eye,pose)'],
  ['eye.projectionMatrix.premultiply(new T.Matrix4().makeScale(session.x,session.y,1))','if(!showCue)eye.projectionMatrix.premultiply(new T.Matrix4().makeScale(session.x,session.y,1))'],
  ['const drawSample=()=>{','if(session.quality)setStarQuality(reference?undefined:session.quality)\n    const drawSample=()=>{'],
  ['session.quality?.dispose?.()', 'if(session.quality)setStarQuality()\n   session.quality?.dispose?.()'],
  ['previews.update(session.eye)', 'staging.render(showCue,session.eye,()=>{\n    previews.update(session.eye)'],
  ['renderer.render(scene,camera);','if(staging)staging.paint(scene,camera,tracked?.show);else renderer.render(scene,camera);'],
  ['else renderer.render(scene,session.eye)','else staging.paint(scene,session.eye,showCue)\n    })'],
  ['ctx.drawImage(canvas,0,0)',`ctx.drawImage(canvas,0,0)
    // The iris has fully masked the city. The last card has no map content.
    if(showCue?.r9Frame<90)ctx.globalAlpha=staging.exposure(showCue.r9Frame)
    if(showCue?.r8Frame>=2004)return surface.transferToImageBitmap()
    if(showCue?.r8Frame>=1980)ctx.globalAlpha=1-T.MathUtils.smoothstep(showCue.r8Frame,1980,1990)`],
  ['ctx.drawImage(canvas,0,0,w,h);',`ctx.drawImage(canvas,0,0,w,h);
   if(tracked?.show?.r9Frame<90)ctx.globalAlpha=staging.exposure(tracked.show.r9Frame)
   if(tracked?.show?.r8Frame>=2004)return new Promise((resolve,reject)=>target.toBlob(b=>b?resolve(b):reject(Error('PNG 저장에 실패했습니다.')),'image/png'));
   if(tracked?.show?.r8Frame>=1980)ctx.globalAlpha=1-T.MathUtils.smoothstep(tracked.show.r8Frame,1980,1990);`],
  ['pedestrians.dispose();','staging?.dispose();pedestrians.dispose();']
 ])
}
