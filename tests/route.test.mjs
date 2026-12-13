import test from 'node:test'
import assert from 'node:assert/strict'
import {buildWorld} from '../src/world.js'
import {L,baths} from '../src/layout.js'
import {Walker,hit,human,ground,spawn} from '../src/navigation.js'
import {createWalk} from '../scripts/route.mjs'
import {sensors} from '../src/sensors.js'
const world=buildWorld()
const screen=world.scene.getObjectByName('Moving shower screen')
const fold=screen.userData.fold
const pleats=screen.getObjectByName('Gathered shower curtain').geometry.attributes.position
const opening=baths.showerOpening
for(const fps of [60,27,120]){
  test('Walk the furnished suite in both directions at '+fps+' Hz',()=>{
    const w=new Walker(world)
    const motion=createWalk(L.doors,w)
    const lights=sensors({setCircuits(){}},world.doors)
    let high=0,low=0,night=0,climb=0,fall=0,maxRise=0,crossings=0
    let turn=0,rate=0,peak=0,acceleration=0
    while(!motion.done) {
      const dt=1/fps
      const y=w.y,dist=w.distance,x=w.x,yaw=w.yaw
      const [forward,side]=motion.control(dt)
      w.tick(dt,forward,side)
      const change=w.yaw-yaw
      turn+=Math.abs(change)
      peak=Math.max(peak,Math.abs(change/dt))
      acceleration=Math.max(acceleration,Math.abs(change/dt-rate)/dt)
      rate=change/dt
      lights.update({x:w.x,y:w.y+human.eye,z:w.z},dt)
      fold.follow({x:w.x,y:w.y+human.eye,z:w.z})
      if(Math.abs(w.y)<.08 && Math.abs(w.x-screen.parent.position.x)<.24 && w.z>opening.z0 && w.z<opening.z1){
        if((x<opening.x)!==(w.x<opening.x))crossings++
        assert.equal(fold.amount,1)
        // World-space distance to the sheet throughout the threshold crossing.
        const localX=w.x-screen.parent.position.x,localZ=w.z-screen.parent.position.z
        for(let i=0;i<pleats.count;i++){
          const dx=localX-pleats.getX(i),dz=localZ-pleats.getZ(i)
          assert.ok(dx*dx+dz*dz>human.radius**2,'shoulders clear the returning folds')
        }
      }
      const diff=w.y-y
      if(diff>0)climb+=diff
      else fall-=diff
      maxRise=Math.max(Math.abs(diff),maxRise)
      if(motion.label==='Bathroom'&&lights.levels()[0]>.99)high++
      if(motion.label==='Bedroom D'&&lights.levels()[1]>.99)low++
      if(motion.label==='Bedroom B'&&lights.levels()[2]>.99)night++
      assert.ok(w.distance-dist<=dt*human.pace+.0004,'continuous step')
      assert.equal(hit(world,w.x,w.y,w.z,human.radius-.00025)?.node.name,undefined)
      assert.ok(Math.abs(ground(world.floors,w.x,w.y,w.z)-w.y)<.0001)
    }
    console.log('Distance',w.distance.toFixed(3),'m. Time',motion.elapsed.toFixed(3),'s. Steps',motion.trace.length,'Vertical gain',climb.toFixed(3),'Descent',fall.toFixed(3))
    assert.ok(high&&low&&night,'All three occupancy circuits activated')
    assert.ok(turn<23*2*Math.PI,'Avoid extra rotations while backing through doors')
    assert.ok(peak<2,'Limit camera speed to two radians per second')
    assert.ok(acceleration<7,'Smoothly enter and leave each turn')
    assert.deepEqual(Object.keys(motion.visits).sort(),['entry','sprinkler','ab','B','A','common','lounge','kitchen','window','dining','vanity','WC','shower','cd','D','C','ef','E','F','linen','storage','downCD','downCommon','downAB','downEntry','outside'].sort())
    // The 40 mm shower threshold is crossed in and out.
    const vertical=4*L.risers*L.rise+2*.04
    assert.ok(Math.abs(climb-vertical)<.001&&Math.abs(fall-vertical)<.001)
    assert.ok(maxRise<.06)
    assert.equal(crossings,2)
    assert.equal(fold.amount,0)
    assert.ok(world.doors.every(d=>d.fraction===0))
    for(const d of world.doors){
      const toggles=motion.uses.filter(v=>v.id===d.id).map(v=>v.open)
      assert.deepEqual(toggles,d.id==='H206'?[true,false,true,false]:[true,false])
    }
    assert.ok(Math.hypot(w.x-spawn.x,w.z-spawn.z)<.128)
  })
}
