import { Vector3 } from 'three'
import { box, group, mat, pipe, rod } from '../kit.js'
import { sheet, slab } from '../common/forms.js'

// The origin is the upper shelf lip. The front of the case projects out
// over it, but the centre of the rubber base stays inside the shelf.
function device(p) {
  const body = group(p,'Charcoal case',-.010,0,-.028,-.032)
  const shell = mat('plastic',{color:0x303239,roughness:.43})
  slab(body,'rubber',0,.004,0,.110,.008,.184,.009,.0016,3)
  slab(body,'black',0,.009,0,.112,.002,.186,.008,.0004,3)
  slab(body,shell,0,.020,0,.115,.020,.190,.009,.0025,4)
  slab(body,mat('plastic',{color:0x272930,roughness:.58}),
    0,.0304,0,.105,.0008,.180,.006,.0003,3)
  const recess = mat(0x0d0f13,{roughness:.55})
  for (let i=0;i<6;i++)
    box(body,recess,.006+i*.006,.019,.095,.0025,.010,.0006,.00028,1)
  box(body,'smoke',.0575,.018,-.059,.0009,.004,.019,.0004,1)

  // Short moulded strain relief on the near side.
  rod(body,'rubber',-.021,.016,.094,-.021,.016,.111,.0045,.0026,10)
  body.updateMatrix()
  return new Vector3(-.021,.016,.110).applyMatrix4(body.matrix)
}

function lead(p,start) {
  const tilt = .61, bevel = .00025
  // The low edge of the metal tip contacts the next shelf at 4.266 m.
  const rise = .00225*Math.cos(tilt)-bevel*Math.sin(tilt)
  const plug = group(p,'Loose plug',-.047,4.266-4.525+rise,.133)
  plug.rotation.set(0,.73,tilt,'YXZ')
  box(plug,'aluminum',.005,0,0,.010,.0045,.012,bevel,1)
  box(plug,'black',0,0,0,.0005,.0033,.0108)
  box(plug,'rubber',.019,0,0,.019,.008,.014,.0018)
  rod(plug,'rubber',.028,0,0,.041,0,0,.0038,.0021,10)
  for (const x of [.030,.033,.036]) {
    const r = .0042-(x-.028)*.13
    rod(plug,'rubber',x,0,0,x+.0011,0,0,r,r-.0002,8)
  }
  plug.updateMatrix()
  const end = new Vector3(.0405,0,0).applyMatrix4(plug.matrix)

  // The slack curls up beside the case, bows out, then doubles back
  // into the cubby. Keep the turn clear of the white shelf edge.
  pipe(p,'rubber',[start,[-.037,.017,.104],[-.058,.024,.144],[-.065,.029,.176],
    [-.055,.029,.185],[-.030,.023,.168],[-.004,.010,.122],[.012,-.006,.106],
    [.022,-.041,.091],[.028,-.078,.072],[.032,-.115,.062],[.033,-.174,.060],
    [.031,-.188,.063],[.015,-.209,.080],end],.00185,68,7)
}

// Two overlapping envelope folds wrap each short end. The return at the
// free edge gives the film a thin highlight above the tucked underlayer.
function folds(p,film,phase) {
  for (const side of [-1,1]) {
    const end = group(p,'Folded end',0,.015,side*.032,side<0 ? Math.PI : 0)
    for (const upper of [false,true]) {
      const flap = group(end,'Wrapper flap')
      if (!upper) flap.rotation.z = Math.PI
      const lift = upper ? .00095 : .00044
      const rows = [[-.00148,0],[-.0018,.39],[-.0018,.85],[-.00155,1],
        [.005,.58],[.011,.34],[.0135,-.22]]
      sheet(flap,film,10,rows.length-1,(u,v,i,j)=>{
        const [y,s] = rows[j], a = 2*u-1, slack = Math.min(1,2*(1-v))
        const ripple = Math.sin(a*13+phase+side+slack*3)+.55*Math.cos(a*22-slack*5)
        const x = a*(.0395-(.0135-y)*.86)
        return [x,y+slack*(.00055*a+.00021*ripple),lift*s+.00011*slack*ripple,
          x,j<3 ? lift*s : lift+y+.00155]
      })
    }
  }
}

function pack(p,x,z,yaw,color,phase) {
  const g = group(p,'Blue accessory pack',x,3.662,z,yaw)
  const film = mat('vinyl',{color,roughness:.46})
  box(g,film,0,.015,0,.082,.030,.064,.0022)
  folds(g,film,phase)

  // The pale band follows the rolled shoulders down both long edges.
  const wrap = [[.0412,.002],[.04135,.016],[.04135,.0278],[.0406,.0296],
    [.0388,.0305],[.019,.0305],[-.012,.0305],[-.0388,.0305],
    [-.0406,.0296],[-.04135,.0278],[-.04135,.016],[-.0412,.002]]
  const band = mat('vinyl',{color:0x8ab4de,roughness:.41})
  const length = [0]
  for (let i=1;i<wrap.length;i++)
    length.push(length[i-1]+Math.hypot(wrap[i][0]-wrap[i-1][0],wrap[i][1]-wrap[i-1][1]))
  sheet(g,band,wrap.length-1,5,(u,v,i)=>{
    const [px,y] = wrap[i]
    const wrinkle = y<.030 ? .0001*Math.sin(11*v+phase+i) : 0
    return [px,y+wrinkle,.036*v-.021+.019*px,length[i],.036*v]
  })
  slab(g,mat('paper',{color:0xe1e7ec}),-.003,.03072,-.003,.051,.00044,.023,.003,.0001,2)
}

export function electronics(parent) {
  const p = group(parent,'Storage · electronics')
  const top = group(p,'Wired device',5.36,4.525,0)
  lead(top,device(top))
  pack(p,5.304,.462,.048,0x5486c2,1)
  pack(p,5.298,.383,-.067,0x4569a8,3)
  return p
}
