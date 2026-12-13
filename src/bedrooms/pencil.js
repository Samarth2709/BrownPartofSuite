import { BufferGeometry, Float32BufferAttribute } from 'three'
import { group, mat, mesh, uv } from '../kit.js'
import { sheet, tau } from '../common/forms.js'

// Millimetres along +Z, measured from the eraser lip of the ferrule.
const mm = .001, sides = 30, flat = 3.5
const face = i => (Math.floor(i/5) + .5)*tau/6
const ring = (r,z,tilt=0) => Array.from({length:sides},(_,i)=>{
  const a = (i+.5)*tau/sides, x = r*Math.cos(a)
  return [x,r*Math.sin(a),z+tilt*x]
})

function wrap(p,name,finish,rows) {
  const part = sheet(p,finish,sides,rows.length-1,(u,v,i,j)=>{
    const [x,y,z] = rows[j][i%sides]
    return [x*mm,y*mm,z*mm,u*tau*flat*mm,z*mm]
  },1,1,true)
  part.name = name
  return part.geometry
}

function end(p,finish,edge,back) {
  const g = new BufferGeometry(), indices = []
  const points = [[0,0,(edge[0][2]+edge[sides/2][2])*.5],...edge]
  for (let i=1;i<=sides;i++) {
    const next = i%sides+1
    if (back) indices.push(0,next,i)
    else indices.push(0,i,next)
  }
  g.setAttribute('position',new Float32BufferAttribute(points.flat().map(v=>v*mm),3))
  g.setIndex(indices)
  mesh(p,finish,uv(g)).name = back ? 'Rubbed eraser face' : 'Graphite contact flat'
}

function stock(p,yellow) {
  const tip = yellow ? 164 : 142, blunt = yellow ? .14 : .34
  const cut = r => tip-4.55*(r-blunt)
  // The cutter meets the corners before the flats. Keep the two vertices
  // either side of each narrow bevel on their respective lacquer planes.
  function hex(z) {
    return Array.from({length:sides},(_,i)=>{
      const angle = face(i), offset = [ -28,-14,0,14,28 ][i%5]*tau/360
      const r = flat/Math.cos(offset)
      return [r*Math.cos(angle+offset),r*Math.sin(angle+offset),z ?? cut(r)]
    })
  }
  const shoulder = hex(), core = ring(1.02,cut(1.02))
  const paint = mat(yellow ? 0xe2ac36 : 0x405d52,{roughness:yellow ? .35 : .43})
  const body = wrap(p,'Hexagonal lacquered barrel',paint,[ring(3.34,11.6),hex(13),shoulder])
  const normal = body.attributes.normal
  for (let i=sides+1;i<normal.count;i++) {
    const a = face(i%(sides+1))
    normal.setXYZ(i,Math.cos(a),Math.sin(a),0)
  }

  // A little longitudinal variation in the exposed cedar, carried through
  // the same opaque batch as the lacquer, metal and rubber.
  const cedar = mat(0xe2bd91,{roughness:.74,vertexColors:true})
  const wood = wrap(p,'Sharpened cedar',cedar,[shoulder,core])
  const colors = []
  for (let i=0;i<wood.attributes.position.count;i++) {
    const a = (i%(sides+1))*tau/sides
    const grain = .085*Math.cos(7*a)+.045*Math.sin(11*a)
    colors.push(1+grain*.65,1+grain,1+grain*1.35)
  }
  wood.setAttribute('color',new Float32BufferAttribute(colors,3))
  const graphite = mat('black',{color:0x3c3b3e,roughness:.36,metalness:.23})
  const point = ring(blunt,tip,yellow ? .08 : -.27)
  wrap(p,'HB graphite',graphite,[core,point])
  end(p,graphite,point,false)
}

function ferrule(p,yellow) {
  const nickel = mat('chrome',{color:0xcac8c0,roughness:.32,metalness:.86})
  wrap(p,'Crimped nickel ferrule',nickel,[
    ring(3.05,0),ring(flat,.32),ring(3.32,.68),ring(3.47,1.04),
    ring(3.47,10.6),ring(3.32,10.94),ring(flat,11.3),ring(3.34,11.6)
  ])
  const length = yellow ? 5.8 : 3.7, tilt = yellow ? .13 : -.31
  const worn = ring(yellow ? 2.38 : 2.08,-length,tilt)
  const rubber = mat(0xc98379,{roughness:.84})
  wrap(p,'Used eraser',rubber,[worn,ring(2.96,.68-length,tilt),ring(3.05,0)])
  end(p,mat(yellow ? 0xb88078 : 0xa17b75,{roughness:.92}),worn,true)
}

export function pencil(parent,id) {
  if (id !== 'A' && id !== 'E') return
  const yellow = id === 'A'
  const p = group(parent,'Wooden HB pencil · '+id,yellow ? 3.351 : 3.421,
    .748+flat*mm,yellow ? .318 : .274,yellow ? .31 : -.43)
  stock(p,yellow)
  ferrule(p,yellow)
  return p
}
