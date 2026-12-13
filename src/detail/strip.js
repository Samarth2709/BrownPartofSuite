import * as T from 'three'
import {box, group, mat, pipe} from '../kit.js'
import {extrude, pi, roundPlan, slab, turn} from '../common/forms.js'

const ivory=mat('plastic',{color:0xf2f1eb,roughness:.38})
const pvc=mat('rubber',{color:0xe2e0d9,roughness:.52})
const cord=mat('rubber',{color:0x29282b,roughness:.59})
const graphite=mat('plastic',{color:0x242328,roughness:.42})
const shadow=mat('black',{color:0x101013,roughness:.78})

// The strip runs from the cord entry (-Z) towards the red sack. Punch the
// four unoccupied sockets through the cap, with a dark insert just below.
function housing(p){
  for(const z of [-.103,.103]) box(p,'rubber',0,.0009,z,.035,.0018,.008,.0007,1)
  slab(p,pvc,0,.0077,0,.048,.0118,.254,.009,.0021,3)
  slab(p,0xaba9a3,0,.0138,0,.047,.001,.253,.0085,0,3)
  const lid=roundPlan(.0472,.2532,.0086)
  for(const z of [-.005,.03,.065,.1]){
    for(const side of [-1,1]){
      const x=side*.00635,y=.004-z,h=side<0?.0045:.00385
      const blade=new T.Path()
      blade.moveTo(x-.00142,y-h)
      blade.lineTo(x-.00142,y+h)
      blade.lineTo(x+.00142,y+h)
      blade.lineTo(x+.00142,y-h)
      blade.closePath()
      lid.holes.push(blade)
    }
    const earth=new T.Path()
    earth.moveTo(-.0032,-z-.005)
    earth.lineTo(.0032,-z-.005)
    earth.lineTo(.0032,-z-.008)
    earth.absarc(0,-z-.008,.0032,0,-pi,true)
    earth.closePath()
    lid.holes.push(earth)
  }
  extrude(p,ivory,lid,0,.021,0,.0136,.0004,3).name='Six-way strip · recessed sockets'
  box(p,shadow,0,.024,.047,.024,.0044,.139)
  // Oxblood rocker seated at a slight angle in its raised bezel.
  box(p,graphite,0,.028,-.108,.019,.003,.023,.0014,1)
  box(p,mat(0x972e24,{roughness:.29}),0,.0295,-.108,.014,.004,.018,.0015,2)
    .rotation.x=.13
  box(p,0xe4a277,0,.0324,-.114,.006,.00055,.0015).rotation.x=.13
}

// Rounded, tapered strain relief with progressively smaller flex ribs.
function boot(p,m,x,y,z,r){
  const profile=[[1.78,0],[1.8,.7],[1.65,1.2]]
  for(let i=0;i<3;i++){
    const a=1.39-i*.13,h=1.22+i*.9
    profile.push([a,h],[a,h+.26],[a+.16,h+.33],[a+.14,h+.77])
  }
  profile.push([1.08,4.05],[.94,4.05])
  return turn(p,m,x,y,z,profile.map(([q,h])=>[q*r,h*r]),9)
}

function plug(p,z,h,r){
  const q=group(p,'Moulded plug',0,.0278,z)
  box(q,cord,0,.002,0,.029,.004,.024,.0015,1)
  box(q,graphite,0,h/2+.001,0,.026,h-.002,.021,.004,2)
  for(const side of [-1,1]){
    for(const y of [h-.006,h-.009,h-.012])
      box(q,cord,side*.013,y,0,.0013,.0013,.011)
  }
  boot(q,cord,0,h-.0006,0,r)
  return end(p,0,.0278+h+3.3*r,z)
}

// Resolve fittings in the parent console frame, independent of world yaw.
function end(p,x,y,z){
  return new T.Vector3(x,y,z).applyQuaternion(p.quaternion).add(p.position).toArray()
}

function supply(g,p,f){
  boot(p,pvc,0,.014,-.126,.0042).rotation.x=-pi/2
  // Lower half of the duplex plate in architecture/services.js. The upper
  // half and its black lead belong to the floor lamp.
  const outlet=group(g,'Right-angle wall plug',4.57-f.z,.241,f.x-6)
  box(outlet,pvc,0,0,.014,.034,.03,.004,.0017,1)
  box(outlet,ivory,0,0,.027,.032,.029,.026,.006,3)
  boot(outlet,pvc,-.006,-.011,.029,.0042).rotation.z=pi-.5
  const start=end(outlet,-.0135,-.0247,.029)
  pipe(g,pvc,[start,[.61,.183,-.48],[.544,.112,-.427],[.493,.069,-.376],
    [.477,.036,-.336],[.491,.012,-.304],[.529,.0054,-.285],
    [.592,.0044,-.279],[.678,.0043,-.297],[.765,.0043,-.292],
    [.825,.005,-.259],[.864,.008,-.213],[.872,.012,-.172],
    end(p,0,.014,-.150),end(p,0,.014,-.142)],.0042,56,8).name='Ivory mains cord'
}

export function strip(g,f,port){
  const root=group(g,'Power strip and leads')
  const p=group(root,'Power strip',.741,0,-.053,-.9)
  housing(p)
  supply(root,p,f)
  const tv=plug(p,-.075,.029,.00325)
  const media=plug(p,-.04,.024,.0029)
  // Drape over the rolled maple edge before descending through the narrow
  // gap between the drum and the baseboard. Pass under the lamp switch lead.
  turn(root,cord,.18,.729,-.29,[[.0032,-.003],[.0041,0],[.0041,.001]],9)
  pipe(root,cord,[[.18,.73,-.29],[.18,.689,-.294],[.178,.576,-.325],
    [.169,.492,-.371],[.166,.441,-.415],[.165,.429,-.444],
    [.165,.429,-.457],[.165,.4275,-.471],[.166,.414,-.481],[.17,.374,-.484],
    [.193,.176,-.48],[.234,.083,-.476],[.28,.031,-.477],
    [.329,.007,-.483],[.385,.0039,-.487],[.478,.0034,-.488],
    [.581,.0034,-.481],[.681,.0034,-.474],[.73,.0034,-.446],
    [.748,.0035,-.376],[.78,.0048,-.314],[.822,.019,-.256],
    [.846,.045,-.205],[.837,.088,-.151],[.817,.106,-.117],
    [.801,.097,-.101],tv],.00325,96,7).name='TV power lead'

  // Two uneven turns of slack behind the upright. The inner turn climbs
  // over the first, then crosses the white cord on the way to the strip.
  pipe(root,cord,[port,[.669,.082,-.276],[.669,.063,-.327],
    [.641,.031,-.37],[.592,.011,-.425],[.54,.004,-.453],
    [.475,.003,-.464],[.421,.003,-.449],[.391,.003,-.41],
    [.415,.003,-.374],[.48,.003,-.355],[.537,.003,-.37],
    [.554,.003,-.411],[.523,.003,-.437],[.465,.003,-.44],
    [.418,.003,-.423],[.412,.0033,-.393],[.451,.006,-.367],
    [.5,.0105,-.353],[.548,.01,-.333],[.57,.012,-.303],
    [.596,.013,-.277],[.646,.011,-.264],[.688,.0045,-.255],
    [.727,.0046,-.224],[.75,.019,-.188],[.755,.065,-.16],
    [.763,.092,-.132],[.77,.098,-.1],[.772,.086,-.08],media],
    .0029,96,7).name='Coiled console lead'
  return root
}
