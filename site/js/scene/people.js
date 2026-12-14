import * as T from 'three'
import {seats} from './hall.js'
import {state as s} from '../meeting.js'

function play(a,name){
  if(a.clip===name)return
  // The ends of StandUp and SitDown differ slightly from the looping idle.
  // Keep at most one outgoing action, including when skipping segments.
  a.previous?.stop()
  a.previous=a.action
  a.clip=name
  a.action=a.mixer.clipAction(a.clips[name]).reset()
  if(name==='SitDown'||name==='StandUp'){
    a.action.clampWhenFinished=true
    a.action.setLoop(T.LoopOnce,1)
  }else if(name==='Idle')a.action.time=a.phase*a.clips.Idle.duration
  a.action.play()
  if(a.previous)a.action.crossFadeFrom(a.previous,.16,false)
}

// Restore the original rotations before applying gestures. The mixer may
// skip unchanged tracks, and seated volunteers have a frozen pose.
function sample(a,dt){
  a.arm.quaternion.copy(a.restArm)
  a.forearm.quaternion.copy(a.restForearm)
  a.head.quaternion.copy(a.restHead)
  if(a.action.paused)return
  a.mixer.update(dt)
  if(a.clip==='StandUp'&&a.action.paused){
    play(a,'Idle')
    a.mixer.update(0)
  }
  a.restArm.copy(a.arm.quaternion)
  a.restForearm.copy(a.forearm.quaternion)
  a.restHead.copy(a.head.quaternion)
}

function microphone(hand){
  const mic=new T.Group()
  const handle=new T.Mesh(new T.CylinderGeometry(.046,.036,.45,10),new T.MeshLambertMaterial({color:0x20232a}))
  const grille=new T.Mesh(new T.SphereGeometry(.091,12,8),new T.MeshLambertMaterial({color:0x616571}))
  handle.position.y=.1
  grille.position.y=.36
  mic.position.y=.18
  mic.add(handle,grille)
  hand.add(mic)
  return mic
}

// The shoulder's local X axis is tilted by its 48 degree rest rotation.
const axis=new T.Vector3(.66,-.75,0).normalize()
const elbowAxis=new T.Vector3(-.5,-.28,-.82).normalize()
const forward=new T.Vector3(0,0,1)
const rotation=new T.Quaternion()
function liftArm(a,angle){
  a.arm.quaternion.premultiply(rotation.setFromAxisAngle(axis,-angle))
}

function guestPose(a,seat,time,dt,waving){
  if(a.standing!==s.standing){
    a.standing=s.standing
    a.start=time+Math.random()*.8
  }
  if(time>=a.start){
    a.start=Infinity
    play(a,a.standing?'StandUp':'SitDown')
  }
  if(a.clip==='SitDown'&&a.action.paused&&!waving&&!a.wave)return

  sample(a,dt)

  // The clip already moves the hips back. Use that travel to blend in the
  // cushion height correction and keep the feet planted in front of the seat.
  const seated=T.MathUtils.clamp(a.body.position.z/(a.hips.z+.03),0,1)
  const lift=seated*(.565-(a.hips.y-.11)*a.scale)
  a.root.position.set(seat.x,lift,seat.z-T.MathUtils.lerp(.64,.17-a.hips.z*a.scale,seated))
  for(const shin of a.shins)shin.scale.y=1+lift/(1.15*a.scale)
  for(const foot of a.feet)foot.position.y=a.ankle-lift/a.scale
  a.head.rotateX(s.prayer ? .49 : seated*.16)
  a.head.rotateY(seated*(a.turn+.045*Math.sin(time*.83+a.phase*6)))

  a.wave=T.MathUtils.damp(a.wave,waving&&seated>.95?1:0,9,dt)
  if(a.wave<.001)a.wave=0
  liftArm(a,a.wave*(1.86+.06*Math.sin(3*time+a.phase*6)))
  a.arm.quaternion.premultiply(rotation.setFromAxisAngle(forward,.25*a.wave))
  a.forearm.rotateX(.28*a.wave)
}

