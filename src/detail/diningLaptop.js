import * as T from 'three'
import { box, group, mat, mesh, rod, uv } from '../kit.js'
import { disc, extrude, pi, roundPlan, seeded, slab } from '../common/forms.js'

const graphite=mat(0x393d46,{metalness:.49,roughness:.345})
const rim=mat(0x747985,{metalness:.71,roughness:.265})
const gasket=mat(0x0b0c10,{roughness:.64})

function texture(bytes,w,h){
  const tex=new T.DataTexture(bytes,w,h)
  tex.colorSpace=T.SRGBColorSpace
  tex.generateMipmaps=true
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.magFilter=T.LinearFilter
  tex.anisotropy=4
  tex.needsUpdate=true
  return tex
}

// The over-shoulder view at 1:37 resolves a violet strip, two short columns
// on the left and a single pale dash in a nearly black field.
let panelMap
function displayPattern(){
  if(panelMap)return panelMap
  const w=800,h=500,bytes=new Uint8Array(w*h*4),rand=seeded(977)
  function rect(x,y,width,height,tint){
    for(let j=y;j<y+height;j++)for(let i=x;i<x+width;i++){
      const k=((h-1-j)*w+i)*4
      bytes[k]=tint>>16
      bytes[k+1]=tint>>8
      bytes[k+2]=tint
      bytes[k+3]=255
    }
  }
  rect(0,0,w,h,0x090a13)
  rect(0,0,w,16,0x817fc0)
  rect(0,16,185,460,0x161824)
  rect(0,16,69,460,0x1c1e2b)
  rect(0,17,185,28,0x292c3d)
  rect(70,163,114,15,0x3d4059)
  for(let i=0;i<11;i++){
    rect(18+26*i,6,10+(i%3)*4,4,0xb6b9df)
    rect(619+15*i,5,7,6,0xd0cff2)
  }
  for(let i=0;i<29;i++){
    const y=54+i*14
    if(i%9!==5)rect(9,y,24+Math.floor(rand()*29),4,0x797e9c)
    if(i===4 || i===15)continue
    rect(79,y-1,6,6,i%5?0x525875:0x948cca)
    rect(93,y,24+Math.floor(rand()*58),4,i===8?0xd0d2e8:0x9698b2)
  }
  rect(411,239,153,6,0xb9c2db)
  rect(302,400,365,62,0x1b1e2c)
  rect(315,416,145,4,0x727995)
  rect(315,428,85,3,0x474e67)
  rect(638,434,15,15,0x686e9a)
  rect(0,476,w,24,0x373955)
  const tones=[0x919ddc,0xb0b9d3,0x5c849b,0x827aab,0x82a09a,0x956579]
  for(let i=0;i<34;i++)rect(31+22*i,480,15,15,tones[Math.floor(rand()*tones.length)])
  panelMap=texture(bytes,w,h)
  panelMap.name='Dining laptop · abstract panes'
  return panelMap
}

function display(g){
  const lid=group(g,'Display',0,.013,-.106)
  lid.rotation.x=-.315
  rod(lid,gasket,-.128,0,0,.128,0,0,.0041,.0041,12)
  for(const s of [-1,1])rod(lid,graphite,s*.128,0,0,s*.144,0,0,.004,.0037,12)
  const glass=mat('screen',{color:0x090a0d,metalness:.085,roughness:.19})
  const frame=group(lid,'Rolled lid and glass',0,.106)
  frame.rotation.x=pi/2
  slab(frame,graphite,0,-.00075,0,.325,.0055,.212,.011,.00135,5)
  slab(frame,glass,0,.00265,0,.3236,.0014,.2106,.0104,.00038,4)

  // Recess for the lens interrupts the luminous area. The dark glass behind
  // the panel continues across the notch and around the rounded corners.
  const w=.315,h=.199,outline=roundPlan(w,h,.0065)
  const top=new T.Path(),y=h/2
  top.moveTo(w/2-.0065,y)
  top.lineTo(.019,y)
  top.quadraticCurveTo(.017,y,.017,y-.002)
  top.lineTo(.017,y-.004)
  top.quadraticCurveTo(.017,y-.0065,.0145,y-.0065)
  top.lineTo(-.0145,y-.0065)
  top.quadraticCurveTo(-.017,y-.0065,-.017,y-.004)
  top.lineTo(-.017,y-.002)
  top.quadraticCurveTo(-.017,y,-.019,y)
  top.lineTo(-w/2+.0065,y)
  outline.curves.splice(4,1,...top.curves)
  const face=new T.ShapeGeometry(outline,4)
  const {position,uv}=face.attributes
  for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/w,.5+position.getY(i)/h)
  const lcd=mat('screen',{color:0x070810,roughness:.19,metalness:.055,
    emissive:0xffffff,emissiveIntensity:.35,emissiveMap:displayPattern()})
  const screen=mesh(lid,lcd,face,0,.108,.00354)
  screen.name='Dim display'
  screen.userData.noBake=true
  rod(lid,graphite,0,.205,.00332,0,.205,.00353,.0017,.00155,12)
  rod(lid,mat(0x172743,{roughness:.1,metalness:.24}),
    0,.205,.00353,0,.205,.00369,.00116,.00116,12)
}

