import * as T from 'three'
import {group, mesh, mat, box, rod, pipe, ball} from '../kit.js'
import {sheet, slab, roundPlan, extrude, turn, disc, pi, tau} from '../common/forms.js'
import {plate} from './plates.js'
import {aerosol} from './aerosol.js'
import {carton} from './carton.js'
import {silverware} from './silverware.js'

const {sin, cos, hypot} = Math
const rake = Math.atan(.3)
const satin = mat('steel', {color:0xabadb0, metalness:.95, roughness:.243})
const bright = mat('aluminum', {color:0xc3c3c0, metalness:.925, roughness:.189})
const mirror = mat('chrome', {color:0xcecfce, metalness:.92, roughness:.105})
const grip = mat('black', {color:0x19191b, roughness:.295})

// The front leans back into the warming deck. Roll the same section around
// both shoulders, keeping the brush horizontal even across the two bends.
function hood(p) {
  const section = []
  let length = 0
  function bend(y,z,r,start,end,n) {
    for (let i=0; i<=n; i++) {
      const a=start+(end-start)*i/n, ny=sin(a), nz=cos(a)
      const Y=y+r*ny, Z=z+r*nz, prev=section.at(-1)
      if (prev) length+=hypot(Y-prev.Y,Z-prev.Z)
      section.push({Y,Z,ny,nz,length})
    }
  }
  const face = (y,r) => .145+.3*(.2685-y)-r/cos(rake)
  bend(.222,face(.222,.011),.011,-pi/2,rake,5)
  bend(.300,face(.300,.026),.026,rake,pi/2,7)
  bend(.312,-.146,.014,pi/2,pi,4)
  bend(.225,-.146,.014,pi,pi*1.5,4)
  length+=section[0].Z-section.at(-1).Z
  const steps=4, cols=steps*2+1, normals=[]
  const skin=sheet(p,satin,cols,section.length,(u,v,i,j)=>{
    const {Y,Z,ny,nz,length:along}=section[j%section.length]
    const s=i<=steps ? -1 : 1
    const a=s*(i<=steps ? steps-i : i-steps-1)*pi/(2*steps)
    const b=.008*(1-cos(a))
    normals.push(sin(a),cos(a)*ny,cos(a)*nz)
    return [s*.154+.008*sin(a), Y-b*ny, Z-b*nz, s*.154+.008*a, j===section.length?length:along]
  })
  skin.geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  // Flat end returns meet the rolled edge tangentially.
  for (const s of [-1,1]) {
    const pos=[], tc=[], idx=[]
    section.forEach(({Y,Z,ny,nz},i)=>{
      const y=Y-.008*ny, z=Z-.008*nz
      pos.push(s*.162,y,z)
      tc.push(-s*z,y)
      if (i>=2) idx.push(0,...(s>0 ? [i,i-1] : [i-1,i]))
    })
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(tc,2))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    mesh(p,satin,geo)
  }
  box(p,'blackMetal',0,.211,.101,.308,.003,.105,.001,1)
  box(p,bright,0,.201,.099,.319,.019,.128,.007,3)
  box(p,mirror,0,.201,.1625,.053,.010,.003,.0014,2)
  box(p,'steel',0,.201,.164,.047,.006,.001)
}

