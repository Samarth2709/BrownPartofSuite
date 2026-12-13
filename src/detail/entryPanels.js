import * as T from 'three'
import { box, group, mat, mesh, rod, tag, uv } from '../kit.js'
import { sheet, turn } from '../common/forms.js'
import { L } from '../layout.js'

// Rack posts and the wall corner in the 9–9.5 s views constrain both doors.
// Local +Z faces east into the hall, +X runs toward the entrance door.
const width=.438, height=.284, gap=.075, face=.096
const enamel=mat('redPipe',{color:0xa9322e,roughness:.405,metalness:.08})
const casework=mat('redPipe',{color:0x922b28,roughness:.46,metalness:.09})
const seam=mat(0x4c201e,{roughness:.62})
const zinc=mat('steel',{color:0xbcb9ad,roughness:.38,metalness:.64})

function latch(p,right) {
  const knob=group(p,'Nickel latch',-.193,.001,face)
  const profile=[
    [.0115,-.0002],[.0115,.0015],[.0107,.0029],[.009,.0036],
    [.0076,.0036],[.0071,.0028],[.0071,.0021]
  ]
  turn(knob,zinc,0,0,0,profile,16).rotation.x=Math.PI/2
  rod(knob,0x443e34,0,0,.0018,0,0,.0025,.0073,.0073,16)
  rod(knob,'aluminum',0,0,.0024,0,0,.0038,.0066,.0062,16)
  box(knob,0x38342e,0,0,.00389,.0016,.008,.00022).rotation.z=right?.15:-.26
}

// The small plates resolve into dark and ivory fields. Only the generic
// lettering lower down is legible. Batch the tiny ink strokes in one mesh.
function labels(p,right) {
  const dark=0x352828,ivory=0xe3d9c4
  box(p,dark,-.069,.091,face+.00046,.104,.032,.00092,.0004,1)
  box(p,ivory,-.071,.051,face+.00027,.062,.025,.00054,.00025,1)
  const pos=[],colors=[],indices=[],tint=new T.Color()
  function mark(x,y,z,w,h,color) {
    const i=pos.length/3
    tint.setHex(color)
    for(const b of [-1,1])for(const a of [-1,1]){
      pos.push((x+a*w/2)*.001,(y+b*h/2)*.001,z*.001)
      colors.push(tint.r,tint.g,tint.b)
    }
    indices.push(i,i+1,i+2,i+2,i+1,i+3)
  }
  for(const [x,y,w] of [[-106,95,14],[-81,95,24],[-48,95,18],[-106,86,14],
    [-89,86,9],[-72,86,20],[-52,86,12],[-35,86,15]])
    mark(x,y,1.15,w,2.2,0xbdb5a2)
  mark(-89,51,.78,14,16,0xad4337)
  for(const [i,w] of [31,22,27].entries())mark(-77+w/2,56-i*5,.78,w,1.6,0x887e70)
  for(const [x,w] of [[63,14],[76,7],[92,20],[110,11],[127,17]])
    mark(x,86,.22,w,5,0x55201d)
  mark(101,79,.22,69,1.8,0x692520)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices)
  mesh(p,mat(0xffffff,{vertexColors:true,roughness:.54}),uv(g),0,0,face).name='Plate markings'
  const text=tag(p,'F.A. POWER SUPPLY',-.047,right?-.021:-.031,face+.00033,
    .179,.023,0,'#391717','transparent',{size:.74})
  text.material.opacity=.76
}

// Uneven traces of pale paint over the upper fold and a short nick on the
// right-hand lower lip. Each section follows the radius into the return.
function paint(p,right) {
  const sign=right?-1:1
  const runs=right?[[[-66,.2],[-59,1.8],[-46,1.1],[-44,.4],[-35,.1]]]:[
    [[-199,.4],[-190,3],[-177,2.8],[-168,5.4],[-157,6.3],[-151,2.1],[-131,.3]],
    [[-82,.4],[-79,3.7],[-71,4.6],[-67,8],[-38,7.2],[-27,4.9],[-5,1.1],[12,.3]]
  ]
  const scuff=mat('trim',{color:right?0xc9977e:0xd9cdb7,roughness:.63})
  for(const run of runs){
    sheet(p,scuff,run.length-1,3,(u,v,i,j)=>{
      const [x,depth]=run[sign>0?i:run.length-1-i]
      const [drop,inset]=[[2+depth,-.23],[2,-.23],[.45,.45],[-.23,2]][j]
      return [x*.001,sign*(height/2-drop*.001),face-inset*.001,x*.001,v*.01]
    }).name='Paint along the fold'
  }
}

function cabinet(parent,side) {
  const right=side>0
  const p=group(parent,right?'North cabinet':'Corner cabinet',side*(width+gap)/2)
  box(p,casework,0,0,.035,width-.008,height-.006,.070,.002)
  box(p,seam,0,0,.071,width-.011,height-.009,.004,.001,1)
  box(p,enamel,0,0,(.073+face)/2,width,height,face-.073,.002).name='Folded cover'
  for(const y of [-.089,.089]){
    const x=width/2-.001
    rod(p,seam,x,y-.018,.072,x,y+.018,.072,.003,.003,8)
    for(const s of [-1,1]){
      const h=y+s*.009
      rod(p,casework,x,h-.0085,.072,x,h+.0085,.072,.0043,.0043,10)
    }
  }
  // A small bright plug is visible from below in the wall corner.
  if(!right){
    rod(p,zinc,-.18,-.138,.045,-.18,-.143,.045,.012,.0105,14)
    rod(p,'aluminum',-.18,-.143,.045,-.18,-.144,.045,.008,.007,12)
  }
  latch(p,right)
  labels(p,right)
  paint(p,right)
}

function conduit(p,span) {
  const end=gap/2+.004
  for(const y of [-.015,-.054]){
    rod(p,zinc,-end,y,.045,end,y,.045,.011,.011,14)
    for(const s of [-1,1]){
      const x=s*end
      rod(p,'steel',x,y,.045,x-s*.005,y,.045,.017,.017,8)
      rod(p,zinc,x-s*.005,y,.045,x-s*.012,y,.045,.015,.012,12)
    }
  }
  const x0=width+gap/2-.004, length=span-x0, x=x0+length/2
  box(p,0xccc7bb,x,-.034,.004,length,.031,.008,.001,1)
  box(p,'trim',x,-.034,.015,length,.034,.016,.002).name='Painted raceway cover'
  box(p,'whiteMetal',x0+.009,-.034,.012,.018,.037,.024,.001,1)
}

export function entranceService(parent) {
  const z=L.entry.z1-.008-width-gap/2
  const p=group(parent,'Paired service cabinets over rack',L.entry.x0,
    L.entry.y+2.162+height/2,z,Math.PI/2)
  for(const side of [-1,1])cabinet(p,side)
  conduit(p,z-L.entry.z0)
  return p
}
