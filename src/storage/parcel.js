import * as T from 'three'
import { box, group, mat, mesh } from '../kit.js'
import { sheet, tau } from '../common/forms.js'

const { sin, cos, PI, hypot } = Math
const height = .094, board = .0042, end = .351, front = .261

// Accumulated distance keeps the paper and film grain continuous over folds.
function arcLengths(path) {
  const distance = [0]
  for (let j=1;j<path.length;j++)
    distance.push(distance[j-1]+hypot(path[j][0]-path[j-1][0],path[j][1]-path[j-1][1]))
  return distance
}

// Two sheets of corrugated board overhang the shallow carton. Only the
// unsupported ends curl, leaving the underside flat against the cabinet.
function curl(x,z,top) {
  const t = Math.max(0,(x-.224)/(front-.224))
  return t*(top ? .0016*sin(15*z)+.00065*cos(27*z) : .0025+.001*cos(17*z))
}

function cover(p,top) {
  const stock = mat('cardboard',{color:top ? 0xc4996b : 0xb99168,vertexColors:true})
  const cut = mat('cardboard',{color:0x89613e})
  // Trace the liner, rolled edge and darker exposed flute in cross section.
  const side = [[-.25,.0006,.6],[-.2495,0,1.06],[-.244,0,1],[.224,0,1],
    [.244,0,1],[front-.0006,0,1.08],[front,.00045,1.1],[front,.00082,.52]]
  const path = [...side,...side.slice().reverse().map(([x,h,c])=>[x,board-h,c]),side[0]]
  const distance = arcLengths(path)
  function point(u,j) {
    const [x,h] = path[j], z = (top ? 1 : -1)*(2*u-1)*end
    return [x,(top ? height-h : h)+curl(x,z,top),z]
  }
  const tones = []
  const face = sheet(p,stock,14,path.length-1,(u,v,i,j)=>{
    const c = path[j][2]
    tones.push(c,c,c)
    return [...point(u,j),2*end*u,distance[j]]
  })
  face.geometry.setAttribute('color',new T.Float32BufferAttribute(tones,3))
  for (const edge of [0,1]) {
    sheet(p,cut,side.length-2,1,(u,v,i,j)=>{
      const k = j===edge ? i : path.length-2-i
      return [...point(edge,k),side[i][0],board*v]
    })
  }
}

// Glossy packing tape bridges the recess between the two projecting lips.
// The edges have small scissor nicks and the film puckers as it changes plane.
function strap(p,z0,width,skew) {
  const tape = mat('vinyl',{color:0xb58959,metalness:0,roughness:.245})
  const path = [
    [.242,-.00034],[front-.00065,-.00037],[front+.00038,.00041],
    [front+.00043,.0037],[front-.00065,.00464],[.254,.0054],
    [.239,.012],[.228,.020],[.2246,.027],[.2245,.057],
    [.226,.070],[.234,.080],[.249,.087],[.255,.089],
    [front-.00065,height-.0047],[front+.00043,height-.0037],
    [front+.00038,height-.00041],[front-.00065,height+.00039],
    [.244,height+.00041],[.224,height+.00036],[.143,height+.00036]
  ]
  const distances = arcLengths(path)
  sheet(p,tape,7,path.length-1,(u,v,i,j)=>{
    const [x,y] = path[j], z = z0+(.5-u)*width+skew*v
    const torn = j===0 || j===path.length-1
    const wrinkle = .00028*sin(3*i+.82*j+53*z0)+.00013*cos(7*i-.33*j)
    const dx = torn ? .0017*sin(4*i)+.003*u : j>=6 && j<13 ? wrinkle : 0
    const dy = curl(x+dx,z,y>height/2)+.00011*cos(3*i+.45*j)
    return [x+dx,y+dy,z,u*width,distances[j]]
  })
}

