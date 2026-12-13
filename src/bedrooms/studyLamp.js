import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three'
import { box, group, mat, pipe, rod } from '../kit.js'
import { disc, sheet, tau, turn } from '../common/forms.js'

// Cross sections run from the underside to the crown. Shift their centres
// along the reach of the lamp to draw the foot up into the stem at the heel.
function shell(p,m,rings,cap) {
  const n=28, distance=[0]
  for (let i=1;i<rings.length;i++) {
    const [w,d,y]=rings[i], [a,b,h]=rings[i-1]
    distance.push(distance[i-1]+Math.hypot((w+d-a-b)/2,y-h))
  }
  const girth=Math.PI*Math.max(...rings.map(([w,d])=>w+d))
  const part=sheet(p,m,n,rings.length-1,(u,v,i,j)=>{
    const [w,d,y,z]=rings[j], a=tau*u
    const x=Math.sin(a), b=Math.cos(a)
    if (!cap) return [w*x,y,z+d*b,girth*u,distance[j]]
    // Unwrap the hood and lens from the centre out, including the flat cap.
    const r=cap==='top' ? rings.at(-1)[0]+distance.at(-1)-distance[j] : rings[0][0]+distance[j]
    return [w*x,y,z+d*b,r*x,cap==='top' ? -r*b : r*b]
  },1,1,true)
  // Fan across the last few millimetres without collapsing an entire ring
  // to a pole. The two faces have opposite winding.
  if (cap) {
    const g=part.geometry, index=Array.from(g.index.array)
    const start=cap==='top' ? (rings.length-1)*(n+1) : 0
    for (let i=1;i<n-1;i++) {
      if (cap==='top') index.push(start,start+i,start+i+1)
      else index.push(0,i+1,i)
    }
    g.setIndex(index)
  }
  return part
}

function foot(p,satin,bright) {
  const pad=disc(p,'rubber',0,0,.043,.057,.0022,28)
  pad.scale.z=.082/.057
  shell(p,satin,[
    [.054,.079,.002,.043],[.062,.089,.003,.043],[.065,.092,.005,.043],
    [.066,.093,.009,.043],[.065,.092,.014,.043],[.062,.089,.018,.042],
    [.054,.078,.022,.039],[.043,.063,.026,.031],[.034,.046,.029,.019],
    [.026,.033,.035,.009],[.019,.022,.046,.003],[.014,.014,.061,0],
    [.012,.012,.064,0],[.009,.009,.064,0]
  ]).name='Counterweighted base'
  turn(p,bright,0,.063,0,[
    [.012,0],[.0124,.001],[.0124,.003],[.0102,.006],[.0092,.012],
    [.0088,.0126],[.0068,.0126]
  ])

  const key=group(p,'Flush power key',0,.0273,.082)
  key.rotation.x=.107
  disc(key,'steel',0,-.001,0,.012,.0017,20,.011)
  disc(key,satin,0,.00065,0,.0102,.0009,20,.0098)
  const ink=mat(0x707475,{roughness:.42})
  sheet(key,ink,18,1,(u,v)=>{
    const a=.53+u*(tau-1.06), r=.0038+.00085*v
    return [r*Math.sin(a),.00161,-r*Math.cos(a)]
  },.022,.00085)
  box(key,ink,0,.0016,-.00345,.0009,.00012,.0045)
}

// One winding of the flexible metal sleeve. Use the tube's metric UVs so
// the ridges follow the bend and filter down to smooth silver at a distance.
let sleeve
function gooseneck() {
  if (sleeve) return sleeve
  const pixels=new Uint8Array(32*4)
  for (let i=0;i<32;i++) {
    const a=.44*Math.sin(tau*(i+.5)/32)
    pixels.set([128+127*Math.sin(a),128,128+127*Math.cos(a),255],4*i)
  }
  const relief=new DataTexture(pixels,32,1)
  relief.wrapS=RepeatWrapping
  relief.repeat.x=1/.00165
  relief.magFilter=LinearFilter
  relief.minFilter=LinearMipmapLinearFilter
  relief.generateMipmaps=true
  relief.needsUpdate=true
  sleeve=mat('chrome',{color:0xbcc0c4,roughness:.29,metalness:.77,normalMap:relief})
  return sleeve
}

