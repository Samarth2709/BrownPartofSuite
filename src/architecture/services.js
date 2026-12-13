import {ceiling} from '../bathroom/ceiling.js'
import {ceilingPatch} from '../detail/ceilingPatch.js'
import {paintLoss} from '../detail/paintLoss.js'
import {hallPaper} from '../detail/hallPaper.js'
import {ceilingTrim} from '../bathroom/ceilingTrim.js'
import {raceway} from '../detail/raceway.js'
import {lowerPanel} from '../detail/lowerPanel.js'
import {boardReturn} from '../detail/boardReturn.js'
import {memos} from '../detail/memos.js'
import {spiralDecoration} from '../detail/spiralDecoration.js'
import {crossbar} from '../detail/crossbar.js'
import {head} from '../detail/wireCage.js'
import {support} from '../detail/hangers.js'
import {servicePipe} from '../detail/pipework.js'
import {entranceService} from '../detail/entryPanels.js'
import {alarm} from '../detail/alarm.js'
import {grille} from '../detail/grille.js'
import {panel} from '../detail/panel.js'
import {plate} from '../detail/plate.js'
// Surface-mounted services from the walk. The local +Z of each wall fitting
// is its outward face. All materials and geometry are shared with the baker.
import {group,box,rod} from '../kit.js'
import {L} from '../layout.js'
const e=Math.PI/2,w=-Math.PI/2,s=0,n=Math.PI
const lampWhite=0xd6d2c7

function roomServices(parent){
  const p=group(parent,'Wall services')
  entranceService(p)
  panel(p,6.22,.275,5.02,e,.56,.58)
  const returnWall=group(p,'Kitchen notice wall',0,0,.04)
  panel(returnWall,.65,1.746,0,s,.61,.842,true)
  boardReturn(returnWall)
  memos(returnWall)
  spiralDecoration(returnWall)
  lowerPanel(p)
  // The outlet by the sill is below the chair rail.
  plate(p,0,.265,1.11,e)
  plate(p,6,.264,4.57,w)
  plate(p,5.56,1.24,L.passage.z1,s,2)
  plate(p,6.210,1.290,L.passage.z1,s,1).userData.switchCircuit=0
  plate(returnWall,1.72,1.165,0,s,2)
  plate(p,3.45,1.135,-.23,s)
  plate(p,5.18,1.135,-.23,s)
  plate(p,5.783,1.093,L.passage.kitchenBack,n).rotation.z=Math.PI/2
  plate(p,6.196,3.965,1.60,s,1)
  plate(p,6.028,4.009,1.46,n,1)
  for(const key of ['ab','cd'])plate(p,8.50,L.levels[key]+1.18,2.45,e,1)
  for(const r of Object.values(L.rooms)){
    const east=r.x0>1,north=r.z0===0
    const jambWall=r.lining?.x1??(east?r.x0:r.x1)
    const bank=r.id==='B'?plate(p,r.x0+1.17,r.y+1.212,r.z0,s,1)
      :plate(p,jambWall,r.y+(r.lining?1.231:1.16),r.door.z+(north?-.62:.62),east?e:w,1)
    if(r.id==='D'||r.id==='B')bank.userData.switchCircuit=r.id==='D'?1:2
    if(r.id==='B')plate(p,r.x0+3.135,r.y+.305,r.z1,n)
    else plate(p,east?13.31:1.33,r.y+.25,north?r.z0:r.z1,north?s:n)
    plate(p,east?11.08:3.56,r.y+.28,north?r.z1:r.z0,north?n:s)
  }
  // Return faces back toward the kitchen, above the east cabinets.
  grille(p,5.645,2.347,1.27,w,.205,.079)
  grille(p,6.536,2.29,.08,0,.31,.29,true)
  ceiling(p)
  grille(p,9.1987,2.29,.39375,0,.2844,.2844,true)
  ceilingTrim(p,9.6094,2.29,.39375).scale.set(1.04,1,1.04)
  alarm(p,6.712,2.103,L.passage.z1,true)
  // The turn past the window puts this run nearly parallel to the island.
  alarm(p,3.117,2.47,2.713)
  box(p,lampWhite,3.117,2.463,2.2015,.011,.013,.985)
  ceilingPatch(p)
  raceway(p)
  crossbar(p)
  paintLoss(p)
  hallPaper(p)
}

function pipes(parent){
  const p=group(parent,'Red services')
  servicePipe(p,[[9.23,-.33,.34],[9.23,-.46,.34],[8.279,-.46,.34],[8.279,-.46,2.63],[8.36,-.46,2.63]])
  support(p,8.279,-.46,1.45,.13,false)
  servicePipe(p,[[6.32,.936,4.47],[6.32,.936,5.34],[8.27,.936,5.34],[8.27,.936,4.55],[9.572,.936,4.55],[9.572,.936,2.40],[9.66,.936,2.40]],.023)
  support(p,6.32,.936,4.70,.134,false,.023)
  support(p,6.49,.936,5.34,.134,true,.023)
  support(p,8.093,.936,5.34,.134,true,.023)
  support(p,9.572,.936,3.4,.134,false,.023)
  head(p,7.308,.936,5.34)
  // The red branch ends over the foot of B's bed in the return view.
  const b=group(p,'Bedroom B ceiling services',L.rooms.B.x0,L.rooms.B.y,L.rooms.B.z0)
  servicePipe(b,[[0,2.354,.058],[2.736,2.354,.058]],.019)
  support(b,.512,2.354,.058,.116,true,.019)
  support(b,2.45,2.354,.058,.116,true,.019)
  head(b,2.70,2.354,.058)
  // Short exposed risers in the north end of the A/B hallway.
  for(const [x,z,h,r] of [[8.625,1.735,.936,.027],[8.767,1.69,.785,.018]]){
    servicePipe(p,[[x,-1.40,z],[x,-1.40+h,z],[x,-1.40+h,1.60]],r)
    rod(p,'redPipe',x,-1.40,z,x,-1.38,z,r*1.84,r*1.56,14)
  }
  // The common landing pipe is lower than the runs over the landings above.
  const run=L.passage.z1+.097, y=2.244, drop=L.clear-y
  servicePipe(p,[[5.91,2.47,4.42],[5.91,y,4.42],[5.91,y,run],[8.278,y,run],[8.278,2.47,run]],.020)
  servicePipe(p,[[6.81,y,run],[6.81,y,2.533],[6.39,y,2.72]],.017)
  head(p,7.276,y,run)
  support(p,6.16,y,run,drop,true,.020)
  support(p,8.046,y,run,drop,true,.020)
  support(p,5.91,y,2.973,drop,false,.020)
  servicePipe(p,[[9.56,3.87,1.881],[9.56,3.725,1.881],[9.56,3.725,5.324],[8.286,3.725,5.324],[8.286,5.143,5.324],[7.49,5.143,5.324],[7.49,5.27,5.324]])
  support(p,9.56,3.725,3.45,.145,false)
  support(p,7.652,5.143,5.324,.127,true)
  servicePipe(p,[[8.28,2.8,1.683],[8.28,5.14,1.683],[5.062,5.14,1.683],[5.062,5.015,1.683],[5.062,5.015,2.632],[4.98,5.015,2.632]],.019)
  support(p,6.411,5.14,1.683,.13,true,.019)
  support(p,7.76,5.14,1.683,.13,true,.019)
  head(p,5.708,5.14,1.683)
}

export function services(parent) {
  roomServices(parent)
  pipes(parent)
}
