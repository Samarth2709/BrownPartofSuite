import {jambs} from '../detail/jambs.js'
import {notice} from '../detail/notice.js'
import {walnutLeaf} from '../detail/walnutLeaf.js'
import {entryLeaf} from '../detail/mainLeaf.js'
import {enamelLeaf} from '../detail/enamelLeaf.js'
import {privacy} from '../detail/occupied.js'
import {closer} from '../detail/closer.js'
import {kickPlate} from '../detail/kick.js'
import {strike} from '../detail/strike.js'
import {plaque} from '../detail/roomSign.js'
import {hinges} from '../detail/hinges.js'
import {restroom} from '../detail/restroom.js'
import {handle} from '../detail/lever.js'
import {bathRail} from '../detail/bathRail.js'
import {entrance} from '../detail/plaque.js'
import {group,block,door,mat} from '../kit.js'
import {L} from '../layout.js'
import {jamb} from './shell.js'

const half=Math.PI/2
const satin=()=>mat('steel',{metalness:.52,roughness:.38})

function build(parent,d) {
  const {type,id,x,y,z,axis,w,h,hinge:side,swing,initial,lever=.947}=d
  const main=type==='entrance',bed=type==='bedroom',wc=type==='wc',bath=type==='bath'
  const depth=wc?.10:bath?L.passage.z1-L.passage.z0:id==='storage'?.14:.12
  const normal=axis==='x'?swing:-swing
  const frame=group(parent,'Frame · '+id,x,y,z,axis==='x'?0:-half)
  const m=main?'frontDoor':'trim'
  const kick=satin()
  const hingeZ=normal*(depth/2+.004)
  const stopZ=hingeZ-normal*.062
  const latchZ=hingeZ-normal*.028
  // The hall sees the bathroom's flush painted steel frame. The small
  // return at its inside edge continues into the room-side architrave.
  const trimmed=bath?[-normal]:[-1,1]
  jambs(frame,d,jamb,depth,normal,hingeZ,stopZ,m,trimmed)
  for(const sign of [-1,1])block(frame,sign*(w+jamb)/2,h/2,0,jamb,h,depth)
  const pivotX=side*(w/2-.002)
  const pivot=group(frame,'Hinged door · '+id,pivotX,0,hingeZ)
  const panel=group(pivot,'Leaf · '+id,-pivotX,0,-normal*.028)
  const thick=.044,height=h-.013
  const stain=bed&&'EF'.includes(id)?mat('walnut',{color:0xa4491e,roughness:.245}):'walnut'
  if(bed)walnutLeaf(panel,w,height,thick,stain,id)
  else if(main)entryLeaf(panel,w,height,thick)
  else enamelLeaf(panel,w,height,thick,id)
  block(panel,0,.01+height/2,0,w-.007,height,thick)
  strike(frame,panel,d,side,normal,latchZ,kick)
  hinges(frame,pivot,pivotX,side,hingeZ,normal,h,id)
  for(const face of [-1,1]){
    const approach=id==='storage'?face===1:bath||type==='utility'?face===normal:face!==normal
    const a=group(panel,approach?'Hall side':'Room side',0,0,face*.022,face===1?0:Math.PI)
    const s=side*face
    const reader=(bed||main)&&approach||id==='B'
    const latch=group(a,'Latch',-s*(w/2-(main?.092:.067)),lever,0)
    if(wc)privacy(latch,approach,kick)
    handle(latch,s,reader,approach,bath,main)
    if(!main&&!wc&&(id!=='B'||approach))kickPlate(a,w,kick,id,approach)
    if(main&&approach)entrance(a)
    if(approach&&id==='sprinkler')notice(a)
    if(approach&&(id==='E'||id==='F'))plaque(a,'H206'+id,0,1.46,0,0)
    if(bath&&!approach){
      const bar=group(a,'Return · PL');bar.scale.x=-1
      bathRail(bar)
    }
    if((main||bed)&&!approach)closer(a,h,s,kick,id)
  }
  door(pivot,id,side*normal*half,initial)
  // In hinge space, the mobile lighting pass follows both broad faces.
  pivot.userData.leaf={x:panel.position.x,z:panel.position.z,w:w-.007,h:height,bottom:.01,half:thick/2}
}

export function joinery(parent){
  const p=group(parent,'Doors and signage')
  for(const d of Object.values(L.doors)) build(p,d)
  restroom(p)
  for(const id of 'AC')plaque(p,'H206'+id,9.48,L.rooms[id].y+1.49,1.60,0)
  for(const id of 'BD')plaque(p,'H206'+id,9.66,L.rooms[id].y+1.49,3.93,-half)
}
