import * as T from 'three'
import { ball, box, group, mat, mesh, pipe, rod } from '../kit.js'
import { disc, pi, sheet, tau, turn } from '../common/forms.js'

const { sin, cos } = Math
const enamel = mat('blackMetal', { color:0x20232a, roughness:.34 })
const pearl = mat('plastic', { color:0xf3f2ee, roughness:.27 })
const brass = mat('brass', { color:0xc7ad74, roughness:.25, metalness:.6 })
const honey = mat('plastic', { color:0xe5b734, roughness:.28, metalness:.21 })
const ink = mat('plastic', { color:0x53575b, roughness:.47 })
const navy = mat('plastic', { color:0x202c4d, roughness:.26 })

// One indexed mesh per weldment. Spend sections only on bends. The broad
// retaining lip has a rolled edge, while the floor and scallops are round wire.
function wirework(parent, draw) {
  const pos = [], normal = [], tex = [], index = []
  function run(points, radius, axis = 'z', closed = false, sides = 5) {
    const profile = radius ? Array.from({length:sides}, (_,i) =>
      [radius*cos(tau*i/sides),radius*sin(tau*i/sides)]) :
      [[.0024,.005], [.0014,.006], [-.0014,.006], [-.0024,.005],
       [-.0024,-.005], [-.0014,-.006], [.0014,-.006], [.0024,-.005]]
    const guide = new T.Vector3()
    guide[axis] = 1
    const path = points.map(p => new T.Vector3(...p))
    const count = path.length, n = profile.length
    let length = 0
    for (let i=0; i<count+(closed?1:0); i++) {
      const p = path[i%count]
      const a = path[(i+count-1)%count], b = path[(i+1)%count]
      const incoming = p.clone().sub(a).normalize(), outgoing = b.clone().sub(p).normalize()
      if (!closed && i===0) incoming.copy(outgoing)
      if (!closed && i===count-1) outgoing.copy(incoming)
      const t = incoming.clone().add(outgoing).normalize()
      const u = t.clone().cross(guide).normalize(), v = t.clone().cross(u)
      const miter = 1 / t.dot(incoming)
      if (i) length += p.distanceTo(a)
      const start = pos.length / 3
      for (let j=0; j<n; j++) {
        const [x,y] = profile[j]
        pos.push(...p.clone().addScaledVector(u,x*miter).addScaledVector(v,y))
        const nx = radius ? x : Math.sign(x)*(Math.abs(x)>.002?1:.18)
        const ny = radius ? y : Math.sign(y)*(Math.abs(y)>.005?1:.18)
        normal.push(...u.clone().multiplyScalar(nx).addScaledVector(v,ny).normalize())
        tex.push(j/n*(radius?tau*radius:.032), length)
        if (i) {
          const k = start + j, l = start + (j+1)%n
          index.push(k-n,l-n,k, k,l-n,l)
        }
      }
    }
  }
  draw(run)
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  g.setIndex(index)
  mesh(parent,enamel,g)
}

function hanger(parent) {
  // The inside of the saddle bears on the 21.2 mm shower arm 35 mm out
  // from the tile. Fold the shoulders back against the wall below the flange.
  const shoulder = sign => [[.059,1.465,.009],[.059,1.90,.009],[.056,1.918,.011],
    [.048,1.93,.015],[.021,1.961,.029],[.015,1.973,.034],[.0146,1.983,.035]]
    .map(([x,y,z]) => [sign*x,y,z])
  const arch = Array.from({length:15}, (_,i) =>
    [-.0146*cos(pi*i/14),2.016+.0146*sin(pi*i/14),.035])
  wirework(parent, run => {
    run([...shoulder(-1),...arch,...shoulder(1).reverse()],.004,'z',false,8)
    run([[-.059,1.48,.009],[-.059,1.33,.011],[-.059,1.292,.011],[-.056,1.28,.011],
      [-.046,1.276,.011],[.046,1.276,.011],[.056,1.28,.011],
      [.059,1.292,.011],[.059,1.33,.011],[.059,1.48,.009]],.0021,'z',false,6)
  })
  for (const x of [-.059,.059]) {
    turn(parent,enamel,x,1.465,.009,[
      [.0018,-.005],[.0031,-.005],[.0046,-.003],[.0046,.008],[.0038,.009]
    ],10)
    rod(parent,'rubber',x,1.327,0,x,1.327,.011,.012,.005,12)
  }
}

