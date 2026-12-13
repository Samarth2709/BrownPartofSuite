import * as T from 'three'
import {box, group, mat, pipe, rod} from '../kit.js'
import {extrude, pi, roundPlan, slab, turn} from '../common/forms.js'

const shell=mat('plastic',{color:0xf0efe8,roughness:.39})
const flex=mat('rubber',{color:0xe6e3da,roughness:.54})
const jacket=mat('rubber',{color:0x323438,roughness:.59})
const grip=mat('plastic',{color:0x242427,roughness:.4})
const well=mat('black',{color:0x17171a,roughness:.72})

// Local -Z points towards the bowl. The two halves close over a fine
// recessed seam. Punch the open receptacles through to a dark liner.
function housing(p){
  for(const z of [-.079,.079]) box(p,well,0,.0008,z,.031,.0016,.01,.0006,1)
  slab(p,flex,0,.0076,0,.047,.012,.216,.012,.002,3)
  slab(p,0xa9a7a1,0,.0139,0,.0455,.001,.2145,.011,0,3)
  const cap=roundPlan(.046,.215,.0115)
  for(const z of [-.002,.034,.07]){
    for(const s of [-1,1]){
      const blade=new T.Path(),x=s*.00635,h=s<0?.00425:.0037,y=.004-z
      blade.moveTo(x-.0013,y-h)
      blade.lineTo(x-.0013,y+h)
      blade.lineTo(x+.0013,y+h)
      blade.lineTo(x+.0013,y-h)
      blade.closePath()
      cap.holes.push(blade)
      box(p,'brass',x+s*.0005,.025,z-.004,.00055,.002,.0052)
    }
    const ground=new T.Path()
    ground.moveTo(-.0031,-z-.005)
    ground.lineTo(.0031,-z-.005)
    ground.lineTo(.0031,-z-.008)
    ground.absarc(0,-z-.008,.0031,0,-pi,true)
    ground.closePath()
    cap.holes.push(ground)
  }
  box(p,well,0,.021,.034,.022,.007,.102)
  extrude(p,shell,cap,0,.0211,0,.0138,.00045,3).name='Recessed blade and ground contacts'
  const bezel=group(p,'Rocker switch',0,.028,-.069)
  box(bezel,grip,0,.0008,0,.025,.0028,.014,.0012,1)
  const key=group(bezel,'Red rocker',0,.0022,0)
  key.rotation.z=-.128
  box(key,mat(0x922b20,{roughness:.28}),0,0,0,.021,.004,.0105,.0014,2)
  box(key,0xf3c4a4,-.006,.00202,0,.0036,.00015,.00086)
}

// Ribbed cord entries, with a wider retaining flange at the housing.
function boot(p,m,x,y,z,r){
  const profile=[[1.62,0],[1.66,.6],[1.45,.82]]
  for(let i=0;i<3;i++){
    const a=1.29-.1*i,h=.84+i*.93
    profile.push([a,h],[a,h+.29],[a+.18,h+.36],[a+.14,h+.84])
  }
  profile.push([1.04,3.78],[.93,3.78])
  return turn(p,m,x,y,z,profile.map(([a,h])=>[a*r,h*r]),8)
}

function point(p,x,y,z){
  return new T.Vector3(x,y,z).applyQuaternion(p.quaternion).add(p.position).toArray()
}

// The swept curves can dip slightly either side of a crossing. Seat the
// full cross section on the floor without flattening the underside.
function cable(g,m,points,r,steps,sides=6){
  const obj=pipe(g,m,points,r,steps,sides)
  const pos=obj.geometry.attributes.position
  for(let i=0;i<pos.count;i+=sides+1){
    let bottom=0
    for(let j=i;j<=i+sides;j++)bottom=Math.min(bottom,pos.getY(j))
    if(bottom<0)for(let j=i;j<=i+sides;j++)pos.setY(j,pos.getY(j)-bottom)
  }
  return obj
}

function supply(g,p){
  // The lower plug body belongs to petDishes. Keep the thicker lead
  // above the fountain wire until it reaches the floor beyond the return.
  boot(g,flex,.041,.242,1.11,.0045).rotation.z=-pi/2
  boot(p,flex,0,.014,-.107,.0045).rotation.x=-pi/2
  cable(g,flex,[
    [.056,.242,1.11],[.074,.241,1.114],[.1,.224,1.13],[.118,.176,1.151],
    [.128,.093,1.178],[.137,.037,1.205],[.143,.01,1.232],[.14,.0045,1.256],
    [.11,.0045,1.331],[.05,.0045,1.453],[.042,.0045,1.487],[.055,.0045,1.521],
    [.128,.0045,1.61],[.178,.005,1.672],[.192,.007,1.708],
    point(p,0,.012,-.139),point(p,0,.014,-.121)
  ],.0045,53,7).name='Ivory extension lead'
}

