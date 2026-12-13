import { Vector3 } from 'three'
import { disc, group, paint, rod, seeded, sheet } from './kit.js'

const width=1.76, run=.55, toe=.112
const between=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)

// The perimeter wire is heavier than the infill. Interpolating both sets
// of wires between the same four corners keeps the welds on a twisted guard.
function guard(g,a,b,c,d,cols,rows,rand,sharedEdge=false){
  function strand(p,q,rim){
    const r=rim?.008:.0033
    const tint=rim?0xbdb6ac:rand()<.42?0x776e65:0x99948e
    rod(g,tint,...p,...q,r,r,rim?5:4)
  }
  for(let i=sharedEdge?1:0;i<=cols;i++){
    const t=i/cols
    strand(between(a,b,t),between(c,d,t),!i||i===cols)
  }
  for(let j=0;j<=rows;j++){
    const t=j/rows
    strand(between(a,c,t),between(b,d,t),!j||j===rows)
  }
}

function housing(g,high,rand){
  const w=width/2, rise=high-toe, length=Math.hypot(rise,run)
  // A wide flashing sits on the deck, over the standing seams. Close the
  // wedge below the inclined frame with a back, a sill and two handed cheeks.
  paint(g,0x514b47,w,.016,run/2,width+.138,.032,run+.142)
  paint(g,0x726962,w,.047,run/2,width+.058,.03,run+.052)
  paint(g,0x736e69,w,(high+.041)/2,-.008,width,high-.083,.032)
  paint(g,0x615b57,w,.08,run-.012,width,.036,.028)
  for(const side of [-1,1]){
    sheet(g,0x77716a,1,1,(u,v)=>{
      const z=.008+(side<0?u:1-u)*(run-.034)
      return [w+side*w,.062+v*(high-.084-z*rise/run),z]
    })
  }
  const frame=group(g,'Louvre',0,high,0)
  frame.rotation.x=Math.atan2(rise,run)
  paint(frame,0x343335,w,-.036,length/2,width-.01,.022,length)
  const n=Math.round((length-.166)/.049), pitch=(length-.166)/n
  for(let i=0;i<n;i++){
    const blade=paint(frame,rand()<.36?0x545355:0x505155,
      w,-.012,.122+(i+.5)*pitch,width-.03,.009,pitch*.93)
    blade.rotation.x=.32+rand()*.04
  }
  paint(frame,0x99948c,w,-.01,.058,width+.062,.052,.13)
  paint(frame,0xb4afa4,w,.015,.009,width+.068,.012,.029)
  paint(frame,0x837b71,w,-.011,length-.02,width+.06,.05,.053)
  for(const x of [0,w,width]){
    paint(frame,x===w?0x928983:0x847e79,x,-.007,length/2+.05,x===w?.082:.058,.044,length-.14)
    paint(frame,0xada69d,x-.018,.016,length/2+.05,.009,.005,length-.14)
    for(const z of [.073,length-.021])disc(frame,0x58524c,x,.013,z,.012,.009,6)
  }
}

export function louvres(g){
  // Anchor at the high left corner of each frame. The lower bank sits
  // behind the first, with one corner of its screen lifted well off the hood.
  const rand=seeded(3381)
  function unit(x,z,yaw,high,a,b){
    const trap=group(g,'Wire leaf trap',x,-.5015,z,yaw)
    housing(trap,high,rand)
    const c=[0,toe+.042,run+.022], d=[width,toe+.042,run+.022]
    guard(trap,a,b,c,d,28,11,rand)
    for(const t of [0,.5,1]){
      const u=t*width
      rod(trap,0x807970,u,high,0,...between(a,b,t),.008,.008,5)
      rod(trap,0x807970,u,toe,run,...between(c,d,t),.008,.008,5)
    }
    return trap
  }
  const edge=[width,.585,-.013]
  const first=unit(-5.516,-1.864,-.055,.539,[0,.59,-.009],edge)
  const anchor=[.315,.65,-.062]
  const second=unit(-2.911,-1.898,.25,.511,anchor,[width,.58,-.008])
  unit(-6.284,-3.247,.038,.279,[0,.322,-.008],[width,.538,.331])

  // One leaf of the guard folds down into the gap beside the exhaust.
  // Clamp the free end to a low shoe, with a small bright keeper plate.
  const foot=2.472
  paint(first,0x5b544c,foot,.023,.235,.113,.046,.728)
  paint(first,0x81776c,foot,.054,.235,.042,.016,.681)
  paint(first,0xb2aa9c,foot,.069,.036,.076,.016,.155)
  disc(first,0x534c45,foot,.077,.036,.014,.009,6)
  guard(first,edge,[foot,.065,-.1],[width,toe+.042,run+.022],[foot,.065,.57],14,10,rand,true)

  // The neighbouring guard is held back by a diagonal stay to the same shoe.
  const top=first.worldToLocal(second.localToWorld(new Vector3(...anchor)))
  rod(first,0xa9a39a,foot,.065,.514,...top,.007,.007,5)
}
