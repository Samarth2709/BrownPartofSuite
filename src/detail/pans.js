import * as T from 'three'
import {group, mat, mesh, box, rod, uv} from '../kit.js'
import {turn, pi, tau} from '../common/forms.js'

const {sin, cos, atan, hypot} = Math
const satin = mat('steel',{color:0xd1cdc5,metalness:.81,roughness:.30})
const warm = mat('steel',{color:0xbcb09b,metalness:.78,roughness:.365})
const sole = mat('steel',{color:0x918778,metalness:.72,roughness:.49})
const edge = mat('chrome',{color:0xdcdad5,roughness:.196,metalness:.92})
const lining = mat('steel',{color:0xb9b8b2,roughness:.405})
const enamel = mat('blackMetal',{color:0x292a2b,metalness:.19,roughness:.36})
const nonstick = mat('blackMetal',{color:0x353433,metalness:.08,roughness:.48})
const graphite = mat('plastic',{color:0x282526,roughness:.37})
const red = mat('rubber',{color:0x922d29,roughness:.54})

// Each finish starts at a [radius, height, material] station. Follow the
// meridian across finish changes so the reflection crosses the seam smoothly.
// The pole rows use triangle fans, leaving both faces of the base closed.
function spin(g, profile, sides) {
  const last = profile.length-1, stride = sides+1
  const perimeter = tau*Math.max(...profile.map(p=>p[0]))
  let v = 0, start = 0
  while (start < last) {
    const pos=[], normals=[], uv=[], index=[]
    let end = start+1
    while(end<last && (!profile[end][2] || profile[end][2]===profile[start][2])) end++
    for(let j=start;j<=end;j++){
      const [r,h] = profile[j]
      const [a,b] = profile[Math.max(0,j-1)]
      const [c,d] = profile[Math.min(last,j+1)]
      const length = hypot(c-a,d-b)
      if(j>start) v += hypot(r-a,h-b)
      for(let i=0;i<=sides;i++){
        const angle = tau*(i%sides)/sides, x=sin(angle), z=cos(angle)
        pos.push(r*x,h,r*z)
        normals.push(x*(d-b)/length,(a-c)/length,z*(d-b)/length)
        uv.push(perimeter*i/sides,v)
        if(i===sides || j===end) continue
        const k = (j-start)*stride+i
        if(r) index.push(k,k+1,k+stride)
        if(c) index.push(k+stride,k+1,k+stride+1)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(index)
    mesh(g,profile[start][2],geo)
    start = end
  }
}

// Rolled pouring lip, heat-darkened impact plate and a separate cooking face.
// The two points spanning the long wall also locate the handle saddle.
function vessel(g,r,h,finish,frying) {
  const foot = frying ? r*.72 : r-.012
  const heel = frying ? [r-.007,.021] : [r-.002,.014]
  const rolled = frying ? .002 : .0034
  const shoulder = [r,h-.004,frying ? finish : edge]
  spin(g,[
    [0,0,sole],[foot,0],[foot+.0016,.0008],[foot+.002,.003],
    [frying ? r*.83 : r-.007,.004,finish],[frying ? r*.88 : r-.004,.008],heel,
    shoulder,[r+rolled-.0006,h-.0033],[r+rolled,h-.0018,edge],[r+.0016,h-.0003],
    [r-.0004,h],[r-.002,h-.0018,frying ? nonstick : lining],
    [heel[0]-.003,heel[1]+.001],[frying ? r*.85 : r-.008,.010],
    [foot,.007],[0,.007]
  ],frying ? 40 : 36)
  return {heel,shoulder}
}

// Moulded waist, flared round end and an actual through-slot. The thinner
// all-metal grips have a longer opening and narrower edges.
function grip(p,finish,l,metal) {
  const w = metal ? .0105 : .012, h = metal ? .010 : .018
  const s = new T.Shape()
  s.moveTo(-w,-.003)
  s.quadraticCurveTo(-w,0,0,0)
  s.quadraticCurveTo(w,0,w,-.003)
  s.quadraticCurveTo(w+.001,-.015,w-.002,-.028)
  s.quadraticCurveTo(w-.003,-l*.45,w+.001,-l+.023)
  s.quadraticCurveTo(w+.003,-l,0,-l)
  s.quadraticCurveTo(-w-.003,-l,-w-.001,-l+.023)
  s.quadraticCurveTo(-w+.003,-l*.45,-w+.002,-.028)
  s.quadraticCurveTo(-w-.001,-.015,-w,-.003)
  const eye = new T.Path()
  eye.absellipse(0,-l+.021,.0067,metal ? .013 : .009,0,tau,true)
  s.holes.push(eye)
  const bevel = metal ? .0018 : .0032
  const geo = new T.ExtrudeGeometry(s,{
    depth:h-2*bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:3
  })
  geo.translate(0,0,bevel-h/2).rotateX(-pi/2)
  uv(geo)
  // The grain on the stamped strip runs down the handle.
  if(metal) {
    const tex = geo.attributes.uv
    for(let i=0;i<tex.count;i++) tex.setXY(i,tex.getY(i),-tex.getX(i))
  }
  mesh(p,finish,geo)
}

function handle(g,wall,at,length,rake,finish,fork=false) {
  const {heel:[a,b],shoulder:[c,d]} = wall
  const slope = (c-a)/(d-b), r = a+(at-b)*slope
  const pad = group(g,'Riveted saddle',0,at,r)
  pad.rotation.x = atan(slope)
  // Bend the contact plate around the vessel. Clone the shared fillet first.
  const plate = box(pad,satin,0,0,.0019,.044,.019,.006,.0025,2)
  plate.geometry = plate.geometry.clone()
  const {position,normal} = plate.geometry.attributes
  for(let i=0;i<position.count;i++) {
    const theta = position.getX(i)/r, z = r+position.getZ(i)
    const nx=normal.getX(i), nz=normal.getZ(i)
    position.setXYZ(i,z*sin(theta),position.getY(i),z*cos(theta)-r)
    normal.setXYZ(i,nx*cos(theta)+nz*sin(theta),normal.getY(i),nz*cos(theta)-nx*sin(theta))
  }
  for(const side of [-1,1]) {
    const x = side*.015, z = -.5*x*x/r
    rod(pad,edge,x,-.002,z-.005,x,.001,z+.0065,.0044,.0035,10)
  }
  const metal = finish===satin
  const arm = group(g,'Raised handle',0,at,r)
  arm.rotation.x = -rake
  const neck = fork ? .056 : .035
  if(fork){
    for(const side of [-1,1]) {
      rod(arm,satin,side*.012,0,.002,side*.005,0,neck+.006,.0048,.0036,10)
    }
  } else {
    const tang = turn(arm,satin,0,0,.001,[
      [.015,0],[.013,.006],[.0085,.017],[.010,neck-.002],[.008,neck+.003]
    ],12)
    tang.rotation.x = pi/2
    tang.scale.z = .52
  }
  if(!metal){
    const band = turn(arm,edge,0,0,neck-.009,[
      [.0065,0],[.009,.0002],[.012,.001],[.0127,.007],[.012,.010],[.009,.011]
    ],12)
    band.rotation.x = pi/2
    band.scale.z = .66
  }
  grip(group(arm,'Slotted grip',0,0,neck),finish,length-neck,metal)
}

export function cookware(g,mid,hi) {
  const pan = group(g,'Wide sauté pan',.131,mid,0,.78)
  handle(pan,vessel(pan,.126,.049,warm,true),.030,.174,.135,satin)

  // The smaller pan fits inside the flat portion of the sauté pan.
  const nested = group(g,'Nested saucepan',.125,mid+.007,-.004,.565)
  handle(nested,vessel(nested,.094,.097,warm,false),.071,.164,.156,graphite)

  const small = group(g,'Red-handled saucepan',.370,mid,.014,-.97)
  const rim = .088
  handle(small,vessel(small,.080,rim,satin,false),.052,.156,.105,red)

  // The broad, flat induction plate bridges the smaller pot's rim off-centre.
  const deep = group(g,'Deep stainless saucepan',.324,mid+rim,.010,-.355)
  handle(deep,vessel(deep,.100,.132,satin,false),.044,.150,.113,graphite)

  const top = group(g,'Anodised frying pan',.585,hi,.003,-1.075)
  handle(top,vessel(top,.130,.050,enamel,true),.029,.196,.359,satin,true)
}
