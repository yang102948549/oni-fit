function createMusic(ctx,report){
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
