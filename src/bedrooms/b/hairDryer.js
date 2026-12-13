import { CanvasTexture, SRGBColorSpace, Vector3 } from 'three'
import { box, group, mat, pipe, rod } from '../../kit.js'
import { sheet, signed, tau, turn } from '../../common/forms.js'

const top = .655, mint = 0x92e6a9, cover = 0x643a35
const ink = new Map()

// Keep the baked reflectances independent of the two small printed surfaces.
function printed(name, color, roughness, width, height, draw) {
  if (ink.has(name)) return ink.get(name)
  const m = mat(color, { name, roughness }).clone()
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    draw(canvas.getContext('2d'))
    m.map = new CanvasTexture(canvas)
    m.map.colorSpace = SRGBColorSpace
    m.map.anisotropy = 8
    m.color.setHex(0xffffff)
  }
  ink.set(name, m)
  return m
}

// An original arcade and rose window in umber and copper inks.
function illustration(c) {
  const shade = c.createLinearGradient(0, 0, 0, 720)
  for (const [at, color] of [[0,'#2d2025'],[.22,'#81423a'],[.52,'#cb7852'],[1,'#311f25']])
    shade.addColorStop(at, color)
  c.fillStyle = shade
  c.fillRect(0, 0, 480, 720)
  function arch(x, y, w, h, color) {
    c.fillStyle = color
    c.beginPath()
    c.moveTo(x-w, y)
    c.lineTo(x-w, y-h+w)
    c.bezierCurveTo(x-w, y-h+w*.45, x-w*.52, y-h+w*.24, x, y-h)
    c.bezierCurveTo(x+w*.52, y-h+w*.24, x+w, y-h+w*.45, x+w, y-h+w)
    c.lineTo(x+w, y)
    c.fill()
  }
  for (let i=0; i<5; ++i) {
    const w = 226 - i*39, h = 515 - i*61
    arch(240, 658-i*33, w, h, '#37212b')
    arch(240, 658-i*33, w-5, h-7, '#b07358')
    arch(240, 658-i*33, w-11, h-16, i===4 ? '#492331' : '#844039')
    for (const side of [-1,1]) {
      const x = 240+side*(w-9)
      c.fillStyle = '#532933'
      c.fillRect(x-6, 143+i*28+w, 12, h-w)
      c.fillStyle = '#ce8b63'
      c.fillRect(x-3, 143+i*28+w, 2, h-w)
      c.fillRect(x-11, 143+i*28+w, 22, 6)
      c.fillRect(x-14, 650-i*33, 28, 8)
    }
  }
  for (let i=-1; i<=1; ++i) {
    arch(240+i*33, 510, 14, i ? 95 : 114, '#e5ad77')
    arch(240+i*33, 505, 10, i ? 83 : 102, '#a94e37')
  }
  c.save()
  c.translate(240, 332)
  for (let i=0; i<12; ++i) {
    c.rotate(tau/12)
    c.fillStyle = i%2 ? '#efbe80' : '#c96742'
    c.beginPath()
    c.ellipse(0,-27,5.5,17,0,0,tau)
    c.fill()
  }
  c.restore()
  c.fillStyle = '#ffe3ab'
  c.fillRect(55, 119, 370, 2)
  c.fillRect(55, 680, 370, 2)
  c.fillStyle = '#fff8eb'
  c.font = '70px Georgia, "Times New Roman", serif'
  c.textAlign = 'center'
  c.fillText('CHAPEL', 255, 94, 355)
  // Worn fold and short flecks of exposed stock at the foot.
  c.fillStyle = '#28191f7a'
  c.fillRect(9,0,5,720)
  c.fillStyle = '#efcfad85'
  c.fillRect(6,0,2,720)
  for (const [x,y,w] of [[9,716,48],[63,717,12],[298,719,27],[446,717,23],[399,1,49]])
    c.fillRect(x,y,w,2)
}

function booklet(p) {
  const book = group(p, 'CHAPEL booklet', .217, .002, .061, -.24)
  const brown = mat('paper', {color:cover, roughness:.53})
  box(book, brown, 0,-.00175,0, .150,.0005,.225, .00019,1)
  box(book, brown, -.0741,0,0, .0018,.0039,.2249, .00046,2)
  box(book, 'paper', .0007,0,0, .148,.003,.224, .00035,1)
  const front = printed('CHAPEL · copper arcade', cover, .51, 480,720, illustration)
  const print = box(book, front, 0,.00175,0, .150,.0005,.225, .00019,1)
  print.geometry = print.geometry.clone()
  const {position,uv} = print.geometry.attributes
  // In reflected B, increasing Z goes towards the top of the page.
  for (let i=0; i<position.count; ++i)
    uv.setXY(i, .5+position.getX(i)/.150, .5+position.getZ(i)/.225)
  print.name = 'CHAPEL · illustrated front cover'
}

