import {Path, Vector2} from 'three'
import {block, box, group, mat, rod} from '../kit.js'
import {disc, extrude, roundPlan, sheet, turn} from '../common/forms.js'

// Depth runs from the front hem towards the wall. The removable lid sits
// between the two end returns, with a 2 mm reveal on all four edges.
const midX=.1785, access=.464

function opening(plan,w,d,z,steps) {
  const points=roundPlan(w,d,.004).getPoints(steps)
  // extrude() folds the second drawing coordinate down onto -Z.
  for (const point of points) point.y-=z
  plan.holes.push(new Path(points))
}

function grille(p,paint,detail) {
  const steps=detail ? 2 : 1
  const lid=roundPlan(.305,1.063,.003)
  const rows=detail ? 10 : 7
  // Keep the open area nearly constant on the coarser punched sheet.
  // Slightly taper the square cuts to avoid collinear triangulation bridges.
  const slot=detail ? [
    [-.0033,-.029],[-.00165,-.032],[.00165,-.032],[.0033,-.029],
    [.0033,.029],[.00165,.032],[-.00165,.032],[-.0033,.029]
  ] : [[-.0046,-.0319],[.0046,-.0321],[.0046,.0321],[-.0046,.0319]]
  for (let bank=0;bank<6;bank++) for (let row=0;row<rows;row++) {
    const x=(row-(rows-1)/2)*.14/rows, z=(bank-2.5)*.145
    lid.holes.push(new Path(slot.map(([u,v])=>new Vector2(x+u,z+v))))
  }
  for (const z of [-access,access]) opening(lid,.135,.092,z,steps)
  extrude(p,paint,lid,midX,.7928,0,.0024,0,steps).name='Punched enamel outlet'

  // A recessed carrier supports the lid and the closed service hatch.
  // Only the open flue and the well for the dials pass through the carrier.
  const seat=roundPlan(.309,1.067,.002)
  opening(seat,.172,.820,0,steps)
  opening(seat,.129,.086,access,steps)
  extrude(p,0xb8b8b3,seat,midX,.7818,0,.0196,0,steps)
  box(p,paint,midX,.7927,-access,.131,.0022,.088,detail ? .0008 : 0,1)
  if (!detail) return

  // The folded heat exchanger is visible only through the slots, several
  // centimetres below the lid. The troughs meet the top of the dark chassis.
  const fold=[0,.0015,.019,.019]
  const fins=mat('steel',{color:0x737471,roughness:.62,metalness:.38})
  sheet(p,fins,1,144,(u,v,i,j)=>[
    midX+(u-.5)*.174,.74+fold[j%4],(.5-v)*.828
  ],.174,1.8).name='Folded convector fins'
}

function controls(p,detail) {
  const panel=group(p,'Recessed fan and temperature controls',midX,.772,access)
  box(panel,0xbdbeb9,0,-.016,0,.14,.032,.096)
  const knob=mat('plastic',{color:0xe4e1d7,roughness:.44})
  for (const side of [-1,1]) {
    const x=.031*side
    if (detail) {
      turn(panel,knob,x,0,0,[
        [.020,0],[.020,.003],[.0165,.004],[.015,.016],
        [.0135,.0175],[.00015,.0175]
      ],16)
      const count=side<0 ? 7 : 4
      for (let i=0;i<count;i++) {
        const angle=(i/(count-1)-.5)*4.2
        const color=side<0 && i===0 ? 0x527387 : side<0 && i===count-1 ? 0xa46650 : 0x595b59
        box(panel,color,x+.024*Math.cos(angle),.00016,.024*Math.sin(angle),
          .004,.00032,.0015).rotation.y=-angle
      }
    } else disc(panel,knob,x,0,0,.019,.0175,8,.014)
    const pointer=group(panel,'Dial index',x,.0178,0,side*.7)
    box(pointer,0x555756,.006,0,0,.013,.0006,.0018)
  }
}

export function radiator(parent,id) {
  const p=group(parent,'Window convector · '+id,4.494,0,.8025)
  const detail=id==='B' || id==='C' || id==='D', steps=detail ? 2 : 1
  const paint=mat('whiteMetal',{color:0xefefeb,roughness:.36})
  block(p,.1775,.397,0,.355,.794,1.115)

  // Recess the plinth clear of the coved wall base. The lower edge of the
  // front skin stops short of it, leaving a continuous intake in shadow.
  box(p,mat('whiteMetal',{color:0xdadad5}),.178,.0395,0,.322,.079,1.099,detail ? .002 : 0,1)
  box(p,0x464745,midX,.4095,0,.309,.661,1.067)
  box(p,paint,.344,.4365,0,.022,.715,1.063,detail ? .002 : 0,1)
  box(p,paint,.013,.446,0,.022,.696,1.063,.0025,steps)
  for (const side of [-1,1]) {
    box(p,paint,.1775,.4365,side*.5455,.355,.715,.024,.003,steps)
    for (const y of detail ? [.125,.759] : [.759]) {
      const z=side*.511
      rod(p,'steel',.002,y,z,.0004,y,z,.0046,.0036,detail ? 10 : 6)
      if (detail) box(p,0x535451,.00025,y,z,.0003,.001,.0057).rotation.x=.48*side
    }
  }
  grille(p,paint,detail)
  if(id==='B') {
    box(p,paint,midX,.7927,access,.131,.0022,.088,.0008,1).name='Closed control flap'
  } else controls(p,detail)
  return p
}
