import * as T from 'three'
import { box, group, mat, mesh, rod, uv } from '../kit.js'
import { disc, extrude, pi, roundPlan, seeded, slab } from '../common/forms.js'

// A single mipmapped panel keeps the thin strokes stable from the doorway.
let display
function workspace(){
  if(display)return display
  const w=864,h=576, pixels=new Uint8Array(w*h*4), rand=seeded(4160)
  function mark(x,y,width,height,color){
    for(let j=y;j<y+height;j++)for(let i=x;i<x+width;i++){
      const k=(i+(h-1-j)*w)*4
      pixels[k]=color>>16
      pixels[k+1]=color>>8
      pixels[k+2]=color
      pixels[k+3]=255
    }
  }
  // Narrow violet toolbar, two dim rails and broken, indented lines.
  mark(0,0,w,h,0x15161e)
  mark(0,0,w,24,0x4f488d)
  mark(0,24,213,h-24,0x21232c)
  mark(0,24,38,h-24,0x191b23)
  mark(684,24,180,h-24,0x1b1e28)
  mark(56,122,147,24,0x36364a)
  mark(315,6,233,12,0x716ba2)
  for(let i=0;i<6;i++)mark(12,40+35*i,13,13,i===2?0xa2a9ce:0x616379)
  for(let i=0;i<13;i++){
    mark(65,42+22*i,9,9,i===4?0x9abfe6:0x515363)
    mark(85,45+22*i,28+Math.floor(rand()*77),4,i===4?0xc3c3d2:0x717280)
  }
  function strokes(x,y,width,tone){
    const end=x+width
    while(x+9<end){
      const n=Math.min(end-x,11+Math.floor(rand()*56))
      mark(x,y,n,5,tone)
      x+=n+5+Math.floor(7*rand())
    }
  }
  for(const [y,lines] of [[45,4],[158,5],[286,3],[391,2]]){
    mark(236,y,14,14,y===158?0x998ac0:0x617c9a)
    mark(265,y+3,91,8,0xc4c9db)
    for(let i=0;i<lines;i++){
      const length=i===lines-1?147:397
      strokes(265,y+25+16*i,Math.floor(length*(.7+.3*rand())),i===1?0x929fbb:0xbfc3d2)
    }
  }
  for(let i=0;i<6;i++){
    const y=47+66*i
    mark(704,y,22,22,i%2?0x564d79:0x3b4459)
    strokes(734,y+3,98,0xa8abbd)
    strokes(734,y+16,72,0x787e95)
  }
  mark(236,501,420,49,0x292c38)
  mark(624,516,19,19,0x726998)
  display=new T.DataTexture(pixels,w,h)
  display.name='Notebook · abstract dark panels'
  display.colorSpace=T.SRGBColorSpace
  display.minFilter=T.LinearMipmapLinearFilter
  display.magFilter=T.LinearFilter
  display.generateMipmaps=true
  display.anisotropy=4
  display.needsUpdate=true
  return display
}

function lid(g,alloy,edge){
  const pivot=group(g,'Notebook hinge',0,.0164,-.098)
  pivot.rotation.x=-.082
  rod(pivot,'black',-.121,0,0,.121,0,0,.00415,.00415,14)
  for(const side of [-1,1]){
    rod(pivot,edge,side*.121,0,0,side*.133,0,0,.004,.0038,14)
  }
  const frame=group(pivot,'Anodized lid',0,.098,0)
  frame.rotation.x=pi/2
  slab(frame,alloy,0,-.00055,0,.293,.0041,.204,.013,.0011,5)
  const bezel=mat('screen',{color:0x090a0d,roughness:.205,metalness:.06})
  slab(frame,bezel,0,.00195,0,.2912,.0012,.2022,.0122,.00035,5)

  const w=.282,h=.184
  const face=new T.ShapeGeometry(roundPlan(w,h,.0075),4)
  const {position,uv}=face.attributes
  // Room D reflects Z. Correct the apparent left/right order on the glass.
  for(let i=0;i<position.count;i++)uv.setXY(i,.5-position.getX(i)/w,.5+position.getY(i)/h)
  const lcd=mat('screen',{color:0x090b11,roughness:.2,metalness:.04,
    emissive:0xffffff,emissiveIntensity:.31,emissiveMap:workspace()})
  const panel=mesh(frame,lcd,face,0,.00272,-.003)
  panel.name='Notebook display'
  panel.rotation.x=-pi/2
  panel.userData.noBake=true
  disc(frame,edge,0,.00255,-.0981,.00165,.00015,12)
  disc(frame,mat(0x182436,{roughness:.1,metalness:.24}),0,.0027,-.0981,.00122,.00016,12)
}

