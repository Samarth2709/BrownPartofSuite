import {Color, DoubleSide, Float32BufferAttribute, Shape} from 'three'
import {box, group, mat, pipe, rod} from '../kit.js'
import {disc, extrude, pi, roundPlan, sheet, signed, slab, tau, turn} from '../common/forms.js'

const {cos, sin} = Math
const paper = (color,roughness=.86) => mat('paper',{color,roughness})

// Keep the ink on the surface of the paper, including the turned-up corner.
// The two prints are arrangements of colour only.
function printed(p,n,m,point,ink,roughness) {
  const colors = []
  const face = sheet(p,mat('paper',{color:0xffffff,vertexColors:true,roughness}),n,m,(u,v,i,j)=>{
    new Color(ink(u,v,i,j)).toArray(colors,colors.length)
    return point(u,v,i,j)
  })
  face.geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  return face
}

function jacket(u,v) {
  if (v>.49 && v<.79) {
    if (Math.abs(u-.5)<.09 && Math.abs(v-.64)<.04) return 0xa89a7d
    return 0xe8ddba
  }
  const wash = cos(18*u-6*v)+.5*sin(39*u+7*v)+.4*sin(21*v+11*u)
  if (v>.79) return wash>.45 ? 0x756555 : wash<-.39 ? 0xbab399 : 0x99947e
  if (v<.18+.05*wash) return wash>0 ? 0x725c64 : 0x9b827c
  return v<.33+.08*wash ? 0xb2a098 : wash>.4 ? 0x818982 : 0xc7c5b4
}

function binding(p,w,d,h,t,soft) {
  const a=w/2, b=d/2, joint=a-.006
  const color=soft ? 0xbeb59b : 0x303139
  const cover=soft ? paper(color,.49) : mat('linen',{color,roughness:.72})
  box(p,cover,-.003,t/2,0,w-.006,t,d,t*.38,1)

  // Rounded back with a slight swell at the shoulders of the glued sections.
  const spine = new Shape()
  spine.moveTo(joint+.0003,.0003)
  spine.lineTo(a-.002,.0003)
  spine.quadraticCurveTo(a+.0006,.0003,a+.0008,.004)
  spine.quadraticCurveTo(a+.003,h*.5,a+.0008,h-.004)
  spine.quadraticCurveTo(a+.0006,h-.0003,a-.002,h-.0003)
  spine.lineTo(joint+.0003,h-.0003)
  spine.closePath()
  extrude(p,cover,spine,0,0,0,d,.0003,3).rotation.x=pi/2

  // Slightly irregular steps on the three cut faces. Vary the paper at
  // the creases between signatures and recess the centre of the fore edge.
  const rows=[0,.065,.09,.19,.21,.32,.35,.49,.51,.61,.635,.75,.775,.876,.89,.976,1]
  const tint=(u,v,i,j)=> j%2 ? (soft?0xcebe9e:0xdbd8d1) : (soft?0xe7dac3:0xf6f2e9)
  const cut = j=> {
    const f=rows[j], trim=.0012+t*.47+.00021*cos(j*2.7)
    return [-a+trim+.0008*sin(f*pi),t+f*(h-2*t),b-trim]
  }
  for (const side of [-1,0,1]) {
    printed(p,1,rows.length-1,(u,v,i,j)=>{
      const [x,y,z]=cut(j)
      if (!side) return [x,y,(2*u-1)*z,u*2*z,y]
      const edge = side<0 ? 1-u : u
      return [x+(joint-x)*edge,y,side*z,u*(joint-x),y]
    },tint,.91)
  }
  const [x,y,z]=cut(rows.length-1)
  sheet(p,paper(soft?0xe3d6bc:0xf1eee5),1,1,
    (u,v)=>[x+u*(joint-x),y,z*(1-2*v)],joint-x,2*z)

  // Concentrate samples at the two edges of the cream band.
  const stops=soft ? [0,.05,.10,.15,.20,.25,.30,.35,.40,.45,.488,.492,.55,
    .61,.64,.67,.72,.788,.792,.86,.92,.965,1] : [0,.5,1]
  const nx=soft?12:3, nz=stops.length-1
  function surface(u,v,drop=0) {
    const tip=soft ? (1-u)**9*(.22+.78*v**7) : 0
    const crease=soft ? .00068*Math.max(0,1-Math.abs(12*u-11)) : 0
    const px=-a+u*(w-.006)+.00085*tip
    return [px,h+.0052*tip+crease-drop,b-v*d,px,v*d]
  }
  if (soft) printed(p,nx,nz,(u,v,i,j)=>surface(u,stops[j]),(u,v,i,j)=>jacket(u,stops[j]),.47)
  else sheet(p,cover,nx,nz,(u,v)=>surface(u,v))
  sheet(p,cover,nx,nz,(u,v,i,j)=>surface(1-u,stops[j],t))
  // The three exposed edges give even the curled soft cover a paper core.
  for (const side of [-1,0,1]) {
    sheet(p,cover,side ? nx : nz,1,(u,v,i)=>{
      const pt=side ? surface(side<0 ? u : 1-u,side<0 ? 1 : 0,t*v) : surface(0,stops[i],t*v)
      return [...pt.slice(0,3),u*(side?w:d),v*t]
    })
  }
}

