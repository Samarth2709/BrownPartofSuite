import * as T from 'three'
import { group, mat, mesh } from '../kit.js'
import { seeded, tau } from '../common/forms.js'
import { bow } from './bow.js'

const { cos, sin, max } = Math
const V = T.Vector3
const fir = [0x29462c, 0x3e5f35, 0x375538, 0x526b39, 0x2e5339, 0x3e6246].map(c => new T.Color(c))
const stem = new T.Color(0x57482b)

export function wreath(p,x) {
  const g = group(p,'Evergreen wreath',x,.268,.003,-.12)
  const rand = seeded(2025), jitter = size => (2*rand()-1)*size
  const positions = [], colors = [], uv = [], indices = []
  const c = cos(g.rotation.y), s = sin(g.rotation.y)

  // Bend the ends of the longest sprigs against the window frame and sill.
  // Work in the sill axes here since the whole wreath sits at a slight yaw.
  function bend(d,edge,room) {
    return d <= edge ? d : edge + room*(1-Math.exp((edge-d)/room))
  }
  function vertex(v,tint,light,u,w) {
    // The wire and lower fold press the tips down beneath the ribbon.
    const tie = max(0,1-((v.x+.078)**2+(v.y-.16)**2)/.01)
    const z = v.z-.58*tie*max(0,v.z-.044)
    const dx = c*v.x+s*z, dz = c*z-s*v.x
    const X = Math.sign(dx)*bend(Math.abs(dx),.235,.029)
    const Z = Math.sign(dz)*bend(Math.abs(dz),.075,.025)
    const Y = max(.000001-g.position.y,-bend(-v.y,.256,.0122))
    positions.push(c*X-s*Z,Y,s*X+c*Z)
    colors.push(tint.r*light,tint.g*light,tint.b*light)
    uv.push(u,w)
    return positions.length/3-1
  }
  function join(a,b,n) {
    for(let i=0;i<n;i++){
      const j = (i+1)%n
      indices.push(a+i,b+i,a+j,a+j,b+i,b+j)
    }
  }

  // The lower bundles spread sideways and carry more weight at the foot.
  function garland(a,r,z) {
    const bottom = max(0,-sin(a))**5
    const radius = .166+.005*sin(3*a+.2)+.004*cos(7*a)+r
    return new V((radius+.031*bottom)*cos(a),
      radius*sin(a)-.006-bottom*(.021+r*.65),
      z-.014*sin(a)+.004*cos(4*a)-.008)
  }

  // Tightly bound, overlapping foliage underneath the loose tips. The
  // oblique ridges and alternating depths follow the wrap around the hoop.
  const bands = 54, sides = 8
  for(let i=0;i<bands;i++){
    const a = tau*i/bands
    for(let j=0;j<sides;j++){
      const b = tau*j/sides+.27*sin(a*5)
      const r = .054+jitter(.005)+.005*cos(a*13-b*2)
      vertex(garland(a,r*cos(b),r*.64*sin(b)-.016),fir[(i+j*3)%fir.length],
        .35+rand()*.24,a*.17,b*.054)
    }
    join(i*sides,((i+1)%bands)*sides,sides)
  }

  // Three tapered facets per twig. Its exact polyline is also the spine
  // used to plant the needles, including the short ones at the growing tip.
  function twig(path,tint) {
    let length = 0
    for(let i=0;i<path.length-1;i++){
      const axis = path[i+1].clone().sub(path[max(i-1,0)]).normalize()
      const side = new V(axis.y,-axis.x,0).normalize()
      const up = new V().crossVectors(side,axis)
      const radius = .0028-.0022*i/(path.length-1)
      if(i) length += path[i].distanceTo(path[i-1])
      const first = positions.length/3
      for(let j=0;j<3;j++){
        const a = tau*j/3
        const v = path[i].clone().addScaledVector(side,radius*cos(a)).addScaledVector(up,radius*sin(a))
        // Split the three long edges so the taper cannot pull the normals
        // at a corner across the opposite face.
        for(let k=0;k<2;k++) vertex(v,i<2 ? stem : tint,.63+.1*i,length,.002*tau*(j===0 && k===0 ? 1 : j/3))
        if(i){
          const l = first+j*2+1, r = first+(j+1)%3*2
          indices.push(l-6,l,r-6,r-6,l,r)
        }
      }
    }
    const last = positions.length/3-6
    length += path.at(-1).distanceTo(path.at(-2))
    for(let j=0;j<3;j++){
      const tip = vertex(path.at(-1),tint,1,length,.002*tau*(j+.5)/3)
      indices.push(last+2*j+1,tip,last+2*((j+1)%3))
    }
  }

  function spray(a,sweep,r,z,tint) {
    const path = [], roll = jitter(.65), root = jitter(.019)
    for(let k=0;k<=3;k++){
      const u = k/3, lift = sin(Math.PI*u)
      path.push(garland(a+sweep*(1-u),root*(1-u)+r*u+.009*roll*lift,
        z*u+(.011+.22*z)*lift))
    }
    twig(path,tint)
    const pitch = 2.44+jitter(.4), reach = .049+jitter(.007)
    for(let j=0;j<25;j++){
      const t = .14+.85*(j+rand())/25, k = Math.floor(3*t)
      const base = path[k].clone().lerp(path[k+1],3*t-k)
      const axis = path[k+1].clone().sub(path[k]).normalize()
      const radial = new V(axis.y,-axis.x,0).normalize()
      radial.applyAxisAngle(axis,roll+pitch*j+jitter(.28))
      const len = reach*(1.14-.69*t**3+jitter(.14))
      const angle = 1.2-.68*t*t+jitter(.25)
      const curl = (jitter(.52)-.24)*(base.y<-.22 ? .25 : 1)
      const width = .0034+jitter(.001)
      const blade = (angle) => axis.clone().multiplyScalar(cos(angle)).addScaledVector(radial,sin(angle))
      const start = blade(angle), end = blade(angle+curl)
      const mid = base.clone().addScaledVector(start,.56*len)
      const tip = mid.clone().addScaledVector(end,.44*len)
      tip.y -= .065*len
      const edge = new V().crossVectors(axis,radial).applyAxisAngle(start,jitter(1.2))
      const turn = edge.clone().applyAxisAngle(end,jitter(.32))
      const value = .81+.28*t+jitter(.18)
      // Interleave a flat tapered needle with every two curled blades.
      const flat = j%3===0, rootWidth = flat ? width : .61*width
      const first = vertex(base.clone().addScaledVector(edge,-rootWidth),tint,value*.52,0,0)
      vertex(base.addScaledVector(edge,rootWidth),tint,value*.55,width*2,0)
      if(flat){
        vertex(tip,tint,value*1.3,width,len)
        indices.push(first,first+1,first+2)
        continue
      }
      vertex(mid.clone().addScaledVector(turn,-width),tint,value,0,.56*len)
      vertex(mid.addScaledVector(turn,width),tint,value*.94,width*2,.56*len)
      vertex(tip,tint,value*1.42,width,len)
      indices.push(first,first+1,first+2, first+2,first+1,first+3, first+2,first+3,first+4)
    }
  }

  // Stagger fans over the outer rim, the aperture and the room-facing
  // surface. A few sprigs turn back against the dominant clockwise flow.
  const layers = [[.069,.003],[-.078,.006],[-.064,.051],[.054,.048],[0,.069]]
  for(let i=0;i<20;i++){
    const a = i*tau/20+jitter(.058)
    for(const [r,z] of layers){
      const sweep = (.38+jitter(.13))*(rand()<.17 ? -1 : 1)
      spray(a+jitter(.12),sweep,r+jitter(.009),z+jitter(.012),fir[Math.floor(rand()*fir.length)])
    }
  }
  // Individual projecting leaders above the bow and across the right
  // shoulder, with shorter return shoots on the printer side.
  for(const [a,sweep,r,z] of [
    [1.65,-.21,.106,.027],[1.13,.24,.096,.03],[.88,.3,.094,-.009],
    [.6,.38,.084,.026],[.08,.39,.072,-.017],[-.63,.43,.066,.038],
    [2.35,-.31,.077,.026],[2.75,.28,.067,.018]
  ]) spray(a,sweep,r,z,fir[5])
  // Front sprigs over the compressed base and the right shoulder.
  spray(-1.38,.48,.023,.069,fir[2])
  spray(-1.72,.49,.053,.048,fir[1])
  spray(-2.13,.46,.026,.068,fir[3])
  spray(.78,.30,.008,.078,fir[4])

  const geo = new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const green = mat(0xffffff,{vertexColors:true,roughness:.82,side:T.DoubleSide})
  mesh(g,green,geo).name = 'Bound fir, twigs and needles'
  bow(g,-.078,.182,.101,.79)
  return g
}
