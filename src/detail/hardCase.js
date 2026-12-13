import * as T from 'three'
import {box, group, mat, mesh, pipe} from '../kit.js'
import {sheet, slab} from '../common/forms.js'

// The shell profile and outline are in mm. Start at the back of the
// left corner so the join in the weave falls under the fabric hinge.
const longSteps=6
function outline() {
  const path=[]
  for(let k=0;k<4;k++){
    const x=k<2?-176:176, z=k===0||k===3?-80:80
    for(let i=0;i<=6;i++){
      const angle=(2+k+i/6)*Math.PI/2
      path.push([x,z,Math.sin(angle),Math.cos(angle)])
    }
    if(k%2){
      for(let i=1;i<longSteps;i++)path.push([x*(1-2*i/longSteps),z,0,Math.sign(z)])
    }else path.push([x,0,Math.sign(x),0])
  }
  path.push(path[0])
  return path
}

// Elevation, corner radius, linear dye multiplier. The narrow rolled lips
// turn into the recessed zipper tape on either side of the coil.
const profile=[
  [0,6,.77],[.6,19,.8],[2.4,27,.85],[6,33.5,.93],[11,38,.98],
  [18,40.6,1],[26,41,.98],[39.5,41,.96],[43,40.4,.78],[44,39.6,.55],
  [44.6,41.3,1.05],[45.8,42.1,1.44],[47,41.6,1.26],[47.9,40.1,.83],
  [48.2,38.7,.47],[52,38.6,.64],[54,39,.47],[56,38.6,.64],[60,38.7,.47],
  [60.3,40.1,.83],[61.1,41.6,1.27],[62.3,42.1,1.51],[63.5,41.3,1.1],
  [64,39.7,.63],[65.3,40.5,.88],[69,41,1],[82,40.9,1.04],[90,39.6,1.1],
  [97,36.3,1.18],[102.5,31,1.13],[106.1,24,1.07],[108,16,1.04],[109,7,1]
]

function shell(g,path) {
  const pos=[],norm=[],uv=[],tints=[],idx=[]
  const n=path.length-1, last=profile.length-1
  const u=[0],v=[0]
  for(let i=1;i<=n;i++){
    const [x,z,a,b]=path[i], [X,Z,A,B]=path[i-1]
    u.push(u[i-1]+Math.hypot(x-X+41*(a-A),z-Z+41*(b-B)))
  }
  for(let j=1;j<=last;j++){
    v.push(v[j-1]+Math.hypot(profile[j][0]-profile[j-1][0],profile[j][1]-profile[j-1][1]))
  }

  // Cut the UVs at the shoulders. The broad panels use planar cloth grain
  // and the side strip follows the arc, sharing normals at both cuts.
  function band(first,end,face){
    for(let j=first;j<=end;j++){
      const [y,r,dye]=profile[j]
      const before=profile[Math.max(0,j-1)], after=profile[Math.min(last,j+1)]
      const tilt=j===0 ? Math.PI/2 : j===last ? -Math.PI/2+.014 :
        .5*(Math.atan2(after[1]-r,after[0]-y)+Math.atan2(r-before[1],y-before[0]))
      const row=pos.length/3
      for(let i=0;i<=n;i++){
        // Only the curved sides overhang the carton. The 320 x 128 mm
        // flat underside stays entirely on its lid even with the yaw.
        const [cx,cz,a,b]=path[i]
        const x=(j===0?cx*154/176:cx)+r*a, z=(j===0?cz*58/80:cz)+r*b
        const wear=1+.04*Math.sin(.038*x+.051*z)+.025*Math.cos(.074*x-.022*z)
        const fade=dye*wear
        pos.push(x*.001,y*.001,z*.001)
        norm.push(a*Math.cos(tilt),-Math.sin(tilt),b*Math.cos(tilt))
        if(face)uv.push(x*.001,-face*z*.001)
        else uv.push(u[i]*.001,v[j]*.001)
        tints.push(fade,fade,fade)
        if(j>first&&i<n){
          const h=row+i,l=h-n-1
          idx.push(l,l+1,h,h,l+1,h+1)
        }
      }
      if(face&&j===end){
        const start=face>0?row:row-(end-first)*(n+1)
        const c=pos.length/3
        pos.push(0,face>0 ? .111 : 0,0)
        norm.push(0,face,0)
        uv.push(0,0)
        const shade=profile[face>0?last:0][2]
        tints.push(shade,shade,shade)
        for(let i=start;i<start+n;i++){
          if(face>0)idx.push(c,i,i+1)
          else idx.push(c,i+1,i)
        }
      }
    }
  }
  band(0,4,-1)
  band(4,28,0)
  band(28,last,1)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  geo.setIndex(idx)
  const twill=mat('denim',{color:0x191c24,roughness:.78,vertexColors:true,normalScale:new T.Vector2(.48,.48)})
  mesh(g,twill,geo).name='Pressed twill shell and rolled edge binding'
}

