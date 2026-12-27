function schedule([prep,work,rest,rounds,sets,gap]){
 const list=[]
 function add(name,time,set,round,color,cue){
   if(time) list.push({name,time,set,round,color,cue})
 }
 add('준비',prep,1,1,'#ffd357','Ready!')
 for(let s=1;s<=sets;s++){
   for(let r=1;r<=rounds;r++){
     const cue=sets>1&&s===sets&&r===1?'Last set! Go!':
       sets===1&&rounds>1&&r===rounds?'Last round! Go!':'Go!'
     add('운동',work,s,r,'#b4fa05',cue)
     add('휴식',rest,s,r,'#52d9ff','Catch your breath!')
   }
   if(s<sets)add('세트 간 휴식',gap,s,rounds,'#c196ff','Take a breather!')
 }
 let total=0
 for(let i=list.length-1;i>=0;i--){list[i].after=total;total+=list[i].time}
 return list
}
function duration([prep,w,r,n,s,g]){return (w+r)*n*s+(s-1)*g}
if(typeof module!=='undefined')module.exports={schedule,duration}
