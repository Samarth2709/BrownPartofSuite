import * as T from 'three'
import { pi, roundPlan } from '../common/forms.js'
import { plate } from '../detail/plate.js'

// Millimetres, counterclockwise from the room. The last two coordinates
// give the direction of the roundover at each point on the perimeter.
function rounded(w,h,r,x=0,y=0) {
  const a=w/2-r, b=h/2-r
  return roundPlan(w,h,r).getPoints(1).slice(0,-1).map(p=>[
    x+p.x, y+p.y, (p.x-T.MathUtils.clamp(p.x,-a,a))/r,
    (p.y-T.MathUtils.clamp(p.y,-b,b))/r
  ])
}

function ground(y) {
  const path=[[2.7,y+2.4,1,0],[2.3,y+2.8,0,1],[-2.3,y+2.8,0,1],[-2.7,y+2.4,-1,0]]
  for(let i=0;i<=8;i++){
    const u=Math.cos(pi*i/8), v=Math.sin(pi*i/8)
    path.push([-2.7*u,y-.1-2.7*v,-u,-v])
  }
  return path
}

function gfciInsert() {
  const pos=[],norm=[],uv=[],color=[],idx=[],openings=[]
  function rim(path,offset,z,tilt=0,shade=1) {
    const angle=tilt*pi/180, s=Math.sin(angle)
    return path.map(([x,y,u,v])=>{
      const a=(x+u*offset)*.001, b=(y+v*offset)*.001
      pos.push(a,b,z*.001)
      norm.push(u*s,v*s,Math.cos(angle))
      uv.push(a,b)
      color.push(shade,shade,shade)
      return pos.length/3-1
    })
  }
  function join(a,b) {
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length
      idx.push(a[i],a[j],b[i], a[j],b[j],b[i])
    }
    return b
  }
  function fill(outline,holes=[]) {
    const points=ids=>ids.map(i=>new T.Vector2(pos[3*i],pos[3*i+1]))
    const ids=outline.concat(...holes)
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(points(outline),holes.map(points)))
      idx.push(ids[a],ids[b],ids[c])
  }

  // Meet the inside edge of the shared decorator bezel at its recessed seam.
  const body=rounded(31.4,65.4,.8), faceZ=11.7
  const side=join(rim(body,0,7.5,88,.24),rim(body,-.08,10.93,80))
  const bevel=join(side,rim(body,-.24,11.4,48))
  const front=join(bevel,rim(body,-.62,faceZ))

  // Polarized slots and flat-topped grounds have a small entry radius and
  // a dark floor behind the lip, visible through the opening at an angle.
  function socket(path) {
    const edge=rim(path,.38,faceZ)
    openings.push(edge)
    const lip=join(edge,rim(path,.09,11.54,-56,.74))
    const throat=join(lip,rim(path,0,11.27,-86,.24))
    join(throat,rim(path,-.12,6.4,-88,.015))
    fill(rim(path,-.12,6.4,0,.015))
  }
  for(const y of [24.3,-15.35]){
    socket(rounded(1.93,8.25,.35,-6.35,y))
    socket(rounded(1.93,7.05,.35,6.35,y))
    socket(ground(y-11.9))
  }

  // Two white plungers, each with a narrow shadow line and rolled crown.
  for(const [y,z] of [[2.65,12.95],[-4.7,12.4]]){
    const path=rounded(13.4,6.4,1.25,0,y)
    const mouth=rim(path,.12,faceZ)
    openings.push(mouth)
    const ledge=join(mouth,rim(path,-.12,11.49,-60,.69))
    join(ledge,rim(path,-.36,10.4,-80,.14))
    const skirt=join(rim(path,-.36,10.4,86,.14),rim(path,-.46,z-.45,76,.91))
    const roll=join(skirt,rim(path,-.63,z-.13,39,.97))
    fill(join(roll,rim(path,-.94,z,0,.97)))
  }
  fill(front,openings)
  const g=new T.BufferGeometry()
  for(const [key,data,size] of [['position',pos,3],['normal',norm,3],['uv',uv,2],['color',color,3]])
    g.setAttribute(key,new T.Float32BufferAttribute(data,size))
  g.setIndex(idx)
  return g
}

const insert=gfciInsert()

export function bathroomPower(p,x,d) {
  // The single rocker and the bath receptacle fit the same cover and screws.
  const g=plate(p,x,1.067,-.13,d*pi/2,1)
  g.name='Splashproof outlet'
  const device=g.getObjectByName('Rocker paddle')
  device.geometry=insert
  device.name='GFCI duplex receptacle'
  return g
}
