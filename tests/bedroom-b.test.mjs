import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3, Group, Raycaster, Vector3} from 'three'
import {roomB} from '../src/bedrooms/b/index.js'
import {L} from '../src/layout.js'
import {crossings,meshTree} from '../scripts/intersections.mjs'
import {sensors} from '../src/sensors.js'
import poses from '../src/posesB.json' with {type:'json'}

const room=new Group()
roomB(room)
room.updateMatrixWorld(true)
const named=name=>{
  const g=room.getObjectByName(name)
  assert.ok(g,name)
  return g
}
const bounds=name=>new Box3().setFromObject(named(name),true)
const near=(a,b,tolerance=.0002)=>assert.ok(Math.abs(a-b)<tolerance,`${a} expected within ${tolerance} of ${b}`)

test('B uses the portrait source timeline and an independent light circuit',()=>{
  assert.equal(poses.filter(p=>p.reserved).length,2)
  const door={id:'B',fraction:1}
  const controller=sensors({setCircuits(){}},[door])
  for(const [i,q] of poses.entries()){
    assert.equal(q.clip,'B')
    if(i)assert.ok(q.pts>poses[i-1].pts)
    assert.ok(q.pts>=q.t&&q.pts<q.t+.25)
    controller.reset(q)
    const [bath,desk,b]=controller.levels()
    assert.ok(bath<.1&&desk<.1)
    assert.equal(b>.5,q.pts>=12.783)
  }
  controller.reset()
  const inside={x:10.63,y:.10,z:3.38}
  for(let i=0;i<4*60;i++)controller.update(inside,1/60)
  assert.ok(controller.levels()[2]<.1)
  for(let i=0;i<40;i++)controller.update(inside,1/60)
  assert.ok(controller.levels()[2]>.99)
  assert.ok(controller.levels().slice(0,2).every(v=>v<.1))
})

test('B has two tilted live mirrors, three displays and the measured support heights',()=>{
  const mirrors=[]
  room.traverse(o=>{if(o.userData.mirror==='silver')mirrors.push(o)})
  assert.equal(mirrors.length,2)
  const specs=[[1.8877,1.4543,2.6283,-.00291,-.02884,-.99958],[1.6359,.7643,.2144,.00921,.22060,.97532]]
  for(const m of mirrors) {
    assert.equal(m.userData.bedroom,'B')
    const center=m.getWorldPosition(new Vector3())
    const target=specs[center.y>1?0:1]
    near(center.distanceTo(new Vector3(...target)),0)
    const normal=new Vector3(0,0,1).transformDirection(m.matrixWorld)
    near(normal.distanceTo(new Vector3(...target.slice(3)).normalize()),0)
  }
  for(const type of ['blue','graphite','panorama'])assert.equal(named('B '+type+' display').userData.noBake,true)
  const frame=bounds('Raised maple bed frame'),mattress=bounds('Gray fitted sheet and mattress')
  near(frame.min.y,0)
  near(mattress.min.y,.492)
  near(mattress.max.y,.658)
  near(bounds('Ivory pillow with gathered cotton case').min.y,mattress.max.y)
  near(bounds('Premier Protein vanilla multipack').min.y,mattress.min.y)
  near(bounds('Open graphite laptop').min.y,.780)
  const sill=L.rooms.B.window.sill-L.rooms.B.y
  for(const name of ['Books on the window ledge','White paper towel roll','B windowsill trinket'])near(bounds(name).min.y,sill)
  near(bounds('Loose items on the radiator').min.y,bounds('Window convector · B').max.y,.000001)
  const clearView=new Raycaster(new Vector3(3.98,.2,1.3),new Vector3(0,0,1),0,.87)
  assert.equal(clearView.intersectObject(named('Raised maple bed frame'),true).length,0)
})

test('B furniture, bedding and loose items have no hard crossings',()=>{
  // Test whole assemblies, splitting the dresser contents and books. Keep
  // designed plug/sleeve joints, and soft contact with the rug pile, separate.
  const pieces=room.children.flatMap(o=>['Dresser and contents','Books on the window ledge','B windowsill paper and tools'].includes(o.name)?o.children:[o])
    .filter(o=>!o.userData.source&&o.name!=='Charcoal shag rug')
  const trees=pieces.map(meshTree)
  const leads=new Set(['Curved ultrawide monitor on books','Wired mouse and loose USB lead','Loose black cable and plug'])
  for(let i=0;i<trees.length;i++)for(let j=i+1;j<trees.length;j++){
    if(!trees[i].box.intersectsBox(trees[j].box))continue
    const names=[pieces[i].name,pieces[j].name]
    if(names.includes('Floor power strip and tangled desk leads · B')&&names.some(n=>leads.has(n)))continue
    if(names.includes('B orange lamp')&&names.includes('Desk-end power strip, adapters and cables'))continue
    // At support boundaries allow for float32 coordinates transformed
    // from two different mesh origins. Only test intersections with volume.
    const overlap=trees[i].box.clone().intersect(trees[j].box).getSize(new Vector3())
    if(Math.min(...overlap.toArray())<.000001)continue
    const hits=crossings(trees[i],trees[j],{tolerance:.000075})
    assert.equal(hits.length,0,names.join(' and ')+': '+hits[0]?.point.toArray())
  }
})
