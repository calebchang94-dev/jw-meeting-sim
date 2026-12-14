import * as T from 'three'
import {dialogues,pair} from '../dialogues.js'
import {en} from '../i18n.js'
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

// Group centre, departure (fraction of fellowship), then member offsets,
// outfit indices and the names of additional speakers.
const circles=[
  ['parking',-5.3,9.55,.81,[[0,-.75,0],[-.64,.45,9,'欣怡','Ivy'],[.64,.45,4,'大偉','David']]],
  ['food',-2.45,7.6,.91,[[-.62,.42,3],[.59,.42,10,'家豪','Hao'],[0,-.68,11,'曉雯','Wen']]],
  ['drawing',2.45,7.55,.89,[[.57,-.28,1],[-.57,.28,6,'明哲','Phil']]],
  ['tablet',5.62,7.65,.87,[[-.49,-.4,8],[.49,.4,5,'小晴','Sunny']]],
  ['cold',3.75,10.12,.815,[[-.66,.34,7],[.6,.4,2,'林爺爺','Grandpa Lin'],[0,-.68,9,'佩佩','Penny']]],
  ['trip',-7.53,-1.65,.8,[[.24,-.61,6],[-.24,.61,13,'心怡','Joy']]],
  ['reading',7.53,-2.7,.82,[[.24,.61,3],[-.24,-.61,12,'陳伯伯','Mr. Chen']]]
]

function speaker(group,id,x,z,name,yaw){
  return {group,id,x,z,yaw,origin:{x,z},available:false,
    get name(){return name[en?'en':'zh']},
    get talked(){return s.completed.includes(group)}}
}
function cast(){
  const attendant=speaker('door','attendant',-1.46,11.36,dialogues.door.npcName,.65)
  const staff=[attendant,{x:0,z:-10.45},{x:-7,z:-6.9},{x:7,z:-6.9}]
  const guests=seats.filter(seat=>seat.filled).map((home,i)=>({home,outfit:i}))
  const npcs=[attendant]
  // Give the side-aisle pairs front rows, and the foyer groups rear rows.
  for(const [group,x,z,depart,members] of circles){
    // Let the member nearest the aisle lead so the others can follow.
    const outer=Math.abs(x)>4.5
    const exitX=Math.sign(x)*(outer?6:.54)
    const exitZ=z<6?-6.58:z>10?9.25:6.55
    const distance=([dx,dz])=>Math.hypot(x+dx-exitX,z+dz-exitZ)
    const order=members.slice().sort((a,b)=>distance(a)-distance(b))
    // Split shared rows by approach side. The leader walks furthest
    // along the row so nobody has to walk through a seated neighbour.
    const byRow=(a,b)=>z>6?b.home.z-a.home.z:a.home.z-b.home.z
    const byAisle=(a,b)=>(outer?-1:1)*(Math.abs(a.home.x)-Math.abs(b.home.x))
    const places=guests.filter(g=>!g.npc&&x*g.home.x>0)
      .sort((a,b)=>byRow(a,b)||byAisle(a,b)).slice(0,members.length)
      .sort((a,b)=>byRow(a,b)||byAisle(b,a))
    members.forEach((member,i)=>{
      const [dx,dz,outfit,zh,eng]=member
      const name=i?pair(zh,eng):dialogues[group].npcName
      const npc=speaker(group,group+'-'+i,x+dx,z+dz,name,Math.atan2(-dx,-dz))
      npcs.push(npc)
      const place=order.indexOf(member)
      Object.assign(places[place],{npc,outfit,depart,offset:place*.72})
    })
  }
  // Fill each row from the far end, keeping the aisle seats open longer.
  const others=guests.filter(g=>!g.npc).sort((a,b)=>a.home.z-b.home.z||Math.abs(b.home.x)-Math.abs(a.home.x))
  others.slice(6).forEach((g,i)=>{
    g.depart=.025+i*.083
    g.entry={x:(i%2?1:-1)*.68,z:22}
  })
  return {guests,staff,npcs}
}