// Cross sections in millimetres, from the rolled nozzle lip to the motor.
const barrel = [
  [5,22.4],[1.4,22.4],[.3,22.9],[0,23.8],[.3,24.9],[1.5,25.5],
  [6,25.35],[17,25.25],[32,26.15],[52,28.2],[72,31.6],[94,36.5],
  [117,42],[131,44.8],[143,46.1],[154,46.5],[165,46.1],[176,45],
  [185,43.1],[193,39.6],[199,35.5],[202,32.5],[202.6,30.7],[202,29.4],[199,29]
]

function shell(p) {
  const lacquer = printed('Hair Dryer · mint enamel', mint, .24, 384,96, c => {
    c.fillStyle = '#92e6a9'
    c.fillRect(0,0,384,96)
    c.fillStyle = '#374646'
    c.textAlign = 'center'
    c.font = '500 50px Arial, sans-serif'
    c.fillText('Hair Dryer',192,65)
  })
  sheet(p, lacquer, 40,barrel.length-1, (u,v,i,j) => {
    const a = (u-.5)*tau, [z,r] = barrel[j]
    // The small inscription follows the taper. Outside the print the
    // sampler clamps to the unmarked enamel along all four edges.
    return [-.001*r*Math.sin(a), .001*r*Math.cos(a), .001*z, (z-39)/52, .5+2.4*a]
  },1,1,true).name = 'Rolled outlet and tapered motor housing'

  const seam = mat(0x5aa581, {roughness:.48})
  for (const [side,first,last] of [[-1,5,21],[1,5,11],[1,17,21]]) {
    sheet(p, seam, last-first,1, (u,v,i) => {
      const [z,r] = barrel[first+i]
      return [side*(r+.08)*.001, (.5-v)*side*.00055, z*.001]
    }, .2,.00055).name = 'Mould parting line'
  }
}

function vents(p) {
  const dark = mat(0x20242a, {roughness:.43})
  const grille = mat(0x485051, {metalness:.38, roughness:.37})
  const duct = group(p,'Air duct')
  duct.rotation.x = Math.PI/2
  turn(duct,dark,0,0,0, [[.025,.024],[.022,.024],[.021,.011],[.021,.004],[.02245,.004]],32)
  rod(p,0x101216, 0,0,.016, 0,0,.018, .023,.023,28)
  for (let i=-5; i<=5; ++i) {
    const d = i*.00375, length = 2*Math.sqrt(.0216**2-d*d)
    box(p,grille, d,0,.0085, .00078,length,.0012)
    box(p,grille, 0,d,.0097, length,.00078,.0012)
  }
  // Intake behind the fan housing. Raised concentric ribs with a dark
  // recess between them read as open vents at a grazing angle.
  rod(p,dark, 0,0,.194, 0,0,.1995, .031,.030,32)
  for (let i=0; i<8; ++i) {
    const spoke = box(p,grille, 0,0,.2003, .058,.0011,.0016)
    spoke.rotation.z = i*tau/16
  }
  for (let i=0; i<5; ++i) {
    const r = .009+i*.0049, z = .2043-i*.00077
    turn(duct,grille,0,0,0, [[r,.2005],[r,z],[r-.0016,z],[r-.0016,.2005]],28)
  }
  rod(p,grille, 0,0,.200, 0,0,.205, .006,.005,20)
}

// X along the bowed grip, Z centre line, then half width and half depth.
const grip = [
  [28,130,28,43],[37,130,25,39],[43,130,22,34],[49,131,19,28],
  [57,133,17,23],[67,136,15.8,20.4],[82,138,15.2,19.3],
  [100,138,14.6,18.4],[117,136,14.4,17.6],[138,131,14,17.2],
  [161,123,13.8,17],[177,118,14.3,17.3],[189,115,15,18],
  [195,114,15.2,18.2],[198,114,14.8,17.8],[200,114,13.1,16.1],
  [201,114,10.4,13.4],[201,114,7,7]
]

