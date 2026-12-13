import { Path } from 'three'
import { box, group, mat, pipe, rod } from '../kit.js'
import { disc, extrude, pi, roundPlan, slab } from '../common/forms.js'

// X and Z are room coordinates for the leads. Heights are above the maple.
const row = .133, face = .0335

function strip(p, shell, trim) {
  const g = group(p,'Four-way power strip',2.705,0,row)
  for (const x of [-.078,.078]) box(g,'rubber',x,.0007,0,.014,.0014,.039)
  slab(g,trim,0,.0062,0,.198,.0096,.055,.008,.0016,3)
  slab(g,0x9e9f9b,0,.0114,0,.196,.0008,.053,.007,0,2)
  slab(g,shell,0,.0219,0,.2,.0202,.057,.009,.0027,4)
  for (const x of [-.074,-.031,.014])
    slab(g,trim,x,.03275,0,.035,.0015,.038,.006,.00045,2)

  // Recess the two blade slots and ground in the unoccupied socket.
  const plate = roundPlan(.034,.037,.0055)
  for (const sign of [-1,1]) {
    const x = sign*.00635, h = sign < 0 ? .0039 : .0032
    const slot = new Path()
    slot.moveTo(x-.001,-.004-h)
    slot.lineTo(x+.001,-.004-h)
    slot.lineTo(x+.001,-.004+h)
    slot.lineTo(x-.001,-.004+h)
    slot.closePath()
    plate.holes.push(slot)
  }
  const ground = new Path()
  ground.absarc(0,.008,.00265,0,2*pi,false)
  plate.holes.push(ground)
  box(g,'rubber',.057,.0321,0,.022,.0002,.026)
  extrude(g,trim,plate,.057,.03285,0,.0013,.00025,3)
  box(g,'rubber',.084,.03265,0,.016,.0013,.026,.00055,1)
  box(g,mat('plastic',{color:0xa83227,roughness:.27}),
    .084,.0347,0,.013,.003,.023,.0012,2).rotation.x = -.087
}

function supply(p, trim) {
  const g = group(p,'Power strip lead')
  rod(g,trim,2.805,.017,row,2.821,.017,row,.007,.0047,10)
  for (let i=0;i<3;i++) {
    const x = 2.808+i*.004, r = .0072-i*.00055
    rod(g,trim,x,.017,row,x+.0014,.017,row,r,r-.0002,10)
  }
  // Turn down inside the 44 mm clear bore of the desk's cable bushing.
  pipe(g,trim,[
    [2.820,.017,row],[2.835,.016,.132],[2.849,.012,.125],
    [2.856,.008,.110],[2.858,.006,.090],[2.858,.004,.079],
    [2.858,-.002,.070],[2.858,-.012,.066],[2.858,-.017,.066]
  ],.0042,26,8).name = 'Feed into desk port'
  // A dark rubber cable stop sits just inside the bushing's lower lip.
  disc(g,'rubber',2.858,-.024,.066,.022,.003,24,.0218)
  disc(g,'black',2.858,-.021,.066,.008,.005,12,.006)
}

function monitorPlug(p) {
  const g = group(p,'Moulded monitor plug',2.631,face,row)
  slab(g,'black',0,.0015,0,.032,.003,.035,.008,.0009,2)
  box(g,'rubber',0,.018,0,.028,.030,.029,.005,2)
  disc(g,'rubber',0,.033,0,.0057,.018,10,.0035)
  for (let i=0;i<4;i++)
    disc(g,'black',0,.035+i*.0035,0,.0061-.00046*i,.0015,10)

  // Pick up monitor.js at (2.742, .754, .075), following the last tangent.
  // A short overlap closes the joint between the two open tube ends.
  pipe(p,'rubber',[
    [2.7425,.00597,.07466],[2.730,.0068,.083],[2.708,.008,.091],
    [2.660,.011,.081],[2.620,.028,.065],[2.605,.064,.072],
    [2.605,.113,.094],[2.614,.139,.114],[2.625,.139,.127],
    [2.631,.113,row],[2.631,.084,row]
  ],.0028,56,8).name = 'Monitor lead return'
}