function face(root,yaw,dt){
  const d=yaw-root.rotation.y
  root.rotation.y+=Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-9*dt))
}
function chatPose(a,npc,time,dt,p){
  const talking=s.talking?.id===npc.id
  const greeting=npc.group==='door'&&s.spent<s.greeting
  const look=talking||greeting
  face(a.root,look?Math.atan2(p.x-npc.x,p.z-npc.z):npc.yaw,dt)
  a.idleTime+=dt
  if(!look&&Math.hypot(p.x-npc.x,p.z-npc.z)>7&&a.idleTime<.1)return
  sample(a,a.idleTime)
  a.idleTime=0
  const t=time+a.phase*19
  a.head.rotateY(Math.sin(1.4*t)*(look ? .04 : .23))
  a.head.rotateX(.065*Math.sin(3*t))
  const wave=greeting?Math.min(1,(s.greeting-s.spent)*2, (4-s.greeting+s.spent)*3):0
  const gesture=Math.max(0,Math.sin(1.7*t))
  liftArm(a,wave*1.8+gesture*.23)
  a.forearm.quaternion.premultiply(rotation.setFromAxisAngle(elbowAxis,-gesture*1.2))
  a.forearm.rotateZ(wave*.46*Math.sin(time*9))
}

export function people(scene){
  const {guests,staff,npcs}=cast()
  const all=guests.concat(staff)
  const attendant=staff[0]
  let session,cycle,actors
  function reset(){
    session=null
    for(const seat of seats)seat.filled=false
    for(const npc of npcs){
      npc.available=s.mode==='play'
      Object.assign(npc,npc.origin)
    }
    staff.slice(2).forEach((m,i)=>Object.assign(m,{x:i?7:-7,z:-6.9,walk:false,hold:false}))
    for(const g of guests){
      g.seat=g.home
      g.path=null;g.delay=0
      g.status=s.mode==='title'||!g.depart?'seated':g.npc?'chat':'waiting'
      g.seat.filled=g.status==='seated'
      const start=g.status==='seated'?g.seat:g.npc||g.entry
      g.x=start.x;g.z=start.z
      if(g.npc){g.npc.x=g.x;g.npc.z=g.z}
    }
    actors?.forEach((a,i)=>{
      const person=all[i],role=i-guests.length
      a.mixer.stopAllAction()
      a.clip=a.action=a.previous=null
      a.wave=a.reach=a.idleTime=0
      a.root.visible=person.status!=='waiting'
      a.root.position.set(person.x,0,person.z)
      a.root.rotation.y=person.npc?.available?person.npc.yaw:role<0?Math.PI:person.yaw||0
      if(role<0){
        a.turn=Math.atan2(-person.seat.x,person.seat.z+10.32)*.38
        a.standing=false
        a.start=Infinity
        for(const shin of a.shins)shin.scale.y=1
        for(const foot of a.feet)foot.position.y=a.ankle
        if(person.status==='seated'){
          play(a,'SitDown')
          guestPose(a,person.seat,0,a.clips.SitDown.duration,false)
          return
        }
      }
      play(a,'Idle')
      sample(a,0)
      if(role>0)staffPose(a,person,role,0,0)
    })
  }
  function depart(g,p){
    if(g.npc)g.npc.available=false
    // Reserve only when leaving. The player can claim any empty chair first.
    if(g.seat===p.chair){
      const spare=seats.filter(seat=>!seat.filled&&seat!==p.chair&&!guests.some(other=>other.seat===seat))
      const distance=seat=>Math.hypot(seat.x-g.x,seat.z-g.z)+(seat.x*g.seat.x<0?20:0)
      g.seat=spare.sort((a,b)=>distance(a)-distance(b))[0]
    }
    const {x,z}=g.seat
    g.seat.filled=true
    const outside=Math.abs(g.x)>4.5&&g.x*x>0
    const lane=Math.sign(x)*(outside?7.45:.54)
    g.path=[]
    if(g.entry)g.path.push([g.x,10])
    if(g.npc&&!outside&&g.z>9)g.path.push([lane,9.25])
    if(g.z>6)g.path.push([outside?Math.sign(x)*6:lane,6.55])
    g.path.push([lane,Math.min(6.35,g.z)],[lane,z-.78],[x,z-.78],[x,z-.64])
    g.status='walk'
    // On a skip, stagger the conversations breaking up in the foyer.
    if(g.npc&&s.segment!=='fellowship')g.delay=(g.depart-.8)*30+g.offset
  }
  function walk(a,g,dt){
    a.root.visible=true
    if(g.delay>0){
      g.delay-=dt;sample(a,dt)
      return
    }
    const [x,z]=g.path[0]
    const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz)
    const step=Math.min(d,dt*(s.fast?2.12:1.6))
    if(d){
      g.x+=dx*step/d;g.z+=dz*step/d
      if(g.npc){g.npc.x=g.x;g.npc.z=g.z}
      face(a.root,g.path.length===1?Math.PI:Math.atan2(dx,dz),dt)
      play(a,'Walk')
      sample(a,step*a.clips.Walk.duration/a.stride)
      a.root.position.set(g.x,0,g.z)
    }
    if(step===d)g.path.shift()
    if(!g.path.length)settle(a,g)
  }
  function settle(a,g){
    g.status='seated'
    if(g.npc){g.npc.x=g.seat.x;g.npc.z=g.seat.z}
    a.root.visible=true
    a.root.rotation.y=Math.PI
    a.turn=Math.atan2(-g.seat.x,g.seat.z+10.32)*.38
    // A late arrival can reach the row after everyone has stood for the song.
    a.standing=s.standing
    play(a,a.standing?'Idle':'SitDown')
  }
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
    const target=guests[(Math.max(0,phase)*7+Math.floor((time-cycle)/10))%guests.length].seat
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
    const social=s.mode==='play'&&s.segment==='fellowship'
    attendant.available=social
    if(social&&!s.greeted&&Math.hypot(p.x-attendant.x,p.z-attendant.z)<4){
      s.greeted=true;s.greeting=s.spent+4
    }
    if(!actors)return
    actors.forEach((a,i)=>{
      const role=i-guests.length
      if(role===0&&social)return chatPose(a,attendant,time,dt,p)
      if(role>=0){
        if(role===0)face(a.root,Math.PI,dt)
        return staffPose(a,all[i],role,time,dt)
      }
      const g=guests[i]
      if(g.status==='chat'||g.status==='waiting'){
        if(!social||(s.elapsed>=g.depart*s.duration+(g.offset||0)&&(!g.npc||s.talking?.group!==g.npc.group))){
          depart(g,p)
          // Skipping time also skips the entrance of any guests still offstage.
          if(!social&&g.entry){
            settle(a,g)
            guestPose(a,g.seat,time,a.clips.SitDown.duration,false)
            return
          }
        }else{
          if(g.npc)chatPose(a,g.npc,time,dt,p)
          return
        }
      }
      if(g.status==='walk')return walk(a,g,dt)
      guestPose(a,g.seat,time,dt,target===g.seat||target&&i%11===s.question)
    })
  }
  animate.npcs=npcs
  animate.reset=reset
  reset()
  animate.ready=import('./characters.js').then(module=>module.loadCharacters()).then(create=>{
    actors=all.map((person,i)=>{
      const role=i-guests.length
      const a=create(role<0?person.outfit:[10,0,4,6][role],((i*7)%5-2)*.01)
      a.phase=Math.random()
      a.wave=a.reach=0
      a.restHead=a.head.quaternion.clone()
      a.restArm=a.arm.quaternion.clone()
      a.restForearm=a.forearm.quaternion.clone()
      a.ankle=a.feet[0].position.y
      if(role>=2)a.mic=microphone(a.hand)
      return a
    })
    reset()
    scene.add(...actors.map(a=>a.root))
  }).catch(error=>console.error('Could not load meeting characters',error))
  return animate
}
