import * as T from 'three'
import {block, box, group, mat, mesh, mirror, rod} from '../kit.js'
import {extrude, pi, roundPlan, sheet, slab, turn} from '../common/forms.js'

const graphite=mat('plastic',{color:0x292a2c,roughness:.53})
const enamel=mat('blackMetal',{color:0x1c1d20,roughness:.34})
const recess=mat('black',{color:0x090a0b,roughness:.76})
const silver=mat('aluminum',{color:0xd5d4d1,roughness:.28,metalness:.58})

// The back rolls away from a narrow, straight metal edge. The flat middle
// carries the vents and the deeper enclosure for the board and connections.
function back(tv,w,h){
  // Inset, depth, corner radius, normal angle from the rear face.
  const rings=[
    [.052,-.038,.019,0], [.026,-.035,.015,14], [.013,-.03,.012,31],
    [.005,-.023,.009,55], [.0018,-.016,.006,76], [.001,-.011,.005,90],
    [.001,-.004,.005,90]
  ]
  const count=20
  const normals=[]
  const shell=sheet(tv,graphite,count,rings.length-1,(u,v,i,j)=>{
    const [inset,z,r,tilt]=rings[j], corner=Math.floor(i%count/5)
    const a=(corner+i%5/4)*pi/2,b=tilt*pi/180
    const nx=Math.cos(a),ny=Math.sin(a)
    const x=(corner===0||corner===3?1:-1)*(w/2-inset-r)+r*nx
    const y=(corner<2?1:-1)*(h/2-inset-r)+r*ny
    normals.push(nx*Math.sin(b),ny*Math.sin(b),-Math.cos(b))
    return [x,y,z,x+nx*(z+.038),y+ny*(z+.038)]
  })
  const geo=shell.geometry, indices=Array.from(geo.index.array)
  for(let i=1;i<count-1;i++) indices.push(0,i+1,i)
  geo.setIndex(indices)
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  shell.position.y=.552
  shell.name='Moulded rear cover'
  box(tv,graphite,0,.54,-.062,.642,.418,.056,.014,3)
  for(const s of [-1,1]) for(const end of [-1,1]){
    const x=s*(w/2-.072),y=.552+end*(h/2-.068)
    rod(tv,recess,x,y,-.0375,x,y,-.039,.0052,.0045,12)
    rod(tv,enamel,x,y,-.0388,x,y,-.0394,.003,.0025,8)
    box(tv,recess,x,y,-.0394,.0035,.0009,.0004).rotation.z=s*.5
  }
}

function display(tv,w,h){
  const bottom=.552-h/2
  box(tv,enamel,0,.552,.0035,w,h,.018,.003,3)
  const border=mat('screen',{color:0x0b0b0e,roughness:.17})
  box(tv,border,0,.554,.0126,w-.004,h-.008,.0018,.00075,2)
  // Silver lip, fine bright inlay in the black chin and smoked receiver.
  box(tv,silver,0,bottom+.0036,.012,w-.005,.0066,.005,.0011,2)
  box(tv,silver,0,bottom+.0093,.0136,.031,.0024,.00065,.00024,1)
  box(tv,'smoke',0,bottom-.001,.003,.039,.006,.013,.002,2)
  box(tv,0x61201c,.011,bottom-.002,.0095,.0024,.001,.0008)
  const panel=mesh(tv,'screen',new T.PlaneGeometry(w-.016,h-.02),0,.554,.0141)
  panel.name='Reflective off screen'
  mirror(panel,'tv')
}

function slot(shape,x,y,w,h){
  const path=new T.Path()
  path.moveTo(x-w/2,y-h/2)
  path.lineTo(x-w/2,y+h/2)
  path.lineTo(x+w/2,y+h/2)
  path.lineTo(x+w/2,y-h/2)
  path.closePath()
  shape.holes.push(path)
}

// Recessed dark backing behind punched slots, with a single web per bank.
function grille(tv,x,y,z,n,h){
  const pitch=.008,w=n*pitch+.01
  const web=roundPlan(w,h,.004)
  for(let i=0;i<n;i++) slot(web,(i-(n-1)/2)*pitch,0,.0036,h-.009)
  box(tv,recess,x,y,z-.0003,w-.003,.0015,h-.003).rotation.x=-pi/2
  const face=extrude(tv,graphite,web,x,y,z-.0019,.0022,0,2)
  face.rotation.x=-pi/2
  face.name='Vent grille'
}

