export const segments=['welcome','song1','prayer1','talk','study','song2','prayer2']
const lengths=[30,35,20,120,160,35,20]
export const state={mode:'title',fast:false,muted:true}
const s=state
export function reset(mode='play'){
  Object.assign(s,{mode,index:0,elapsed:0,spent:0,bored:0,hands:0,comments:0,score:0,nap:0})
  enter()
}
function enter(){
  s.nap=0
  s.segment=segments[s.index]
  s.duration=lengths[s.index]*(s.fast?3/7:1)
  s.elapsed=0
  s.question=0
  s.raised=s.popup=s.answered=false
  s.standing=/song|prayer/.test(s.segment)
  s.prayer=s.segment.startsWith('prayer')
  updateClock()
}
function updateClock(){
  s.minutes=1140+(lengths.slice(0,s.index).reduce((a,b)=>a+b,0)+lengths[s.index]*s.elapsed/s.duration)/4
}
export function skip(){
  if(s.mode!=='play')return
  s.popup=s.raised=false
  if(s.index===6){s.minutes=1245;s.mode='end';return}
  s.index++
  enter()
}
export function interact(){s.bored=Math.max(0,s.bored-12);s.nap=0}
export function raise(){
  interact()
  if(s.segment!=='study')return 'wait'
  if(s.answered)return 'once'
  if(!s.raised){s.raised=true;s.hands++}
  return 'coming'
}
export function answer(i){
  if(!s.popup)return
  s.popup=s.raised=false
  s.answered=true
  s.comments++
  const points=[5,10,8][i]
  s.score+=points
  interact()
  return points
}
export function tick(dt){
  if(s.mode!=='play')return
  s.spent+=dt
  s.nap=Math.max(0,s.nap-dt)
  if(s.segment==='talk'){
    s.bored+=dt*2.6
    if(s.bored>=100){s.bored=35;s.nap=2}
  }
  // Keep this question open while the microphone is in transit or the player is choosing.
  if(s.raised)return
  s.elapsed+=dt
  if(s.elapsed>=s.duration)return skip()
  updateClock()
  if(s.segment==='study'){
    let q=Math.floor(4*s.elapsed/s.duration)
    if(q!==s.question){s.question=q;s.answered=false}
  }
}
reset('title')
