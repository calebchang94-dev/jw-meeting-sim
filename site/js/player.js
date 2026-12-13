import {rows,seats} from './scene/hall.js'
import {state as s,interact} from './meeting.js'
export function player(camera,canvas,action){
  const keys=new Set(),p={stick:{x:0,y:0}}
  let yaw,pitch
  const enabled=()=>s.mode==='play'&&!s.popup
  p.teleport=(x,z)=>{
    Object.assign(p,{x,z,chair:null,near:null})
    yaw=pitch=0
  }
  p.teleport(0,10.6)
  function blocked(x,z){
    return Math.abs(x)>8.32||z>11.1||z< -7.68||
      rows.some(r=>Math.abs(r.z-z)<.61&&x*r.side>1&&x*r.side<6.56)||
      (Math.abs(x)>6.89&&z>6.3)||(Math.abs(x+1.72)<.52&&Math.abs(z-8.5)<.53)
  }
  p.seat=()=>{
    if(p.chair){p.chair=null;interact();return true}
    if(!p.near)return false
    p.chair=p.near;yaw=pitch=0;interact();return true
  }
  p.look=(x,y)=>{
    if(!enabled())return
    yaw-=x;pitch=Math.min(1.36,Math.max(-1.36,pitch-y))
  }
  canvas.addEventListener('click',e=>{
    if(enabled()&&e.pointerType!=='touch'&&canvas.requestPointerLock){
      try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
    }
  })
  document.addEventListener('mousemove',e=>{
    if(document.pointerLockElement===canvas)p.look(e.movementX*.0023,e.movementY*.0023)
  })
  addEventListener('keydown',e=>{
    if(s.mode!=='play'||e.ctrlKey||e.metaKey||e.altKey)return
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
    if(enabled()&&!p.chair){
      let u=keys.has('KeyD')-keys.has('KeyA')+p.stick.x
      let v=keys.has('KeyS')-keys.has('KeyW')+p.stick.y
      let step=dt*3.35/Math.max(1,Math.hypot(u,v))
      let x=p.x+(Math.cos(yaw)*u+Math.sin(yaw)*v)*step
      let z=p.z+(Math.cos(yaw)*v-Math.sin(yaw)*u)*step
      if(!blocked(x,p.z))p.x=x
      if(!blocked(p.x,z))p.z=z
      let best=1.29;p.near=null
      for(let seat of seats){
        let d=Math.hypot(seat.x-p.x,seat.z-p.z)
        if(!seat.filled&&d<best){best=d;p.near=seat}
      }
    }
    let pos=p.chair||p
    camera.position.set(pos.x,p.chair&&!s.standing?1.31:1.68,pos.z-(p.chair ? (s.standing ? .56 : .14) : 0))
    camera.rotation.set(pitch-(s.prayer ? 0.33 : 0)-Math.sin(s.nap*Math.PI/2)*.48,yaw,0,'YXZ')
  }
  return p
}