// Three rounded rings per cap. The walls roll through a bright shoulder
// into a shallow dish. All six rows, including the half-height inverted T,
// share one indexed mesh. Tiny inlays are just bars and flecks.
function keyboard(g){
  const points=[],normal=[],tint=[],indices=[]
  const pitch=.0188
  function point(x,y,z,n,shade){
    points.push(x,y,z)
    normal.push(...n)
    tint.push(shade,shade,shade*1.07)
    return points.length/3-1
  }
  function fleck(x,y,z,w,d,shade){
    const i=points.length/3
    for(const [a,b] of [[-1,1],[1,1],[1,-1],[-1,-1]])
      point(x+a*w/2,y,z+b*d/2,[0,1,0],shade)
    indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  const arc=[]
  for(let k=0;k<4;k++)for(let j=0;j<3;j++){
    const angle=(k+j/2)*pi/2
    arc.push([k<2?1:-1,k===0||k===3?1:-1,Math.sin(angle),Math.cos(angle)])
  }
  function cap(x,z,units,row,col,depth=.01665){
    const width=units*pitch-.0021
    const r=depth<.01 ? .00145 : .00225
    const a=width/2-r,b=depth/2-r
    const n=arc.length
    const base=points.length/3
    for(const [inset,y,tilt,shade] of [[0,.01025,1.45,.008],[.00024,.01273,1.11,.019],
      [.00088,.01335,-.045,.016]]){
      const side=Math.sin(tilt),up=Math.cos(tilt)
      for(const [sx,sz,u,v] of arc)
        point(x+sx*a+(r-inset)*u,y,z+sz*b+(r-inset)*v,[u*side,up,v*side],shade)
    }
    const center=point(x,.01314,z,[0,1,0],.011)
    for(let i=0;i<n;i++){
      const j=(i+1)%n
      for(const ring of [base,base+n])
        indices.push(ring+i,ring+j,ring+i+n,ring+i+n,ring+j,ring+j+n)
      indices.push(base+2*n+i,base+2*n+j,center)
    }
    if(units>3 || (row===0&&col===13))return
    const x0=x+(units>1?(x<0?-1:1)*(width/2-.0055):0)
    // The wider modifier inlays sit closer to the raised shoulder.
    const y=.01327+.00021*Math.abs(x0-x)/(width/2-.00088)
    fleck(x0,y,z,units>1 ? .004 : .0023,.00096,.47)
    if(row<2 || (row<5 && col%3===1))fleck(x0-.0005,y,z-.002,.00125,.00088,.34)
    if(row===3 && (col===4 || col===7))
      box(g,mat(0x36383d,{roughness:.41}),x,.0134,z+.0048,.0044,.00045,.00093,.00019,1)
  }
  const runs=n=>Array(n).fill(1)
  const rows=[
    [1.5,...runs(12),1.5], [...runs(13),2], [1.5,...runs(12),1.5],
    [1.75,...runs(11),2.25], [2.25,...runs(10),2.75],
    [1,1,1,1.25,5.5,1.25,1]
  ]
  rows.forEach((row,j)=>{
    let left=-7.5*pitch
    row.forEach((u,i)=>{
      cap(left+u*pitch/2,-.081+j*pitch,u,j,i)
      left+=u*pitch
    })
  })
  for(const [col,z] of [[5,.0177],[6,.0177],[7,.0177],[6,.0083]])cap(col*pitch,z,1,5,col,.00735)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  geo.setIndex(indices)
  mesh(g,mat(0xffffff,{roughness:.51,vertexColors:true}),uv(geo)).name='Dished graphite keys'
  disc(g,gasket,6.75*pitch,.0131,-.081,.00575,.00039,16)
  disc(g,mat(0x24252a,{roughness:.39}),6.75*pitch,.01349,-.081,.00491,.00015,16)
}

// A staggered pair of perforations repeats across the two speaker strips.
// Mip filtering turns the fine pattern into a soft band across the room.
let grille
function speakerFinish(){
  if(grille)return grille
  const bytes=new Uint8Array(16*16*4)
  for(let j=0;j<16;j++)for(let i=0;i<16;i++){
    const d=Math.min(Math.hypot(i-3.5,j-3.5),Math.hypot(i-11.5,j-11.5))
    const k=4*(j*16+i),v=d<2.2 ? 52 : d<2.8 ? 145 : 255
    bytes.set([v,v,v,255],k)
  }
  const mask=texture(bytes,16,16)
  mask.name='Staggered speaker perforations'
  mask.wrapS=mask.wrapT=T.RepeatWrapping
  mask.repeat.setScalar(625)
  grille=mat(0x393d46,{map:mask,roughness:.405,metalness:.405,userData:{bakeColor:0x31343c}})
  return grille
}

// Punch the two side walls before fitting the connector tongues into them.
function sides(g){
  const body=roundPlan(.325,.226,.014)
  for(const s of [-1,1]){
    const wall=new T.Path(),x=s*.1625
    wall.moveTo(x,-s*.099)
    wall.lineTo(x-s*.0012,-s*.099)
    wall.lineTo(x-s*.0012,s*.099)
    wall.lineTo(x,s*.099)
    body.curves.splice(s>0?2:6,1,...wall.curves)
  }
  extrude(g,graphite,body,0,.00724,0,.00552,0,4)
  for(const s of [-1,1]){
    const side=group(g,'Connector rail',s*.1613,.00724,0,s*pi/2)
    const plate=roundPlan(.198,.00552,.00015)
    const ports=s<0?[[-.086,.013,.0035],[-.064,.0092,.0036],[-.047,.0092,.0036]]
      :[[-.081,.0092,.0036],[-.052,.025,.0023]]
    box(side,gasket,s*.065,0,.00013,.064,.0045,.00024)
    for(const [z,w,h] of ports){
      const loop=roundPlan(w,h,h*.46).getPoints(2)
      plate.holes.push(new T.Path(loop.map(v=>v.setX(v.x-s*z))))
      if(w<.01)box(side,rim,-s*z,0,.00052,.00655,.00074,.0007)
    }
    const rail=extrude(side,graphite,plate,0,0,.0006,.0012,0,2)
    rail.rotation.x=pi/2
  }
}

function chassis(g){
  for(const x of [-.139,.139])for(const z of [-.091,.091])
    disc(g,gasket,x,-.001,z,.0056,.00154,10,.00665)
  slab(g,graphite,0,.00225,0,.3244,.0037,.2254,.0137,.00147,4)
  slab(g,gasket,0,.00429,0,.3242,.00042,.2252,.0136,0,3)
  sides(g)
  const deck=roundPlan(.3244,.2254,.0137)
  const lip=new T.Path()
  lip.moveTo(-.1485,-.1127)
  lip.lineTo(-.038,-.1127)
  lip.bezierCurveTo(-.033,-.1127,-.033,-.109,-.027,-.109)
  lip.lineTo(.027,-.109)
  lip.bezierCurveTo(.033,-.109,.033,-.1127,.038,-.1127)
  lip.lineTo(.1485,-.1127)
  deck.curves.splice(0,1,...lip.curves)
  function opening(x,z,w,d,r){
    const loop=roundPlan(w,d,r).getPoints(3)
    deck.holes.push(new T.Path(loop.map(v=>v.set(v.x+x,v.y-z))))
  }
  opening(0,-.034,.286,.115,.005)
  opening(0,.068,.118,.073,.005)
  for(const x of [-.1525,.1525]){
    opening(x,-.034,.01165,.10865,.0017)
    slab(g,speakerFinish(),x,.01094,-.034,.0109,.00196,.1079,.0014,0,3)
      .name='Speaker perforations'
  }
  extrude(g,graphite,deck,0,.011,0,.002,.0003,4).name='Milled palm rest'
  box(g,gasket,0,.0101,.006,.288,.0005,.201)
  slab(g,mat(0x3a3e47,{roughness:.435,metalness:.23}),0,.011,.068,
    .116,.00163,.071,.00445,.00034,4).name='Recessed trackpad'
  keyboard(g)
}

export function laptop(p,x,z){
  const g=group(p,'Laptop',x,.001,z,.06)
  chassis(g)
  display(g)
  return g
}
