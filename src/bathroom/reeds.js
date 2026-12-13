import * as T from 'three'
import { group, mat, mesh } from '../kit.js'
import { seeded, tau, turn } from '../common/forms.js'

const mm = .001
const { sin, cos, hypot } = Math

// Equal weight on the two tangents keeps the long glass wall from flattening
// the much smaller heel, shoulder and lip. Profiles are in millimetres.
function slope(rows,j) {
  const [r,h] = rows[j]
  const [a,b] = rows[Math.max(0,j-1)], [c,d] = rows[Math.min(rows.length-1,j+1)]
  const before = hypot(r-a,h-b) || 1, after = hypot(c-r,d-h) || 1
  return new T.Vector2((h-b)/before+(d-h)/after,(a-r)/before+(r-c)/after).normalize()
}

function vessel(p,name,material,rows,n) {
  const part = turn(p,material,0,0,0,rows.map(([r,h])=>[r*mm,h*mm]),n)
  part.name = name
  const color = [], normal = part.geometry.attributes.normal
  rows.forEach(([, ,tint,opacity],j)=>{
    const {x,y} = slope(rows,j), c = new T.Color(tint)
    for (let i=0; i<=n; i++) {
      const angle = tau*i/n
      normal.setXYZ(j*(n+1)+i,x*sin(angle),y,x*cos(angle))
      color.push(c.r,c.g,c.b)
      if (material.transparent) color.push(opacity)
    }
  })
  part.geometry.setAttribute('color',new T.Float32BufferAttribute(color,material.transparent ? 4 : 3))
}

function bottle(p) {
  // The dense amber pool and foot give the jar a shadow and contact on the
  // shelf. The last three rings turn the oil surface up at the glass.
  const oil = mat(0xffffff,{vertexColors:true,roughness:.14,userData:{bakeColor:0x92744d}})
  vessel(p,'Amber oil · meniscus and heavy foot',oil,[
    [29,.65,0x664632],[31,0,0x4e3524],[33,.34,0x765031],
    [34.9,2.3,0x976f45],[35.4,4.8,0xb89869],[35.65,6,0x795432],
    [35.8,7.8,0x63452c],[35.9,18.7,0x9e7b52],[35.9,20.2,0x6c5037],
    [35.5,20.6,0xd6b488],[34,19.8,0xb18e60],[.2,19.8,0xb69466]
  ],28)

  // Single transparent draw. The inward-facing wall precedes the near
  // surface so the reeds remain visible through the smoky shoulders.
  const glass = mat('glass',{vertexColors:true,color:0xffffff,opacity:1,roughness:.09})
  vessel(p,'Smoke amber glass · rolled shoulder',glass,[
    [9,56,0x756042,.5],[10,51,0x9e8059,.34],[15,48,0xc3ad83,.22],
    [28,44,0xb1a084,.18],[33,41,0xa39070,.23],[35.6,37,0x806e52,.26],
    [36.2,32,0x81765a,.15],[36.2,6,0x866848,.21],[35.2,2,0x5a432d,.4],
    [33.3,.5,0x5b452e,.56],[35.2,.7,0x6f533f,.6],[37.6,2.4,0xaf946a,.38],
    [38.8,5,0xd5bf94,.31],[39,8,0x856f4f,.45],[39,33,0x9b8966,.25],
    [38.5,37,0xb5a280,.27],[37,40,0xceba94,.24],[34.5,42.6,0xcab89a,.21],
    [31.5,44.3,0xa7926c,.3],[26,46.3,0xb7a279,.21],[15.5,49.8,0xc6ad88,.3],
    [13.2,51.5,0xa6885a,.46],[12.6,53.4,0x775539,.46],[12.6,56,0x695539,.52]
  ],32)

  const collar = mat(0xffffff,{vertexColors:true,roughness:.265,metalness:.69,userData:{bakeColor:0xa89981}})
  vessel(p,'Satin champagne ferrule',collar,[
    [12.3,54,0x483d31],[14.1,54,0x75664f],[14.6,54.7,0xd1be9c],
    [14.6,55.7,0xc5b495],[14.15,56,0x806d55],[14.3,56.5,0xbda98e],
    [14.3,69,0xcabda6],[14,69.7,0xeee3ce],[13.3,70,0xe1d5bb],
    [9.8,70,0xc2b399],[9.1,69.3,0x95836c],[9,67.8,0x5f5142],[9,54,0x423326]
  ],22)
}

