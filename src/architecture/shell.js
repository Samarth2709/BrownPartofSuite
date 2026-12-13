// Continuous solid boundaries, with explicit returns around openings. Work in
// finish coordinates so stair/slab junctions and transition strips share edges.
import {L} from '../layout.js'
import {group,box,block,floor} from '../kit.js'
import {cove} from '../detail/cove.js'
import {chairRail} from '../detail/chairRail.js'

export function solid(p,m,x0,x1,z0,z1,b,t,collide=true,r=0) {
  const args=[(x0+x1)/2,(b+t)/2,(z0+z1)/2,x1-x0,t-b,z1-z0]
  if (collide) block(p,...args)
  return box(p,m,...args,r)
}

export function deck(p,rect,m='floor',thickness=.145) {
  const {x0,x1,z0,z1,y}=rect
  floor(p,(x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,y)
  return solid(p,m,x0,x1,z0,z1,y-thickness,y,false)
}
export function lid(p,rect,thickness=.185) {
  const {x0,x1,z0,z1,y,h}=rect
  return solid(p,'ceiling',x0,x1,z0,z1,y+h,y+h+thickness,false)
}

export function trim(p,axis,s,e,q,dir,y,rail=false) {
  if(e-s<.02) return
  cove(p,axis,s,e,q,dir,y)
  if(rail)chairRail(p,axis,s,e,q,dir,y)
}

// Face references for thin wall guard runs and access plates.
export function tx(p,z,x0,x1,side,y,rail=true) {trim(p,'x',x0,x1,z,side,y,rail)}
export function tz(p,x,z0,z1,side,y,rail=true) {trim(p,'z',z0,z1,x,side,y,rail)}

// Door frames fit into 21 mm installation gaps on both sides.
export const jamb=.021
function perforated(p,axis,start,end,lo,hi,y,h,ids,finish='wall',inward=0,rail=false){
  const span=(a,b)=>axis==='x'?[a,b,lo,hi]:[lo,hi,a,b]
  function segment(a,b){
    if(b-a<.0001) return
    solid(p,finish,...span(a,b),y,y+h)
    if(inward) trim(p,axis,a,b,inward===1?hi:lo,inward,y,rail)
  }
  let a=start
  for (const id of ids) {
    const d=L.doors[id], s=d[axis]-d.w/2-jamb,e=d[axis]+d.w/2+jamb
    segment(a,s)
    solid(p,finish,...span(s,e),d.y+d.h+jamb,y+h,false)
    deck(p,{x0:span(s,e)[0],x1:span(s,e)[1],z0:span(s,e)[2],z1:span(s,e)[3],y},
      d.type==='wc'?'slate':d.type==='bath'?'porcelain':'floor')
    a=e
  }
  segment(a,end)
}

// Full-depth window recess. The low part is a physical barrier as well as the glass.
function facade(p,room){
  const {z0,z1,y,h,window:w}=room, west=w.side==='west'
  const x0=west?-.32:w.x,x1=west?w.x:w.x+.32
  solid(p,'wall',x0,x1,z0,w.z0,y,y+h)
  solid(p,'wall',x0,x1,w.z1,z1,y,y+h)
  solid(p,'wall',x0,x1,w.z0,w.z1,y,w.sill-.041,false)
  solid(p,'wall',x0,x1,w.z0,w.z1,w.head,y+h,false)
  block(p,(x0+x1)/2,y+h/2,(w.z0+w.z1)/2,x1-x0,h,w.z1-w.z0)
  // Stop the cove at the projecting corner column.
  const north=room.id && z0===0
  tz(p,w.x,north?w.z0:z0,north?z1:w.z1,west?1:-1,y,false)
}

function common(parent){
  const p=group(parent,'Common · courtyard room')
  const h=L.clear
  const {x0:corner,kitchenBack:back,z1:front}=L.passage
  // A low glossy floor sees the undersides of the furniture, hidden from
  // the room probes at eye level. Sample that hemisphere along the deck.
  deck(p,L.living).userData.glossField=[.081,.344]
  lid(p,L.living)
  deck(p,L.landings.common)
  lid(p,L.landings.common)
  facade(p,L.living)
  deck(p,L.living.recess)
  lid(p,L.living.recess)
  solid(p,'wall',-.32,2.25,-.14,0,0,h)
  solid(p,'wall',2.13,2.25,-.37,-.14,0,h)
  solid(p,'wall',2.25,6,-.37,-.23,0,h)
  solid(p,'wall',-.32,6,5.42,5.56,0,h)
  solid(p,'wall',0,.58,5.08,5.42,0,h)
  // Full backing remains between the 101 mm shower recess and kitchen.
  solid(p,'wall',6,6.021,-.30,1.46,0,h,false)
  block(p,6.06,h/2,.58,.12,h,1.76)
  wetWall(p,'wall',6.021,6.12,h)
  solid(p,'wall',corner,6,back,front,0,h)
  // Boxed structure above window return, kitchen girder and cabinet bulkheads.
  solid(p,'wall',0,.47,0,5.08,2.25,h,false)
  // The bright disc is only partly occluded at 1:05.25–1:07.75.
  // The inside corner and the return beside the fridge are separate edges.
  solid(p,'wall',2.172,corner,1.56,front,2.17,h,false)
  solid(p,'wall',2.172,2.488,.49,1.56,2.17,h,false)
  solid(p,'wall',2.13,2.25,0,.49,0,h)
  solid(p,'wall',2.25,2.488,.125,.49,2.17,h,false)
  solid(p,'wall',2.25,6,-.23,.125,2.22,h,false)
  solid(p,'wall',5.645,6,.125,back,2.22,h,false)
  // A shallow boxed-out lower run and the recessed panel above the hatch.
  solid(p,'wall',0,2.13,0,.11,0,1.06)
  solid(p,'wall',0,2.13,0,.04,1.06,2.25,false)
  solid(p,'wall',.47,2.13,0,.04,2.25,h,false)
  const f=group(p,'Wall guards and cove')
  tx(f,5.42,.58,6,-1,0)
  tx(f,5.08,0,.58,-1,0)
  tz(f,.58,5.08,5.42,1,0)
  tz(f,6,2.72,5.42,-1,0)
  tz(f,8.36,front,2.72,-1,0)
  tx(f,front,corner,7.34,1,0,false)
  tz(f,corner,back,front,-1,0,false)
  chairRail(f,'x',corner+.065,7.34,front,1,0)
  tx(f,.11,0,2.13,1,0,false)
  tz(f,2.13,.11,.49,-1,0,false)
  tx(f,.49,2.13,2.25,1,0,false)
  // The west cove runs below the sill. Chair rail stops against the casing.
  chairRail(f,'z',.155,1.445,0,1,0)
}

function wetWall(p,m,a,b,h){
  for(const [z0,z1,y0,y1] of [[-.30,.026,0,h],[.385,1.46,0,h],[.026,.385,0,.994],[.026,.385,1.453,h]])
    solid(p,m,a,b,z0,z1,y0,y1,false)
}
// The repeated glazed tile map contains two columns and four courses.
// Phase the joints in metres across the cut pieces above and below openings.
// The pitches are estimates from rectified wall strips. The west recess
// follows the larger course visible at both the niche and the mixer.
function tileCourses(p){
  for(const o of p.children){
    if(o.material?.name!=='tile')continue
    const {uv,normal}=o.geometry.attributes
    for(let i=0;i<uv.count;i++){
      const a=normal.getX(i),c=normal.getZ(i)
      if(!a&&!c)continue
      const west=o.position.x+.051*a<7.01
      const width=west?.356:.321, height=west?.125:.1128
      const joint=a ? -a*(west?.7:.386) : c*(west?6.44:9.33)
      const sill=west?.081:.079
      uv.setXY(i,(uv.getX(i)-joint)*.4064/width,(uv.getY(i)-sill)*.1016/height)
    }
  }
}
function bathroom(parent){
  const p=group(parent,'H206PL · tile partitions')
  const {shower,vanity,wc,showerOpening:o}=L.baths, h=vanity.h
  deck(p,shower,'mosaic')
  // The grout under the pail and mat at 2:15 starts another course.
  // Keep the WC grid registered to the long joint by the back wall.
  const dryFloor=deck(p,vanity,'slate')
  const uv=dryFloor.geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)-.024,uv.getY(i)-.122)
  deck(p,wc,'slate')
  lid(p,{...vanity,x0:6.12,x1:9.66},.22)
  // One continuous backing wall. The tile setting changes behind the
  // partition, out of sight of either opening.
  block(p,7.89,h/2,-.36,3.54,h,.12)
  solid(p,'tile',6.12,7.01,-.42,-.30,0,h,false)
  solid(p,'tile',7.01,9.66,-.42,-.30,0,h,false)
  // Thin tiled liners on the wet side of common walls.
  wetWall(p,'tile',6.119,6.122,h)
  solid(p,'tile',9.658,9.663,-.30,wc.z1,0,h,false)
  // Keep the structural passage wall continuous behind the tile return.
  solid(p,'tile',wc.x0,wc.x1,wc.z1-.003,1.46,-.145,h)
  solid(p,'tile',9.66,9.78,-.30,0,0,h)
  solid(p,'wall',9.66,9.78,0,1.46,1.07,1.40)
  perforated(p,'x',6,8.36,L.passage.z0,L.passage.z1,0,L.clear,['PL'])
  solid(p,'wall',8.36,9.66,1.46,1.60,0,L.clear)
  for(const [a,b] of [[6.12,7.399],[8.311,wc.x0]])
    solid(p,'tile',a,b,1.457,1.461,0,h,false)
  // The pass-through shares a sill with the wet-area mosaic.
  solid(p,'tile',6.96,7.06,-.30,o.z0,0,h)
  solid(p,'tile',6.96,7.06,o.z1,1.46,0,h)
  solid(p,'tile',6.96,7.06,o.z0,o.z1,o.h,h,false)
  solid(p,'porcelain',6.952,7.068,o.z0,o.z1,-.08,.065,false,.003)
  floor(p,o.x,(o.z0+o.z1)/2,.1,o.z1-o.z0,.04)
  perforated(p,'z',-.30,1.46,8.62,8.72,0,h,['WC'],'tile')
  tileCourses(p)
}

