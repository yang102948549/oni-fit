function createMusic(ctx,report){
 if(!ctx?.decodeAudioData || !ctx.createBufferSource)return createStream(ctx,report)
 const gain=ctx.createGain()
 gain.connect(ctx.destination)
 let loading,source,stream,started=0,offset=0,serial=0,level=0,duck=1,timer
 function apply(){
  gain.gain.setTargetAtTime(level*duck,ctx.currentTime,.025)
 }
 function mix(active,volume){
  level=volume*(active?1:.72)
  if(stream)return stream.mix(active,volume)
  apply()
 }
 async function play(active,volume){
  if(stream)return stream.play(active,volume)
  mix(active,volume)
  if(source)return
  const id=++serial
  try{
   loading??=fetch('./boombap.mp3').then(r=>{
    if(!r.ok)throw Error('BGM unavailable')
    return r.arrayBuffer()
   }).then(bytes=>ctx.decodeAudioData(bytes))
   const buffer=await loading
   if(id!==serial)return
   const node=ctx.createBufferSource()
   node.buffer=buffer
   // One audio-clock loop, without seeking or starting a new player each minute.
   node.loop=true
   node.loopEnd=buffer.duration
   node.connect(gain)
   const now=ctx.currentTime
   node.start(now,offset)
   started=now-offset
   source=node
  }catch{
   if(id!==serial)return
   loading=null
   try{
    stream=createStream(ctx,report)
    await stream.play(active,volume)
   }catch{report()}
  }
 }
 function stop(reset=false){
  serial++
  clearTimeout(timer)
  duck=1
  if(stream)return stream.stop(reset)
  if(source){
   offset=Math.max(0,ctx.currentTime-started)%source.buffer.duration
   source.stop()
   source.disconnect()
   source=null
  }
  if(reset)offset=0
 }
 function soften(duration){
  if(stream)return stream.soften(duration)
  clearTimeout(timer)
  duck=.4
  apply()
  timer=setTimeout(()=>{duck=1;apply()},duration*1000)
 }
 return {play,stop,mix,soften}
}
function createStream(ctx,report){
 const track=new Audio('./boombap.mp3')
 track.loop=true
 track.preload='auto'
 let level=0,duck=1,timer,serial=0,gain
 // Some mobile browsers only support element volume through Web Audio.
 track.volume=.5
 if(track.volume!==.5&&ctx){
  gain=ctx.createGain()
  ctx.createMediaElementSource(track).connect(gain).connect(ctx.destination)
 }
 function apply(){
  track.muted=level===0
  if(gain)gain.gain.setTargetAtTime(level*duck,ctx.currentTime,.04)
  else track.volume=level*duck
 }
 function mix(active,volume){
  level=volume*(active?1:.72)
  apply()
 }
 async function play(active,volume){
  const id=++serial
  mix(active,volume)
  try{
   if(track.error)track.load()
   await track.play()
  }catch{if(id===serial)report()}
 }
 function stop(reset=false){
  serial++
  track.pause()
  if(reset)track.currentTime=0
  clearTimeout(timer)
  duck=1
 }
 function soften(duration){
  clearTimeout(timer)
  duck=.4
  apply()
  timer=setTimeout(()=>{duck=1;apply()},duration*1000)
 }
 return {play,stop,mix,soften}
}
