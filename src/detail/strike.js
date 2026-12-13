import * as T from 'three'
import { box, group, mat, mesh, uv } from '../kit.js'
import { extrude, roundPlan } from '../common/forms.js'

// Profiles in mm. Local X follows the opening direction, Y is up and
// Z measures out from the woodwork into the 3.5 mm gap.
function rectangle(w,h,y,r) {
  const points=roundPlan(w,h,r).getPoints(2)
  points.pop() // roundPlan repeats the first point
  for(const v of points)v.y+=y
  return points
}

function screw(y,angle) {
  // Two opposite short chords bound the screwdriver slot.
  return [-9,9,41,74,106,139,171,189,221,254,286,319].map(a=>{
    const t=a*Math.PI/180+angle
    return new T.Vector2(3.45*Math.cos(t),y+3.45*Math.sin(t))
  })
}

// Cut the seats into the satin face. The dark wells terminate just short
// of the uncut jamb, so even a grazing view sees steel around the opening.
function plate(p,finish,w,h,center,depth,windows) {
  const pos=[],colors=[]
  function tri(a,b,c,tone=1) {
    for(const v of [a,b,c]){
      pos.push(v[0]*.001,v[1]*.001,v[2]*.001)
      colors.push(tone,tone,tone)
    }
  }
  function band(front,back,tone) {
    for(let i=0;i<front.length;i++){
      const j=(i+1)%front.length
      tri(front[i],back[i],back[j],tone)
      tri(front[i],back[j],front[j],tone)
    }
  }
  const ring=(points,z)=>points.map(v=>[v.x,v.y,z])
  const rim=rectangle(w,h,center,2.2)
  const face=rectangle(w-.5,h-.5,center,1.95)
  const shoulder=ring(rim,depth-.20)
  band(ring(face,depth),shoulder,1.06)
  band(shoulder,ring(rim,-.1),.55)

  const holes=[]
  for(const [y,width,height] of windows){
    const opening=rectangle(width,height,y,2.35)
    holes.push(opening)
    const step=ring(rectangle(width-.9,height-.9,y,1.9),depth-.23)
    const well=ring(rectangle(width-1.3,height-1.3,y,1.7),.10)
    band(step,ring(opening,depth),.56)
    band(well,step,.11)
    for(let i=2;i<well.length;i++)tri(well[0],well[i-1],well[i],.028)
  }
  for(const sign of [-1,1]){
    const y=center+sign*(h/2-6.6)
    const seat=screw(y,sign>0?.41:-.93)
    holes.push(seat)
    const head=seat.map(v=>[v.x*.82,y+(v.y-y)*.82,depth-.22])
    band(head,ring(seat,depth),.47)
    for(const k of [0,6]){
      const v=i=>head[(k+i)%12]
      tri(v(0),v(1),v(6),.045)
      for(let i=2;i<6;i++)tri(v(1),v(i),v(i+1),.86)
    }
  }
  const vertices=ring([...face,...holes.flat()],depth)
  for(const [i,j,k] of T.ShapeUtils.triangulateShape(face,holes)){
    tri(vertices[i],vertices[j],vertices[k])
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  mesh(p,finish,uv(g)).name='Chamfered plate and countersunk seats'
}

function section(p,metal,profile,y,height,bevel) {
  const shape=new T.Shape(profile.map(([x,z])=>new T.Vector2(x*.001,-z*.001)))
  return extrude(p,metal,shape,0,y*.001,0,height*.001,bevel*.001,1)
}

// The trim projects 1.5 mm into the opening and ends 36 mm from the
// latch centreline. Wrap the lip around its corner so the narrow return
// stays visible from the hall even with the utility door closed.
function lip(p,metal,start,height) {
  const profile=[
    [start,1.18],[start+1,1.52],[34,1.52],[35.55,1.19],[36.86,.32],
    [37.73,-1],[38.03,-2.55],[38.03,-6.2],[37.71,-6.8],
    [36.49,-6.8],[36.49,-2.55],[36.17,-1.26],[35.25,-.32],
    [34,0],[start,0]
  ]
  section(p,metal,profile,0,height,.14).name='Rolled strike lip'
}

export function strike(frame,panel,d,side,normal,latchZ,kick) {
  const main=d.type==='entrance',room=d.type==='bedroom',single=d.type==='bath'
  const y=(d.lever??.947)+.008
  const fixed=group(frame,'Strike · '+d.id,-side*d.w/2,y,latchZ,side*Math.PI/2)
  const moving=group(panel,'Latch edge · '+d.id,-side*(d.w/2-.0035),y,0,-side*Math.PI/2)
  fixed.scale.x=-side*normal
  moving.scale.x=side*normal

  // Paired dark rectangles and a slim centre web are visible at 0:18–19
  // and again on the upper closets. The passage lever has no upper lock.
  const color=main?0x737b80:room?0xa7aaac:0x91969a
  const finish={color,metalness:.57,roughness:.42}
  const steel=mat('steel',{...finish,vertexColors:true})
  const width=main?36:room?34:31
  const pitch=main?19:room?17:14.5
  const lower=single?0:-pitch
  const cutouts=[[lower,18,23]]
  if(!single)cutouts.push([pitch,18,24])
  plate(fixed,steel,width,single?60:main?98:room?90:79,0,1.64,cutouts)
  lip(fixed,mat('steel',finish),width/2,single?34:2*pitch+24)

  // A mortised faceplate and lightly sprung, almost flush tongue leave
  // room for the leading corner to sweep past the casing on the rigid leaf.
  const edge=mat('steel',{color:0xb8babe,metalness:.59,roughness:.37,vertexColors:true})
  const tall=room||main
  const slots=[[lower,15,21]]
  if(!single)slots.push([pitch,15.5,21.5])
  plate(moving,edge,main?28:26,single?72:main?180:room?166:139,tall?25:single?0:13,.42,slots)
  if(!single)box(moving,kick,0,pitch*.001,.00030,.0126,.0186,.00042,.00016,1).name='Flush bolt'
  section(moving,kick,[
    [-6,-.18],[-6,.30],[-5.35,.48],[1,.99],[4.9,1.1],[5.7,.94],[6,.62],[6,-.18]
  ],lower,18.4,.16).name='Bevelled latch tongue'
}
