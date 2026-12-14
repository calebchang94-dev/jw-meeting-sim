import * as T from 'three'
import {t,en} from './i18n.js'
import {state as s} from './meeting.js'
function panel(scene,w,h,x,y,z,width,height){
  const c=document.createElement('canvas');c.width=w;c.height=h
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const mesh=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map,transparent:true}))
  mesh.position.set(x,y,z);scene.add(mesh)
  return [c.getContext('2d'),map]
}
export function createScreen(scene){
  const [c,map]=panel(scene,1536,720,0,3.93,-11.76,8.22,3.86)
  const [k,clock]=panel(scene,384,384,7,5.55,-12.1,1.18,1.18)
  let last,minute
  return ()=>{
    if(minute!==Math.floor(s.minutes)){
      minute=Math.floor(s.minutes)
      k.save();k.translate(192,192)
      k.beginPath();k.arc(0,0,183,0,7);k.fillStyle='#fff6dd';k.fill()
      k.strokeStyle='#302837';k.lineWidth=17;k.stroke()
      k.fillStyle=k.strokeStyle
      for(let i=0;i<12;i++){k.fillRect(-5,-164,10,26);k.rotate(Math.PI/6)}
      for(let [period,length] of [[720,93],[60,133]]){
        k.save();k.rotate(minute*2*Math.PI/period);k.fillRect(-8,-length,16,length+18);k.restore()
      }
      k.restore();clock.needsUpdate=true
    }
    const social=s.segment==='fellowship'
    const key=s.segment+s.question+en+(social?minute:'')
    if(last===key)return
    last=key
    const sky=c.createLinearGradient(0,0,0,720)
    sky.addColorStop(0,'#325c80');sky.addColorStop(.68,'#efa977');sky.addColorStop(1,'#ffe8a1')
    c.fillStyle=sky;c.fillRect(0,0,1536,720)
    c.fillStyle='#ffe6a4';c.beginPath();c.arc(1250,451,87,0,7);c.fill()
    for(let i=0;i<4;i++){
      c.fillStyle=['#af7772','#785e71','#414960','#1e3449'][i]
      c.beginPath();c.moveTo(0,720)
      for(let x=0;x<=1550;x+=25)c.lineTo(x,490+i*62+Math.sin(x/163+i*2)*57+Math.cos(x/64+i)*18+Math.sin(x*.13)*5)
      c.lineTo(1550,720);c.fill()
    }
    function line(str,y,size){
      c.textAlign='center';c.fillStyle='#fffbea';c.font='bold '+size+'px sans-serif';c.shadowColor='#29264099';c.shadowBlur=12;c.fillText(str,768,y,1420)
    }
    let detail=social?['6:'+minute%60+' PM',t('starts'),'− '+(1140-minute)+' '+t('min')]:
      s.cue?['7:00 PM']:s.segment==='study'?t('q'+s.question).split('|'):s.segment==='talk'?[t('topic'),...t('points').split(/[|｜]/)]:s.segment.startsWith('song')?[t('number')+'  0'+(s.segment==='song1'?1:2)]:[]
    line(t(s.segment),detail.length?128:365,detail.length?84:136)
    detail.forEach((v,i)=>line(v,235+i*85,65))
    map.needsUpdate=true
  }
}
