import { CircleGeometry, DoubleSide, PlaneGeometry } from 'three'
import { box, group, mat, mesh, rod, uv } from '../kit.js'
import { disc, pi, sheet, signed, slab, tau, turn } from '../common/forms.js'

const { sin, cos } = Math

function enamel(color, roughness = .2, metalness = .12) {
  return mat(color, { roughness, metalness })
}

// A heavy clear foot and a small air gap above the tinted inner reservoir
// leave the silhouettes of the glass edges visible against the maple.
function flacon(p, name, x, z, yaw, w, h, d, color, tint) {
  const g = group(p, name, x, 0, z, yaw)
  if (tint) {
    const shell = mat('glass', { color: tint, opacity: .33, roughness: .095, metalness: .18 })
    box(g, shell, 0,h/2,0, w,h,d, .0036,2)
    box(g, enamel(color,.14,.26), 0,h/2+.002,0, w-.006,h-.013,d-.005, .004,2)
    box(g, enamel(tint,.17,.36), 0,.002,0, w-.003,.003,d-.003, .001,1)
    disc(g, 'steel', 0,h-.005,0, .006,.007,12)
  } else {
    box(g, enamel(color,.155,.25), 0,h/2,0, w,h,d, .003,2)
  }
  return g
}

function stopper(g, h, r, top, finish, trim) {
  disc(g, trim, 0,h,0, r*.75,.004,14)
  turn(g, finish, 0,h+.004,0, [
    [0,0],[r-.001,0],[r,.001],[r,top-.001],[r-.001,top],[0,top]
  ],16)
  disc(g, trim, 0,h+.006,0, r+.00025,.0012,16)
}

function colognes(p) {
  const nickel = enamel(0xd9d5cd,.21,.79), gold = enamel(0xe0bd72,.27,.71)
  const obsidian = enamel(0x191a21,.17,.24)
  const violet = flacon(p,'Amethyst glass',1.629,2.396,.47, .057,.102,.024, 0x756399,0xc3b7ea)
  box(violet, nickel, 0,.103,0, .055,.004,.023, .001,1)
  stopper(violet,.105,.011,.019,nickel,'chrome')

  const blue = flacon(p,'Midnight lacquer',1.622,2.348,.43, .055,.103,.024, 0x1c3041)
  box(blue, 'smoke', 0,.103,0, .054,.004,.023, .001,1)
  stopper(blue,.105,.0115,.018,obsidian,nickel)
  box(blue, enamel(0x284d68), 0,.067,-.0122, .042,.024,.0005)
  box(blue, nickel, 0,.067,-.01255, .018,.0009,.0003)

  const aqua = flacon(p,'Fluted aqua flask',1.634,2.306,-.045, .066,.086,.029, 0x38abd1,0x9edff5)
  // The square cap is the full width of the bottle. Flutes turn the corner
  // across its top and catch the window in the steep view from the door.
  const ice = enamel(0xa1cedb,.125,.39)
  box(aqua, ice, 0,.101,0, .065,.030,.028, .0016,1)
  const ridge = [[-.014,.088],[-.014,.115],[-.013,.116],[.013,.116],[.014,.115],[.014,.088]]
  sheet(aqua, enamel(0xc2e4eb,.16,.41),42,ridge.length-1,(u,v,i,j) => {
    const [z,y] = ridge[j], f = i%3 === 1 ? .0014 : .00015
    return [(.5-u)*.062, y+(j===2||j===3 ? f : 0), z+(j<2 ? -f : j>3 ? f : 0)]
  },.062,.082)
  box(aqua, nickel, 0,.086,0, .065,.0015,.0292, .0005,1)
  for (let i=0; i<7; i++) {
    box(aqua, ice, -.0327,.014+i*.009,0, .0012,.0017,.024)
  }

  const clear = flacon(p,'Pale eau de toilette',1.623,2.268,-.148, .059,.081,.024, 0xe1dac0,0xeee8d9)
  stopper(clear,.081,.012,.017, nickel, gold)
  disc(clear, gold, 0,.102,0, .005,.00045,12)
  box(clear, 'paper', 0,.05,-.01215, .033,.021,.00045)
  box(clear, gold, 0,.05,-.0125, .011,.001,.0003)

  const onyx = flacon(p,'Smoked atomizer',1.637,2.230,.04, .059,.075,.025, 0x262629)
  slab(onyx,'smoke',0,.077,0,.058,.006,.024,.011,.001,3)
  turn(onyx, obsidian, 0,.08,0, [
    [0,0],[.012,0],[.012,.011],[.011,.016],[.008,.021],[.004,.023],[0,.023]
  ],16)
  disc(onyx,'steel',0,.083,0,.01225,.0018,16)
  rod(onyx,nickel,0,.094,-.010,0,.094,-.012,.0016,.0016,8)
  box(onyx,'smoke',0,.039,-.0126,.046,.056,.0005)

  const pearl = flacon(p,'Frosted lotion',1.634,2.191,.075, .052,.080,.029, 0xebe7dc,0xdbe5e2)
  stopper(pearl,.080,.015,.017,enamel(0x726c85,.39),nickel)
  const roll = group(p,'Travel vial',1.692,0,2.203)
  disc(roll, nickel, 0,0,0,.008,.051,12)
  disc(roll, gold, 0,.051,0,.0083,.026,12,.0078)
  disc(roll, 'smoke', 0,.050,0,.0081,.0012,12)
}

