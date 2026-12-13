import * as T from 'three'
import { group, mat, box, rod, block } from '../kit.js'
import { sheet, turn, slab, signed, pi, tau } from '../common/forms.js'
import { L } from '../layout.js'

const { sin, cos } = Math
const shell = mat('black', { color:0x242529, roughness:.265 })
const gloss = mat('smoke', { color:0x1c1d20, roughness:.20, metalness:.06 })
const seam = mat('black', { color:0x101114, roughness:.53 })
const grip = mat('rubber', { color:0x242528, roughness:.53 })
const lead = mat('black', { color:0x1d1b1c, roughness:.405 })
const worn = mat('black', { color:0x505053, roughness:.64 })
const hub = mat('plastic', { color:0xb8b5ac, roughness:.43 })
const cup = mat('smoke', { color:0x57565a, roughness:.23, metalness:.11, vertexColors:true })

// Rounded mouldings. Each station gives elevation, half width and the two
// depth limits. Keep the same section coordinates for the stick-on labels.
function section([y,w,front,back], a, power) {
  return [w*signed(sin(a),power), y, (front+back+(back-front)*signed(cos(a),power))*.5]
}
function mould(p,m,rows,power=.78,n=24) {
  const width = tau*Math.max(...rows.map(r=>r[1]))
  const lengths = [0]
  for (let i=1;i<rows.length;i++) {
    const prev=rows[i-1], [y,w,f,b]=rows[i]
    lengths.push(lengths[i-1]+Math.hypot(y-prev[0],w-prev[1],(b-f-prev[3]+prev[2])*.5))
  }
  return sheet(p,m,n,rows.length-1,(u,v,i,j)=>
    [...section(rows[j],tau*u,power),u*width,lengths[j]],1,1,true)
}

function nozzle(root) {
  const g=group(root,'Floor tool · brush lip, pivot and running wheels')
  // The long edge faces the skirting. The two little soles carry the lip
  // just above the floor while the rear tyres take the weight of the stick.
  for (const s of [-1,1])
    box(g,'rubber',s*.102,.0035,-.082,.038,.007,.023,.002,1)
  rod(g,seam,-.087,.009,-.082,.087,.009,-.082,.0088,.0088,12)
  for (let k=-3;k<=3;k++)
    rod(g,grip,k*.023-.006,.009,-.082,k*.023+.006,.009,-.082,.009,.009,10)
  slab(g,seam,0,.009,-.06,.257,.011,.076,.013,.002,3)
  slab(g,grip,0,.016,-.06,.262,.009,.079,.014,.002,3)
  mould(g,shell,[
    [.019,.129,-.098,-.022],[.024,.129,-.097,-.022],[.030,.126,-.095,-.024],
    [.035,.119,-.089,-.027],[.039,.097,-.079,-.032],[.041,.049,-.070,-.039],
    [.042,.015,-.062,-.046]
  ],.31,28)
  // A ribbed intake below the swivel, flanked by the running wheels.
  box(g,shell,0,.024,-.011,.086,.037,.087,.012,2)
  mould(g,gloss,[
    [.033,.042,-.073,.026],[.043,.038,-.061,.025],[.050,.032,-.046,.024],
    [.057,.028,-.031,.023],[.066,.026,-.024,.021]
  ],.64,16)
  rod(g,seam,-.045,.05,-.004,.045,.05,-.004,.018,.018,16)
  rod(g,'steel',-.057,.023,.011,.057,.023,.011,.006,.006,10)
  for (const s of [-1,1]) {
    const wheel=group(g,'Recessed wheel',s*.053,.023,.011)
    wheel.rotation.z=-s*pi/2
    turn(wheel,'rubber',0,0,0,[
      [.006,-.007],[.020,-.007],[.022,-.005],[.023,-.0025],
      [.023,.003],[.022,.006],[.019,.007],[.017,.006],[.016,.004]
    ],20)
    turn(wheel,hub,0,0,0,[
      [.017,.002],[.017,.0055],[.015,.0065],[.006,.0065],[.0045,.005],[.0002,.005]
    ],16)
    rod(wheel,'steel',0,.004,0,0,.0058,0,.003,.003,8)
    rod(g,gloss,s*.039,.05,-.004,s*.046,.05,-.004,.014,.013,12)
    rod(g,'steel',s*.046,.05,-.004,s*.0468,.05,-.004,.004,.004,8)
    // The leading corners are abraded more than the polished crown.
    box(g,worn,s*.131,.016,-.067,.0007,.002,.023).rotation.x=s*.052
    box(g,worn,s*.102,.016,-.0206,.018,.0012,.0007)
    for (let k=0;k<3;k++)
      box(g,seam,s*(.012+k*.009),.026,.0325,.004,.012,.001)
  }
  block(root,0,.055,-.033,.262,.11,.133)
}

