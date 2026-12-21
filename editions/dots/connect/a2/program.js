import {duration as body,twelfthClock} from '../r12/program.js'
import {origin} from '../r4/timing.js'
import {snap} from '../revision/timing.js'

// Keep the 16 shots and all their offsets intact. The last pose is held
// during a separate shot, so appending the credits cannot retime a spline.
export const duration=2700
export const logoEnd=body+30, titleIn=logoEnd+45, titleOut=titleIn+90, black=titleOut+30

export function a2Program(r12){
 const takes=r12.takes.map(t=>({...t,cue:'a2'}))
 const last=takes.at(-1)
 const key={...last.keys.at(-1),frame:0,ease:'hold'}
 if(r12.fps!==30||takes.reduce((n,t)=>n+t.frames,0)!==body||black+30!==duration)throw Error('Invalid A2 edit')
 takes.push({...last,name:'17 · End credits',connectOffset:(body-origin)/30,frames:duration-body,keys:[key]})
 return {...r12,takes}
}

export function a2Clock(local){
 const n=Math.max(0,Math.min(duration-1,snap(origin+30*local)))
 return {...twelfthClock((Math.min(body-1,n)-origin)/30),a2Frame:n}
}

// The approved MP4 has a frame of black at the joint, 90 fully lit
// frames, then 30 intermediate intensities and 30 pure black frames.
export function opacity(n){
 if(n<logoEnd)return Math.min(1,(logoEnd-n)/30)
 if(n<titleIn)return (n-logoEnd)/45
 if(n<titleOut)return 1
 return Math.max(0,(black-n)/31)
}

// The fixed score is valid for camera edits, but not for a retimed cut.
export function hasA2Score(track){
 return track.total===duration&&track.project.fps===30&&track.segments.every(({take,start})=>
  take.cue==='a2'&&snap(take.connectOffset*30+origin)===start)
}