function flatPack(p) {
  const carton = group(p,'Taped kraft parcel',5.207,0,.247,.096)
  const kraft = mat('cardboard',{color:0xb38b62})
  box(carton,kraft,-.010,height/2,0,.468,height-2*board+.0004,.691,.0024,2)
  cover(carton,true)
  cover(carton,false)
  strap(carton,.253,.048,-.006)
  strap(carton,.014,.073,.003)
  strap(carton,-.249,.048,.008)

  // A folded end tab with a shallow compression crease and a short tape repair.
  const tab = mat('cardboard',{color:0xbe966b})
  function crease(x,y) {
    const t = (x-.181+.36*y)/.008
    return .3464+.0005*sin(55*x+18*y)+.0019*Math.exp(-t*t)
  }
  sheet(carton,tab,14,4,(u,v)=>{
    const x=.098+.123*u, y=board+.0007+v*(height-2*board-.0014)
    return [x,y,u===0 || u===1 ? .3452 : crease(x,y),x,y]
  })
  sheet(carton,mat('vinyl',{color:0xac8155,roughness:.32,metalness:0}),6,5,(u,v,i,j)=>{
    const x=.113+.047*u+.004*v, y=.011+v*.076+(j===0 ? .001*sin(4*i) : 0)
    return [x,y,crease(x,y)+.00078,x,y]
  })
}

// Only a curved navy crown, orange panel and narrow pale joint clear the
// shelf in the two views. Continue those panels around a round underside.
function dome(p) {
  const radius = .111, panels = 8, rows = 18
  const navy = new T.Color(0x233454), orange = new T.Color(0xed9138)
  const ivory = new T.Color(0xf4e8d4), joint = new T.Color(0x8e7964)
  const casing = mat('rubber',{color:0xffffff,roughness:.62,vertexColors:true})
  const pitch = tau/panels
  // Angular offset, seam depth in metres and slope of the pressed lip.
  const profile = [[0,.0012,0],[.009,.00056,.36],[.027,.00018,.18],[.029,0,0],
    [.21,0,0],[pitch/2,0,0],[pitch-.21,0,0],[pitch-.029,0,0],
    [pitch-.027,.00018,-.18],[pitch-.009,.00056,-.36]]
  const cols = panels*profile.length, g = new T.SphereGeometry(1,cols,rows)
  const {position,normal,uv} = g.attributes, colors = []
  const x = new T.Vector3(-.21,.9,.41).normalize()
  const z = new T.Vector3(.7,-.67,.14).projectOnPlane(x).normalize()
  const y = new T.Vector3().crossVectors(z,x)
  const dir = new T.Vector3()
  let floor = Infinity
  for (let j=0;j<=rows;j++) for (let i=0;i<=cols;i++) {
    const k = j*(cols+1)+i, panel = Math.floor(i/profile.length)
    const a = i%profile.length, [offset,depth,slope] = profile[a]
    const lon = panel*pitch+offset, lat = PI*(.5-j/rows)
    const pole = j===0 || j===rows
    const r = radius-(pole ? .0012 : depth)
    dir.copy(y).multiplyScalar(sin(lat)).addScaledVector(x,cos(lat)*sin(lon))
      .addScaledVector(z,cos(lat)*cos(lon))
    position.setXYZ(k,r*dir.x,r*dir.y,r*dir.z)
    if (!pole && slope) dir.addScaledVector(x,-slope*cos(lon)).addScaledVector(z,slope*sin(lon)).normalize()
    normal.setXYZ(k,dir.x,dir.y,dir.z)
    uv.setXY(k,radius*lon,radius*lat)
    const edge = a<=2 || a>=8
    const tint = pole || !a ? joint : edge ? ivory : panel%2 ? orange : navy
    colors.push(tint.r,tint.g,tint.b)
    floor=Math.min(floor,position.getY(k))
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const ball = mesh(p,casing,g,5.086,-floor,.9)
  ball.name = 'Navy and orange panelled dome'
}

export function parcel(parent) {
  const p = group(parent,'Top of storage cubbies',0,4.840,0)
  flatPack(p)
  dome(p)
  return p
}
