import { DataTexture, DoubleSide, Float32BufferAttribute, LinearFilter,
  LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace } from 'three'
import { group, mat } from '../kit.js'
import { sheet, pi } from '../common/forms.js'

const { abs, cos, exp, min, sin } = Math
const bell = t => exp(-t*t)
const mm = .001

// A single repeat covers one face and one end gusset. The print and the
// vinyl normal map share metric coordinates, including inside the pleats.
let laminate
function printedFilm() {
  if (laminate) return laminate
  const n = 384, pixels = new Uint8Array(n*n*4)
  const foam = [[-62,93,10],[-51,107,4],[-70,112,2],[47,81,14],[30,70,5],
    [63,98,6],[97,110,4],[111,131,7],[143,93,4],[152,78,2],[41,177,4]]
  function dot(i,j,ink) {
    const k = 4*(j*n+i)
    pixels[k] = ink>>16
    pixels[k+1] = ink>>8
    pixels[k+2] = ink
    pixels[k+3] = 255
  }
  const scale = n/256
  for (let i=0; i<n; i++) {
    const x = (i+.5)/scale-92, dx = x-126
    const wave = 23+17*cos((x-137)*pi/128)+10*sin((x-105)*pi/64)
    const crest = 112+24*sin((x+6)*pi/128), curl = sin(x*.078)
    for (let j=0; j<n; j++) {
      const y = (j+.5)/scale, dy = y-192
      let ink = y<wave+13 ? 0x8fe3dc : y<wave+19 ? 0xdef4ee : 0x11acc0
      if (y>wave+19 && y<crest) ink = 0x078eb1
      if (y<wave) ink = y<wave-5 ? 0xffd932 : 0xffed73
      if (y>216) ink = y<220 ? 0x098aa6 : y<236 ? 0xd9f3ed : 0x15aec3
      if (y>237 && abs(dx)<18) ink = 0xffde49
      // A white droplet on the narrow panel and a pair of curling waves.
      if (dx*dx+dy*dy<167 || (dy<0 && abs(dx)<13+.47*dy)) ink = 0xf3faf2
      if (abs(dx+1)<3 && abs(dy+1)<8) ink = 0x208da4
      const r = Math.sqrt((x+6)**2+(y-149+.15*x)**2)
      if (r<52) ink = r>49 ? 0xb7f1e8 : r>44 ? 0xf1faf0 : 0x087fa3
      if (r<42 && abs(y-149-7*curl)<6) ink = 0xecfaf1
      if (r<39 && abs(y-133-6*curl)<3) ink = 0x82dbd9
      dot(i,j,ink)
    }
  }
  for (const [x,y,r] of foam) {
    const u = (x+92)*scale-.5, v = y*scale-.5, a = r*scale
    for (let i=Math.ceil(u-a); i<=u+a; i++) for (let j=Math.ceil(v-a); j<=v+a; j++) {
      const d = (i-u)**2+(j-v)**2
      if (d<a*a) dot(i,j,d>(a-1.3*scale)**2 ? 0xf5f8ea : 0x68cfd6)
    }
  }
  const print = new DataTexture(pixels,n,n)
  print.name = 'Turquoise refill film'
  print.wrapS = RepeatWrapping
  print.repeat.set(1/.256,1/.256)
  print.colorSpace = SRGBColorSpace
  print.generateMipmaps = true
  print.minFilter = LinearMipmapLinearFilter
  print.magFilter = LinearFilter
  print.anisotropy = 4
  print.needsUpdate = true
  laminate = mat('vinyl',{color:0xffffff,map:print,roughness:.37,metalness:0,vertexColors:true})
  laminate.userData.bakeColor = 0x68b8bb
  return laminate
}

