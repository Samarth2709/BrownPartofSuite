import * as T from 'three'
import { block, box, group, mat, mesh, pipe, rod } from '../../kit.js'
import { disc, sheet, tau, turn } from '../../common/forms.js'

const { sin, cos } = Math
const shell = mat('plastic', { color:0x1e1e23, roughness:.34 })
const grille = mat('plastic', { color:0x2b2b30, roughness:.43 })
const cavity = mat(0x0c0c10, { roughness:.84 })
const chrome = mat('chrome', { color:0xdad9d7, metalness:.88, roughness:.17 })
const pearl = mat('plastic', { color:0xd7d6d2, roughness:.31, metalness:.23 })

// The rear (toward the aisle) has a broader bow than the outlet. Keep
// common stations around the case, vent cutouts, handle and plated crown.
const step = tau/32
function outline(i, w=.066, d=.087) {
  const a=i*step
  return [w*sin(a)*(1+.095*cos(a)), d*cos(a)]
}

function wrap(p, m, rows, start=0, count=32) {
  return sheet(p,m,count,rows.length-1,(u,v,i,j)=>{
    const [y,w,d]=rows[j], [x,z]=outline(start+i,w,d)
    return [x,y,z,.015*i,y+.001*j]
  },1,1,count===32)
}

// Planar caps share an upright print layout. Seen from the outlet, +X is
// right and +Z is up after the bedroom's reflection.
function cap(p,m,y,perimeter,n=32) {
  const g=new T.CircleGeometry(1,n).rotateX(-tau/4)
  const { position, uv }=g.attributes
  for(let i=0;i<=n+1;i++) {
    const [x,z]=perimeter(tau*(i-1)/n,i===0?0:1)
    position.setXYZ(i,x,0,z)
    uv.setXY(i,.5+x/.14,.5+z/.18)
  }
  return mesh(p,m,g,0,y,0)
}

function base(p) {
  const foot=group(p,'Weighted foot and swivel bearing')
  const graphite=mat('plastic',{ color:0x535359, roughness:.32, metalness:.27 })
  wrap(foot,'rubber',[[0,.068,.083],[.005,.069,.084]])
  cap(foot,'rubber',0,(a,r)=>outline(a/step,.068*r,.083*r)).rotation.z=Math.PI
  wrap(foot,graphite,[
    [.004,.068,.083],[.005,.073,.089],[.008,.074,.090],
    [.029,.071,.088],[.034,.069,.085],[.037,.065,.081],[.038,.039,.039]
  ])
  disc(foot,'black',0,.036,0,.042,.009,24)

  // Strain relief stays on the plinth. The lead sinks into the long pile,
  // bends around the sewn edge at room Z=1.615, then runs under the bed.
  const lead=group(p,'Tower fan power lead')
  rod(lead,'rubber',0,.028,.082,0,.025,.096,.008,.0045,10)
  pipe(lead,'black',[
    [0,.026,.092],[0,.023,.102],[.001,.014,.118],[.007,.010,.142],
    [.031,.010,.174],[.077,.009,.199],[.116,.010,.220],[.149,.009,.231],
    [.157,.007,.234],[.168,-.002,.238],[.193,-.003,.247],
    [.269,-.003,.266],[.393,-.003,.31],[.498,-.003,.362],
    [.623,-.003,.401],[.780,-.003,.422],[.992,-.003,.431],[1.185,-.003,.402]
  ].map(([x,y,z])=>[x,y,z-.042*Math.min(1,Math.max(0,x/.18))]),.00285,72,6)
}

