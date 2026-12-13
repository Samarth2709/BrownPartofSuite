// Evaluate actual skinned pad centroids from touchdown through lift-off.
// This catches foot sliding on turns that floor-contact checks alone miss.
import {Vector3} from 'three'
import assert from 'node:assert/strict'
import {cat,p,paws,flat,loc} from './contactRig.mjs'
import {commonFit} from '../../src/common/index.js'
const pads=Array.from({length:4},()=>[]), pos=p.geometry.attributes.position
for(const i of paws){
  if(pos.getY(i)>-.77)continue
  const j=(pos.getX(i)<0?2:0)+(pos.getZ(i)>0?1:0)
  pads[j].push(i)
}
const v=new Vector3(),eye=new Vector3(9,1.6,1),duration=55
const [tx,tz]=commonFit.scratch
const links=p.skeleton.bones.filter(b=>/^(back|fore)[RL][KHP]$/.test(b.name))
function measure(hz){
  const planted=[],spans=[]
  let deepest=0,airborne=0
  cat.reset();cat.tick(0,eye)
  const last=loc.clone()
  let maxSpeed=0,visits=0,wasUp=false,split=0
  for(let frame=0;frame<duration*hz;frame++){
    cat.tick(1/hz,eye)
    maxSpeed=Math.max(maxSpeed,last.distanceTo(loc)*hz)
    last.copy(loc)
    for(const b of links)assert.ok(Math.abs(b.position.length()-b.userData.bind.length())<1e-6,'Stretched lower leg')
    cat.root.updateMatrixWorld(true);p.skeleton.update()
    let support=0,insert=0
    for(const [j,indices] of pads.entries()){
      let x=0,z=0,gap=Infinity
      for(const i of indices){
        p.getVertexPosition(i,v).applyMatrix4(p.matrixWorld)
        x+=v.x;z+=v.z;gap=Math.min(gap,v.y-flat(v.x,v.z))
      }
      x/=indices.length;z/=indices.length
      deepest=Math.min(gap,deepest)
      const b=planted[j]
      if(gap<.00135){
        support++
        if(Math.hypot(x-tx,z-tz)<.14)insert++
        if(!b)planted[j]={frame,x,z,max:0}
        else b.max=Math.max(b.max,Math.hypot(x-b.x,z-b.z))
      }else if(b){
        if(frame-b.frame>hz/30)spans.push(1000*b.max)
        planted[j]=null
      }
    }
    if(!support)airborne++
    if(insert===4&&!wasUp){visits++;wasUp=true}
    if(!insert)wasUp=false
    if(insert&&insert<support)split++
  }
  for(const b of planted)if(b)spans.push(1000*b.max)
  spans.sort((a,b)=>a-b)
  const pct=q=>+spans[Math.floor((spans.length-1)*q)].toFixed(3)
  const contact={hz,frames:duration*hz,stances:spans.length,p90mm:pct(.9),maxMM:pct(1),deepestMM:+(1000*deepest).toFixed(3),airborne,visits,split,maxSpeed}
  console.log(JSON.stringify(contact))
  assert.ok(spans.length>210,'Incomplete walking cycle')
  assert.ok(spans.at(-1)<5,'A planted paw slid more than 5 mm')
  assert.ok(deepest>-.002,'A paw went through the floor')
  assert.equal(airborne,0,'Walking without a supporting paw')
  assert.equal(visits,2,'Missing return to the scratcher')
  assert.ok(split>hz*.4,'Expected steps between different support heights')
  assert.ok(maxSpeed<.6,'Body jumped at a transition')
}
for(const hz of [30,60,120])measure(hz)
// A visitor in the stepping zone causes a pause before the first lift.
const visitor=new Vector3(tx,1.52,tz-.35)
cat.reset();cat.tick(0,visitor)
const start=loc.clone()
for(let i=0;i<360;i++)cat.tick(1/60,visitor)
assert.ok(start.distanceTo(loc)<.001)
for(let i=0;i<300;i++)cat.tick(1/60,eye)
assert.ok(start.distanceTo(loc)>.75)