function lobby(parent){
  const p=group(parent,'H206 · entrance vestibule')
  const {entry:e,outside:o,closets:{sprinkler:s}}=L, b=e.y,t=b+e.h
  for(const r of [e,o,L.landings.entry,s]){deck(p,r);lid(p,r)}
  solid(p,'wall',4.86,4.98,0,1.60,b,t)
  solid(p,'wall',4.86,7.37,1.60,1.72,b,t)
  solid(p,'wall',7.21,7.37,1.72,2.72,b,t)
  solid(p,'wall',8.48,9.66,0,.12,b,t)
  solid(p,'wall',9.66,9.78,.12,1.46,b,L.levels.ab)
  solid(p,'wall',8.48,9.66,1.46,1.60,b,t)
  perforated(p,'z',.12,1.60,8.36,8.48,b,e.h,['sprinkler'],'wall',0,false)
  perforated(p,'x',4.98,8.48,0,.12,b,e.h,['H206'],'wall',1,true)
  // Only the recessed entry bay visible on the other side of H206 is represented.
  solid(p,'wall',5.15,5.27,-1.74,0,b,t)
  solid(p,'wall',7.04,7.16,-1.74,0,b,t)
  solid(p,'wall',5.15,7.16,-1.86,-1.74,b,t)
  // Outside corner molding along the left edge of the entrance shot.
  const jambReturn=group(p,'Recess · painted return',6.867,b,0)
  box(jambReturn,0x858994,0,e.h/2,-.037,.080,e.h,.074,.0025,2)
  box(jambReturn,0x858994,-.039,e.h/2,-.036,.006,e.h,.077,.0011,1)
  box(jambReturn,0x656970,0,e.h/2,-.003,.085,e.h,.006,.0013,1)
  block(jambReturn,0,e.h/2,-.037,.080,e.h,.074)
  tz(p,4.98,.12,1.6,1,b)
  tx(p,1.60,4.98,7.37,-1,b)
  tz(p,7.37,1.6,2.857,1,b,false)
  chairRail(p,'z',1.6,2.85,7.37,1,b-.021)
  tz(p,8.36,.12,.177,-1,b,false)
  tz(p,8.36,1.056,2.857,-1,b,false)
  chairRail(p,'z',1.111,2.85,8.36,-1,b-.021)

  tz(p,5.27,-1.74,0,1,b,false)
  tz(p,7.04,-1.74,0,-1,b,false)
  tx(p,-1.74,5.27,7.04,1,b,false)
  // Shallow boxed service chase visible between the two utility ledgers.
  solid(p,'wall',9.49,9.66,.12,1.015,b,t)
  tx(p,.12,8.48,9.49,1,b,false)
  tx(p,1.46,8.48,9.66,-1,b,false)
  tz(p,9.49,.12,1.015,-1,b,false)
  tx(p,1.015,9.49,9.66,1,b,false)
  tz(p,9.66,1.015,1.46,-1,b,false)
}

