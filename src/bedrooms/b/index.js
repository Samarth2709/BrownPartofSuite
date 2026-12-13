// The B room transform reverses Z. The dresser faces local -Z and the desk
// faces local +Z. The scene and the offline light transport share this build.
import {group,light,mirror} from '../../kit.js'
import {trim} from './trim.js'
import {radiator} from '../radiator.js'
import {bedFrame} from './bedFrame.js'
import {sheet} from './sheet.js'
import {pillow} from './pillow.js'
import {comforter} from './comforter.js'
import {protein} from './protein.js'
import {landscape} from './landscape.js'
import {longboard} from './longboard.js'
import {shag} from './shag.js'
import {fan} from './fan.js'
import {chest} from './chest.js'
import {wallMirror} from './wallMirror.js'
import {standingMirror} from './standingMirror.js'
import {closet} from './closet.js'
import {jacket} from './jacket.js'
import {navyTowel} from './navyTowel.js'
import {tote} from './tote.js'
import {hamper} from './hamper.js'
import {looseClothes} from './looseClothes.js'
import {studyDesk} from './studyDesk.js'
import {seat} from './seat.js'
import {ultrawide} from './ultrawide.js'
import {blueLaptop} from './blueLaptop.js'
import {graphite} from './graphite.js'
import {nautilus} from './nautilus.js'
import {orbit} from './orbit.js'
import {lotion} from './lotion.js'
import {toothpaste} from './toothpaste.js'
import {stackedPowder} from './stackedPowder.js'
import {valuables} from './valuables.js'
import {detergent} from './detergent.js'
import {banana} from './banana.js'
import {combCloth} from './combCloth.js'
import {hairDryer} from './hairDryer.js'
import {footwear} from './footwear.js'
import {openPack} from './openPack.js'
import {trailPack} from './trailPack.js'
import {orangeLamp} from './orangeLamp.js'
import {smallLamp} from './smallLamp.js'
import {sidePower} from './sidePower.js'
import {deskLibrary} from './deskLibrary.js'
import {lowPouch} from './lowPouch.js'
import {mouse} from './mouse.js'
import {eyeglasses} from './eyeglasses.js'
import {deskLead} from './deskLead.js'
import {underbed} from './underbed.js'
import {trinket} from './trinket.js'
import {bin} from './bin.js'
import {windowsillBooks} from './windowsillBooks.js'
import {whiteRoll} from './whiteRoll.js'
import {slips} from './slips.js'
import {illinois} from './illinois.js'

const bed=[bedFrame,sheet,pillow,comforter,protein,landscape,trailPack,underbed]
const dressing=[chest,lotion,toothpaste,stackedPowder,valuables,detergent,banana,combCloth,hairDryer]
const windowSide=[longboard,fan,trinket,windowsillBooks,whiteRoll,illinois]
const storage=[wallMirror,footwear,openPack,standingMirror,orbit,closet,jacket,navyTowel,tote,looseClothes,hamper,bin]
const study=[studyDesk,seat,ultrawide,blueLaptop,graphite,nautilus,orangeLamp,smallLamp,sidePower,deskLibrary,lowPouch,mouse,eyeglasses,deskLead]

export function roomB(p){
  const top=.746
  radiator(p,'B').scale.y=top/.794
  slips(p).position.y=top
  trim(p)
  shag(p)
  // The chest sits against the cove. Its loose items, the cord and plug
  // share the shift, while the mirror, shoes and file stay put.
  const casework=group(p,'Dresser and contents',-.023,0,.035)
  for(const build of dressing)build(casework)
  for(const parts of [bed,windowSide,storage,study]){
    for(const build of parts)build(p)
  }
  // The laptop remains lit during the dark approach. Its small cool
  // pool belongs to the computer, independent of the ceiling circuit.
  const lcd=light(p,2.826,.913,.417,0x98b3ef,.005,.121,1.75)
  lcd.userData.source.direction=[-.47,.087,-.88]
  p.traverse(m=>{
    if(m.userData.mirror==='silver')m.userData.bedroom='B'
    if(m.name==='B graphite display')mirror(m,'computer')
    if(/^B (blue|panorama) display$/.test(m.name))m.userData.noBake=true
  })
}
