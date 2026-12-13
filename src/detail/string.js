import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {mat,mesh} from '../kit.js'
import {seeded,tau} from '../common/forms.js'

const {sin,cos}=Math
const up=new T.Vector3(0,1,0)

// Lean from vertical toward +X in degrees. The little lamps turn in pairs
// in several places, especially on the rise immediately past the ornament.
const lean=[
  16,-32,134,179,-157,-17,8,162,-144,-22,
  27,175,142,-28,12,163,-154,-43,136,58,
  -11,-25,166,-34,148,-176,-18,21,154,122,
  -41,64,-14,179,-165,-12,6,-151,157,7,
  -8,132,-153
]

function twistedPair(points){
  const path=new T.CatmullRomCurve3(points)
  const count=6*(points.length-1)
  const wires=[[],[]]
  for(let i=0;i<=count;i++){
    const t=i/count,p=path.getPoint(t),axis=path.getTangent(t)
    const across=new T.Vector3(-axis.y,axis.x,0).normalize()
    const out=new T.Vector3().crossVectors(axis,across)
    const phase=i*tau/5.2+.46*sin(i*.23)
    const offset=across.multiplyScalar(.00121*cos(phase)).addScaledVector(out,.00121*sin(phase))
    wires[0].push(p.clone().add(offset))
    wires[1].push(p.sub(offset))
  }
  return wires.map(wire=>{
    const curve=new T.CatmullRomCurve3(wire)
    curve.arcLengthDivisions=count*3
    const geo=new T.TubeGeometry(curve,count,.00138,5)
    const uv=geo.attributes.uv,length=curve.getLength()
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*length,uv.getY(i)*tau*.00138)
    return geo
  })
}

// Millimetre profiles, from the wire toward the tip. Stop the lathe at
// the last full ring and close it with a fan to avoid collapsed pole faces.
function turned(profile,sides){
  const verts=profile.map(([r,h])=>new T.Vector2(r*.001,h*.001))
  const geo=new T.LatheGeometry(verts,sides)
  const {normal,uv}=geo.attributes
  const n=verts.length,indices=[]
  let length=0
  for(let j=0;j<n;j++){
    if(j)length+=verts[j].distanceTo(verts[j-1])
    for(let k=0;k<=sides;k++){
      const i=k*n+j
      uv.setXY(i,k/sides*tau*verts[j].x,length)
      if(j===n-1)normal.setXYZ(i,0,1,0)
    }
  }
  for(let i=0;i<geo.index.count;i+=3){
    if(geo.index.getX(i)%n===n-1)continue
    indices.push(geo.index.getX(i),geo.index.getX(i+1),geo.index.getX(i+2))
  }
  geo.setIndex(indices)
  return geo
}

function terminations(parts,knots){
  const start=knots[0],end=knots.at(-1)
  const back=new T.Vector3().subVectors(start,knots[1]).normalize()
  const cap=turned([[2.85,-3],[3.1,1],[2.85,4.5],[0,5]],7)
  parts.push(cap.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,back))
    .translate(start.x,start.y,start.z))
  // Dark molded end hanging just beyond the last upright hook.
  const tail=turned([[3,-3],[3,2],[2.4,22],[0,22]],6)
  parts.push(tail.rotateZ(-2.04).translate(end.x,end.y,end.z))
  const boot=turned([[2.6,0],[5,2],[5.5,5],[14,7],[15.4,10],
    [15.4,29],[14,31],[0,31]],8)
  parts.push(boot.scale(1,1,.8).rotateZ(-2.82).translate(end.x+.017,end.y-.008,end.z))
}

export function festoon(g,points){
  const knots=points.map(p=>new T.Vector3(...p))
  const black=twistedPair(knots),glass=[],cores=[],centers=[]
  terminations(black,knots)
  const rng=seeded(376)
  const lens=turned([[3.05,-.3],[3.56,1.1],[3.43,7.7],[2.85,10.9],[1.48,13.6],[0,14.3]],7)
  const core=new T.SphereGeometry(.00232,6,4).scale(1,1.75,1)
  const uv=core.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*tau*.00232,uv.getY(i)*.0102)
  for(const [i,p] of knots.entries()){
    const a=lean[i%lean.length]*tau/360,b=(rng()-.42)*1.55
    const axis=new T.Vector3(sin(a)*cos(b),cos(a)*cos(b),sin(b))
    const rotation=new T.Quaternion().setFromUnitVectors(up,axis)
    const lead=6.5+10*rng()
    const socket=turned([[1.55,0],[1.52,lead],[3.8,lead+1.7],
      [4.05,lead+10],[4.83,lead+10.5],[4.72,lead+12.4],[3.7,lead+12.9],[0,lead+12.9]],6)
    black.push(socket.applyQuaternion(rotation).translate(p.x,p.y,p.z))
    const seat=p.clone().addScaledVector(axis,.001*(lead+12.9))
    glass.push(lens.clone().applyQuaternion(rotation).translate(seat.x,seat.y,seat.z))
    const c=seat.addScaledVector(axis,.0066)
    cores.push(core.clone().applyQuaternion(rotation).translate(c.x,c.y,c.z))
    centers.push(c.toArray())
  }

  mesh(g,mat('black',{color:0x1c1c1a,roughness:.47}),mergeGeometries(black)).name='Twisted cord and sockets'
  // A bright, short source seen through a much less luminous glass envelope.
  // Both covers bypass the bake. Scene lighting uses the local centres below.
  const filament=mat('diffuser',{color:0xffcb86,emissive:0xffb568,emissiveIntensity:10.6})
  const shell=mat('diffuser',{color:0xc69968,roughness:.23,emissive:0xffab60,
    emissiveIntensity:1.06,transparent:true,opacity:.29,depthWrite:false})
  mesh(g,filament,mergeGeometries(cores)).name='Tungsten centres'
  mesh(g,shell,mergeGeometries(glass)).name='Miniature glass bulbs'
  return centers
}
