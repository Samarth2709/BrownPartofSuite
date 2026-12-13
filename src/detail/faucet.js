import * as T from 'three'
import {group, mat, box, mesh, uv} from '../kit.js'
import {sheet, turn, disc, slab, extrude, pi, tau} from '../common/forms.js'

const {cos, sin} = Math
const polished = mat('chrome',{color:0xd8dadb,roughness:.125,metalness:.95})
const satin = mat('steel',{color:0xcacbc9,roughness:.28,metalness:.86})
const seal = mat('rubber',{color:0x29292b,roughness:.59})
const silicone = mat('plastic',{color:0x888b87,roughness:.64})
const stemZ = -.278
const basketX = .011

// The foot of the charcoal panel rests on the stone, its upper edge against
// the quartz return. Account for both the rake and the rolled perimeter.
function panel(g) {
  const charcoal = mat('quartz',{color:0x4c4e50,roughness:.53})
  const face = slab(g,charcoal,-.116,0,0,.244,.011,.337,.009,.00145,5)
  face.name = 'Charcoal splash panel'
  const geo = face.geometry
  geo.rotateX(pi/2-.052)
  geo.computeBoundingBox()
  face.position.y = -geo.boundingBox.min.y
  face.position.z = -.354-geo.boundingBox.min.z
}

function mixer(g) {
  // Rubber seat, domed deck flange, barrel and split swivel bearing.
  disc(g,seal,0,0,0,.0295,.0019,24)
  turn(g,polished,0,0,0,[
    [.0294,.0015],[.0301,.0019],[.0301,.0038],[.0296,.0049],
    [.0283,.0055],[.0252,.0059],[.0245,.0066],[.0243,.008],
    [.0243,.106],[.024,.107],[.0228,.1075],[.021,.1075]
  ],24)
  disc(g,seal,0,.1073,0,.0225,.0017,24)
  turn(g,polished,0,0,0,[
    [.021,.1088],[.0229,.1088],[.0236,.1096],[.0235,.1128],
    [.0226,.1139],[.0165,.1147],[.0154,.1156],[.0151,.118],[.014,.118]
  ],24)

  const hub = group(g,'Mixer cartridge',0,.091,0)
  hub.rotation.z = -pi/2
  turn(hub,polished,0,0,0,[
    [.016,.016],[.0173,.026],[.0175,.049],[.0172,.051],[.016,.052],
    [.014,.0528],[.0136,.054],[.0128,.054]
  ],18)
  disc(hub,seal,0,.0538,0,.0135,.0034,18)
  turn(hub,satin,0,0,0,[
    [.014,.0554],[.0154,.0558],[.0159,.057],[.0158,.061],[.0148,.0625],[.011,.063]
  ],18)

  // Short paddle with a slightly crowned top and a rounded thumb end.
  const lever = group(g,'Single mixer lever',.058,.095,.001,.062)
  lever.rotation.z = .055
  const paddle = box(lever,polished,.014,.0015,0,.031,.032,.037,.005,3)
  const geo = paddle.geometry = paddle.geometry.clone()
  const {position,normal} = geo.attributes
  for(let i=0;i<position.count;i++){
    const z=position.getZ(i), b=normal.getY(i)
    position.setY(i,position.getY(i)-1.65*z*z)
    const n = new T.Vector3(normal.getX(i),b,normal.getZ(i)+3.3*z*b).normalize()
    normal.setXYZ(i,n.x,n.y,n.z)
  }
  box(lever,polished,-.015,.0105,0,.045,.009,.032,.003,2)
  for(const s of [-1,1]){
    const index = disc(lever,s<0?0xba493e:0x3372a6,.015+s*.0027,.001,.01865,.00155,.00055,9)
    index.rotation.x = pi/2
  }
}

