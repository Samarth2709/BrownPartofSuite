import * as T from 'three'
import { box, group, mat, mesh, pipe, rod } from '../../kit.js'
import { seeded, sheet, tau, turn } from '../../common/forms.js'

const { sin, cos, hypot, min, max } = Math
const clamp = x => min(1, max(0, x))
let skin, stock

// Unroll the peel from blossom to stalk. The long black bruise breaks
// into freckles at its edge and leaves a scuffed yellow patch on the back.
function peel() {
  if (skin) return skin
  const w = 384, h = 192, random = seeded(16573)
  const pixels = new Uint8ClampedArray(4 * w * h)
  for (let j = 0; j < h; j++) {
    const a = tau * (j + .5) / h
    const rib = max(0, cos(5*a)) ** 14
    const edge = .313 + .04*sin(3*a) + .023*sin(9*a) + .019*sin(23*a)
    for (let i = 0; i < w; i++) {
      const s = (i + .5) / w
      const grain = random() - .5
      const mottle = sin(41*s + 4*a) + .72*sin(93*s - 17*a) + .45*sin(216*s + 27*a)
      const scar = 1 - ((s - .64) / .054) ** 2 - 13*(1 - cos(a - .58))
      const yellow = clamp(max((edge - s)*18, scar) + .22*mottle + .45*grain)
        * clamp((s - .029)*190) * (1 - .72*rib)
      const fibre = clamp((s - .871)*24) * clamp((.99 - s)*75)
        * (.47 + .27*sin(14*a + s*8) + .24*sin(31*a))
      const light = 5*mottle + 14*grain - 12*rib + 3*sin(39*a + s*5)
      const k = 4*(i + w*j)
      pixels[k] = 48 + light + 179*yellow + 133*fibre
      pixels[k+1] = 36 + light + 138*yellow + 107*fibre
      pixels[k+2] = 35 + light - 6*yellow + 43*fibre
      pixels[k+3] = 255
    }
  }
  // Irregular dark cores and softer rust-coloured rims, wrapping around
  // the UV seam which runs down the crown of the fruit.
  for (let n = 0; n < 385; n++) {
    const x = w*(.036 + random()*.35), y = random()*h
    const r = .8 + random()**3*4.6, b = r*(.42 + random()*.55)
    for (let j = Math.floor(y-b); j <= y+b; j++) {
      for (let i = Math.floor(x-r); i <= x+r; i++) {
        const d = ((i-x)/r)**2 + ((j-y)/b)**2 + .27*(random() - .5)
        const k = 4*(i + w*((j+h)%h))
        const stain = clamp(1.32 - 1.4*d)
        pixels[k] *= 1 - stain*.74
        pixels[k+1] *= 1 - stain*.84
        pixels[k+2] *= 1 - stain*.53
      }
    }
  }
  const map = new T.DataTexture(new Uint8Array(pixels.buffer), w, h)
  map.colorSpace = T.SRGBColorSpace
  map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  skin = mat(0xffffff, { name:'Mottled banana skin', roughness:.58,
    userData:{ bakeColor:0x775a23 } }).clone()
  skin.map = map
  return skin
}

// Centre of each section and its radius, in mm. The blossom touches the
// wood, the belly lies on one flat, and the shrivelled stalk curls upward.
const sections = [
  [-100,6,-32,0], [-99.6,6,-31.7,3], [-98,6,-30.4,4.7],
  [-96,6.4,-28.8,5.1], [-95,7,-28,6.8], [-92,9.3,-25.6,9.8],
  [-87,12.3,-21.8,13.5], [-81,14.5,-17.6,16.3], [-73,16,-12.3,17.7],
  [-64,17,-6.9,18.8], [-54,17.7,-1.5,19.7], [-44,18,3.3,20.3],
  [-34,18.4,7.4,20.5], [-24,18.6,10.8,20.6], [-14,18.7,13.4,20.5],
  [-4,18.8,15.2,20.2], [6,18.8,16.2,20], [16,18.5,16.4,19.9],
  [26,18,15.8,19.7], [36,17.5,14.4,19.3], [46,17.5,12.1,18.8],
  [55,18.5,9.3,18], [62,20.1,6.4,16.8], [68,21.5,3.5,14.4],
  [72,22.4,1.3,11.3], [75,22.7,-.5,8], [78,22.9,-2.4,6.1],
  [82,23,-5.1,5.2], [88,23.3,-9.4,4.8], [94,24.3,-13.1,5.1],
  [97,25,-14.7,5.9], [99,25.4,-15.7,5.7], [100,25.5,-16.2,4.6],
  [100.5,25.5,-16.45,0]
]