function printerLead(g,p){
  const plug=group(p,'Moulded plug',0,.028,-.038)
  box(plug,jacket,0,.0018,0,.029,.004,.025,.0014,1)
  box(plug,grip,0,.016,0,.025,.027,.021,.004,2)
  for(const s of [-1,1]) for(const y of [.011,.015,.019])
    box(plug,jacket,s*.0125,y,0,.0013,.0016,.013)
  boot(plug,jacket,0,.029,0,.0037)

  // The first station is the last one on the cable from the sill in
  // printer.js. The broad slack reaches the floor behind the near wheel.
  const cord=cable(g,jacket,[
    [.061461,.005167,2.019696],[.070,.0059,1.999],[.105,.005,1.976],
    [.165,.0037,1.98],[.228,.0037,2.017],[.282,.0037,2.077],[.295,.0037,2.126],
    [.275,.0037,2.151],[.219,.0037,2.127],[.145,.0037,2.112],[.088,.0037,2.139],
    [.068,.0037,2.192],[.101,.0037,2.255],[.171,.0037,2.293],[.224,.0037,2.274],
    [.233,.0037,2.21],[.191,.0096,2.139],[.132,.0121,2.092],[.092,.009,2.037],
    [.117,.0125,1.988],[.183,.009,1.945],[.248,.0037,1.904],[.307,.0037,1.917],
    [.337,.0037,1.981],[.338,.0037,2.061],[.316,.0037,2.139],[.273,.0037,2.193],
    [.295,.0037,2.245],[.349,.0037,2.239],[.398,.0037,2.197],[.455,.0037,2.159],
    [.468,.0037,2.109],[.431,.0037,2.078],[.375,.005,2.091],[.302,.013,2.126],
    [.247,.006,2.106],[.199,.0037,2.05],[.142,.005,2.018],[.098,.018,2.058],
    [.104,.010,2.148],[.143,.0037,2.219],[.185,.0037,2.207],[.181,.009,2.166],
    [.144,.020,2.104],[.13,.015,2.045],[.165,.012,1.997],[.245,.0116,1.945],
    [.276,.011,1.879],[.243,.0037,1.834],[.19,.0037,1.844],[.157,.007,1.905],
    [.12,.024,1.937],[.082,.05,1.934],[.076,.077,1.907],
    [.097,.093,1.865],[.13,.09,1.832],point(p,0,.081,-.038),point(p,0,.069,-.038)
  ],.0037,228)
  cord.name='Printer power cord · loose overlapping turns'
  // Match the six facets of the printer tube too. Its frame has rotated
  // around the tangent on the way down from the sill.
  const {position,normal}=cord.geometry.attributes
  const axis=new T.Vector3(.387019,.036047,-.921367).normalize()
  const start=cord.geometry.parameters.path.points[0]
  for(let i=0;i<=6;i++){
    const v=new T.Vector3(.291171,.94333,.159212).applyAxisAngle(axis,-i*pi/3)
    normal.setXYZ(i,v.x,v.y,v.z)
    v.multiplyScalar(.0037).add(start)
    position.setXYZ(i,v.x,v.y,v.z)
  }
}

function speakerLead(g,p){
  // A thinner dark line is visible over the rear lip of the speaker at
  // 1:20. The small end connector and its seat inside the well are inferred.
  box(p,well,0,.014,.1078,.017,.009,.0014,.0005,1)
  box(p,grip,0,.014,.116,.015,.007,.016,.0016,1)
  rod(p,jacket,0,.014,.123,0,.014,.131,.0034,.0023,8)
  const speaker=group(g,'Speaker lead at pull handle',.65,0,2.205,.83)
  box(speaker,well,.02,.633,-.134,.017,.012,.002,.0009,1)
  rod(speaker,grip,.02,.633,-.134,.02,.633,-.122,.004,.003,8)
  cable(g,jacket,[
    point(p,0,.014,.13),point(p,0,.014,.146),[.028,.009,2.006],
    [.022,.00185,2.072],[.026,.0082,2.153],[.054,.011,2.211],[.115,.008,2.232],
    [.198,.0108,2.207],[.282,.0097,2.161],[.342,.0095,2.14],[.392,.00185,2.124],
    [.423,.008,2.143],[.444,.031,2.151],[.46,.083,2.144],[.464,.152,2.128],
    [.479,.265,2.124],[.47,.346,2.109],[.482,.428,2.076],[.508,.541,2.075],
    [.523,.613,2.068],point(speaker,.024,.654,-.17),point(speaker,.022,.6639,-.155),
    point(speaker,.02,.6639,-.136),point(speaker,.02,.654,-.119),
    point(speaker,.02,.637,-.116),point(speaker,.02,.633,-.124)
  ],.00185,91).name='Thin speaker lead'
}

export function petLead(g){
  const root=group(g,'Extension strip and cords')
  const bar=group(root,'Four-way power strip',.121,0,1.854,-.55)
  housing(bar)
  supply(root,bar)
  printerLead(root,bar)
  speakerLead(root,bar)
  return root
}
