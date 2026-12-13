import {petLead} from '../detail/petLead.js'
import {ornament} from '../detail/ornament.js'
import {clips} from '../detail/clips.js'
import {festoon} from '../detail/string.js'
import {group,rod,light} from '../kit.js'
import {seeded,pi,tau} from './forms.js'
import {L} from '../layout.js'
import {convector} from '../detail/convector.js'
import {drying} from '../detail/drying.js'
import {snack} from '../detail/snack.js'
import {hardCase} from '../detail/hardCase.js'
import {sillTowels} from '../detail/sillTowels.js'
import {iron} from '../detail/iron.js'
import {pumpkin} from '../detail/pumpkin.js'
import {sillCard} from '../detail/sillCard.js'
import {printer} from '../detail/printer.js'
import {wreath} from '../detail/wreath.js'
import {reel} from '../detail/reel.js'
import {petDishes} from '../detail/petDishes.js'
import {litter} from '../detail/litter.js'
import {recyclingBins} from '../detail/recycling.js'
import {tiedSack} from '../detail/tiedSack.js'

const {sin,cos}=Math

function radiator(p,f){
  const g=convector(p,f)
  drying(g,f.high-f.low,f.h)
}

function sill(p){
  const w=L.living.window
  const g=group(p,'West sill · removable objects',-.061,w.sill,w.z1,pi/2)
  snack(g)
  hardCase(g)
  sillTowels(g)
  iron(g,1.746)
  pumpkin(g,1.971)
  sillCard(g)
  printer(g,2.515)
  wreath(g,3.071)
  reel(g,3.502,.037,-.013)
}

function petCorner(p){
  const g=group(p,'Pet feeding and litter')
  petDishes(g)
  petLead(g)
  litter(g)
}

function recycling(p){
  const g=group(p,'Recycling and waste',.334,0,.443,pi/2)
  recyclingBins(g)
  tiedSack(g)
}

function lights(parent,f){
  const g=group(parent,'Fairy lights and hanging ornament',0,0,f.z)
  const points=[],rng=seeded(30)
  for(let j=0;j<=42;j++){
    const u=j/42
    points.push([f.x0+(f.x1-f.x0)*u, f.y+.026*cos(4*tau*u)-.033*sin(pi*u)+.019*(rng()-.5),.011*rng()])
  }
  const centers=festoon(g,points)
  clips(parent,points,f.z)
  // The filament positions also drive the ray tracer. The small warm
  // pools overlap on the plaster behind the cable instead of on the ceiling.
  for(const [x,y,z] of centers){
    const bulb=light(g,x,y,z,0xffda9e,.00378*(.85+.30*rng()),.013,.436)
    bulb.userData.source.direction=[0,0,0]
  }
  for(const i of [0,10,21,32,42]){
    const [x,y,z]=points[i]
    rod(g,'white',x,y,-.017,x,y,z,.003,.003,6)
  }
  const [x,y,z]=points[37]
  ornament(g,x,y,z)
}
export function buildWindow(p,f) {
  const g=group(p,'Window wall and service corner')
  radiator(g,f.radiator)
  sill(g)
  petCorner(g)
  recycling(g)
  lights(g,f.string)
}