function grooming(p) {
  const dark = enamel(0x16171a,.26), alloy = enamel(0x93928e,.21,.72)
  const bottle = flacon(p,'Black glass splash',1.657,2.470,.47,.076,.126,.044,0x1b191b)
  box(bottle, alloy, 0,.127,0, .074,.005,.043, .002,2)
  stopper(bottle,.1295,.014,.022,dark,'steel')
  box(bottle, 'smoke', 0,.075,-.022, .046,.047,.0007)
  for (const [y,w] of [[.084,.022],[.08,.014],[.063,.027]]) {
    box(bottle, alloy, 0,y,-.0225, w,.001,.0004)
  }
  const pump = group(p,'Pump dispenser',1.681,0,2.542,.3)
  box(pump, dark, 0,.064,0, .047,.128,.041, .006,2)
  box(pump, 'black', 0,.128,0,.046,.017,.040,.004,1)
  disc(pump,dark,0,.136,0,.013,.012,14)
  disc(pump,'steel',0,.148,0,.005,.011,10)
  box(pump,dark,-.009,.162,0,.04,.008,.015,.003,2)
  box(pump,'smoke',-.027,.157,0,.005,.006,.010,.001,1)

  const stick = group(p,'Oval stick',1.734,0,2.416,-.36)
  const shell = turn(stick, enamel(0x3a3938,.29), 0,0,0, [
    [0,0],[.026,0],[.029,.004],[.029,.083],[.027,.089],[0,.089]
  ],16)
  shell.scale.z = .59
  disc(stick, alloy,0,.079,0,.0293,.003,16).scale.z = .6
  disc(stick, 'smoke',0,.082,0,.0295,.032,16,.028).scale.z = .61
  disc(stick, alloy,0,.114,0,.028,.002,16,.026).scale.z = .61

  const mist = group(p,'White travel mist',1.751,0,2.467)
  turn(mist,'plastic',0,0,0,[
    [0,0],[.014,0],[.016,.003],[.016,.083],[.014,.09],[.008,.094],[.008,.099],[0,.099]
  ],12)
  disc(mist, 'whiteMetal',0,.098,0,.009,.017,12)
  disc(mist, 'plastic',0,.115,0,.006,.011,12)
  rod(mist,'steel',0,.121,-.005,0,.121,-.0065,.001,.001,6)
  const balm = group(p,'Honey yellow balm',2.014,0,2.548)
  disc(balm, enamel(0xd29a38,.35),0,0,0,.019,.108,16,.018)
  disc(balm, enamel(0xf2c454,.35),0,.108,0,.019,.033,16,.018)
  disc(balm, 0xf3d589,0,.100,0,.0184,.003,16)
}

