// A build-time mesh test. Exclude edge contacts and shared seams, but keep
// interior crossings even for panels that belong to the same piece of cloth.
import {Box3,Vector3,Ray} from 'three'

export function meshTree(root) {
  const faces=[]
  root.updateWorldMatrix(true,true)
  root.traverse(obj=>{
    if(!obj.isMesh)return
    const {index,attributes}=obj.geometry
    const p=attributes.position
    const vertices=Array.from({length:p.count},(_,j)=>new Vector3().fromBufferAttribute(p,j).applyMatrix4(obj.matrixWorld))
    for(let j=0;j<(index?.count??p.count);j+=3){
      const indices=[j,j+1,j+2].map(k=>index?index.getX(k):k)
      const points=indices.map(i=>vertices[i])
      const box=new Box3().setFromPoints(points)
      const center=box.getCenter(new Vector3())
      faces.push({id:faces.length,indices,points,center,box,obj})
    }
  })
  function divide(fs) {
    const box=new Box3()
    for(const f of fs)box.union(f.box)
    if(fs.length<=12)return {box,count:fs.length,fs}
    const d=box.getSize(new Vector3())
    const axis=d.x>d.y?(d.x>d.z?'x':'z'):(d.y>d.z?'y':'z')
    fs.sort((a,b)=>a.center[axis]-b.center[axis])
    const mid=fs.length>>1
    return {box,count:fs.length,left:divide(fs.slice(0,mid)),right:divide(fs.slice(mid))}
  }
  return divide(faces)
}

export function crossings(tree,other=tree,{tolerance=.000001,ignore=()=>false}={}){
  const ray=new Ray(), hit=new Vector3(),normal=new Vector3(),edge=new Vector3(), hits=[]
  const self=tree===other
  // A line crossing the rim of a mug lying flat on a table is a support
  // contact. The two triangle planes have to cut each other's interiors.
  function straddles(p,q) {
    normal.subVectors(q[1],q[0]).cross(edge.subVectors(q[2],q[0])).normalize()
    const c=normal.dot(q[0])
    const a=normal.dot(p[0])-c,b=normal.dot(p[1])-c,d=normal.dot(p[2])-c
    return Math.min(a,b,d)<-tolerance && Math.max(a,b,d)>tolerance
  }
  function clip(p,q) {
    normal.subVectors(q[1],q[0]).cross(edge.subVectors(q[2],q[0])).normalize()
    const offset=normal.dot(q[0])

    for(let i=0;i<3;i++){
      const a=p[i],b=p[(i+1)%3]
      ray.origin.copy(a)
      // Near-coplanar facets can produce an ill-conditioned barycentric test.
      const ca=normal.dot(a)-offset,cb=normal.dot(b)-offset
      if(!(ca>tolerance&&cb < -tolerance || cb>tolerance&&ca < -tolerance))continue
      const length=ray.direction.subVectors(b,a).length()
      if(length<2*tolerance)continue
      ray.direction.multiplyScalar(1/length)
      if(ray.intersectTriangle(q[0],q[1],q[2],false,hit)){
        const t=hit.distanceTo(a)
        if(t>tolerance&&t<length-tolerance)return true
      }
    }
    return false
  }
  function test(a,b){
    if(!a.box.intersectsBox(b.box))return
    if(a===b&&!a.fs){test(a.left,a.left);test(a.left,a.right);test(a.right,a.right);return}
    if(!a.fs&&a.count>=b.count){test(a.left,b);test(a.right,b);return}
    if(!b.fs){test(a,b.left);test(a,b.right);return}
    for(const f of a.fs)for(const g of b.fs){
      if(a===b&&f.id>=g.id)continue
      if(!f.box.intersectsBox(g.box)||ignore(f.obj,g.obj))continue
      if(self&&f.points.some(u=>g.points.some(v=>u.distanceToSquared(v)<1e-14)))continue
      if(!straddles(f.points,g.points)||!straddles(g.points,f.points))continue
      if(clip(f.points,g.points)||clip(g.points,f.points))hits.push({f,g,point:hit.clone()})
    }
  }
  test(tree,other)
  return hits
}