function vents(p) {
  const y0=.022, y1=.435
  const rear=group(p,'Curved intake grille and filter')
  for(const start of [5,20]) wrap(p,shell,[[y0],[y1]],start,7)
  for(const [start,count,s] of [[-5,10,1],[12,8,-1]]) {
    // Returns close off both ends of the perforated portions of the shell.
    sheet(p,cavity,count,1,(u,v,i)=>{
      const [x,z]=outline(start+i)
      return [x,y0+v*(y1-y0),z-s*.012]
    },.16,y1-y0)
    for(const edge of [0,count]) {
      const [x,z]=outline(start+edge)
      sheet(p,shell,1,1,(u,v)=>[x,y0+v*(y1-y0),z-s*.012*(edge?1-u:u)],.012,y1-y0)
    }
  }

  // Roll both edges of each bowed louvre. Index only within one slat so
  // there are real gaps between them all the way back to the filter.
  const rows=54, pitch=(y1-y0)/rows
  const blade=[[-.0012,-.013],[-.0012,-.00045],[-.0008,0],
    [.0008,0],[.0012,-.00045],[.0012,-.013]]
  const g=new T.BufferGeometry(), pos=[], uv=[], idx=[]
  for(let row=0;row<rows;row++) for(let j=0;j<blade.length;j++) {
    const [dy,dz]=blade[j], y=y0+(row+.5)*pitch+dy
    for(let i=0;i<=6;i++) {
      const [x,z]=outline((i/6-.5)*10), k=pos.length/3
      pos.push(x,y,z+dz)
      uv.push(i*.024,y+dz*.1)
      if(i&&j)idx.push(k-8,k-7,k-1,k-1,k-7,k)
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx)
  g.computeVertexNormals()
  mesh(rear,grille,g).name='Rounded horizontal louvres'
  for(const i of [-1.43,1.43]) {
    const [x,z]=outline(i)
    box(rear,shell,x,(y0+y1)/2,z-.005,.0024,y1-y0,.009)
  }
  box(rear,'black',0,y1-.007,.084,.014,.019,.008,.0015,1)

  const outlet=group(p,'Outlet guide vanes')
  for(let i=-8;i<=8;i++) {
    const [x,z]=outline(16+i*.46)
    box(outlet,grille,x,(y0+y1)/2,z+.005,.0022,y1-y0,.011).rotation.y=.22
  }
  for(let i=1;i<=7;i++) {
    sheet(outlet,shell,8,3,(u,v,k,j)=>{
      const [x,z]=outline(12+k)
      return [x,y0+i*(y1-y0)/8+(j<2?-.001:.001),z+(j===0||j===3?.012:.0008)]
    },.106,.025)
  }
}

// One pad-print map shared by the black fascia and the two light controls.
// The 34 s overhead view is from behind, so the factory legends face away.
let ink
function legends() {
  if(ink || typeof document==='undefined') return ink
  const canvas=document.createElement('canvas')
  canvas.width=700
  canvas.height=900
  const ctx=canvas.getContext('2d')
  ctx.translate(350,450)
  ctx.scale(5,5) // millimetres, with the canvas Y axis pointing toward -Z
  ctx.fillStyle='#242529'
  ctx.fillRect(-70,-90,140,180)
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  ctx.fillStyle='#ecebea'
  ctx.font='600 4.4px Arial'
  ctx.fillText('HEPA/UV RESET',0,50)
  ctx.font='600 6px Arial'
  ctx.fillStyle='#c7dadc'
  ctx.fillText('germguardian',0,60)
  ctx.strokeStyle='#e0e1df'
  ctx.lineWidth=.65
  ctx.beginPath()
  ctx.arc(0,69,2.9,-.16*tau,.66*tau)
  ctx.moveTo(0,65.4)
  ctx.lineTo(0,69)
  ctx.stroke()
  // Chipped paint on the left shoulder.
  ctx.strokeStyle='#aaa8a1'
  for(const [x,y,d] of [[-48,52,9],[-44,41,3],[-53,35,2],[-54,34,4],[-51,33,1]]) {
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(x+d*.36,y-d)
    ctx.stroke()
  }
  ctx.fillStyle='#e3e2de'
  ctx.fillRect(-28,-44,56,56)
  ctx.fillRect(-11,24,22,15)
  ctx.fillStyle='#292a2d'
  ctx.font='600 5.4px Arial'
  ctx.fillText('UV',0,31)
  for(let i=0;i<4;i++) {
    const a=(i-1)*.49
    ctx.fillText(String(i),23*sin(a),-16-23*cos(a))
  }
  ink=new T.CanvasTexture(canvas)
  ink.name='Fan dial, UV button and reset legend'
  ink.colorSpace=T.SRGBColorSpace
  ink.anisotropy=4
  return ink
}

function controls(p) {
  const panel=group(p,'Silver dial and UV controls')
  const map=legends()
  const printed=bakeColor=>{
    const stock=mat(bakeColor,{roughness:.35})
    if(!map) return stock
    // Keep the canvas out of kit's serialized material cache key.
    const finish=stock.clone()
    finish.color.setHex(0xffffff)
    finish.map=map
    return finish
  }
  const light=printed(0xe3e2de)
  cap(panel,printed(0x28292c),.528,(a,r)=>outline(a/step,.061*r,.082*r))
  const ellipse=(x,z,w,d)=>(a,r)=>[x+w*r*sin(a),z+d*r*cos(a)]
  const rim=turn(panel,chrome,0,.528,.008,[
    [.044,-.0004],[.044,.0008],[.042,.0028],[.039,.0036],[.0002,.0036]
  ],32)
  rim.scale.z=.053/.044
  const key=disc(panel,'black',0,.531,-.031,.009,.0013,18)
  key.scale.z=.7
  turn(panel,pearl,0,.532,-.031,[[.0086,0],[.008,.0027]],18).scale.z=.7
  cap(panel,light,.5347,ellipse(0,-.031,.008,.0056),18).name='UV button'
  disc(panel,'smoke',0,.528,-.075,.0024,.0008,12)
  turn(panel,chrome,0,.5315,.016,[
    [.033,0],[.031,.0018],[.029,.005],[.027,.0055],[.026,.004]
  ],28)
  disc(panel,'black',0,.5315,.016,.0265,.0045,28)
  turn(panel,pearl,0,.5357,.016,[[.026,0],[.0258,.003]],28)
  cap(panel,light,.5387,ellipse(0,.016,.0258,.0258),28).name='Speed selector · 0 1 2 3'
  turn(panel,pearl,0,.5387,.016,[
    [.020,0],[.019,.0015],[.017,.0013],[.014,.0004],[.0002,.0004]
  ],24)
  box(panel,pearl,0,.543,.016,.006,.01,.042,.0027,2).name='Rotary grip'
  box(panel,'black',0,.5478,.031,.001,.0004,.004)
}

function housing(p) {
  wrap(p,shell,[[.001,.035,.035],[.001,.063,.083],[.004],[.022],[.022,.049,.066]])
  vents(p)
  wrap(p,shell,[[.435,.047,.063],[.435],[.447],[.449,.065,.086],[.451],[.46]])
  wrap(p,shell,[[.46],[.49]],4,24)
  // Pocket underneath the cap with radiused ends and a central release.
  const pocket=[[.46,0],[.462,.002],[.463,.028],[.466,.032],
    [.485,.032],[.488,.028],[.489,.002],[.49,0]]
  sheet(p,shell,8,pocket.length-1,(u,v,i,j)=>{
    const [y,inset]=pocket[j]
    const [x,z]=outline(i-4)
    return [x,y,z-inset,.105*u,.09*v]
  })
  for(const i of [-4,4]) {
    const [x,z]=outline(i)
    sheet(p,shell,1,1,(u,v)=>[x,.46+.03*v,z-.032*(i<0?u:1-u)],.032,.03)
  }
  box(p,'black',0,.457,.084,.031,.009,.009,.002,1)
  wrap(p,chrome,[[.49,.04,.048],[.49],[.494,.067,.088],[.519,.066,.087],
    [.525,.064,.085],[.528,.061,.082]])
  for(const i of [-2,2]) {
    const [x,z]=outline(i,.067,.088)
    const screw=group(p,'Recessed cross-head fastener',x,.499,z,i*.215)
    rod(screw,'steel',0,0,-.002,0,0,.001,.005,.0044,12)
    for(const a of [0,tau/4])box(screw,'black',0,0,.00115+a*.00006,.005,.001,.0005).rotation.z=a+.3
  }
}

export function fan(p) {
  const g=group(p,'Tower fan · B',4.476,.006,1.459,-tau/4)
  block(g,0,.28,0,.18,.56,.18)
  base(g)
  const head=group(g,'B oscillating head',0,.042,0)
  head.scale.y=.946
  housing(head)
  controls(head)
  return g
}
