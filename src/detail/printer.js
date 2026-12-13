import * as T from 'three'
import {box, group, mat, mesh, pipe, rod, uv} from '../kit.js'
import {disc, extrude, slab, pi, tau} from '../common/forms.js'
import {reel} from './reel.js'

const shell=mat('plastic',{color:0xe4e3dd,roughness:.36})
const graphite=mat('blackMetal',{color:0x484d52,roughness:.34})
const anodized=mat('aluminum',{color:0xa4a8ab,metalness:.57})
const jacket=mat('rubber',{color:0x323438,roughness:.59})

// XY outline, swept towards the room. The wedge at the left end carries
// the tilted display. The printer faces along the sill, towards the card.
function profile(p,m,outline,z,depth,bevel){
  const shape=new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)))
  const part=extrude(p,m,shape,0,0,z,depth,bevel,1)
  part.rotation.x=pi/2
  return part
}

// Recesses in a single plane share a mesh, including the little hex sockets.
function apertures(p,m,x,y,z,nx,ny,r,pitch,sides=6) {
  const pos=[],idx=[]
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
    const a=(i-(nx-1)/2)*pitch,b=(j-(ny-1)/2)*pitch,k=pos.length/3
    for(let t=0;t<sides;t++){
      pos.push(a+r*Math.cos(t*tau/sides),b+r*Math.sin(t*tau/sides),0)
      if(t>1)idx.push(k,k+t-1,k+t)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setIndex(idx)
  return mesh(p,m,uv(geo),x,y,z)
}

function screw(p,x,y,z,up=false) {
  const g=group(p,'Socket head',x,y,z)
  if(up)g.rotation.x=-pi/2
  rod(g,'steel',0,0,-.00035,0,0,.00065,.0031,.00265,9)
  apertures(g,'blackMetal',0,0,.0007,1,1,.00145,0)
}

function chassis(p) {
  const g=group(p,'Vented base and control panel')
  for(const x of [-.121,.108])for(const z of [-.091,.061])
    disc(g,'rubber',x,0,z,.011,.006,10)
  slab(g,graphite,-.004,.006,-.016,.269,.004,.18,.009,.0007,2)
  profile(g,shell,[[-.143,.010],[-.143,.014],[-.095,.044],[.128,.044],
    [.133,.039],[.133,.010]],-.016,.192,.002)
  const panel=group(g,'Recessed touch panel',-.119,.0309,.044)
  panel.rotation.z=Math.atan2(.030,.048)
  slab(panel,graphite,0,0,0,.049,.0025,.06,.004,.00065,2)
  box(panel,'screen',0,.0014,0,.043,.0008,.054,.00035,1)

  apertures(g,0x777974,-.044,.026,.08016,14,5,.00112,.0038)
  box(g,'black',-.002,.029,.08017,.014,.0025,.0006)
  box(g,graphite,-.002,.019,.08017,.008,.001,.0006)
  for(const x of [.014,.029]){
    rod(g,graphite,x,.026,.0797,x,.026,.081,.0052,.0046,9)
    apertures(g,'black',x,.026,.0811,1,1,.0033,0,9)
  }
  screw(g,.107,.024,.0801)
  for(const x of [-.077,.108]){
    screw(g,x,.046,.062,true)
    screw(g,x,.046,-.097,true)
  }
}

function bed(p) {
  const g=group(p,'Belt drive and heated platform',0,0,-.042)
  box(g,graphite,.014,.049,0,.228,.009,.067,.0016,1)
  for(const z of [-.023,.023]){
    box(g,'steel',.014,.056,z,.226,.008,.011,.001,1)
    box(g,'chrome',.014,.0602,z,.221,.0007,.005)
    box(g,graphite,-.042,.062,z,.069,.009,.019,.0013,1)
  }
  box(g,'rubber',.016,.055,0,.214,.003,.009)
  for(const x of [-.09,.12])disc(g,'steel',x,.051,0,.007,.008,10)
  const tray=group(g,'Spring steel sheet on magnetic bed',-.049,0,0)
  slab(tray,graphite,0,.068,0,.134,.006,.126,.011,.001,2)
  for(const x of [-.053,.053])for(const z of [-.051,.051])
    disc(tray,'steel',x,.071,z,.007,.008,8)
  slab(tray,'blackMetal',0,.0815,0,.178,.006,.178,.007,.001,2)
  slab(tray,'steel',0,.085,0,.181,.002,.181,.006,.00044,2)
  const surface=mat('steel',{color:0xbcb9ac,metalness:.48,roughness:.59})
  slab(tray,surface,0,.08655,0,.183,.0011,.183,.005,.00023,2)
  for(const z of [-.059,.059]){
    box(tray,graphite,.093,.084,z,.009,.007,.014,.001,1)
    screw(tray,.093,.0875,z,true)
  }
  box(tray,'steel',-.094,.0864,0,.009,.0011,.048,.0004,1)
  // The spring lead folds back under the travelling bed.
  pipe(g,jacket,[[.042,.079,-.011],[.07,.077,-.022],[.093,.063,-.043],
    [.103,.05,-.047],[.103,.045,-.047]],.0036,9,6)
}

function tower(p) {
  const g=group(p,'Split lift column and cantilever')
  slab(g,shell,.066,.052,.052,.050,.014,.051,.005,.0015,2)
  box(g,graphite,.066,.211,.047,.044,.310,.034,.002,1)
  for(const x of [.052,.080]){
    box(g,anodized,x,.211,.068,.015,.310,.016,.001,1)
    box(g,'aluminum',x-.006,.211,.076,.0011,.307,.0006)
  }
  disc(g,'steel',.066,.059,.070,.004,.307,9)
  for(const y of [.068,.357])disc(g,'blackMetal',.066,y,.070,.006,.008,10)
  box(g,graphite,.066,.371,.053,.049,.016,.050,.003,2)
  box(g,anodized,.066,.379,.053,.043,.0014,.044,.0006,1)
  for(const z of [.041,.065])screw(g,.066,.3797,z,true)

  // The far end of the X rail is toward the glass. Its belt returns
  // through the hollow beam below the polished linear guide.
  box(g,graphite,.032,.308,-.048,.023,.028,.211,.002,1)
  box(g,'black',.020,.311,-.048,.002,.011,.209)
  box(g,'aluminum',.030,.324,-.047,.014,.005,.21,.0008,1)
  box(g,'steel',.030,.327,-.047,.006,.001,.207)
  box(g,anodized,.044,.304,-.045,.0018,.005,.207)
  box(g,graphite,.031,.308,-.155,.028,.033,.014,.002,1)
  box(g,'blackMetal',.032,.29,-.146,.017,.018,.012,.001,1).rotation.x=.44
  box(g,graphite,.028,.281,-.14,.034,.009,.027,.0018,1)

  box(g,anodized,.051,.312,.046,.024,.044,.032,.0017,1)
  box(g,shell,.066,.312,.072,.013,.022,.013,.001,1)
  screw(g,.066,.312,.0785)
  const motor=group(g,'Belt motor and feed guide',-.006,.311,.074)
  box(motor,shell,0,0,0,.098,.056,.042,.004,2)
  box(motor,'whiteMetal',0,0,-.019,.097,.055,.011,.003,1)
  for(let i=0;i<9;i++)box(motor,0xbabbb8,-.012+i*.0057,.02805,0,.0016,.00034,.023)
  // Raised cable clip and filament ferrule on the near face.
  box(motor,shell,-.030,.040,-.012,.008,.034,.009,.0013,1).rotation.z=.65
  box(motor,shell,-.044,.053,-.012,.019,.008,.014,.002,1)
  box(motor,graphite,-.048,.051,-.012,.012,.005,.015)
  box(motor,shell,.030,.007,.023,.014,.022,.012,.002,1).rotation.z=.39
  rod(motor,graphite,.025,.017,.024,.024,.020,.024,.005,.004,9)
}

function carriage(p) {
  const g=group(p,'Parked printhead',-.009,.322,-.086)
  box(g,'steel',.038,-.008,0,.018,.034,.047,.0013,1)
  box(g,graphite,.019,-.009,0,.028,.041,.043,.002,1)
  box(g,shell,0,.008,0,.063,.055,.060,.005,2)
  box(g,graphite,-.031,-.002,0,.009,.056,.053,.004,1)
  box(g,'plastic',-.036,-.003,0,.011,.058,.056,.004,2)
  // Diagonal ribs across the two recessed side intakes.
  for(const s of [-1,1]) {
    box(g,graphite,-.004,.010,.030*s,.035,.030,.0015,.0006,1)
    box(g,shell,-.004,.010,.031*s,.049,.005,.002,.0006,1).rotation.z=-.70
    box(g,shell,-.021,-.035,s*.018,.033,.013,.013,.002,1).rotation.z=-.44
  }
  rod(g,'black',-.041,0,0,-.042,0,0,.020,.020,18)
  for(let i=0;i<8;i++){
    const a=tau*i/8
    box(g,graphite,-.0426,.012*Math.cos(a),.012*Math.sin(a),.0018,.015,.005).rotation.x=a+.39
  }
  rod(g,shell,-.042,0,0,-.0445,0,0,.008,.007,12)
  // Hot end, fin stack, silicone sock and the exposed tapered tip.
  disc(g,'steel',-.011,-.047,0,.007,.029,10)
  for(let i=0;i<4;i++)disc(g,'aluminum',-.011,-.040+.005*i,0,.011,.0022,10)
  box(g,jacket,-.011,-.051,0,.019,.015,.020,.002,1)
  disc(g,'brass',-.011,-.063,0,.0009,.005,8,.0052)
  disc(g,'plastic',-.021,.033,.012,.009,.012,10)
  disc(g,shell,-.021,.045,.012,.006,.029,10,.007)
  disc(g,graphite,-.021,.074,.012,.006,.0025,10)
  disc(g,shell,.019,.033,-.009,.008,.009,10)
  disc(g,jacket,.019,.042,-.009,.006,.012,9,.004)
}

function spindle(p) {
  const g=group(p,'Gusseted reel bracket')
  box(g,graphite,.067,.145,.021,.035,.067,.024,.002,1)
  profile(g,graphite,[[.067,.119],[.126,.138],[.189,.138],
    [.195,.16],[.067,.16]],.006,.022,.002)
  box(g,anodized,.126,.15,.017,.074,.006,.002)
  rod(g,graphite,.19,.149,-.008,.19,.149,.023,.019,.019,16)
  // Rest the top of the 22 mm reducer bore on the slightly smaller shaft.
  rod(g,'steel',.19,.1492,.022,.19,.1492,.082,.0108,.0108,16)
  rod(g,shell,.19,.149,.08,.19,.149,.087,.015,.013,18)
  screw(g,.19,.149,.087)
}

function harness(p) {
  const g=group(p,'Feed tube and printhead loom')
  // The tube and the signal lead share a keeper at the crown. They leave
  // the head through separate collets, with slack for travel down the rail.
  const tube=mat('plastic',{color:0xdad9d0,roughness:.44})
  pipe(g,tube,[[.018,.329,.098],[.010,.361,.096],[-.018,.458,.078],
    [-.040,.542,.044],[-.040,.562,.022],[-.032,.555,.003],
    [-.030,.508,-.045],[-.030,.449,-.069],[-.030,.397,-.074]],.00235,56,7)
  pipe(g,jacket,[[-.038,.342,.081],[-.038,.397,.081],[-.057,.488,.066],
    [-.055,.529,.039],[-.032,.544,.003],[.005,.518,-.054],
    [.026,.484,-.090],[.022,.441,-.098],[.010,.396,-.095],
    [.010,.374,-.095]],.00265,50,7)
  box(g,shell,-.032,.5495,.003,.012,.021,.008,.002,1).rotation.x=.32
  disc(g,graphite,-.038,.338,.081,.009,.004,11)
  disc(g,jacket,-.038,.342,.081,.006,.008,10,.004)
  // Near-tangent departure from the winding, inside both flanges.
  rod(g,0x787976,.122,.116,.081,.028,.308,.098,.00088,.00088,6)
  disc(g,graphite,-.038,.278,.081,.009,.006,10)
  rod(g,graphite,.069,.024,.079,.069,.024,.093,.009,.007,10)
  pipe(g,jacket,[[-.038,.280,.081],[-.039,.230,.087],[-.043,.133,.103],
    [-.036,.075,.11],[-.016,.039,.111],[.020,.020,.106],
    [.054,.018,.102],[.069,.024,.092]],.0053,29,8)
}

function power(p) {
  const g=group(p,'Mains lead to the floor coil')
  box(g,'black',.136,.022,.006,.01,.021,.033,.002,1)
  rod(g,jacket,.139,.022,.006,.16,.022,.006,.008,.005,10)
  for(let i=0;i<3;i++){
    const x=.146+i*.004
    rod(g,'black',x,.022,.006,x+.0016,.022,.006,.0072,.0072,8)
  }
  // The sill lip is at z=.083, the floor at y=-.96. The last point
  // mates with the free end of the black lead from the extension strip.
  pipe(g,jacket,[[.158,.022,.006],[.172,.020,.009],[.182,.011,.026],
    [.183,.005,.063],[.182,.0045,.076],[.181,.001,.088],[.18,-.011,.093],
    [.179,-.061,.094],[.165,-.181,.092],[.188,-.305,.090],
    [.184,-.447,.084],[.201,-.667,.081],[.226,-.826,.078],
    [.232,-.909,.076],[.244,-.943,.073],[.275,-.954,.07],
    [.353,-.956,.068],[.46,-.956,.078],[.518,-.9559,.088],
    [.545304,-.954833,.099461]],.0037,116,6)
}

export function printer(p,x) {
  const g=group(p,'Desktop printer and filament path',x,0,.023)
  chassis(g)
  bed(g)
  tower(g)
  carriage(g)
  spindle(g)
  reel(g,.19,.149,.063,true)
  harness(g)
  power(g)
  return g
}
