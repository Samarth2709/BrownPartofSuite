import * as T from 'three'
import {block, box, group, mat, mesh, rod} from '../kit.js'
import {disc, pi, seeded, sheet, slab, turn} from '../common/forms.js'

// The grille turns the two front corners. Stagger the punched holes and
// roll their rims inwards, keeping an opaque dark backing at distant mips.
let perforated
function grilleMaterial() {
  if (perforated) return perforated
  const w=64,h=56, color=new Uint8Array(4*w*h), normal=new Uint8Array(4*w*h)
  for (let j=0;j<h;j++) for (let i=0;i<w;i++) {
    const v=(j+.5)/14, y=(v-Math.round(v))*.866
    const u=(i+.5)/16+.5*Math.round(v), x=u-Math.round(u)
    const d=Math.hypot(x,y), p=4*(i+w*j)
    const lip=Math.max(0,1-Math.abs(d-.337)*12)
    const shade=54+178*T.MathUtils.smoothstep(d,.287,.363)+22*lip
    color.set([shade,shade,shade,255],p)
    const s=.76*lip
    normal.set([128-127*s*x/d,128-127*s*y/d,128+127*Math.sqrt(1-s*s),255],p)
  }
  function texture(data,name) {
    const t=new T.DataTexture(data,w,h)
    t.name=name
    t.wrapS=t.wrapT=T.RepeatWrapping
    t.repeat.set(1/.0152,1/.013164)
    t.generateMipmaps=true
    t.magFilter=T.LinearFilter
    t.minFilter=T.LinearMipmapLinearFilter
    t.anisotropy=4
    t.needsUpdate=true
    return t
  }
  const map=texture(color,'Speaker · perforated enamel')
  map.colorSpace=T.SRGBColorSpace
  perforated=mat(0x292b2e,{map,normalMap:texture(normal,'Speaker · punched rims'),
    roughness:.49,metalness:.29,vertexColors:true,userData:{bakeColor:0x1c1e20}})
  return perforated
}

// Horizontal mould sections in millimetres. The front arch grows deeper
// toward the top, where the glossy brow sweeps back into the side cheeks.
const frontEnd=22
function section(y,w=172,f=149,b=-154,r=43,rear=19,crown=10) {
  const path=[]
  function corner(cx,cz,radius,start,n) {
    for(let i=0;i<=n;i++) {
      const a=(start+i/n)*pi/2
      path.push([cx+radius*Math.sin(a),y,cz+radius*Math.cos(a)])
    }
  }
  corner(-w+r,f-r,r,-1,5)
  for(let i=1;i<12;i++){
    const t=i/6-1
    path.push([(w-r)*t,y,f+crown*(1-t*t)])
  }
  corner(w-r,f-r,r,0,5)
  corner(w-rear,b+rear,rear,1,3)
  corner(-w+rear,b+rear,rear,2,3)
  path.push(path[0])
  return path
}

function skin(g,m,rows,part='wrap') {
  const start=part==='back'?frontEnd:0
  const n=(part==='face'?frontEnd:rows[0].length-1)-start
  const u=[0],v=Array(n+1).fill(0)
  for(let i=1;i<=n;i++){
    const [x,,z]=rows[0][start+i], [a,,b]=rows[0][start+i-1]
    u.push(u[i-1]+Math.hypot(x-a,z-b))
  }
  return sheet(g,m,n,rows.length-1,(_,__,i,j)=>{
    const [x,y,z]=rows[j][start+i]
    if(j){
      const [a,b,c]=rows[j-1][start+i]
      v[i]+=Math.hypot(x-a,y-b,z-c)
    }
    return [x*.001,y*.001,z*.001,u[i]*.001,v[i]*.001]
  },1,1,part==='wrap')
}

