import * as T from 'three'
import {group, mat, mesh, box, rod, pipe} from '../kit.js'
import {turn, sheet, slab, pi, tau} from '../common/forms.js'

const {sin,cos,hypot}=Math
const satin=mat('steel',{color:0xd1cfc9,roughness:.315,metalness:.8})
const polished=mat('chrome',{color:0xe1dfdb,roughness:.19,metalness:.89})
const clear=mat('glass',{color:0xc0d5db,opacity:.225,roughness:.055,metalness:.035})

// Turn [radius, height] stations with a closed fan at each pole. The
// meridian tangent keeps the reflection continuous across the UV seam.
function spun(p,m,profile,n=36){
  const pos=[],norm=[],tex=[],index=[]
  const circumference=tau*Math.max(...profile.map(([r])=>r))
  let length=0
  for(let j=0;j<profile.length;j++){
    const [r,y]=profile[j]
    const [a,b]=profile[j-1]??profile[j]
    const [c,d]=profile[j+1]??profile[j]
    const len=hypot(c-a,d-b)
    length+=hypot(r-a,y-b)
    for(let i=0;i<=n;i++){
      const angle=tau*(i%n)/n,x=sin(angle),z=cos(angle)
      pos.push(x*r,y,z*r)
      norm.push(x*(d-b)/len,(a-c)/len,z*(d-b)/len)
      tex.push(circumference*i/n,length)
      if(i===n || j===profile.length-1)continue
      const k=j*(n+1)+i,h=k+n+1
      if(r)index.push(k,k+1,h)
      if(c)index.push(h,k+1,h+1)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  geo.setIndex(index)
  return mesh(p,m,geo)
}

function bowl(p,x,z){
  const g=group(p,'Stainless feeding bowl',x,0,z)
  // The recessed bottom stands on a narrow annulus. Follow the flared
  // wall around the folded bead and down into the shallow pressed well.
  spun(g,satin,[
    [0,.0017],[.042,.0017],[.046,0],[.050,0],[.053,.0007],
    [.056,.003],[.059,.008],[.062,.017],[.0678,.0415],
    [.0702,.0422],[.071,.0438],[.0705,.0453],[.0691,.046],
    [.0674,.0456],[.0663,.0442],[.0602,.0178],[.0575,.0098],
    [.053,.0051],[.048,.0036],[.042,.0033],[0,.0033]
  ])
}

function sightGlass(p){
  // The blue window faces diagonally toward the kitchen. Sink its bezel
  // into the curved wall far enough for the outer corners to meet it.
  const g=group(p,'Water level window',0,.055,0,pi/2+.67)
  slab(g,polished,0,0,.0865,.039,.005,.065,.018,.001,3).rotation.x=pi/2
  const blue=mat('smoke',{color:0x34396a,roughness:.14,metalness:.1})
  slab(g,blue,0,0,.089,.033,.0023,.059,.015,.0007,3).rotation.x=pi/2
  for(const y of [-.013,.013])box(g,0x9da5b7,0,y,.0902,.009,.00085,.00018)
}

function spout(g){
  turn(g,polished,-.045,0,0,[
    [.016,.102],[.016,.107],[.014,.110],[.010,.111],
    [.0095,.116],[.008,.117],[.006,.117]
  ],20)
  // Half-circle bend with straight inlet and outlet legs.
  const arch=[[-.045,.113,0]]
  for(let i=0;i<=10;i++){
    const a=pi*i/10
    arch.push([-.0235-.0215*cos(a),.1575+.0215*sin(a),0])
  }
  arch.push([-.002,.151,0])
  pipe(g,polished,arch,.0065,22,10)
  turn(g,polished,-.002,0,0,[
    [.003,.152],[.004,.148],[.0065,.148],[.0072,.149],[.0072,.154],[.006,.155]
  ],12)
  rod(g,'smoke',-.002,.149,0,-.002,.151,0,.0045,.0045,12)
  sheet(g,clear,8,5,(u,v)=>{
    const r=.00185+.00135*v*v
    return [r*sin(tau*u)-.002*v*v,.104+.047*v,r*cos(tau*u)]
  },.018,.047,true).name='Water jet'
}

function fountain(p){
  const g=group(p,'Stainless drinking fountain',.295,0,1.148)
  spun(g,satin,[
    [0,.002],[.071,.002],[.075,0],[.079,0],[.083,.0015],[.086,.005],
    [.087,.010],[.087,.102],[.086,.105],[.084,.106],[.084,.109],
    [.080,.109],[.076,.100],[0,.100]
  ],40)
  spun(g,polished,[
    [.083,.1067],[.087,.1076],[.088,.1095],[.088,.112],[.086,.1145],
    [.083,.115],[.081,.114],[.079,.108],[.077,.105],[.073,.103],
    [.065,.1025],[0,.1025]
  ],40)
  for(let i=-5;i<=5;i++){
    box(g,'smoke',.047,.10255,i*.005,.013-.0002*i*i,.00035,.0023)
  }
  // Shallow pool above the slotted tray, with a raised contact line and
  // concentric ripples that die out toward the edge.
  spun(g,clear,[
    [.0796,.1098],[.0784,.1082],[.076,.1076],[.056,.1076],
    [.039,.1077],[.032,.1074],[.025,.1081],[.018,.1073],
    [.011,.1085],[.006,.1079],[.003,.1066],[0,.1066]
  ],40).name='Drinking pool and meniscus'
  sightGlass(g)
  spout(g)
}

function power(p){
  const g=group(p,'Fountain lead and wall plugs')
  const ivory=mat('plastic',{color:0xe7e4d9,roughness:.43})
  // Socket faces project 12 mm from the wall. The extension lead joins
  // the lower plug at (.035, .242, 1.11) in the adjacent assembly.
  for(const y of [.242,.288]){
    box(g,ivory,.025,y,1.11,.027,.026,.032,.004,2)
    box(g,ivory,.039,y,1.11,.005,.024,.030,.002,1)
  }
  rod(g,ivory,.041,.288,1.11,.050,.288,1.11,.0044,.003,9)
  rod(g,ivory,.210,.026,1.148,.199,.026,1.148,.005,.0036,9)
  pipe(g,ivory,[
    [.049,.288,1.11],[.061,.285,1.107],[.069,.269,1.096],
    [.067,.218,1.087],[.051,.127,1.086],[.035,.071,1.114],
    [.044,.015,1.139],[.065,.004,1.161],[.084,.0018,1.181],
    [.117,.0017,1.205],[.159,.0017,1.196],[.144,.0017,1.136],
    [.122,.0019,1.095],[.114,.004,1.074],
    [.137,.016,1.051],[.159,.027,1.081],[.171,.026,1.134],
    [.185,.026,1.147],[.201,.026,1.148]
  ],.00165,52,6)
}

export function petDishes(g){
  bowl(g,.277,1.655)
  bowl(g,.563,4.632)
  fountain(g)
  power(g)
}