function bedrooms(parent,ids){
  const east=ids!=='EF'
  const p=group(parent,'Bedrooms · '+ids)
  const {x0,x1,y,h}=L.rooms[ids[0]], t=y+h
  solid(p,'wall',x0,x1,-.12,0,y,t)
  solid(p,'wall',x0,x1,5.42,5.54,y,t)
  solid(p,'wall',x0,x1,2.64,2.76,y,t)
  perforated(p,'z',0,5.42,east?9.66:4.86,east?9.78:4.98,y,h,ids,'wall',0)
  for(const id of ids){
    const r=L.rooms[id], a=group(p,'H206'+id), n=r.z0===0
    const {z0,z1,door:d}=r
    deck(a,r)
    lid(a,r)
    facade(a,r)
    const {x0:ca,x1:cb,z0:cz,z1:ce}=r.pier
    solid(a,'wall',ca,cb,cz,ce,y,t)
    // At 2:40 the painted top band follows the wall around the column.
    const line=east?cb:ca,inner=east?ca:cb,offset=east?-.038:.038
    const edge=n?ce:cz
    const band=(lo,hi,near,far)=>solid(a,'wall',lo,hi,near,far,t-.157,t+.008,false,.002)
    band(Math.min(line,line+offset),Math.max(line,line+offset),n?ce+.038:z0,n?z1:cz-.038)
    band(ca+Math.min(0,offset),cb+Math.max(0,offset),n?edge:edge-.038,n?edge+.038:edge)
    band(Math.min(inner,inner+offset),Math.max(inner,inner+offset),cz,ce)
    tx(a,z0,n&&!east?cb:x0,n&&east?ca:x1,1,y,false)
    tx(a,z1,r.lining?.x1??(!n&&!east?cb:x0),!n&&east?ca:x1,-1,y,false)
    tz(a,inner,cz,ce,east?-1:1,y,false)
    tx(a,edge,ca,cb,n?1:-1,y,false)
    const side=east?1:-1,q=east?x0:x1
    tz(a,q,z0,d.z-d.w/2-.045,side,y,false)
    if(r.lining){
      const r0=r.lining
      solid(a,'wall',r0.x0,r0.x1,r0.z0,r0.z1,y,t,true,.0015)
      // The narrow painted reveal in D continues to the steel throat.
      // Stop just outside the rebate to keep the full opening and swing.
      const edge=d.z+d.w/2+.008
      solid(a,'trim',r0.x0+.012,r0.x1,edge,r0.z0,y,t,true,.0013)
      tz(a,r0.x1,edge,r0.z1,1,y,false)
    }else tz(a,q,d.z+d.w/2+.045,z1,side,y,false)
  }
}

