import {Box3,Vector3} from 'three'
import {L} from './layout.js'

// Bounds of spaces with only one connection to the rest of the interior.
// Treat the entire opening as transparent, even behind a closed or moving
// leaf. There is no dependence on the door animation or camera itinerary.
const regions=[]
function room(id,r,door,dir){
  const axis=door.axis==='z'?0:2,u=2-axis
  const lo=[r.x0,r.y,r.z0],hi=[r.x1,r.y+r.h,r.z1]
  const a=lo.slice(),b=hi.slice()
  const mid=dir>0?hi[axis]:lo[axis]
  a[axis]=mid-.003;b[axis]=mid+.003
  a[u]=door[door.axis]-door.w/2-.025;b[u]=a[u]+door.w+.05
  a[1]=door.y-.012;b[1]=door.y+door.h+.025
  const gate={lo:a,hi:b,box:new Box3(new Vector3(...a),new Vector3(...b))}
  regions.push({id,lo,hi,axis,u,dir,mid,gate})
}
for(const r of Object.values(L.rooms))room(r.id,r,r.door,r.x0>6?-1:1)
for(const [id,dir] of [['sprinkler',-1],['storage',1],['linen',-1]])
  room(id,L.closets[id],L.doors[id],dir)
// Include the recessed cubby beyond the shower's finished tile face.
room('bath',{...L.baths.shower,x0:6.021,x1:L.baths.wc.x1},L.doors.PL,1)
const gap=L.landings.common
room('common',{...L.living,z0:L.living.recess.z0},
  {axis:'z',z:(gap.z0+gap.z1)/2,w:gap.z1-gap.z0,y:gap.y,h:gap.h},1)

function within(r,a,b,pad){
  for(let j=0;j<3;j++)if(a[j]<r.lo[j]+pad||b[j]>r.hi[j]-pad)return false
  return true
}
export function regionOf(a,b=a){
  for(const r of regions)if(within(r,a,b,-.0001))return r
  return null
}

// Test the support points of a box against the four half spaces of the
// doorway viewed from the eye. This rejects a box only when every point
// projects beyond the same edge. A box straddling the wall is retained.
function outsideCone(eye,r,lo,hi){
  const {axis,dir,mid,u,gate:g}=r
  const d=(mid-eye[axis])*dir
  const a=(lo[axis]-eye[axis])*dir,b=(hi[axis]-eye[axis])*dir
  const near=Math.min(a,b),far=Math.max(a,b)
  if(d<.008)return false
  if(far<d-.003)return true
  if(near<d+.003)return false
  for(let k=0;k<2;k++){
    const j=k?u:1,c=eye[j],p=g.lo[j]-c,q=g.hi[j]-c
    if((hi[j]-c)*d<Math.min(near*p,far*p)-.0001||
       (lo[j]-c)*d>Math.max(near*q,far*q)+.0001)return true
  }
  return false
}

export function sightlines(){
  const unreachable=new Set()
  let viewer=null,eye=null
  function start(position,gateVisible){
    eye=position
    viewer=regions.find(r=>within(r,eye,eye,.008))
    unreachable.clear()
    if(eye[0]<.01||eye[0]>14.63){viewer=null;return}
    for(const r of regions){
      if(r===viewer||within(r,eye,eye,-.012))continue
      const g=r.gate
      if((eye[r.axis]-r.mid)*r.dir<-.012||!gateVisible(g)||
         (viewer&&outsideCone(eye,viewer,g.lo,g.hi))){
        unreachable.add(r)
        continue
      }
      // Any segment from the common opening to an eastern bedroom
      // opening passes through the full-height east wall of the stairwell.
      if(viewer?.id==='common'&&g.lo[0]>8.50&&g.lo[2]>1.60&&g.hi[2]<4.47)
        unreachable.add(r)
    }
  }
  function hidden({lo,hi,region}){
    if(region&&unreachable.has(region))return true
    if(!viewer)return false
    if(lo[0]<.002||hi[0]>14.638)return false // window returns
    // Bounds crossing the current room can include its wall or reveal.
    for(let i=0;i<3;i++)if(lo[i]>viewer.hi[i]+.001||hi[i]<viewer.lo[i]-.001)
      return outsideCone(eye,viewer,lo,hi)
    return false
  }
  return {start,hidden}
}