function shade(p,satin,bright) {
  const ferrule=group(p,'Crimped socket',0,.339,.169)
  ferrule.rotation.x=1.16
  turn(ferrule,bright,0,0,0,[
    [.0069,0],[.0092,0],[.0098,.001],[.0098,.011],[.0112,.016],[.0112,.023]
  ])
  const head=group(p,'Angled lamp head',0,.36,.235)
  head.rotation.x=-.185
  // Short, convex hood with a rolled lower edge and an inset opal face.
  shell(head,satin,[
    [.035,.045,-.015,.003],[.038,.049,-.016,.003],[.041,.052,-.015,.002],
    [.043,.054,-.012,.001],[.043,.055,-.007,0],[.042,.055,.000,0],
    [.039,.052,.008,-.001],[.034,.046,.013,-.002],[.026,.037,.017,-.003],
    [.016,.025,.019,-.004],[.005,.007,.020,-.005]
  ],'top').name='Spun silver hood'
  shell(head,'steel',[
    [.034,.044,-.014,.003],[.035,.045,-.0158,.003],[.037,.048,-.0155,.003]
  ])
  const opal=mat('plastic',{color:0xd9d9d3,roughness:.48})
  shell(head,opal,[
    [.006,.008,-.015,.003],[.025,.032,-.0147,.003],
    [.034,.044,-.0145,.003],[.035,.045,-.012,.003]
  ],'bottom').name='Frosted lens · off'
}

function power(room,p) {
  const flex=mat('plastic',{color:0xbdbcb6,roughness:.56})
  rod(p,flex,0,.010,-.047,0,.010,-.064,.0045,.0026,10)
  // Leave a little slack behind the foot, curl down the near side of the
  // desk's cable bushing, then settle on the bare floor behind the rug.
  pipe(room,flex,[
    [2.632,.758,.127],[2.619,.756,.116],[2.610,.753,.094],
    [2.619,.7504,.069],[2.655,.7503,.046],[2.719,.7503,.045],
    [2.782,.7503,.063],[2.813,.7504,.066],[2.830,.752,.066],
    [2.841,.7505,.066],[2.847,.741,.066],[2.847,.718,.066],
    [2.843,.632,.069],[2.838,.371,.079],[2.83,.106,.092],
    [2.824,.044,.096],[2.810,.015,.099],[2.781,.0036,.098],
    [2.763,.0023,.093],[2.732,.0023,.086],[2.673,.0023,.095],
    [2.643,.0023,.135],[2.659,.0023,.184],[2.695,.0023,.200],
    [2.714,.00295,.202],[2.753,.008,.200],
    [2.77,.010,.200]
  ],.0021,112,6).name='Draped lamp cord'
  const plug=group(room,'Loose two-pin plug',2.769,0,.20)
  rod(plug,flex,0,.010,0,.015,.010,0,.0028,.005,8)
  box(plug,flex,.031,.01,0,.034,.02,.027,.004,2)
  for (const z of [-.00635,.00635]) box(plug,'brass',.055,.01,z,.016,.0063,.0015)
}

export function studyLamp(parent,id) {
  if (id!=='C') return
  const room=group(parent,'Silver study lamp · C')
  const p=group(room,'Gooseneck lamp',2.683,.748,.163,.96)
  const satin=mat('aluminum',{color:0xe6e6e3,roughness:.33,metalness:.38})
  const bright=mat('chrome',{roughness:.2})
  foot(p,satin,bright)
  pipe(p,gooseneck(),[
    [0,.071,0],[0,.103,-.001],[0,.153,-.003],[0,.193,.002],
    [0,.231,.016],[0,.265,.046],[0,.297,.09],[0,.324,.136],
    [0,.34,.171],[0,.343,.178]
  ],.0074,34,12).name='Wound steel neck'
  shade(p,satin,bright)
  power(room,p)
  return room
}
