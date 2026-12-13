import * as T from 'three'
import { mat, mesh } from '../kit.js'
import { seeded, tau } from '../common/forms.js'

const { sin, cos, PI, hypot } = Math
const sides=24, reach=78, bend=36, grip=21
const topSeat=25.8

// Section of the end bracket, in mm from the plaster. The rolled edge
// surrounds a flat fixing land and a hollow fillet into the socket.
// [stand-off, radius, angle of the normal towards the axis, tint]
const socket=[
  [0,41.8,0,.54], [1.4,42,0,.87], [6.4,42,0,.94],
  [8.6,41.3,35,1], [9.8,39.9,69,1.03], [10.3,38.5,90,.98],
  [10.3,27,90,.86], [11.7,23.7,51,.83], [14.3,21.65,21,.94], [18.4,grip,0,1]
]

// Local axes are away from the plaster, up the stair rake, and normal
// to the rake. Both elbows lie in the first two axes. Keep their tangent
// rings on the straight tube so the specular line crosses without a joint.
function path(span){
  const foot=socket.map(([x,r,a,k])=>[x,0,r,0,a*PI/180,k])
  for(let i=0;i<=10;i++){
    const t=i*PI/20
    foot.push([reach-bend+bend*sin(t),bend*(1-cos(t)),grip,t,0,1])
  }
  const head=foot.map(([x,y,r,t,a,k])=>[x,span-y,r,PI-t,-a,k]).reverse()
  // The upper mount is 38 mm from the corner. Seat its rear boss in
  // the 26 mm left by the corner guard and clear the 3.5 mm raised trim.
  head.splice(-3,3,[6.4,span,42,PI,.66,.94],[3.7,span,topSeat,PI,.70,.71],
    [0,span,topSeat,PI,0,.54])
  const run=[]
  for(let i=1;i<5;i++)run.push([reach,bend+(span-2*bend)*i/5,grip,PI/2,0,1])
  return [...foot,...run,...head]
}

