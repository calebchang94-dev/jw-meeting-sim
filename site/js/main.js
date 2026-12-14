// Console: window.__jw exposes state (also s), player, camera, renderer,
// seats, teleport(x,z), skip(), action(id,value), and npcs. After Start,
// talkTo(npcs[0].id) approaches an available speaker, choose(0..2) picks
// a zero-based reply, action('leave') closes the chat. Inspect s.talking,
// s.cue, s.conversations, s.fellowshipScore and npc.available / npc.talked.
import * as T from 'three'
import {hall,seats} from './scene/hall.js'
import {people} from './scene/people.js'
import {player} from './player.js'
import {mobile} from './controls-mobile.js'
import {audio,mute} from './audio.js'
import {state as s,reset,tick,skip,raise,answer,interact,talkTo,choose} from './meeting.js'
import {t,toggle} from './i18n.js'
import {initUI,renderUI,toast} from './ui.js'

const canvas=document.querySelector('#game')
function boot(){
  const renderer=new T.WebGLRenderer({canvas,antialias:true})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(64,1,.045,70)
  const display=hall(scene),animate=people(scene)
  const p=player(camera,canvas,action,animate.npcs)
  mobile(canvas,p)
  function size(){
    camera.aspect=canvas.clientWidth/canvas.clientHeight
    camera.fov=s.mode==='title'?(camera.aspect<1?68:51):72
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio,2))
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
  }
  addEventListener('resize',size)
  function beginChat(npc,approach=false){
    if(!talkTo(npc))return false
    if(approach||Math.hypot(p.x-npc.x,p.z-npc.z)<.45)p.approach(npc)
    p.focus(npc)
    renderUI(p)
    return true
  }
  function action(id,value){
    if(!id)return
    if(id==='lang')toggle()
    if(id==='mute')mute()
    if(id==='normal'||id==='fast')s.fast=id==='fast'
    if(['start','restart','back'].includes(id)){
      reset(id==='back'?'title':'play');animate.reset();p.spawn();size();toast('arrived')
    }else if(s.mode==='play'){
      if(id==='skip')skip(p)
      if(id==='leave')s.talking=null
      if(id==='choose'){
        const points=choose(value)
        if(points!==undefined)toast(points===0?'already':points===3?'warm':points===2?'funny':'awkward',
          points===0?'':(points>0?' +':' ')+points)
      }
      if(id==='answer'&&s.popup)toast('thanks',' +'+answer(value))
      if(!s.popup&&!s.talking){
        if(id==='sit'&&p.target?.available&&s.segment==='fellowship'&&!p.chair)return beginChat(p.target)
        if(id==='sit'&&!p.seat())toast('near')
        if(id==='hand')toast(raise())
        if(id==='mute')interact()
      }
    }
    renderUI(p)
  }
  initUI(action,animate.ready);size()
  window.__jw={state:s,s,player:p,seats,camera,renderer,action,npcs:animate.npcs,
    skip:()=>action('skip'),teleport:p.teleport,
    talkTo:id=>beginChat(animate.npcs.find(npc=>npc.id===id),true),
    choose:i=>action('choose',i)}
  let then=performance.now(),time=0
  function frame(now){
    const dt=Math.max(0,Math.min(.25,(now-then)/1000));then=now
    if(!document.hidden){
      time+=dt;tick(dt,p);animate(time,dt,p);p.update(Math.min(dt,.075))
      if(s.mode==='title'&&camera.aspect<1){
        camera.position.set(0,1.8,.5);camera.rotation.set(-.26,0,0)
      }
      display();audio();renderer.render(scene,camera);renderUI(p)
    }
    requestAnimationFrame(frame)
  }
  frame(then)
}
try{boot()}catch(err){document.querySelector('#start span').textContent=t('error');console.error(err)}
if(location.protocol!=='file:' && 'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
