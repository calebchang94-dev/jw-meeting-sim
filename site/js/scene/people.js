import * as T from 'three'
import {seats} from './hall.js'
import {state as s} from '../meeting.js'
export function people(scene){
  const guests=seats.filter(a=>a.filled)
  const staff=[{x:-1.72,z:8.5},{x:0,z:-10.32},{x:-7,z:-6.9},{x:7,z:-6.9}]
  const all=guests.concat(staff),o=new T.Object3D()
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),all.length*21)
  mesh.frustumCulled=false;scene.add(mesh)
  const suits=[0x334867,0xd48668,0x507d86,0x854753,0x383746,0x907295,0x52604e,0xe4ae68]
  const skin=[0xf4ba89,0xc4835e,0xffd2a4,0x92573d,0xe6a279],hair=[0x302526,0x512f24,0x211f27,0x727077,0x864c31]
  const color=new T.Color()
  let n,session,cycle
  function part(x,y,z,w,h,d,col,a=0,b=0){
    o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(b,0,a);o.updateMatrix()
    mesh.setMatrixAt(n,o.matrix);mesh.setColorAt(n++,color.set(col))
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
    let phase=active?s.question:-1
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
          m.hold=true
          if(s.raised)s.popup=true
        }
      }else if(Math.abs(m.z+6.9)>.05){
        if(move(m,lane,m.z,dt))move(m,lane,-6.9,dt)
      }else move(m,side*7,-6.9,dt)
    }
    return active&&!s.raised&&(time-cycle)%10<6?target:null
  }
  return (time,dt,p)=>{
    n=0
    const target=handlers(time,dt,p)
    all.forEach((person,i)=>{
      const {x}=person,role=i-guests.length,guest=role<0,handler=role>=2
      const up=!guest||s.standing,dir=guest||role===0? -1:1
      const z=person.z-(guest&&up ? .56 : 0)
      const waving=guest && (target===person || target && i%11===s.question)
      const floor=role===1 ? 0.6 : 0
      const bob=.014*Math.sin(time*2+i)+.042*Math.max(0,Math.sin(time*.8+i)-.91)*10
      const y=floor+(up?1.17:.89)+bob+(person.walk?.033*Math.sin(time*15):0)
      const coat=guest?suits[i%8]:0x25374e,face=skin[(i*7)%5],top=hair[(i*3+Math.floor(i/5))%5]
      const dress=guest&&i%2,lean=s.prayer ? 0.12 : 0
      part(x,y,z,.48,.63,.31,coat)
      part(x,y+.14,z+dir*.16,.18,.31,.024,0xfff1de)
      if(!dress)part(x,y+.055,z+dir*.18,.065,.41,.03,suits[(i+3)%8])
      part(x,y+.51-lean,z+dir*lean,.365,.4,.355,face,0,dir*lean*5)
      part(x,y+.69-lean,z+dir*lean,.4,.154,.385,top,0,dir*lean*5)
      part(x,y+.54-lean,z-dir*(.149-lean),.401,dress ? 0.49 : .24,.123,top)
      part(x-.13,y+.6-lean,z+dir*(.149+lean),.15,.12,.09,top)
      for(let a of [-1,1]){
        if(!s.prayer)part(x+a*.084,y+.525,z+dir*.181,.033,.044,.016,0x352829)
        if(person.hold && a===(role===2 ? -1 : 1)){
          const arm=x+(role===2 ? -.24 : .24)
          part(arm,y+.17,z+.29,.14,.15,.51,coat)
          part(arm,y+.17,z+.56,.14,.14,.14,face)
        }else{
          const high=a===1&&waving
          part(x+a*.31,y+(high ? 0.46 : -.043),z,.14,.57,.19,coat,high?-.13:0)
          part(x+a*.34,y+(high ? 0.76 : -.32),z+dir*.06,.13,.145,.15,face)
        }
        const stride=person.walk?a*.16*Math.sin(time*12):0
        if(!up)part(x+a*.12,y-.24,z-.2,.21,.195,.61,coat)
        part(x+a*.12,floor+(up ? 0.48 : .31),z+(up?stride:-.43),.19,up ? 0.81 : .47,.2,0x303242)
        part(x+a*.12,floor+.082,z+(up?stride:-.43)+dir*.05,.2,.155,.31,0x24212b)
      }
      if(handler){
        const h=y+(person.hold ? .24 : -.21)
        const mx=x+(person.hold ? (role===2 ? -.24 : .24) : .34)
        const mz=z+(person.hold ? .56 : .06)
        part(mx,h,mz,.046,.32,.05,0x20232a)
        part(mx,h+.18,mz,.108,.12,.115,0x515560)
      }
    })
    mesh.count=n;mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
  }
}