// Sweep a circular section around a tangent bend. Analytic radial normals
// keep a moving specular reflection continuous from the riser to the nose.
function spout(g) {
  const swivel = group(g,'Swivel gooseneck',0,0,0,-.075)
  const R=.1035, r=.0146, height=.2605, pitch=.30, steps=26
  const normals = []
  const arc = sheet(swivel,polished,24,steps+1,(u,v,i,j)=>{
    const a=tau*u, t=(pi-pitch)*Math.max(0,j-1)/steps
    const x=sin(a), y=-sin(t)*cos(a), z=cos(t)*cos(a)
    normals.push(x,y,z)
    return [r*x,(j?height:.1176)+R*sin(t)+r*y,R*(1-cos(t))+r*z,
      tau*r*u,j?height-.1176+R*t:0]
  })
  arc.geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  const nozzle = group(swivel,'Recessed aerator',0,height+R*sin(pitch),R*(1+cos(pitch)))
  nozzle.rotation.x = -pitch
  turn(nozzle,polished,0,0,0,[[.0136,-.0004],[.0143,-.00035],[r,0]],24)
  disc(nozzle,seal,0,-.0021,0,.014,.0025,24)
  turn(nozzle,polished,0,0,0,[
    [.0111,-.0365],[.0111,-.0393],[.0116,-.04],[.0136,-.04],
    [.0143,-.0393],[.0145,-.0378],[.015,-.004],[.0149,-.0021],
    [.0144,-.0013],[.0135,-.0013]
  ],24)
  turn(nozzle,satin,0,0,0,[
    [.0087,-.0365],[.0087,-.0385],[.0094,-.039],[.0112,-.039],[.0113,-.037]
  ],18)
  disc(nozzle,seal,0,-.0374,0,.0091,.0011,16)
  const screen = mat('steel',{color:0x68696a,roughness:.48})
  for(let axis=0;axis<2;axis++) for(let i=-3;i<=3;i++){
    const offset=i*.00225, span=2*Math.sqrt(.0089**2-offset**2)
    box(nozzle,screen,axis?offset:0,-.03753-axis*.00023,axis?0:offset,
      axis?.00042:span,.00027,axis?span:.00042)
  }
}

function hanger(g) {
  // The strap seats around the flange, crosses the flat deck and curls
  // over the rear edge of the cutout (z = -.209) into the back of the cup.
  const strap = new T.Shape()
  strap.absarc(0,0,.0375,-pi/3,4*pi/3,false)
  strap.bezierCurveTo(-.014,-.035,-.013,-.052,basketX-.026,-.065)
  strap.lineTo(basketX-.026,-.0725)
  strap.lineTo(basketX+.026,-.0725)
  strap.lineTo(basketX+.026,-.065)
  strap.bezierCurveTo(.033,-.052,.017,-.035,.01875,-.0375*sin(pi/3))
  const hole = new T.Path()
  hole.absarc(0,0,.0313,0,tau,true)
  strap.holes.push(hole)
  extrude(g,silicone,strap,0,.0021,stemZ,.0042,.00065,11)
  // Two small buffers rest against the sloping stainless wall.
  const slope=.209*.009/.165
  for(const x of [-.023,.023]){
    const foot=box(g,silicone,basketX+x,-.071,-.209+.052*slope+.003801,.013,.014,.0076,.0016,1)
    foot.rotation.x=-Math.atan(slope)
  }
}