function handle(p) {
  const enamel = mat(mint, {roughness:.24})
  const body = sheet(p,enamel,20,grip.length-1, (u,v,i,j) => {
    const [x,z,w,h] = grip[j], a = u*tau
    return [.001*x, -.001*w*signed(Math.sin(a),.85), .001*(z+h*signed(Math.cos(a),.85))]
  },.108,.18,true)
  body.name = 'Contoured mint handgrip'
  // Continue the barrel highlight over the flared root of the grip.
  const {position,normal} = body.geometry.attributes
  const n = new Vector3(), radial = new Vector3()
  for (let i=0; i<position.count; ++i) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)*1000
    if (x>.060) break
    const j = barrel.findIndex(([s],k) => k>1 && s>=z)
    const [s,r] = barrel[j], [prev,pr] = barrel[j-1]
    const slope = (r-pr)/(s-prev), radius = r+slope*(z-s)
    const gap = Math.hypot(x,y)*1000-radius
    const blend = Math.max(0,Math.min(.85,1-gap/14))
    radial.set(x,y,-slope*radius*.001).normalize()
    n.fromBufferAttribute(normal,i).lerp(radial,blend).normalize()
    normal.setXYZ(i,n.x,n.y,n.z)
  }
  const rim = mat(0x6bbd8e, {roughness:.41})
  sheet(p,rim,grip.length-5,1, (u,v,i) => {
    const [x,z,,h] = grip[i+3]
    return [x*.001,(v-.5)*.00055,(z+h+.06)*.001]
  },.15,.00055).name = 'Handle seam'

  const rubber = mat(0x27242a,{roughness:.48})
  const blue = mat(0x2687ce,{roughness:.26})
  for (const [x,z,w,angle,color] of [
    [.069,.115,.017,-.19,blue],[.105,.119,.031,.044,rubber],[.145,.1114,.031,.329,rubber]
  ]) {
    const seat = group(p, color===blue ? 'Cool shot' : x<.12 ? 'Heat rocker' : 'Speed rocker', x,0,z,angle)
    box(seat,0x394345, 0,0,.001, w+.002,.013,.005, .002,1)
    const button = box(seat,color, 0,0,-.0031, w,.011,.0075, .003,2)
    if (color!==blue) {
      button.rotation.y = .095
      for (const t of [.007,.0095,.012])
        box(seat,0x4c4950, t,0,-.00687-.095*t, .0008,.007,.00055)
    }
  }
}

function cord(p, dryer) {
  const rubber = mat(0x242128,{roughness:.44})
  const exit = new Vector3(.200,0,.114).applyEuler(dryer.rotation).add(dryer.position)
  const lead = group(p,'Hair dryer power cord',...exit.toArray())
  const axis = new Vector3(.855,-.099,-.509).normalize()
  const sleeve = group(lead,'Flexible strain relief')
  sleeve.quaternion.setFromUnitVectors(new Vector3(0,1,0),axis)
  turn(sleeve,rubber,0,0,0,[
    [.009,-.002],[.009,.003],[.010,.004],[.010,.007],[.008,.008],
    [.0065,.012],[.0054,.071],[.006,.073],[.006,.078],[.005,.080],[.003,.080]
  ],16)
  for (let i=0; i<5; ++i) {
    const z = .012+i*.005, r = .00725-i*.00013
    rod(sleeve,rubber, 0,z,0, 0,z+.002,0, r,r,12)
  }
  // Route the cord in room B coordinates before moving it into the group. The
  // loose S on the floor stays in front of the two books beside the chest.
  const offset = exit.clone().add(p.position)
  const knots = [
    [2.431,.6589,2.190],[2.451,.6588,2.180],[2.468,.6594,2.173],[2.483,.651,2.167],
    [2.493,.623,2.161],[2.490,.558,2.153],[2.480,.470,2.131],
    [2.486,.405,2.121],[2.479,.352,2.104],[2.491,.301,2.096],
    [2.494,.233,2.081],[2.483,.150,2.080],[2.489,.062,2.082],
    [2.488,.019,2.097],[2.488,.0055,2.117],[2.491,.0035,2.153],
    [2.503,.0035,2.188],[2.536,.0035,2.197],[2.556,.0035,2.164],
    [2.541,.0035,2.097],[2.550,.0035,2.066],[2.580,.004,2.058],
    [2.602,.009,2.078],[2.603,.015,2.112]
  ].map(a => new Vector3(...a).sub(offset))
  pipe(lead,rubber,[axis.clone().multiplyScalar(.079),...knots],.0035,116,8).name = 'Black flex'
  const plug = group(lead,'Moulded plug',...knots.at(-1).toArray())
  rod(plug,rubber, 0,0,-.004, 0,0,.014, .005,.008,12)
  box(plug,rubber, 0,0,.043, .043,.030,.063, .005,2)
  box(plug,0x15151b, 0,.0003,.070, .0435,.0305,.002, .0007,1)
  for (const s of [-1,1]) {
    box(plug,'brass',s*.00635,0,.082, .0016,.006,.017, .0006,1)
    box(plug,s<0 ? 0xaf4032 : 0x49444a, s*.007,.0152,.043, .009,.003,.013, .001,1)
  }
}

export function hairDryer(p) {
  const set = group(p,'Mint hair dryer and booklet',2.100,top,2.255)
  booklet(set)
  const dryer = group(set,'Mint hair dryer',0,.024981,0)
  // The nozzle and the motor sit on maple. The grip rests on 4 mm of paper.
  dryer.rotation.set(-.147828,.59,-.116794,'YXZ')
  shell(dryer)
  vents(dryer)
  handle(dryer)
  cord(set,dryer)
  return set
}