function pedestal(tv){
  const p=group(tv,'Glass foot and adjustable steel bracket')
  // Leave the front and both ends clear for the wires and case stacks.
  for(const x of [-.17,.17]) box(p,'rubber',x,.0015,-.031,.025,.003,.238)
  slab(p,enamel,0,.006,-.031,.409,.007,.28,.011,.0015,3)
  slab(p,mat('smoke',{color:0x121215,roughness:.144}),0,.013,-.031,
    .417,.009,.288,.009,.0016,4)
  slab(p,enamel,0,.021,-.142,.112,.008,.058,.007,.0015,2)
  box(p,enamel,0,.341,-.144,.078,.64,.038,.004,2)
  box(p,'black',0,.661,-.144,.079,.006,.039,.002,1)
  box(p,'rubber',0,.342,-.163,.022,.613,.0025,.001,1)
  box(p,enamel,0,.53,-.125,.104,.214,.014,.004,2)
  for(const y of [.45,.61]){
    box(p,enamel,0,y,-.114,.356,.032,.019,.002,2)
    rod(p,'blackMetal',-.055,y,-.131,.055,y,-.131,.011,.011,12)
    for(const s of [-1,1])
      rod(p,'steel',s*.054,y,-.131,s*.058,y,-.131,.006,.006,6)
  }
  // Folded mounting rails with standoffs, slotted height adjustment and
  // a return on each edge which engages the horizontal cross members.
  for(const x of [-.15,.15]){
    const rail=roundPlan(.031,.384,.003)
    for(let i=-4;i<=4;i++) slot(rail,0,i*.031,.007,.019)
    extrude(p,enamel,rail,x,.53,-.099,.003,0,2).rotation.x=-pi/2
    for(const s of [-1,1]) box(p,enamel,x+s*.014,.53,-.104,.002,.377,.01,.0007,1)
    for(const y of [.38,.68]){
      rod(p,'rubber',x,y,-.089,x,y,-.098,.011,.011,12)
      rod(p,'blackMetal',x,y,-.1,x,y,-.102,.009,.009,12)
      rod(p,'steel',x,y,-.1015,x,y,-.106,.0058,.0058,6)
      box(p,recess,x,y,-.106,.006,.0012,.0006)
    }
  }
}

function controls(tv,w,top){
  const keys=group(tv,'Rear controls',.065-w/2,.263,-.038,pi)
  slab(keys,recess,0,0,.001,.022,.003,.098,.009,.0006,3).rotation.x=pi/2
  rod(keys,enamel,0,-.033,.002,0,-.033,.005,.009,.008,16)
  rod(keys,graphite,0,-.033,.0048,0,-.033,.0065,.005,.0045,12)
  for(const y of [-.009,.014,.034])
    box(keys,graphite,0,y,.003,.01,.016,.004,.0019,2)

  const bay=group(tv,'Side input sockets',-.321,.469,-.062,-pi/2)
  box(bay,recess,0,0,.0005,.028,.14,.003,.0014,1)
  for(const y of [-.039,-.009,.021]){
    box(bay,'steel',0,y,.002,.008,.016,.002,.0007,1)
    box(bay,recess,0,y,.003,.0065,.0145,.001)
    box(bay,graphite,.001,y,.0035,.0013,.011,.0008)
  }
  rod(bay,'steel',0,.05,.001,0,.05,.005,.005,.005,12)
  rod(bay,recess,0,.05,.0048,0,.05,.0055,.003,.003,12)

  // The console owns the hanging lead. Seat its first knot inside the boot.
  const plug=group(tv,'Power inlet and strain relief',.18,.73-top,-.29-tv.position.z)
  box(plug,recess,0,.027,.004,.037,.008,.025,.002,2)
  box(plug,'black',0,.018,0,.023,.014,.015,.003,2)
  turn(plug,'rubber',0,0,0,[[.004,-.001],[.005,.001],[.005,.003],
    [.006,.0035],[.006,.005],[.0053,.0055],[.0056,.007],[.0065,.0075],
    [.0065,.009],[.006,.0095],[.0065,.012]],10)
}

export function television(g,f){
  const tv=group(g,'TV · pedestal and rear mount',0,f.top,-.205)
  const w=f.screen,h=w*9/16
  block(tv,0,.548,0,w,.861,.088)
  display(tv,w,h)
  back(tv,w,h)
  for(const s of [-1,1]) grille(tv,s*.46,.22,-.038,26,.057)
  grille(tv,0,.695,-.09,28,.042)
  pedestal(tv)
  controls(tv,w,f.top)
  return tv
}