// Clockwise outline viewed from above. The lowest tray steps back at the
// right, where the soap rest is both narrower and shallower than the basket.
function outline(left,right,back,front) {
  return [[left+.015,back],[right-.015,back],[right-.005,back+.004],
    [right,back+.015],[right,front-.015],[right-.005,front-.004],
    [right-.015,front],[left+.015,front],[left+.005,front-.004],
    [left,front-.015],[left,back+.015],[left+.005,back+.004]]
}

function basket(parent, name, y, low = false) {
  const tray = group(parent,name,0,y,0)
  const left = low ? -.166 : -.178, right = low ? .041 : .178
  const front = low ? .117 : .134, back = .014, height = low ? .054 : .077
  wirework(tray, run => {
    const floor = outline(left,right,back,front)
    const rim = low ? [...outline(left,.166,back,.083).slice(0,7),
      [.065,.083],[.054,.086],[.039,.109],[.027,front], ...floor.slice(7)] : floor.slice()
    const rise = low ? .004 : .01
    if (!low) rim.splice(7,0,[.135,front],[.11,front],[.078,front],[.059,front],
      [-.105,front],[-.126,front],[-.144,front])
    run(rim.map(([x,z]) => [x,height+(z<front-.001 || x>.13 || x<-.14 ? rise :
      x>.10 || x<-.12 ? rise*.53 : 0),z]),0,'y',true)

    function grid(plan, bottom, rows) {
      const a = plan[9][0], b = plan[3][0], z = plan[6][1]
      run(plan.map(([x,z]) => [x,bottom-.003,z]),.0018,'y',true)
      for (let i=0; i<rows; i++) {
        const depth = back+.014+(z-back-.028)*i/(rows-1)
        run([[a,bottom-.00135,depth],[b,bottom-.00135,depth]],.00135,'z',false,6)
      }
      for (const j of [2,4,9,11]) {
        const [x,z] = plan[j]
        let end = [x,height+rise,z]
        if (low && ((bottom && j===11) || (!bottom && j===2))) end[2] = back
        if (low && bottom && j===9) end = [.047,height+rise,.097]
        if (low && !bottom && j===4) end[0] = .044
        run([[x,bottom-.003,z],end],.00145,'x')
      }
    }
    grid(floor,0,low?6:7)
    if (low) grid(outline(.046,.166,back,.083),.017,5)

    // Alternating flat sections and hairpin bends along the front wire.
    const loops = low ? 4 : 6, span = (right-left-.031)/loops
    const scallop = [[left,.009,front-.015],[left+.004,.009,front-.004],[left+.014,.009,front]]
    for (let i=0; i<loops; i++) {
      const x = left+.0155+(i+.5)*span
      scallop.push([x-.014,.009,front],[x-.010,.013,front])
      for (let k=0; k<=4; k++) {
        scallop.push([x-.010*cos(pi*k/4),.026+.010*sin(pi*k/4),front])
      }
      scallop.push([x+.010,.013,front],[x+.014,.009,front])
    }
    scallop.push([right-.014,.009,front],[right-.004,.009,front-.004],[right,.009,front-.015])
    run(scallop,.0012)
    if (low) run([[.041,.009,front-.015],[.041,.021,.09],[.048,.031,.083],
      [.149,.031,.083],[.161,.031,.079],[.166,.031,.068]],.0011)
  })
  return tray
}

// Keep the printed bands on the facets of the bottle, even at grazing angles.
// Angular ranges are specified in sixteenths of a turn about the bottle axis.
function print(p,m,r,base,h,from=-8,to=8,slope=0) {
  const n = to-from
  sheet(p,m,n,1,(u,v) => {
    const a = (from+u*n)*tau/16
    return [r*sin(a),base+h*v+slope*(u-.5),r*cos(a)]
  },r*tau*n/16,h)
}

