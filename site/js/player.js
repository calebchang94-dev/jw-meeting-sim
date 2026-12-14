import {rows,seats,entranceZ,spawnZ,visibleFromDoor} from './scene/hall.js'
import {state as s,interact} from './meeting.js'
export function player(camera,canvas,action,npcs){
  const keys=new Set(),p={npcs,camera,stick:{x:0,y:0}}
  let yaw,pitch
  const enabled=()=>s.mode==='play'&&!s.popup
  p.teleport=(x,z)=>{
    Object.assign(p,{x,z,chair:null,near:null,target:null})
    yaw=pitch=0
  }
  p.spawn=()=>{
    keys.clear();p.stick={x:0,y:0}
    p.teleport(0,spawnZ)
  }
  p.spawn()
  function blocked(x,z){
    // Walking into a speaker should stop short of their face. Allow
    // backing away after a debug teleport into the personal space.
    if(s.segment==='fellowship'&&npcs.some(n=>n.available&&
      Math.hypot(x-n.x,z-n.z)<Math.min(.46,Math.hypot(p.x-n.x,p.z-n.z))))return true
    const ax=Math.abs(x)
    if(z>entranceZ-.36){
      if(z<14.25)return ax>1.64
      return ax>(z<15.65?4.32:2.29)||z>22.4
    }
    return ax>8.32||z< -7.68||
      rows.some(r=>Math.abs(r.z-z)<.61&&x*r.side>1&&x*r.side<6.56)||
      (ax>6.89&&z>6.3)
  }
  function findSeat(range){
    let nearest=null
    for(const seat of seats){
      const d=Math.hypot(seat.x-p.x,seat.z-p.z)
      if(!seat.filled&&d<range){range=d;nearest=seat}
    }
    return nearest
  }
  p.autoSeat=()=>{
    const seat=findSeat(Infinity)
    if(!seat)return false
    // Leave a walkable return point in the gap immediately in front.
    p.teleport(seat.x,seat.z-.8)
    p.near=seat
    return p.seat()
  }
  p.focus=npc=>{
    yaw=Math.atan2(p.x-npc.x,p.z-npc.z)
    pitch=0
  }
  // Approach from the open side of the group, without another speaker or
  // chair directly between the camera and the requested person.
  p.approach=npc=>{
    let best=-Infinity,spot
    for(const d of [1.5,1.15])for(let i=0;i<24;i++){
      const angle=i*Math.PI/12
      const x=npc.x+d*Math.sin(angle),z=npc.z+d*Math.cos(angle)
      if(blocked(x,z)||!visibleFromDoor(npc,{x,z}))continue
      let clearance=2
      for(const n of npcs){
        if(n!==npc&&n.available)clearance=Math.min(clearance,Math.hypot(x-n.x,z-n.z))
      }
      const chair=seats.some(seat=>Math.hypot(seat.x-x,seat.z-z)<1.29)
      const score=clearance+(z-npc.z)*.1-(chair?2:0)-(clearance<d?1:0)-Math.abs(d-1.5)
      if(score>best){best=score;spot={x,z}}
    }
    if(spot)p.teleport(spot.x,spot.z)
  }
  p.seat=()=>{
    if(p.chair){p.chair=null;interact();return true}
    if(!p.near||p.near.filled)return false
    p.chair=p.near;yaw=pitch=0;interact();return true
  }
  p.look=(x,y)=>{
    if(!enabled())return
    yaw-=x;pitch=Math.min(1.36,Math.max(-1.36,pitch-y))
  }
  canvas.addEventListener('click',e=>{
    if(enabled()&&!s.talking&&e.pointerType!=='touch'&&canvas.requestPointerLock){
      try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
    }
  })
  document.addEventListener('mousemove',e=>{
    if(document.pointerLockElement===canvas)p.look(e.movementX*.0023,e.movementY*.0023)
  })
  addEventListener('keydown',e=>{
    if(s.mode!=='play'||e.ctrlKey||e.metaKey||e.altKey)return
    if(s.talking){
      if(e.repeat)return
      if(e.code==='Escape'||e.code==='KeyQ')return action('leave')
      if(/^Digit[123]$/.test(e.code))return action('choose',Number(e.code.at(-1))-1)
      if(e.code!=='KeyM'&&e.code!=='KeyN')return
    }
    keys.add(e.code)
    if(!e.repeat)action(({KeyE:'sit',KeyH:'hand',KeyM:'mute',KeyN:'skip'})[e.code])
  })
  addEventListener('keyup',e=>keys.delete(e.code))
  addEventListener('blur',()=>keys.clear())
  p.update=dt=>{
    if(s.mode==='title'){
      camera.position.set(4.7,2.48,5)
      camera.rotation.set(-.08,.63,0,'YXZ');return
    }
    p.target=null
    if(enabled()&&!p.chair&&!s.talking){
      let u=keys.has('KeyD')-keys.has('KeyA')+p.stick.x
      let v=keys.has('KeyS')-keys.has('KeyW')+p.stick.y
      let step=dt*3.35/Math.max(1,Math.hypot(u,v))
      let x=p.x+(Math.cos(yaw)*u+Math.sin(yaw)*v)*step
      let z=p.z+(Math.cos(yaw)*v-Math.sin(yaw)*u)*step
      if(x!==p.x&&!blocked(x,p.z))p.x=x
      if(z!==p.z&&!blocked(p.x,z))p.z=z
      p.near=findSeat(1.29)
      if(s.segment==='fellowship'){
        let best=2.35
        for(const npc of npcs){
          if(!npc.available||!visibleFromDoor(p,npc))continue
          const dx=npc.x-p.x,dz=npc.z-p.z,d=Math.hypot(dx,dz)
          // Prefer speakers in the direction of view, especially within a group.
          const ahead=-Math.sin(yaw)*dx-Math.cos(yaw)*dz
          const rank=d+.62*(1-ahead/Math.max(.01,d))
          if(rank<best){p.target=npc;best=rank}
        }
        // A talkable NPC in range takes priority over a nearby empty chair (E = talk).
      }
    }
    let pos=p.chair||p
    camera.position.set(pos.x,p.chair&&!s.standing?1.31:1.68,pos.z-(p.chair ? (s.standing ? .56 : .14) : 0))
    // Keep the speaker's face clear of the bottom sheet or landscape card.
    const sideCard=s.talking&&innerHeight<=560
    const tilt=s.talking?(sideCard ? .19 : .34):s.prayer ? .33 : 0
    camera.rotation.set(pitch-tilt-Math.sin(s.nap*Math.PI/2)*.48,yaw-(sideCard ? .53 : 0),0,'YXZ')
  }
  return p
}
