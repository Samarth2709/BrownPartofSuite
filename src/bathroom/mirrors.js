import {reflectedCabinet} from './cabinet.js'
import {tube} from './tube.js'
import {hook} from './hook.js'
import {bathroomPower} from './outlet.js'

export function buildCabinets(p){
  for(const x of [7.46,8.22])tube(reflectedCabinet(p,x))
  bathroomPower(p,7.06,1)
  bathroomPower(p,8.62,-1)
  hook(p)
}