// The white duty plate and smaller faded warning label show up even from
// several steps down. Abstract bands of ink avoid legible serial numbers.
let print
function labelStock() {
  if (print) return print
  const w=128,h=192, data=new Uint8Array(4*w*h)
  for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
    const inside=x>8 && x<120, row=Math.floor(y/7)
    let c=[214,211,199]
    if (y<52) {
      if (y>33 && y<47) c=[169,88,63]
      else if (inside && y>6 && y%6<2) c=[99,91,81]
    } else if (inside && y<77 && y>60 && (x*13%29)<12) c=[69,68,67]
    else if (inside && y>82 && y<148 && y%7<2 && x<116-row*23%37) c=[95,91,89]
    else if (inside && y>157 && y<182 && (y%10<4 || x<26)) c=[87,85,81]
    data.set([...c,255],4*(y*w+x))
  }
  const map=new T.DataTexture(data,w,h)
  map.colorSpace=T.SRGBColorSpace
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  print=mat(0xffffff,{map,roughness:.52,userData:{bakeColor:0xb3aba0}})
  return print
}
function sticker(p,rows,arc,v0,v1) {
  const base=rows[0][0], span=rows.at(-1)[0]-base
  sheet(p,labelStock(),8,rows.length-1,(u,v,i,j)=>{
    const [x,y,z]=section(rows[j],arc*(2*u-1),.78)
    return [x,y,z+.00075,u,v0+(v1-v0)*(y-base)/span]
  })
}

function dustCup(p) {
  const bowl=[
    [.080,.026,-.024,.026],[.086,.034,-.032,.036],[.094,.037,-.036,.039],
    [.109,.039,-.041,.042],[.123,.041,-.044,.044],[.13,.042,-.045,.045],
    [.150,.045,-.049,.048],[.161,.0465,-.051,.050],[.165,.047,-.052,.051],
    [.184,.050,-.055,.054],[.195,.051,-.056,.055],[.222,.054,-.059,.058],
    [.249,.056,-.061,.060],[.263,.057,-.062,.061],[.266,.055,-.060,.060]
  ]
  // Fold the soft, darker filter silhouette and a little settled dust into
  // the smoked plastic. This keeps a single opaque surface in the light bake.
  const n=40, geom=mould(p,cup,bowl,.78,n).geometry, rgb=[]
  for (const [y] of bowl) for (let i=0;i<=n;i++) {
    const a=tau*i/n
    const dust=Math.max(0,1-Math.abs(y-.118-.006*sin(3*a)-.005*cos(7*a))/.033)
    const filter=y>=.165 ? .66+.12*cos(18*a) : y>.155 ? .53 : 1
    const tint=filter*(.88+.12*cos(4*a)+.09*sin(7*a+11*y))
    rgb.push(tint+.47*dust,tint+.32*dust,tint+.15*dust)
  }
  geom.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  sticker(p,bowl.slice(-4,-2),.355,0,.27)
  mould(p,seam,[[.263,.0565,-.061,.0605],[.269,.057,-.062,.0615]],.78)
}

