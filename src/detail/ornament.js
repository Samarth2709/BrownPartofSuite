import * as T from 'three'
import { group, mat, mesh, pipe, rod } from '../kit.js'
import { seeded, tau } from '../common/forms.js'
import { bow } from './bow.js'

const V = T.Vector3
const { sin, cos } = Math

// The little spray is measured in millimetres from the florist's tie.
function surface() {
  const pos = [], uv = [], colors = [], index = []
  function point(p, color, value, u, v) {
    pos.push(p.x*.001, p.y*.001, p.z*.001)
    colors.push(color.r*value, color.g*value, color.b*value)
    uv.push(u*.001, v*.001)
    return pos.length/3-1
  }
  function join(a,b) {
    // A one-point row closes a pole without a collapsed triangle.
    const count = Math.max(a.length,b.length)
    for (let i=0;i<count;i++) {
      const j = (i+1)%count
      if (a.length>1) index.push(a[i],a[j],b[i%b.length])
      if (b.length>1) index.push(b[i],a[j%a.length],b[j])
    }
  }
  function finish(g, name, roughness, side=T.FrontSide) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors,3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv,2))
    geo.setIndex(index)
    geo.computeVertexNormals()
    mesh(g, mat(0xffffff,{vertexColors:true,roughness,side}), geo).name = name
  }
  return { point, index, join, finish }
}

