import {galleyBack,sinkBack} from '../detail/backsplash.js'
import {plate} from '../detail/plate.js'
import {islandCase} from '../detail/island.js'
import {uppers} from '../detail/uppers.js'
import {lower} from '../detail/baseCabinet.js'
import {worktop} from '../detail/worktop.js'
import {basin} from '../detail/basin.js'
import {linedBin} from '../detail/linedBin.js'
import {dryingMat} from '../detail/dryingMat.js'
import {foodBox} from '../detail/foodBox.js'
import {tub} from '../detail/tub.js'
import {paperRoll} from '../detail/paperRoll.js'
import {can} from '../detail/can.js'
import {produce} from '../detail/produce.js'
import {foodTray} from '../detail/tray.js'
import {pitcher} from '../detail/pitcher.js'
import {dishes} from '../detail/dishes.js'
import {board} from '../detail/board.js'
import {cooker} from '../detail/cooker.js'
import {faucet} from '../detail/faucet.js'
import {group,block} from '../kit.js'
import {pi} from './forms.js'
import {provisions,shelfware,glass,cup} from './ware.js'
import {appliances} from './appliances.js'

function sinkCounter(p,f,depth) {
  const a=f.wall+depth,b=f.end
  const h=f.work,sd=f.returnDepth
  lower(p,a,b,sd,h,2,true)
  const cx=f.sinkZ,cz=.358
  const rim=worktop(p,a,b,sd,h,cx,cz)
  // Pressed single basin, return radius, sloped floor and circular drain.
  const g=group(p,'Undermount sink',cx,h,cz)
  basin(g,rim)
  faucet(g)
  dishes(g)
  cup(g,-.267,0,-.245,'porcelain',-.82)
  foodBox(g,-.414,0,-.204,0,.151,.093,.054,null)
  board(g)
  cooker(g)
  dryingMat(g)
  foodBox(g,.574,0,.024,.28,.176,.141,.079,0x737b79)
  return g
}

function island(p,f){
  const {x0,x1,z0,z1,h}=f
  const w=x1-x0,d=z1-z0
  const g=group(p,'Island · speckled white top',x0,0,z0)
  block(g,w/2,h/2,d/2,w,h,d)
  islandCase(g,w,d,h)
  for(const x of [.208,w-.203])plate(g,x,h-.164,d-.0225,0)
  const top=group(g,'Island objects',0,h,0)
  // Solve the rim against the island plane from both ends of the counter.
  foodTray(top,1.273,.206)
  pitcher(top,.605,.301)
  glass(top,.819,0,.413)
  tub(top)
  paperRoll(top)
  can(top)
  produce(top)

}

export function buildKitchen(parent,config){
  const f=config.kitchen
  const p=group(parent,'Kitchen')
  const north=group(p,'North wall · galley',0,0,f.wall)
  const a=f.fridgeX+f.fridgeW/2+.023,b=f.rangeX-f.rangeW/2,c=b+f.rangeW
  const {work,depth,low,middle,high,end}=f
  lower(north,a,b,depth,work)
  lower(north,c,6,depth,work,1)
  // Full-height solid surface backsplash. Leave wall plates in front.
  galleyBack(north,a)
  const levels=[low,middle,high]
  uppers(north,a,b,levels,.328)
  uppers(north,b,c,[1.863],.33,2.22,false)
  uppers(north,c,5.665,levels,.328,2.22,false)
  const side=group(p,'Sink return',6,0,0,-pi/2)
  const start=f.wall+.328
  uppers(side,start,.423,levels,.336)
  uppers(side,.423,1.132,[middle],.336,2.22,false)
  uppers(side,1.132,end,levels,.336,2.22,false)
  sinkBack(side,end)
  sinkCounter(side,f,depth)
  appliances(p,f)
  provisions(p,f)
  shelfware(p,f)
  linedBin(p,4.939,.887)
  island(p,config.island)
}