// A small, fully local dial print. Draw the scale in texels so the fine
// subdivisions filter down to a continuous band across the kitchen.
let dial
function dialPrint() {
  if (dial) return dial
  const size=256, pixels=new Uint8Array(size*size*4)
  const ivory=[234,231,218], red=[194,101,72]
  for (let j=0; j<size; j++) for (let i=0; i<size; i++) {
    const x=i-127.5, y=j-127.5, r=hypot(x,y), a=Math.atan2(x,y)
    const k=(a+pi*.75)*32/(1.5*pi), tick=Math.round(k)
    const tone=61+12*y/128+9*cos(r*.043)
    let rgb=[tone,tone+2,tone+4]
    if (r>114 && r<116) rgb=ivory
    if (k>=0 && k<=32) {
      if (r>=83 && r<111) rgb=k<14 ? [123,127,124] : k<23 ? [211,207,190] : [142,144,142]
      if (r>=84 && r<89 && k>=26) rgb=red
      if (r>=((tick%4===0)?86:98) && r<111 && Math.abs(k-tick)<.09) rgb=[43,43,41]
    }
    const offset=(j*size+i)*4
    pixels.set(rgb,offset)
    pixels[offset+3]=255
  }
  // Upright 0, 2, ... 16 bar numerals, inside the index ring.
  const segments=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg']
  function digit(x,y,n) {
    const strokes=[[1,12,5,2],[6,7,2,6],[6,1,2,6],[1,0,5,2],[0,1,2,6],[0,7,2,6],[1,6,5,2]]
    for (const s of segments[n]) {
      const [dx,dy,w,h]=strokes[s.charCodeAt(0)-97]
      for (let i=0;i<w;i++) for (let j=0;j<h;j++)
        pixels.set(ivory,4*((y+j+dy)*size+x+i+dx))
    }
  }
  for (let i=0;i<=8;i++) {
    const a=(i-4)*pi*3/16, x=Math.round(124+69*sin(a)), y=Math.round(121+69*cos(a))
    if (i>=5) digit(x-5,y,1)
    digit(x+(i>=5?5:0),y,i*2%10)
  }
  // Small "bar" inscription below the spindle, upright in texture space.
  const units=['10000 00000 00000','10000 00000 00000','11110 01110 10111',
    '10001 00001 11000','10001 01111 10000','10001 10001 10000','11110 01111 10000']
  units.forEach((row,j)=>{
    for (let i=0;i<row.length;i++) if (row[i]==='1')
      for (let u=0;u<2;u++) for (let v=0;v<2;v++)
        pixels.set(ivory,4*((74-j*2+v)*size+111+i*2+u))
  })
  const tex=new T.DataTexture(pixels,size,size)
  tex.colorSpace=T.SRGBColorSpace
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true
  tex.needsUpdate=true
  dial=mat(0xffffff,{map:tex,roughness:.45,userData:{bakeColor:0x646461}})
  return dial
}

// Axial parts on the control panel face local +Z.
function bezel(p,m,x,y,profile,n=20) {
  return turn(p,m,x,y,0,profile,n).rotateX(pi/2)
}
function gauge(p) {
  const g=group(p,'Pressure gauge',0,.016,0)
  bezel(g,bright,0,0,[[.035,-.011],[.036,.002],[.035,.005],[.032,.008],[.029,.008],[.0275,.006],[.0275,.003]],36)
  bezel(g,'black',0,0,[[.028,.0048],[.0268,.0048],[.0268,.002]],32)
  mesh(g,dialPrint(),new T.CircleGeometry(.0276,36),0,0,.0033)
  const needle=group(g,'Needle',0,0,.0044)
  needle.rotation.z=2.29
  const pointer=new T.Shape()
  pointer.moveTo(-.0017,-.008)
  pointer.lineTo(.0017,-.008)
  pointer.lineTo(.00034,.023)
  pointer.lineTo(-.00034,.023)
  pointer.closePath()
  mesh(needle,0xf3f0dd,new T.ShapeGeometry(pointer))
  rod(g,bright,0,0,.0042,0,0,.0055,.0031,.0025,16)
  bezel(g,mat('glass',{opacity:.13}),0,0,[[.028,.0058],[.021,.0066],[.0002,.0072]],32)
}

function controls(p) {
  const g=group(p,'Sloping control panel',0,.2685,.145)
  g.rotation.x=-rake
  gauge(g)
  for (const x of [-.078,.078]) {
    const knob=group(g,'Selector',x,-.022,0)
    bezel(knob,'blackMetal',0,0,[[.019,-.002],[.019,.001],[.016,.002]],22)
    bezel(knob,bright,0,0,[[.016,.0005],[.0164,.011],[.015,.013],[.013,.0134],[.0002,.0134]],24)
    const mark=group(knob,'Index')
    mark.rotation.z=x<0 ? .54 : -.24
    box(mark,'blackMetal',0,.011,.0135,.0013,.006,.0004)
    for (let i=-4;i<=4;i++) {
      const a=i*.394
      box(knob,'blackMetal',.022*sin(a),.022*cos(a),.0002,.0012,.0028,.0005).rotation.z=-a
    }
  }
  for (const x of [-.123,-.038,-.012,.014,.04,.123]) {
    const y=-.029
    bezel(g,'blackMetal',x,y,[[.0098,-.001],[.0098,.001],[.008,.0015]],14)
    bezel(g,bright,x,y,[[.0085,.0004],[.0085,.0045],[.007,.006],[.0002,.006]],16)
    rod(g,'smoke',x,y+.014,-.0005,x,y+.014,.0008,.00165,.0016,8)
  }
}

