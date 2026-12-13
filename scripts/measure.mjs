import {buildWorld} from '../src/world.js'
import {L} from '../src/layout.js'
import {Walker,ground,hit,human,seekDoors} from '../src/navigation.js'
import * as T from 'three'
import {writeFileSync,mkdirSync} from 'node:fs'

const shell=process.argv.includes('--shell'), world=buildWorld({shell})
const {scene,blocks,floors,doors,lights}=world
const surfaces=vol=>vol.map(b=>({x:b.x,y:b.y,z:b.z,c:b.c,s:b.s,a:b.a,b:b.b,h:b.half,dy:b.dy,door:b.leaf?.id}))
mkdirSync('private/qa',{recursive:true})
writeFileSync('private/qa/'+(shell?'shell':'full')+'.json',JSON.stringify({L,blocks:surfaces(blocks),floors:surfaces(floors),lights}))
const p=new Walker(world)
let tris=0,mesh=0,deg=0,bad=0,geom=new Set()
scene.traverse(a=>{
 if(!a.isMesh)return
 mesh++;const g=a.geometry
 const n=g.index?.count??g.attributes.position.count
 tris+=n/3
 if(!a.matrixWorld.elements.every(Number.isFinite))throw Error('Non-finite transform '+a.name)
 if(geom.has(g))return
 geom.add(g)
 for(const [key,attr] of Object.entries(g.attributes)){
  if(!attr.array.every(Number.isFinite)) {console.warn('BAD GEOMETRY',a.name,a.parent?.name,key);bad++}
 }
 const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3()
 const point=(i,v)=>v.fromBufferAttribute(g.attributes.position,g.index?g.index.getX(i):i)
 for(let i=0;i<n;i+=3){
  point(i,A);point(i+1,B).sub(A);point(i+2,C).sub(A)
  if(B.cross(C).lengthSq()<1e-22)deg++
 }
})
console.log({shell,mesh,tris,uniqueGeometry:geom.size,degenerate:deg,invalid:bad,lights:lights.length,doors:doors.length,floors:floors.length,blocks:blocks.length})
if(bad)process.exitCode=1
const cast=new T.Raycaster()
const clearance=[]
for (const s of L.stairs){
  let low=10,minObj=''
  for(let i=0;i<=32;i++)for(const frac of [.23,.5,.77]){
    const x=s.x0+(s.x1-s.x0)*frac,z=s.z0+i/32*(s.z1-s.z0)
    const h=s.dir===1?s.y+(s.yEnd-s.y)*i/32:s.yEnd+(s.y-s.yEnd)*i/32
    const y=ground(floors,x,h,z)
    if(!Number.isFinite(y)||Math.abs(h-y)>.001)throw Error('Stair floor '+[x,h,z,y])
    const b=hit(world,x,y,z)
    if(b)console.warn('Stair obstruction',x,y,z,b.node.name)
    cast.set(new T.Vector3(x,y+.21,z),new T.Vector3(0,1,0))
    const hits=cast.intersectObject(scene,true)
    const obj=hits[0]
    if(!obj)throw Error('Open ceiling '+[x,h,z])
    if(obj.distance+.21<low){low=obj.distance+.21;minObj=obj.object.parent.name}
  }
  clearance.push({from:s.from,to:s.to,clearance:low.toFixed(3),object:minObj})
}
console.table(clearance)
writeFileSync('private/qa/'+(shell?'shell':'full')+'-headroom.json',JSON.stringify(clearance,null,2))
if(clearance.some(b=>b.clearance<1.85))process.exitCode=1
for(const d of doors){
 const q=L.doors[d.id]
 if(!d.blocks.length||d.blocks.some(b=>Number.isNaN(b.x)))throw Error('Missing door block '+d.id)
 const angle=d.openAngle
 console.log('Leaf',d.id,'swing',angle.toFixed(2),'width',q.w)
}
