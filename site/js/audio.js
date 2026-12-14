import {state as s} from './meeting.js'
let cue=false,ctx,gain,next=0,n=0
function tone(f,duration,volume,type='sine'){
  const osc=ctx.createOscillator(),env=ctx.createGain(),now=ctx.currentTime
  osc.type=type;osc.frequency.value=f
  env.gain.setValueAtTime(0,now);env.gain.linearRampToValueAtTime(volume,now+.06)
  env.gain.exponentialRampToValueAtTime(.0001,now+duration)
  osc.connect(env).connect(gain);osc.start();osc.stop(now+duration)
}
export function mute(){
  if(!window.AudioContext)return
  if(!ctx){
    ctx=new AudioContext();gain=ctx.createGain();gain.gain.value=0;gain.connect(ctx.destination)
    for(let hz of [80,121]){
      const osc=ctx.createOscillator(),hum=ctx.createGain()
      hum.gain.value=.025;osc.frequency.value=hz;osc.connect(hum).connect(gain);osc.start()
    }
  }
  ctx.resume().catch(()=>{})
  s.muted=!s.muted
  gain.gain.setTargetAtTime(s.muted?0:1,ctx.currentTime,.015)
  if(!s.muted)tone(590,.34,.08)
}
export function audio(){
  if(s.cue&&!cue&&ctx&&!s.muted){tone(660,1.25,.09);tone(990,1.55,.055)}
  cue=s.cue
  if(!ctx||s.muted||s.mode!=='play'||!s.segment.startsWith('song')||ctx.currentTime<next)return
  const f=[262,330,294,392,349,294,247,262,330,440,392,330,294,247,262,196][n++%16]
  tone(f,.86,.13,'triangle');tone(f/2,1,.08)
  next=ctx.currentTime+.48
}
