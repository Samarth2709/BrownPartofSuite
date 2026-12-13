import {floorFabric} from '../detail/floorFabric.js'
import {strip} from '../detail/strip.js'
import {hub} from '../detail/hub.js'
import {cases} from '../detail/cases.js'
import {television} from '../detail/television.js'
import {petTrack} from '../detail/petTrack.js'
import {upright} from '../detail/upright.js'
import {consoleTable} from '../detail/consoleTable.js'
import {remoteControl} from '../detail/tvRemote.js'
import {floorLamp} from '../detail/floorLamp.js'
import {sacks} from '../detail/sacks.js'
import {printed} from '../detail/print.js'
import {rug} from '../detail/rug.js'
import {sectional} from '../detail/sectional.js'
import {floorCushion} from '../detail/beanbag.js'
import {throwBlanket} from '../detail/throw.js'
import {pad} from '../detail/gamepad.js'
import {group} from '../kit.js'
import {pi} from './forms.js'

function seating(parent,f){
  const p=sectional(parent,f)
  pad(p,.994,.455,-.26,pi-.17).rotateX(-.078).rotateZ(.018)
  pad(p,.925,.46,-.536,pi+.39)
  printed(p)
}

function entertainment(p,f) {
  // Local +X follows +Z in the suite, and local +Z points at the sectional.
  const g=group(p,'Screen and round console',f.x,0,f.z,-pi/2)
  const y=f.top
  consoleTable(g,f)
  television(g,f)
  cases(g,y)
  remoteControl(g,-.034,y,.367,-pi*.43)
  hub(g,y)
  pad(g,.251,y,.265,-.53)
  strip(g,f,upright(g))
  floorFabric(g)
  sacks(g)
}

export function buildLounge(parent,config){
  const p=group(parent,'Lounge')
  rug(p,config.rug)
  seating(p,config.sofa)
  throwBlanket(p)
  floorCushion(p,config.nest)
  floorLamp(p,...config.lamp)
  entertainment(p,config.console)
  petTrack(p,...config.scratch)
}