function closure(g,path) {
  // Use the shell's own chord endpoints to keep the coil seated around
  // the turns. Its two rows interlock at a slightly offset raised ridge.
  const points=[]
  let length=0
  for(let i=0;i<path.length-1-longSteps;i++){
    const [x,z,a,b]=path[i], [X,Z,A,B]=path[i+1]
    const dx=X-x+39*(A-a), dz=Z-z+39*(B-b), d=Math.hypot(dx,dz)
    const count=Math.max(2,Math.round(d/3.6))
    for(let j=0;j<count;j++){
      const t=j/count
      points.push([x+39*a+dx*t,z+39*b+dz*t,a+(A-a)*t,b+(B-b)*t,length+d*t])
    }
    length+=d
  }
  points.push([176,-119,0,-1,length])
  const colors=[]
  const coil=sheet(g,mat('rubber',{color:0x282a31,vertexColors:true,roughness:.55}),points.length-1,2,(u,v,i,j)=>{
    const [x,z,a,b,s]=points[i]
    const ridge=j===1,high=i%2===0
    const r=ridge?(high?1.5:.58):-.7,shift=ridge ? .75 : 0
    const tone=ridge?(high?1.18:.53):.58
    colors.push(tone,tone,tone)
    return [(x+a*r+b*shift)*.001,.0519+.0042*v,(z+b*r-a*shift)*.001,s*.001,.0042*v]
  })
  coil.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  coil.name='Braided zipper coil'
  box(g,mat('linen',{color:0x15171d,roughness:.79}),0,.054,-.121,.356,.034,.005,.0017,1)

  const metal=mat('steel',{color:0x62646c,metalness:.63,roughness:.43})
  const slider=group(g,'Gunmetal slider and hanging pull',.111,.054,.121)
  box(slider,metal,0,0,0,.015,.009,.0045,.0016,2)
  pipe(slider,metal,[[-.005,0,.001],[-.003,0,.005],[.002,0,.005],[.004,0,.001]],.00115,7,5)
  pipe(slider,metal,[[-.003,0,.0035],[-.002,-.005,.005],[.008,-.022,.0015],
    [.014,-.022,.0015],[.016,-.019,.002],[.004,-.003,.005],[.002,.001,.0035],[-.003,0,.0035]],.00135,18,5)
}

function handle(g) {
  const tape=mat('linen',{color:0x15161b,roughness:.81})
  for(const side of [-1,1]){
    box(g,tape,side*.071,.031,.121,.028,.027,.004,.0017,1)
    box(g,'rubber',side*.078,.031,.123,.003,.022,.0012,.0005,1)
  }
  // Slightly slack folded webbing, rolled at both edges and tucked into
  // the two patches. The central grip rests just below its attachments.
  const section=[[-9,-2],[9,-2],[10,-1],[10,1],[9,2],[8,2.2],[7,1.7],
    [-7,1.7],[-8,2.2],[-9,2],[-10,1],[-10,-1]]
  const rail=[[-73,31,120],[-66,31,126],[-58,29,133],[-48,26,138],
    [-32,24,140],[0,22,141],[31,23,140],[48,26,137],[58,29,132],[66,31,126],[73,31,120]]
  sheet(g,tape,section.length,rail.length-1,(u,v,i,j)=>{
    const [x,y,z]=rail[j], [dy,dz]=section[i%section.length]
    return [x*.001,(y+dy)*.001,(z+dz)*.001,(x+73)*.001,u*.047]
  },1,1,true).name='Folded carry handle'
}

export function hardCase(g) {
  const height=.078
  const carton=group(g,'Two-piece white paperboard box',.924,0,.003)
  box(carton,mat('paper',{color:0xe8e4dc}),0,.025,0,.399,.05,.193,.0016,2)
  box(carton,mat('cardboard',{color:0xb7afa2}),0,.05,0,.398,.002,.192,.00045,1)
  box(carton,mat('paper',{color:0xf1efe9,roughness:.7}),0,(height+.051)/2,0,.403,height-.051,.197,.0014,2)

  const body=group(g,'Zipped hard shell case',.956,height,.026,-.05)
  const path=outline()
  shell(body,path)
  closure(body,path)
  handle(body)
  slab(body,'black',0,.1109,0,.026,.0015,.008,.0038,.0005,3)
  slab(body,mat('aluminum',{color:0xaaa9a4,roughness:.51}),0,.1118,0,.019,.0006,.0035,.0017,.0002,2)
}
