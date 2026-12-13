import * as T from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { block, box, group, mat, pipe } from '../kit.js'
import { sheet, tau } from '../common/forms.js'

const { sin, cos, abs, hypot, exp } = Math
const bell = t => exp(-t*t)

// The short end facing the room is +Z. Keep samples on the tangencies so
// the radius of a moulded corner is independent of the length of its sides.
function perimeter(across, along, corner) {
  const path=[]
  let length=0
  for(let k=0;k<4;k++) {
    const sx=k<2?1:-1, sz=k===0||k===3?1:-1
    const n=k%2?along:across
    for(let i=0;i<n+corner;i++) {
      const t=2*Math.min(1,i/n)-1
      const a=(k+Math.max(0,i-n)/corner)*tau/4
      path.push([k%2?sx:sx*t,k%2?sz*t:sz,sin(a),cos(a),length])
      length+=i<n?(k%2 ? .466 : .236)/n:.026*tau/(4*corner)
    }
  }
  path.push([...path[0].slice(0,4),length])
  return path
}

function moulding(p,blue) {
  const plastic=mat('plastic',{color:blue?0x1c398d:0x007b4b,roughness:blue ? .43 : .39})
  const path=perimeter(1,1,5), n=path.length-1
  // Height, half extents, plan radius and normal inclination. The green
  // bin has a distinct step underneath its deep stacking collar.
  const h=blue ? .698 : .644, w=blue ? .136 : .132, d=blue ? .251 : .247
  const rows=[
    [0,.110,.216,.021,-85],[.001,.114,.220,.023,-44],
    [.005,.117,.223,.025,-18],[.012,.118,.224,.026,-2],
    [h-.004,w,d,.026,-1.4],[h,w+.001,d+.001,.026,-46],
    [h+.0015,.138,.253,.024,-48],[h+.004,.139,.254,.023,-2],
    [.752,.139,.254,.023,0],[.755,.140,.255,.024,-46],
    [.757,.144,.259,.026,-47],[.760,.145,.260,.027,0],
    [.769,.145,.260,.027,0],[.773,.143,.258,.025,53],
    [.774,.140,.255,.022,90],[.774,.134,.249,.021,90],
    [.771,.131,.246,.020,163],[.698,.130,.245,.020,179]
  ]
  let rise=0
  const surface=sheet(p,plastic,n,rows.length-1,(u,v,i,j)=>{
    const [x,z,nx,nz,s]=path[i], [y,a,b,r]=rows[j]
    if(!i&&j) rise+=hypot(y-rows[j-1][0],a-rows[j-1][1])
    return [x*(a-r)+nx*r,y,z*(b-r)+nz*r,s,rise]
  },1,1,true)
  surface.name='Tapered shell, rounded heel and rolled rim'
  // Very long flat panels would otherwise pull the bevel normals flat.
  const normal=surface.geometry.attributes.normal
  rows.forEach((row,j)=>{
    const angle=row[4]*tau/360
    path.forEach(([, ,nx,nz],i)=>normal.setXYZ(j*(n+1)+i,
      nx*cos(angle),sin(angle),nz*cos(angle)))
  })
}

