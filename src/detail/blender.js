import * as T from 'three'
import {group, mat, box, mesh, rod, pipe, uv} from '../kit.js'
import {sheet, slab, extrude, turn, disc, pi} from '../common/forms.js'

const shell = mat('black',{color:0x17171b,roughness:.265})
const grip = mat('black',{color:0x202025,roughness:.395})
const nickel = mat('steel',{color:0xd0cdc5,metalness:.78,roughness:.25})
const clear = mat('glass',{color:0x535561,opacity:.285,roughness:.11,metalness:.055})

// Rounded rectangular sections [height, half width, half depth, radius,
// centre Z, spout]. Travel up the outside and back down the inside of the jar.
function loft(p,m,rows) {
  const pour=rows.some(row=>row[5])
  const rings=rows.map(([y,w,d,r,z=0,lip=0])=>{
    const ring=[]
    for(let k=0;k<4;k++){
      const cx=(k<2?1:-1)*(w-r), cz=z+(k===0||k===3?1:-1)*(d-r)
      for(let s=0;s<=3;s++){
        const a=(k+s/3)*pi/2
        ring.push([cx+r*Math.sin(a),y,cz+r*Math.cos(a)])
      }
      if(pour&&k===2){
        const spread=Math.min(.019,(d-r)*.65)
        ring.push([-w,y,z-spread],[-w-lip,y,z],[-w,y,z+spread])
      }
    }
    return ring
  })
  const n=rings[0].length, along=Array(n+1).fill(0)
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
  let around=0
  return sheet(p,m,n,rows.length-1,(u,v,i,j)=>{
    const q=rings[j][i%n]
    around=i?around+dist(q,rings[j][i-1]):0
    if(j)along[i]+=dist(q,rings[j-1][i%n])
    return [...q,around,along[i]]
  },1,1,true)
}

function motor(p){
  const g=group(p,'Tapered motor housing and sloped keypad')
  for(const x of [-.068,.068])for(const z of [-.066,.084])
    disc(g,'rubber',x,0,z,.014,.011,12,.012)
  slab(g,'rubber',0,.012,.009,.183,.008,.202,.024,.002,3)
  loft(g,shell,[
    [.014,.091,.101,.024,.009],[.016,.095,.106,.026,.009],
    [.021,.097,.108,.027,.009],[.031,.097,.108,.027,.009],
    [.117,.088,.091,.023,-.002],[.128,.086,.089,.022,-.003],
    [.133,.082,.086,.019,-.004],[.135,.077,.081,.017,-.004],
    [.135,.064,.068,.013,-.004]
  ])
  for(const side of [-1,1]){
    const vents=group(g,'Motor vents',side*.0967,.034,-.009)
    vents.rotation.z=side*.104
    for(let i=-3;i<=3;i++)box(vents,0x09090a,0,0,i*.014,.0012,.012,.006)
  }
  const face=group(g,'Membrane switches',0,.074,.104)
  face.rotation.x=-Math.atan(.028/.086)
  box(face,nickel,0,0,0,.137,.069,.007,.0034,2)
  box(face,'screen',0,0,.004,.127,.059,.003,.0014,2)
  for(let i=-2;i<=2;i++){
    const x=i*.023
    box(face,grip,x,-.006,.006,.020,.022,.003,.0014,1)
    box(face,0x979997,x,-.006,.0076,i===-2?.003:.009,.0015,.0006)
    rod(face,i===-2?0x743f3c:0x525659,x,.013,.005,x,.013,.006,.0018,.0018,8)
  }
  // A narrow reveal under the flared square cradle separates the removable jug.
  slab(g,'rubber',0,.136,-.004,.153,.008,.155,.019,.002,3)
  loft(g,shell,[
    [.139,.075,.076,.019,-.004],[.142,.081,.082,.021,-.004],
    [.149,.081,.082,.021,-.004],[.186,.073,.074,.018,-.004],
    [.201,.072,.073,.017,-.004],[.205,.069,.070,.015,-.004],
    [.205,.060,.061,.014,-.004]
  ])
  box(g,mat('smoke',{color:0x393b40}),0,.190,.0698,.086,.019,.002,.001,1).rotation.x=-.10
  const badge=box(g,nickel,0,.169,.074,.034,.007,.0016,.0007,1)
  badge.rotation.x=-.21
  slab(g,'rubber',0,.204,-.004,.133,.008,.135,.016,.002,3)
}

