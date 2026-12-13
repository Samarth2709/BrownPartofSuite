// Load the production skin and rug for CPU measurements in a local Node process.
import * as T from 'three'
import {readFile} from 'node:fs/promises'
import {houseCat} from '../../src/life/cats.js'
import {buildWorld} from '../../src/world.js'
import {commonFit} from '../../src/common/index.js'

const world=buildWorld()
const source=global.fetch, load=T.TextureLoader.prototype.load
T.TextureLoader.prototype.load=()=>new T.Texture()
global.fetch=async url=>new Response(await readFile('public'+url))
let cat
try{cat=await houseCat(new T.Group(),world)}
finally{global.fetch=source;T.TextureLoader.prototype.load=load}
const p=cat.root.getObjectByName('poppy')
const loc=cat.root.position,paws=[]
for(let j=0;j<p.geometry.attributes.position.count;j++){
  const {position:a}=p.geometry.attributes
  if(a.getY(j)<-.718)paws.push(j)
}
const surfaces=['Distressed cut pile','Bound edge and stitch channel'].map(name=>world.scene.getObjectByName(name))
const cast=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.2)
// Check the curved insert, ball track and lip against the rendered triangles,
// independently of the coefficients used by the animation. Shortlist the
// faces in 8 mm cells before running Three's full ray/triangle test.
const toy=world.scene.getObjectByName('Cat scratcher with ball race')
toy.updateWorldMatrix(true,true)
const [tx,tz]=commonFit.scratch, cells=new Map(),point=new T.Vector3()
const cell=x=>Math.floor(125*x)
for(const m of toy.children){
  const {index,attributes:{position:a}}=m.geometry
  for(let i=0;i<(index?.count??a.count);i+=3){
    const tri=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(a,index?index.getX(i+j):i+j).applyMatrix4(m.matrixWorld))
    const {min,max}=new T.Box3().setFromPoints(tri)
    for(let x=cell(min.x);x<=cell(max.x);x++)for(let z=cell(min.z);z<=cell(max.z);z++){
      const id=x*2048+z
      if(!cells.has(id))cells.set(id,[])
      cells.get(id).push(tri)
    }
  }
}
function scratchHeight(x,z){
  const bin=cells.get(cell(x)*2048+cell(z))
  if(!bin)return 0
  cast.ray.origin.set(x,.1,z)
  let height=0
  for(const [a,b,c] of bin)if(cast.ray.intersectTriangle(a,b,c,false,point))height=Math.max(height,point.y)
  return height
}
const flat=(x,z)=>{
  if(Math.abs(x-tx)<.23&&Math.abs(z-tz)<.23)return scratchHeight(x,z)
  if(x<2.39||x>5.37||z<2.81)return 0
  // Away from the bound edges the top of the cut pile is 9.35 mm high,
  // with submillimetre nap. Cast at the binding and the upturned corner.
  const {x:cx,z:cz,yaw,w,d}=commonFit.rug
  const u=(x-cx)*Math.cos(yaw)-(z-cz)*Math.sin(yaw)
  const v=(x-cx)*Math.sin(yaw)+(z-cz)*Math.cos(yaw)
  if(Math.abs(u)>w/2+.005||Math.abs(v)>d/2+.005)return 0
  if(Math.abs(u)<w/2-.04&&Math.abs(v)<d/2-.04&&!(u>w/2-.19&&v<.2-d/2))return .00935
  cast.ray.origin.set(x,.1,z)
  return cast.intersectObjects(surfaces,false)[0]?.point.y??0
}
export {world,cat,loc,p,paws,flat,scratchHeight}