function spray(g) {
  const green = surface(), fruit = surface(), rand = seeded(1737)
  const colors = [0x214333,0x375645,0x2a4935,0x37583b,0x264536,0x3b5b51].map(c=>new T.Color(c))
  const bark = new T.Color(0x48432e), cut = new T.Color(0x96825a)

  // Open a little fan of cut stems above the binding. Each branch carries
  // its own opposing leaf pairs, and the berries grow from their joints.
  function twig(path,radius) {
    let length = 0, last
    const sides = 6
    for (const [i,p] of path.entries()) {
      const axis = path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(0,i-1)]).normalize()
      const side = new V(1,0,0).cross(axis).normalize(), normal = axis.clone().cross(side)
      const r = radius*(1-.65*i/(path.length-1))
      if (i) length += p.distanceTo(path[i-1])
      const ring = Array.from({length:sides},(_,j)=>{
        const a = tau*j/sides
        return p.clone().addScaledVector(side,r*cos(a)).addScaledVector(normal,r*sin(a))
      })
      const row = ring.map((v,j)=>green.point(v,bark,.8+.3*i/path.length,r*tau*j/sides,length))
      if (i) green.join(last,row)
      if (!i || i===path.length-1) {
        const cap = ring.map((v,j)=>green.point(v,cut,1,r*cos(tau*j/sides),r*sin(tau*j/sides)))
        if (!i) cap.reverse()
        for (let j=2;j<sides;j++) green.index.push(cap[0],cap[j-1],cap[j])
      }
      last = row
    }
  }

  // Rounded leaves have a shallow channel, a light raised midrib and a
  // slight twist. The blade broadens beyond the midpoint before it curls in.
  function leaf(start,aim,roll,length) {
    const tint = colors[Math.floor(rand()*colors.length)]
    const axis = aim.normalize(), across = new V(-axis.y,axis.x,0).normalize().applyAxisAngle(axis,roll)
    const width = length*(.209+.093*rand()), curl = (rand()-.32)*length*.19
    const twist = (rand()-.5)*.94
    let prev
    for (const [t,w] of [[0,.064],[.27,.61],[.6,1],[.85,.84],[.96,.46],[1,.12]]) {
      const edge = across.clone().applyAxisAngle(axis,t*twist)
      const normal = edge.clone().cross(axis)
      const c = start.clone().addScaledVector(axis,t*length).addScaledVector(normal,curl*t*t)
      const row = [-1,-.11,0,.11,1].map(q=>{
        const rise = w*width*(.24*Math.abs(q)+(q===0?.086:0))
        const p = c.clone().addScaledVector(edge,q*w*width).addScaledVector(normal,rise)
        return green.point(p,tint,(.56+.57*t)*(q===0?1.55:1+.08*q),q*width*w,t*length)
      })
      if (prev) for (let i=0;i<4;i++) {
        green.index.push(prev[i],prev[i+1],row[i],row[i],prev[i+1],row[i+1])
      }
      prev = row
    }
  }

  // Broad shoulders and a small dimple at the blossom end. The rings
  // share normals right around the fruit so the highlight stays continuous.
  const profile = [[0,-1],[.49,-.88],[.86,-.49],[1,.04],[.88,.48],[.6,.83],[.23,.96],[0,.84]]
  function berry(base,offset,radius,hex) {
    const center = base.clone().add(offset), tint = new T.Color(hex)
    twig([base,center],.62)
    const rotate = new T.Quaternion().setFromUnitVectors(new V(0,1,0),offset.normalize())
    let last
    for (const [i,[r,h]] of profile.entries()) {
      const value = i===profile.length-1 ? .16 : .88+.12*h
      const row = Array.from({length:r ? 10 : 1},(_,j)=>{
        const a = tau*j/10
        const p = new V(r*sin(a),h,r*cos(a)).applyQuaternion(rotate).multiplyScalar(radius).add(center)
        return fruit.point(p,tint,value,a*radius,i*radius*.45)
      })
      if (i) fruit.join(last,row)
      last = row
    }
  }

  // Cut, binding, two leaf nodes, tip, and the direction of the first pair.
  // The long forward fork falls below the short one on the kitchen side.
  const stems = [
    [[-11,36,4],[-2,0,1],[-9,-13,1],[-17,-26,0],[-21,-37,-2],.25],
    [[-4,43,1],[1,0,2],[7,-14,5],[12,-28,10],[14,-49,13],1.1],
    [[2,33,-5],[2,0,-2],[8,-12,-6],[13,-20,-11],[16,-29,-11],2.06],
    [[-7,29,-2],[-2,0,-2],[-5,-12,-7],[-9,-20,-12],[-9,-29,-16],-.79],
    [[3,39,7],[0,0,0],[-2,-13,8],[-4,-22,12],[-6,-30,13],-.33]
  ]
  for (const [i,stem] of stems.entries()) {
    const path = stem.slice(0,5).map(p=>new V(...p))
    twig(path,1.85)
    for (let j=2;j<=4;j++) {
      const a = stem[5]+(j-2)*1.36
      for (const sign of [-1,1]) {
        const spread = sign*(j===4?.35:.6+.22*rand())
        const aim = new V(spread*cos(a),-1,spread*sin(a))
        leaf(path[j],aim,a+.43*(rand()-.5),16+rand()*6)
      }
    }
    if (i===0) {
      berry(path[3],new V(-5,-3,7),3.2,0xe0d5b1)
      berry(path[3],new V(-2,3,7.5),2.8,0xb9b990)
    } else if (i===1) {
      berry(path[3],new V(6,-5,3),3.4,0x873339)
      berry(path[3],new V(4,-.5,8),2.9,0xb04a3b)
    } else if (i===2) {
      berry(path[2],new V(8,-3,-1),3.6,0xa23436)
      berry(path[2],new V(2,-3,-10),3,0x953036)
    } else if (i===3) {
      berry(path[3],new V(-8,-2,-5),3.2,0xbbb989)
    } else {
      berry(path[2],new V(-7,4,5),3.4,0xb72d37)
      berry(path[2],new V(-2,-7,9),3.5,0x982331)
      berry(path[2],new V(-10,-8,9),2.8,0xb06138)
    }
  }
  // A smaller pair partway down the extended fork fills out its shoulder.
  const node = new V(...stems[1][3]).lerp(new V(...stems[1][4]),.48)
  leaf(node,new V(.45,-1,.17),.68,18)
  leaf(node,new V(-.55,-1,-.23),.1,19)
  green.finish(g,'Cut sprigs and paired leaves',.54,T.DoubleSide)
  fruit.finish(g,'Glossy berry clusters',.22)
}

export function ornament(parent,x,y,z) {
  // The hitch sits on the rising cable between bulbs 37 and 38.
  const g = group(parent,'Hanging greenery',x+.046,1.873,z+.0007)
  const h = y+.0117-g.position.y
  pipe(g,'cotton',[[0,h-.004,-.003],[0,h,-.0044],[0,h+.0044,0],
    [0,h,.0044],[0,h-.004,.002],[0,h-.008,0]],.001,16,5).name='Cord loop'
  const bunch = group(g,'Bound sprigs',0,0,-.017)
  rod(g,'cotton',0,h-.0075,0,0,.003,bunch.position.z,.001,.001,6).name='Suspension thread'
  spray(bunch)
  const ribbon = group(bunch,'Ribbon facing the passage',0,0,0,.70)
  bow(ribbon,0,0,.017,.196).rotation.x = -.23
  return g
}
