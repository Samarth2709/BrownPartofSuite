import * as T from 'three'
import {group, mat, mesh} from '../kit.js'
import {disc, pi, sheet, tau, turn} from '../common/forms.js'

const {abs, cos, sin, hypot} = Math
const satin = mat('steel',{color:0x8e8b84,roughness:.28,metalness:.914,
  normalScale:new T.Vector2(.4,.4)})
const bright = mat('steel',{color:0xc6c4bb,roughness:.216,metalness:.94,
  normalScale:new T.Vector2(.4,.4)})

// Directions around the die, in the same order as the quartz cutout.
// A quadratic corner has a straight tangent at either end. Carry that
// tangent separately so the long flats don't bias the corner normals.
function perimeter() {
  const path=[]
  for(let k=0;k<4;k++){
    const sx=k<2?1:-1, sz=k===0||k===3?1:-1
    for(let i=0;i<=8;i++){
      const t=k%2?1-i/8:i/8
      path.push([sx,sz,sx*(1-t)**2,sz*t*t,sz*(1-t),-sx*t])
    }
    const count=k%2?12:10
    for(let i=1;i<count;i++){
      const v=1-2*i/count
      path.push(k%2?[sx*v,sz,sx*v,0,sz,0]:[sx,sz*v,0,sz*v,0,-sx])
    }
  }
  return path
}

function bowl(g,rim) {
  const w=Math.max(...rim.map(p=>p.x)), d=Math.max(...rim.map(p=>p.y))
  const radius=w-abs(rim[0].x)
  const path=perimeter(), n=path.length
  // Match the support planes used in dishes.js. The creases between
  // planes soften over a widening band as they run out to the corners.
  const rise=.015/.767, center=-.233-.138*rise, edge=.875
  const draft=y=>1+(y+.019)*.009/.165 // rear sponge holder bears on this wall
  const wall=(y,lip=0)=>{
    const r=radius+lip+.005*(-y-.032)/.152
    return [w*draft(y)+lip,d*draft(y)+lip,r,r,y]
  }
  // The crown of the mounting flange seats against the 32 mm slab.
  const rows=[wall(-.034,.017),wall(-.0325,.0168),wall(-.032,.016),
    wall(-.03245,.014)]
  for(let i=0;i<=5;i++){
    const a=pi*i/10
    rows.push(wall(-.03745+.005*cos(a),.005*(1-sin(a))))
  }
  const wallStart=rows.length-1
  const endY=center+rise*edge, offset=draft(endY)-edge
  const slope=rise*(.991-edge)
  for(let i=0;i<=10;i++){
    const a=pi*i/20, t=1-cos(a)
    const y=-.184+(endY+.184+slope)*sin(a)-slope*t
    const s=draft(y)-offset*t
    rows.push([w*s,d*s,.031*(1-t)+.16*w*edge*t,.031*(1-t)+.16*d*edge*t,y])
  }

  const columns=path.map(([sx,sz,cx,cz,tx,tz])=>{
    let length=0
    const points=rows.map(([a,b,rx,rz,y])=>
      new T.Vector3(sx*a-cx*rx,y,sz*b-cz*rz))
    const base=points.at(-1), radial=hypot(base.x,base.z)
    const floor=new T.Vector3(-base.x,center-base.y,-base.z)
    const wall=points.map((p,j)=>{
      if(j) length+=p.distanceTo(points[j-1])
      const [,,rx,rz]=rows[j]
      const tangent=new T.Vector3(tx*rx,0,tz*rz)
      const before=p.clone().sub(points[j-1]??p).normalize()
      const after=(points[j+1]??p).clone().sub(p).normalize()
      // Keep the straight wall tangent at the ends of both bends.
      const along=j===rows.length-1?floor:
        j===wallStart?after:j===wallStart+1?before:before.add(after)
      return {p,normal:tangent.cross(along).normalize(),length}
    })
    // Stamp down around the circular waste fitting. Keep the flat lands
    // intact to 57 mm, including the two beads just behind the flange.
    const at=(r,y)=>new T.Vector3(base.x*r/radial,y,base.z*r/radial)
    const h=center+rise*edge*.057/radial
    const pan=[base,at(.057,h),at(.0556,h-.00026),at(.052,-.2338),
      at(.0505,-.2341),at(.046,-.2341)]
    const normals=pan.map((p,j)=>{
      if(!j)return wall.at(-1).normal
      const next=(pan[j+1]??p).clone().sub(p).normalize()
      const along=p.clone().sub(pan[j-1]).normalize().add(next)
      return new T.Vector3(p.z,0,-p.x).cross(along).normalize()
    })
    return {wall,pan,normals}
  })
  // Unroll the sides by distance at the mouth. Four full 480 mm brush
  // repeats meet at the seam, with finer grain across the draw direction.
  // Switch to planar grain at the foot so it never fans into the drain.
  const along=[0]
  for(let i=0;i<n;i++){
    const p=columns[i].wall[wallStart].p, q=columns[(i+1)%n].wall[wallStart].p
    along.push(along[i]+p.distanceTo(q))
  }
  const sideNormals=[],floorNormals=[]
  const sides=sheet(g,satin,n,rows.length-1,(u,v,i,j)=>{
    const {p,normal,length}=columns[i%n].wall[j]
    sideNormals.push(...normal)
    return [...p,1.92*along[i]/along[n],2.8*length]
  })
  sides.geometry.setAttribute('normal',new T.Float32BufferAttribute(sideNormals,3))
  sides.name='Pressed stainless bowl and mounting flange'
  const pan=sheet(g,satin,n,columns[0].pan.length-1,(u,v,i,j)=>{
    const {pan,normals}=columns[i%n], p=pan[j]
    floorNormals.push(...normals[j])
    return [...p,p.x,-2.8*p.z]
  })
  pan.geometry.setAttribute('normal',new T.Float32BufferAttribute(floorNormals,3))
  pan.name='Sloped pan and recessed drain seat'
}

