// A repeatable structural check independent of furnishings and renderer.
import assert from 'node:assert/strict'
import * as T from 'three'
import {L} from '../layout.js'
import {collect} from '../kit.js'
import {ground, hit, Walker, setDoor, seekDoors} from '../navigation.js'
import {buildArchitecture} from './index.js'

const scene=new T.Scene()
buildArchitecture(scene)
const world=collect(scene)
const {floors,doors}=world
const actor=new Walker(world)
const ray=new T.Raycaster()
const examined=new Set()
let meshes=0,triangles=0
function checkSlab(g){
  const p=g.attributes.position
  const id=i=>[p.getX(i),p.getY(i),p.getZ(i)].join(',')
  const edges=new Map()
  for(let i=0;i<p.count;i+=3)for(let j=0;j<3;j++){
    const a=id(i+j),b=id(i+(j+1)%3)
    const key=a<b?a+'|'+b:b+'|'+a
    const directions=edges.get(key)??[0,0]
    directions[a<b?0:1]++
    edges.set(key,directions)
  }
  for(const [key,pair] of edges)assert.deepEqual(pair,[1,1],'Unmatched stair edge '+key)
}
scene.traverse(m=>{
  assert(m.matrixWorld.elements.every(Number.isFinite),m.name)
  if(!m.isMesh)return
  const g=m.geometry
  const count=g.index?.count??g.attributes.position.count
  meshes++
  triangles+=count/3
  if(examined.has(g))return
  examined.add(g)
  if(m.name==='Stair slab')checkSlab(g)
  for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite),m.parent.name)
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  const read=(p,i)=>p.fromBufferAttribute(g.attributes.position,g.index?g.index.getX(i):i)
  for(let i=0;i<count;i+=3){
    read(a,i)
    read(b,i+1).sub(a)
    read(c,i+2).sub(a)
    assert(b.cross(c).lengthSq()>1e-22,'Collapsed triangle in '+m.parent.name)
  }
})
console.log({meshes,triangles,lights:world.lights.length,blocks:world.blocks.length,floors:floors.length})
const close=(a,b,e=.0001)=>assert(Math.abs(a-b)<e,JSON.stringify({actual:a,expected:b}))
const find=(x,y,z,dx,dy,dz)=>{
  ray.ray.origin.set(x,y,z)
  ray.ray.direction.set(dx,dy,dz).normalize()
  return ray.intersectObject(scene,true)[0]
}
function traverse(x,y,z,endX,endZ,wantedY){
  actor.place({x,y,z})
  actor.move(endX-x,endZ-z)
  close(actor.x,endX)
  close(actor.z,endZ)
  close(actor.y,wantedY)
}

// Separating axes for the rotating door and another registered solid.
function intersects(a,b) {
  if(Math.abs(a.y-b.y)>=a.half+b.half)return false
  for(const [x,z] of [[a.c,-a.s],[a.s,a.c],[b.c,-b.s],[b.s,b.c]]){
    const extent=q=>q.a*Math.abs(q.c*x-q.s*z)+q.b*Math.abs(q.s*x+q.c*z)
    const gap=Math.abs((b.x-a.x)*x+(b.z-a.z)*z)-extent(a)-extent(b)
    if(gap>=-.00001)return false
  }
  return true
}

assert.equal(doors.length,Object.keys(L.doors).length)
for (const d of doors){
  const {x,y,z,axis}=L.doors[d.id]
  setDoor(d,0)
  assert.equal(hit(world,x,y,z)?.leaf?.id,d.id)
  for(let i=0;i<=90;i++){
    setDoor(d,i/90)
    for(const a of d.blocks)for(const b of world.blocks){
      if(b.leaf!==d && intersects(a,b))assert.fail(d.id+' at '+i+'° hits '+b.node.name)
    }
  }
  assert(!hit(world,x,y,z),'Obstructed doorway '+d.id)
  const a=axis==='x'?0:.34,b=axis==='x'?.34:0
  traverse(x-a,y,z-b,x+a,z+b,y)
  traverse(x+a,y,z+b,x-a,z-b,y)
}
console.log('Doors swept in one-degree steps and crossed both ways',doors.length)
// Storage swings inward. Even with every door open the approach to E is clear.
const E=L.doors.E
assert(!hit(world,E.x+.19,E.y,E.z))
seekDoors(world,['E','storage'])
traverse(E.x+.36,E.y,E.z,E.x-.36,E.z,E.y)
seekDoors(world,[])
for (const s of L.stairs){
  const {x0,x1,z0,z1,y,yEnd,going,rise,dir,risers}=s
  const start=dir===1?z0:z1,end=dir===1?z1:z0
  close(yEnd-y,risers*rise)
  close(z1-z0,(risers-1)*going)
  // First projecting nosing is highest above the ramp. With identical
  // stacked flights, its nominal clearance is one rise below the clear height.
  if(y<0)assert(L.clear-rise-.0012>=2)
  let min=Infinity, minRamp=Infinity
  for(const u of [.23,.5,.77]){
    const x=x0+(x1-x0)*u
    traverse(x,y,start-.19*dir,x,end+.19*dir,yEnd)
    traverse(x,yEnd,end+.19*dir,x,start-.19*dir,y)
    for(let i=0;i<=180;i++){
      const z=start+(end-start)*i/180
      const h=y+(yEnd-y)*i/180
      close(ground(floors,x,h,z),h)
      const foot=find(x,h+.25,z,0,-1,0)?.point.y
      const roof=find(x,h+.25,z,0,1,0)?.point.y
      min=Math.min(min,roof-foot)
      minRamp=Math.min(minRamp,roof-h)
    }
    for(let i=0;i<risers;i++){
      const z=start+(i+.5)*dir*going
      const foot=find(x,y+(i+1)*rise+.28,z,0,-1,0)
      close(foot.point.y,y+(i+1)*rise)
    }
  }
  assert(min>2.0&&minRamp>2.0,'Clearance '+s.from)
  if(y<0)close(min,L.clear-rise-.0012,.003)
  console.log(s.from,s.to,'minimum headroom',min.toFixed(3),'walk ramp',minRamp.toFixed(3))
}
for(const r of [L.living,...Object.values(L.rooms)]){
  const {x,sill,head,z0,z1,side}=r.window
  close(find(x,sill+.2,(z0+z1)/2,0,-1,0).point.y,sill)
  const sign=side==='east'?1:-1
  const z=z0+(z1-z0)*.414
  close(find(x+sign*.03,head-.26,z,0,1,0).point.y,head)
  const pane=find(x-sign*.50,sill+.41,z,sign,0,0)
  assert.equal(pane.object.name,'Sealed glazing')
  close(pane.point.x,x+sign*.2155)
}
console.log('Physical sills, heads and panes checked',Object.keys(L.rooms).length+1)

