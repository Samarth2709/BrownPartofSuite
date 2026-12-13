import {pail} from './pail.js'
import {bathMat} from './bathMat.js'
import {vanityPaper} from './vanityPaper.js'
import {corner} from './corner.js'
import {blueCleaner} from './blueCleaner.js'
import {reeds} from './reeds.js'
import {tissue} from './tissue.js'
import {brushes} from './brushes.js'
import {access} from './access.js'
import {buildToiletries} from './toiletries.js'
import {buildLedgeItems} from './ledge.js'
import {buildCabinets} from './mirrors.js'
import {fittings} from './fittings.js'
import {buildCurtain} from './curtain.js'
import {buildNiche} from './niche.js'
import {buildShampoo} from './shampoo.js'
import {scraps} from './scraps.js'
import {floorCap} from './floorCap.js'
import {buildStand} from './stand.js'
import {buildCaddy} from './caddy.js'
import {buildWC} from './wc.js'
import {buildDispenser} from './dispenser.js'
import {buildTaps} from './taps.js'
import {buildVanity} from './vanity.js'
import {buildShowerHead} from './showerhead.js'

export function buildBath(scene){
  buildVanity(scene)
  pail(scene)
  bathMat(scene)
  vanityPaper(scene)
  buildCabinets(scene)
  fittings(scene)
  buildTaps(scene)
  buildDispenser(scene)
  buildShowerHead(scene)
  buildWC(scene)
  corner(scene)
  blueCleaner(scene)
  reeds(scene)
  tissue(scene)
  brushes(scene)
  access(scene)
  floorCap(scene)
  scraps(scene)
  buildCaddy(scene)
  buildStand(scene)
  buildLedgeItems(scene)
  buildToiletries(scene)
  buildShampoo(scene)
  buildNiche(scene)
  buildCurtain(scene)
}
