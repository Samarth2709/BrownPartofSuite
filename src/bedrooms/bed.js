import {bedLift} from './bearing.js'
import * as T from 'three'
import {block, box, group, mat, mesh, rod} from '../kit.js'
import {disc, pi, tau} from '../common/forms.js'

// The grain follows the length of the stock (local X). Wrap V continuously
// around its eased section, changing the cut of maple from piece to piece.
function timber(p, finish, x, y, z, length, h, d, radius, steps, cut, socket=false) {
  const section=[], pos=[], normals=[], uv=[], index=[]
  let v=y*1.7+(x+p.position.x)*.63+z*.23
  for(let q=0;q<4;q++) {
    const cy=(q===0||q===3?1:-1)*(h/2-radius)
    const cz=(q<2?1:-1)*(d/2-radius)
    for(let i=0;i<=steps;i++){
      const a=(q+i/steps)*pi/2, ny=Math.cos(a), nz=Math.sin(a)
      section.push({cy,cz,ny,nz})
    }
  }
  const n=section.length, end=length/2
  for(let i=0;i<=n;i++){
    const a=section[i%n], b=section[(i+n-1)%n]
    if(i) v+=Math.hypot(a.cy-b.cy+(a.ny-b.ny)*radius,a.cz-b.cz+(a.nz-b.nz)*radius)
    section[i]={...a,v}
  }
  // Each end has a small bevel where the shoulder meets the next piece.
  function ring(u,inset,tilt,join,bore=0){
    const first=pos.length/3
    for(let i=0;i<=n;i++){
      const {cy,cz,ny,nz,v}=section[i]
      const a=(i+.5)*tau/n
      const Y=bore ? bore*Math.cos(a) : cy+(radius-inset)*ny
      const Z=bore ? bore*Math.sin(a) : cz+(radius-inset)*nz
      pos.push(u,Y,Z)
      normals.push(Math.sin(tilt),ny*Math.cos(tilt),nz*Math.cos(tilt))
      if(Math.abs(tilt)===pi/2) uv.push(Y,Z*Math.sign(tilt))
      else uv.push(u+x,v)
      if(join && i<n){
        const l=first-n-1+i,r=first+i
        index.push(l,l+1,r,r,l+1,r+1)
      }
    }
    return first
  }
  if(cut) ring(-end,cut,-pi/3,false)
  ring(-end+cut,0,0,!!cut)
  ring(end-cut,0,0,true)
  if(cut) ring(end,cut,pi/3,true)
  for(const sign of [-1,1]){
    let edge=ring(sign*end,cut,sign*pi/2,false)
    if(socket && sign===1){
      // Recess for the dark stacking pin visible on the top of the post.
      ring(end,0,pi/2,true,.007)
      edge=ring(end-.002,0,pi/2,true,.0055)
    }
    const centre=pos.length/3
    pos.push(pos[edge*3],0,0);normals.push(sign,0,0);uv.push(0,0)
    for(let i=edge;i<edge+n;i++) index.push(centre,sign>0?i:i+1,sign>0?i+1:i)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(index)
  return mesh(p,finish,geo,x,y,z)
}

const midZ=.5215, midX=1.4065
const sides=[.063,.980]

function endBoard(frame,wood,foot,brace,detail,lift){
  const x=foot ? 2.464 : .350, w=foot ? .058 : .056, dir=foot ? -1 : 1
  const p=group(frame,foot?'Footboard':'Headboard',x)
  const face=dir*w/2
  for(const z of sides){
    const onRug=brace && z>midZ
    disc(p,'rubber',0,onRug?.0026:0,z,.022,onRug?.0014:.004,detail?10:6)
    const post=timber(p,wood,0,.461,z,.914,w,.062,.005,detail?3:1,detail ? .0026 : 0,true)
    post.rotation.z=pi/2
    disc(p,'blackMetal',0,.916,z,.0052,.0009,detail?12:8)
    block(p,0,.459,z,w,.918,.062)

    // Height adjustment strip, locating pins and steel return over the rail.
    box(p,'blackMetal',face+dir*.001,.461,z,.002,.584,.011)
    if(detail){
      for(const y of [.216,.292,.368,.444,.520,.596,.672,.748])if(Math.abs(y-.4485-lift)>.04)
        rod(p,'steel',face+dir*.002,y,z,face+dir*.0032,y,z,.0031,.0025,6)
      const outer=z>midZ?1:-1, sx=face+dir*.025
      box(p,'blackMetal',sx,.4485+lift,z+outer*.0175,.049,.074,.003,.001,1)
      for(const y of [.426,.471]){
        rod(p,'steel',sx,y+lift,z+outer*.019,sx,y+lift,z+outer*.0205,.007,.0066,10)
        rod(p,'blackMetal',sx,y+lift,z+outer*.0205,sx,y+lift,z+outer*.023,.0046,.0042,6)
      }
    }
    box(p,'blackMetal',face+dir*.003,.4485+lift,z,.002,.081,.032)
  }
  // Two full rails above the mattress and a third just behind its top seam.
  for(const y of [.854,.752,.650]){
    timber(p,wood,0,y,midZ,.855,.062,.025,.003,detail?3:1,detail ? .0016 : 0).rotation.y=-pi/2
  }
  block(p,0,.752,midZ,.025,.266,.855)
  if(brace){
    timber(p,wood,0,.123,midZ,.855,.086,.027,.003,2,.0016).rotation.y=-pi/2
    block(p,0,.123,midZ,.027,.086,.855)
  }
}

export function bed(parent,id){
  const frame=group(parent,'Raised maple bed · '+id)
  const detail=id==='D'||id==='C'
  const wood=mat('maple',{color:id==='C'?0xbc825e:0xe2c397,roughness:.405})
  const rails=mat('maple',{color:id==='C'?0xa36547:id==='D'?0xb78964:0xd4ac81,roughness:.44})
  const lift=bedLift(id)
  endBoard(frame,wood,false,false,detail,lift)
  // C's low stretcher stays entirely in the foot post plane. D is open
  // underneath for the bag beside the desk.
  endBoard(frame,wood,true,id==='C',detail,lift)

  const base=group(frame,'Slatted mattress base',0,lift)
  for(const z of sides){
    box(base,rails,midX,.4485,z,2.049,.087,.032,.003,detail?2:1)
    box(base,wood,midX,.462,z+(z<midZ ? .028 : -.028),2.036,.024,.024,detail ? .001 : 0,1)
  }
  // The ends of the slats bear on both cleats at .474, flush with the rail
  // tops at .492. No leg or stretcher crosses the storage bay.
  for(let i=-7;i<=7;i++){
    const x=midX+i*.138
    timber(base,wood,x,.483,midZ,.881,.018,.089,.0018,detail?2:1,0).rotation.y=-pi/2
  }
  block(base,midX,.4485,midZ,2.057,.087,.949)
  return frame
}
