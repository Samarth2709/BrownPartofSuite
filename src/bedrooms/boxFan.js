import * as T from 'three'
import { box, group, mat, mesh, pipe, rod } from '../kit.js'
import { disc, extrude, pi, roundPlan, sheet, tau, turn } from '../common/forms.js'

// Both appliances face local -Z. The bedroom transform reflects the bay in D.
function upright(p, finish, shape, y, z, depth, bevel, segments) {
  const part = extrude(p, finish, shape, 0, y, z, depth, bevel, segments)
  part.rotation.x = pi/2
  return part
}

function guards(p, white) {
  // Each rib is a thin oval extrusion terminating inside the rolled frame.
  // Adjacent layers meet along their crowns, leaving the cells open to light.
  const pos = [], normals = [], tex = [], index = []
  function rib(vertical, offset, z, width, depth) {
    const excess = Math.max(0, Math.abs(offset)-.187)
    const span = .190 + Math.sqrt(.059**2-excess**2)
    const start = pos.length/3
    for (let i=0; i<=6; i++) {
      const a = i*tau/6, c = Math.cos(a), s = Math.sin(a)
      const nx = c/width, nz = s/depth, length = Math.hypot(nx,nz)
      for (const t of [-span,span]) {
        const v = offset + c*width
        pos.push(vertical ? v : t, vertical ? t : -v, z + s*depth)
        normals.push(vertical ? nx/length : 0, vertical ? 0 : -nx/length, nz/length)
        tex.push(i*tau*width/6,t)
      }
      if (i<6) {
        const k = start + 2*i
        index.push(k,k+1,k+2,k+2,k+1,k+3)
      }
    }
  }
  for (const sign of [-1,1]) {
    for (let i=-11; i<=11; i++) rib(true,i*.021,sign*.046,.00165,.0022)
    for (let i=-16; i<=16; i++) rib(false,i*.0145,sign*.043,.00087,.00158)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  g.setIndex(index)
  mesh(p,white,g).name = 'Open front and rear grilles'
}

function impeller(p) {
  const resin = mat('plastic',{color:0xe2e2db,roughness:.41})
  // Station radius, half chord and swept centreline. Cup each section across
  // the chord, easing the pitch outwards so the tips clear both guards.
  const stations = [
    [.043,.018,-.004], [.064,.025,-.005], [.091,.035,-.004],
    [.126,.044, .001], [.160,.047, .008], [.186,.043,.015],
    [.208,.034, .022], [.223,.023, .027], [.230,.014,.029],
    [.233,.007, .030], [.234,.001, .030]
  ]
  const blade = sheet(p,resin,14,stations.length-1,(u,v,i,j) => {
    const [r,half,sweep] = stations[j]
    const t = -Math.cos(tau*u), y = half*t
    const z = (.66-1.38*r)*y + .14*half*(1-t*t) - .00155*Math.sin(tau*u)
    return [r,sweep+y,z,r,y]
  },1,1,true)
  // Close the small end of the loft. The broad root runs into the hub.
  const tip = (stations.length-1)*15
  const indices = Array.from(blade.geometry.index.array)
  for (let i=1; i<13; i++) indices.push(tip,tip+i,tip+i+1)
  blade.geometry.setIndex(indices)
  blade.geometry.computeVertexNormals()
  blade.name = 'Swept paddle'
  for (let i=0; i<5; i++) {
    const paddle = i ? blade.clone() : blade
    paddle.rotation.z = 2.24 + tau*i/5
    if (i) p.add(paddle)
  }
  rod(p,resin,0,0,-.032,0,0,.027,.055,.059,32)
  rod(p,'whiteMetal',0,0,.026,0,0,.051,.064,.061,28)
  for (const side of [-1,1])
    box(p,'whiteMetal',side*.044,0,.037,.009,.489,.006,.001,1)
  turn(p,resin,0,0,0,[
    [.0002,.039],[.061,.039],[.063,.042],[.063,.048],[.060,.051],
    [.05,.052],[.047,.051],[.045,.052],[.04,.053],[.0002,.054]
  ],28).rotation.x = -pi/2
}

function housing(p, white) {
  const frame = roundPlan(.511,.511,.066)
  frame.holes.push(roundPlan(.489,.489,.055))
  upright(p,'whiteMetal',frame,0,0,.098,.0025,7).name = 'Rolled square casing'
  const bezel = roundPlan(.512,.512,.067)
  bezel.holes.push(roundPlan(.486,.486,.054))
  upright(p,white,bezel,0,-.048,.005,.0012,5)
  for (const s of [-1,1]) {
    for (const x of [-.187,0,.187])
      rod(p,'aluminum',x,s*.250,-.0502,x,s*.250,-.0515,.0036,.0031,8)
  }
  // Folded strap handle with a clear opening and a low rotary speed switch.
  pipe(p,white,[[-.077,.256,0],[-.071,.273,0],[-.054,.282,0],
    [0,.284,0],[.054,.282,0],[.071,.273,0],[.077,.256,0]],.0044,20,6)
  disc(p,0xaaa9a2,.134,.258,0,.021,.0018,16)
  disc(p,white,.134,.2598,0,.017,.016,16,.016)
  box(p,white,.134,.276,0,.009,.004,.031,.001,1).rotation.y = -.56
}

function column(parent) {
  const p = group(parent,'Dark column on sill',4.826,1.01,.384,pi/2)
  const satin = mat('plastic',{color:0x202126,roughness:.36})
  const trim = mat('plastic',{color:0x2b2c31,roughness:.255})
  const foot = turn(p,trim,0,0,0,[
    [.0002,0],[.125,0],[.132,.002],[.134,.006],[.134,.012],
    [.131,.016],[.121,.018],[.079,.022],[.0002,.022]
  ],32)
  foot.scale.z = .78
  // The bottom of the white fan is visible through the gap above the foot.
  const loop = roundPlan(.136,.106,.021)
  loop.holes.push(roundPlan(.097,.071,.012))
  upright(p,satin,loop,.073,0,.054,.003,4)
  const body = turn(p,satin,0,0,0,[
    [.0002,.111],[.063,.111],[.070,.113],[.074,.121],[.075,.138],
    [.075,.893],[.074,.922],[.071,.936],[.063,.946],[.053,.950],
    [.048,.950],[.0002,.950]
  ],24)
  body.scale.z = .76
  disc(p,trim,0,.949,0,.049,.003,20,.047).scale.z = .76

  // A narrow fluted outlet turns slightly toward the desk.
  const vent = group(p,'Recessed outlet',.022,.521,-.05265,-.245)
  box(vent,0x0e1014,0,0,0,.054,.678,.008,.003,2)
  for (const sign of [-1,1])
    box(vent,trim,.027*sign,0,-.004,.004,.676,.007,.0013,1)
  const count = 74
  sheet(vent,satin,1,4*count,(u,v,i,j) => {
    const step = Math.floor(j/4), k = j%4
    const y = (step-count/2)*.009 + [0,.0018,.003,.004][k]
    return [(.5-u)*.051,y,k===1||k===2 ? -.0068 : -.0035,.051*u,y]
  })
  for (let i=-2; i<=2; i++)
    box(vent,trim,i*.009,0,-.006,.0016,.668,.004)
}

function cable(p, fan) {
  const jacket = mat('plastic',{color:0xe7e4dc,roughness:.55})
  rod(fan,jacket,-.012,-.25,-.049,-.012,-.25,-.063,.005,.0036,10)
  const start = new T.Vector3(-.012,-.25,-.062).applyQuaternion(fan.quaternion).add(fan.position)
  // Hang over the rounded sill, touch the radiator cover, then drop past its
  // front edge and return into the narrow gap beside the window pier.
  pipe(p,jacket,[start,[4.844,1.023,.533],[4.821,1.015,.534],
    [4.809,1.010,.535],[4.79,.971,.534],[4.704,.85,.532],
    [4.625,.801,.528],[4.58,.7966,.52],[4.522,.7966,.504],
    [4.494,.797,.496],[4.484,.789,.49],[4.465,.718,.465],
    [4.417,.45,.383],[4.421,.133,.32],[4.437,.027,.291],
    [4.461,.005,.257],[4.479,.0027,.2485],[4.498,.0027,.2485],
    [4.688,.0027,.2485]],.00235,140,6)
    .name = 'White power lead'
}

export function boxFan(parent,id) {
  if (id !== 'D') return
  const p = group(parent,'Window fans · D')
  const white = mat('plastic',{color:0xeeede8,roughness:.365})
  // The right edge rides up onto the dark pedestal in the doorway view.
  const fan = group(p,'Box fan',4.941,1.281475,.537,pi/2)
  fan.rotateZ(.0749)
  housing(fan,white)
  guards(fan,white)
  impeller(fan)
  column(p)
  cable(p,fan)
  return p
}