function dripTray(p) {
  const g=group(p,'Removable drip tray')
  // A recessed centre grip leaves a shadow gap below the drawer.
  slab(g,satin,0,.033,.002,.316,.023,.344,.019,.003,4)
  slab(g,'blackMetal',0,.014,-.012,.304,.015,.324,.014,.002,2)
  for (const s of [-1,1]) {
    slab(g,satin,s*.106,.014,.086,.103,.016,.175,.014,.002,3)
    for (const z of [-.133,.139]) disc(g,'rubber',s*.123,0,z,.016,.008,12,.018)
  }
  slab(g,'black',0,.04635,.104,.297,.0045,.129,.011,.001,3)
  // Punched steel, with short vents flanking two large round drains. Make
  // holes in the actual metal so its sheared edges catch light from the room.
  const grate=roundPlan(.294,.127,.011)
  function slot(x,a,b) {
    const pts=[], r=.0036
    for (const s of [-1,1]) for (let i=0;i<=4;i++) {
      const t=pi*i/4
      pts.push(new T.Vector2(x+s*r*cos(t),(s>0?b-r:a+r)+s*r*sin(t)))
    }
    grate.holes.push(new T.Path(pts))
  }
  for (let i=0;i<20;i++) {
    const x=(i-9.5)*.0136
    if ([12,13,15,16].includes(i)) {
      slot(x,-.052,-.009)
      slot(x,.021,.052)
    } else if (i>=7 && i<=11) {
      slot(x,-.023,.052)
    } else slot(x,-.052,.052)
  }
  for (const x of [.0408,.0816]) {
    const hole=new T.Path()
    hole.absarc(x,.006,.010,0,tau,false)
    grate.holes.push(new T.Path(hole.getPoints(9)))
  }
  const indicator=roundPlan(.061,.008,.003)
  grate.holes.push(new T.Path(indicator.getPoints(2).map(q=>q.add(new T.Vector2(-.0068,-.037)))))
  extrude(g,bright,grate,0,.050,.104,.0032,.00055,3)
  box(g,0xae4c35,-.0068,.0488,.141,.054,.002,.005,.0009,1)
}

function chassis(p) {
  const g=group(p,'Water tank and polished splash panel')
  box(g,'smoke',0,.130,-.139,.293,.220,.057,.014,2)
  box(g,satin,0,.129,-.044,.308,.184,.148,.013,3)
  box(g,mirror,0,.119,.032,.274,.147,.008,.003,2)
  for (const s of [-1,1]) {
    box(g,bright,s*.144,.126,.031,.027,.172,.083,.012,3)
    box(g,'steel',s*.143,.050,.035,.029,.007,.076,.003,1)
  }
}

function portafilter(p) {
  // The handle is parked on the left under the grinder in the walkthrough.
  const g=group(p,'Grinder, dosing collar and portafilter',-.078,0,.107)
  turn(g,bright,0,0,0,[[.042,.169],[.048,.169],[.051,.173],[.052,.193]],28)
  turn(g,grip,0,0,0,[[.036,.115],[.044,.118],[.046,.123],[.046,.142],[.042,.145],
    [.041,.156],[.046,.161],[.046,.170]],24)
  turn(g,'blackMetal',0,0,0,[[.042,.115],[.047,.116],[.047,.12],[.045,.121]],24)
  turn(g,mirror,0,0,0,[[0,.087],[.024,.087],[.030,.090],[.034,.097],
    [.035,.112],[.038,.114],[.038,.117]],26)
  for (const s of [-1,1]) {
    box(g,bright,s*.037,.112,0,.011,.005,.017,.001,1)
    const tip=group(g,'Split spout',s*.011,.089,0)
    tip.rotation.z=s*.48
    turn(tip,bright,0,0,0,[[.0037,-.012],[.0037,-.017],[.006,-.017],[.006,-.008],[.008,.003]],12)
    disc(tip,'black',0,-.014,0,.004,.002,10)
  }
  const h=group(g,'Angled portafilter grip',0,.102,.026,-.112)
  h.rotation.order='YXZ'
  h.rotation.x=.107
  bezel(h,bright,0,0,[[.014,0],[.012,.018],[.013,.031],[.017,.035],[.017,.041]],18)
  bezel(h,grip,0,0,[[.015,.038],[.018,.041],[.018,.052],[.0165,.079],
    [.019,.125],[.022,.146],[.022,.155],[.021,.157]],20)
  bezel(h,bright,0,0,[[.020,.156],[.022,.157],[.022,.162],[.020,.164],[.0002,.165]],22)
}