// Sweep a perimeter from the foot to the crown. Close each end by joining
// corresponding stations across its width so even a buckled seal stays shut.
function skin(parent,name,finish,rows,end,perimeter=512) {
  const n = rows[0].length, last = rows.length-1, tint = []
  const body = sheet(parent,finish,n,last,(u,v,i,j)=>{
    const [x,y,z,s,t,shade] = rows[j][i%n]
    tint.push(shade,shade,shade)
    return [x*mm,y*mm,z*mm,(i===n ? perimeter : s)*mm,t*mm]
  },1,1,true)
  body.name = name
  const g = body.geometry, index = Array.from(g.index.array)
  const pos = Array.from(g.attributes.position.array), uv = Array.from(g.attributes.uv.array)
  const normal = Array.from(g.attributes.normal.array)
  for (const j of [0,last]) {
    // Split the normals on the cut edges, and unfold the underside in XZ.
    const start = pos.length/3, up = j ? 1 : -1
    for (const [x,y,z,,t,shade] of rows[j]) {
      pos.push(x*mm,y*mm,z*mm)
      uv.push((x+92)*mm,(t-up*z)*mm)
      normal.push(0,up,0)
      tint.push(shade,shade,shade)
    }
    const at = i => start+(end+i+n)%n
    const tri = (a,b,c) => j ? index.push(a,b,c) : index.push(a,c,b)
    for (let i=0; i<n/2; i++) {
      if (i) tri(at(i),at(i+1),at(-i))
      if (i+1<n/2) tri(at(-i),at(i+1),at(-i-1))
    }
  }
  g.setIndex(index)
  g.setAttribute('position',new Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new Float32BufferAttribute(normal,3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setAttribute('color',new Float32BufferAttribute(tint,3))
}

// Elevation, breadth, fill depth, inward gusset fold (mm), tint. The base
// opens into a flat foot. Above the contents two narrow ridges trap the zip.
const fill = [
  [0,.90,.76,0,.84],[.012,.95,.92,2,.91],[.046,.97,1,3],
  [.101,.97,1.01,3],[.16,.97,1,4],[.23,.97,.99,4],[.31,.96,1,3],
  [.395,.965,1,3],[.49,.98,.99,4],[.588,.99,.98,4],[.67,1,.98,5],
  [.742,1,.96,7],[.797,1,.92,9],[.845,1.005,.78,10],
  [.89,1.02,.49,5.6],[.926,1.032,.115,.75],[.936,1.034,.058,.4,.79],
  [.943,1.034,.086,.3,1.09],[.952,1.035,.034,0,.92],
  [.988,1.037,.027,0],[1,1.037,.016,0,1.08]
]
const broad = [-1,-.94,-.83,-.69,-.48,-.25,0,.25,.48,.69,.83,.94]
const narrow = [1,.83,.52,.16,0,-.16,-.52,-.83]

function refill(parent,x,z,yaw,h,width,depth,phase) {
  const p = group(parent,'Standing refill',x,3.662,z,yaw)
  const rows = fill.map(([v,wx,wz,tuck,tone=1])=>{
    const row = [], a = width*.5*wx, b = depth*.5*wz
    const soft = min(1,v*12,wz*1.6)
    // The crimp twists as a unit. Both walls follow the same centreline.
    const centre = t => v*(3*sin(4*v+phase)+v*(4*sin(5*t+phase)+2*cos(11*t-v)))
    const lean = v*(6*cos(phase)+2*sin(6*v))
    for (const sign of [1,-1]) {
      function add(s,t,u,relief,inset,shade) {
        const px = s*(a-5*wz*t**8-1.6*t*t-inset)
        const pz = t*(b*(1-.14*s**8)+relief)
        const py = h*v+v*(2.9*sin(3*s+phase)+1.4*cos(7*s+phase)+s*2)
        row.push([px+lean,py,pz+centre(s),u+(sign<0 ? 256 : 0),256*v,tone*shade])
      }
      for (const q of broad) {
        const s = q*sign
        const ridge = s-.64+.38*v+.09*sin(6*v+phase)
        const dart = bell((v-.147+.13*s)/.048)+bell((v-.77-.096*s)/.043)
        const ripple = 1.8*sin(11*s+7*v+phase)+1.1*cos(16*s-13*v+sign)
        const fold = 4.7*bell(ridge/.12)-5.3*bell((ridge+.16)/.105)-4.1*dart
        const relief = soft*(1-s**6)*(2.9+ripple+fold)
        add(s,sign,92*(q+1),relief,0,1+.016*relief)
      }
      for (const q of narrow) {
        const t = sign*q
        const pleat = (1-abs(t))**2
        const ripple = 1.6*sin(19*v+5*t+phase)+1.1*cos(12*v-6*t)
        const inset = tuck*pleat-soft*(1-v**6)*(1-t*t)*ripple
        add(sign,t,184+36*(1-q),0,inset,1-.24*pleat*soft)
      }
    }
    return row
  })
  skin(p,'Gusseted cleaning pack · heat sealed rim',printedFilm(),rows,16)
}

// A compressed double edge, slightly higher on the turn. Leave room for
// the loose film between the folded textile and the low point of the coat.
function article(parent) {
  const p = group(parent,'Flat folded article',-.145,0,-.061,-.032)
  const layers = [
    [.42,0,.76],[.90,0,.83],[.97,.23,.91],[.992,1.2,1],[1,2.9,1.05],
    [.998,4.2,1],[.99,5.05,.62],[.988,5.6,.46],[.994,6.35,.81],
    [1,7.3,1.06],[.998,8.4,1],[.985,9.6,1],[.962,10.2,.93],
    [.934,10.4,.77],[.91,10.8,1],[.74,11.1,1],[.43,11.2,1]
  ]
  const rows = layers.map(([r,h,tone])=>Array.from({length:36},(_,i)=>{
    const a = i*pi/18, s = sin(a), c = cos(a)
    const round = (s**6+c**6)**(-1/6)
    const fold = .62*sin(a*4+.3)+.36*sin(a*7-1.2)+.21*cos(13*a)
    const extent = r*(.90*round+.1)+(r>.5 ? .009*fold : 0)
    const x = 119*extent*s, z = 111*extent*c
    const y = h*(1+r*.067*fold)-.65*bell((z-12-.31*x)/16)*h/11
    return [x,y,z,856*i/36,h+(1-r)*(h>5 ? 112 : -112),tone*(1+.065*fold)]
  }))
  skin(p,'Ink knit · rolled edge',mat('cotton',{color:0x252c35,vertexColors:true}),rows,9,856)
}

// Positions relative to the shelf lip, mm. Only the unloaded part can sag.
// The blue press strip is part of the same thin sheet as the clear plastic.
function wrapper(parent) {
  const profile = [
    [-191,11.84],[-126,12.22],[-77,12.28],[-44,12.3],[-32,12.5],
    [-25,12.9],[-21,12.6],[-18,11.3,.68],[-16,10.8,1],[-14,9.2,.95],
    [-13,7.8,.35],[-11,6.6],[-7,5.8],[-2,5],[2,3.8],[5,1.4],
    [7,-3],[9,-8],[11,-15],[13,-24],[18,-35],[15,-44],[19,-56],
    [23,-64],[21,-75],[24,-84],[25,-91]
  ]
  const film = mat('vinyl',{color:0xf5fbff,metalness:0,roughness:.24,transparent:true,
    depthWrite:false,side:DoubleSide,vertexColors:true,forceSinglePass:true})
  const tint = [], last = profile.length-1
  const plastic = sheet(parent,film,25,last,(u,v,i,j)=>{
    const [x,y,blue=0] = profile[j], t = 2*u-1, fall = Math.max(0,-y/91)
    const pinch = t+.36*fall-.31
    const pleat = 7*bell((pinch+.13)/.14)-9*bell(pinch/.08)+5*bell((pinch-.1)/.09)
    const cross = sin(19*t+fall*12)+.68*cos(29*t-17*fall)+.5*cos(41*t+1.6*j)
    const gather = .60+.40*bell((t-.25)/.67)
    const free = min(1,fall*3.1)
    const ripple = sin(12*t+2*j)+.57*cos(21*t-.61*j)
    const px = x+free*(.78*pleat+(2.5-1.4*t**6)*cross+4*sin(6*t-3*fall))+(1-free)*ripple
    // The unfilled side of the sleeve curls down beyond the textile.
    const curl = min(1,Math.max(0,(-x-20)/25))*Math.max(0,(t-.61)/.39)**1.6
    const py = fall ? y*gather : y+(x<-22 ? .49 : .88)*ripple-10.9*curl
    const pz = 85*t*(1-.25*fall)+fall*(12+.36*cross)+2*sin(j*.35)
    const crease = abs(cross)*.063+.12*bell(pinch/.1)
    const density = (x<-22 ? .071 : .18)+free*(.054+crease)+(j===last ? .16 : 0)
    tint.push(.89-.83*blue,.96-.47*blue,1-.27*blue,density+.59*blue)
    return [px*mm,py*mm,pz*mm,u*.170,(x-y)*mm]
  })
  plastic.name = 'Clear sleeve · folded over shelf lip'
  plastic.userData.noBake = true
  plastic.geometry.setAttribute('color',new Float32BufferAttribute(tint,4))
}

export function pouch(parent) {
  const p = group(parent,'Storage · refills and wrapped article')
  refill(p,5.229,.133,.062,217,181,65,.77)
  refill(p,5.187,-.005,-.082,253,185,73,3.34)
  const shelf = group(p,'Below the hanging hem',5.360,4.006,.623)
  article(shelf)
  wrapper(shelf)
  return p
}