function greenBottle(tray,x,z,yaw,light) {
  const g = group(tray,'Green shampoo',x,0,z,yaw)
  const green = mat('plastic',{color:0x10352b,roughness:.19})
  turn(g,green,0,0,0,[
    [0,.002],[.023,0],[.028,0],[.031,.003],[.032,.009],
    [.032,.148],[.031,.157],[.027,.166],[.019,.174],[.013,.177],[.013,.181]
  ])
  turn(g,'black',0,0,0,[
    [.013,.178],[.0145,.179],[.0145,.201],[.013,.203],[0,.203]
  ])
  print(g,0x424541,.01465,.196,.0011)
  print(g,light?0x364f29:0x2a4936,.03225,.039,.098)
  print(g,light?0x95ae46:0x547538,.0325,.041,light ? .017 : .008,-4,3,-.024)
  print(g,0x829055,.03253,.117,.003,-2,2)
  print(g,0x93a374,.03253,.11,.0014,-1,1)
  print(g,0x536840,.03253,.081,.012,-1,1)
}

function goldenBottle(tray,x,y,z,yaw,lying=false) {
  const g = group(tray,'Gold wrap and cap',x,y,z,yaw)
  if (lying) g.rotation.z = -pi/2
  const cream = mat('plastic',{color:0xd8cdae,roughness:.25})
  turn(g,cream,0,0,0,[
    [0,0],[.027,0],[.031,.003],[.032,.007],[.032,.105],
    [.031,.111],[.027,.117],[.019,.121],[.013,.122],[.013,.126]
  ])
  turn(g,brass,0,0,0,[
    [.014,.122],[.015,.123],[.014,.148],[.012,.15],[0,.15]
  ])
  print(g,honey,.03225,.014,.088)
  print(g,brass,.03245,.023,.002)
  print(g,0xf0d669,.03245,.071,.025,-3,2)
  print(g,0xae751d,.0326,.082,.003,-2,1)
  print(g,0x956324,.03245,.043,.005,-2,0)
  print(g,0x956324,.03245,.038,.002,-2,1)
  print(g,pearl,.03245,.03,.064,3,6)
}

function foamer(tray) {
  const g = group(tray,'White cleansing foam',.056,0,.079,-.23)
  turn(g,pearl,0,0,0,[
    [0,0],[.022,0],[.025,.003],[.025,.074],[.023,.079],[.022,.082],
    [.026,.083],[.026,.104],[.025,.106],[.014,.106],[.014,.132],
    [.013,.134],[0,.134]
  ])
  print(g,0xd1c7be,.02515,.055,.019)
  print(g,0xcbd042,.0252,.012,.01,-3,1)
  print(g,ink,.0252,.048,.0015,-2,2)
  print(g,0xb5aea4,.0261,.087,.001)
}

function ivoryPair(tray) {
  for (const [x,z,yaw] of [[-.135,.042,-.16],[-.143,.096,.22]]) {
    const g = group(tray,'Ivory wash',x,0,z,yaw)
    g.scale.z = .8
    turn(g,pearl,0,0,0,[
      [0,0],[.023,0],[.027,.004],[.026,.027],[.024,.067],[.027,.115],
      [.029,.125],[.028,.135],[.024,.14],[0,.14]
    ])
    turn(g,brass,0,0,0,[
      [.024,.14],[.024,.147],[.022,.156],[.016,.162],[.008,.166],[0,.167]
    ])
    print(g,ink,.028,.116,.003,-1,1)
    for (let i=0; i<4; i++) print(g,ink,.0244+i*.00025,.068+i*.004,.0018,-2,i===3?0:1)
  }
}

