import {Input,BlobSource,MP4,EncodedAudioPacketSource,EncodedPacketSink} from 'mediabunny'

// Copy the mastered AAC packets, including the negative priming timestamp
// and the shortened last packet. Never record the speakers or the live clock.
export async function attachScore(url,output,cleanup,signal){
 const response=await fetch(url,{signal})
 if(!response.ok)throw Error('A2 사운드를 읽을 수 없습니다.')
 const mix=new Input({source:new BlobSource(await response.blob()),formats:[MP4]})
 cleanup.push(()=>mix.dispose())
 const track=await mix.getPrimaryAudioTrack()
 const decoderConfig=await track?.getDecoderConfig()
 if(!decoderConfig?.codec.startsWith('mp4a.')||decoderConfig.sampleRate!==48000||
    decoderConfig.numberOfChannels!==2||Math.abs(await track.computeDuration()-90)>1/48000){
  throw Error('A2 사운드 형식을 확인하세요.')
 }
 const audio=new EncodedAudioPacketSource('aac')
 output.addAudioTrack(audio)
 const packets=new EncodedPacketSink(track).packets()
 cleanup.push(()=>packets.return())
 let pending=await packets.next()
 return async(until,final)=>{
  while(!pending.done&&(final||pending.value.timestamp<until)){
   signal.throwIfAborted()
   await audio.add(pending.value,{decoderConfig})
   pending=await packets.next()
  }
  if(final)audio.close()
 }
}