// Use the profile tangents on spun parts, including the azimuthal seam.
function spun(g,name,profile,n) {
  const m=turn(g,bright,0,0,0,profile,n)
  m.name=name
  const {normal,uv}=m.geometry.attributes
  const spans=profile.slice(1).map(([r,y],i)=>
    new T.Vector2(y-profile[i][1],profile[i][0]-r).normalize())
  for(let j=0;j<profile.length;j++){
    const a=(spans[j-1]??spans[0]).clone().add(spans[j]??spans.at(-1)).normalize()
    for(let i=0;i<=n;i++){
      const k=j*(n+1)+i
      normal.setXYZ(k,a.x*sin(tau*i/n),a.y,a.x*cos(tau*i/n))
      uv.setXY(k,.48*i/n,2.8*uv.getY(k))
    }
  }
}

// Join one rounded slot to the edges of each 30-degree sector. The side
// points are shared in space, so the cone stays smooth between the slots.
function strainer(g) {
  const pos=[],normal=[],uv=[],indices=[]
  const slope=.44, sector=pi/12
  const outline=[
    [.037,0],[.037,sector/2],[.037,sector],
    [.031,sector],[.024,sector],[.017,sector],
    [.009,sector],[.009,sector/2],[.009,0]
  ]
  for(let k=0;k<12;k++){
    const angle=k*tau/12
    const base=pos.length/3
    for(let i=0;i<=16;i++){
      const j=i<=8?i:16-i, sign=i<=8?1:-1
      const [r,a]=outline[j]
      const x=r*cos(angle+sign*a), z=-r*sin(angle+sign*a)
      const center=j<4?.031:j===4?.024:.017
      const arc=angle+sign*(j<4?j:j===4?3:j-2)*pi/6
      const cx=center*cos(angle), cz=-center*sin(angle)
      const dx=cos(arc), dz=-sin(arc)
      // Top and underside use planar grain. Unroll the narrow sheared
      // edge separately so the straight drop has a full-width UV chart.
      const add=(radius,drop,bend,edge=false)=>{
        const px=radius?cx+dx*radius:x, pz=radius?cz+dz*radius:z
        const radial=hypot(px,pz), ny=cos(bend), tilt=ny*slope/radial
        pos.push(px,-.2354+slope*(radial-.037)-drop,pz)
        normal.push(...new T.Vector3(-dx*sin(bend)-tilt*px,ny,-dz*sin(bend)-tilt*pz).normalize())
        if(edge)uv.push(i*.0027,drop)
        else uv.push(px,drop?pz:-pz)
      }
      add(0,0,0)
      add(.0026,0,0)
      add(.0026,0,0,true)
      add(.002388,.000088,pi/4,true)
      add(.0023,.0003,pi/2,true)
      add(.0023,.00078,pi/2,true)
      add(.00252,.001,pi,true)
      add(.00252,.001,pi)
      add(0,.001,pi)
      if(i===16)continue
      for(const row of [0,2,3,4,5,7]){
        const b=base+i*9+row
        indices.push(b,b+9,b+1,b+1,b+9,b+10)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  mesh(g,bright,geo).name='Slotted strainer basket'
  spun(g,'Basket rim',[
    [.037,-.2364],[.038,-.2365],[.0393,-.2363],[.0397,-.2358],
    [.0395,-.2353],[.03795,-.23498],[.037,-.2354]
  ],48)
}

function drain(parent) {
  const g=group(parent,'Kitchen waste and strainer')
  spun(g,'Rolled flange and waste throat',[
    [.051,-.2341],[.051,-.2324],[.05065,-.2317],[.0496,-.2313],
    [.045,-.2315],[.043,-.232],[.0416,-.2334],[.041,-.2357],
    [.0404,-.2365],[.037,-.2365],[.0362,-.2372],[.0357,-.246],
    [.033,-.253],[.027,-.257],[.023,-.259],[.022,-.264]
  ],48)
  disc(g,mat('rubber',{color:0x171614}),0,-.265,0,.0222,.001,36).name='Recessed outlet'

  strainer(g)
  spun(g,'Lift button',[
    [.011,-.2485],[.011,-.2469],[.0104,-.2464],[.0068,-.2463],
    [.0059,-.2457],[.0056,-.239],[.006,-.238],[.0078,-.2375],
    [.0082,-.2367],[.0082,-.2355],[.0076,-.2349],[.006,-.2346]
  ],24)
  disc(g,bright,0,-.2352,0,.0061,.0006,24).name='Button face'
}

export function basin(g,rim) {
  bowl(g,rim)
  drain(g)
}
