import {roomB} from './b/index.js'
import {spiral} from './spiral.js'
import {pencil} from './pencil.js'
import {fluid} from './fluid.js'
import {foldedTee} from './foldedTee.js'
import {foldedThrow} from './foldedThrow.js'
import {pillowLead} from './pillowLead.js'
import {studyLamp} from './studyLamp.js'
import {studyLedge} from './studyLedge.js'
import {notes} from './notes.js'
import {blueBag} from './blueBag.js'
import {dresserBag} from './dresserBag.js'
import {floorLabel} from './floorLabel.js'
import {sideBundle} from './sideBundle.js'
import {succulent} from './succulent.js'
import {deskRoll} from './deskRoll.js'
import {outerwear} from './outerwear.js'
import {sweater} from './sweater.js'
import {endTable} from './endTable.js'
import {postcards} from './postcards.js'
import {books} from './books.js'
import {floorPillow} from './floorPillow.js'
import {packing} from './packing.js'
import {radiatorItems} from './radiatorItems.js'
import {sill} from './sill.js'
import {cup} from './cup.js'
import {waste} from './waste.js'
import {charger} from './charger.js'
import {cinch} from './cinch.js'
import {sleepMask} from './sleepMask.js'
import {remote} from './remote.js'
import {mug} from './mug.js'
import {duck} from './duck.js'
import {organizer} from './organizer.js'
import {fragrances} from './fragrances.js'
import {backpack} from './backpack.js'
import {laundry} from './laundry.js'
import {cap} from './cap.js'
import {towels} from './towels.js'
import {boxFan} from './boxFan.js'
import {bins} from './bins.js'
import {readingLamp} from './readingLamp.js'
import {tower} from './tower.js'
import {bags} from './bags.js'
import {radiator} from './radiator.js'
import {teddy} from './teddy.js'
import {laptop} from './laptop.js'
import {puffer} from './puffer.js'
import {hanging} from './hanging.js'
import {runners} from './runners.js'
import {peripherals} from './peripherals.js'
import {nightstand} from './nightstand.js'
import {dresser} from './dresser.js'
import {duvet} from './duvet.js'
import {chair} from './chair.js'
import {wardrobe} from './wardrobe.js'
import {pillows} from './pillows.js'
import {mattress} from './mattress.js'
import {group} from '../kit.js'
import {L} from '../layout.js'
import {bed} from './bed.js'
import {desk} from './desk.js'
import {monitor} from './monitor.js'

const objects=[bed,desk,mattress,pillows,wardrobe,chair,duvet,dresser,radiator]
const study=[monitor,peripherals,runners,hanging,bins,waste]

const personal=[nightstand,puffer,laptop,teddy,bags,tower,readingLamp,boxFan,towels,cap,laundry,backpack,fragrances,organizer,duck,mug,remote,sleepMask,cinch,charger,cup,sill,radiatorItems,packing,floorPillow,deskRoll,succulent,blueBag,pillowLead,dresserBag,sideBundle,floorLabel]

const nextDoor=[books,postcards,endTable,sweater,outerwear,studyLamp,studyLedge,notes]

// Unfilmed rooms. Each of these few accents has a per-room placement
// and can be removed independently without moving the furniture.
const inferred=[spiral,pencil,fluid,foldedTee,foldedThrow]

// Each room is parameterised once. World-space positions are resolved after
// these handed transforms, in both the renderer and the illumination builder.
export function buildBedrooms(parent){
  for(const [id,r] of Object.entries(L.rooms)){
    const east=r.window.side==='east',north=r.z0===0
    const p=group(parent,'Single · '+id,east?r.x0:r.x1,r.y,north?r.z0:r.z1)
    p.scale.set(east?1:-1,1,north?1:-1)
    if(id==='B'){roomB(p);continue}
    for(const f of objects)f(p,id)
    if(id==='D'||id==='C')for(const f of study)f(p,id)
    if(id==='C')for(const f of nextDoor)f(p,id)
    if(id==='D')for(const f of personal)f(p,id)
    if('AEF'.includes(id))for(const f of inferred)f(p,id)
  }
}
