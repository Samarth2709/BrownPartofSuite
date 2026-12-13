import * as T from 'three'
import {mat, mesh} from '../kit.js'
import {pi, roundPlan, sheet} from '../common/forms.js'

const {cos, sin, hypot} = Math
const clear = mat('glass',{color:0xe9e7df,metalness:0,roughness:.23,opacity:.24})

// Same quadratic corners as roundPlan and the press in basin.js. Keep the
// tangent at each end of the curve independent of the adjoining straight.
function outline(x,z,w,d,r,n) {
  const path=[]
  for(let k=0;k<4;k++){
    const sx=k<2?1:-1, sz=k===0||k===3?1:-1
    for(let i=0;i<=n;i++){
      const t=k%2?1-i/n:i/n, len=hypot(t,1-t)
      path.push({x:x+sx*(w-r*(1-t)**2),z:z+sz*(d-r*t*t),
        nx:sx*t/len,nz:sz*(1-t)/len})
    }
  }
  return path
}

function stone(p,a,b,sd,h,cx,cz,w,d,r) {
  const mid=(a+b)/2, depth=sd/2, ease=.002, thick=.032
  const outer=outline(0,0,(b-a)/2-ease,depth-ease,.008,6)
  const inner=outline(cx-mid,cz-depth,w,d,r,10)
  const pos=[],norm=[],uv=[],index=[]
  // Roll from the underside onto the straight edge, then up to the deck.
  // The two contact planes keep their exact plans and planar stone grain.
  const rows=[]
  for(const top of [false,true])for(let i=0;i<=5;i++){
    const angle=(top?i:i-5)*pi/10
    // Rake the hidden back under the 4 mm splash, which drops 3 mm
    // below the deck. Keep the full footprint at the cabinet seat.
    rows.push({y:(top?-ease:ease-thick)+ease*sin(angle),
      side:cos(angle),up:sin(angle),setback:top ? .0042 : 0})
  }
  function edge(path,sign) {
    const n=path.length, ends=[]
    let v=0
    for(const [j,{y,side,up,setback}] of rows.entries()){
      const ring=[]
      if(j)v+=hypot(y-rows[j-1].y,ease*(side-rows[j-1].side))
      let u=0
      for(let i=0;i<=n;i++){
        const {x,z,nx,nz}=path[i%n]
        if(i)u+=hypot(x-path[i-1].x,z-path[i-1].z)
        const rear=sign>0&&z<0 ? setback : 0
        const X=x+sign*nx*ease*side, Z=z+sign*nz*ease*side+rear
        const q=pos.length/3
        pos.push(X,y,Z)
        norm.push(sign*nx*side,up,sign*nz*side)
        uv.push(sign*u,v)
        if(i===n)continue
        ring.push(new T.Vector2(X,-Z))
        if(j===rows.length-1)continue
        const next=q+n+1
        if(sign>0)index.push(q,q+1,next,next,q+1,next+1)
        else index.push(q,next,q+1,next,next+1,q+1)
      }
      if(!j||j===rows.length-1)ends.push(ring)
    }
    return ends
  }
  const faces=edge(outer,1), cuts=edge(inner,-1)
  for(const [j,face] of faces.entries()){
    const start=pos.length/3, sign=j?1:-1
    for(const {x,y} of [...face,...cuts[j]]){
      pos.push(x,j?0:-thick,-y)
      norm.push(0,sign,0)
      uv.push(x,sign*y)
    }
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(face,[cuts[j]]))
      index.push(start+a,start+(j?b:c),start+(j?c:b))
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(index)
  const finish=mat('quartz',{roughness:.305,normalScale:new T.Vector2(.8,.8)})
  const slab=mesh(p,finish,geo,mid,h,depth)
  slab.name='Eased quartz sink return'
  slab.userData.clearFinish=.27
  slab.userData.glossField=[.045,.281]
}

function seals(p,a,b,h,cx,cz,w,d,r) {
  // A wiped fillet between the splash and the flat land of the deck.
  const normals=[], radius=.0024
  const wall=sheet(p,clear,1,6,(u,v)=>{
    const t=v*pi/2
    normals.push(0,cos(t),sin(t))
    return [u*(b-a-.020),radius*(1-cos(t)),radius*(1-sin(t))]
  },b-a-.020,radius*pi/2)
  wall.geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  wall.position.set(a+.010,h,.004)
  wall.name='Clear silicone at quartz splash'

  // End on the third station of the bowl's 5 mm flange bend. The small
  // concave bead is under the cut, leaving the deck and aperture clear.
  const angle=3*pi/10, lip=.005*(1-sin(angle)), y=-.03745+.005*cos(angle)
  const draft=1+(y+.019)*.009/.165
  const steel=outline(0,0,w*draft+lip,d*draft+lip,r+lip+.005*(-y-.032)/.152,8)
  const cut=outline(0,0,w,d,r,8), flangeNormals=[]
  const seal=sheet(p,clear,steel.length,5,(u,v,i)=>{
    const k=i%steel.length, {x,z,nx,nz}=cut[k]
    const dx=steel[k].x-x, dz=steel[k].z-z
    const offset=.00045*(1-v)**2+.0032*v*(1-v)
    const dy=2*v*(y+.032), dr=.0023-.0055*v+2*v*(nx*dx+nz*dz)
    flangeNormals.push(...new T.Vector3(nx*dy,-dr,nz*dy).normalize())
    return [x+offset*nx+v*v*dx,-.032+(y+.032)*v*v,z+offset*nz+v*v*dz]
  },4*(w+d),.003)
  seal.geometry.setAttribute('normal',new T.Float32BufferAttribute(flangeNormals,3))
  seal.position.set(cx,h,cz)
  seal.name='Clear silicone at undermount flange'
}

export function worktop(p,a,b,sd,h,cx,cz) {
  const sinkW=.544,sinkD=.418,r=.026
  const rim=roundPlan(sinkW,sinkD,r).getPoints(5).slice(0,-1)
  stone(p,a,b,sd,h,cx,cz,sinkW/2,sinkD/2,r)
  seals(p,a,b,h,cx,cz,sinkW/2,sinkD/2,r)
  return rim
}