function staffPose(a,person,role,time,dt){
  const {root}=a
  const dx=person.x-root.position.x,dz=person.z-root.position.z
  root.position.set(person.x,role===1 ? .6 : 0,person.z)
  const walking=person.walk&&(dx||dz)
  play(a,walking?'Walk':'Idle')
  sample(a,walking?Math.hypot(dx,dz)*a.clips.Walk.duration/a.stride:dt)

  if(s.prayer)a.head.rotateX(.49)
  else if(role===1){
    a.head.rotateY(.28*Math.sin(.7*time))
    if(s.segment==='study')a.head.rotateX(.12+.15*Math.sin(time))
    if(s.segment==='talk'){
      const gesture=Math.max(0,Math.sin(time*1.4))
      liftArm(a,gesture*.2)
      a.forearm.quaternion.premultiply(rotation.setFromAxisAngle(elbowAxis,-2.2*gesture))
    }
  }
  if(!a.mic)return
  let yaw=0
  if(walking)yaw=Math.atan2(dx,dz)
  else if(person.hold)yaw=Math.atan2(person.dest.x-person.x,person.dest.z-person.z)+.33
  const delta=yaw-root.rotation.y
  root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-15*dt))
  a.reach=T.MathUtils.damp(a.reach,person.hold?1:0,10,dt)
  liftArm(a,.38+.64*a.reach)
  // Keep the grille upright in the moving fist and tip it toward the listener.
  a.hand.getWorldQuaternion(a.mic.quaternion).invert().multiply(root.quaternion)
  a.mic.rotateX(.39+.55*a.reach)
}

export function people(scene){
  const guests=seats.filter(a=>a.filled)
  const staff=[{x:-1.72,z:8.5},{x:0,z:-10.45},{x:-7,z:-6.9},{x:7,z:-6.9}]
  const all=guests.concat(staff)
  let session,cycle,actors
  function move(m,x,z,dt){
    const d=Math.hypot(x-m.x,z-m.z)
    if(d<.04)return true
    const f=Math.min(1,dt*4.4/d)
    m.x+=(x-m.x)*f;m.z+=(z-m.z)*f;m.walk=true
    return false
  }
  // Approach each row via the centre aisle, then walk across the row gap.
  // The player takes priority over a rotating selection of volunteers.
  function handlers(time,dt,p){
    const active=s.mode==='play'&&s.segment==='study'
    const phase=active?s.question:-1
    if(session!==phase){session=phase;cycle=time}
    const target=guests[(Math.max(0,phase)*7+Math.floor((time-cycle)/10))%guests.length]
    for(let j=0;j<2;j++){
      const m=staff[j+2],side=j?1:-1
      const dest=s.raised?(p.chair||p):target
      const go=active&&(dest.x>=0?1:-1)===side&&(s.raised||(time-cycle)%10<6)
      m.walk=m.hold=false
      const lane=side*.65
      if(go){
        const z=dest.z-(s.raised&&!p.chair ? .35:.8)
        if(Math.abs(m.z-z)>.05&&Math.abs(m.x-lane)>.05)move(m,lane,m.z,dt)
        else if(move(m,m.x,z,dt)&&move(m,dest.x-side*.42,z,dt)){
          m.hold=true;m.dest=dest
          if(s.raised)s.popup=true
        }
      }else if(Math.abs(m.z+6.9)>.05){
        if(move(m,lane,m.z,dt))move(m,lane,-6.9,dt)
      }else move(m,side*7,-6.9,dt)
    }
    return active&&!s.raised&&(time-cycle)%10<6?target:null
  }
  function animate(time,dt,p){
    const target=handlers(time,dt,p)
    if(!actors)return
    actors.forEach((a,i)=>{
      const role=i-guests.length
      if(role<0)guestPose(a,all[i],time,dt,target===all[i]||target&&i%11===s.question)
      else staffPose(a,all[i],role,time,dt)
    })
  }
  animate.ready=import('./characters.js').then(module=>module.loadCharacters()).then(create=>{
    actors=all.map((person,i)=>{
      const role=i-guests.length
      const a=create(role<0?i:[10,0,4,6][role],((i*7)%5-2)*.01)
      a.phase=Math.random()
      a.wave=a.reach=0
      a.restHead=a.head.quaternion.clone()
      a.restArm=a.arm.quaternion.clone()
      a.restForearm=a.forearm.quaternion.clone()
      a.root.position.set(person.x,0,person.z)
      if(role<=0)a.root.rotation.y=Math.PI
      if(role<0){
        a.turn=Math.atan2(-person.x,person.z+10.32)*.38
        a.standing=false
        a.start=Infinity
        a.ankle=a.feet[0].position.y
        play(a,'SitDown')
        guestPose(a,person,0,a.clips.SitDown.duration,false)
      }else{
        if(role>=2)a.mic=microphone(a.hand)
        staffPose(a,person,role,0,0)
      }
      return a
    })
    scene.add(...actors.map(a=>a.root))
  }).catch(error=>console.error('Could not load meeting characters',error))
  return animate
}
