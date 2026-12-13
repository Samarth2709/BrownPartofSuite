import test from 'node:test'
import assert from 'node:assert/strict'
import {daylightMeter} from '../src/courtyard.js'
import {human} from '../src/navigation.js'

test('Direct and reflected daylight keep a shared response through pose changes',()=>{
  const meter=daylightMeter(), {response,eastView}=meter.uniforms
  const shared=response.value
  meter.update(.45)
  const west=shared.clone()
  assert.equal(eastView.value,0)
  meter.update(6)
  assert.deepEqual(shared.toArray(),[1,1,1,1])
  meter.update(14.65-.45)
  assert.equal(eastView.value,1)
  assert.equal(shared,response.value)
  assert.ok(west.sub(shared).length()<1e-12)
  assert.ok(shared.y>0&&shared.y<1)
})

test('Window adaptation is independent of the refresh rate',()=>{
  const end=[]
  for(const hz of [30,60,120,144]){
    const meter=daylightMeter()
    for(let i=0;i<hz/2;i++)meter.update(.45,1/hz)
    const r=meter.uniforms.response.value
    assert.ok(r.y>.15&&r.y<.35)
    end.push(r)
  }
  for(const r of end)assert.ok(r.clone().sub(end[0]).length()<1e-12)
})

test('Approaching the west or east window at walking speed avoids a color step',()=>{
  for(const east of [false,true]){
    const meter=daylightMeter(),hz=30
    const r=meter.uniforms.response.value
    let last=r.clone(),max=0
    for(let gap=6;gap>.28;gap-=human.pace/hz){
      meter.update(east?14.65-gap:gap,1/hz)
      r.toArray().forEach((value,i)=>{
        const delta=last.getComponent(i)-value
        assert.ok(delta>=0&&value>=0)
        max=Math.max(max,delta)
      })
      last.copy(r)
    }
    assert.ok(max<.075)
    assert.ok(r.y<.45)
  }
})