function cap(g,m,row,up) {
  const pos=[],uv=[],idx=[]
  const zc=(row[11][2]+row[frontEnd+4][2])/2
  for(const [x,y,z] of [[0,row[0][1],zc],...row.slice(0,-1)]){
    pos.push(.001*x,.001*y,.001*z)
    uv.push(.001*x,-up*.001*z)
  }
  for(let i=1;i<row.length;i++) {
    const next=i===row.length-1?1:i+1
    if(up>0) idx.push(0,i,next)
    else idx.push(0,next,i)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  mesh(g,m,geo)
}

function cabinet(g,body,trim,seal) {
  // A raised rear sill leaves the axle and tyre tread clear of the underside.
  const foot=section(19,159,141,-80,36,14,9)
  cap(g,seal,foot,-1)
  skin(g,trim,[foot,section(20,166,146,-82,40),section(24,171,149,-84),
    section(31,172,149,-85),section(41,172,149,-85),section(43,171,148,-85)])
  const lower=section(46,172,149,-85), upper=section(487)
  skin(g,seal,[section(43,171,148,-85),section(44,170,147,-85),lower])
  const rows=[lower,section(58,172,149,-89),section(68,172,149,-98),
    section(74,172,149,-113),section(77,172,149,-143),section(82,172,149,-152),
    section(90),upper]
  skin(g,body,rows,'back')
  const grille=skin(g,grilleMaterial(),Array.from({length:25},(_,i)=>section(46+441*i/24)),'face')
  grille.name='Curved steel speaker grille'
  const tint=[],p=grille.geometry.attributes.position
  // Only a faint change in the black backing reveals the driver surrounds.
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i)
    const d=Math.min(Math.hypot(x,y-.202)/.128,Math.hypot(x,y-.401)/.066)
    const shade=.70+.30*T.MathUtils.smoothstep(d,.83,1.04)+.11*Math.exp(-((d-.55)**2)*33)
    tint.push(shade,shade,shade)
  }
  grille.geometry.setAttribute('color',new T.Float32BufferAttribute(tint,3))

  const brow=section(491)
  skin(g,seal,[upper,section(488,171,148,-153),section(490,171,148,-153),brow])
  const shoulder=[brow,section(505),section(542),section(571,172,149,-154,47),
    section(600,172,149,-154,57),section(631,172,149,-154,73),section(650,172,149,-154,90)]
  skin(g,body,shoulder,'back')
  skin(g,mat('smoke',{color:0x101216,roughness:.205,metalness:.14}),shoulder,'face')
    .name='Smoked upper fascia'

  // A continuous return from the lid into the hand well, ahead of the rails.
  const deck=section(662,163,140,-145,85,12,9)
  const opening=section(662,106,61,-138,37,10,4)
  const bottom=section(606,96,51,-128,27,7,4)
  skin(g,body,[shoulder.at(-1),section(654,172,149,-154,92),section(658,170,147,-152,91),
    section(661,167,144,-149,89),deck])
  skin(g,body,[deck,opening])
  skin(g,trim,[opening,section(661,104,59,-136,35,9,4),section(659,103,58,-135,34,8,4),
    section(614,102,57,-134,33,8,4),section(608,100,55,-132,31,8,4),bottom])
  cap(g,seal,bottom,1)
}

function controls(g,trim,seal) {
  const pad=mat('rubber',{color:0x282b30,roughness:.54})
  const key=mat('rubber',{color:0x1a1c20,roughness:.47})
  const ink=mat('plastic',{color:0x8c8f91,roughness:.56})
  slab(g,seal,0,.632,.015,.202,.054,.091,.033,.002,5)
  slab(g,pad,0,.659,.015,.198,.006,.088,.032,.0014,5)
  for(const i of [-2,-1,0,1,2]){
    const x=i*.03
    slab(g,key,x,.663,.012,.021,.004,.016,.005,.001,2)
    if(i===0){
      disc(g,ink,x,.6649,.012,.0036,.0005,3).rotation.y=pi/2
    }else if(Math.abs(i)===1){
      box(g,ink,x,.66514,.012,.007,.00038,.0011)
      if(i>0) box(g,ink,x,.66517,.012,.0011,.00038,.007)
    }else if(i<0) {
      for(let j=-1;j<=1;j++) box(g,ink,x+j*.0025,.66514,.012,.0012,.00038,j?.003:.007)
    }else{
      disc(g,ink,x,.6649,.012,.0038,.0004,12)
      disc(g,key,x,.66525,.012,.0027,.0003,12)
    }
  }
  for(let j=-2;j<=2;j++) disc(g,trim,.006*j,.6619,.034,.0013,.0003,7)
}