function spindle(p){
  const g=group(p,'Removable spindle and three pairs of swept fins')
  turn(g,grip,0,0,0,[
    [.019,.218],[.022,.222],[.022,.230],[.014,.238],[.012,.253],
    [.009,.392],[.007,.404],[.006,.427],[.004,.432],[.0002,.432]
  ],16)
  for(let i=0;i<3;i++){
    const pair=group(g,'Mixing fins',0,.249+.060*i,0,i*1.08)
    disc(pair,'black',0,-.006,0,.014,.012,12,.013)
    for(const side of [-1,1]){
      const fin=group(pair,'Swept tip',0,0,0,side*pi/2)
      const s=new T.Shape()
      s.moveTo(.009,-.007)
      s.quadraticCurveTo(.038,-.014,.053,.013)
      s.quadraticCurveTo(.038,.003,.009,.007)
      s.closePath()
      extrude(fin,nickel,s,0,0,0,.0018,0,4).rotation.z=(i===0?-.16:.13)
    }
  }
}

function jar(p){
  const g=group(p,'Open polycarbonate pitcher',0,0,-.004)
  // Front faces only. Both sides of the moulding are physical surfaces.
  loft(g,clear,[
    [.207,.010,.010,.004],[.207,.047,.047,.015],[.208,.061,.061,.018],
    [.215,.065,.065,.019],[.231,.066,.066,.019],
    [.429,.075,.075,.018],[.449,.076,.076,.018,0,.008],
    [.454,.078,.078,.019,0,.012],[.460,.078,.078,.019,0,.012],
    [.462,.076,.076,.018,0,.012],[.462,.074,.074,.016,0,.012],
    [.459,.073,.073,.015,0,.012],[.451,.073,.073,.015,0,.008],
    [.429,.072,.072,.015],[.232,.063,.063,.016],
    [.225,.061,.061,.016],[.220,.054,.054,.016],[.220,.010,.010,.004]
  ])
  spindle(g)

  // Narrow moulded ribs along the two broad faces catch the window light.
  for(const side of [-1,1])for(const edge of [-1,1]){
    const rib=sheet(g,clear,4,3,(u,v,i,j)=>{
      const y=[.237,.248,.407,.423][j], rise=j===0||j===3?0:.002
      const r=.066+(y-.231)*.009/.198
      return [edge*(r-.025)+side*(u-.5)*.007,y,side*(r+rise*Math.sin(pi*u))]
    },.007,.186)
    rib.name='Pitcher rib'
  }

  // A single strip of short and long moulded volume ticks on the front.
  const ticks=[], indices=[]
  for(let i=0;i<16;i++){
    const y=.253+.011*i, z=.0664+(y-.231)*.009/.198
    const x=i%4===3?-.013:-.020, n=ticks.length/3
    ticks.push(-.028,y,z,x,y,z,x,y+.001,z+.000045,-.028,y+.001,z+.000045)
    indices.push(n,n+1,n+2,n,n+2,n+3)
  }
  const scale=new T.BufferGeometry()
  scale.setAttribute('position',new T.Float32BufferAttribute(ticks,3))
  scale.setIndex(indices)
  mesh(g,mat('glass',{color:0x24282d,opacity:.65}),uv(scale))

  // Flat-faced injection-moulded grip with a slanted heel and thumb rest.
  const s=new T.Shape()
  s.moveTo(.064,.205)
  s.lineTo(.120,.252)
  s.quadraticCurveTo(.132,.263,.132,.276)
  s.lineTo(.132,.416)
  s.quadraticCurveTo(.132,.431,.118,.439)
  s.lineTo(.084,.456)
  s.lineTo(.075,.456)
  s.lineTo(.075,.439)
  s.lineTo(.110,.424)
  s.quadraticCurveTo(.116,.420,.116,.413)
  s.lineTo(.116,.280)
  s.quadraticCurveTo(.116,.272,.109,.266)
  s.lineTo(.064,.231)
  s.closePath()
  extrude(g,shell,s,0,0,0,.029,.0022,4).rotation.x=pi/2
  box(g,grip,.119,.348,0,.010,.126,.031,.004,2)
  box(g,grip,.080,.445,0,.014,.024,.033,.003,2)
}

function lead(p,f){
  // The lower socket is occupied by the espresso machine. The loose loop
  // stands up beside the blender before dropping behind the espresso lead.
  const g=group(p,'Blender cord to upper socket')
  const y=1.158-f.work
  box(g,'black',5.18,y,.028,.030,.026,.032,.004,2)
  rod(g,'rubber',5.18,y,.042,5.18,y,.063,.008,.005,10)
  pipe(g,'black',[
    [5.18,y,.062],[5.19,y-.005,.087],[5.221,.189,.083],[5.245,.094,.058],
    [5.279,.021,.046],[5.336,.0054,.044],[5.393,.0064,.056],[5.432,.026,.075],
    [5.444,.080,.082],[5.473,.115,.089],[5.506,.115,.094],
    [5.543,.075,.098],[5.585,.052,.099]
  ],.0036,44,7)
  rod(g,'rubber',5.566,.058,.099,5.589,.049,.099,.005,.009,10)
}

