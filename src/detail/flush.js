import * as T from 'three'
import {group, light, mat, mesh} from '../kit.js'
import {seeded, tau, turn} from '../common/forms.js'

// One shared linear transmission map. The opal face is almost uniform, with
// much less light getting through the thick return under the retaining lip.
function transmission() {
  const n=256, data=new Uint8Array(n*n*4), random=seeded(4817)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const d=Math.hypot(2*i+1-n,2*j+1-n)/n
    const edge=T.MathUtils.smoothstep(d,.81,1)
    const value=Math.round(252-21*d*d-193*edge+6*(random()-.5))
    const k=4*(j*n+i)
    data[k]=data[k+1]=data[k+2]=value
    data[k+3]=255
  }
  const map=new T.DataTexture(data,n,n)
  map.name='Opal diffuser transmission'
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}
const opal=transmission()

// Radius, drop, normal angle from the downward axis, map radius. Spread the
// last few millimetres of the map around the bend instead of pinching the UVs.
function lensGeometry(r,seat,depth,round,crown,n) {
  const rings=[
    [r-round,depth-crown,crown?1:0,.78],
    [r-.59*round,depth-crown-.086*round,24,.832],
    [r-.25*round,depth-crown-.333*round,50,.876],
    [r-.06*round,depth-crown-.712*round,76,.913],
    [r-.015*round,seat+.002,88,.967],
    [r,seat,88,1]
  ]
  const pos=[0,-depth,0], normal=[0,-1,0], uv=[.5,.5], index=[]
  for(const [radius,drop,angle,q] of rings){
    const start=pos.length/3, a=angle*Math.PI/180
    for(let i=0;i<n;i++){
      const t=tau*i/n, x=Math.sin(t), z=Math.cos(t)
      pos.push(radius*x,-drop,radius*z)
      normal.push(Math.sin(a)*x,-Math.cos(a),Math.sin(a)*z)
      uv.push(.5+.5*q*x,.5+.5*q*z)
      const b=start+i, c=start+(i+1)%n
      if(start===1)index.push(0,c,b)
      else index.push(b-n,c-n,b,b,c-n,c)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index)
  return g
}

export function flush(parent,x,h,z,color=0xffedd8,power=3.2,r=.176,circuit=0,sourceDrop=r<.1?.039:.118,distribution) {
  const p=group(parent,'Ceiling fixture',x,h,z)
  p.userData.noBake=true
  const small=r<.1, bulkhead=r===.150
  // The bedroom switch and the 170 mm lens inside the cloth shade use
  // a shorter backplate. The gathered collar starts 23 mm below the slab.
  const low=circuit===2 || r===.170
  const seat=small?.014:low?.0225:.035
  const depth=small?.026:low?.052:.055
  const lip=small?.012:low?.010:bulkhead?.008:.011
  const n=small?32:40

  // A recessed gasket, rolled front edge and shallow step at the ceiling.
  // Local tint keeps the two contact seams visible without a shadow caster.
  const section=[
    [r,-seat,.26],[r+.0011,-seat,.55],
    [r+.002,-seat-.0008,.96],[r+.63*lip,-seat-.0008,1],
    [r+.84*lip,-seat+.0001,1],[r+.93*lip,-seat+.0024,1],
    [r+lip,-.0036,.96],[r+.88*lip,-.002,.74],[r+.86*lip,0,.44]
  ]
  const metal=mat('whiteMetal',{roughness:.36,vertexColors:true,userData:{noBake:true}})
  const rim=turn(p,metal,0,0,0,section,n)
  const tint=[]
  for(const [,,v] of section)for(let i=0;i<=n;i++)tint.push(v,v,v)
  rim.geometry.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  rim.name='Enamel mounting rim and seal'

  // Leave a flat 280 mm seat for the stair light's existing patterned film.
  const round=small?.006:bulkhead?.010:.012
  const crown=bulkhead?0:small?.0006:.0013
  const emitter=mat('diffuser',{color:0xf6f5f1,roughness:.59,
    emissive:color,emissiveIntensity:6.5}).clone()
  emitter.emissiveMap=opal
  const lens=mesh(p,emitter,lensGeometry(r,seat,depth,round,crown,n))
  lens.name='Milk glass diffuser'
  if(circuit)lens.material.userData.circuit=circuit
  // The small recessed washroom fixtures put the light just below
  // the glass. Their reflections against the tiled returns constrain
  // both the apparent source height and the shape of the beam.
  const source=light(p,0,-sourceDrop,0,color,power,r,5.2).userData.source
  source.circuit=circuit
  if(distribution)source.distribution=distribution
  if(small){
    source.direction=[0,-1,0]
    if(r<.08)source.distribution='downlight'
  }
}