function pullHandle(g,trim,seal) {
  const tube=mat('blackMetal',{color:0x282a2e,roughness:.35,metalness:.48})
  const grip=group(g,'Telescoping pull handle',0,0,-.107)
  for(const s of [-1,1]){
    const x=.084*s
    box(grip,seal,x,.610,0,.029,.009,.033,.003,1)
    box(grip,trim,x,.626,0,.023,.028,.026,.003,2)
    box(grip,tube,x,.719,0,.017,.169,.019,.0028,2)
    box(grip,trim,x,.802,0,.018,.006,.020,.0018,1)
    box(grip,tube,x,.886,0,.014,.168,.016,.0023,2)
    box(grip,trim,x,.969,0,.027,.032,.030,.004,2)
  }
  box(grip,trim,0,.984,0,.207,.030,.034,.006,3)
  box(grip,seal,0,.969,0,.14,.009,.028,.004,2)
  slab(grip,seal,0,.998,0,.065,.003,.025,.005,.0007,2)
  slab(grip,tube,0,.999,0,.060,.003,.021,.003,.0008,2)
}

function runningGear(g,trim,seal) {
  const tread=mat('rubber',{color:0x28292a,roughness:.79})
  for(const s of [-1,1]){
    box(g,seal,s*.116,.010,.098,.061,.020,.048,.005,2)
    box(g,trim,s*.127,.054,-.120,.019,.054,.052,.007,2)
    const hub=group(g,'Inset wheel',s*.153,.036,-.120)
    hub.rotation.z=-s*pi/2
    turn(hub,tread,0,0,0,[[.018,-.014],[.031,-.014],[.035,-.012],[.036,-.008],
      [.036,.008],[.035,.012],[.031,.014],[.021,.014],[.018,.012],[.018,-.014]],20)
    disc(hub,trim,0,-.019,0,.0185,.030,18)
    disc(hub,seal,0,.010,0,.013,.002,14)
    disc(hub,'blackMetal',0,.012,0,.006,.002,10)
  }
}

function details(g,trim,seal) {
  const flap=group(g,'Rubber side cover',.172,.238,-.065,pi/2)
  box(flap,seal,0,0,0,.119,.046,.002,.0008,1)
  box(flap,mat('rubber',{color:0x303135}),0,0,.001,.114,.041,.003,.0014,2)
  box(flap,trim,-.045,0,.0025,.009,.024,.001,.0004,1)
  // Keep the unseen rear closed, with a small screwed access hatch.
  const back=group(g,'Service hatch',0,.194,-.154,pi)
  box(back,seal,0,0,0,.198,.162,.002,.0009,1)
  box(back,trim,0,0,.001,.194,.158,.003,.0014,1)
  for(const x of [-.086,.086]) for(const y of [-.068,.068])
    rod(back,'blackMetal',x,y,.002,x,y,.0029,.003,.0026,8)
  // Short, broken rub marks in the finish, mostly around the lower edge.
  const rng=seeded(173),wear=mat('rubber',{color:0x434245,roughness:.63})
  for(const [y,z,len] of [[.56,-.068,.047],[.092,.062,.019],[.098,.04,.016],[.134,-.106,.027]]){
    const slope=(rng()-.5)*.25
    sheet(g,wear,5,1,(u,v)=>{
      const t=(u-.5)*len
      return [.17224,y+t*slope+(v-.5)*(.00018+.0008*Math.sin(pi*u))+.00016*rng(),z-t]
    },len,.001)
  }
}

export function rollingCase(p,x,z) {
  const g=group(p,'Wheeled black speaker',x,0,z,.83)
  block(g,0,.325,0,.344,.65,.317)
  const body=mat('plastic',{color:0x1b1d21,roughness:.425})
  const trim=mat('plastic',{color:0x17191d,roughness:.32})
  const seal=mat('rubber',{color:0x101114,roughness:.67})
  cabinet(g,body,trim,seal)
  controls(g,trim,seal)
  pullHandle(g,trim,seal)
  runningGear(g,trim,seal)
  details(g,trim,seal)
  return g
}
