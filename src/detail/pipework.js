import { BufferGeometry, Float32BufferAttribute, Quaternion, Vector3 } from 'three'
import { mat, mesh } from '../kit.js'
import { tau } from '../common/forms.js'

// From the cast elbow out to the barrel. Length and radius in tube radii,
// normal tilt towards the barrel in degrees, then the paint tint. The last
// two rings confine the dark line under the rolled lip to the joint itself.
const socket=[
  [0,1.16,0,.98], [.42,1.18,-14,.94], [.52,1.29,-24,1.01],
  [.80,1.30,14,1.04], [.89,1.235,61,.99], [.93,1,43,.64], [1.04,1,0,1]
]

function sections(points,r){
  const rings=[], last=points.length-1
  const dirs=points.slice(1).map((b,i)=>b.clone().sub(points[i]).normalize())
  function ring(center,dir,radius=1,tilt=0,tint=1){
    rings.push({center,dir,radius:radius*r,tilt:tilt*Math.PI/180,tint})
  }
  function collar(at,dir,sign){
    for(let i=0;i<socket.length;i++){
      const k=sign>0?i:socket.length-1-i
      if(k===1 && r<.020)continue // Plain taper behind the smaller rolls.
      const [offset,radius,tilt,tint]=socket[k]
      ring(at.clone().addScaledVector(dir,sign*offset*r),dir,radius,sign*tilt,tint)
    }
  }

  const first=dirs[0]
  // A short boss on horizontal feeds, including the takeoff from the
  // passage main. Floor flanges and overhead supports are separate parts.
  if(!first.y){
    ring(points[0],first,1.16,0,.89)
    collar(points[0].clone().addScaledVector(first,r),first,1)
  }else ring(points[0],first)

  for(let i=1;i<last;i++){
    const a=points[i-1],b=points[i],u=dirs[i-1],v=dirs[i]
    // The splice halfway up the tall return over the stair at 03:23.
    if(i>1 && u.y>.999 && b.y-a.y>1.2){
      const mid=a.clone().lerp(b,.5)
      collar(mid.clone().addScaledVector(u,-.45*r),u,-1)
      collar(mid.clone().addScaledVector(u,.45*r),u,1)
    }
    const axis=new Vector3().crossVectors(u,v)
    const angle=Math.atan2(axis.length(),u.dot(v))
    if(angle<1e-6)continue
    axis.normalize()

    // Circular fillet tangent to both original lines. The inscribed radius
    // clears the casting even in the short double bend above the E/F hall.
    const bend=1.65*r, trim=bend*Math.tan(angle/2)
    const start=b.clone().addScaledVector(u,-trim)
    const end=b.clone().addScaledVector(v,trim)
    const inward=new Vector3().crossVectors(axis,u)
    const steps=Math.ceil(angle/(Math.PI/2)*(r>=.019?5:4))
    collar(start,u,-1)
    for(let j=1;j<steps;j++){
      const t=angle*j/steps
      const center=start.clone().addScaledVector(u,bend*Math.sin(t))
        .addScaledVector(inward,bend*(1-Math.cos(t)))
      ring(center,u.clone().applyAxisAngle(axis,t),1.16,0,.98)
    }
    collar(end,v,1)
  }
  ring(points[last],dirs[last-1])
  return rings
}

export function servicePipe(p,path,r=.0175){
  const rings=sections(path.map(x=>new Vector3(...x)),r)
  const sides=r>=.023?14:12
  const pos=[],norm=[],uv=[],colors=[],idx=[]
  const spin=new Quaternion(), radial=new Vector3(), normal=new Vector3()
  const x=Math.abs(rings[0].dir.y)>.9?new Vector3(1,0,0):new Vector3(0,1,0)
  x.projectOnPlane(rings[0].dir).normalize()
  const y=new Vector3()
  let length=0
  for(let j=0;j<rings.length;j++){
    const {center,dir,radius,tilt,tint}=rings[j]
    if(j){
      const prev=rings[j-1]
      // Parallel transport keeps the enamel and facet edges continuous as
      // the pipe turns from a horizontal bend into a vertical one.
      x.applyQuaternion(spin.setFromUnitVectors(prev.dir,dir))
      length+=Math.hypot(center.distanceTo(prev.center),radius-prev.radius)
    }
    y.crossVectors(dir,x)
    const phase=center.x*13+center.y*21+center.z*17
    for(let i=0;i<=sides;i++){
      const a=tau*(i%sides)/sides
      radial.copy(x).multiplyScalar(Math.cos(a)).addScaledVector(y,Math.sin(a))
      normal.copy(radial).multiplyScalar(Math.cos(tilt)).addScaledVector(dir,Math.sin(tilt))
      pos.push(center.x+radius*radial.x,center.y+radius*radial.y,center.z+radius*radial.z)
      norm.push(...normal)
      uv.push(tau*r*i/sides,length)

      // A thin coat over the high points of the rolls shows a little primer.
      // Vertex tints are linear multipliers of the shared red paint material.
      const tone=tint*(1+.015*Math.cos(3*a+phase)+.009*Math.sin(5*a-phase))
      const wear=tint>1 ? Math.max(0,Math.sin(3*a+phase))**12*Math.max(0,Math.cos(a-phase)) : 0
      colors.push(tone+.024*wear,tone+4.2*wear,tone+.86*wear)
      if(j && i<sides){
        const b=j*(sides+1)+i, f=b-sides-1
        idx.push(f,f+1,b, b,f+1,b+1)
      }
    }
  }
  // Separate flat normals at the ends. Recess the centre a fraction of a
  // millimetre to keep the triangles off the plaster at flush penetrations.
  for(const j of [0,rings.length-1]){
    const {center,dir,radius}=rings[j],sign=j?1:-1
    const base=pos.length/3
    pos.push(...center.clone().addScaledVector(dir,-sign*.00025))
    norm.push(...normal.copy(dir).multiplyScalar(sign))
    uv.push(0,0)
    colors.push(.89,.89,.89)
    for(let i=0;i<sides;i++){
      const k=3*(j*(sides+1)+i),a=tau*i/sides
      pos.push(pos[k],pos[k+1],pos[k+2])
      norm.push(...normal)
      uv.push(radius*Math.cos(a),sign*radius*Math.sin(a))
      colors.push(.97,.97,.97)
      const b=base+1+i,c=base+1+(i+1)%sides
      idx.push(base,j?b:c,j?c:b)
    }
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new Float32BufferAttribute(norm,3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setAttribute('color',new Float32BufferAttribute(colors,3))
  g.setIndex(idx)
  const paint=mat('redPipe',{color:0x990a19,roughness:.266,metalness:.18,vertexColors:true})
  const part=mesh(p,paint,g)
  part.name='Red enamel pipe with banded elbows'
  return part
}