function succulent(p) {
  const pot = group(p,'Porcelain planter',1.618,0,2.568)
  turn(pot,'porcelain',0,0,0,[
    [0,0],[.019,0],[.019,.002],[.025,.005],[.028,.014],[.029,.032],
    [.028,.034],[.025,.034],[.024,.031],[.024,.023]
  ],18)
  disc(pot,0x46392b,0,.023,0,.024,.006,14,.0245)
  for (let k=0; k<19; k++) {
    const a = k*2.4, t = k/18, length = .026-.019*t, rise = .011+.016*t
    const leaf = mat([0x839356,0x9ca76b,0x697d41,0xa3aa72][k%4], {side: DoubleSide, roughness:.66})
    sheet(pot,leaf,2,4,(u,v) => {
      const side = (2*u-1)*(.00045+.009*sin(pi*v)**.7)*(1-.45*t)
      const r = (.09+.91*v)*length
      return [r*sin(a)+side*cos(a), .028+rise*v+.003*sin(pi*v)+Math.abs(side)*.32,
        r*cos(a)-side*sin(a)]
    },.016,.029)
  }
}

function artwork(p, large) {
  const w = large ? .246 : .220, h = large ? .292 : .196
  const z = large ? 2.553 : 2.504, lean = large ? .128 : .176
  const easel = group(p,large ? 'Terracotta hills' : 'Small coastal print',large ? 1.852 : 1.831,0,z)
  const frame = group(easel,'Tilted frame',0,.005*sin(lean))
  frame.rotation.x = lean
  const rim = large ? 'steel' : enamel(0xb96551,.41)
  box(frame,rim,0,h/2,0,w,h,.01,.001,1)
  box(frame,mat('paper',{color:large ? 0xe2dacf : 0xede2bd}),0,h/2,-.0052,w-.008,h-.008,.00065)
  // Folding stand in the shallow space between the two frames.
  const foot = large ? .042 : .034, height = .44*h, dz = foot-height*Math.tan(lean)-.005
  const support = box(easel,0x54453c,0,height/2,foot-dz/2,.049,Math.hypot(height,dz),.003)
  support.rotation.x = -Math.atan2(dz,height)
  support.position.y += .0015*Math.sin(-support.rotation.x)

  // Original cut-paper landscapes. Successive contours put a warm disc
  // behind the hills and keep the smaller cool print inside a wide mat.
  const width = large ? .223 : .141, heightArt = large ? .27 : .099
  const print = group(frame,'Layered paper',large ? 0 : .009,h*.54-(large ? .011 : 0),-.0058)
  function paper(geometry,color,x,y,z) {
    const face = mesh(print,mat('paper',{color}),uv(geometry),x,y,z)
    face.rotation.y = pi
  }
  paper(new PlaneGeometry(width,heightArt),large ? 0xe5ab89 : 0xb5ccda,0,0,0)
  paper(new CircleGeometry(large ? .039 : .013,24),large ? 0xf7c256 : 0xf4e1b9,
    large ? -.039 : .029,heightArt*.26,-.0003)
  const hues = large ? [0xb45340,0x693d44,0x33464b,0x893f31] : [0x637888,0x405669,0x94a8af,0xd2b08a]
  for (let k=0; k<4; k++) {
    sheet(print,mat('paper',{color:hues[k]}),20,1,(u,v) => {
      const wave = .72*cos(u*7+k*3)+.28*sin(17*u+k)
      const level = .66-k*.124+wave*(large ? .215 : .125)/(k*.55+1)
      return [width*(.5-u),heightArt*(level*v-.50),-.0006-.0003*k]
    },width,heightArt)
  }
  if (!large) {
    for (let i=0;i<3;i++) paper(new CircleGeometry(.004+i*.001,10),[0xd57b50,0xe2a85e,0xc37051][i],
      -.082+.009*i,-.058-.004*cos(i*3),-.00045*i)
  }
  const glass = mesh(frame,mat('glass',{opacity:.054}),uv(new PlaneGeometry(w-.008,h-.008)),0,h/2,-.0077)
  glass.rotation.y = pi
  for (const s of [-1,1]) {
    box(frame,rim,0,h/2+s*(h/2-.0021),-.0068,w,.0042,.004,.0006,1)
    box(frame,rim,s*(w/2-.0021),h/2,-.0068,.0042,h-.0084,.004,.0006,1)
  }
}

