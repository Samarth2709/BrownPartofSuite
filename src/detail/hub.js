import { Path } from 'three'
import { box, group, mat, pipe, rod } from '../kit.js'
import { extrude, pi, roundPlan, slab } from '../common/forms.js'

const alloy=mat('aluminum',{color:0x85838a,roughness:.33,metalness:.62})
const rim=mat('aluminum',{color:0xc2c1bf,roughness:.26,metalness:.74})
const socket=mat('black',{color:0x0d0e11,roughness:.66})
const end=mat('plastic',{color:0x343438,roughness:.41})
const jacket=mat('rubber',{color:0x2c2b2b,roughness:.57})
const cord=mat('rubber',{color:0xe4e0d9,roughness:.53})
const ivory=mat('plastic',{color:0xf2f1ed,roughness:.29})

// The wire terminates in the small end of the tapered strain relief.
// Local +X points out along the metal shell of the connector.
function plug(p,x,y,z,yaw,finish,band=false,seated=false) {
  const g=group(p,'Cable end',x,y,z,yaw)
  rod(g,finish,-.021,0,0,-.014,0,0,band ? .00245 : .0021,.0027,8)
  box(g,finish,-.0075,0,0,.015,.006,.0108,.0017,2)
  if(band) box(g,0xdca33f,-.013,0,0,.0038,.0062,.011,.0015,1)
  if(seated) return
  slab(g,rim,.003,0,0,.0025,.0065,.0083,.00122,.00014,1).rotation.z=-pi/2
  box(g,socket,.00627,0,0,.00012,.00162,.0074)
}

function housing(g) {
  const h=group(g,'Travel hub · satin aluminium',-.165,0,.180,-.61)
  // The two long edges roll round towards the sockets. A separate insert
  // closes each end, just inside the polished cut edge of the extrusion.
  slab(h,alloy,0,.00675,0,.0135,.116,.034,.0033,.00046,3).rotation.z=-pi/2
  for(const s of [-1,1])
    slab(h,end,s*.05845,.00675,0,.0121,.0011,.0325,.0029,.0002,2).rotation.z=-pi/2

  // Punch the thin side plate so the metal tongues sit inside the openings.
  const plate=roundPlan(.114,.0079,.00085)
  for(const [x,w,d] of [[-.038,.014,.0056],[-.016,.014,.0056],
                         [.011,.009,.0032],[.035,.017,.0019]]) {
    const cut=roundPlan(w,d,Math.min(.001,d*.43)).getPoints(2)
    plate.holes.push(new Path(cut.map(v=>v.setX(v.x+x))))
    if(x<0) box(h,rim,x,.0078,.01764,.0114,.00115,.00096)
  }
  box(h,socket,0,.00675,.01708,.1136,.0076,.00028)
  extrude(h,alloy,plate,0,.00675,.01762,.00108,0,2).rotation.x=pi/2
  box(h,socket,.042,.00675,-.0172,.012,.0066,.0008,.00035,1)
  plug(h,.042,.00675,-.0175,-pi/2,ivory,false,true)

  rod(h,end,.058,.00675,.009,.068,.00675,.009,.0036,.00235,10)
  pipe(h,jacket,[[.066,.00675,.009],[.094,.0053,.0086],[.143,.0025,.008],
    [.187,.0023,.009],[.209,.0031,.011]],.00215,13,7)
  plug(h,.229,.0031,.013,-.1,end,true)
}

function cube(g) {
  const a=group(g,'White adapter · flat contacts',.15,0,-.053,-.23)
  box(a,ivory,0,.015,0,.029,.03,.03,.0036,3)
  slab(a,0xcac9c5,0,.0297,0,.0275,.0007,.0283,.003,0,2)
  slab(a,ivory,0,.0314,0,.0286,.0028,.0296,.0036,.00065,3)
  for(const s of [-1,1]) {
    box(a,0xadaeac,s*.00635,.0328,0,.002,.00032,.0068)
    box(a,rim,s*.00635,.0391,0,.0015,.0131,.00625,.00056,1)
  }
}

// Cable knots in millimetres above the maple. The short black lead holds
// three leaning turns, with each successive turn resting farther forward.
function leads(g) {
  const black=[
    [137,3,-8],[123,2.2,-31],[95,2,-52],[58,2.1,-58],[25,4,-48],
    [7,5,-29],[3,2.45,-10],[7,2,0],
    [29,7,21],[54,24,23],[65,40,5],[57,46,-22],[33,39,-41],
    [7,24,-41],[-7,8,-21],[0,1.9,8],
    [23,8,29],[47,24,31],[59,37,13],[51,43,-14],[27,36,-33],
    [1,22,-33],[-13,7,-13],[-6,1.9,16],
    [17,8,37],[41,24,40],[53,36,22],[45,39,-6],[21,34,-25],
    [-5,21,-25],[-19,8,-5],[-12,2.4,24],[10,2.3,40],[39,3,53]
  ]
  const pale=[
    [-81,3,136],[-117,2.2,143],[-158,2,132],[-188,3,104],[-184,8,68],
    [-156,18,44],[-118,29,46],[-81,33,72],[-54,28,78],[-28,19,57],
    [-23,21,29],[-15,34,-4],[1,37,-36],[15,20,-58],[6,8,-74],
    [-15,3,-78],[-43,2.25,-54],[-59,2.5,-18],[-63,8,28],[-78,18,73],
    [-111,15,106],[-147,5,119],[-160,3,116],[-159,2.6,103],
    [-112,2.1,87],[-76,3,83],[-46,6,98],[-36,13,125],[-55,17,149],
    [-86,16,137],[-96,13,108],[-82,6,65],[-42,4,4],[-9,8,-27],
    [1,13,-52],[-13,17,-70],[-32,23,-56],[-34,27,-25],[-24,29,16],
    [-41,17,51],[-76,10,90],[-98,7.8,123],[-97,7,145],[-101,6.8,162],
    [-109.4,6.75,174]
  ]
  const metres=([x,y,z])=>[x*.001,y*.001,z*.001]
  pipe(g,jacket,black.map(metres),.00185,113,6).name='Coiled rubber lead'
  plug(g,.147,.003,.009,-1.045,end)
  plug(g,.057,.003,.061,-.42,end)
  pipe(g,cord,pale.map(metres),.0019,157,6).name='Loose charging cable'
  plug(g,-.062,.003,.132,.2,ivory)
}

export function hub(g,y) {
  const p=group(g,'Tabletop hub and charging leads',0,y,0)
  housing(p)
  cube(p)
  leads(p)
  return p
}