function readers(p) {
  const g=group(p,'Folded glasses',2.263,0,2.366,.19)
  const acetate=mat('plastic',{color:0x211e22,roughness:.24})
  const lens=mat('glass',{color:0xcfdedc,opacity:.14,side:DoubleSide})
  const section=[[.0012,-.0016],[.0016,.0012],[-.0012,.0015],[-.0014,-.0013],[.0012,-.0016]]
  for (const s of [-1,1]) {
    const outline=(u,v=1,dr=0,z=0)=>{
      const a=tau*u
      return [s*.033+v*(.026+dr)*signed(cos(a),.8),.0196+v*(.018+dr)*signed(sin(a),.81),.009+z]
    }
    sheet(g,acetate,16,4,(u,v,i,j)=>outline(u,1,...section[j]),.143,.011,true)
    sheet(g,lens,16,1,(u,v)=>outline(u,.001+.999*v,-.0009,-.0015*(1-v)),.142,.026,true)
    const y=s<0?.011:.005
    box(g,acetate,s*.061,.030,.007,.009,.004,.006,.001,1)
    pipe(g,acetate,[[s*.063,.03,.007],[s*.064,.018,-.001],[s*.058,y,-.008],
      [-s*.025,y,-.014],[-s*.048,y,-.019],[-s*.058,.0018,-.025]],.0017,10,5)
  }
  pipe(g,acetate,[[-.009,.025,.009],[0,.029,.008],[.009,.025,.009]],.00145,5,5)
}

function caddy(p) {
  const bin=group(p,'White divided caddy',2.103,0,2.520)
  const shell=mat('plastic',{color:0xe6e6df,roughness:.46})
  const outline=roundPlan(.464,.15,.018).getPoints(3)
  outline.pop()
  const base=.006
  slab(bin,shell,0,base/2,0,.45,base,.136,.011,.001,2)
  // Rolled rim and the inner return of the tapered wall.
  const rings=[[-.007,.001],[-.003,.082],[.0004,.084],[.001,.101],
    [0,.102],[-.004,.102],[-.005,.099],[-.010,.006]]
  sheet(bin,shell,outline.length,rings.length-1,(u,v,i,j)=>{
    const {x,y}=outline[i%outline.length], [s,h]=rings[j]
    return [x*(1+s/.232),h,-y*(1+s/.075),u*1.2,h+s*.25]
  },1,1,true)
  for (const x of [.052,-.120])
    box(bin,shell,x,.049,0,.003,.086,.134,.0008,1)

  // The leading flap rests on the lip. The remaining flaps lean in sequence.
  const inserts=[
    [.0007,.148,.119,.52,0xc4ccbb],
    [-.010,.130,.136,.46,0xd7d6cb],
    [-.0194,.144,.106,.42,0xb8bebf],
    [-.0288,.150,.125,.36,0xf4eddb],
    [-.0406,.122,.113,.285,0xe1dacb]
  ]
  for (const [z,w,h,angle,color] of inserts) {
    const g=group(bin,'Folded stationery',.140,base+.00045*sin(angle),z)
    g.rotation.x=-angle
    box(g,paper(color),0,h/2,0,w,h,.002,.00055,1)
    sheet(g,mat('paper',{color,side:DoubleSide}),6,2,(u,v)=>{
      const arch=sin(pi*u)
      return [(.5-u)*w,h-(1-v)*(.009+.029*arch),-.00095-(.0026*arch+.00065*u*u)*(1-v)]
    },w,.038)
  }
  const caseBody=mat('rubber',{color:0x232325,roughness:.48})
  const pouch=group(bin,'Dark zip case',-.037,base,.003,-.04)
  for (const y of [.026,.080])
    box(pouch,caseBody,0,y,0,.145,.052,.107,.021,2)
  box(pouch,'black',0,.053,0,.135,.006,.098,.003,1)
  box(pouch,'steel',-.069,.057,-.019,.008,.006,.026,.002,1)
  box(bin,paper(0xc8c4af),-.168,base+.046,.012,.073,.092,.089,.002,1)
  box(bin,paper(0xabb6ad),-.168,base+.094,.012,.076,.004,.093,.001,1)
}

