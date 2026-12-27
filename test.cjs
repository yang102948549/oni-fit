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
