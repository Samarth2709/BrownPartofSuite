import {Vector3} from 'three'

// Index the upper faces, including the overlock and the curl, before the
// renderer combines meshes. A vertical test then only visits a few triangles.
export function floorSampler(scene){
  const pile=scene.getObjectByName('Distressed cut pile')
  const cord=scene.getObjectByName('Bound edge and stitch channel')
  const scratch=scene.getObjectByName('Cat scratcher with ball race')
  const bins=new Map(),tile=x=>Math.floor(x*16)
  for(const m of [pile,cord,...(scratch?.children??[])]){
    if(!m)continue
    m.updateWorldMatrix(true,false)
    const {index,attributes:{position:p}}=m.geometry
    const a=new Vector3(),b=new Vector3(),c=new Vector3()
    function point(q,i){
      return q.fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(m.matrixWorld)
    }
    for(let i=0;i<(index?.count??p.count);i+=3){
      point(a,i);point(b,i+1);point(c,i+2)
      const left=tile(Math.min(a.x,b.x,c.x)),right=tile(Math.max(a.x,b.x,c.x))
      const top=tile(Math.min(a.z,b.z,c.z)),bottom=tile(Math.max(a.z,b.z,c.z))
      b.sub(a);c.sub(a)
      const det=b.x*c.z-b.z*c.x
      if(Math.abs(det)<1e-10)continue
      const t={x:a.x,y:a.y,z:a.z,bx:c.z/det,bz:-c.x/det,cx:-b.z/det,cz:b.x/det,by:b.y,cy:c.y}
      for(let x=left;x<=right;x++)for(let z=top;z<=bottom;z++){
        const key=x*4096+z
        let list=bins.get(key)
        if(!list)bins.set(key,list=[])
        list.push(t)
      }
    }
  }
  return (x,z)=>{
    const list=bins.get(tile(x)*4096+tile(z))
    let h=0
    if(!list)return h
    for(let i=0;i<list.length;i++){
      const t=list[i],dx=x-t.x,dz=z-t.z
      const u=t.bx*dx+t.bz*dz,v=t.cx*dx+t.cz*dz
      if(u<0||v<0||u+v>1)continue
      h=Math.max(h,t.y+u*t.by+v*t.cy)
    }
    return h
  }
}

// Keep the actual shape of each paw in the ground test. The lower toes
// translate rigidly during the supporting portion of a stride. At the rug
// edge the paw can stand partly on the pile and partly over bare vinyl.
export function footSupport(geometry,scale,floor){
  const p=geometry.attributes.position, pads=[[],[],[],[]]
  for(let i=0;i<p.count;i++){
    const y=(p.getY(i)+.798)*scale.y
    if(y>.024)continue
    const x=p.getX(i)*scale.x,z=p.getZ(i)*scale.z
    pads[(x<0?2:0)+(z>0?1:0)].push(x,y,z)
  }
  return (j,loc,tan,pad)=>{
    const points=pads[j]
    const x=loc.x+tan.x*pad.z+tan.z*pad.x,z=loc.z+tan.z*pad.z-tan.x*pad.x
    const sy=Math.sin(pad.heading),cy=Math.cos(pad.heading)
    if(z<2.65||x<2.21||x>5.91)return 0
    const high=x>5.32?.052:.025
    let h=0
    for(let i=0;i<points.length;i+=3){
      const a=(points[i]-pad.restX)/scale.x,b=(points[i+2]-pad.restZ)/scale.z
      const u=(a*cy+b*sy)*scale.x,v=(b*cy-a*sy)*scale.z,dy=points[i+1]
      if(h+dy>high)continue
      const contact=floor(x+u*tan.z+v*tan.x,z-u*tan.x+v*tan.z)-dy
      if(contact>h)h=contact
    }
    return h
  }
}