function adapter(p, dark, body, jacket) {
  const h = dark ? .052 : .042, w = dark ? .035 : .045
  const g = group(p,dark ? 'Dual port charger' : 'White cube charger',
    dark ? 2.674 : 2.719,face,row)
  box(g,body,0,.003,0,w-.002,.006,.043,.0024,2)
  box(g,body,0,(h+.006)/2,0,w,h-.006,.046,.005,3)
  if (dark) {
    box(g,'steel',0,h+.0002,.009,.014,.0004,.006)
    box(g,'black',0,h+.00045,.009,.0124,.0002,.0046)
    box(g,0x667993,0,h+.0006,.010,.011,.0002,.0016)
  }
  const z = dark ? -.006 : 0
  box(g,'steel',0,h+.0004,z,.012,.0008,.006)
  box(g,body,0,h+.0078,z,.012,.014,.0065,.0017,2)
  disc(g,jacket,0,h+.0148,z,.00295,.007,8,.00235)
}

function tip(p, x, z, yaw, body, jacket) {
  const g = group(p,'USB-C end',x,.0035,z,yaw)
  rod(g,jacket,0,0,0,.007,0,0,.0023,.0029,8)
  box(g,body,.015,0,0,.016,.007,.012,.0023,2)
  box(g,'aluminum',.0262,0,0,.0064,.00265,.0084,.0011,2)
  box(g,'black',.02945,0,0,.0001,.0018,.0071)
}

function leads(p, white, flex) {
  const graphite = mat('plastic',{color:0x292a30,roughness:.4})
  const braid = mat('cotton',{color:0x343338,roughness:.69})
  adapter(p,true,graphite,braid)
  adapter(p,false,white,flex)

  // The dark loop passes behind the pale flex, then curls back on the desk.
  pipe(p,braid,[
    [2.674,.107,.127],[2.680,.118,.124],[2.700,.121,.122],
    [2.737,.111,.139],[2.766,.083,.163],[2.787,.049,.183],
    [2.799,.012,.188],[2.797,.0035,.198],[2.778,.0026,.210],
    [2.744,.0026,.214],[2.729,.0027,.201],[2.735,.003,.184],
    [2.753,.0035,.179]
  ],.00225,74,7).name = 'Braided charging cable'
  tip(p,2.7525,.179,.06,graphite,braid)
  pipe(p,flex,[
    [2.719,.097,row],[2.716,.108,.141],[2.704,.110,.158],
    [2.666,.094,.176],[2.631,.067,.187],[2.611,.031,.196],
    [2.606,.006,.212],[2.607,.00232,.229],[2.611,.0022,.253],
    [2.620,.0023,.271],[2.640,.0035,.282]
  ],.0019,56,6).name = 'Loose white charging cable'
  tip(p,2.6395,.2818,-.36,white,flex)
}

function accessories(p) {
  const pack = group(p,'Mint packet',2.673,0,.224,.25)
  const green = mat('paper',{color:0x409859,roughness:.46})
  const foil = mat('vinyl',{color:0x83c478,roughness:.37})
  box(pack,green,0,.0072,0,.081,.014,.048,.002,2)
  for (const sign of [-1,1])
    box(pack,foil,sign*.039,.0073,0,.0045,.0146,.047,.0011,1)
  for (const x of [-.012,.004,.017])
    box(pack,x===.004 ? 'paper' : foil,x,.01435,0,.009,.0003,.044).rotation.y = -.64

  const c = group(p,'Pocket earbud case',2.753,0,.259,-.37)
  const satin = mat('plastic',{color:0x303035,roughness:.46})
  slab(c,satin,0,.011,0,.063,.022,.038,.017,.006,4)
  slab(c,'black',0,.0225,0,.060,.001,.035,.016,0,3)
  slab(c,satin,0,.029,0,.063,.012,.038,.017,.0046,4)
  box(c,'black',0,.022,.0187,.018,.003,.001,.00045,1)
}

export function charger(parent,id) {
  if (id !== 'D') return
  const p = group(parent,'Bedside desk charging station · D',0,.748,0)
  const white = mat('plastic',{color:0xf1f0ed,roughness:.31})
  const flex = mat('plastic',{color:0xdcdcd7,roughness:.55})
  strip(p,white,flex)
  supply(p,flex)
  monitorPlug(p)
  leads(p,white,flex)
  accessories(p)
  return p
}