function halls(parent) {
  const {ab,cd,ef}=L.levels
  for(const key of ['ab','cd']){
    const p=group(parent,key.toUpperCase()+' · eastern landing')
    const a=L.landings[key],b=a.y,h=a.h
    deck(p,a)
    deck(p,L.landings[key+'Hall'])
    lid(p,L.landings[key+'Hall'])
    lid(p,{...a,x0:key==='ab'?6.22:8.50})
    solid(p,'wall',8.50,9.66,1.46,1.60,key==='ab'?-.33:L.clear,key==='ab'?0:b+h)
    tx(p,1.6,8.50,9.66,1,b)
    tx(p,5.42,6.22,9.66,-1,b)
    tz(p,6.22,4.47,5.42,1,b)
    tz(p,8.50,1.60,4.47,1,b)
    tz(p,9.66,3.77,5.42,-1,b)
  }
  const p=group(parent,'E/F · linen, storage, upper landing')
  const top=ef+L.clear
  for(const r of [L.landings.ef,L.landings.efHall,L.closets.linen,L.closets.storage]) {
    deck(p,r); lid(p,r)
  }
  solid(p,'wall',6,6.22,2.72,5.42,ab,top)
  solid(p,'wall',6,9.66,5.42,5.56,ab,top)
  solid(p,'wall',8.36,8.50,1.60,4.47,L.levels.entry,top)
  solid(p,'wall',8.36,8.50,4.47,5.42,cd+L.clear,top)
  // North and south ends of the compact side hall are both closets.
  perforated(p,'x',4.98,6,3.82,3.94,ef,L.clear,['linen'])
  perforated(p,'x',4.98,L.closets.storage.x1,1.46,1.60,ef,L.clear,['storage'])
  solid(p,'wall',4.86,6,5.42,5.54,ef,top)
  const store=L.closets.storage
  solid(p,'wall',4.86,store.x1+.12,store.z0-.12,store.z0,ef,top)
  solid(p,'wall',store.x1,store.x1+.12,store.z0,store.z1,ef,top)
  // Low luggage recess visible beyond the storage cubbies at 3:16.
  const niche=L.closets.storage.niche
  solid(p,'wall',niche.x0,niche.x1,niche.z0,niche.z1,niche.y+niche.h,top)
  tx(p,store.z0,store.x0,store.x1,1,ef,false)
  tx(p,store.z1,5.952,store.x1,-1,ef,false)
  tx(p,5.42,4.98,6,-1,ef,false)
  tx(p,1.60,5.99,8.36,1,ef)
  tz(p,8.36,1.6,2.72,-1,ef)
  tz(p,6,2.72,3.82,-1,ef)
  for(const r of [L.closets.linen,L.closets.storage]){
    tz(p,r.x0,r.z0,r.z1,1,ef,false)
    tz(p,r.x1,r.z0,r.z1,-1,ef,false)
  }
}

export function shell(parent){
  common(parent)
  lobby(parent)
  for(const ids of ['AB','CD','EF']) bedrooms(parent,ids)
  bathroom(parent)
  halls(parent)
}
