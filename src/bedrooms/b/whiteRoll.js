import {
  DataTexture, Float32BufferAttribute, LinearFilter, LinearMipmapLinearFilter,
  RepeatWrapping, Shape, ShapeGeometry, Vector2
} from 'three'
import { group, mat, mesh, rod } from '../../kit.js'
import { sheet, tau, turn } from '../../common/forms.js'

const { cos, sin, hypot } = Math
const sides = 44, height = .263, radius = .071, bore = .0217
const coreX = .005, coreZ = .003

// A small seamless relief tile for the compressed dots between quilted lozenges.
// Keep the fibre albedo and roughness of the room's uncoated paper stock.
let stock
function embossed() {
  if (stock) return stock
  const n = 128, pixels = new Uint8Array(n*n*4)
  function relief(x,y) {
    const a = (x+y)*tau/n, b = (x-y)*tau/n
    const puff = (1-cos(a))*(1-cos(b))
    const dots = (1+cos(6*a))*(1+cos(6*b))
    return .23*puff - .041*dots
  }
  for (let y=0; y<n; y++) for (let x=0; x<n; x++) {
    const u = relief(x-1,y)-relief(x+1,y), v = relief(x,y-1)-relief(x,y+1)
    const s = 127/hypot(u,v,1)
    pixels.set([128+s*u,128+s*v,128+s,255],4*(x+y*n))
  }
  const normalMap = new DataTexture(pixels,n,n)
  normalMap.name = 'Paper towel embossing'
  normalMap.wrapS = normalMap.wrapT = RepeatWrapping
  normalMap.repeat.setScalar(20/(tau*radius))
  normalMap.generateMipmaps = true
  normalMap.magFilter = LinearFilter
  normalMap.minFilter = LinearMipmapLinearFilter
  normalMap.anisotropy = 4
  normalMap.needsUpdate = true
  stock = mat('paper',{color:0xf8f7f1,roughness:.97,normalMap,normalScale:new Vector2(1,1)})
  return stock
}

function woundPaper(p) {
  // The core sits a little off centre towards the glass. The squeezed
  // outer wraps ease into the circular tube on both exposed cut faces.
  function point(a,r,y) {
    const t = (r-bore)/(radius-bore)
    const q = r+t*(.00083*sin(3*a+.7)+.00042*cos(5*a)+.00023*sin(9*a))
    const deckle = .00035*sin(4*a)+.00024*cos(7*a)+.00013*sin(15*a)
    return [q*sin(a)+(1-t)*coreX,y+t*y/height*deckle,q*cos(a)+(1-t)*coreZ]
  }
  sheet(p,embossed(),sides,4,(u,v)=>{
    const y = .0015+v*(height-.003)
    return [...point(u*tau,radius,y),u*tau*radius,y]
  },1,1,true).name = 'Quilted outer wrap'

  const cut = mat('paper',{color:0xf6f5ef,roughness:.95,vertexColors:true})
  function edge(name,profile) {
    const colors = []
    const rim = sheet(p,cut,sides,profile.length-1,(u,v,i,j)=>{
      const [r,y,k] = profile[j], [x,h,z] = point(tau*u,r,y)
      colors.push(k,k,k)
      return [x,h,z,x,-z]
    },1,1,true)
    rim.geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
    rim.name = name
  }
  edge('Lower cut edge',[[bore,.0004,.92],[.069,0,.97],[.0706,.0004,.99],[radius,.0015,1]])
  edge('Stepped paper layers',[
    [radius,height-.0015,1],[.0707,height-.0004,1],[.0697,height,1],
    [.0663,height-.00035,.91],[.0655,height,.99],[.059,height-.0001,1],
    [.0576,height-.00054,.90],[.0569,height,1],[.0462,height-.00012,.98],
    [.0453,height-.0004,.92],[.0447,height,1],[.034,height-.00032,.93],
    [.0329,height,1],[.023,height-.00011,.97],[bore,height-.0005,.89]
  ])
  turn(p,mat('cardboard',{color:0xad896b,roughness:.93}),coreX,0,coreZ,[
    [bore,height-.0005],[.0213,height-.00035],[.0201,height-.00045],
    [.0199,height-.001],[.0199,.0006],[.0202,.00023],[bore,.0004]
  ],sides).name = 'Open kraft paper core'
}

// Plan of the sheet in mm, from the last bonded turn out to the torn edge.
// The foot turns back on itself. The top opens farther towards the books.
const curl = [
  [-68,-16],[-70,-9],[-71.6,0],[-71.8,11],[-70.1,23],[-67.4,36],
  [-65,48],[-65,59],[-68,70],[-74,80],[-82,89],[-91,97],
  [-99,106],[-103,116],[-103,125],[-99,133],[-93,139]
]