// One indexed mesh for the cut rattan, fine side shoots and dried heads.
function bouquet(p) {
  const pos = [], normal = [], uv = [], color = [], index = []
  const point = (x,y,z)=>new T.Vector3(x,y,z)
  function shoot(start,end,rows,n) {
    const axis = end.clone().sub(start), length = axis.length()
    axis.normalize()
    const u = point(0,0,1).cross(axis).normalize(), v = axis.clone().cross(u)
    const profile = rows.map(([radius,t])=>[radius,t*length])
    const width = tau*Math.max(...rows.map(row=>row[0]))
    let distance = 0
    rows.forEach(([radius,t,tint],j)=>{
      if (j) distance += hypot(radius-profile[j-1][0],t*length-profile[j-1][1])
      const center = start.clone().lerp(end,t), c = new T.Color(tint)
      const s = slope(profile,j)
      for (let i=0; i<=n; i++) {
        const a = tau*i/n, k = pos.length/3, l = k+n+1
        const out = u.clone().multiplyScalar(cos(a)).addScaledVector(v,sin(a))
        pos.push(...center.clone().addScaledVector(out,radius).multiplyScalar(mm).toArray())
        normal.push(...out.multiplyScalar(s.x).addScaledVector(axis,s.y).toArray())
        uv.push(i/n*width*mm,distance*mm)
        const grain = 1+.115*cos(3*a+j*.18)
        color.push(c.r*grain,c.g*grain,c.b*grain)
        if (i<n && j+1<rows.length) index.push(k,k+1,l, l,k+1,l+1)
      }
    })
  }

  // Offset the shafts tangentially at the throat so they pass one another
  // inside the neck and splay in the opposite direction below the collar.
  for (const [x,y,z,r,tint] of [
    [-33,183,-14,1.6,0x352925],[24,188,-10,1.55,0x2b2421],
    [35,178,14,1.65,0x3b3029],[-30,164,22,1.45,0x45342b]
  ]) {
    const k = 5.5/hypot(x,z), throat = point(-z*k,60,x*k), tip = point(x,y,z)
    const root = throat.lerp(tip,(13-60)/(y-60))
    shoot(root,tip,[
      [r,0,0x594431],[r,.28,0x35291f],[r,.39,tint],[r*.97,.998,tint],
      [r*.85,1,0x725443],[.08,1,0xa4855e]
    ],8)
  }

  const twig = (a,b,r)=>shoot(a,b,[[r,0,0x806040],[r*.58,1,0xb58a52]],5)
  const base = point(0,71,0), crown = point(-16,135,-7)
  twig(point(0,14,0),base,.94)
  twig(base,crown,.76)
  // Keep the little tufts between the dark shafts on the left of the fan.
  const branches = [
    [-3,121,-6],[-25,124,2],[-11,126,-24],[-8,132,5],[-29,132,-4],
    [-3,135,-15],[-20,142,8],[-19,146,-22],[1,149,0]
  ]
  for (const [i,tipPosition] of branches.entries()) {
    const random = seeded(206+i), end = point(...tipPosition)
    const start = base.clone().lerp(crown,.39+i*.07)
    twig(start,end,.52)
    for (let j=0; j<4; j++) {
      const b = (i+j)*2.4, w = 2.2+random()*1.8
      const bud = start.clone().lerp(end,1-j*.135)
      const tip = bud.clone().add(point(5*cos(b),4+random()*6,5*sin(b)))
      shoot(bud,tip,[[.35,0,0x906337],[w,.52,0xc69658],[w*.75,.85,0xe0bd83],[.12,1,0xf0d39b]],5)
    }
  }
  const g = new T.BufferGeometry()
  for (const [key,data,size] of [['position',pos,3],['normal',normal,3],['uv',uv,2],['color',color,3]])
    g.setAttribute(key,new T.Float32BufferAttribute(data,size))
  g.setIndex(index)
  const fibre = mat(0xffffff,{vertexColors:true,roughness:.79,userData:{bakeColor:0x765938}})
  mesh(p,fibre,g).name = 'Dark rattan and dried sprig'
}

export function reeds(parent) {
  const p = group(parent,'WC · reed diffuser',8.817,.728,-.19)
  bottle(p)
  bouquet(p)
  return p
}
