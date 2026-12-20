// Two synchronized 24-bar stems at 96 BPM. Keep the breakbeat and thin the 808s and rolls during rest.
function createMusic(ctx,report){
 const master=ctx.createGain(),duck=ctx.createGain(),rhythm=ctx.createGain()
 master.connect(duck).connect(ctx.destination)
 rhythm.connect(master)
 let loading,started=0,offset=0,serial=0,sources=[]
 master.gain.value=0
 const ramp=(node,value,time=.04)=>node.gain.setTargetAtTime(value,ctx.currentTime,time)
 function mix(active,volume){
  ramp(rhythm,active ? 1 : .07)
  ramp(master,volume*(active ? .71 : .45))
 }
 async function play(active,volume){
  const id=++serial
  mix(active,volume)
  try{
   loading??=Promise.all(['pulse','drive'].map(async name=>{
    const response=await fetch('./'+name+'.mp3')
    if(!response.ok)throw Error(name)
    return ctx.decodeAudioData(await response.arrayBuffer())
   }))
   const buffers=await loading
   if(id!==serial)return
   const time=ctx.currentTime+.025
   started=time-offset
   sources=buffers.map((buffer,i)=>{
    const src=ctx.createBufferSource()
    src.buffer=buffer;src.loop=true;src.loopEnd=60
    src.connect(i?rhythm:master);src.start(time,offset)
    return src
   })
  }catch(e){loading=null;if(id===serial)report()}
 }
 function stop(reset=false){
  serial++
  if(sources.length)offset=Math.max(0,ctx.currentTime-started)%60
  if(reset)offset=0
  for(const src of sources)src.stop()
  sources=[]
  duck.gain.cancelScheduledValues(ctx.currentTime)
  duck.gain.value=1
 }
 function soften(duration){
  const t=ctx.currentTime
  duck.gain.cancelScheduledValues(t)
  ramp(duck,.26,.012)
  duck.gain.setTargetAtTime(1,t+duration,.09)
 }
 return {play,stop,mix,soften}
}
