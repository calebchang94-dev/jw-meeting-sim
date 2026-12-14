import {Vector3} from 'three'
import {visibleFromDoor} from './scene/hall.js'
import {state as s,segments} from './meeting.js'
import {t,en} from './i18n.js'
import {dialogues} from './dialogues.js'
const $=sel=>document.querySelector(sel)
const set=(sel,str)=>{let el=$(sel);if(el.textContent!==str)el.textContent=str}
const svg=path=>'<svg viewBox="0 0 24 24">'+path+'</svg>'
const clock=v=>Math.floor(v/60)+':'+String(Math.floor(v%60)).padStart(2,'0')
const coarse=matchMedia('(pointer:coarse)')
const help=(k,label)=>'<kbd>'+k+'</kbd>'+t(label)
let notice='',until=0,extra='',last=''
export function toast(key,value=''){
  notice=key;extra=value;until=performance.now()+2300
}
export function initUI(action,ready){
  for(let id of ['lang','mute','normal','fast','start','sit','hand','skip','restart','back','leave']){
    $('#'+id).onclick=()=>action(id)
  }
  document.querySelectorAll('#choices button').forEach((b,i)=>b.onclick=()=>action('answer',i))
  document.querySelectorAll('#replies button').forEach((b,i)=>b.onclick=()=>action('choose',i))
  ready.then(()=>{
    $('#start span').dataset.t='start'
    $('#start span').textContent=t('start')
    $('#start').disabled=false
  })
}

