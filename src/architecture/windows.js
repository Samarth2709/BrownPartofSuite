import {nightView} from './night.js'
import {rails} from '../detail/rails.js'
import {windowBoard} from '../detail/windowBoard.js'
import {blinds} from '../detail/blinds.js'
import {group,box} from '../kit.js'
import {L} from '../layout.js'

// Local +Z points into the room. The sill edge is measured from the face of
// plaster, so everything in the west bay can sit directly on its top surface.
function windowAssembly(parent,r) {
  const w=r.window, W=w.z1-w.z0, H=w.head-w.sill
  const p=group(parent,'Glazed bay · '+(r.id||'common'),w.x,w.sill,(w.z0+w.z1)/2,w.side==='west'?Math.PI/2:-Math.PI/2)
  windowBoard(p,r,W,H)
  rails(p,r,W,H)
  const glass=box(p,'glass',0,H/2,-.218,W-.015,H-.029,.005)
  glass.name='Sealed glazing'
  glass.userData.noBake=true
  if(r.id==='B'){glass.userData.night=true;nightView(p,W,H)}
  blinds(p,r,W,H)
}
export function windows(parent) {
  const p=group(parent,'Fenestration')
  for(const room of [L.living,...Object.values(L.rooms)])windowAssembly(p,room)
}
