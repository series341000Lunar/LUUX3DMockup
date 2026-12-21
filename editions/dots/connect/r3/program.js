import flight from './Flight.json' with {type:'json'}
import toss from './Toss.json' with {type:'json'}
import rise from './Rise.json' with {type:'json'}
import {hours,launch,last} from './timing.js'

export function masterProgram(r2){
 const prev=r2.takes
 // The authoring cameras are independent. Preserve the R2 chase, all four
 // street encounters, rooftop jumping wave and the original LED match.
 const flightEnd={...prev[0],name:'Felipe · breakout',frames:20,
  keys:prev[0].keys.filter(k=>k.frame>=670).map(k=>({...k,frame:k.frame-670}))}
 if(flightEnd.keys[0]?.frame!==0)throw Error('Missing R670 match')
 const sources=[...flight.takes,flightEnd,...prev.slice(1,9),...toss.takes,prev[10],...rise.takes,prev[17]]
 const durations=[470,200,120,20,46,116,18,45,45,54,48,5,100,39,224,130]
 let offset=0
 const takes=sources.map((take,i)=>{
  if(take.frames!==durations[i])throw Error('Unexpected R3 shot at '+offset)
  const name=String(i+1).padStart(2,'0')+' · '+take.name.replace(/^\d+\s*·\s*/,'')
  const track={...take,name,cue:'r3',connectOffset:(offset-launch)/30}
  offset+=track.frames
  return track
 })
 if(offset!==last+1)throw Error('Incomplete R3 timeline')
 // The junction is red at M0. Traffic advances continuously across cuts.
 return {...r2,takes,sun:hours.map(k=>({...k})),sunStep:true,trafficOrigin:57.5}
}