function keyboard(g,well){
  // The deck is mirrored by the room transform. Start each row at +X.
  const caps=group(g,'Chiclet keyboard')
  const key=mat('black',{color:0x1c1e24,roughness:.49})
  const ink=mat(0xadafba,{roughness:.62})
  const pitch=.0176
  const units=n=>Array(n).fill(1)
  const rows=[
    [1.5,...units(12),1.5],
    [...units(13),2],
    [1.5,...units(12),1.5],
    [1.75,...units(11),2.25],
    [2.25,...units(10),2.75],
    [1,1,1.25,1.25,5,1.25,1.25]
  ]
  slab(caps,well,0,.01086,-.029,.269,.00052,.109,.004,0,2)
  const marks=[],indices=[]
  function dash(x,z,w,d){
    const i=marks.length/3
    marks.push(x-w,0,z+d,x+w,0,z+d,x+w,0,z-d,x-w,0,z-d)
    indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  function cap(x,z,u,depth){
    const w=u*pitch-.0019
    box(caps,key,x,.01233,z,w,.0025,depth,.00093,1)
    if(u>3)return
    // Small, non-alphabetic key markings and secondary function dots.
    dash(x,z,.00114*Math.min(u,2),.00044)
    if(z<-.05)dash(x,z-.0026,.00063,.00058)
  }
  rows.forEach((row,i)=>{
    let x=7.5*pitch
    for(const u of row){
      cap(x-u*pitch/2,i===0?-.074:.014-(5-i)*.018,u,i===0?.011:.0159)
      x-=u*pitch
    }
  })
  for(const [column,z] of [[5,.018],[6,.018],[6,.0095],[7,.018]]){
    cap(-column*pitch,z,1,.0067)
  }
  for(const column of [2.25,-.75]){
    box(caps,key,column*pitch,.0137,-.017,.0042,.00038,.00085,.00016,1)
  }
  const legends=new T.BufferGeometry()
  legends.setAttribute('position',new T.Float32BufferAttribute(marks,3))
  legends.setIndex(indices)
  mesh(caps,ink,uv(legends),0,.01372).name='Key markings'
}

function chassis(g,alloy,edge){
  const well=mat(0x090a0e,{roughness:.61})
  for(const x of [-.123,.123])for(const z of [-.084,.084]){
    disc(g,'rubber',x,0,z,.0054,.0015,10,.0063)
  }
  slab(g,alloy,0,.0031,0,.290,.0034,.201,.011,.0012,4)
  slab(g,well,0,.0049,0,.291,.0006,.202,.011,0,3)
  slab(g,alloy,0,.0079,0,.293,.0056,.204,.012,.00085,5)

  // Machined openings expose the key well and the recessed trackpad gasket.
  const deck=roundPlan(.2918,.2028,.0114)
  // Replace the straight front edge with a shallow finger recess.
  const lip=new T.Path()
  lip.moveTo(-.1345,-.1014)
  lip.lineTo(-.038,-.1014)
  lip.bezierCurveTo(-.034,-.1014,-.034,-.0977,-.028,-.0977)
  lip.lineTo(.028,-.0977)
  lip.bezierCurveTo(.034,-.0977,.034,-.1014,.038,-.1014)
  lip.lineTo(.1345,-.1014)
  deck.curves.splice(0,1,...lip.curves)
  function recess(w,d,r,z){
    deck.holes.push(new T.Path(roundPlan(w,d,r).getPoints(3).map(v=>v.set(v.x,v.y-z))))
  }
  recess(.267,.107,.004,-.029)
  recess(.122,.067,.005,.062)
  const plate=extrude(g,alloy,deck,0,.01155,0,.0019,.00032,4)
  plate.material=[alloy,edge]
  slab(g,well,0,.01089,.062,.123,.00048,.068,.005,0,3)
  slab(g,mat(0x51555e,{metalness:.17,roughness:.41}),0,.01172,.062,
    .1202,.00129,.0652,.0041,.00033,4)
  keyboard(g,well)

  // Two oblong sockets on the visible edge, with inset contact tongues.
  const ports=group(g,'Side connectors',-.1465,.0079,0,-pi/2)
  for(const z of [-.072,-.054]){
    const mouth=new T.ShapeGeometry(roundPlan(.009,.0036,.00165),3)
    mesh(ports,well,mouth,z,0,.00013)
    box(ports,edge,z,0,.00022,.00635,.00069,.00027)
  }
}

export function laptop(parent,id){
  if(id!=='D')return
  const g=group(parent,'Open graphite notebook · D',3.692,.748,.319,-.58)
  const alloy=mat(0x50545e,{roughness:.335,metalness:.54})
  const edge=mat(0x858994,{roughness:.27,metalness:.72})
  chassis(g,alloy,edge)
  lid(g,alloy,edge)
  return g
}
