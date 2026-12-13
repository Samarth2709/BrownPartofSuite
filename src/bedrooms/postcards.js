import * as T from 'three'
import { group, mat } from '../kit.js'
import { pi, seeded, sheet, turn } from '../common/forms.js'

// Room coordinates, viewed from the aisle. The last two prints are the
// separate pair over the dresser, closer to the door than the main cluster.
// Centre x/y, stock width/height, roll in degrees, palette and subject.
const desk = [
  [3.132,1.492,.157,.105,-2,0,'lake'],  [3.136,1.616,.153,.101,1,3,'city'],
  [3.145,1.741,.153,.104,-3,2,'hills'], [3.209,1.871,.152,.100,4,1,'quad'],
  [3.298,1.656,.106,.156,4,5,'lake'],   [3.328,1.499,.158,.103,2,1,'hills'],
  [3.419,1.816,.157,.105,-2,0,'city'],  [3.436,1.646,.136,.114,-4,2,'quad'],
  [3.621,1.870,.149,.106,1,4,'lake'],   [3.617,1.740,.158,.105,-3,6,'hills'],
  [3.623,1.611,.153,.102,2,0,'quad']
]
const wardrobe = [
  [3.229,1.423,.140,.100,1,3,'lake'],   [3.070,1.421,.145,.101,-1,6,'quad'],
  [2.903,1.423,.150,.105,-2,4,'city'],  [3.181,1.551,.142,.101,3,2,'hills'],
  [3.020,1.549,.146,.102,-1,7,'lake'],  [3.337,1.617,.118,.107,-6,6,'city'],
  [3.207,1.682,.112,.122,-2,7,'city'],  [3.048,1.676,.147,.104,4,4,'hills'],
  [2.766,1.645,.106,.156,-5,3,'quad'],  [2.907,1.756,.110,.153,2,1,'lake'],
  [3.052,1.810,.144,.102,4,7,'quad'],   [3.237,1.898,.159,.238,-3,4,'hills'],
  [3.045,1.942,.149,.105,-3,3,'city'],  [2.879,1.918,.152,.103,2,6,'lake'],
  [2.281,1.329,.190,.132,-7,7,'hills'], [2.294,1.508,.184,.125,6,3,'city']
]

// Sky, haze, distant wash, middle ground, shadow and accent ink.
const palettes = [
  [0x84b1cf,0xf6edd8,0xa1b6b7,0x62878f,0x284656,0xedbb69],
  [0xd7a796,0xffe8c4,0xaca0a3,0x8f6058,0x433646,0xe48f4c],
  [0xa5c1b2,0xf2e8c9,0x95aaa0,0x4d7670,0x263f43,0xd6a647],
  [0x54738c,0xf6cf9d,0x788293,0x3c5066,0x242637,0xf8ad65],
  [0x3e3a64,0xd09a9a,0x776682,0x403a5a,0x201e32,0xf8d3ad],
  [0xc3d9d9,0xf2ebd9,0xb5b5a7,0x779297,0x426469,0xcb7956],
  [0x375765,0xdbd5b7,0x7f8d86,0x44594d,0x202e33,0xb5623f],
  [0x74767c,0xf7d6a2,0x988379,0x774838,0x38292c,0xd38a43]
]

const size = 144, gutter = 6, cols = 6
const prints = [...desk,...wardrobe], rows = Math.ceil(prints.length/cols)
const { sin, abs, min, max, floor } = Math

