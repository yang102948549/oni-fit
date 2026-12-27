const {schedule,duration}=require('./docs/timer.js')
const assert=require('node:assert/strict')
for(const v of [[10,30,10,9,1,0],[10,30,10,9,2,60],[0,1,0,1,1,0],[0,3,0,2,3,7]]){
 const p=schedule(v)
 assert.equal(p.reduce((n,s)=>n+s.time,0),duration(v)+v[0])
 assert.equal(p.at(-1).name,v[2]?'휴식':'운동')
 assert.equal(p.filter(s=>s.name==='세트 간 휴식').length,v[5]?v[4]-1:0)
 assert.ok(p.every(s=>s.time>0))
}
assert.equal(duration([10,30,10,9,2,60]),780)
assert.equal(duration([10,30,10,9,1,0]),360)
function workCues(rounds,sets){
 return schedule([5,20,10,rounds,sets,30]).filter(p=>p.name==='운동').map(p=>p.cue)
}
assert.deepEqual(workCues(2,2),['Go!','Go!','Last set! Go!','Go!'])
assert.deepEqual(workCues(1,3),['Go!','Go!','Last set! Go!'])
assert.deepEqual(workCues(2,1),['Go!','Last round! Go!'])
assert.deepEqual(workCues(1,1),['Go!'])
const vm=require('node:vm'),fs=require('node:fs')
const read=name=>fs.readFileSync('docs/'+name,'utf8')
async function checkAudio(){
 let track,errors=0
 class Audio{
  constructor(url){track=this;assert.ok(fs.existsSync('docs/'+url))}
  play(){this.playing=true}
  pause(){this.playing=false}
 }
 const music=vm.runInNewContext(read('music.js')+';createMusic',{Audio,clearTimeout,setTimeout})(null,()=>errors++)
 await music.play(true,.55)
 assert.equal(track.volume,.55)
 assert.ok(track.playing&&track.loop)
 music.mix(false,.55)
 assert.ok(track.volume>0&&track.volume<.55)
 music.stop(true)
 assert.equal(track.currentTime,0)
 assert.equal(track.playing,false)
 track.play=()=>Promise.reject()
 await music.play(true,.55)
 assert.equal(errors,1)
 const self={registration:{scope:'https://example.org/'}}
 const hit={url:self.registration.scope+'boombap.mp3',blob:async()=>new Blob([fs.readFileSync('docs/boombap.mp3')])}
 const caches={open:async()=>({match:async()=>hit})}
 vm.runInNewContext(read('sw.js'),{self,caches,Response})
 let result
 self.onfetch({request:new Request(hit.url,{headers:{Range:'bytes=0-1'}}),respondWith:r=>result=r})
 const res=await result
 assert.equal(res.status,206)
 assert.equal((await res.arrayBuffer()).byteLength,2)
 const prefs=read('index.html').split('<dialog id="prefs">')[1].split('</dialog>')[0]
 for(const id of ['music','listen','volume'])assert.ok(prefs.includes('id="'+id+'"'))
}
checkAudio().catch(e=>{console.error(e);process.exitCode=1})
