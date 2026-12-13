import * as T from 'three'
import {sightlines,regionOf} from './sightlines.js'

// Conservative software occlusion. Cover the full projection of a batch's
// bounds by an actual solid plane. Nothing can be removed by a center ray.
const half=new T.Vector3(),center=new T.Vector3(),aabb=new T.Box3()
function bounds(n){
  if(!n.geometry.boundingBox)n.geometry.computeBoundingBox()
  const box=n.geometry.boundingBox.clone().applyMatrix4(n.matrixWorld)
  const lo=box.min.toArray(),hi=box.max.toArray()
  return {n,box,lo,hi,region:regionOf(lo,hi)}
}
export function wallCuts(scene){
  const solids=[]
  scene.updateMatrixWorld(true)
  scene.traverse(n=>{
    if(!n.isMesh||!['BoxGeometry','FilletBox'].includes(n.geometry.type))return
    if(n.material.transparent||n.material.alphaTest||n.material.side===T.BackSide||!n.visible)return
    for(let p=n;p;p=p.parent)if(p.userData.dynamic||p.userData.exterior||p.userData.noBake)return
    const e=n.matrixWorld.elements
    for(const k of [0,4,8])if(+ (Math.abs(e[k])>1e-5) + (Math.abs(e[k+1])>1e-5) + (Math.abs(e[k+2])>1e-5)!==1)return
    const {lo,hi}=bounds(n)
    const size=hi.map((a,i)=>a-lo[i]),j=size.indexOf(Math.min(...size)),u=(j+1)%3,v=(j+2)%3
    if(size[u]*size[v]<1.25||size[j]<.017)return
    const margin=(n.geometry.parameters?.radius||0)+.003
    solids.push({j,u,v,mid:.5*(hi[j]+lo[j]),a:lo[u]+margin,b:hi[u]-margin,c:lo[v]+margin,d:hi[v]-margin,area:size[u]*size[v]})
  })
  return solids.sort((a,b)=>b.area-a.area)
}
// A virtual eye lies behind the reflecting plane, often inside a different
// room. Only a solid *in front* of the reflector can block a reflected ray.
// Minimize signed distance over the rectangle, including tilted screens.
export function reflectedCuts(cuts,{dir,dot}){
  const n=dir.toArray()
  return cuts.filter(({j,u,v,mid,a,b,c,d})=>
    n[j]*mid+Math.min(n[u]*a,n[u]*b)+Math.min(n[v]*c,n[v]*d)>dot+.015)
}

export function covered(c,object,cuts){
  const {lo,hi}=object
  for(const p of cuts){
    const {j,u,v,mid}=p,h=mid-c[j]
    if(h>0?lo[j]<=mid:hi[j]>=mid)continue
    const t=h/(lo[j]-c[j]),s=h/(hi[j]-c[j])
    const x=lo[u]-c[u],z=lo[v]-c[v],X=hi[u]-c[u],Z=hi[v]-c[v]
    if(c[u]+Math.min(x*t,x*s)<p.a||c[u]+Math.max(X*t,X*s)>p.b)continue
    if(c[v]+Math.min(z*t,z*s)<p.c||c[v]+Math.max(Z*t,Z*s)>p.d)continue
    return true
  }
  return false
}

export function visibility(world,lighting,cuts,portalCull=true){
  const batches=lighting.batches.map(bounds),windows=[]
  const gates=sightlines(),fittings=[],doorMeshes=[]
  const fixed=new Set(batches.map(b=>b.n))
  function collect(node,moving=false){
    if(node.userData.exterior||node.name==='Life in H206')return
    moving ||= !!node.userData.dynamic
    if(node.isMesh&&node.visible&&!node.userData.mirror&&node.layers.mask&&
      !fixed.has(node)&&!node.isSkinnedMesh&&!node.isInstancedMesh){
      (moving?doorMeshes:fittings).push(bounds(node))
    }
    for(const c of node.children)collect(c,moving)
  }
  collect(world.scene)
  const mirrors=world.mirrors.map(bounds)
  const exterior=world.scene.getObjectByName('Beyond the windows')
  const life=world.scene.getObjectByName('Life in H206')
  const people=life?.children||[]
  const frustum=new T.Frustum(),vp=new T.Matrix4(),eye=[0,0,0]
  world.scene.traverse(m=>{if(m.name==='Sealed glazing'&&!m.userData.night)windows.push(bounds(m))})
  const stats={culled:0,total:batches.length,barriers:cuts.length}
  const cutCache=new WeakMap(),empty=[]
  let blockers=cuts
  function visible(b){return frustum.intersectsBox(b.box)&&!covered(eye,b,blockers)}
  function update(camera,all=false,pass=false){
    if(pass&&pass!==true){
      if(!cutCache.has(pass))cutCache.set(pass,reflectedCuts(cuts,pass))
      blockers=cutCache.get(pass)
    }else blockers=pass?empty:cuts
    camera.position.toArray(eye)
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    let n=0
    const portals=portalCull&&!pass&&!all
    if(portals)gates.start(eye,visible)
    for(const b of batches){
      b.n.visible=all||(!(portals&&gates.hidden(b))&&visible(b))
      if(!b.n.visible)n++
    }
    if(portalCull){
      for(const b of fittings)b.n.visible=all||(!(portals&&gates.hidden(b))&&visible(b))
      for(const b of doorMeshes){
        const m=b.n
        b.box.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)
        b.box.min.toArray(b.lo);b.box.max.toArray(b.hi)
        b.region=regionOf(b.lo,b.hi)
        m.visible=all||(!(portals&&gates.hidden(b))&&visible(b))
      }
    }
    if(exterior)exterior.visible=all||windows.some(visible)
    for(const b of mirrors)b.n.visible=all||visible(b)
    for(const p of people){
      center.copy(p.position);center.y+=.621
      half.set(.621,.836,.734)
      aabb.set(center,center);aabb.expandByVector(half)
      p.visible=all||frustum.intersectsBox(aabb)&&!covered(eye,{lo:aabb.min.toArray(),hi:aabb.max.toArray()},blockers)
    }
    stats.culled=n
  }
  function showAll(){
    for(const b of batches)b.n.visible=true
    for(const b of fittings)b.n.visible=true
    for(const b of doorMeshes)b.n.visible=true
    for(const p of people)p.visible=true
    if(exterior)exterior.visible=true
  }
  return {update,showAll,stats}
}