// Small screen prints in bottom-up image coordinates. Draw the planes of
// colour first, then pass the whole illustration through the same paper mask.
function illustrate(id, aspect, palette, subject) {
  const rand = seeded(713+id*31), ink = new Uint32Array(size*size)
  const [sky,haze,far,mid,dark,warm] = palettes[palette]
  const px = x => max(0,min(size,Math.round(x*size)))
  function band(x,y,w,h,color) {
    const left = px(x), right = px(x+w), top = px(y+h)
    for (let j=px(y); j<top; j++) ink.fill(color,j*size+left,j*size+right)
  }
  function oval(x,y,rx,ry,color) {
    for (let j=px(y-ry); j<px(y+ry); j++) {
      const dx = rx*Math.sqrt(max(0,1-(((j+.5)/size-y)/ry)**2))
      ink.fill(color,j*size+px(x-dx),j*size+px(x+dx))
    }
  }
  const sun = .15+.70*rand(), phase = 6*rand()
  const radius = .047+.061*rand()
  for (let j=0; j<size; j++) {
    const t = max(0,(j/size-.42)/.58)
    const channel = bit => Math.round(((sky>>bit)&255)*t+((haze>>bit)&255)*(1-t))
    ink.fill(channel(16)<<16 | channel(8)<<8 | channel(0),j*size,(j+1)*size)
  }
  oval(sun,.69+.16*rand(),radius/aspect,radius,id%2 ? warm : 0xffefcd)
  for (let k=0;k<6;k++) band(rand()-.06,.61+.36*rand(),.044+.2*rand(),.004+.012*rand(),haze)

  const water = subject==='lake' || subject==='city'
  for (let i=0; i<size; i++) {
    const x = i/size
    const ridge = .5+.09*sin(x*5+phase)+.04*sin(x*14+phase)+.022*rand()
    for (let j=0; j<px(ridge); j++) ink[i+j*size] = far
    const bank = .365+.08*sin(x*7-phase)+.015*rand()
    for (let j=0; j<px(bank); j++) ink[i+j*size] = mid
  }
  if (subject==='city') {
    // Stepped rooflines with slivers of light on the river-facing side.
    for (let k=0; k<19; k++) {
      const x = k/19-.022, w = .047+.082*rand(), y = .33+rand()*.29
      band(x,.21,w,y-.21,k%3 ? mid : dark)
      band(x,.21,w*.17,y-.21,far)
      if (k%6===2) {
        band(x+w*.2,y,w*.6,.044,dark)
        band(x+w*.44,y+.04,.009,.122,dark)
      }
      for (let j=.28; j<y-.01; j+=.038)
        if(rand()<.62) band(x+w*.34,j,w*.21,.011,warm)
    }
  }
  if (water) {
    band(0,0,1,.254,id%2 ? mid : far)
    for (let i=0; i<92; i++) {
      const x = rand(), y = .25*rand()
      band(x,y,.012+.086*rand(),.007,abs(x-sun)<.102 ? haze : i%3 ? mid : dark)
    }
  } else {
    band(0,0,1,.27,warm)
    if (subject==='quad') {
      // Cupola, cornice, recessed portico and the flight of shallow steps.
      const x = .33+.34*rand()
      oval(x,.536,.145,.165,mid)
      band(x-.022,.693,.044,.045,dark)
      band(x-.16,.51,.32,.042,haze)
      band(x-.285,.196,.57,.32,dark)
      for (let k=-3;k<=3;k++) band(x+.083*k-.015,.196,.03,.28,haze)
      band(x-.316,.449,.632,.038,warm)
      for (let k=0;k<5;k++) band(x-.275-.019*k,.178-.023*k,.55+.038*k,.019,haze)
    } else {
      for (let j=0;j<size*.31;j++) {
        const y=j/size, x=.5+.13*sin(15*y+phase)
        band(x,y,.011+.39*(.31-y),1/size,haze)
      }
    }
  }
  // Irregular near shore or dark foreground planting, framing the focal point.
  for (const side of [0,1]) {
    const reach=.22+.39*rand(), high=.07+.31*rand()
    for (let i=0;i<64;i++) {
      const t=rand(), x=abs(side-reach*t), y=(1-t)*high+.029*rand()
      band(x-.033,0,.066,y,dark)
      if (subject==='quad') oval(x,y,.042,.075,i%3 ? dark : mid)
      if (subject==='lake' && i%4===0)
        for (let k=0;k<7;k++) band(x-.021+.003*k,y-.029+.019*k,.042-.006*k,.021,dark)
    }
  }
  return ink
}

