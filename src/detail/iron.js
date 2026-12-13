import * as T from 'three'
import {group, mat, mesh, box, rod, pipe} from '../kit.js'
import {sheet, signed, slab, turn, tau, pi} from '../common/forms.js'

const {sin, cos} = Math
const pearl = mat('plastic',{color:0xcccfd1,metalness:.32,roughness:.26})
const grip = mat('rubber',{color:0x46484e,roughness:.55})
const tank = mat('smoke',{color:0x55565d,metalness:.13,roughness:.21})
const inox = mat('steel',{color:0xd2d5d6,roughness:.27})
const cable = mat('plastic',{color:0xe1ded9,roughness:.55})

// Closed horizontal sections specified by elevation, half width and the two
// depths. Narrower sections at the ends form the rolled shoulders of a moulding.
function loft(p,m,rows,power=.78,n=20) {
  const part=sheet(p,m,n,rows.length-1,(u,v,i,j)=>{
    const [y,w,back,front]=rows[j]
    const a=tau*u
    return [w*signed(sin(a),power),y,(front+back+(front-back)*signed(cos(a),power))/2,
      u*4*w,y]
  },1,1,true)
  // Keep the two flat caps independent of the rounded side normals.
  const geo=part.geometry, {position,normal,uv}=geo.attributes
  const pos=Array.from(position.array),norm=Array.from(normal.array)
  const tex=Array.from(uv.array),idx=Array.from(geo.index.array)
  for(const j of [0,rows.length-1]){
    const start=pos.length/3,dir=j?1:-1
    for(let i=0;i<n;i++){
      const k=j*(n+1)+i,x=position.getX(k),z=position.getZ(k)
      pos.push(x,position.getY(k),z)
      norm.push(0,dir,0)
      tex.push(x,-dir*z)
      if(i>1){
        if(j)idx.push(start,start+i-1,start+i)
        else idx.push(start,start+i,start+i-1)
      }
    }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  geo.setIndex(idx)
}

// The pressing face is planar, including the lands between the steam ports.
// Each punched rim runs down into a common dark chamber behind the steel.
function face(g,edge) {
  const holes=[],pos=[],uv=[],idx=[]
  function port(x,y,r=.00255) {
    const ring=[],start=pos.length/3
    for(let i=0;i<8;i++){
      const a=tau*(i+.5)/8,dx=r*cos(a),dy=r*sin(a)
      ring.push(new T.Vector2(x+dx,y+dy))
      pos.push(x+dx,y+dy,-.068,x+.61*dx,y+.61*dy,-.06625)
      uv.push(x+dx,y+dy,x+.61*dx,y+.61*dy)
      const l=start+2*i,h=start+2*((i+1)%8)
      idx.push(l,l+1,h,h,l+1,h+1)
    }
    holes.push(ring)
  }
  for(const sign of [-1,1]){
    for(const [x,y] of [[.049,.052],[.055,.073],[.057,.094],[.057,.115],
      [.056,.136],[.054,.157],[.051,.178],[.047,.199],[.042,.22],[.035,.24],
      [.028,.258],[.021,.274],[.014,.287],[.007,.298]]) port(sign*x,y)
    for(const [x,y] of [[.042,.085],[.043,.106],[.042,.127],[.039,.148],
      [.035,.169],[.029,.19],[.021,.21],[.012,.229]]) port(sign*x,y,.00215)
  }
  for(const y of [.252,.267,.282])port(0,y,.00215)
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geom.setIndex(idx)
  geom.computeVertexNormals()
  mesh(g,inox,geom)
  const plate=new T.Shape(edge)
  const recess=new T.ShapeGeometry(plate)
  mesh(g,'black',recess.rotateY(pi),0,0,-.0663)
  plate.holes=holes.map(loop=>new T.Path(loop))
  mesh(g,inox,new T.ShapeGeometry(plate).rotateY(pi),0,0,-.068)
}

function sole(g) {
  // Heel, gently bellied sides, a continuous narrowing ogive and a radiused toe.
  const flank=[[.042,.022],[.051,.023],[.057,.026],[.061,.031],[.064,.04],
    [.067,.058],[.069,.081],[.0695,.105],[.069,.127],[.067,.151],[.064,.173],
    [.06,.194],[.055,.214],[.049,.233],[.042,.251],[.034,.268],[.025,.285],
    [.016,.3],[.008,.312],[.004,.316]]
  const outline=[...flank,[0,.317],...flank.slice().reverse().map(([x,y])=>[-x,y])]
  const ring=(width,low,high)=>outline.map(([x,y])=>
    new T.Vector2(x*width/.0695,low+(y-.022)*(high-low)/.295))
  // The steel return is followed by a fine thermal break and the bright
  // skirt. The latter gets deeper at the heel and stops short of the toe.
  function band(m,rows) {
    const rings=rows.map(([,w,lo,hi])=>ring(w,lo,hi))
    sheet(g,m,outline.length,rows.length-1,(u,v,i,j)=>{
      const {x,y}=rings[j][i%outline.length]
      return [x,y,rows[j][0],u*.74,rows[j][0]]
    },1,1,true)
    return rings.at(-1)
  }
  face(g,ring(.0695,.022,.317))
  band(inox,[[-.068,.0695,.022,.317],[-.0676,.0706,.021,.318],
    [-.0664,.071,.0205,.3185],[-.063,.071,.0205,.3185],[-.062,.07,.021,.318]])
  band('blackMetal',[[-.062,.07,.021,.318],[-.061,.069,.022,.317],[-.0585,.069,.022,.317]])
  const front=band(pearl,[[-.0585,.069,.022,.317],[-.058,.0705,.021,.3175],
    [-.056,.071,.02,.317],[-.052,.071,.02,.315],[-.039,.068,.021,.302],
    [-.034,.066,.023,.293],[-.032,.0635,.025,.289],[-.031,.059,.028,.285]])
  mesh(g,pearl,new T.ShapeGeometry(new T.Shape(front)),0,0,-.031)
}

function housing(g) {
  // The smoked reservoir swells out behind the grip, leaving a full hand
  // opening between its crown and the inside of the rubber-covered handle.
  loft(g,tank,[
    [.029,.036,-.042,-.019],[.035,.051,-.044,-.006],[.048,.059,-.044,.001],
    [.082,.063,-.044,.006],[.119,.063,-.044,.008],[.16,.059,-.044,.008],
    [.194,.053,-.044,.01],[.218,.046,-.044,.012],[.24,.037,-.044,.012],
    [.26,.026,-.044,.002],[.275,.014,-.044,-.017],[.28,.006,-.044,-.033]
  ],.7,24)
  loft(g,pearl,[
    [.023,.022,.004,.067],[.035,.029,-.007,.073],[.047,.032,-.008,.076],
    [.058,.031,.003,.078],[.064,.027,.024,.079],[.073,.023,.039,.08],
    [.089,.021,.044,.081],[.129,.0195,.046,.082],[.173,.021,.045,.083],
    [.191,.024,.04,.082],[.203,.027,.028,.079],[.214,.031,.003,.074],
    [.225,.034,-.026,.066],[.24,.032,-.042,.052],[.258,.027,-.044,.032],
    [.275,.021,-.047,.011],[.289,.015,-.05,-.009],[.299,.009,-.053,-.026],
    [.304,.004,-.055,-.042],[.305,.002,-.055,-.052]
  ],.81)
  loft(g,grip,[
    [.038,.014,.057,.068],[.045,.022,.054,.075],[.057,.025,.052,.08],
    [.075,.023,.051,.082],[.095,.0205,.052,.083],[.132,.0195,.054,.084],
    [.171,.0215,.052,.085],[.19,.024,.049,.084],[.204,.026,.044,.081],
    [.218,.029,.034,.074],[.233,.029,.022,.062],[.247,.027,.01,.049],
    [.261,.021,.001,.031],[.27,.014,-.003,.013],[.274,.007,-.009,.001]
  ],.85,16)
}

function controls(g) {
  // Temperature dial inside the opening. Its edge stands proud of the
  // reservoir, with a polished rim and short radial graduation marks.
  const dial=group(g,'Thermostat',0,.13,.005)
  dial.rotation.x=pi/2
  turn(dial,grip,0,0,0,[[.024,0],[.027,.003],[.027,.01],[.025,.012],[.0003,.012]],24)
  turn(dial,'chrome',0,0,0,[[.0268,.004],[.0274,.005],[.0274,.007],[.0268,.008]],24)
  for(let i=-3;i<=3;i++){
    const a=i*.61
    box(dial,pearl,.021*sin(a),.0122,.021*cos(a),.0012,.00055,i===0?.006:.003).rotation.y=a
  }

  const keys=group(g,'Steam and spray controls',0,.213,.076)
  keys.rotation.x=-.54
  const warm=mat('plastic',{color:0x927060,roughness:.3,metalness:.28})
  for(const s of [-1,1]){
    box(keys,'black',s*.01,.001,-.002,.019,.026,.012,.005,2)
    box(keys,s===1?warm:pearl,s*.01,.002,.003,.016,.021,.01,.004,2)
  }
  const slider=group(g,'Steam selector',0,.18,.084)
  slider.rotation.x=-.07
  box(slider,'steel',0,0,0,.021,.029,.004,.0017,2)
  box(slider,'black',0,0,.002,.009,.024,.002,.0008,1)
  box(slider,grip,0,-.004,.004,.016,.009,.006,.002,2)
  const nozzle=group(g,'Spray nozzle',0,.286,-.006)
  nozzle.rotation.x=-1.01
  rod(nozzle,'chrome',0,0,-.006,0,0,.003,.008,.0065,14)
  rod(nozzle,'black',0,0,.0029,0,0,.0034,.0024,.0024,10)
}

function heel(g) {
  // The smaller footprint below the flare clears the red board beside it.
  slab(g,grip,0,.002,.005,.062,.004,.124,.018,.001,3)
  loft(g,pearl,[
    [.003,.03,-.057,.067],[.005,.032,-.06,.07],[.01,.033,-.061,.072],
    [.022,.034,-.061,.076],[.026,.039,-.061,.078],[.032,.051,-.059,.079],
    [.038,.056,-.055,.079],[.043,.056,-.051,.077],[.049,.051,-.044,.07],
    [.053,.043,-.037,.059],[.055,.034,-.03,.043],[.056,.018,-.024,.034]
  ],.63)
  box(g,grip,.032,.016,.039,.019,.009,.004,.0018,2).rotation.y=1.4
}

function cord(g,base) {
  // The strain relief turns with the heel. The coils lie flat on the board.
  rod(base,grip,-.025,.031,.046,-.044,.036,.046,.011,.008,10)
  rod(base,cable,-.042,.0355,.046,-.059,.04,.046,.007,.0048,10)
  const start=new T.Vector3(-.057,.039,.046).applyQuaternion(base.quaternion)
  const path=[start,[-.057,.042,.058],[-.065,.043,.048]]
  for(let i=0;i<=17;i++){
    const t=i/10,a=tau*t
    const lift=.0023*Math.max(0,-sin(a)) // raised stripe along the near edge
    path.push([-.1+.032*cos(a)-.002*t,.042-.0084*t+lift,.033-.023*sin(a)-.002*t])
  }
  path.push([-.103,.0276,.057],[-.094,.028,.069],[-.08,.03,.075])
  pipe(g,cable,path,.0034,56,6)
  box(g,cable,-.067,.03051,.075,.031,.013,.02,.004,2)
  for(const z of [.06865,.08135])box(g,inox,-.044,.0305,z,.016,.0063,.0015,.0005,1)
}

export function iron(p,x) {
  const g=group(p,'Steam iron on heel',x,0,0)
  const base=group(g,'Heel rest',.03,0,.012,.29)
  heel(base)
  cord(group(g,'Coiled cord',base.position.x,0,base.position.z),base)
  const body=group(base,'Steam iron body')
  body.rotation.x=.234
  sole(body)
  housing(body)
  controls(body)
  return g
}