function fruit(p) {
  const sides = 30, end = sections.length - 1
  // Retain the sphere's closed pole fans, replacing its parallels with
  // gently twisting, five-ribbed sections normal to the curve in plan.
  const g = new T.SphereGeometry(1, sides, end)
  const { position, uv, normal } = g.attributes
  let length = 0
  const distance = sections.map(([x,y,z], j) => {
    const [px,py,pz] = sections[max(0,j-1)]
    length += hypot(x-px,y-py,z-pz)
    return length
  })
  sections.forEach(([x,y,z,r], j) => {
    const [px,,pz] = sections[max(0,j-1)], [nx,,nz] = sections[min(j+1,end)]
    const dx = nx-px, dz = nz-pz, len = hypot(dx,dz), s = distance[j]/length
    for (let i = 0; i <= sides; i++) {
      const u = 1 - i/sides, a = tau*u
      const theta = a + .23 + .17*sin(5*s)
      const radius = r*(1 + .043*cos(5*a) + .019*sin(3*a + 7*s) + .008*cos(8*a - 31*s))
      const out = radius*sin(theta)/len, k = j*(sides+1) + i
      position.setXYZ(k, (x-dz*out)*.001, max(0,y + .945*radius*cos(theta))*.001, (z+dx*out)*.001)
      uv.setXY(k,s,u)
    }
  })
  g.computeVertexNormals()
  const n = new T.Vector3(), tmp = new T.Vector3()
  for (let j = 0; j <= end; j++) {
    const start = j*(sides+1), step = j === 0 || j === end ? 1 : sides
    n.set(0,0,0)
    for (let i = 0; i <= sides; i += step) n.add(tmp.fromBufferAttribute(normal,start+i))
    n.normalize()
    for (let i = 0; i <= sides; i += step) normal.setXYZ(start+i,n.x,n.y,n.z)
  }
  mesh(p,peel(),g).name = 'Blackened peel with yellow tip and dried stalk'
}

function oilLabel() {
  if (stock) return stock
  stock = mat(0xe3e7c9, { name:'Pale green oil label', roughness:.53 }).clone()
  if (typeof document === 'undefined') return stock
  const canvas = document.createElement('canvas')
  canvas.width = 160
  canvas.height = 544
  const c = canvas.getContext('2d')
  c.fillStyle = '#ffffff'
  c.fillRect(0,0,160,544)
  c.strokeStyle = '#a2aa82'
  c.lineWidth = 2
  c.strokeRect(8,8,144,528)
  c.fillStyle = '#383d35'
  c.font = 'bold 61px Georgia, serif'
  c.textAlign = 'center'
  c.fillText('Oil',80,149)
  c.strokeStyle = '#697550'
  c.lineWidth = 4
  c.beginPath()
  c.moveTo(108,494)
  c.quadraticCurveTo(28,374,86,264)
  c.stroke()
  for (const [x,y,tilt] of [[80,449,-.93],[93,422,.38],[53,385,-.57],[86,353,.92],[49,322,-.4],[84,285,.29]]) {
    c.fillStyle = tilt < 0 ? '#627049' : '#959d5d'
    c.beginPath()
    c.ellipse(x,y,10,35,tilt,0,tau)
    c.fill()
  }
  stock.map = new T.CanvasTexture(canvas)
  stock.map.colorSpace = T.SRGBColorSpace
  stock.map.anisotropy = 4
  return stock
}

