import { BufferGeometry, DataTexture, Float32BufferAttribute, LinearFilter,
  LinearMipmapLinearFilter, SRGBColorSpace } from 'three'
import { group, mat, mesh, uv } from '../../kit.js'
import { seeded, sheet, tau } from '../../common/forms.js'

// Shoe last along +Z, in mm. The inside edge draws in under the
// instep and the big toe sits a little farther forward than the others.
// [station, outside edge, inside edge] of the left slide
const last = [
  [-142,-12,5], [-139,-23,17], [-133,-32,26], [-124,-39,33],
  [-112,-43,37], [-96,-45,39], [-78,-46,40], [-56,-46,40],
  [-34,-46,39], [-14,-46,40], [5,-47,43], [23,-49,48],
  [44,-52,53], [65,-54,56], [84,-54,57], [100,-52,56],
  [112,-47,53], [123,-38,48], [131,-26,41], [137,-12,32],
  [141,2,22]
]
const { sin, cos, max, min, exp } = Math
const bell = t => exp(-t*t)
const mm = (x,y,z) => [x*.001,y*.001,z*.001]
const rocker = z => .007*max(0,z-107)**2 + .006*max(0,-z-117)**2
const deck = (x,z) => 18 + 4*bell((z+83)/66) + .64*rocker(z)
  + 7*bell((x-30)/26)*bell((z+17)/33) - 2*bell((x+3)/25)*bell((z+91)/29)

function edges(z, hand) {
  const j = last.findIndex(s => s[0] >= z)
  const [a,l,r] = last[j-1], [b,L,R] = last[j]
  const u = (z-a)/(b-a), left = l+(L-l)*u, right = r+(R-r)*u
  return hand === 1 ? [left,right] : [-right,-left]
}

// Shared across the pair. The tiny staggered grip dots are burnished
// nearly flat in the heel cup and under the ball of the foot.
let footbed
function wornFoam() {
  if (footbed) return footbed
  const w = 192, h = 448, random = seeded(347)
  const ink = new Uint8Array(w*h*4), relief = new Uint8Array(w*h*4)
  for (let j=0; j<h; j++) for (let i=0; i<w; i++) {
    const x = (i-w/2)*2/3, z = (j-h/2)*2/3, k = 4*(j*w+i)
    const polish = bell((x+4)/22)*bell((z+86)/40) + .73*bell(x/32)*bell((z-69)/27)
    const scuff = bell((x+4+.08*z+.48*sin(.34*z))/.95)*bell((z+61)/11)
    const grain = random()-.5
    const u = tau*(x/3.6 + .5*Math.floor(z/3.2)), v = tau*(z/3.2-.5)
    const dot = (1+cos(u))*(1+cos(v))*.25*(1-polish)
    const c = 32 + 15*polish + 17*scuff + 8*grain + 5*dot + 1.5*sin(z*.8+x*.18)
    ink.set([c,c+1,c+4,255],k)
    const strength = 21*(1-polish)
    const nx = strength*sin(u)*(1+cos(v))+grain*11
    const ny = strength*sin(v)*(1+cos(u))+11*(random()-.5)
    relief.set([128+nx,128+ny,128+Math.sqrt(127**2-nx*nx-ny*ny),255],k)
  }
  function texture(data) {
    const t = new DataTexture(data,w,h)
    t.generateMipmaps = true
    t.magFilter = LinearFilter
    t.minFilter = LinearMipmapLinearFilter
    t.needsUpdate = true
    return t
  }
  const map = texture(ink)
  map.colorSpace = SRGBColorSpace
  footbed = mat(0xffffff, { name:'Worn stippled footbed', map,
    normalMap:texture(relief), roughness:.55, userData:{ bakeColor:0x252629 } })
  return footbed
}

