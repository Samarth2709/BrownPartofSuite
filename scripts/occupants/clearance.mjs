// Deform the actual 3D skin in Node and check the paws against the physical rug
// as well as the full silhouette against furniture, in motion and sidestepping.
import * as T from 'three'
import {hit,human} from '../../src/navigation.js'
import {commonFit} from '../../src/common/index.js'
import assert from 'node:assert/strict'

import {world,cat,loc,p,paws,flat,scratchHeight} from './contactRig.mjs'
const v=new T.Vector3()
const candidates=world.blocks.filter(b=>b.y-b.half<.38&&b.y+b.half>.009&&b.x-b.dx<6&&b.z-b.dz<4.04)
function overlap(b,x,z){
  const a=x-b.x,c=z-b.z
  return Math.min(b.a-Math.abs(a*b.c-c*b.s),b.b-Math.abs(a*b.s+c*b.c))
}
const approach=new T.Vector3(),normal=new T.Vector3()
const none=new T.Vector3(9,1.55,2.15)
// The soft bag doesn't block a person. Project its actual shell and loop
// onto horizontal axes, then look for a separating plane against the full
// moving cat, including the tail. This also catches a bag tucked too far
// under the chair for the visitor-avoidance step.
const bag=world.scene.getObjectByName('Soft bag and webbing')
bag.updateWorldMatrix(true,true)
const axes=Array.from({length:72},(_,i)=>{
  const a=i*Math.PI/36
  const d=new T.Vector3(Math.cos(a),0,Math.sin(a))
  let edge=-Infinity
  bag.traverse(o=>{
    if(!o.isMesh)return
    for(let j=0;j<o.geometry.attributes.position.count;j++)
      edge=Math.max(edge,o.getVertexPosition(j,v).applyMatrix4(o.matrixWorld).dot(d))
  })
  return {d,edge}
})
const distances=new Float64Array(axes.length)
const center=new T.Box3().setFromObject(bag,true).getCenter(new T.Vector3())
function test(side,rate=12) {
 cat.reset()
 cat.tick(0,none)
 const report=new Map(),touch=[],gaps=[]
 let count=0,travel=0,maxTurn=0,scratcherGap=Infinity,padGap=Infinity,bagGap=Infinity
 const previous=loc.clone()
 const [tx,tz]=commonFit.scratch
 for(let k=0;k<55*60;k++){
   const yaw=cat.root.rotation.y
   normal.set(Math.cos(yaw),0,-Math.sin(yaw))
   approach.copy(loc).addScaledVector(normal,side*.213)
   approach.x-=.057*Math.sin(yaw);approach.z-=.057*Math.cos(yaw);approach.y=1.555
   const eye=side&&!hit(world,approach.x,0,approach.z,human.radius)?approach:none
   cat.tick(1/60,eye)
   travel+=previous.distanceTo(loc)
   previous.copy(loc)
   const angle=cat.root.rotation.y-yaw
   maxTurn=Math.max(maxTurn,Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle)))*60)
   if(k%Math.round(60/rate))continue
   count++
   const near=candidates.filter(b=>overlap(b,loc.x,loc.z)>-.29)
   cat.root.updateMatrixWorld(true);p.skeleton.update()
   let ground=Infinity,worst=null
   for(const i of paws){
     p.getVertexPosition(i,v).applyMatrix4(p.matrixWorld)
     // The absolute lowest toe can be over the bare floor while the adjacent
     // toes are already supporting the paw on the raised carpet.
     if(v.y<ground+.052){
       const gap=v.y-flat(v.x,v.z)
       if(gap<ground){ground=gap;if(gap<-.006)worst=[i,v.toArray().map(x=>+x.toFixed(4)),new T.Vector3().fromBufferAttribute(p.geometry.attributes.position,i).toArray().map(q=>+q.toFixed(3))]}
     }
   }
   touch.push(ground)
   if(Math.abs(ground)>.006)gaps.push([+(k/60).toFixed(3),+ground.toFixed(4),...loc.toArray().map(n=>+n.toFixed(3)),worst])
   // The low toy has no human blocker. Include it separately to check
   // the cat stepping away while the visitor passes the landing.
   const beside=Math.abs(loc.x-tx)<.61&&Math.abs(loc.z-tz)<.61
   const byBag=Math.hypot(loc.x-center.x,loc.z-center.z)<1
   if(!near.length&&!beside&&!byBag)continue
   if(byBag)distances.fill(Infinity)
   const n=p.geometry.attributes.position.count
   for(let i=0;i<n;i+=byBag?1:2){
     p.getVertexPosition(i,v).applyMatrix4(p.matrixWorld)
     if(byBag)for(let j=0;j<axes.length;j++){
       const a=axes[j]
       distances[j]=Math.min(distances[j],v.dot(a.d)-a.edge)
     }
     if(beside&&v.y<.105&&Math.hypot(v.x-tx,v.z-tz)<.23){
       const height=scratchHeight(v.x,v.z)
       if(height>0){
         const gap=v.y-height
         if(p.geometry.attributes.position.getY(i)<-.718)padGap=Math.min(padGap,gap)
         else scratcherGap=Math.min(scratcherGap,gap)
       }
     }
     for(const b of near){
       if(v.y<b.y-b.half||v.y>b.y+b.half)continue
       const d=overlap(b,v.x,v.z)
       if(d<=.0005)continue
       let owner=b.node
       while(!owner.name&&owner.parent) owner=owner.parent
       const key=owner.name+' @ '+b.x.toFixed(2)+','+b.z.toFixed(2)
       const info=report.get(key)??{count:0,depth:0}
       info.count++
       if(d>info.depth)Object.assign(info,{depth:+d.toFixed(4),t:+(k/60).toFixed(2),where:v.toArray().map(n=>+n.toFixed(3)),loc:loc.toArray().map(n=>+n.toFixed(3)),yaw:cat.root.rotation.y,local:new T.Vector3().fromBufferAttribute(p.geometry.attributes.position,i).toArray().map(q=>+q.toFixed(3))})
       report.set(key,info)
     }
   }
   if(byBag)bagGap=Math.min(bagGap,Math.max(...distances))
 }
 touch.sort((a,b)=>a-b)
 console.log(JSON.stringify({side,count,travel,maxTurn,scratcherGap,padGap,bagGap,touch:[0,.01,.5,.99,1].map(q=>+touch[Math.round((count-1)*q)].toFixed(4)),gaps:gaps.length,some:gaps.slice(0,3),candidates:Object.fromEntries(report)}))
 return !report.size&&!gaps.length&&travel>=cat.length&&maxTurn<4.5&&scratcherGap>0&&padGap>-.002&&Number.isFinite(bagGap)&&bagGap>0
}
const results=[0,-1,1].map(side=>test(side,Number(process.argv[2])||10))
assert.ok(results.every(Boolean),'Check paw support and furniture clearance')
