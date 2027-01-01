'use strict'
const $=id=>document.getElementById(id)
const symbols={
 play:'<path d="M6 3Q6 1 8 2L22 11Q23 12 22 13L8 22Q6 23 6 21Z"/>',
 pause:'<rect x="5" y="2" width="5" height="20" rx="2"/><rect x="14" y="2" width="5" height="20" rx="2"/>',
 stop:'<rect x="3" y="3" width="18" height="18" rx="4"/>',
 mode:'<path fill="none" stroke="currentColor" stroke-width="2" d="M2 9V4H8M16 4H22V9M22 15V20H16M8 20H2V15"/>',
 gear:'<g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="10" stroke-width="3" stroke-dasharray="3.85 4"/></g>'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">'+symbols[k]+'</svg>'
for(const [id,key] of Object.entries({start:'play',sample:'play',settings:'gear',mode:'mode',pause:'pause',stop:'stop'})){
 $(id).insertAdjacentHTML(id==='sample'?'beforeend':'afterbegin',icon(key))
}
const labels=['준비','운동','휴식','라운드','세트','세트 간 휴식']
const defaults=[10,30,10,9,1,0], min=[0,1,0,1,1,0],max=[3599,3599,3599,99,99,3599]
const switches=['music','sound','voice','wake','rotate']
let saved={}
try{saved=JSON.parse(localStorage.onifit)||{}}catch{}
const values=defaults.map((v,i)=>{
 const n=saved.values?.[i]
 return Number.isInteger(n)&&n>=min[i]&&n<=max[i]?n:v
})
function save(){
 try{localStorage.onifit=JSON.stringify({values,volume:volume(),...Object.fromEntries(switches.map(k=>[k,$(k).checked]))})}catch{}
}
for(const k of switches){$(k).checked=saved[k]!==false;$(k).onchange=save}
const pad=n=>String(n).padStart(2,'0')
const clock=n=>(n>=3600?pad(Math.floor(n/3600))+':':'')+pad(Math.floor(n/60)%60)+':'+pad(n%60)
const count=i=>i===3||i===4
function refresh(){
 $('duration').textContent=clock(duration(values))
 $('duration').style.fontSize=duration(values)>=3600?'min('+Math.min(12,145/clock(duration(values)).length)+'vw,48px)':''
 timed('info',values[3]+'라운드  ·  '+values[4]+'세트  ·  준비 '+values[0]+'초 별도')
 values.forEach((n,i)=>{
  $('v'+i).innerHTML=count(i)?n+(i===3?'회':'세트'):'<span class="num">'+(n>=60?clock(n):n)+'</span>'+(n>=60?'':'초')
  $('m'+i).disabled=n<=min[i];$('p'+i).disabled=n>=max[i]
 })
}
function change(i,n){values[i]=Math.min(max[i],Math.max(min[i],n));refresh();save()}
let repeat
function release(){clearTimeout(repeat)}
for(const e of ['pointerup','pointercancel','blur'])window.addEventListener(e,release)
labels.forEach((name,i)=>{
 if(i%3===0)$('fields').insertAdjacentHTML('beforeend','<div class="card"></div>')
 const row=document.createElement('div')
 row.className='row'
 row.innerHTML=name+'<button class="value" id="v'+i+'" aria-label="'+name+' 설정"></button><div class="step"><button id="m'+i+'" aria-label="'+name+' 감소">−</button><button id="p'+i+'" aria-label="'+name+' 증가">+</button></div>'
 $('fields').lastChild.append(row)
 $('v'+i).onclick=()=>pick(i)
 for(const sign of [-1,1]){
  const b=$((sign<0?'m':'p')+i)
  let held=false
  const step=()=>change(i,values[i]+sign*(count(i)?1:5))
  b.onpointerdown=e=>{
   if(e.button!==0)return
   release();held=false;b.setPointerCapture(e.pointerId)
   repeat=setTimeout(function again(){held=true;step();if(!b.disabled)repeat=setTimeout(again,110)},410)
  }
  b.onlostpointercapture=release
  b.onclick=e=>{if(!held||!e.detail)step();held=false}
  b.oncontextmenu=e=>e.preventDefault()
 }
})
refresh()
let picking
function pick(i){
 picking=i;$('pickTitle').textContent=labels[i];$('wheels').replaceChildren()
 $('picker').showModal()
 function wheel(n,last,unit,start=0){
  const el=document.createElement('div')
  el.className='wheel';el.setAttribute('aria-label',unit)
  for(let j=start;j<=last;j++){
   const b=document.createElement('button')
   b.textContent=count(i)?j:pad(j)
   b.onclick=()=>el.scrollTop=(j-start)*48
   el.append(b)
  }
  $('wheels').append(el,unit);el.scrollTop=(n-start)*48
 }
 if(count(i))wheel(values[i],99,i===3?'회':'세트',1)
 else{wheel(Math.floor(values[i]/60),59,'분');wheel(values[i]%60,59,'초')}
}
$('cancel').onclick=()=>$('picker').close()
function openSettings(){
 const prefs=$('prefs')
 prefs.showModal()
 prefs.scrollTop=0
}
$('settings').onclick=openSettings
if(location.hash==='#music')openSettings()
document.querySelectorAll('.done').forEach(b=>b.onclick=()=>{
 const modal=b.closest('dialog')
 if(modal.id==='picker'){
  const [a,s]=Array.from(document.querySelectorAll('.wheel'),el=>Math.round(el.scrollTop/48))
  change(picking,count(picking)?a+1:60*a+s)
 }
 modal.close()
})
// Start and duration in seconds in the single offline voice recording.
const prompts=new Map([
 ['Ready!',[.1,.75]],['Three',[1.3,.62]],['Two',[2.3,.63]],
 ['One',[3.3,.64]],['Go!',[4.3,.64]],['Catch your breath!',[5.5,1.11]],
 ['Take a breather!',[7,1.44]],['Last round! Go!',[8.7,1.58]],
 ['Last set! Go!',[10.6,1.62]],['Awesome job!',[12.6,1.5]]
])
let speech,requestId=0,decoded
function loadCoach(){
 return fetch('./coach.mp3').then(r=>{
  if(!r.ok)throw Error('Voice unavailable')
  return r.arrayBuffer()
 }).catch(()=>null)
}
let recording=loadCoach()
function silence(){
 requestId++
 speech?.stop()
 speech=null
}
async function announce(words){
 const bounds=prompts.get(words)
 if(!bounds)return
 // Keep longer transition calls intact on short intervals.
 if(['Three','Two','One'].includes(words)){
  const p=plan[index]
  if(p.time-Math.ceil(remaining/1000)<prompts.get(p.cue)[1])return
 }
 silence()
 const id=requestId
 try{
  if(!audio)throw Error()
  decoded??=recording.then(bytes=>{
   if(!bytes)throw Error()
   return audio.decodeAudioData(bytes)
  })
  const buffer=await decoded
  if(id!==requestId)return
  const node=audio.createBufferSource()
  node.buffer=buffer
  node.connect(audio.destination)
  node.onended=()=>{if(speech===node)speech=null}
  musicBus?.soften(bounds[1])
  node.start(0,...bounds)
  speech=node
 }catch{
  decoded=null
  recording=loadCoach()
  if(id===requestId)$('note').textContent='코치 음성을 불러오지 못했습니다. 연결을 확인해 주세요.'
 }
}
$('voice').addEventListener('change',silence)
$('prefs').addEventListener('close',()=>{if($('run').hidden)silence()})
let audio,musicBus,preview=false
const volume=()=>Number($('volume').value)/100
$('volume').value=Math.round((saved.volume??.55)*100)
function showVolume(){
 $('level').textContent=$('volume').value+'%'
 if(preview){musicBus?.mix(true,volume());$('musicInfo').textContent=volume()?musicHint:'음량이 0%입니다.'}
}
showVolume()
$('volume').oninput=showVolume
$('volume').onchange=save
function previewState(on){
 preview=on
 $('previewIcon').innerHTML=icon(on?'stop':'play')
 $('listen').setAttribute('aria-label',on?'미리 듣기 정지':'음악 미리 듣기')
}
previewState(false)
function stopPreview(){
 if(preview){musicBus?.stop(true);previewState(false)}
}
$('listen').onclick=()=>{
 if(preview){stopPreview();return}
 unlock()
 if(musicBus){previewState(true);musicBus.play(true,volume())}
}
$('prefs').onclose=stopPreview
$('music').addEventListener('change',stopPreview)
const musicHint=$('musicInfo').textContent
function musicError(){
 stopPreview()
 $('musicInfo').textContent='음악을 재생할 수 없습니다. 다시 눌러주세요.'
 $('retryMusic').hidden=$('run').hidden
}
$('retryMusic').onclick=()=>{
 if(paused)return
 unlock()
 musicBus?.play(plan[index].name==='운동',volume())
}
function unlock(){
 $('retryMusic').hidden=true
 $('musicInfo').textContent=volume()?musicHint:'음량이 0%입니다. 음량을 올려주세요.'
 try{audio??=new AudioContext();audio.resume()
 }catch{}
 try{musicBus??=createMusic(audio,musicError)}catch{musicError()}
}
function cue(words,hz=820){
 if($('voice').checked)announce(words)
 else if($('sound').checked)musicBus?.soften(.16)
 if(audio&&$('sound').checked){
  const osc=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime
  osc.frequency.value=hz;g.gain.value=.11;g.gain.exponentialRampToValueAtTime(.0001,t+.16)
  osc.connect(g).connect(audio.destination);osc.start();osc.stop(t+.17)
 }
}
$('sample').onclick=()=>{
 unlock()
 $('note').textContent=$('voice').checked?'ONI FIT · 내장 영어 코치 음성':$('sound').checked?'효과음만 켜져 있습니다.':'소리와 음성 안내가 모두 꺼져 있습니다.'
 cue('Ready!')
}
let plan=[],index=0,deadline=0,remaining=0,paused=false,frame,lastSecond,lock
const orient=matchMedia('(orientation:landscape)')
function layout(){if($('rotate').checked)$('run').classList.toggle('big',orient.matches)}
orient.onchange=layout
$('mode').onclick=()=>$('run').classList.toggle('big')
async function screenOn(){
 if(!$('wake').checked||!navigator.wakeLock||lock)return
 try{
  const handle=await navigator.wakeLock.request('screen')
  if(paused||$('run').hidden||lock)handle.release()
  else{lock=handle;handle.onrelease=()=>{if(lock===handle)lock=null}}
 }catch{}
}
function screenOff(){lock?.release();lock=null}
function timed(id,str){
 const el=$(id)
 if(el.textContent===str)return
 el.replaceChildren()
 for(const part of str.split(/(\d+:\d+(?::\d+)?|\d+(?=초))/)){
  const span=document.createElement('span');span.textContent=part
  if(/^\d[\d:]*$/.test(part))span.className='num'
  el.append(span)
 }
}
function enter(){
 const p=plan[index],next=plan[index+1]
 $('round').textContent=(values[4]>1?p.set+'/'+values[4]+' 세트 · ':'')+p.round+' / '+values[3]+' 라운드'
 $('run').style.setProperty('--accent',p.color)
 $('phase').textContent=p.name
 timed('next',next?'다음　'+next.name+' '+(next.time>=60?clock(next.time):next.time+'초'):'마지막 구간')
 lastSecond=p.time
 if($('music').checked)musicBus?.mix(p.name==='운동',volume())
 cue(p.cue,p.name==='운동'?1040:640)
}
function render(){
 const p=plan[index],n=Math.ceil(remaining/1000),ratio=remaining/(1000*p.time)
 if(n!==lastSecond&&n<=3&&n>0)cue(['','One','Two','Three'][n],780)
 lastSecond=n
 $('seconds').textContent=n>=60?clock(n):pad(n)
 $('face').classList.toggle('long',n>=60)
 $('unit').hidden=n>=60
 timed('left','전체 남은 시간　'+clock(p.after+n))
 $('arc').style.strokeDashoffset=1-ratio
 $('bar').firstElementChild.style.width=ratio*100+'%'
}
function tick(){
 if(paused||$('run').hidden)return
 const now=performance.now()
 while(now>=deadline){
  if(++index===plan.length){exitRun(true);return}
  deadline+=plan[index].time*1000
  if(deadline>now)enter()
 }
 remaining=deadline-now
 render();frame=requestAnimationFrame(tick)
}
function state(on){
 paused=on
 $('pause').innerHTML=icon(on?'play':'pause')
 $('pause').setAttribute('aria-label',on?'계속하기':'일시정지')
 $('phase').textContent=(on?'일시정지 · ':'')+plan[index].name
 if(on){
  $('retryMusic').hidden=true
  musicBus?.stop()
  remaining=Math.max(0,deadline-performance.now())
  cancelAnimationFrame(frame);silence();screenOff()
 }else{
  unlock()
  if($('music').checked)musicBus?.play(plan[index].name==='운동',volume())
  deadline=performance.now()+remaining;screenOn();tick()
 }
}
$('start').onclick=()=>{
 unlock();silence();plan=schedule(values);index=0
 $('home').hidden=true;$('run').hidden=false
 layout();window.scrollTo(0,0);remaining=plan[0].time*1000;enter();state(false)
}
$('pause').onclick=()=>state(!paused)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){silence();stopPreview();release();if(!$('run').hidden&&!paused)state(true)}
})
$('stop').onclick=()=>{if(!paused)state(true);$('confirmStop').showModal()}
$('keep').onclick=()=>$('confirmStop').close()
$('end').onclick=()=>{$('confirmStop').close();exitRun(false)}
function exitRun(done){
 musicBus?.stop(true)
 cancelAnimationFrame(frame);screenOff();silence()
 $('run').hidden=true;$('home').hidden=false
 if(done){
  cue('Awesome job!',1200)
  $('result').textContent=values[3]+'라운드 · '+values[4]+'세트 · '+clock(duration(values))
  $('finish').showModal()
 }
}
let promptInstall
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptInstall=e})
$('install').hidden=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true
$('install').onclick=()=>{
 if(promptInstall){promptInstall.prompt();promptInstall=null;return}
 $('help').hidden=false;$('help').textContent='iPhone은 Safari의 공유 메뉴에서 ‘홈 화면에 추가’를 선택하세요. Android는 Chrome 메뉴에서 ‘홈 화면에 추가’ 또는 ‘앱 설치’를 선택하세요.'
 $('help').scrollIntoView()
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js')