function sole(p, hand) {
  const right = [], left = []
  for (const [z,l,r] of last) {
    right.push([hand===1 ? r : -l,z])
    left.push([hand===1 ? l : -r,z])
  }
  const outline = [...left,...right.slice().reverse()], n = outline.length
  // Inset the rim along the plan normals, including around both ends.
  const rim = outline.map(([x,z],i) => {
    const [ax,az] = outline[(i+n-1)%n], [bx,bz] = outline[(i+1)%n]
    const len = Math.hypot(bz-az,bx-ax)
    return d => [x+d*(bz-az)/len, z-d*(bx-ax)/len]
  })
  // The rolled lip rises around the heel. A shallow recessed line runs
  // along the parting plane of the mould above the bevelled outsole.
  const profile = [[6,0],[3,1],[1,3],[.5,5],[1.25,5.75],[.5,6.5],
    [0,-4],[.4,-1.6],[1.7,-.2],[3,0],[5,-.8],[7,-3],[9,-5],[12,-6]]
  function point(i,j) {
    const [x,z] = rim[i%n](profile[j][0])
    const lip = 5 + 4*bell((z+104)/62)
    const y = j<6 ? 3 + rocker(z) + profile[j][1]
      : deck(hand*x,z) + lip*(1+profile[j][1]/6)
    return mm(x,y,z)
  }
  const shell = mat('rubber',{ color:0x1c1d21, roughness:.72 })
  sheet(p,shell,n,profile.length-1,(u,v,i,j)=>point(i,j),.70,.042,true)
    .name = 'Rolled heel cup and recessed mould line'
  // Join the opposing sides at each station without a long triangle fan
  // through the hollow of the arch. Positive Y faces the foot.
  sheet(p,wornFoam(),12,last.length-1,(u,v,i,j)=>{
    const [a,b] = rim[n-1-j](12), [c,d] = rim[j](12)
    const x = a+(c-a)*u, z = b+(d-b)*u
    // The short closing chords must stay flush with the single rim edge.
    const y = j===0 || j===last.length-1
      ? (1-u)*deck(hand*a,b) + u*deck(hand*c,d) : deck(hand*x,z)
    return [...mm(x,y,z),.5+hand*x/128,.5+z/(448*2/3)]
  }).name = 'Dimpled insole with heel wear'
  sheet(p,shell,1,last.length-1,(u,v,i,j)=>point(i ? n-1-j : j,0),.093,.276)
    .name = 'Upturned toe and heel'
}

// Broad transverse chevrons with a ground contact flat and chamfered
// shoulders. A single mesh keeps the underside cheap on pickup.
function tread(p,hand) {
  const positions = [], indices = []
  function quad(a,b,c,d) { indices.push(a,b,c,a,c,d) }
  for (let j=0; j<15; j++) {
    const z = -112+j*15, [l,r] = edges(z,hand)
    const margin = 8 + 4*(Math.abs(j-7)/7)**6
    const base = positions.length/3
    for (const [y,inset] of [[0,1.5],[1.3,0],[4,0]]) {
      const d = 5.6-inset
      for (const dir of [-1,1]) {
        positions.push(...mm(l+margin+inset,y,z+dir*d), ...mm(hand*2,y,z+dir*d+4),
          ...mm(r-margin-inset,y,z+dir*d))
      }
    }
    for (let k=0; k<2; k++) {
      const a = base+k
      quad(a,a+1,a+4,a+3)
      quad(a+12,a+15,a+16,a+13)
      const b = base+6*k
      for (const [i,j] of [[0,1],[1,2],[2,5],[5,4],[4,3],[3,0]])
        quad(b+i,b+i+6,b+j+6,b+j)
    }
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(positions,3))
  geo.setIndex(indices)
  mesh(p,mat('rubber',{color:0x19191c}),uv(geo.toNonIndexed())).name = 'Chevron outsole tread'
}

function band(p,hand) {
  // Roll the cross-section all the way around the two edges of the
  // opening. Both roots flare into the sole below the raised rim.
  const section = [[0,-2],[.006,-.65],[.023,0],[.06,.25],[.22,.45],
    [.45,.6],[.67,.45],[.85,.3],[.967,0],[.993,-.55],[1,-2],
    [1,-4.2],[.989,-5.5],[.965,-6],[.70,-6],[.4,-6],[.04,-6],
    [.012,-5.5],[0,-4.2]]
  const foam = mat('rubber',{ color:0x232428, roughness:.63 })
  sheet(p,foam,section.length,22,(u,v,i)=>{
    const [f,offset] = section[i%section.length]
    const t = Math.PI*v, side = -cos(t), rise = sin(t)
    const rear = -38+43*rise**1.3, front = 82-8*rise+7*hand*side
    const z = rear+(front-rear)*f, [l,r] = edges(z,hand)
    const x = (l+r)/2+side*((r-l)/2-.9+offset)+hand*3*rise
    const y = 15+rise**.86*(65-22*f+hand*4*side+offset)
    return mm(x,y,z)
  },.194,.178,true).name = 'Swept instep band with rolled edges'
}

export function footwear(p) {
  const pair = group(p,'Black moulded slides by the dresser')
  // The toe lips slip under the bottom drawer. Keep both arches clear
  // of its low front and the right heel just beside the open bag.
  for (const [name,hand,x,z,yaw] of [
    ['Left black slide',1,1.685,2.023,.751],
    ['Right black slide',-1,1.864,2.015,.030]
  ]) {
    const shoe = group(pair,name,x,0,z,yaw)
    sole(shoe,hand)
    tread(shoe,hand)
    band(shoe,hand)
  }
  return pair
}