let stock
function printedStock() {
  if (stock) return stock
  const width = size*cols, height = size*rows
  const data = new Uint8ClampedArray(width*height*4).fill(255)
  const rand = seeded(2716)
  prints.forEach(([, ,w,h,,palette,subject],id) => {
    const margin = id%4===0 ? .006 : .0038
    const bottom = id%4===0 ? .014 : margin
    const art = illustrate(id,(w-2*margin)/(h-margin-bottom),palette,subject)
    const x0 = (id%cols)*size, y0 = floor(id/cols)*size
    for (let j=0; j<size; j++) for (let i=0; i<size; i++) {
      const x = w*(i+.5-gutter)/(size-2*gutter)
      const y = h*(j+.5-gutter)/(size-2*gutter)
      const u = floor(size*(x-margin)/(w-2*margin))
      const v = floor(size*(y-bottom)/(h-bottom-margin))
      const color = u>=0 && u<size && v>=0 && v<size ? art[u+size*v] : 0xf8f4e9
      const index = 4*(x0+i+width*(y0+j)), speck = (rand()+rand()-1)*16
      data[index] = (color>>16)+speck
      data[index+1] = (color>>8&255)+speck
      data[index+2] = (color&255)+speck
    }
  })
  const map = new T.DataTexture(new Uint8Array(data.buffer),width,height)
  map.name = 'River, hills and colonnades'
  map.colorSpace = T.SRGBColorSpace
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 8
  map.needsUpdate = true
  // Keep the pixel array out of the shared material cache key. The baker
  // uses the linear mean of the exposed tiles, including the white borders.
  stock = mat(0xffffff,{roughness:.49}).clone()
  stock.name = 'Satin postcard stock'
  stock.map = map
  stock.userData.bakeColor = 0xada79e
  return stock
}

function mount(p,id,h,rand) {
  const x = (rand()-.5)*.023
  if (id%3===1) {
    const head = turn(p,mat(id%2 ? 0x9a7749 : 0x3f4342,{metalness:.54,roughness:.32}),
      x,h/2-.007,.00001,[[.0011,0],[.0011,.00135],[.0043,.00152],[.004,.0027],[.0028,.0035],[.0002,.0039]],7)
    head.rotation.x = pi/2
    return
  }
  // Torn paper tape folds over the top edge and adheres to the plaster.
  const tape = mat('paper',{color:id%2 ? 0xe3d8b7 : 0xeadfc9,roughness:.62})
  const width = .021+.014*rand(), tilt = .006*(rand()-.5)
  const profile = [[-.007,.00147],[-.0005,.00153],[.00045,.00149],[.002,.00028],[.008,.00024]]
  sheet(p,tape,5,4,(u,v,i,j)=>{
    const [y,z] = profile[j]
    const tear = (i===0 || i===5) ? .0016*(rand()-.5) : 0
    return [x+(u-.5)*width+tear,h/2+y+tilt*(u-.5)*abs(y)*125,z+.00007*sin(i*4+j)]
  },width,.015).name = 'Paper tape'
}

function card(wall,id,sign) {
  const [x,y,w,h,roll] = prints[id], rand = seeded(216+id*161)
  const p = group(wall,'Mounted print',sign*x,y)
  p.rotation.z = roll*pi/180
  const paper = mat('paper',{color:0xf1ecdc,roughness:.76})
  const thickness = .00038, span = h*.58
  const bend = .14+rand()*.26, twist = (rand()-.5)*.22
  const curl = min(1,.088/span)
  const across = [0,.17,.5,.83,1], up = [0,.13,.32,.58,.82,1]
  const n = across.length-1, m = up.length-1

  // Preserve the length along the curl. The two lower corners lift by
  // slightly different amounts. The upper centre sits under the fastener.
  function point(i,j,t) {
    const s = across[i]-.5, v = up[j], r = span/(curl*(bend+2*s*twist))
    const a = max(0,span-v*h)/r
    return [w*s,h*(v-.5)+r*a-(r-t)*sin(a),
      .00072+.003*s*s*(1-.68*v)+r*(1-Math.cos(a))+t*Math.cos(a)]
  }
  const tex = t => (gutter+t*(size-2*gutter))/size
  sheet(p,printedStock(),n,m,(u,v,i,j)=>[
    ...point(i,j,thickness),(id%cols+tex(across[i]))/cols,(floor(id/cols)+tex(up[j]))/rows
  ]).name = 'Satin print'
  sheet(p,paper,n,m,(u,v,i,j)=>point(n-i,j,0),w,h).name = 'Paper back'
  // The cut edges share the front and back samples exactly.
  for (const k of [0,1]) {
    sheet(p,paper,n,1,(u,v,i)=>point(k ? n-i : i,k*m,v*thickness),w,thickness)
    sheet(p,paper,m,1,(u,v,i)=>point(k*n,k ? i : m-i,v*thickness),h,thickness)
  }
  mount(p,id,h,rand)
}

export function postcards(parent,id) {
  if (id!=='C') return
  const study = group(parent,'Prints over the desk')
  const opposite = group(parent,'Prints beside the wardrobe',0,0,2.64,pi)
  desk.forEach((_,i)=>card(study,i,1))
  wardrobe.forEach((_,i)=>card(opposite,i+desk.length,-1))
}