function lid(p){
  const g=group(p,'Detached lid with raised locking lever',5.865,0,.214,-.08)
  slab(g,'rubber',0,.006,0,.142,.012,.142,.018,.002,3)
  slab(g,shell,0,.018,0,.159,.017,.159,.021,.004,3)
  slab(g,grip,0,.027,0,.144,.006,.144,.017,.002,2)
  const lever=group(g,'Locking lever',-.063,.032,0)
  lever.rotation.z=.47
  rod(g,'black',-.063,.032,-.03,-.063,.032,.03,.010,.010,12)
  box(lever,shell,.062,0,0,.137,.016,.041,.006,2)
  box(lever,grip,.12,-.008,0,.021,.020,.044,.005,2)
  box(g,'black',.048,.036,.047,.039,.014,.034,.004,2)
}

function mixingPot(p){
  // Leave the separate shallow dish at the coffee station clear. This saucer
  // has a broad flat well that supports the full base of the saucepan.
  const g=group(p,'Mixing vessel on a white saucer',5.617,0,.372,-.13)
  turn(g,'porcelain',0,0,0,[
    [.0002,.002],[.064,.002],[.066,0],[.070,0],[.072,.002],[.087,.003],
    [.108,.009],[.114,.013],[.114,.015],[.112,.017],[.105,.015],
    [.089,.009],[.082,.008],[.0002,.008]
  ],28)
  const pot=group(g,'Spun stainless pot with rolled rim',0,.008,0)
  turn(pot,nickel,0,0,0,[
    [.0002,0],[.077,0],[.083,.001],[.089,.005],[.092,.012],[.093,.022],
    [.095,.104],[.096,.108],[.098,.110],[.098,.112],[.096,.113],
    [.094,.112],[.093,.109],[.090,.019],[.087,.012],[.080,.008],[.0002,.008]
  ],32)
  for(const side of [-1,1]){
    const h=group(pot,'Riveted side grip',0,.077,0,side*pi/2)
    for(const x of [-.019,.019]){
      rod(h,nickel,x,0,.088,x,.002,.110,.004,.005,9)
      rod(h,'chrome',x,0,.087,x,0,.092,.006,.006,10)
    }
    const handle=box(h,shell,0,.004,.120,.060,.021,.037,.009,2)
    handle.rotation.x=-.18
  }
}

function dispenser(p){
  const g=group(p,'Clear hand soap pump',5.748,0,.494,-.76)
  const bottle=mat('glass',{color:0xc3d1d2,opacity:.23,roughness:.13,side:T.DoubleSide})
  turn(g,bottle,0,0,0,[
    [.001,.002],[.026,0],[.032,.002],[.036,.013],[.037,.043],
    [.036,.074],[.033,.089],[.027,.097],[.013,.106],[.013,.112]
  ],20).scale.z=.78
  turn(g,mat('glass',{color:0x80b9bb,opacity:.45}),0,0,0,[
    [.028,.004],[.034,.014],[.035,.042],[.034,.055],[.001,.055]
  ],18).scale.z=.78
  rod(g,'plastic',.012,.006,0,0,.113,0,.0016,.0016,7)
  disc(g,'plastic',0,.108,0,.014,.014,14)
  disc(g,'white',0,.122,0,.005,.016,10)
  box(g,'plastic',-.011,.139,0,.046,.009,.015,.004,2)
  box(g,'plastic',-.031,.135,0,.008,.009,.011,.002,1)
  // Curved teal label with small pale bands. No text or branding.
  function band(m,y,h,arc,r){
    sheet(g,m,12,1,(u,v)=>{
      const a=(u-.5)*arc
      return [r*Math.sin(a),y+h*v,r*.78*Math.cos(a)]
    },r*arc,h)
  }
  band(0x34747d,.018,.058,1.76,.0375)
  band(0x95b65d,.068,.007,1.67,.0381)
  band(0xe0e7dc,.051,.008,1.26,.0381)
  for(const y of [.030,.036,.042])band(0x94c2b6,y,.002,1.03,.0381)
}

export function blender(p,f){
  const station=group(p,'Blender and mixing pot',0,f.work,f.wall)
  const machine=group(station,'Countertop blender',5.675,0,.135,-.065)
  motor(machine)
  jar(machine)
  lead(station,f)
  lid(station)
  mixingPot(station)
  dispenser(station)
}
