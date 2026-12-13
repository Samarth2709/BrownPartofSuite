import * as T from 'three'
import {group,mat,rod} from '../kit.js'
import {sheet,turn,tau} from '../common/forms.js'

// Local X follows the pipe. The inside face of the strap seats on its lower
// arc, then leaves on a common tangent to the two small bends at the crown.
function ring(p,r,top,wear) {
  const bend=.0055, flat=.0075, rise=top-bend
  const angle=Math.acos((bend-r)/Math.hypot(rise,flat))-Math.atan2(flat,rise)
  const half=[]
  function station(a,radius,y=0,z=0) {
    const ny=-Math.cos(a),nz=Math.sin(a)
    half.push([y+radius*ny,z+radius*nz,ny,nz])
  }
  // Match the radial stations of the service tube, with one intermediate
  // sample per facet so the outside of the strap still catches a smooth glint.
  const sides=r>=.023?14:12
  for(let i=0;i<=sides/2;i++)station(Math.PI*i/sides,r)
  station(angle,r)
  for(let i=0;i<=3;i++)station(angle+(Math.PI-angle)*i/3,bend,rise,flat)
  const path=half.slice(1).reverse().map(([y,z,ny,nz])=>[y,-z,ny,-nz])
  path.push(...half,path[0])

  // Rolled edges on a 19 mm wide, 2.4 mm thick painted steel strip.
  // Each section gives axial offset, thickness and the two normal components.
  const w=.0095,b=.00048,t=.0024
  const section=[
    [-w+b,t,0,1],[w-b,t,0,1],[w,t-b,1,0],[w,b,1,0],
    [w-b,0,0,-1],[-w+b,0,0,-1],[-w,b,-1,0],[-w,t-b,-1,0]
  ]
  section.push(section[0])
  function distances(points) {
    let s=0
    return points.map(([x,y],i)=>{
      if(i)s+=Math.hypot(x-points[i-1][0],y-points[i-1][1])
      return s
    })
  }
  const width=distances(section),length=distances(path)
  const paint=mat('redPipe',{color:0xffffff,roughness:.34,metalness:.16,
    vertexColors:true,userData:{bakeColor:0x90131c}})
  const red=new T.Color(0x94121b), inside=new T.Color(0x77121a)
  const edge=new T.Color(0x981f24), rub=new T.Color(0x99695a)
  const normals=[],colors=[]
  const strap=sheet(p,paint,8,path.length-1,(u,v,i,j)=>{
    const [y,z,ny,nz]=path[j], [x,h,axial,out]=section[i]
    normals.push(axial,ny*out,nz*out)
    // Small rubs on the edges of the saddle, clear of the broad painted face.
    const scuff=(i===2&&j===wear)||(i===7&&j===path.length-3-wear)
    const tint=scuff?rub:axial?edge:out<0?inside:red
    colors.push(tint.r,tint.g,tint.b)
    return [x,y+h*ny,z+h*nz,width[i],length[j]]
  })
  strap.geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  strap.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  strap.name='Bent sprinkler ring'
}

// Only the adjustment threads above the locknut stand proud of the paint.
function thread(p,y) {
  const zinc=mat('steel',{color:0xbfb7aa,metalness:.48,roughness:.46,flatShading:true})
  const turns=6, pitch=.00155
  sheet(p,zinc,turns*8,2,(u,v,i,j)=>{
    const a=u*turns*tau, r=j===1 ? (u===0||u===1 ? .00385 : .00485) : .00365
    return [r*Math.sin(a),y+pitch*(u*turns+v-.5),r*Math.cos(a)]
  },turns*tau*.00425,pitch).name='Exposed screw thread'
}

export function support(p,x,y,z,drop,across,r=.0175) {
  const a=group(p,'Swivel ring hanger',x,y,z,across?0:Math.PI/2)
  // Match the supported horizontal service runs, including the smaller
  // default tube over the entrance, C/D hall and top of the stairwell.
  const top=r+.029
  ring(a,r,top,5+Math.round((x+z)*100)%6)
  const swivel=mat('redPipe',{color:0x82151b,roughness:.39})
  rod(a,swivel,0,top-.0043,0,0,top+.0002,0,.0067,.0089,10).name='Swivel flange'
  const nut=mat('redPipe',{color:0x8b1d20,roughness:.38,flatShading:true})
  turn(a,nut,0,top,0,[
    [.0084,.0022],[.009,.00295],[.009,.008],[.0074,.0092],[.0036,.0092]
  ],6).name='Chamfered locknut'
  const enamel=mat('whiteMetal',{color:0xe0dcd2,roughness:.49})
  rod(a,enamel,0,top+.008,0,0,drop-.008,0,.0042,.0042,10).name='Painted drop rod'
  thread(a,top+.00985)
  turn(a,enamel,0,drop,0,[
    [.0037,-.0095],[.0064,-.0095],[.0074,-.0086],
    [.0078,-.005],[.0128,-.0032],[.0128,0]
  ],10).name='Ceiling ferrule'
  return a
}