function bottle(p) {
  const clear = { transparent:true, depthWrite:false, opacity:.11, roughness:.13 }
  const oil = mat(0xeec315, { transparent:true, depthWrite:false, opacity:.83, roughness:.16 })
  const white = mat(0xf5f3ed, { roughness:.32 })
  const tube = mat(0xe2ddb8, { roughness:.42 })
  // The heel is thicker than the side walls. Composite the inner wall,
  // liquid and outer wall in that order even when looking down from above.
  const inside = mat(0xeaeae0, { ...clear, side:T.BackSide })
  box(p,inside,0,.0688,0,.0386,.1302,.0376,.0024,3).name = 'Inner wall and thick clear heel'
  const shell = box(p,mat(0xeaeae0,clear),0,.068,0,.041,.136,.04,.0035,3)
  shell.name = 'Clear square bottle'
  shell.renderOrder = 2
  const fill = box(p,oil,0,.045,0,.0384,.082,.0374,.0023,3)
  fill.name = 'Golden oil'
  fill.renderOrder = 1
  pipe(p,tube,[[.008,.005,.009],[.003,.04,.004],[0,.093,0],[0,.121,0]],.00165,10,8)
    .name = 'Dip tube'
  rod(p,white,0,.115,0,0,.14,0,.0043,.006,16).name = 'Pump barrel'

  // Both wide faces leave a clear strip along each corner. The room's Z
  // reflection makes increasing Z read to the right on the +X face.
  for (const side of [-1,1]) {
    const label = box(p,oilLabel(),side*.02058,.068,0,.00016,.109,.032)
    label.name = 'Oil · botanical label'
    label.geometry = label.geometry.clone()
    const { position, normal, uv } = label.geometry.attributes
    for (let i = 0; i < uv.count; i++) {
      if (side*normal.getX(i) > 0) uv.setXY(i,.5 + side*position.getZ(i)/.032,.5 + position.getY(i)/.109)
      else uv.setXY(i,.01,.01)
    }
  }
  box(p,mat(0xb9aaa6,{ roughness:.3, metalness:.33 }),0,.114,-.02008,.013,.025,.00019)
    .name = 'Small foil seal'

  turn(p,white,0,.135,0,[
    [.006,0],[.014,0],[.015,.001],[.015,.003],[.0145,.0035],
    [.0145,.018],[.0137,.019],[.009,.019],[.0085,.0205],[.0085,.022],
    [.0074,.023],[.0048,.023],[.0048,.029]
  ],24).name = 'Stepped white collar and plunger'
  sheet(p,white,72,3,(u,v,i,j) => {
    const r = j === 0 || j === 3 ? .0142 : i%2 ? .01445 : .01486
    return [r*sin(tau*u),[.1386,.139,.1524,.1528][j],r*cos(tau*u)]
  },.092,.0135,true).name = 'Fine grip ribs'
  turn(p,white,0,.163,0,[
    [.004,0],[.008,0],[.0088,.001],[.0088,.007],[.0072,.0145],
    [.0063,.0152],[.002,.0158],[.0002,.0158]
  ],20).name = 'White pump button'
  rod(p,white,-.005,.173,-.002,-.014,.172,-.005,.0036,.0027,14).name = 'Short dispensing spout'
  rod(p,0x716964,-.0139,.172,-.005,-.0142,.17197,-.0051,.0013,.0013,10).name = 'Nozzle opening'
}

export function banana(p) {
  const pair = group(p,'Banana and oil on dresser',1.661,.655,2.383)
  fruit(group(pair,'Overripe banana'))
  bottle(group(pair,'Golden oil pump bottle',.139,0,.013,.53))
  return pair
}
