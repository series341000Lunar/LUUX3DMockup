// The two plaza views share a standing point. Targets for curved LED faces
// are fitted to the projected bounds of the front-facing part of the mesh.
export function walkingShots(rigs,avenue,event){
 const sweet=rigs.mockSweet,back=rigs.mockNight
 const corner=avenue.lumiPlaza.eye
 const entrance=[58.831414961939025,33.57672719348965] // walkable side of the plaza gate
 const shots=[
  {id:'start',label:'시작 시점',at:[-84.25,110],target:sweet.target,fov:sweet.fov},
  {id:'backNight',label:'Back Night',at:[back.eye[0],back.eye[2]],target:[-10.723,52.776,-7.266],fov:back.fov,hour:20.55},
  {id:'studio',label:'오픈스튜디오',at:[-16.197547,.937934],target:[-12.072,1.884,-2.605],fov:64},
  {id:'lumi',label:'루미미디어',at:[corner[0],corner[2]],target:[-123.519,22.854,-124.965],fov:49},
  {id:'kVision',label:'K-VISION',at:[corner[0],corner[2]],target:[-101.292,52.925,106.676],fov:31},
  {id:'bridge',label:'모전교 위',at:[122,38],target:[3.091,54.703,-1.676],fov:42}
 ]
 const plaza={id:'plaza',label:'청계광장',at:entrance,
  target:event?[47.37,4.435,31.25]:[-1.91,7.5,29.02],fov:event?74:58}
 shots.splice(event?0:5,0,plaza)
 return shots
}