function tippedPump(tray) {
  // The pump is wedged between the upright square bottle and the tube.
  const g = group(tray,'Tipped pump dispenser',.07633,.01363,.05256)
  g.rotation.z = .78
  turn(g,pearl,0,0,0,[
    [0,0],[.021,0],[.024,.003],[.024,.084],[.023,.089],[.017,.094],
    [.013,.095],[.013,.104],[.008,.105],[.008,.117]
  ],12)
  disc(g,pearl,0,.116,0,.014,.008,12)
  box(g,pearl,-.02,.121,0,.042,.007,.011,.002,1)
  box(g,pearl,-.04,.118,0,.007,.011,.011,.002,1)
}

function tube(tray) {
  const g = group(tray,'Creased squeeze tube',.076,.05372,.098)
  g.rotation.z = 1.12
  turn(g,pearl,0,0,0,[
    [0,0],[.017,0],[.019,.002],[.019,.02],[.018,.021],[.016,.021]
  ],12)
  // The round shoulder flattens into an off-centre crimp over the bottle.
  const sections = [[.021,.017,.017],[.024,.021,.021],[.03,.022,.022],
    [.072,.023,.024],[.115,.016,.027],[.139,.012,.029],[.164,.002,.031],[.169,.001,.031]]
  const point = (a,j,extra=0) => {
    const [h,rx,rz] = sections[j]
    return [(rx+extra)*sin(a)+.004*sin(h*40),h,(rz+extra)*cos(a)]
  }
  sheet(g,pearl,16,sections.length-1,(u,v,i,j) => point(u*tau,j),.15,.148,true)
  box(g,pearl,.001,.169,0,.002,.002,.062)
  for (const [k,end,m] of [[0,3,0x99978d],[-1,3,ink],[-2,2,0x99978d]]) {
    sheet(g,m,1,end,(u,v,i,j) => point((k+u*.25)*tau/16,j+3,.00055),.002,.089)
  }
}

function tallBottle(tray) {
  const g = group(tray,'Square white bottle',.131,0,.048,-.04)
  box(g,pearl,0,.09,0,.079,.18,.056,.007,2)
  box(g,pearl,0,.193,0,.068,.031,.048,.003,1)
  box(g,0xa4a7aa,0,.093,.0281,.061,.134,.0004)
  box(g,0xe9e9e6,0,.093,.02845,.058,.131,.0004)
  for (const [y,w] of [[.141,.036],[.125,.023],[.122,.03],[.069,.037],[.065,.041]]) {
    box(g,0xbebdb6,0,y,.02875,w,.0016,.0004)
  }
}

function groomingHandle(tray,x,z,trim) {
  const g = group(tray,'Grooming handle',x,.0108,z)
  ball(g,navy,-.052,-.004,0,.0068,.0068,.0068,8)
  pipe(g,navy,[[-.052,-.004,0],[-.032,-.003,0],[.005,0,0],[.039,-.003,0]],.0068,6,8)
  pipe(g,pearl,[[-.049,-.003,.004],[-.022,-.001,.005],[.011,.001,.005],[.035,-.002,.004]],.0028,6,5)
  box(g,trim,.043,-.0013,0,.016,.019,.04,.003,1)
  box(g,ink,.05,.002,0,.004,.013,.035,.001,1)
  for (let i=0; i<4; i++) box(g,trim,-.044+.005*i,-.002,.006,.0018,.008,.002)
}

export function buildCaddy(parent) {
  const g = group(parent,'Hanging shower caddy',6.54,0,-.30)
  hanger(g)
  const upper = basket(g,'Upper bottle shelf',1.78)
  greenBottle(upper,-.14,.079,-.34,true)
  goldenBottle(upper,-.073,0,.085,.22)
  greenBottle(upper,-.006,.074,.28,false)
  foamer(upper)

  const middle = basket(g,'Middle bottle shelf',1.46)
  ivoryPair(middle)
  goldenBottle(middle,-.101,.03113,.098,0,true)
  tippedPump(middle)
  tube(middle)
  tallBottle(middle)
  groomingHandle(middle,.108,.10467,'chrome')

  const lower = basket(g,'Stepped soap basket',1.26,true)
  box(lower,mat('plastic',{color:0xdfdacf,roughness:.42}),-.098,.009,.05,.084,.018,.047,.0085,2)
  groomingHandle(lower,-.024,.088,brass)
  return g
}
