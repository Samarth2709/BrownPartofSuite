import * as T from 'three'
import { block, group, mat, mesh, uv } from '../kit.js'
import { pi, sheet, tau, turn } from '../common/forms.js'

const { sin, cos, hypot, exp } = Math
const angles = n => Array.from({length:n+1}, (_,i) => tau*i/n)
const bell = x => exp(-x*x)

// Distance over the folds and roundovers for metre-scale texture coordinates.
function profileLengths(rows) {
  const lengths=[0]
  for(let i=1;i<rows.length;i++){
    const [x,y]=rows[i], [u,v]=rows[i-1]
    lengths.push(lengths[i-1]+hypot(x-u,y-v))
  }
  return lengths
}

// Use the same outline as the side, including the extra samples at the seam.
// A separate fan keeps the grain straight and the support surface dead flat.
function face(p,m,r,y,arc,up=false) {
  const pos=[0,y,0], index=[]
  const n=arc.length-1
  for(let i=0;i<n;i++){
    pos.push(r*sin(arc[i]),y,r*cos(arc[i]))
    const a=i+1, b=(i+1)%n+1
    if(up) index.push(0,a,b)
    else index.push(0,b,a)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setIndex(index)
  return mesh(p,m,uv(geo))
}

function maple(p,r,y) {
  const arc=angles(112).map(a=>a-pi)
  const finish=mat('maple',{color:0xeec386,roughness:.34})
  const edge=mat('maple',{color:0xeec386,roughness:.29,vertexColors:true})
  // Inset, drop from the face, vertical normal and relative edge tone.
  // The narrow roundovers have their own normals so the long vertical
  // band between them doesn't flatten the highlights.
  const rows=[
    [.0025,.021,-1,.72], [.00125,.02066,-.866,.75],
    [.00034,.01975,-.5,.78], [0,.0185,0,.81],
    [0,.0032,0,.85], [.00024,.00198,.383,.89],
    [.00094,.00094,.707,.94], [.00198,.00024,.924,.98],
    [.0032,0,1,1]
  ]
  face(p,finish,r-rows[0][0],y-.021,arc).name='Maple underside'
  face(p,finish,r-rows.at(-1)[0],y,arc,true).name='Satin maple face'
  const depth=profileLengths(rows), colors=[], normals=[]
  const band=sheet(p,edge,arc.length-1,rows.length-1,(u,v,i,j)=>{
    const a=arc[i], [inset,drop,ny,tone]=rows[j]
    const nxz=Math.sqrt(1-ny*ny)
    normals.push(nxz*sin(a),ny,nxz*cos(a))
    // Small rubbed places on the upper lip facing the seats.
    const wear=(bell((a+.84)/.049)+.55*bell((a+.23)/.067)+.7*bell((a-.62)/.042))
      *bell((drop-.0015)/.0014)*nxz
    const radius=r-inset-.00028*wear
    colors.push(tone+.06*wear,tone+.075*wear,tone+.1*wear)
    return [radius*sin(a),y-drop,radius*cos(a),r*a,.30+depth[j]]
  })
  band.geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  band.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  band.name='Rolled maple edge'
}

function upholstery(p,r,y) {
  const cloth=mat('navy',{color:0x465a79,roughness:.93,vertexColors:true})
  // The fabric turns under at the bottom, pinches at the hem and rounds
  // back into the underside of the board. Keep the long side nearly taut.
  const rows=[
    [.028,.033,.69], [.016,.035,.83], [.009,.042,.94],
    [.0065,.052,1], [.006,.057,.99], [.008,.0595,.74],
    [.006,.062,.96], [.005,.068,1], [.0038,.095,1],
    [.003,.162,1], [.0034,.248,1], [.004,y-.085,1],
    [.005,y-.052,1], [.007,y-.035,.98], [.012,y-.025,.91],
    [.022,y-.021,.75]
  ]
  const arc=angles(96), depth=profileLengths(rows), colors=[]
  for(const d of [.018,.007,.003]){
    arc.splice(1,0,d)
    arc.splice(-1,0,tau-d)
  }
  const start=-1.28
  face(p,mat('denim',{color:0x282b35}),r-rows[0][0],.033,arc.map(a=>a+start)).name='Dust cover'
  const side=sheet(p,cloth,arc.length-1,rows.length-1,(u,v,i,j)=>{
    const [inset,h,tone]=rows[j]
    const s=arc[i], a=start+s
    const d=r*Math.min(s,tau-s)
    const seam=bell(d/.00165), roll=bell((d-.0036)/.0026)
    const pull=Math.min(1,depth[j]/.023,(depth.at(-1)-depth[j])/.021)
    const nap=sin(7*a+5*h)*cos(4*a-9*h)+.4*sin(19*a+8*h)
    const radius=r-inset+pull*(.00078*nap-.0022*seam+.00065*roll)
    const angle=a+.0031*pull*sin(15*h)*bell(d/.047)
    const shade=tone*(1+pull*(.025*nap-.29*seam+.035*roll))
    colors.push(shade,shade,shade)
    return [radius*sin(angle),h,radius*cos(angle),-depth[j],r*s]
  },1,1,true)
  side.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  side.name='Navy basket weave · tucked join and turned hem'
}

function glides(p,r) {
  const arc=angles(12)
  const metal=mat('steel',{roughness:.28})
  for(let i=0;i<5;i++){
    const a=i*tau/5, x=(r-.066)*sin(a), z=(r-.066)*cos(a)
    // The front button bears on the pile. The other four sit on the floor.
    // Flare above the binding where the next button grazes the rug edge.
    const h=i===0 ? .0093 : 0
    const sole=face(p,'rubber',.0115,h,arc)
    sole.name='Glide sole'
    sole.position.set(x,0,z)
    turn(p,'rubber',x,0,z,[
      [.0115,h],[.0125,.0105],[.023,.0118],[.0255,.014],
      [.0255,.0175],[.024,.0195],[.021,.02],[.021,.029],
      [.024,.031],[.024,.033]
    ],12).name='Rubber glide'
    turn(p,metal,x,0,z,[
      [.021,.0205],[.023,.0214],[.023,.027],[.021,.028]
    ],12).name='Brushed glide collar'
  }
}

export function consoleTable(g,f) {
  const p=group(g,'Maple console · upholstered drum')
  const r=f.diameter/2, y=f.top
  glides(p,r)
  upholstery(p,r,y)
  maple(p,r,y)
  for(const [w,d] of [[.73,.846],[.906,.517]]) block(g,0,y/2,0,w,y,d)
  return p
}