function brewHead(p) {
  const g=group(p,'Group head and shower screen',.047,.192,.104)
  turn(g,bright,0,0,0,[[.031,-.025],[.039,-.025],[.042,-.022],[.043,-.014],[.047,-.010],[.048,.001]],24)
  disc(g,'rubber',0,-.025,0,.032,.026,20)
  disc(g,'steel',0,-.026,0,.026,.004,20)
  disc(g,bright,0,-.028,0,.004,.003,10)
  for (const s of [-1,1]) box(g,'black',s*.034,-.025,0,.009,.003,.017,.001,1)

  const w=group(p,'Swivelling steam wand',.122,.192,.105)
  disc(w,'steel',0,-.01,0,.014,.011,16)
  ball(w,mirror,0,-.012,0,.011,.011,.011,12)
  pipe(w,mirror,[[0,-.014,0],[.004,-.029,.006],[.006,-.046,.012],[.005,-.069,.018],
    [-.012,-.101,.016],[-.017,-.114,.013],[-.017,-.121,.013]],.0044,13,9)
  rod(w,grip,.004,-.031,.007,.006,-.054,.014,.0085,.008,12)
  turn(w,bright,-.017,-.12,.013,[[.001,-.010],[.0045,-.010],[.006,-.006],[.006,.004],[.004,.006]],12)
  disc(w,'black',-.017,-.1303,.013,.0017,.001,8)
}

function hopper(p) {
  const g=group(p,'Smoked hopper and locking collar',-.079,.326,-.038)
  turn(g,satin,0,0,0,[[.067,-.001],[.067,.009],[.063,.018],[.059,.021]],28)
  turn(g,'blackMetal',0,0,0,[[.059,.018],[.064,.021],[.064,.025]],28)
  const smoke=mat('smoke',{color:0x272325,roughness:.18,metalness:.12})
  turn(g,smoke,0,0,0,[[.063,.024],[.072,.048],[.073,.059]],32)
  turn(g,bright,0,0,0,[[.072,.057],[.074,.059],[.074,.062],[.071,.064],
    [.058,.066],[.053,.065],[.0002,.066]],32)
  box(g,0xbcb8ae,0,.022,.064,.003,.004,.0006)

  const pad=group(p,'Tamper and ribbed mat',.078,.326,-.043,-.105)
  slab(pad,'rubber',0,.003,0,.128,.006,.178,.014,.0015,2)
  for (let i=-3;i<=3;i++) box(pad,grip,i*.013,.006,.059,.005,.002,.039)
  turn(pad,bright,0,.006,-.016,[[.029,0],[.029,.007],[.026,.010],[.014,.013]],20)
  turn(pad,grip,0,.006,-.016,[[.014,.012],[.012,.018],[.012,.026],[.017,.055],
    [.020,.061],[.020,.065]],20)
  turn(pad,bright,0,.006,-.016,[[.019,.064],[.020,.065],[.020,.076],[.018,.078],[.0002,.078]],20)
}

function powerLead(p,f) {
  // Lower receptacle in architecture/services.js. Keep slack on the stone
  // in the space between this machine, the plate and the blender's cord.
  const g=group(p,'Mains lead and moulded plug')
  const x=5.18-p.position.x, y=1.112-f.work, z=f.wall+.012-p.position.z
  box(g,'black',x,y,z+.015,.031,.027,.031,.005,2)
  rod(g,'rubber',x,y,z+.029,x,y,z+.049,.008,.0055,10)
  rod(g,'rubber',.107,.034,-.162,.107,.034,-.185,.009,.006,10)
  pipe(g,'black',[[.107,.034,-.183],[.112,.030,-.205],[.148,.012,-.214],
    [.184,.005,-.191],[.213,.00381,-.138],[.265,.00381,-.103],[.321,.00381,-.090],
    [.348,.005,-.076],[.355,.011,-.062],[.343,.030,-.064],[.303,.069,-.091],
    [.230,.124,-.144],[.140,.174,-.192],[x+.009,y-.003,z+.079],[x,y,z+.047]],.0038,42,7)
}

export function espresso(p,f) {
  const g=group(p,'Espresso machine · hopper, gauge and portafilter',f.rangeX+f.rangeW/2+.344,f.work,f.wall+.308)
  const unit=group(g,'Brushed steel espresso machine')
  chassis(unit)
  dripTray(unit)
  hood(unit)
  controls(unit)
  portafilter(unit)
  brewHead(unit)
  hopper(unit)
  powerLead(g,f)

  // The original builder also owns these counter items. Keep them in place.
  carton(g,-.233,0,-.056,.106,.298,.162,0x573728,0xa7774c,.053)
  aerosol(g,-.253,.085,0,0x83b446)
  silverware(g,-.272,-.001,.235,.38,'fork')
  const plate1=plate(g,.261,.001,.086,.104,'porcelain',true)
  plate1.scale.y=.71
  for(let i=0;i<4;i++){
    const a=-.7+.25*i
    ball(g,0xbebd79,.262+.083*Math.sin(a),.027,.086+.083*Math.cos(a),.009,.002,.005,6)
  }
}
