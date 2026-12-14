import {state as s} from './meeting.js'

export function mobile(canvas,p){
  const pad=document.querySelector('#pad'),knob=pad.firstElementChild
  let id,look,x,y
  function move(e){
    if(e.pointerId!==id)return
    const r=pad.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2
    const limit=r.width*.32,d=Math.max(limit,Math.hypot(dx,dy))
    p.stick={x:dx/d,y:dy/d}
    knob.style.transform='translate('+dx/d*limit+'px,'+dy/d*limit+'px)'
  }
  pad.onpointerdown=e=>{id=e.pointerId;pad.setPointerCapture(id);move(e)}
  pad.onpointermove=move
  pad.onlostpointercapture=e=>{
    if(e.pointerId===id){p.stick={x:0,y:0};id=null;knob.style.transform=''}
  }
  canvas.onpointerdown=e=>{
    if(e.pointerType==='mouse'&&!s.talking)return
    look=e.pointerId;x=e.clientX;y=e.clientY;canvas.setPointerCapture(look)
  }
  canvas.onpointermove=e=>{
    if(look!==e.pointerId)return
    p.look((e.clientX-x)*.005,(e.clientY-y)*.005);x=e.clientX;y=e.clientY
  }
  canvas.onlostpointercapture=()=>look=null
}
