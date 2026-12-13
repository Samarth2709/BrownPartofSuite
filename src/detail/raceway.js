import { Shape } from 'three'
import { box, group, mat } from '../kit.js'
import { extrude, pi, slab } from '../common/forms.js'
import { L } from '../layout.js'

const enamel = mat('whiteMetal',{color:0xeeeae1,roughness:.69,metalness:.045})
const edge = mat('whiteMetal',{color:0xe5e1d7,roughness:.63,metalness:.05})

// Local +Y follows the run, +Z faces out of the wall. The folded base
// pinches in behind the lid, leaving a fine reveal along both sides.
function channel(p,name,x,y,z,yaw,roll,length,width,depth,joints=[]) {
  const run = group(p,name,x,y,z,yaw)
  run.rotation.z = roll
  const h = width/2, r = Math.min(.0026,depth*.19)
  const side = [
    [h-.0014,.0001],[h-.00065,.00065],[h-.00065,.0025],
    [h-.0012,.00295],[h-.0012,.00345],[h-.00035,.00375],
    [h,.0044],[h,depth-r]
  ]
  for(let j=1;j<=3;j++){
    const a = j*pi/6
    side.push([h-r+r*Math.cos(a),depth-r+r*Math.sin(a)])
  }
  // forms.extrude turns the section's downward axis out from the plaster.
  const section = new Shape()
  section.moveTo(side[0][0],-side[0][1])
  for(const [u,d] of side.slice(1))section.lineTo(u,-d)
  for(const [u,d] of side.reverse())section.lineTo(-u,-d)
  section.closePath()
  extrude(run,enamel,section,0,length/2,0,length,0,1).name = 'Folded base and rolled lid'

  // Short sheet-metal couplings wrap the lid and stop shy of the wall.
  for(const [at,span] of joints){
    box(run,edge,0,at,depth/2+.001,width+.002,span,depth+.0006,.00125,1)
      .name = 'Slip coupling'
  }
  return run
}

function junction(p,wall,x) {
  // The warmer cover at 01:02.75 has a pair of pale vertical catches.
  const g = group(p,'Junction above sectional',x,2.427,wall,pi)
  const housing = mat('whiteMetal',{color:0xb6a47e,roughness:.72,metalness:.04})
  const lid = mat('whiteMetal',{color:0xc4b28d,roughness:.66,metalness:.04})
  function stamping(m,z,w,h,d,r,b){
    const part = slab(g,m,0,0,z,w,d,h,r,b,3)
    part.rotation.x = pi/2
    return part
  }
  stamping(housing,.0212,.094,.066,.042,.005,.0012).name = 'Pressed junction box'
  stamping(0x867962,.04245,.091,.063,.0009,.004,0).name = 'Recess under cover'
  stamping(lid,.0476,.096,.068,.0096,.006,.002).name = 'Rolled cover'
  for(const sign of [-1,1]){
    box(g,edge,sign*.038,.002,.053,.0068,.033,.002,.00085,1).name = 'Cover catch'
  }
}

export function raceway(p) {
  const g = group(p,'Painted surface raceway')
  const wall = L.living.z1, tv = L.living.x1
  // Stop at the window pier and step up to a wider section at the box.
  const x=4.025, start=x+.046
  channel(g,'Window feed',.5802,2.443,wall,pi,pi/2,x-.6262,.027,.014,[[1.82,.027]])
  channel(g,'Sofa feed',start,2.436,wall,pi,pi/2,tv-start-.0002,.046,.018,
    [[.025,.029],[5.168-start,.028],[5.951-start,.035]])
  junction(g,wall,x)

  // Two separate wall faces at 01:01.75. The sofa drop disappears behind
  // the 74 mm chair rail. The TV return turns back above it and ends blind.
  channel(g,'Sofa drop',5.951,.9422,wall,pi,0,1.471,.025,.015,
    [[.019,.018],[1.457,.027]])
  channel(g,'Below rail',5.951,.0902,wall,pi,0,.7776,.025,.015,[[.009,.017]])
  channel(g,'TV corner return',tv,2.438,5.351,-pi/2,-pi/2,.0514,.029,.016)
  channel(g,'TV drop',tv,1.1456,5.365,-pi/2,0,1.2777,.022,.014,[[1.266,.024]])
  channel(g,'TV stub',tv,1.133,5.037,-pi/2,-pi/2,.339,.024,.014,
    [[.006,.011],[.326,.025]])

  // At 00:39.5 the closed end sits about 65 mm below the panel, well
  // above the landing rail. Keep the shallow section behind the red elbow.
  const ab = L.landings.ab
  channel(g,'Lower landing',ab.x0,-.080,5.342,pi/2,0,ab.y+ab.h+.0798,
    .022,.014,[[.008,.015]])
  // The upper feed meets the outside of the 158 mm bulkhead rim.
  const rim = 3.64+.158
  channel(g,'Upper stair feed',7.295,rim,wall,pi,0,L.levels.ef+L.clear-rim-.0002,
    .014,.0105,[[.011,.021]])
  return g
}
