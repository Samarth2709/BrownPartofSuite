import {booklet} from './storage/booklet.js'
import {canvasBag} from './storage/canvas.js'
import {landingCase} from './storage/landingCase.js'
import {toiletBag} from './storage/toiletBag.js'
import {pouch} from './storage/pouch.js'
import {redBag} from './storage/redBag.js'
import {electronics} from './storage/electronics.js'
import {parcel} from './storage/parcel.js'
import {group} from './kit.js'
import {redQuilt} from './storage/redQuilt.js'
import {runner} from './storage/runner.js'
import {luggage} from './storage/luggage.js'
import {cartons} from './storage/cartons.js'
import {basket} from './storage/basket.js'
import {duffel} from './storage/duffel.js'
import {coat} from './storage/coat.js'
import {basketball} from './storage/basketball.js'
import {landingBag} from './storage/landingBag.js'
import {cubbies} from './storage/cubbies.js'
import {linen} from './storage/linen.js'
import {buildLooseFootwear} from './detail/looseFootwear.js'
import {entryMat} from './detail/entryMat.js'
import {utilityBag} from './detail/utilityBag.js'
import {buildFoil} from './detail/foil.js'
import {buildOttoman} from './detail/ottoman.js'
import {utility} from './detail/closet.js'
import {flipFlops} from './detail/sandals.js'
import {buildBedrooms} from './bedrooms/index.js'
import {buildFootwear} from './detail/shoes.js'
import {buildBath} from './bathroom/index.js'
import {buildCourtyard} from './courtyard.js'
import {buildLandingBin} from './detail/landingBin.js'
import {buildVacuum} from './detail/vacuum.js'
import {buildShoeRack} from './detail/shoeRack.js'
import {buildCommon} from './common/index.js'
export function buildContents(scene){
  buildCommon(scene)
  buildBath(scene)
  buildVacuum(scene)
  buildLandingBin(scene)
  buildShoeRack(scene)
  buildFootwear(scene)
  buildLooseFootwear(scene)
  entryMat(scene)
  utility(scene)
  buildOttoman(scene)
  utilityBag(scene)
  buildFoil(scene).position.y+=.428
  flipFlops(scene)
  buildBedrooms(scene)
  runner(scene)
  // Local +X across the shelf toward the right wall, −Z along the
  // cupboard toward the low ceiling. No nonuniform room transforms.
  const closet=group(scene,'Upper storage · east view',7.12,0,-4.89,-Math.PI/2)
  cubbies(closet)
  toiletBag(closet)
  pouch(closet)
  redBag(closet)
  electronics(closet)
  parcel(closet)
  duffel(closet)
  basket(closet)
  cartons(closet)
  luggage(closet)
  redQuilt(closet)
  coat(closet)
  landingBag(scene)
  booklet(scene)
  canvasBag(scene)
  landingCase(scene)
  basketball(scene)
  linen(scene)
  if(typeof document!=='undefined')return buildCourtyard(scene)
}