function looseSheet(p) {
  const n = curl.length-1, rows = 38
  let run = 0
  const path = curl.map(([x,z],i)=>{
    const [a,b] = curl[Math.max(0,i-1)]
    const [c,d] = curl[Math.min(n,i+1)], len = hypot(d-b,c-a)
    run += hypot(x-a,z-b)
    return {x,z,s:run*.001,nx:(b-d)/len,nz:(c-a)/len}
  })
  function point(i,j,side) {
    const {x,z,nx,nz} = path[i], u = i/n, v = j/rows, tip = u**4
    const rip = i===n ? .87*sin(j*2.7)+.42*cos(j*1.57)-.34*sin(j*4) : 0
    const bow = u*u*(1.6*sin(7*v+3*u)+.49*sin(16*v+5*u))
    const px = x+bow+tip*(7*v+4*v*v+rip)
    const py = (.0009+.0008*sin(u*8.6))*(1-v) +
      v*(height-.0012+.0007*sin(8*u)+.002*tip)
    const pz = z+u**3*(15*v+1.2*sin(5*v))+.35*rip
    return [(px+side*.24*nx)*.001,py,(pz+side*.24*nz)*.001]
  }
  for (const side of [1,-1]) {
    sheet(p,embossed(),n,rows,(u,v,i,j)=>{
      const k = side>0 ? i : n-i
      return [...point(k,j,side),path[k].s,v*height]
    }).name = side>0 ? 'Unrolled towel face' : 'Inside the curl'
  }
  const edge = mat('paper',{color:0xf9f8f3,roughness:.98})
  sheet(p,edge,1,rows,(u,v,i,j)=>point(n,j,1-2*i),.00048,height).name = 'Ragged perforation'
  for (const j of [0,rows]) {
    sheet(p,edge,n,1,(u,v,i,k)=>point(j ? i : n-i,j,1-2*k),path[n].s,.00048)
      .name = j ? 'Upper paper edge' : 'Lower paper edge'
  }
}

function bentKey(p) {
  const steel = mat('steel',{color:0xb6b5af,roughness:.31,flatShading:true})
  const bend = [[-.017,0,0]]
  for (let i=0; i<=5; i++) {
    const a = i*tau/20
    bend.push([-.003+.003*sin(a),.003-.003*cos(a),a])
  }
  bend.push([0,.045,tau/4])
  const r = .00155, h = r*cos(tau/12)
  sheet(p,steel,6,bend.length-1,(u,v,i,j)=>{
    const [x,z,a] = bend[j], y = r*sin(u*tau), w = r*cos(u*tau)
    return [x-w*sin(a),h-y,z+w*cos(a)]
  },6*r,.064,true).name = 'Bent steel shank'
  const hex = new Shape(Array.from({length:6},(_,i)=>new Vector2(r*cos(i*tau/6),r*sin(i*tau/6))))
  for (const [x,z,a] of [bend[0],bend.at(-1)]) {
    const cap = mesh(p,steel,new ShapeGeometry(hex),x,h,z)
    cap.rotation.y = a-tau/4
    cap.name = 'Hex end'
  }
}

function darkTool(p) {
  // A long smoke-grey inset with a raised black lip, a springy arched strip
  // over one side and a small exposed pivot at the narrow end.
  const rim = mat('plastic',{color:0x48494e,roughness:.54,vertexColors:true})
  const sections = [[-78,1],[-76,8],[-70,15],[-56,22],[-36,26],[-16,28],
    [9,29],[34,28],[52,25],[66,20],[74,13],[77,7],[78,1]]
  const cross = [[0,7,1.1],[-.82,7,1],[-.91,8,.44],[-.93,10,.28],
    [-.99,10,.36],[-1,8,.21],[-.95,2,.19],[-.82,0,.2],
    [.82,0,.2],[.95,2,.19],[1,8,.25],[.99,10,.38],[.93,10,.28],
    [.91,8,.44],[.82,7,1]]
  const colors = []
  const base = sheet(p,rim,cross.length,sections.length-1,(u,v,i,j)=>{
    const [z,w] = sections[j], [x,y,k] = cross[i%cross.length]
    colors.push(k,k,k)
    return [x*w*.001,y*.001,z*.001,x*w*.001,z*.001]
  },1,1,true)
  base.geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  base.name = 'Tapered graphite body with raised rim'
  const rubber = mat('rubber',{color:0x29292e,roughness:.59})
  for (const [z,w] of [sections[0],sections.at(-1)]) {
    const outline = new Shape(cross.map(([x,y])=>new Vector2(x*w*.001,y*.001)))
    const cap = mesh(p,rubber,new ShapeGeometry(outline),0,0,z*.001)
    if (z<0) cap.rotation.y = Math.PI
    cap.name = 'End of graphite shell'
  }
  const band = [[0,5,-75,1],[2,12,-73,3],[5,19,-68],[10,24,-59],[18,28,-45],
    [27,30,-27],[33,30,-5],[35,29,16],[33,25,37],[27,19,55],[18,11,65,3],[13,5,69,1]]
  sheet(p,rubber,8,band.length-1,(u,v,i,j)=>{
    const [x,y,z,h=5.2] = band[j]
    const a = u*tau
    return [(x-1.8*sin(a))*.001,(y+h*cos(a))*.001,z*.001]
  },.024,.163,true).name = 'Curved black clip'
  rod(p,'blackMetal',-.006,.010,-.074,.008,.010,-.074,.004,.004,12).name = 'Clip hinge'
  rod(p,'steel',-.0064,.010,-.074,-.006,.010,-.074,.00155,.0017,10).name = 'Pivot pin'
}

export function whiteRoll(p) {
  const sill = group(p,'B windowsill paper and tools',4.916,1.010,.957)
  const roll = group(sill,'White paper towel roll',.002,0,.018)
  woundPaper(roll)
  looseSheet(roll)
  bentKey(group(sill,'Small steel hex key',-.064,0,.162))
  darkTool(group(sill,'Dark folding clip',.007,0,-.189,.57))
  return sill
}
