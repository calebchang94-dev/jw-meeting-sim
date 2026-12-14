import {dialogues} from './dialogues.js'

export const segments=['fellowship','cue','song1','prayer1','talk','study','song2','prayer2']
const lengths=[150,35,35,20,120,160,35,20]
const program=lengths.slice(2).reduce((a,b)=>a+b,0)
export const state={mode:'title',fast:false,muted:true}
const s=state
export function reset(mode='play'){
  Object.assign(s,{mode,index:0,spent:0,bored:0,hands:0,comments:0,score:0,
    greeted:false,greeting:0,talking:null,completed:[],conversations:0,conversationsHad:0,fellowshipScore:0})
  enter()
}
function enter(){
  s.nap=0
  s.segment=segments[s.index]
  s.cue=s.segment==='cue'
  s.duration=lengths[s.index]
  if(s.fast&&!s.cue)s.duration=s.index===0?65:s.duration*3/7
  s.elapsed=0
  s.question=0
  s.raised=s.popup=s.answered=false
  s.standing=/song|prayer/.test(s.segment)
  s.prayer=s.segment.startsWith('prayer')
  s.talking=null
  s.greeting=0
  updateClock()
}
function updateClock(){
  if(s.index===0)s.minutes=1125+15*s.elapsed/s.duration
  else if(s.cue)s.minutes=1140
  else{
    const elapsed=lengths.slice(2,s.index).reduce((a,b)=>a+b,0)+lengths[s.index]*s.elapsed/s.duration
    s.minutes=1140+105*elapsed/program
  }
}
// A manual skip during the cue accepts automatic seating immediately.
export function skip(player){
  if(s.mode!=='play')return
  if(s.cue&&player&&!player.chair&&!player.autoSeat())return
  s.popup=s.raised=false
  if(s.index===segments.length-1){s.minutes=1245;s.mode='end';return}
  s.index++
  enter()
}
export function talkTo(npc){
  if(!npc?.available||s.mode!=='play'||s.segment!=='fellowship'||(s.talking&&!s.talking.done))return false
  s.talking={id:npc.id,group:npc.group,node:'start'}
  return true
}
export function choose(i){
  const chat=s.talking
  if(!chat||chat.done)return
  const nodes=dialogues[chat.group].nodes
  const option=nodes[chat.node].choices[i]
  if(!option)return
  chat.node=option.next
  const reply=nodes[chat.node]
  if(reply.choices)return
  chat.done=true
  chat.until=s.spent+3.5
  if(s.completed.includes(chat.group))return 0
  s.completed.push(chat.group)
  s.conversations=s.conversationsHad=s.completed.length
  s.fellowshipScore+=reply.points
  return reply.points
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
export function tick(dt,player){
  if(s.mode!=='play')return
  s.spent+=dt
  if(s.talking?.done&&s.spent>=s.talking.until)s.talking=null
  s.nap=Math.max(0,s.nap-dt)
  if(s.segment==='talk'){
    s.bored+=dt*2.6
    if(s.bored>=100){s.bored=35;s.nap=2}
  }
  // Keep this question open while the microphone is in transit or the player is choosing.
  if(s.raised)return
  s.elapsed+=dt
  if(s.elapsed>=s.duration||(s.cue&&player?.chair&&s.elapsed>=2.5))return skip(player)
  updateClock()
  if(s.segment==='study'){
    let q=Math.floor(4*s.elapsed/s.duration)
    if(q!==s.question){s.question=q;s.answered=false}
  }
}
reset('title')