function headphones(p) {
  const stand = group(p,'Headphone stand',1.862,0,2.312)
  const band = enamel(0x282a2c,.32,.33), leather = enamel(0x1e1e21,.55,.03)
  turn(stand,'blackMetal',0,0,-.023,[
    [0,0],[.055,0],[.057,.003],[.056,.009],[.048,.012],[.009,.014],[0,.014]
  ],20).scale.z = .825
  disc(stand,'blackMetal',0,.012,0,.005,.224,10)
  box(stand,band,0,.238,0,.03,.008,.052,.003,1)
  box(stand,'rubber',0,.244,0,.024,.004,.042,.001,1)

  const set = group(stand,'Over-ear headphones',0,.157,0,.22)
  // Sweep both the outer spring and its shorter padded underside along
  // concentric arcs. The radius of the inside crown meets the saddle.
  function arch(m,r,span,steps) {
    const profile = [[.014,.008],[-.014,.008],[-.017,.006],[-.017,.002],
      [-.014,0],[.014,0],[.017,.002],[.017,.006],[.014,.008]]
    sheet(set,m,steps,8,(u,v,i,j) => {
      const [z,dr] = profile[j], a = (2*u-1)*span
      return [(r+dr)*sin(a),(r+dr)*cos(a),z]
    },span*2*r,.08)
    for (const sign of [-1,1]) {
      const a = sign*span
      sheet(set,m,3,1,(u,v,i,j) => {
        const k = sign>0 ? i : 3-i
        const [z,dr] = profile[j ? 3+k : (10-k)%8]
        return [(r+dr)*sin(a),(r+dr)*cos(a),z]
      },.034,.008)
    }
  }
  arch(band,.097,1.395,18)
  arch(leather,.089,.89,12)
  for (const s of [-1,1]) {
    box(set,'steel',s*.099,.012,0,.004,.029,.020,.001,1).rotation.z = s*.11
    box(set,band,s*.102,-.004,0,.009,.022,.023,.003,1)
    const cup = group(set,'Swivel cup',s*.087,-.020,0)
    cup.rotation.z = -s*(pi/2-.115)
    cup.scale.z = .84
    turn(cup,band,0,0,0,[
      [0,0],[.04,0],[.043,.002],[.043,.009],[.041,.014],[.035,.018],[.023,.020],[0,.020]
    ],16)
    disc(cup,'steel',0,.004,0,.0434,.0018,16)
    turn(cup,leather,0,0,0,[
      [.022,0],[.023,-.014],[.026,-.020],[.032,-.022],[.039,-.020],
      [.044,-.014],[.045,-.005],[.041,0]
    ],16)
    disc(cup,'rubber',0,-.003,0,.024,.0035,14)
    disc(cup,'smoke',0,.0198,0,.019,.0013,14)
  }
}