function basket(g) {
  // A single rolled section follows the tapered sides from the underside
  // to the inner floor. The lowered front edge exposes the scouring pad.
  const rows = [ // y, half width, half depth, corner radius, scoop
    [-.102, .041,.019,.010,0],[-.1005,.045,.023,.014,0],
    [-.096, .047,.025,.016,0],[-.087,.048,.026,.017,0],
    [-.074, .049,.027,.017,0],[-.024,.053,.031,.016,.72],
    [-.001, .055,.032,.016,1],[.0018,.0553,.0323,.0163,1],
    [.003, .0543,.0313,.0153,1],[.003,.0527,.0297,.0137,1],
    [.0018, .0517,.0287,.0127,1],[-.001,.0518,.0288,.0128,1],
    [-.024, .050,.028,.013,.72],[-.074,.046,.024,.014,0],
    [-.087, .045,.023,.014,0],[-.096,.044,.022,.013,0],
    [-.0985,.041,.019,.010,0]
  ]
  const points = []
  for(let k=0;k<4;k++){
    for(let i=0;i<=4;i++){
      const a=(k+i/4)*pi/2
      points.push([k<2?1:-1,k===0||k===3?1:-1,sin(a),cos(a)])
    }
  }
  // Additional points along the front delimit the two through slots.
  const slots = [points.length, points.length+2]
  for(const x of [-.012,-.005,.005,.012]) points.push([0,1,0,1,x])
  const n=points.length, floor=[]
  const shell = sheet(g,silicone,n,rows.length-1,(u,v,i,j)=>{
    const [y,w,d,r,scoop]=rows[j], [sx,sz,nx,nz,offset]=points[i%n]
    const x=offset??(sx*(w-r)+nx*r), z=sz*(d-r)+nz*r
    const dip=.019*Math.max(0,z/d)*(1-.75*(x/w)**2)
    if(!j && i<n) floor.push(new T.Vector2(x,-z))
    return [x,y-scoop*dip,z]
  },.3,.203,true)

  // Remove a matching cell on both skins, then span all four cut edges
  // with inward-facing walls. Keep the reveal normals off the smooth shell.
  const geo=shell.geometry, index=geo.index.array, keep=[], reveal=[]
  const point = i=>new T.Vector3().fromBufferAttribute(geo.attributes.position,i).toArray()
  for(let j=0;j<rows.length-1;j++) for(let i=0;i<n;i++){
    if((j===2||j===14) && slots.includes(i)) continue
    const k=6*(n*j+i)
    keep.push(...index.subarray(k,k+6))
  }
  geo.setIndex(keep)
  for(const i of slots){
    const stride=n+1, a=2*stride+i, b=15*stride+i
    const outside=[a,a+1,a+stride+1,a+stride].map(point)
    const inside=[b,b+1,b-stride+1,b-stride].map(point)
    for(let k=0;k<4;k++){
      const next=(k+1)%4
      reveal.push(...outside[k],...outside[next],...inside[k],...inside[k],...outside[next],...inside[next])
    }
  }
  const sides = new T.BufferGeometry()
  sides.setAttribute('position',new T.Float32BufferAttribute(reveal,3))
  mesh(g,silicone,uv(sides))

  const base = new T.Shape(floor)
  for(const x of [-.026,-.013,0,.013,.026]){
    const drain=new T.Path()
    drain.absarc(x,.007,.0028,0,pi,false)
    drain.absarc(x,-.007,.0028,pi,tau,false)
    base.holes.push(drain)
  }
  const bottom=extrude(g,silicone,base,0,-.10025,0,.0035,0,3).geometry
  // The rolled sides already join both floor outlines. Retain just the
  // two horizontal faces and the walls of the drains from this extrusion.
  const firstSide=bottom.groups[1].start
  const indices=Array.from({length:bottom.attributes.position.count},(_,i)=>i)
  indices.splice(firstSide,6*n)
  bottom.clearGroups()
  bottom.setIndex(indices)
}

function sponge(g) {
  const pad = group(g,'Cellulose sponge and scouring layer',.001,-.0975,-.001,.033)
  const edge = new T.Shape()
  edge.moveTo(-.03,0)
  edge.lineTo(.029,0)
  edge.quadraticCurveTo(.035,0,.035,.006)
  edge.bezierCurveTo(.036,.046,.032,.058,.035,.089)
  edge.lineTo(.0355,.118)
  edge.quadraticCurveTo(.035,.126,.029,.126)
  edge.bezierCurveTo(.012,.127,-.013,.124,-.03,.125)
  edge.quadraticCurveTo(-.036,.124,-.036,.117)
  edge.bezierCurveTo(-.035,.103,-.034,.073,-.035,.055)
  edge.lineTo(-.0355,.005)
  edge.quadraticCurveTo(-.035,.001,-.03,0)
  const foam=mat('cork',{color:0xe2d244,roughness:.92})
  const scour=mat('terry',{color:0x33583a,roughness:.98})
  for(const [m,z,thickness] of [[foam,-.004,.019],[scour,.0089,.0074]]){
    const geo=extrude(pad,m,edge,0,0,z,thickness,.001,4).geometry
    geo.rotateX(pi/2)
    // A little forward lean and compression, keeping the bottom planted.
    geo.applyMatrix4(new T.Matrix4().set(1,-.023,0,0, 0,m===foam?1:.984,0,0,
      0,.074,1,0, 0,0,0,1))
    const tc=geo.attributes.uv
    for(let i=0;i<tc.count;i++) tc.setXY(i,tc.getX(i)*1.7,tc.getY(i)*1.7)
  }
}

function caddy(g) {
  hanger(g)
  const cup = group(g,'Draining sponge basket',basketX,.012,-.175)
  basket(cup)
  sponge(cup)
}

export function faucet(g) {
  panel(g)
  const tap = group(g,'Deck mixer',0,0,stemZ)
  mixer(tap)
  spout(tap)
  caddy(g)
}