function handrail(span,level){
  const pos=[],normal=[],uv=[],color=[],index=[]
  const random=seeded(2386+Math.round(1000*level))
  const offset=random()*.63
  function vertex(x,y,z,nx,ny,nz,u,v,k){
    pos.push(x*.001,y*.001,z*.001)
    normal.push(nx,ny,nz)
    uv.push(.001*u,.001*v+offset)
    color.push(k,k,k)
    return pos.length/3-1
  }
  function quad(a,b,c,d){index.push(a,b,d,b,c,d)}

  // Inlay the small enamel losses visible at 0:40.75 and 3:04.5 directly
  // in the cylinder facets. Even edge-on there is no floating decal.
  function nick(a,b,c,d,at,width,length,shade){
    const face=[a,b,c,d]
    const corners=[[0,0],[1,0],[1,1],[0,1]].map(([x,y])=>new T.Vector2(x,y))
    const outline=[]
    function point(u,v,k){
      const mix=(arr,n,i)=>arr[n*a+i]*(1-u-v)+arr[n*b+i]*u+arr[n*d+i]*v
      const nx=mix(normal,3,0),ny=mix(normal,3,1),nz=mix(normal,3,2)
      const h=hypot(nx,ny,nz)
      return vertex(1000*mix(pos,3,0),1000*mix(pos,3,1),1000*mix(pos,3,2),
        nx/h,ny/h,nz/h,1000*mix(uv,2,0),1000*(mix(uv,2,1)-offset),k)
    }
    const center=point(.5,at,shade)
    for(let j=0;j<8;j++){
      const t=tau*j/8, r=.64+.36*random()
      const u=.5+width*r*(cos(t)+.28*sin(t)), v=at+length*r*sin(t)
      outline.push(new T.Vector2(u,v))
      face.push(point(u,v,j<3?1.24:.89))
    }
    for(const tri of T.ShapeUtils.triangulateShape(corners,[outline]))
      index.push(...tri.map(i=>face[i]))
    for(let i=0;i<8;i++)index.push(center,face[4+i],face[4+(i+1)%8])
  }

  // Split the back from the lip to keep its normal flat against the wall.
  function back(x,y,z,r,n,angle=0){
    const center=vertex(x,y,z,-1,0,0,y,z,.45)
    for(let i=0;i<n;i++){
      const t=tau*i/n+angle, u=y+r*cos(t),v=z+r*sin(t)
      vertex(x,u,v,-1,0,0,u,v,.45)
      index.push(center,center+1+(i+1)%n,center+1+i)
    }
  }
  function bracket(y){
    back(0,y,0,y===0?socket[0][1]:topSeat,sides)
    for(let j=0;j<3;j++){
      const angle=.37+j*tau/3, cy=y+32.7*cos(angle),cz=32.7*sin(angle)
      const twist=tau*random()
      // Low painted screw heads with a recessed cross drive.
      back(9.7,cy,cz,3.8,8,twist)
      const start=pos.length/3
      for(let row=0;row<3;row++)for(let i=0;i<8;i++){
        const t=tau*i/8+twist, r=[3.8,3.3,i%2?.66:2.04][row]
        const tilt=[1.2,.33,0][row], u=cy+r*cos(t), v=cz+r*sin(t)
        const id=vertex([9.7,11.15,11.4][row],u,v,cos(tilt),sin(tilt)*cos(t),sin(tilt)*sin(t),
          u,v,[.36,.98,.73][row])
        const next=start+row*8+(i+1)%8
        if(row)quad(id-8,next-8,next,id)
      }
      const center=vertex(10.45,cy,cz,1,0,0,cy,cz,.08)
      for(let i=0;i<8;i++)index.push(center,start+16+i,start+16+(i+1)%8)
    }
  }
  const rings=path(span), nicks=[]
  let distance=0, segment=0
  for(let j=0;j<rings.length;j++){
    const [x,y,r,t,tilt,tone]=rings[j], prev=rings[j-1]
    if(prev)distance+=hypot(x-prev[0],y-prev[1],r-prev[2])
    const straight=prev && x===reach && prev[0]===reach
    const wear=straight ? 13+Math.floor(5*random()) : -1
    for(let i=0;i<=sides;i++){
      const phi=tau*(i%sides)/sides
      const dx=-sin(t)*sin(phi),dy=cos(t)*sin(phi),dz=-cos(phi)
      const k=tone*(1+.04*Math.max(0,dz)**3)
      const d=vertex(x+r*dx,y+r*dy,r*dz,dx*cos(tilt)+cos(t)*sin(tilt),
        dy*cos(tilt)+sin(t)*sin(tilt),dz*cos(tilt),tau*grip*i/sides,distance,k)
      if(!j||!i)continue
      const a=d-sides-2
      if(i===wear)nicks.push([a,a+1,d,d-1,segment===4?.94:.24+.49*random(),
        segment%2?.38:.15,segment%2?.009:.027,segment===1||segment===4?.16:.65])
      else quad(a,a+1,d,d-1)
    }
    if(straight)segment++
  }
  for(const args of nicks)nick(...args)
  bracket(0)
  bracket(span)
  const g=new T.BufferGeometry()
  for(const [key,data,n] of [['position',pos,3],['normal',normal,3],['uv',uv,2],['color',color,3]])
    g.setAttribute(key,new T.Float32BufferAttribute(data,n))
  g.setIndex(index)
  return g
}

export function landingRail(p,s){
  const {dir,x0,x1,z0,z1,y,rise,going}=s
  const pitch=rise/going, start=.092, end=z1-z0-.038
  const paint=mat('rail',{color:0x686e71,roughness:.253,metalness:.19,vertexColors:true})
  const rail=mesh(p,paint,handrail(1000*(end-start)*hypot(1,pitch),y),
    dir===1?x1:x0,y+1.046+start*pitch,(dir===1?z0:z1)+dir*start)
  rail.name='Grey enamel handrail · flanged returns'
  rail.rotation.set(-Math.atan2(going,rise),dir===1?PI:0,0,'YXZ')
  return rail
}
