// Writing desk with an open two-bay pedestal at the window end.
import { Path } from 'three'
import { block, box, group, mat, rod } from '../kit.js'
import { disc, extrude, pi, roundPlan, slab, tau, turn } from '../common/forms.js'

const top = .748, underside = .722, foot = .014
const bottomShelf = .09, middleShelf = .410

function worktop(p, face, edging, detailed) {
  // Extrusions run in the X,-Z plane. The two cap faces have long grain,
  // with a separate, slightly darker strip of maple around the rolled edge.
  const b = .0018, n = detailed ? 24 : 12
  const outline = roundPlan(1.308 - 2*b, .612 - 2*b, .011 - b)
  const hole = new Path()
  const x = 2.858, z = .066
  for (let i = 0; i < n; i++) {
    const a = tau*i/n
    const u = x - 3.236 + .030*Math.sin(a), v = .327 - z - .030*Math.cos(a)
    if (i) hole.lineTo(u,v)
    else hole.moveTo(u,v)
  }
  hole.closePath()
  outline.holes.push(hole)
  const board = extrude(p,face,outline,3.236,(top+underside)/2,.327,top-underside,b,detailed ? 5 : 2)
  board.material = [face,edging]
  board.name = 'Maple worktop · radiused edge band'
  block(p,3.236,(top+underside)/2,.327,1.308,top-underside,.612)

  // A flush liner leaves the centre open all the way through the board.
  const neck = .03 - b/Math.cos(pi/n), h = top - underside
  turn(p,'blackMetal',x,underside,z,[
    [.030,0],[neck,b],[neck,h-b],[.030,h],[.024,h],
    [.022,h-.002],[.022,.002],[.024,0],[.030,0]
  ],n).name = 'Recessed cable bushing'
}

function cam(p,x,y,z,sign) {
  const lock = group(p,'Plated cam lock',x,y,z)
  lock.rotation.z = -sign*pi/2
  disc(lock,'steel',0,0,0,.008,.0008,12,.0076)
  disc(lock,'aluminum',0,.0008,0,.0065,.0006,12,.0062)
  box(lock,'blackMetal',0,.00152,0,.009,.00024,.00135).rotation.y = sign*.54
}

function cabinetry(p,id,wood,edge,detailed) {
  const upright = mat('oak',{color:id === 'C' ? 0xdcb88a : 0xd4a66f,roughness:.42})
  const high = underside - foot, center = (underside+foot)/2
  for (const x of [2.603,3.515,3.869]) {
    // A rounded pass-through under the power strip on the bedside end.
    if (x === 2.603 && detailed) {
      const panel = roundPlan(high-.003,.563,.003)
      const slot = roundPlan(.036,.148,.017)
      const path = new Path(slot.getPoints(5).map(v => v.set(v.x+.66-center,v.y+.329-.166)))
      panel.holes.push(path)
      const side = extrude(p,upright,panel,x,center,.329,.022,.0015,3)
      side.rotation.z = pi/2
      // After tipping the extrusion, align the veneer with the upright.
      const tex = side.geometry.attributes.uv
      for (let i=0; i<tex.count; i++) tex.setXY(i,-tex.getY(i),tex.getX(i))
    } else {
      box(p,upright,x,center,.329,.022,high,.566,.0016,detailed ? 2 : 1)
    }
    for (const z of [.088,.57]) {
      // Only the two front pedestal glides sit on the edge of C's rug.
      const floor = id === 'C' && z > .27 && x > 2.756 ? .009 : 0
      disc(p,'rubber',x,floor,z,.009,foot-floor,detailed ? 10 : 6)
    }
    if (detailed) {
      const sign = x === 3.515 ? 1 : -1
      for (const z of [.091,.563]) cam(p,x+sign*.011,.696,z,sign)
    }
  }
  block(p,2.603,underside/2,.329,.022,underside,.566)
  block(p,3.692,underside/2,.329,.376,underside,.566)

  box(p,upright,3.692,center,.053,.332,high,.014)
  box(p,wood,3.692,(.069+foot)/2,.581,.332,.069-foot,.019,.001,1)
  for (const y of [bottomShelf,middleShelf]) {
    box(p,wood,3.692,y-.0105,.333,.332,.021,.546,.001,1)
    box(p,edge,3.692,y-.0105,.608,.332,.021,.004,.0012,detailed ? 2 : 1)
  }
  if (!detailed) return
  // Adjustable shelf pins and the vacant 32 mm drillings on either side.
  for (const sign of [-1,1]) for (const z of [.113,.561]) {
    const x = 3.692 - sign*.166, y = middleShelf - .024
    rod(p,'steel',x,y,z,x+sign*.010,y,z,.003,.003,8)
    for (const h of [-.032,.032]) {
      rod(p,0x765137,x,y+h,z,x+sign*.0004,y+h,z,.0025,.0022,7)
    }
  }
}

function shelfItems(p,id) {
  if (id === 'D') {
    group(p,'Spare paper roll',3.733,bottomShelf,.564)
    const cases = group(p,'Stacked pocket cases',3.74,middleShelf,.547,-.08)
    for (const i of [0,1]) {
      const c = group(cases,'Lidded case',.007*i,.023*i,.003*i,.17*i)
      slab(c,'plastic',0,.009,0,.118,.018,.089,.013,.0018,3)
      slab(c,i ? 'blackMetal' : 'steel',0,.0205,0,.120,.005,.091,.013,.001,3)
    }
    const tape = group(p,'Paper tape',3.615,middleShelf+.03,.568,.12)
    tape.rotation.z = pi/2
    turn(tape,'paper',0,0,0,[
      [.019,-.021],[.030,-.021],[.030,.021],[.019,.021],[.019,-.021]
    ],16)
  } else if (id === 'C') {
    // The chair obscures most of these cubbies. Keep the contents neutral.
    const file = group(p,'Linen storage box',3.69,bottomShelf,.383,-.024)
    box(file,mat('linen',{color:0xb9b7b1}),0,.089,0,.284,.178,.383,.004,2)
    box(file,'linen',0,.189,0,.293,.022,.392,.003,2)
    box(file,'steel',0,.124,.1925,.082,.033,.002,.0009,1)
    box(file,'paper',0,.124,.194,.074,.025,.001)
    const book = group(p,'Unmarked notebook',3.681,middleShelf,.451,.061)
    const cloth = mat('cotton',{color:0x67737b})
    box(book,'paper',0,.013,0,.204,.022,.273,.001,1)
    for (const y of [.001,.025]) box(book,cloth,0,y,0,.210,.002,.279,.0007,1)
    box(book,cloth,-.1035,.013,0,.003,.022,.279,.001,1)
  }
}

export function desk(parent,id) {
  const p = group(parent,'Writing desk · '+id)
  const detailed = id === 'D' || id === 'C'
  const maple = mat('maple',{color:id === 'C' ? 0xe6c99e : 0xdfb989,roughness:.39})
  const edge = mat('maple',{color:id === 'C' ? 0xd7b483 : 0xd1a473,roughness:.36})
  worktop(p,maple,edge,detailed)
  cabinetry(p,id,maple,edge,detailed)
  shelfItems(p,id)
  return p
}
