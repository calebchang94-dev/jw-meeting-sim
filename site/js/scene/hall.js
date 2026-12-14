import * as T from 'three'
import {createScreen} from '../screen.js'
export const seats=[],rows=[]
export const entranceZ=12,spawnZ=20.5
// Test the sightline through the doorway before showing a label or talking.
export function visibleFromDoor(a,b){
  if((a.z-entranceZ)*(b.z-entranceZ)>=0)return true
  return Math.abs(a.x+(b.x-a.x)*(entranceZ-a.z)/(b.z-a.z))<1.96
}
export function hall(scene){
  scene.background=new T.Color(0xf6c993)
  scene.add(new T.HemisphereLight(0xfff5e7,0xffd2bd,1.85))
  const sun=new T.DirectionalLight(0xffe1ba,2.05)
  sun.position.set(7,9,-4);scene.add(sun)
  const groups=new Map(),o=new T.Object3D()
  const cube=new T.BoxGeometry(),leaf=new T.DodecahedronGeometry(.5),pot=new T.CylinderGeometry(.5,.36,1,10)
  function shape(g,x,y,z,w,h,d,c,rz=0,ry=0,rx=0){
    o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.set(w,h,d);o.updateMatrix()
    if(!groups.has(g))groups.set(g,[])
    groups.get(g).push([o.matrix.clone(),c])
  }
  const box=(...a)=>shape(cube,...a)
  const glow=new T.BoxGeometry()
  const wood=0x975b3d,trim=0x60392d,metal=0x293744
  // Tile a small woven pattern across the floor without extra geometry.
  const weave=document.createElement('canvas')
  weave.width=weave.height=128
  const carpet=weave.getContext('2d')
  carpet.fillStyle='#455767'
  carpet.fillRect(0,0,128,128)
  for(let i=0;i<128;i+=4){
    carpet.fillStyle='#ffffff10';carpet.fillRect(0,i,128,1)
    carpet.fillStyle='#14233833';carpet.fillRect(i,0,1,128)
  }
  const tile=new T.CanvasTexture(weave)
  tile.colorSpace=T.SRGBColorSpace
  tile.wrapS=tile.wrapT=T.RepeatWrapping
  tile.repeat.set(18,25)
  const floor=new T.Mesh(new T.PlaneGeometry(18,25),new T.MeshLambertMaterial({map:tile}))
  floor.rotation.x=-Math.PI/2;floor.position.y=-.01;scene.add(floor)
  box(0,0,0,2.18,.015,24,0x647785)
  for(let side of [-1,1]){
    box(side*1.08,.012,0,.035,.01,24,0xd4ad76)
    box(side*9,3.3,0,.14,6.6,25,0xe6d8c5)
    box(side*8.9,.53,0,.1,1.06,25,wood)
    box(side*8.85,1.09,0,.16,.09,25,trim)
    for(let z=-7;z<=9;z+=4){
      box(side*8.87,3.25,z,.13,4,2.9,wood)
      shape(glow,side*8.77,3.25,z,.08,3.77,2.66,0xffdfa4)
      for(let i=-2;i<=2;i++){
        const height=1.35+.31*Math.sin(i*5+z)
        shape(glow,side*8.72,1.36+height/2,z+i*.524,.032,height,.526,0xd6aa77)
        shape(leaf,side*8.7,1.65+height*.65,z+i*.51,.084,1.34,.67,0x869869)
      }
      box(side*8.6,3.25,z,.06,3.8,.07,trim)
      box(side*8.6,3.8,z,.06,.07,2.7,trim)
      box(side*8.65,1.27,z,.53,.11,3,wood)
      box(side*8.77,3,z+2,.3,6, .28,wood)
      shape(glow,side*8.59,3.5,z+2,.1,.64,.25,0xffedba)
    }
    for(let i=0;i<3;i++)box(side*(3+i*2.1),.04,10,1.6,.08,.92,0x304454)
  }
  box(0,6.6,0,18,.2,25,0xe8e2d7)
  for(let z=-11;z<12;z+=3){
    box(0,6.45,z,18,.1,.06,0xb7ac99)
    for(let x of [-6,-2,2,6]){
      box(x,6.39,z+1.4,1.8,.15,.99,0x82756c)
      shape(glow,x,6.3,z+1.4,1.67,.07,.88,0xfff8df)
    }
  }
  for(let x=-8;x<=8;x+=4)box(x,6.44,0,.075,.1,25,0xb7ac99)
  // The open leaves sit against the jambs. Outside details use the same
  // instanced shapes and lighting as the interior.
  const sky=new T.SphereGeometry(46,32,20)
  const colors=[],skyColor=new T.Color(),dusk=new T.Color(0xffca91),blue=new T.Color(0x5676ac)
  for(let i=0;i<sky.attributes.position.count;i++){
    const t=T.MathUtils.clamp(sky.attributes.position.getY(i)/26,0,1)
    skyColor.lerpColors(dusk,blue,Math.sqrt(t)).toArray(colors,i*3)
  }
  scene.add(new T.Mesh(sky.setAttribute('color',new T.Float32BufferAttribute(colors,3)),
    new T.MeshBasicMaterial({side:T.BackSide,vertexColors:true})))
  box(0,-.14,25,68,.15,52,0x658852)
  box(0,-.065,13.8,12,.1,3.4,0xd6b393)
  for(let i=0;i<12;i++)box(0,-.06,16.1+i*1.2,5,.1,1.17,0xe4c8a5)
  box(0,4.9,entranceZ,4.2,3.4,.2,0xdcccb8)
  box(0,3.27,12,4.4,.19,.5,trim)
  box(0,4.97,13.24,12,.24,3.2,trim)
  box(0,4.82,13.24,11.8,.09,3,wood)
  box(0,6.68,12.26,18.8,.26,1.4,trim)
  box(0,4.01,12.22,4.6,1.06,.23,0x233e4b)
  const sign=document.createElement('canvas');sign.width=1024;sign.height=224
  const ink=sign.getContext('2d')
  ink.textAlign='center';ink.fillStyle=ink.strokeStyle='#ffdfa3';ink.lineWidth=5
  ink.strokeRect(10,10,1004,204)
  ink.font='bold 101px sans-serif';ink.fillText('聚 會 所',512,118)
  ink.font='bold 48px sans-serif';ink.fillText('MEETING HALL',512,184)
  const signMap=new T.CanvasTexture(sign);signMap.colorSpace=T.SRGBColorSpace
  const plaque=new T.Mesh(new T.PlaneGeometry(4.52,1),new T.MeshBasicMaterial({map:signMap,transparent:true}))
  plaque.position.set(0,4.01,12.34);scene.add(plaque)
  for(const side of [-1,1]){
    box(side*5.55,3.25,12,6.9,6.5,.2,0xdcccb8)
    box(side*2.08,1.6,12,.22,3.2,.5,trim)
    box(side*2.04,1.55,13,.14,3.1,1.96,wood)
    box(side*2.04,1.98,13,.17,1.65,1.56,0x8eb1bb)
    box(side*1.91,1.28,13.73,.12,.6,.08,0xe7bd79)
    box(side*4.98,2.4,14.36,.36,4.8,.36,wood)
    box(side*4.98,.48,14.36,.62,.96,.62,trim)
    box(side*5.54,.52,12.14,6.86,1.04,.12,wood)
    for(let x of [4.5,7.24]){
      box(side*x,2.66,12.14,2.2,2.9,.14,trim)
      shape(glow,side*x,2.66,12.24,1.99,2.69,.08,0xffdf9c)
      box(side*x,2.66,12.3,.08,2.7,.08,wood)
      box(side*x,3.2,12.3,2,.08,.08,wood)
    }
    box(side*2.7,2.41,12.29,.38,.73,.3,metal)
    shape(glow,side*2.7,2.41,12.33,.39,.56,.31,0xffecba)
    for(let i=0;i<7;i++){
      const z=16.25+i*1.18
      shape(leaf,side*3.45,.31,z,1.58,1.1,1.72,i%2?0x527c50:0x365d46)
      if(i%3===0){
        box(side*2.68,.34,z,.18,.75,.18,metal)
        shape(glow,side*2.68,.64,z,.21,.18,.21,0xffda85)
      }
      const x=side*(5.7+(i%2)*3),depth=15.9+i*2.6
      box(x,1.5,depth,.4,3,.4,trim)
      shape(leaf,x,3.35,depth,3.8,4.4+i%3,3.7,i%2?0x517644:0x39705a)
      shape(leaf,x-side,2.7,depth+.75,2.36,2.86,2.4,0x7b9746)
    }
  }
  box(0,3.3,-12.4,18,6.6,.2,0xc69b74)
  box(0,3.3,-12.17,11,6.6,.2,trim)
  for(let i=-25;i<=25;i++)box(i*.211,3.3,-12,.14,6.6,.18,i%3?wood:0xb67648)
  for(let side of [-1,1]){
    shape(glow,side*5.5,3.3,-12,.08,6.6,.12,0xffdf91)
    box(side*6.75,4.25,-12,.72,1.18,.42,metal)
    for(let j=0;j<7;j++)box(side*6.75,4+j*.085,-11.78,.6,.025,.04,0x58616a)
  }
  box(0,.28,-10.7,16,.56,3.6,wood)
  box(0,.55,-10.7,16.1,.1,3.68,0x995d45)
  for(let i=0;i<2;i++)box(0,.1+i*.1,-8.25-i*.42,5,.2+i*.2,.44,0xb37c58)
  box(0,3.93,-11.88,8.5,4.1,.18,0x252931)
  box(0,1.14,-9.65,1.42,1.08,.72,trim)
  box(0,1.18,-9.26,1.23,.86,.08,wood)
  box(0,1.74,-9.65,1.74,.13,.94,0xb9794a)
  box(.45,1.98,-9.72,.04,.42,.04,metal,.32)
  box(.38,2.18,-9.78,.09,.09,.27,metal)
  function plant(x,y,z){
    shape(pot,x,y+.34,z,.85,.68,.85,0xf9e1bb)
    for(let i=0;i<13;i++){
      let a=i*2.4
      shape(leaf,x+.34*Math.cos(a),y+1.1+i%4*.14,z+.34*Math.sin(a),.38,1.35,.42,[0x417858,0x62884c,0x285944][i%3],-.68+i%4*.12,-a)
    }
  }
  for(let side of [-1,1]){
    plant(side*3.24,0,13.41);plant(side*4.35,.6,-10); plant(side*7.9,0,10.6)
    const x=side*7.8
    box(x,.89,8,1.24,.13,2.8,wood)
    for(let dz of [-1,1])box(x,.42,8+dz,1,.85,.14,trim)
    for(let i=0;i<4;i++)box(x,.99+i*.06,8,.53,.06,.76,i%2?0xfaf2d4:0x367678)
  }
  // Soft contact patches share a single instanced plane.
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64
  const ctx=canvas.getContext('2d'),fade=ctx.createRadialGradient(32,32,0,32,32,32)
  fade.addColorStop(0,'#10162bdd');fade.addColorStop(1,'#10162b00')
  ctx.fillStyle=fade;ctx.fillRect(0,0,64,64)
  const shadow=new T.PlaneGeometry()
  for(let r=0;r<8;r++)for(let side of [-1,1]){
    let z=-5.8+r*1.65
    rows.push({z,side})
    for(let j=0;j<5;j++){
      const x=side*(1.65+j*1.06),filled=(r*7+j*3+(side+1)*2)%10<4
      seats.push({x,z,filled})
      shape(shadow,x,.015,z,1.75,1.62,1,0xffffff,0,0,-Math.PI/2)
      for(let dx of [-.36,.36]){
        for(let dz of [-.29,.29])box(x+dx,.235,z+dz,.055,.47,.06,metal)
        box(x+dx,.75,z+.32,.052,.61,.055,metal)
      }
      box(x,.49,z,.94,.15,.84,0x387586)
      box(x,.9,z+.33,.96,.72,.14,0x21455a,0,0,.1)
      box(x,.91,z+.32,.9,.65,.2,0x36667a,0,0,.1)
    }
  }
  for(let [geo,items] of groups){
    const mat=geo===shadow?new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false}):geo===glow?new T.MeshBasicMaterial():new T.MeshLambertMaterial()
    let mesh=new T.InstancedMesh(geo,mat,items.length)
    items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(color))})
    scene.add(mesh)
  }
  return createScreen(scene)
}
