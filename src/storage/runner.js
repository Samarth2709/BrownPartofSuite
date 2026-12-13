import * as T from 'three'
import { group, mat, mesh, box } from '../kit.js'
import { seeded, sheet, signed, tau } from '../common/forms.js'
import { levels } from '../layout.js'

const { sin, cos, min, max, abs, hypot } = Math

function tint(obj, colors, name) {
  obj.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  obj.name=name
}

// Each lock grows from two points on the actual cut edge. The binding shows
// through the gaps. Use short, uneven tips so it reads as pile, not fringe.
function cutEnds(p, rim, fabric, rand) {
  const pos=[], uv=[], colors=[], indices=[]
  function vertex(x,y,z,tone) {
    pos.push(x,y,z)
    uv.push(x,-z)
    colors.push(tone,tone,tone)
    return pos.length/3-1
  }
  for(let k=0;k<rim.length;k++) {
    const a=rim[k], b=rim[(k+1)%rim.length]
    const dx=b.x-a.x, dz=b.z-a.z, length=hypot(dx,dz)
    const n=Math.ceil(length/.00335)
    let prev=vertex(a.x,a.y,a.z,a.tone)
    for(let i=1;i<=n;i++) {
      const t=i===n ? 1 : (i+.52*(rand()-.5))/n
      const x=a.x+t*dx, y=a.y+t*(b.y-a.y), z=a.z+t*dz
      const tone=a.tone+t*(b.tone-a.tone)
      const root=vertex(x,y,z,tone)
      const lean=(.0013*sin((a.s+t*length)*162)-.0017+.0026*(rand()-.5))/length
      const reach=(.003+.0033*rand())/length
      const tip=vertex(x+dz*reach+dx*lean,y+.001-.0032*rand(),z-dx*reach+dz*lean,
        tone*(.74+.61*rand()))
      indices.push(prev,root,tip)
      prev=root
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  tint(mesh(p,fabric,g),colors,'Cut ends over the stitched edge')
}

function carpet(parent) {
  const p=group(parent,'Charcoal runner',8.538,0,1.69)
  const w=.558, d=2.561, nx=10, nz=40, rand=seeded(343)
  const fabric=mat('terry',{color:0x343338,roughness:.89,vertexColors:true})
  const rows=Array.from({length:nz+1},()=>[]), colors=[]
  const axis=(i,n,size)=>i===0 ? .0063 : i===n ? size-.0063 : .019+(size-.038)*(i-1)/(n-2)
  const top=sheet(p,fabric,nx,nz,(u,v,i,j)=>{
    const k=nz-j, sx=i===0 ? -1 : i===nx ? 1 : 0, sz=k===0 ? -1 : k===nz ? 1 : 0
    const corner=sx && sz, scale=corner ? Math.SQRT1_2 : 1
    let x=axis(i,nx,w), z=axis(k,nz,d)
    const wave=sin(17*x+8*z)+.55*cos(31*x-19*z)+.4*sin(59*z+37*x)
    const crimp=(corner ? .004 : 0)+.00084*(1+wave*.51)
    x-=sx*crimp
    z-=sz*crimp
    // Broad sweeps of brushed nap and a little local compression. Leave a
    // level bearing surface at the far end under both soles and the carton.
    const sweep=sin(14*x+3*z+sin(10*z+6*x))
    const nap=.14*sweep+.12*cos(13*z-7*x+wave)+.05*wave+.22*(rand()-.5)
    const y=sx || sz ? .0083+.00032*wave : z<.70 ? .010 : .00955+.0008*nap
    const tone=1+nap-(sx || sz ? .09 : 0)
    colors.push(tone,tone,tone)
    rows[k][i]={x,y,z,tone,nx:sx*scale,nz:sz*scale}
    return [x,y,z,.91*x+.005*wave,-.94*z+.012*sweep]
  })
  tint(top,colors,'Brushed charcoal pile')

  const rim=[]
  for(let i=0;i<nx;i++)rim.push(rows[0][i])
  for(let i=0;i<nz;i++)rim.push(rows[i][nx])
  for(let i=nx;i>0;i--)rim.push(rows[nz][i])
  for(let i=nz;i>0;i--)rim.push(rows[i][0])
  let length=0
  for(let i=0;i<rim.length;i++) {
    const a=rim[i], b=rim[(i+1)%rim.length]
    a.s=length
    length+=hypot(a.x-b.x,a.z-b.z)
  }
  const roll=[[0,1,.93],[.002,.64,.56],[.004,.74,.91],[.0063,.6,1],[.0063,.23,.78],[.005,0,.5]]
  const yarn=[], band=mat('wool',{color:0x2f2e34,vertexColors:true})
  const hem=sheet(p,band,rim.length,roll.length-1,(u,v,i,j)=>{
    const a=rim[i%rim.length], [dr,h,t]=roll[j]
    yarn.push(t,t,t)
    return [a.x+dr*a.nx,a.y*h,a.z+dr*a.nz,i===rim.length ? length : a.s,.013*v]
  },1,1,true)
  tint(hem,yarn,'Overlocked binding')
  cutEnds(p,rim,fabric,rand)
}

// Contours from the EVA outsole, up the padded toe, around the turned
// opening and back down inside the heel cup. Dimensions in mm. Each row
// gives toe Z, heel Z, half-width, toe height, heel height and yarn value.
const contours=[
  [-120,119,48,0,0,.48],[-125,124,52,1,1,.63],[-127,126,54,5,5,.77],
  [-126,125,53,8,8,.56],[-129,128,56,11,11,.94],[-129,128,56,14,14,1.09],
  [-126,126,54,16,16,.7],[-128,125,55,24,18,.94],[-123,124,55,38,20,1],
  [-110,123,54,48,21,1.08],[-99,122,53,49,22,.86],[-80,121,52,59,22,1.1],
  [-68,120,51,58,22,.88],[-48,119,50,67,22,1.06],[-33,118,48,65,21,.87],
  [-22,116,47,69,21,1.1],[-16,114,45,66,20,1.16],[-15,112,43,61,19,.91],
  [-22,110,41,55,18,.62],[-36,108,39,23,17,.42],[-25,98,34,15,15,.79],
  [0,86,27,14,14,.96],[22,71,18,13,13,.88],[40,52,5,13,13,.86]
]

function slipper(parent, hand, x, z, yaw) {
  const p=group(parent,hand===1 ? 'Right slipper' : 'Left slipper',x,.010,z,yaw)
  const terry=mat('terry',{color:0xbfa69c,vertexColors:true})
  const colors=[], n=26
  const shoe=sheet(p,terry,n,contours.length-1,(u,v,i,j)=>{
    const [front,back,r,high,low,shade]=contours[j]
    const a=tau*u, c=cos(a), s=sin(a), t=.5-.5*c
    const toe=t*t*(3-2*t), upper=j>6 && j<19
    const fold=upper ? toe*(1.25*sin(8*a+hand+.32*j)+.67*cos(13*a-.45*j)) : 0
    const cap=j===0 || j===contours.length-1
    const width=r*(cap ? .92 : .948-.093*c+.031*cos(2*tau*t))
    const bias=cap ? 0 : hand*(1.5-6*toe+1.7*sin(t*tau))
    const dx=width*signed(s,.76)+bias+fold
    const draw=upper ? .82*max(0,front+back)*t*(1-t) : 0
    const dz=back+(front-back)*t+.52*fold-draw
    const roll=j===0 ? 0 : 5*max(0,-c)**10+2*max(0,c)**10
    const dy=low+(high-low)*toe+roll*max(0,1-j/8)+fold
    const tone=shade*(1+.04*sin(6*a+j*.7)+.025*cos(11*a-hand*j))
    colors.push(tone,tone,tone)
    return [dx*.001,dy*.001,dz*.001,dx*.001,(dy*.38-dz)*.001]
  },1,1,true)
  // The small inner ring is flat. Close it and the underside with fans.
  const g=shoe.geometry, idx=Array.from(g.index.array), end=(contours.length-1)*(n+1)
  for(let i=1;i<n-1;i++)idx.push(0,i+1,i,end,end+i,end+i+1)
  g.setIndex(idx)
  tint(shoe,colors,'Ribbed plush, rolled collar and inset footbed')
}

function tissues(parent) {
  const p=group(parent,'Tissue carton',8.64,.010,2.1625,-.169)
  const stock=mat('paper',{color:0xf1eee5,roughness:.72})
  const ink=mat('paper',{color:0xffffff,vertexColors:true,roughness:.67})
  box(p,stock,0,.055,0,.120,.110,.236,.0016,2).name='Folded carton'
  // Broad washes of print on the long panel, short end and top. The two
  // dark crescents flank a low fold of tissue left in the dispenser.
  const violet=new T.Color(0x634b97), blush=new T.Color(0xe7b6be)
  const blue=new T.Color(0x657cac), amber=new T.Color(0xe2c792)
  function panel(n,k,point,name) {
    const colors=[]
    const face=sheet(p,ink,n,k,(u,v)=>{
      const [x,y,z,color]=point(u,v)
      colors.push(color.r,color.g,color.b)
      return [x,y,z]
    },n===4 ? .106 : .228,.106)
    tint(face,colors,name)
  }
  panel(12,5,(u,v)=>{
    const t=.5+.5*sin(6*u-2*v)
    const color=violet.clone().lerp(blue,.54*t).lerp(amber,u*u*(1-v))
    color.lerp(blush,.55*Math.exp(-((u-.54+.17*v)**2)*64))
    return [.06025,.003+.106*v,.114-.228*u,color]
  },'Violet and gold side panel')
  panel(4,3,(u,v)=>[(u-.5)*.106,.006+.10*v,.11825,
    blue.clone().lerp(blush,.35+.21*sin(8*u+4*v))],'Printed end flap')
  // Roll the printed lid down inside its die-cut aperture. All of the
  // surrounding ink is on the lid itself, including the white margins.
  const edge=[[.059,.117,.109],[.060,.118,.111],[.059,.117,.112],
    [.052,.102,.112],[.051,.101,.112],[.029,.065,.112],[.028,.064,.110]]
  const colors=[], white=new T.Color(0xf1eee5)
  const lid=sheet(p,ink,24,edge.length-1,(u,v,i,j)=>{
    const [w,d,y]=edge[j], s=sin(tau*u), c=cos(tau*u), scale=max(abs(s),abs(c))
    const x=w*(j<5 ? s/scale : signed(s,.83))
    const z=d*(j<5 ? c/scale : signed(c,.68))+(j===3 || j===4 ? .004 : 0)
    const wash=min(1,max(0,.51-4.8*z+.17*sin(65*x+30*z)))
    const color=j<4 || j===6 ? white : blush.clone().lerp(violet,wash)
    colors.push(color.r,color.g,color.b)
    return [x,y,z,x,-z]
  },1,1,true)
  tint(lid,colors,'Lilac lid and turned cutout')
  const slot=mat('paper',{color:0x312635})
  sheet(p,slot,1,1,(u,v)=>[(u-.5)*.064,.11024,(.5-v)*.136],.064,.136).name='Dispenser recess'
  const paper=mat('paper',{color:0xece6df,side:T.DoubleSide})
  sheet(p,paper,8,10,(u,v)=>{
    const s=2*v-1, pleat=sin(18*u+3*s)+.51*sin(8*u-5*s)
    const gathered=1-.67*s*s
    return [(.026*u-.013)*gathered+.002*sin(4*s),
      .11024+(1-s*s)*(.0068+.0027*pleat),-.061*s+.001*(1-s*s)*pleat]
  },.025,.128).name='Last folded tissue'
}

export function runner(parent) {
  const p=group(parent,'C/D landing textiles',0,levels.cd,0)
  carpet(p)
  tissues(p)
  slipper(p,-1,8.638,1.887,.192)
  slipper(p,1,8.774,1.866,.094)
  return p
}