// Look for sight lines that escape the closed exterior. Include physical glass
// as a boundary. Doors are wide open so ajar leaves cannot hide gaps.
seekDoors(world,['*'])
const failures=[]
let n=0
for(const q of floors){
  for(let i=0;i<384;i++){
    const dy=(i+.5)/192-1,r=Math.sqrt(1-dy*dy),a=i*2.399963
    const args=[q.x,q.y+q.dy*.5+1.41,q.z,Math.cos(a)*r,dy,Math.sin(a)*r]
    if(!find(...args)) failures.push(args.map(v=>+v.toFixed(3)))
    n++
  }
}
if(failures.length)console.warn(failures.slice(0,10))
console.log('Rays through shell',n,'misses',failures.length)
assert.equal(failures.length,0)

// Single continuous walk from the entrance through every room and back.
// Look at the actual door, operate it through Walker and check for a held swing.
actor.reset()
let legs=0
function walk(x,z,y=actor.y){
  actor.move(x-actor.x,z-actor.z)
  close(actor.x,x)
  close(actor.z,z)
  close(actor.y,y)
  legs++
}
function operate(id){
  const d=L.doors[id]
  actor.yaw=Math.atan2(actor.x-d.x,actor.z-d.z)
  const leaf=actor.focus()
  assert.equal(leaf?.id,id)
  assert(actor.use())
  for(let i=0;i<128;i++)actor.doors(1/90)
  assert.equal(leaf.fraction,leaf.target,'Blocked swing of '+id)
}
function bedrooms(ids,hallX,nearWindowX){
  for(const id of ids){
    const {z}=L.doors[id]
    walk(hallX,z)
    operate(id)
    walk(nearWindowX,z)
    walk(hallX,z)
    operate(id)
  }
}
function eastLanding(ids){
  walk(9.08,4.96)
  bedrooms(ids,9.08,13.85)
  walk(9.08,4.96)
  walk(6.72,4.96)
}
operate('H206')
walk(5.99,1.30)
operate('H206')
walk(7.12,1.30)
operate('sprinkler')
walk(7.4,.615)
walk(9.205,.615)
walk(7.1,.615)
operate('sprinkler')
walk(7.865,.615)
walk(7.865,4.96,-1.40)
eastLanding('BA')
walk(6.72,2.23,0)
walk(1,2.23)
walk(6.72,2.23)
operate('PL')
walk(7.855,2.23)
walk(7.855,L.doors.WC.z)
operate('WC')
walk(9.2,L.doors.WC.z)
walk(7.855,L.doors.WC.z)
operate('WC')
walk(6.54,.995)
walk(7.855,.995)
walk(7.855,2.23)
walk(6.72,2.23)
operate('PL')
walk(7.865,2.23)
walk(7.865,4.96,1.40)
eastLanding('DC')
walk(6.72,2.23,2.80)
walk(5.48,2.23)
bedrooms('EF',5.48,.86)
walk(5.48,2.64)
operate('linen')
walk(5.48,4.82)
walk(5.48,2.64)
operate('linen')
operate('storage')
walk(5.48,.45)
walk(5.48,2.64)
operate('storage')
walk(6.72,2.23)
walk(6.72,4.96,1.4)
walk(7.865,4.96)
walk(7.865,2.23,0)
walk(6.72,2.23)
walk(6.72,4.96,-1.4)
walk(7.865,4.96)
walk(7.865,1.3,-2.8)
walk(5.99,1.3)
operate('H206')
walk(5.99,-1)
operate('H206')
assert(doors.every(d=>d.fraction===0))
console.log('Continuous shell walk',legs,'legs,',actor.distance.toFixed(2),'m horizontally')
