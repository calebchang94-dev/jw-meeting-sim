import {state as s,segments} from './meeting.js'
import {t,en} from './i18n.js'
const $=sel=>document.querySelector(sel)
const set=(sel,str)=>{let el=$(sel);if(el.textContent!==str)el.textContent=str}
const svg=path=>'<svg viewBox="0 0 24 24">'+path+'</svg>'
const clock=v=>Math.floor(v/60)+':'+String(Math.floor(v%60)).padStart(2,'0')
let notice='',until=0,extra='',last=''
export function toast(key,value=''){
  notice=key;extra=value;until=performance.now()+2300
}
export function initUI(action,ready){
  for(let id of ['lang','mute','normal','fast','start','sit','hand','skip','restart','back']){
    $('#'+id).onclick=()=>action(id)
  }
  document.querySelectorAll('#choices button').forEach((b,i)=>b.onclick=()=>action('answer',i))
  ready.then(()=>{
    $('#start span').dataset.t='start'
    $('#start span').textContent=t('start')
    $('#start').disabled=false
  })
}
export function renderUI(p){
  const now=performance.now(),key=[en,s.mode,s.segment,s.question,s.popup,s.muted,s.fast,s.raised,!!p.chair,s.standing].join('-')
  if(last!==key){
    last=key
    document.body.dataset.mode=s.mode
    document.querySelectorAll('[data-t]').forEach(el=>el.textContent=t(el.dataset.t))
    document.title=t('title')+(en?' ':'')+t('second')+' 3D'
    $('#lang').innerHTML=svg('<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M2 12h20"/>')+(en?'中':'EN')
    $('#mute').innerHTML=svg('<path d="M2 9h4l6-5v16l-6-5H2z"/>'+(s.muted?'<path d="m16 9 6 6m0-6-6 6"/>':'<path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>'))
    $('#mute').ariaLabel=$('#mute').title=t(s.muted?'sound':'mute')+' (M)'
    for(let id of ['normal','fast']){
      $('#'+id).innerHTML=t(id)+'<span>'+(id==='normal'?7:3)+' '+t('min')+'</span>'
      $('#'+id).classList.toggle('selected',s.fast===(id==='fast'))
    }
    const help=(k,label)=>'<kbd>'+k+'</kbd>'+t(label)
    $('#keys').innerHTML=[['WASD','move'],[t('mouse'),'look'],['Esc','release'],['E','seat'],['H','hand'],['N','skip'],['M','mute']].map(a=>'<div>'+help(...a)+'</div>').join('')
    set('#segment',t(s.segment));set('#step',(s.index+1)+' / '+segments.length)
    $('#sit').innerHTML=help('E',p.chair?'stand':'sit')
    $('#hand').innerHTML=help('H',s.raised?'raised':'hand')
    $('#hand').classList.toggle('active',s.segment==='study')
    $('#skip').innerHTML=help('N','skip')
    set('#studyText',s.segment==='study' ? t('q'+s.question).replace('|','\n') : '')
    $('#choices').hidden=!s.popup
    if(s.popup||s.mode!=='play')document.pointerLockElement && document.exitPointerLock?.()
    if(s.popup){
      set('#question',t('q'+s.question).split('|')[1])
      const options=t('a'+s.question).split('|')
      document.querySelectorAll('#choices button').forEach((b,i)=>b.textContent=options[i])
    }
    if(s.mode==='end')$('#stats').innerHTML=Object.entries({hands:s.hands,comments:s.comments,score:s.score,bored:Math.round(s.bored)+'%',time:clock(s.spent)}).map(([k,v])=>'<div class="row">'+t(k)+'<strong>'+v+'</strong></div>').join('')
  }
  if(s.mode!=='play')return
  set('time',clock(s.minutes-720)+' PM')
  $('progress').value=s.elapsed/s.duration
  set('#remaining',clock(Math.ceil(s.duration-s.elapsed)))
  $('meter').value=s.bored;set('#percent',Math.floor(s.bored)+'%')
  set('#toast',now<until?t(notice)+extra:'')
  set('#hint',p.near&&!p.chair&&!s.popup?t(matchMedia('(pointer:coarse)').matches?'tap':'prompt'):'')
  let sub=s.nap?'nap':s.prayer?(s.index===2?'pray':'closing'):s.index===0&&s.spent<6?'greeting':s.spent%19<2&&s.spent>10?['aside','cough','aside2'][Math.floor(s.spent/19)%3]:null
  set('#subtitle',sub&&!s.popup?t(sub):'')
}