function handVac(g) {
  const p=group(g,'Detachable hand vacuum · smoke cup and motor')
  turn(p,gloss,0,0,0,[[.023,.047],[.024,.056],[.024,.079],[.026,.081],[.028,.088]],16)
  turn(p,seam,0,0,0,[[.024,.071],[.025,.072],[.025,.076],[.024,.077]],16)
  dustCup(p)
  const motor=[
    [.267,.056,-.061,.061],[.269,.058,-.063,.063],[.275,.059,-.064,.064],
    [.291,.059,-.065,.065],[.329,.058,-.067,.065],[.348,.056,-.066,.064],
    [.363,.054,-.062,.063],[.381,.051,-.045,.062],[.396,.048,-.022,.060],
    [.416,.044,-.010,.057],[.456,.035,-.006,.049],[.489,.030,-.006,.041],
    [.514,.027,-.012,.036],[.539,.023,-.020,.028],[.551,.019,-.018,.021],
    [.553,.010,-.010,.010]
  ]
  mould(p,shell,motor)
  sticker(p,motor.slice(2,5),.321,.29,.795)
  sticker(p,motor.slice(4,6),.445,.795,1)
  // The gap under the carry handle is clearly visible from the kitchen.
  mould(p,gloss,[
    [.339,.025,-.063,-.024],[.369,.025,-.068,-.029],[.393,.022,-.070,-.039],
    [.414,.018,-.070,-.041],[.463,.016,-.068,-.040],[.491,.017,-.065,-.035],
    [.505,.018,-.060,-.021],[.513,.019,-.052,.004],[.532,.020,-.040,.004],
    [.543,.019,-.031,.008],[.546,.014,-.016,.008]
  ],.77,16)
  // Moulded louvres follow the bulge on both sides of the fan shroud.
  for (const s of [-1,1]) {
    for (let j=0;j<5;j++) {
      const y0=.286+j*.011
      sheet(p,seam,4,1,(u,v)=>{
        const h=y0+.004*v
        const k=motor.findIndex(row=>row[0]>h)
        const [y,w,f,b]=motor[k-1], [yn,wn,fn,bn]=motor[k]
        const t=(h-y)/(yn-y)
        const row=[h,w+(wn-w)*t,f+(fn-f)*t,b+(bn-b)*t]
        const [x,Y,z]=section(row,s*pi/2+.31*(2*u-1),.78)
        return [x+s*.0008,Y,z,u*.041,v*.0035]
      })
    }
    rod(p,'steel',s*.052,.354,-.012,s*.056,.354,-.012,.0033,.0033,8)
    box(p,seam,s*.0563,.354,-.012,.0007,.001,.004).rotation.x=.61
  }
  const latch=group(p,'Canister release',0,.414,.057)
  latch.rotation.x=-.18
  box(latch,seam,0,0,0,.024,.040,.005,.002,1)
  box(latch,mat('black',{color:0x41444a,roughness:.39}),0,-.001,.003,.019,.033,.006,.0025,2)
  for (let i=0;i<3;i++) box(latch,worn,0,-.01+i*.004,.006,.014,.0012,.001)
}

function shaft(g) {
  const p=group(g,'Chrome wand and swept grip')
  rod(p,'chrome',0,.534,0,0,.951,0,.0115,.0115,16)
  turn(p,gloss,0,0,0,[
    [.018,.534],[.020,.537],[.020,.563],[.018,.574],[.014,.579],[.011,.579]
  ],16)
  turn(p,shell,0,0,0,[
    [.012,.794],[.016,.796],[.016,.831],[.014,.835],[.011,.835]
  ],16)
  box(p,gloss,0,.814,.017,.038,.030,.024,.005,2)
  rod(p,'steel',0,.815,.028,0,.815,.030,.004,.004,10)
  turn(p,seam,0,0,0,[[.011,.926],[.018,.928],[.018,.940],[.017,.943]],16)
  // Elliptical sections normal to the changing grip tangent. The end swells
  // and rolls over into a soft stopper.
  const rings=[
    [.933,0,.017,.018,0],[.951,0,.017,.019,0],[.994,-.001,.016,.018,0],
    [1.005,0,.016,.018,.17],[1.016,.004,.016,.018,.38],
    [1.043,.018,.015,.018,.54],[1.076,.039,.014,.017,.60],
    [1.111,.064,.014,.016,.65],[1.136,.084,.015,.017,.71],
    [1.143,.090,.017,.018,.72],[1.149,.095,.017,.018,.72],
    [1.155,.100,.014,.015,.72],[1.159,.103,.009,.009,.72],[1.161,.105,.0003,.0003,.72]
  ]
  sheet(p,grip,16,rings.length-1,(u,v,i,j)=>{
    const [y,z,w,d,a]=rings[j],r=d*cos(tau*u)
    return [w*sin(tau*u),y-r*sin(a),z+r*cos(a),u*.107,y-.933+z*.45]
  },1,1,true)
}