function travelBag(p) {
  const bag = group(p,'Zipper bag of grooming supplies',.046,.007,.028)
  const plastic = mat('glass',{color:0xdee7ea,roughness:.14,opacity:.225,side:DoubleSide})
  // Compress the transparent bag at the seal and spread the lower gusset.
  function fold(u,v) {
    const a = tau*u, t = signed(sin(a),.57), side = signed(cos(a),.55)
    const ripple = sin(5*a-4*v)+.6*sin(9*a+9*v)
    const pinch = .11+.89*Math.min(1,4.5*v+.93,3.9*(1-v))
    return [.064*t*(.94+.04*v)+.00034*ripple,v*(.156+.007*t)+.002*v*sin(a*5),
      .030*side*pinch*(1+.072*ripple)-.003*v]
  }
  sheet(bag,plastic,20,6,(u,v)=>fold(u,v),.32,.16,true)
  for (const [h,color] of [[.915,0x88b981],[.965,0x4a936b]]) {
    sheet(bag,enamel(color,.34),20,1,(u,v)=>{
      const [x,y,z] = fold(u,h+.024*v)
      return [1.009*x,y,z+.0015*cos(tau*u)]
    },.32,.004,true)
  }
  const tube = group(bag,'Travel tube',-.028,0,0)
  disc(tube,'plastic',0,0,0,.013,.023,12)
  disc(tube,'white',0,.023,0,.014,.085,12,.018)
  disc(tube,0x8eaa99,0,.038,0,.015,.012,12,.0156)
  box(tube,'plastic',0,.111,0,.036,.006,.006,.002,1)
  const jar = group(bag,'Small jar',.021,0,.001)
  disc(jar,'white',0,0,0,.022,.055,14)
  disc(jar,'aluminum',0,.055,0,.0225,.014,14)
}

function organizer(p) {
  const casework = group(p,'Open grooming organizer',1.906,0,2.414)
  const twill = mat('wool',{color:0x28282c,roughness:.78})
  const binding = enamel(0x181a1e,.41)
  // Continuous rolled rim, thin lining and a separate shallow bottom.
  const sections = [[.010,.003],[.016,.011],[.017,.059],[.016,.064],[.012,.066],[.009,.062],[.009,.007]]
  sheet(casework,twill,16,sections.length-1,(u,v,i,j)=>{
    const [r,y] = sections[j], q = Math.floor(i/4)%4, a = (q+(i%4)/3)*pi/2
    return [(q<2 ? .111 : -.111)+r*sin(a),y,(q===0||q===3 ? .058 : -.058)+r*cos(a)]
  },.77,.14,true)
  slab(casework,binding,0,.0035,0,.244,.007,.138,.012,.001,2)
  box(casework,binding,-.027,.0315,0,.005,.049,.133,.002,1)
  const kit = group(casework,'Zipped shaver case',-.073,.007,0,-.045)
  slab(kit,binding,0,.025,0,.075,.050,.12,.026,.006,3)
  slab(kit,'blackMetal',0,.052,0,.074,.004,.119,.025,.001,2)
  slab(kit,twill,0,.073,0,.075,.038,.12,.026,.007,3)
  box(kit,'steel',-.027,.054,-.05,.006,.004,.022,.001,1).rotation.y=.59
  for (let i=0; i<3; i++) {
    const pad = box(casework,'cotton',.048,.015+i*.016,-.036,.125,.016,.049,.006,2)
    pad.rotation.y=(i-1)*.028
  }
  travelBag(casework)

  // A loose white refill in a crinkled clear sleeve rests against the lip.
  const refill = group(p,'Wrapped refill',2.003,.0006,2.2915)
  refill.rotation.x = .64
  box(refill,'paper',0,.061,0,.052,.122,.002)
  sheet(refill,mat('glass',{color:0xe6eef4,opacity:.23,roughness:.135}),4,4,(u,v) => {
    const crease = .0022*sin(13*u+9*v)*sin(7*v+4*u)
    return [(.5-u)*(.068+crease),.144*v+v*crease,-.0036+crease]
  },.068,.144)
}

export function fragrances(parent,id) {
  if (id !== 'D') return
  const p = group(parent,'Dresser · fragrances and personal effects',0,.658)
  colognes(p)
  grooming(p)
  succulent(p)
  artwork(p,true)
  artwork(p,false)
  organizer(p)
  headphones(p)
  return p
}