// DOM labels keep the text sharp without adding a draw call per guest.
const labels=new Map(),point=new Vector3(),placed=[]
function renderLabels(p,show){
  const layer=$('#labels')
  if(layer.hidden===show)layer.hidden=!show
  if(!show)return
  placed.length=0
  const width=innerWidth,height=innerHeight
  for(const npc of p.npcs){
    let el=labels.get(npc)
    const distance=Math.hypot(npc.x-p.x,npc.z-p.z)
    const near=distance<4.4
    let visible=npc.available&&distance<7.5&&(near||!npc.talked)&&visibleFromDoor(p,npc)
    if(visible){
      point.set(npc.x,1.97,npc.z).project(p.camera)
      visible=point.z<1&&point.z>0&&Math.abs(point.x)<.97&&Math.abs(point.y)<.92
    }
    if(!visible){
      if(el&&!el.hidden)el.hidden=true
      continue
    }
    if(!el){
      el=document.createElement('span')
      layer.append(el);labels.set(npc,el)
    }
    if(el.hidden)el.hidden=false
    const name=near?npc.name:''
    if(el.textContent!==name)el.textContent=name
    el.classList.toggle('new',!npc.talked)
    el.classList.toggle('target',npc===p.target)
    // Approximate tag widths to avoid forcing a browser layout per speaker.
    const half=near?28+name.length*(en?4:7):12
    const x=Math.round(Math.max(half,Math.min(width-half,(point.x+1)*width/2)))
    let y=Math.round((1-point.y)*height/2)
    while(placed.some(tag=>Math.abs(tag.x-x)<half+tag.half&&Math.abs(tag.y-y)<31))y-=32
    placed.push({x,y,half})
    el.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-100%)'
  }
}
function renderChat(p,chat){
  $('#dialogue').hidden=!chat
  for(const id of ['#actions','#pad','#dot'])$(id).hidden=!!chat
  if(!chat)return
  const node=dialogues[chat.group].nodes[chat.node],lang=en?'en':'zh'
  set('#speaker',p.npcs.find(n=>n.id===chat.id).name)
  set('#line',node.line[lang])
  $('#leave').innerHTML=help('Q','leave')
  document.querySelectorAll('#replies button').forEach((b,i)=>{
    const choice=node.choices?.[i]
    b.hidden=!choice
    if(choice){
      b.innerHTML='<kbd>'+(i+1)+'</kbd>'
      b.append(choice.text[lang])
    }
  })
  $('#dialogue').scrollTop=0
}
export function renderUI(p){
  const now=performance.now(),chat=s.talking,social=s.segment==='fellowship'
  const target=social&&!p.chair&&p.target
  const key=[en,s.mode,s.segment,s.question,s.popup,s.muted,s.fast,s.raised,!!p.chair,
    !!target,chat?.id,chat?.node].join('-')
  if(last!==key){
    last=key
    document.body.dataset.mode=s.mode
    document.querySelectorAll('[data-t]').forEach(el=>el.textContent=t(el.dataset.t))
    document.title=t('title')+(en?' ':'')+t('second')+' 3D'
    $('#lang').innerHTML=svg('<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M2 12h20"/>')+(en?'中':'EN')
    $('#mute').innerHTML=svg('<path d="M2 9h4l6-5v16l-6-5H2z"/>'+(s.muted?'<path d="m16 9 6 6m0-6-6 6"/>':'<path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>'))
    $('#mute').ariaLabel=$('#mute').title=t(s.muted?'sound':'mute')+' (M)'
    for(let id of ['normal','fast']){
      $('#'+id).innerHTML=t(id)+'<span>'+(id==='normal'?9:4)+' '+t('min')+'</span>'
      $('#'+id).classList.toggle('selected',s.fast===(id==='fast'))
    }
    $('#keys').innerHTML=[['WASD','move'],[t('mouse'),'look'],['Esc','release'],['E','seat'],['H','hand'],['N','skip'],['M','mute']].map(a=>'<div>'+help(...a)+'</div>').join('')
    set('#segment',t(s.segment))
    set('#step',social?t('untilStart'):s.cue?t(p.chair?'ready':'auto'):(s.index-1)+' / '+(segments.length-2))
    $('#sit').innerHTML=help('E',p.chair?'stand':target?'chat':'sit')
    $('#sit').classList.toggle('active',!!target||s.cue&&!p.chair)
    $('#hand').innerHTML=help('H',s.raised?'raised':'hand')
    $('#hand').classList.toggle('active',s.segment==='study')
    $('#skip').innerHTML=help('N','skip')
    set('#studyText',s.segment==='study' ? t('q'+s.question).replace('|','\n') : '')
    $('#choices').hidden=!s.popup
    $('#banner').hidden=!s.cue
    $('#social').hidden=!(social||s.cue)
    $('#meter').hidden=social||s.cue
    set('#count',s.conversations+' / '+Object.keys(dialogues).length)
    set('#points',String(s.fellowshipScore))
    renderChat(p,chat)
    if(s.popup||chat||s.mode!=='play')document.pointerLockElement && document.exitPointerLock?.()
    if(s.popup){
      set('#question',t('q'+s.question).split('|')[1])
      const options=t('a'+s.question).split('|')
      document.querySelectorAll('#choices button').forEach((b,i)=>b.textContent=options[i])
    }
    if(s.mode==='end')$('#stats').innerHTML=Object.entries({conversations:s.conversationsHad,friendly:s.fellowshipScore,hands:s.hands,comments:s.comments,score:s.score,bored:Math.round(s.bored)+'%',time:clock(s.spent)}).map(([k,v])=>'<div class="row">'+t(k)+'<strong>'+v+'</strong></div>').join('')
  }
  if(s.mode!=='play')return
  renderLabels(p,social&&!chat&&!p.chair)
  set('time',clock(s.minutes-720)+' PM')
  $('progress').value=Math.min(1,s.elapsed/s.duration)
  set('#remaining',s.cue&&p.chair?'':clock(Math.ceil(s.duration-s.elapsed)))
  $('meter').value=s.bored;set('#percent',Math.floor(s.bored)+'%')
  set('#toast',now<until&&(!chat||chat.done)&&!s.cue?t(notice)+extra:'')
  const hint=target?(coarse.matches?'chatTap':'chatHint'):p.near?(coarse.matches?'tap':'prompt'):null
  set('#hint',hint&&!chat&&!p.chair&&!s.popup?t(hint):'')
  let sub=s.cue?'announce':social?(s.greeting>s.spent?'greeting':null):
    s.nap?'nap':s.prayer?(s.segment==='prayer1'?'pray':'closing'):
    s.spent%19<2&&s.spent>10?['aside','cough','aside2'][Math.floor(s.spent/19)%3]:null
  set('#subtitle',sub&&!s.popup&&!chat?t(sub):'')
}
