import test from 'node:test'
import assert from 'node:assert/strict'
import {Group, Vector3} from 'three'
import {nearSweeps, offsets, virtualSources} from '../src/lighting/area.js'

test('area light taps span the luminous disk and conserve its centering and variance',()=>{
  const avg=fn=>offsets.reduce((s,[x,z])=>s+fn(x,z),0)/offsets.length
  assert.ok(offsets.length>=19)
  assert.ok(offsets.every(([x,z])=>x*x+z*z<=1))
  assert.ok(Math.abs(avg(x=>x))<1e-7)
  assert.ok(Math.abs(avg((x,z)=>z))<1e-7)
  assert.ok(Math.abs(avg((x,z)=>x*z))<1e-7)
  assert.ok(Math.abs(avg((x,z)=>x*x-z*z))<1e-7)
  assert.ok(Math.abs(avg((x,z)=>x*x+z*z)-.5)<.02)
  // Analytic area of a circular segment for a sweeping edge.
  for(let angle=0;angle<Math.PI;angle+=.11){
    for(let h=-1;h<=1;h+=.01){
      const exact=(Math.acos(h)-h*Math.sqrt(Math.max(0,1-h*h)))/Math.PI
      const sampled=avg((x,z)=>Number(x*Math.cos(angle)+z*Math.sin(angle)>h))
      assert.ok(Math.abs(exact-sampled)<.10)
    }
  }
})

const lamp=(x,y,z,r=.17,range=4)=>({p:new Vector3(x,y,z),axis:new Vector3(0,-1,0),r,range})
test('sampling follows the full arc of the leaf in world space, independent of its starting angle',()=>{
  const room=new Group(), hinge=new Group(), leaf=new Group(), batch=new Group()
  room.position.set(3,1.4,-2)
  room.rotation.y=-Math.PI/2
  room.add(hinge)
  hinge.add(leaf,batch)
  hinge.userData.door={closed:0,openAngle:Math.PI/2}
  leaf.position.set(.43,0,0)
  leaf.userData.blocks=[{x:0,y:1,z:0,w:.86,h:2,d:.042}]
  const lamps=[lamp(3,3.6,-1.2),lamp(3.56,3.6,-1.44),lamp(3.8,3.6,-2),
               lamp(2.84,3.6,-1.1,.02,.5),lamp(3.79,4.4,-2),lamp(2.3,3.6,-2)]
  for(const a of [0,.1,.6,1,1.57]){
    hinge.rotation.y=a
    room.updateMatrixWorld()
    const set=nearSweeps([{node:batch}],lamps)
    assert.deepEqual([...set].sort(),[0,1,2])
    assert.equal(hinge.rotation.y,a)
  }
})

test('area shadows, regular cubes and short-range bulbs never share texels',()=>{
  const lamps=Array.from({length:80},(_,i)=>lamp(i,0,0,.15,i<37?4:.5))
  const selected=new Set([3,7,8,22])
  for(const size of [192,320,384,511]){
    const {views,first,cubes}=virtualSources(lamps,selected,size,37)
    assert.equal(views.length,lamps.length+selected.size*(offsets.length-1))
    const tiles=Array.from({length:cubes},()=>[])
    for(const {p,cube,u,v,size:w,range} of views){
      const i=Math.round(p.x)
      assert.ok(p.distanceTo(lamps[i].p)<=lamps[i].r)
      assert.ok(range>=lamps[i].range)
      assert.equal(first[i]>0,selected.has(i))
      assert.ok(u>=0&&u+w<=size&&v>=0&&v+w<=size)
      for(const [x,y,t] of tiles[cube]){
        assert.ok(u+w<=x||v+w<=y||x+t<=u||y+t<=v)
      }
      tiles[cube].push([u,v,w])
    }
  }
})

import {hiddenBox} from '../src/lighting/occluders.js'

test('door shadow culling agrees with projecting all eight corners from either side of a wall',()=>{
  let state=941
  function random() {
    state=(Math.imul(1664525,state)+1013904223)>>>0
    return state/2**32
  }
  let culled=0,kept=0
  for(const i of [0,1,2])for(const direction of [-1,1]) {
    const u=(i+1)%3,v=(i+2)%3
    const wall={i,u,v,mid:.36,x0:-1,x1:1,y0:-.8,y1:.8}
    for(let k=0;k<1600;k++){
      const eye=[random(),random(),random()].map(a=>2*a-1)
      const lo=[random(),random(),random()].map(a=>6*a-3)
      const hi=lo.map(a=>a+random()*1.9)
      eye[i]=wall.mid+direction*(random()*4+.03)
      let enclosed=true
      for(let j=0;j<8;j++){
        const corner=lo.map((x,n)=>j&(1<<n)?hi[n]:x)
        const t=(wall.mid-eye[i])/(corner[i]-eye[i])
        const x=eye[u]+t*(corner[u]-eye[u])
        const y=eye[v]+t*(corner[v]-eye[v])
        if(t<=0||t>=1||x<wall.x0||x>wall.x1||y<wall.y0||y>wall.y1)enclosed=false
      }
      assert.equal(hiddenBox([wall],eye,lo,hi),enclosed)
      if(enclosed)culled++
      else kept++
    }
  }
  assert.ok(culled>300&&kept>300)
})

test('an aperture edge, a box crossing a wall and a lamp on the wall are retained',()=>{
  const wall={i:2,u:0,v:1,mid:1,x0:-1,x1:1,y0:-1,y1:1}
  const a=[0,0,0]
  assert.equal(hiddenBox([wall],a,[0,0,2],[2,1,3]),true)
  assert.equal(hiddenBox([wall],[.001,0,0],[0,0,2],[2,1,3]),false)
  assert.equal(hiddenBox([wall],a,[0,0,1],[1,1,3]),false)
  assert.equal(hiddenBox([wall],[0,0,1],[0,0,2],[1,1,3]),false)
})