function liner(p,blue) {
  const film=mat('vinyl',{color:0x222123,roughness:.34,metalness:0,side:T.DoubleSide})
  const path=perimeter(12,20,3)
  const phase=blue?2.1:-.6
  // Trace one continuous sheet up from the turned-under edge and back
  // down into the opening. The two cuffs bunch at different corners.
  const rows=[
    // height, half-width, radius, share of hem sag, ripple amplitude
    [.737,.1385,.0215,1,.0005],[.731,.142,.024,1,.0014],
    [.730,.146,.028,1,.0019],[.734,.148,.030,1,.0018],
    [.740,.145,.027,.88,.0022],[.745,.147,.029,.65,.0022],
    [.750,.146,.028,.42,.0016],[.758,.148,.030,.16,.0011],
    [.769,.148,.030,0,.0011],[.775,.146,.028,0,.0010],
    [.779,.140,.023,0,.0010],[.779,.133,.020,0,.0017],
    [.775,.127,.019,0,.0022],[.763,.124,.022,0,.0035],
    [.748,.120,.025,0,.0054],[.732,.118,.027,0,.0056],
    [.712,.119,.029,0,.0060],[.672,.114,.032,0,.0068],
    [.612,.106,.035,0,.0060]
  ]
  const cuff=sheet(p,film,path.length-1,rows.length-1,(u,v,i,j)=>{
    const [x,z,nx,nz,s]=path[i], [h,w,r,hang,amp]=rows[j]
    const a=tau*u, edge=sin(3*a+phase), end=Math.max(0,nz)
    const sag=.008*edge+.004*cos(6*a-phase)+.002*sin(13*a+phase)
      +end*(blue?-.008*bell((x-.46)/.56):.009*bell((x-.35)/.57))
    const slack=.5+.5*abs(sin(4*a+phase))
    const fold=.67*sin(11*a+phase+5*v)+.48*cos(19*a-7*v+phase)
      +.38*sin(29*a+12*v+edge)+.32*sin(7*a+27*v-phase)
    const radius=r+amp*slack*fold
    const px=x*(w-r)+nx*radius
    let pz=z*(w+.115-r)+nz*radius
    const y=h+hang*.016*Math.tanh(sag/.016)+.0014*sin(8*a+phase+4*v)+.0011*cos(21*a-5*v)
    // Film stretched across the recessed end grips forms a small ledge
    // inside each lip, particularly visible at the back of the blue bin.
    if(j>=12) {
      const grip=blue&&nz<0 ? .054 : .026
      pz-=nz*grip*bell((j-14.6)/1.18)*bell((px/.098)**2)
    }
    return [px,y,pz,s,j<12 ? .006*j : .072+.779-h]
  },1,1,true)
  cuff.name='Gathered liner over the lip and end grips'
  box(p,film,0,.614,0,.241,.018,.468,.007,1)
}

// Work at centimetre scale for the position weld, keeping the two sides
// of a millimetre-thick rolled edge distinct.
function crease(obj) {
  const g=obj.geometry
  obj.geometry=toCreasedNormals(g.scale(100,100,100),1.30).scale(.01,.01,.01)
  return obj
}

// Paper compressed into the opening. Pinch two diagonal creases across
// the crown and shear the squeezed ends away from one another.
function wad(p,color,x,y,z,rx,ry,rz,phase,n=14,k=7) {
  const paper=mat('paper',{color})
  const obj=sheet(p,paper,n,k,(u,v)=>{
    const a=tau*u, b=tau*(v-.5)/2, t=sin(b), r=.004+.996*cos(b)
    const angle=a+.36*t+.091*sin(4*a+phase+2*b)
    const dx=r*sin(angle), dz=r*cos(angle)
    const fold=.12*sin(5*a+phase+3*b)+.086*sin(3*a-5*b)+.068*cos(7*a+6*b+phase)
    const pinch=bell((dx+.47*dz+.28*sin(phase))/.16)
    const wrinkle=.125*sin(9*dx+phase+5*dz)+.085*cos(14*dz-phase-4*dx)
    return [rx*(dx*(1+fold)+.13*t*cos(phase)),ry*(t*(1-.27*pinch+wrinkle)+dx*.19),
      rz*(dz*(1+fold)+.17*t*sin(phase))]
  },(rx+rz)*Math.PI,ry*Math.PI,true)
  obj.position.set(x,y,z)
  obj.name='Compressed paper'
  return crease(obj)
}