// Five turns of one cord. Sample the tight returns around the two hooks
// more densely than the long, slightly loose straight runs.
function flex(g) {
  const p=group(g,'Wound mains lead and hanging plug')
  const low=.568, high=.960
  for (const y of [low,high]) {
    rod(p,shell,0,y,.004,0,y,.060,.021,.021,14)
    rod(p,gloss,0,y,.059,0,y,.065,.026,.024,16)
    rod(p,seam,0,y,.065,0,y,.066,.008,.008,10)
  }
  const path=[]
  const point=(x,y,z)=>path.push(new T.Vector3(x,y,z))
  rod(p,grip,-.010,.499,.026,-.019,.517,.036,.007,.005,10)
  point(-.010,.501,.026)
  point(-.019,.514,.036)
  point(-.024,.539,.021)
  const radius=.025
  for (let k=0;k<5;k++) {
    const z=.0215+k*.0073
    for (let i=k===0?0:1;i<5;i++) {
      const f=i/5, slack=sin(pi*f)
      const loose=k===4 ? .010*sin(2*pi*f)*slack : 0
      point(-radius-(.003+k*.002)*slack-loose,low+f*(high-low),z+.005*slack)
    }
    for (let i=0;i<=8;i++)
      point(-radius*cos(pi*i/8),high+radius*sin(pi*i/8),z)
    if (k===4) break
    for (let i=1;i<5;i++) {
      const f=i/5, slack=sin(pi*f)
      point(radius+(.002+k*.002)*slack,high-f*(high-low),z+.0073*f+.008*slack)
    }
    for (let i=0;i<=8;i++)
      point(radius*cos(pi*i/8),low-radius*sin(pi*i/8),z+.0073)
  }
  point(.025,.942,.058)
  point(.019,.915,.068)
  point(.003,.873,.076)
  point(-.004,.848,.077)
  let dist=0
  const frames=path.map((pos,j)=>{
    if (j) dist+=pos.distanceTo(path[j-1])
    const t=path[Math.min(path.length-1,j+1)].clone().sub(path[Math.max(0,j-1)]).normalize()
    const a=new T.Vector3(t.y,-t.x,0).normalize()
    return {pos,a,b:new T.Vector3().crossVectors(a,t),dist}
  })
  sheet(p,lead,6,path.length-1,(u,v,i,j)=>{
    const {pos,a,b,dist}=frames[j]
    const q=pos.clone().addScaledVector(a,.0032*sin(tau*u)).addScaledVector(b,.0032*cos(tau*u))
    return [q.x,q.y,q.z,u*.0201,dist]
  },1,1,true)
  const plug=group(p,'Two-pin plug',-.009,.829,.077,-.37)
  plug.rotation.z=-.24
  rod(plug,lead,0,.010,0,0,.022,0,.005,.004,8)
  box(plug,grip,0,0,0,.024,.024,.014,.004,2)
  for (const s of [-1,1])
    box(plug,'brass',s*.0063,-.019,0,.0016,.015,.006)
}

export function buildVacuum(parent) {
  // Looking up the last flight shows the back of the machine. The shaft
  // tips west and into the chair rail, but the roller still sits level.
  const root=group(parent,'Common landing · corded stick vacuum',6.161,0,L.passage.z1+.123,.025)
  nozzle(root)
  const g=group(root,'Swivelling upright')
  g.rotation.set(-.0885,0,.072)
  handVac(g)
  shaft(g)
  flex(g)
  return root
}
