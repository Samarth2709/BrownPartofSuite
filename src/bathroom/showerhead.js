import * as T from 'three'
import { box, group, mat, mesh, pipe, uv } from '../kit.js'
import { disc, pi, sheet, signed, tau, turn } from '../common/forms.js'

const { sin, cos } = Math
const chrome = mat('chrome', { color:0xdde3eb, roughness:.155, metalness:.93 })
const satin = mat('chrome', { color:0xc7cfd8, roughness:.235, metalness:.87 })
const gasket = mat('black', { color:0x30363c, roughness:.55 })

// In each turned part +Y is the axis pointing into the stall, +Z points down.
function mount(parent, name, y, z = 0, pitch = 0) {
  const g = group(parent, name, 0, y, z)
  g.rotation.x = pi/2 + pitch
  return g
}

// The four staggered rows in the 1:56.88 frame. The dark floor of each
// nozzle sits below the lip, so the opening narrows when viewed obliquely.
function jets(head) {
  const sides = 8
  const rubber = [], bores = [], rims = [], holes = []
  const rings = [[.015,6,pi/12], [.025,12,0], [.035,12,pi/12], [.040,12,0]]
  for (const [radius, count, offset] of rings) {
    for (let i = 0; i < count; i++) {
      const a = tau*i/count + offset, x = radius*sin(a), z = radius*cos(a)
      const base = rubber.length/3, center = bores.length/3
      bores.push(x,.00035,z)
      for (let j = 0; j < sides; j++) {
        const u = sin(tau*j/sides), v = cos(tau*j/sides)
        const next = (j+1)%sides
        const b = base + j*4, c = base + next*4
        for (const [r,h] of [[.0022,-.0003],[.00186,.0013],[.0009,.00148],[.00072,.00035]]) {
          rubber.push(x+r*u,h,z+r*v)
        }
        for (let k = 0; k < 3; k++) rims.push(b+k,c+k,b+k+1, b+k+1,c+k,c+k+1)
        bores.push(x+.00072*u,.00035,z+.00072*v)
        holes.push(center,center+1+j,center+1+next)
      }
    }
  }
  for (const [points,index,finish] of [[rubber,rims,gasket],[bores,holes,0x101318]]) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points,3))
    g.setIndex(index)
    mesh(head,finish,uv(g))
  }
}

function shower(parent) {
  const arm = group(parent, 'Bent shower arm', 0, 2.016)
  const wall = mount(arm, 'Wall flange', 0)
  turn(wall,chrome,0,0,0,[
    [.038,0],[.038,.003],[.0373,.0048],[.035,.006],
    [.018,.008],[.013,.0115],[.0118,.012],[.0104,.012]
  ],32)

  // First 55 mm stay level for the hanging wire rack. The bend rises just
  // enough to return the spray outlet to the height of the wall connection.
  const pitch = 52*pi/180, reach = .202
  const joint = distance => [0, distance*sin(pitch), reach-distance*cos(pitch)]
  pipe(arm,chrome,[
    [0,0,.009],[0,0,.034],[0,0,.055],[0,.005,.073],
    [0,.033,.102],[0,.052,.122],[0,.056,.14],[0,.053,.153],
    joint(.059),joint(.050)
  ],.0106,27,16)

  const head = mount(arm, 'Round spray face', 0, reach, pitch)
  turn(head,chrome,0,0,0,[
    [.0102,-.058],[.0128,-.058],[.0138,-.057],[.0138,-.044],
    [.0129,-.0425],[.0101,-.042],[.0106,-.039],[.0092,-.035]
  ],24)
  turn(head,chrome,0,0,0,[
    [.008,-.0375],[.013,-.0375],[.014,-.036],[.015,-.031],
    [.021,-.026],[.034,-.020],[.044,-.016],[.049,-.012],
    [.0506,-.009],[.0508,-.002],[.0503,-.0005],[.049,.00055],
    [.0475,.00055],[.0467,-.0005],[.0467,-.003]
  ],40)
  // A satin insert set inside the rolled chrome edge.
  disc(head,mat('chrome',{color:0xa9b2ba,roughness:.37,metalness:.48}),
    0,-.002,0,.0475,.002,40)
  jets(head)
}

function lever(mixer) {
  // Cross sections down the cast lever, from the bulb over the hub to the
  // rolled finger end. The lower grip bows slightly away from the wall.
  const sections = [
    // drop, projection, half width, half depth
    [-.020,.070,.0002,.0002],[-.019,.070,.006,.007],
    [-.015,.071,.013,.014],[-.008,.072,.018,.018],
    [0,.073,.019,.019],[.009,.074,.0185,.018],[.017,.076,.0165,.015],
    [.026,.079,.014,.012],[.040,.082,.013,.011],
    [.058,.084,.013,.011],[.065,.084,.0125,.0107],
    [.069,.084,.010,.009],[.072,.084,.005,.005],[.0728,.084,.0002,.0002]
  ]
  sheet(mixer,chrome,20,sections.length-1,(u,v,i,j) => {
    const [z,y,w,d] = sections[j]
    return [-w*signed(sin(tau*u),.8),y+d*signed(cos(tau*u),.8),z,.095*u,z]
  },1,1,true)
}

function mixer(parent) {
  const g = mount(parent, 'Shower mixer', 1.123)
  turn(g,chrome,0,0,0,[
    [.088,0],[.0889,.002],[.0889,.007],[.088,.0105],
    [.086,.013],[.082,.015],[.079,.0155],[.078,.0155]
  ],48)
  turn(g,satin,0,0,0,[
    [.078,.0155],[.060,.0155],[.043,.014],[.033,.0145],
    [.030,.016],[.029,.018],[.026,.018]
  ],48)
  // Opposed retaining screws on the shallow dish.
  for (const side of [-1,1]) {
    const x = .027*side, z = .024*side
    disc(g,gasket,x,.014,z,.0045,.0008,16)
    disc(g,chrome,x,.0147,z,.004,.0016,16,.003)
    box(g,gasket,x,.01635,z,.0046,.0002,.00085).rotation.y = .54*side
  }

  // Fine markings on the flat index band, with a break below the stop.
  const ink = mat('black', { color:0x47515b, roughness:.4 })
  for (const [z,w] of [[-.072,.016],[-.068,.013]]) box(g,ink,0,.0156,z,w,.00024,.00155)
  for (const [start,end,width] of [[1.03,1.12,.0028],[1.2,2.83,.00085],[2.91,2.99,.0028]]) {
    sheet(g,ink,Math.ceil((end-start)*15),1,(u,v) => {
      const a = start+u*(end-start), r = .069+width*(v-.5)
      return [r*sin(a),.01569,-r*cos(a)]
    },.069*(end-start),width)
  }

  turn(g,satin,0,0,0,[
    [.027,.016],[.027,.022],[.0255,.026],[.024,.027],
    [.024,.039],[.0234,.040],[.020,.0405]
  ],32)
  disc(g,gasket,0,.040,0,.021,.0025,28)
  turn(g,chrome,0,0,0,[
    [.019,.042],[.021,.042],[.022,.043],[.022,.051],
    [.021,.059],[.019,.065],[.015,.069],[.009,.070]
  ],32)
  lever(g)
}

export function buildShowerHead(parent) {
  const fixture = group(parent, 'Chrome shower fittings', 6.54, 0, -.30)
  shower(fixture)
  mixer(fixture)
  return fixture
}