function greenContents(p) {
  const g=group(p,'Folded white paper and loop')
  wad(g,0xc5bdae,0,.669,-.028,.083,.065,.154,2.2,16,9)
  wad(g,0xeeeae1,-.019,.712,.135,.069,.067,.065,5.3)
  // The larger sheet lies across the bin. A sharper fold at the back
  // stands proud of the rim on the window side.
  function paper(rows,n,phase) {
    const stock=mat('paper',{color:0xf4f1e9,side:T.DoubleSide})
    const leaf=sheet(g,stock,n,rows.length-1,(u,v,i,j)=>{
      const [x0,y0,z0,x1,y1,z1]=rows[j]
      const ridge=abs(u-.37+.21*v)
      const wave=.0025*sin(21*u+phase+5*v)+.0015*sin(37*u-13*v)
      const buckle=.011*bell(ridge/.095)+.0045*cos(9*u-11*v+phase)
      return [x0+(x1-x0)*u+.003*cos(12*v+3*u),
        y0+(y1-y0)*u+wave-buckle,z0+(z1-z0)*u+.54*wave+.57*buckle]
    },.18,.32)
    crease(leaf).name='Bent paper with a pressed fold'
  }
  paper([
    [-.074,.647,.121, .068,.643,.127],
    [-.092,.725,.100, .078,.731,.123],
    [-.093,.753,.086, .086,.765,.091],
    [-.083,.769,.064, .092,.793,.053],
    [-.086,.778,.016, .075,.801,.002],
    [-.094,.759,-.022, .087,.797,-.031],
    [-.082,.763,-.061, .083,.810,-.070],
    [-.084,.746,-.091, .071,.807,-.087],
    [-.071,.666,-.133, .058,.693,-.137]
  ],14,.3)
  paper([
    [-.094,.708,.106, .011,.727,.101],
    [-.101,.773,.084, .019,.786,.073],
    [-.100,.792,.049, .011,.797,.055],
    [-.111,.799,.017, .023,.807,.006],
    [-.105,.803,-.016, .011,.825,-.027],
    [-.107,.810,-.056, .003,.843,-.054],
    [-.100,.811,-.092, .008,.861,-.089],
    [-.102,.821,-.111, .013,.866,-.125]
  ],12,2)
  pipe(g,'paper',[[.002,.748,.120],[.027,.770,.137],[.061,.784,.129],
    [.084,.790,.113],[.093,.771,.110],[.087,.750,.117],[.059,.737,.105]],
    .0025,14,5).name='Twisted paper handle'
}

function blueContents(p) {
  const g=group(p,'Partly filled blue bin')
  wad(g,0x746e65,.005,.650,-.075,.083,.057,.107,2.9,16,9)
  wad(g,0xd4ccc0,-.003,.648,.095,.091,.052,.091,1.7,16,8)
  wad(g,0xf3eee3,.007,.707,.117,.051,.064,.068,3.4)
  wad(g,0xe6e5df,.033,.713,.015,.051,.050,.068,4.9)

  // Broken blocks of colour on crushed packaging, with the paper showing
  // between them. No text or texture copied from the room.
  const rx=.041, ry=.052, rz=.080
  const packet=wad(g,0xffffff,-.055,.713,.021,rx,ry,rz,1.5,18,10)
  packet.name='Crumpled wrapper'
  packet.rotation.y=-.21
  packet.material=mat('paper',{color:0xffffff,vertexColors:true})
  const colors=[], uv=packet.geometry.attributes.uv
  for(let i=0;i<uv.count;i+=3) {
    const a=tau*(uv.getX(i)+uv.getX(i+1)+uv.getX(i+2))/(3*(rx+rz)*Math.PI)
    const t=10*(uv.getY(i)+uv.getY(i+1)+uv.getY(i+2))/(3*ry*Math.PI)+.55*sin(3*a)
    let color=0xf3f0e3
    if(cos(a)>.43&&t<6.6) color=0x963752
    else if(cos(a)<-.36&&t<8.1) color=0x31855d
    else if(sin(a)<-.26&&t<7.4) color=0x519eae
    else if(sin(a)>.54&&t>7&&t<9.2) color=0xdacd53
    const tint=new T.Color(color)
    for(let k=0;k<3;k++) tint.toArray(colors,colors.length)
  }
  packet.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))

  // The little cup is on its side with its mouth crushed into an oval.
  const cup=group(g,'Dented paper cup',.071,.717,.125,.28)
  cup.rotation.x=1.04
  const profile=[
    [.0002,-.055],[.027,-.055],[.028,-.049],[.033,.002],
    [.036,.048],[.038,.050],[.038,.053],[.036,.054],
    [.034,.052],[.033,.039],[.026,-.049],[.0002,-.049]
  ]
  const shell=sheet(cup,'paper',16,profile.length-1,(u,v,i,j)=>{
    const [r,y]=profile[j],a=tau*u
    const dent=1-.35*bell((sin(a+.45)-.95)/.25)*(.55+7*y)
    return [.82*r*dent*sin(a),y+.055*r*cos(3*a),1.09*r*dent*cos(a)]
  },.21,.23,true)
  crease(shell).name='Rolled lip and hollow cup'
}

export function recyclingBins(g) {
  for(const s of [-1,1]) {
    const blue=s>0
    const bin=group(g,blue?'Blue bin':'Green bin',s*.153,0,0)
    block(bin,0,.391,0,.284,.779,.52)
    moulding(bin,blue)
    liner(bin,blue)
    if(blue) blueContents(bin)
    else greenContents(bin)
  }
}