function stack(p) {
  const g=group(p,'Stack of books')
  const lower=group(g,'Charcoal cloth binding',2.038,0,2.305,-.081)
  binding(lower,.165,.228,.041,.002,false)
  // A folded slip tucks into the text block, overhanging the near edge.
  const fold=[[.014,.028],[.002,.028],[-.001,.027],[-.002,.023],[-.003,.009],[-.005,.004]]
  sheet(lower,mat('paper',{color:0xe7e0cd,side:DoubleSide}),3,fold.length-1,(u,v,i,j)=>{
    const [dx,y]=fold[j]
    return [-.0825+dx-.001*sin(u*pi)*v,y+.0008*u*v,.008-.035*u]
  },.035,.041)
  const upper=group(g,'Worn illustrated paperback',2.056,.041,2.323,-.045)
  binding(upper,.143,.207,.035,.0009,true)
}

function tabletopFrame(p) {
  const base=group(p,'Standing maple frame',1.733,0,2.346,.61)
  const maple=mat('maple',{color:0xc69868,roughness:.42})
  const tilt=.32
  const frame=group(base,'Recessed mount',0,.002*sin(tilt))
  frame.rotation.x=tilt
  box(frame,maple,0,.067,0,.196,.134,.006,.001,1)
  box(frame,paper(0xe2d6ba),0,.067,-.0035,.168,.106,.001)
  for (const s of [-1,1]) {
    box(frame,maple,0,.067+.060*s,-.007,.196,.014,.008,.001,1)
    box(frame,maple,.091*s,.067,-.007,.106,.014,.008,.001,1).rotation.z=pi/2
  }
  // Anonymous print in the small desk frame. Pale sky, low dark hills
  // and a single light stroke through the foreground.
  printed(frame,14,8,(u,v)=>[(.5-u)*.155,.020+v*.094,-.00415,u*.155,v*.094],(u,v)=>{
    if (v>.68+.11*cos(8*u)+.09*sin(15*u)) return 0xdfd8c2
    if (v>.41+.17*cos(10*u-1)) return 0x5a665c
    if (Math.abs(u-.49+.13*v)<.043) return 0xa6b7b5
    return u<.51 ? 0x343e39 : 0x3d4439
  },.31)
  const stand=group(base,'Hinged easel',0,.0017*sin(.43),.074)
  stand.rotation.x=-.43
  box(stand,mat('cardboard',{color:0x735c4a}),0,.050,0,.043,.10,.005,.0008,1)
}

function glassJar(p) {
  const g=group(p,'Small glass jar',1.888,0,2.288)
  const clear=mat('glass',{color:0xc3d0c9,opacity:.24,roughness:.12})
  turn(g,clear,0,0,0,[[.003,0],[.029,0],[.032,.003],[.033,.072],
    [.032,.073],[.030,.072],[.029,.006],[.003,.006]],18)
  disc(g,mat('porcelain',{color:0xdad4be,roughness:.68}),0,.006,0,.0288,.028,18,.0292)
  disc(g,'cotton',0,.034,0,.0014,.006,6)
}

function dish(p) {
  const g=group(p,'Dark glazed dish',1.653,0,2.510)
  const glaze=mat('porcelain',{color:0x3a3333,roughness:.26})
  turn(g,glaze,0,0,0,[[.034,.003],[.037,0],[.040,0],[.041,.003],
    [.055,.008],[.065,.018],[.066,.021],[.063,.021],[.054,.012],[.039,.007]],22)
  disc(g,glaze,0,.003,0,.039,.004,22)
  turn(g,paper(0xb78a65,.56),0,0,0,[[.066,.021],[.065,.022],[.063,.021]],22)
}

function handheld(p) {
  const g=group(p,'Aqua and white appliance',2.411,0,2.488,.23)
  const ivory=mat('plastic',{color:0xebece7})
  const aqua=mat('plastic',{color:0x8fc8cd,roughness:.29})
  turn(g,ivory,0,0,0,[[.001,0],[.036,0],[.040,.005],[.038,.025],
    [.026,.059],[.022,.068],[.020,.074]],14)
  rod(g,ivory,0,.066,0,-.019,.165,0,.020,.023,12)
  const head=group(g,'Round head',.006,.166)
  head.rotation.z=pi/2
  turn(head,ivory,0,0,0,[[0,0],[.021,.003],[.027,.013],[.030,.060],[.027,.086]],14)
  turn(head,aqua,0,0,0,[[.027,.021],[.0305,.023],[.032,.040],[.031,.067],[.027,.089]],14)
  disc(head,'steel',0,.089,0,.027,.004,14)
  disc(head,ivory,0,.093,0,.023,.001,14)
  pipe(g,ivory,[[.034,.016,0],[.048,.004,-.017],[.039,.002,-.064],
    [.001,.002,-.077],[-.022,.002,-.046],[-.008,.002,-.040],[.014,.002,-.058]],.0018,14,5)
}

export function books(parent,id) {
  if (id!=='C') return
  const p=group(parent,'Books and keepsakes · C',0,.658)
  stack(p)
  readers(p)
  caddy(p)
  tabletopFrame(p)
  glassJar(p)
  dish(p)
  handheld(p)
  return p
}
