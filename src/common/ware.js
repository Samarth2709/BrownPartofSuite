import {tape} from '../detail/tape.js'
import {silverware} from '../detail/silverware.js'
import {aerosol} from '../detail/aerosol.js'
import {jar} from '../detail/jar.js'
import {sauce} from '../detail/sauce.js'
import {carton} from '../detail/carton.js'
import {sinkPackets} from '../detail/sinkPackets.js'
import {trivet} from '../detail/trivet.js'
import {greenPouch} from '../detail/greenPouch.js'
import {cork} from '../detail/cork.js'
import {spray} from '../detail/spray.js'
import {glass} from '../detail/tumbler.js'
import {cup} from '../detail/porcelain.js'
import {stacked} from '../detail/stacked.js'
import {tins} from '../detail/tins.js'
import {blueBowl} from '../detail/blueBowl.js'
import {plate} from '../detail/plates.js'
import {foodBox} from '../detail/foodBox.js'
import {dryGoods} from '../detail/dryGoods.js'
import {spices} from '../detail/spices.js'
import {fridgeTop} from '../detail/fridgeTop.js'
import {cookware} from '../detail/pans.js'
import {group,pipe} from '../kit.js'
import {pi} from './forms.js'

export {plate,glass,cup,jar,carton}
export function provisions(p,f){
  const {fridgeX,fridgeW,fridgeH,wall,low,rangeX,rangeW,work}=f
  const u=group(p,'Household supplies',fridgeX,fridgeH,wall)
  fridgeTop(u)
  const shelves=group(p,'Spice and dry goods shelves',fridgeX+fridgeW/2+.06,low+.019,wall)
  spices(shelves)
  const shelf2=f.middle-low
  dryGoods(shelves,shelf2)
  const top=f.high-low
  tins(shelves,top)
  stacked(shelves,top)
  plate(shelves,.152,top,.173)
  const worktop=group(p,'Counter · powder and cleaning supplies',fridgeX+fridgeW/2+.02,work,wall)
  spray(worktop,.077,0,.409)
  aerosol(worktop,.129,.116,0,0xa6c0d2)
  cork(worktop)
  jar(worktop,.479,0,.219,.099,.253,0xdad3c5,'white',0x374c61,.57)
  sauce(worktop,.649,0,.105,.262,.045,0x2a2020,0xa09365,0x36221c)
  jar(worktop,.663,0,.287,.055,.156,0xad824d,0x4c3a8c,0x655798,-.13)
  cup(worktop,rangeX-rangeW/2-worktop.position.x-.09,0,.524,'porcelain',pi)
}

export function shelfware(p,f) {
  const x0=f.rangeX+f.rangeW/2+.034,y=f.low+.019
  const g=group(p,'Upper cookware',x0,y,f.wall+.166)
  const mid=f.middle-f.low,hi=f.high-f.low
  blueBowl(g)
  carton(g,.334,0,-.017,.106,.212,.141,0xb52c18,0xd57e25,-.06)
  greenPouch(g)
  for(let j=0;j<3;j++)plate(g,.682,j*.012,0,.114)
  plate(g,.68,.038,0,.067,'porcelain',true)
  cookware(g,mid,hi)
  // Cork triangular trivet in the shallow cubby over the microwave.
  plate(trivet(p,f),.197,0,-.033,.102)
  // The sink run faces west. Coordinates progress south in this group.
  const s=group(p,'Upper sink storage',5.84,y,.125,-pi/2)
  carton(s,.13,mid,.039,.128,.182,.102,0xaf341d,0xe1a063,.07)
  tape(s)
  jar(s,.395,mid,.039,.045,.169,'white',0x293039,0xd3d3d1)
  sinkPackets(s,mid)
  glass(s,1.086,0,.078)
  cup(s,1.16,0,-.061,'porcelain',pi)
  plate(s,1.219,0,.047,.078,'porcelain',true)
  jar(s,1.258,0,-.059,.049,.167,'black','black')
  pipe(s,'black',[[1.241,.162,-.059],[1.241,.195,-.059],[1.275,.195,-.059],[1.275,.163,-.059]],.004,7,5)
  for(const a of [1.107,1.246])foodBox(s,a,mid,0,0,.135,.188,.072,0xa7bdc2)

}
export {silverware, aerosol}
