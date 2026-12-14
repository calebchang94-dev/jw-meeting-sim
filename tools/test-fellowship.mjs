// Run with node --test tools/test-fellowship.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {dialogues} from '../site/js/dialogues.js'
import {state as s,reset,tick,skip,talkTo,choose,raise,answer} from '../site/js/meeting.js'

const speaker=group=>({group,id:group+'-0',available:true})
for(const [speed,duration] of [['Normal',150],['Fast',65]]){
  test(speed+' reaches the cue mid-chat and waits 35 seconds for a chair',()=>{
    s.fast=speed==='Fast'
    reset()
    const player={chair:null,autoSeat(){this.chair={};return true}}
    assert.equal(s.minutes,1125)
    tick(duration/2,player)
    assert.equal(s.minutes,1132.5)
    talkTo(speaker('door'))
    choose(2)
    tick(duration/2,player)
    assert.ok(s.cue&&!s.talking)
    assert.equal(s.conversationsHad,0)
    assert.equal(s.minutes,1140)
    tick(34.9,player)
    assert.ok(s.cue&&!player.chair)
    tick(.2,player)
    assert.ok(player.chair)
    assert.equal(s.segment,'song1')
  })
}

test('a seated player sees the cue, then the full program with microphone pause',()=>{
  reset()
  const player={chair:{}}
  skip(player)
  assert.ok(s.cue)
  tick(3,player)
  for(const segment of ['song1','prayer1','talk','study','song2','prayer2']){
    assert.equal(s.segment,segment)
    if(segment==='study'){
      raise()
      tick(5,player)
      assert.equal(s.elapsed,0)
      s.popup=true
      assert.equal(answer(1),10)
      assert.equal(s.comments,1)
    }
    tick(s.duration,player)
  }
  assert.equal(s.mode,'end')
  assert.equal(s.minutes,1245)
})

test('every bilingual branch finishes, scores once per group and resets',()=>{
  function bilingual(text){
    assert.ok(text.zh?.trim()&&text.en?.trim())
  }
  for(const [group,{id,npcName,nodes}] of Object.entries(dialogues)){
    assert.equal(group,id)
    bilingual(npcName)
    for(const node of Object.values(nodes)){
      bilingual(node.line)
      if(!node.choices)continue
      assert.ok([2,3].includes(node.choices.length))
      for(const {text,next} of node.choices){
        bilingual(text)
        assert.ok(nodes[next])
      }
    }
    for(const [i,first] of nodes.start.choices.entries()){
      for(const [j,second] of nodes[first.next].choices.entries()){
        reset()
        assert.equal(s.fellowshipScore,0)
        assert.equal(s.conversationsHad,0)
        const points=nodes[second.next].points
        assert.ok(Number.isFinite(points))
        for(const member of [0,1]){
          assert.ok(talkTo({...speaker(group),id:group+'-'+member}))
          choose(i)
          assert.equal(choose(j),member===0?points:0)
          assert.ok(s.talking.done)
          tick(4)
          assert.equal(s.talking,null)
          assert.equal(s.conversationsHad,1)
          assert.equal(s.fellowshipScore,points)
        }
      }
    }
  }
})
