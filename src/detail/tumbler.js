import * as T from 'three'
import {mat, mesh} from '../kit.js'
import {tau} from '../common/forms.js'

// Radius and height in mm, strength of the eight flats, optical density.
// The flats soften into a round collar a little above halfway up the glass.
const profile = [
  [22.6,1.25,0,.38],[24.8,.94,0,.56],[25.9,0,0,.8],[28,0,0,.88],
  [29.7,.74,.09,.55],[30.6,2.5,.38,.74],[31.1,7.6,.93,.51],
  [31.4,11,1,.28],[35.1,46,1,.22],[35.9,51,1,.34],
  [37.1,54,.72,.56],[38.6,57.5,.19,.45],[39.4,61.5,0,.19],
  [41.84,87.3,0,.16],[42,89.9,0,.42],[41.66,90.91,0,.78],
  [40.76,91.3,0,.94],[39.83,91,0,.69],[39.4,90.1,0,.32],
  [39.14,87.3,0,.15],[36.36,61,0,.18],[32.06,52,.27,.34],
  [27.06,14,.19,.31],[25.49,11.06,.09,.52],[22,10.15,0,.32]
]

const step=tau/8, samples=[0,.14,.38,.62,.86], sides=8*samples.length
const {sin,cos,hypot}=Math

function pressedGlass(){
  const pos=[],normal=[],uv=[],color=[],index=[]
  const stride=sides+1, last=profile.length-1
  // Concentrate samples on the rounded arris between adjacent panels.
  // Keep the bore much rounder so there's more glass behind each edge.
  for(let i=0;i<=sides;i++){
    const k=i%sides, f=samples[k%samples.length]
    const angle=(Math.floor(k/samples.length)+f)*step
    const offset=(f-.5)*step
    const corner=f===0
    const inset=corner ? .011 : 1-cos(step/2)/cos(offset)
    const radii=profile.map(([r,,flat])=>r*(1-flat*inset))
    let arc=0
    const slope=j=>Math.atan2(profile[j+1][1]-profile[j][1],radii[j+1]-radii[j])
    for(let j=0;j<=last;j++){
      const [,h,flat,density]=profile[j], r=radii[j]
      if(j)arc+=hypot(r-radii[j-1],h-profile[j-1][1])
      // Unit tangent bisectors keep the bevels independent of wall length.
      const a=j?slope(j-1):0, b=j<last?slope(j):Math.PI
      const tilt=corner ? 0 : flat*offset
      const radial=sin(a)+sin(b), up=-(cos(a)+cos(b))*cos(tilt)
      const scale=1/hypot(radial,up)
      const v=j*stride+i
      pos[3*v]=.001*r*sin(angle)
      pos[3*v+1]=.001*h
      pos[3*v+2]=.001*r*cos(angle)
      normal[3*v]=scale*radial*sin(angle-tilt)
      normal[3*v+1]=scale*up
      normal[3*v+2]=scale*radial*cos(angle-tilt)
      uv[2*v]=.042*(i===sides ? tau : angle)
      uv[2*v+1]=.001*arc
      const d=density+flat*(corner ? .29 : Math.abs(offset)*.14)
      color[4*v]=1-.58*d
      color[4*v+1]=1-.49*d
      color[4*v+2]=1-.54*d
      color[4*v+3]=d
    }
  }

  // Draw the interior before the near wall. Separate planar cap UVs close
  // the recessed underside and the inner floor without collapsed triangles.
  function cap(row,sign){
    const center=pos.length/3
    pos.push(0,profile[row][1]*.001,0)
    normal.push(0,sign,0)
    uv.push(0,0)
    color.push(.88,.93,.91,.24)
    for(let i=0;i<sides;i++){
      const v=row*stride+i, x=pos[3*v], z=pos[3*v+2]
      pos.push(x,pos[3*v+1],z)
      normal.push(0,sign,0)
      uv.push(x,-sign*z)
      color.push(...color.slice(4*v,4*v+4))
      const a=center+1+i, b=center+1+(i+1)%sides
      if(sign>0)index.push(center,a,b)
      else index.push(center,b,a)
    }
  }
  cap(last,1)
  for(let j=last-1;j>=0;j--)for(let i=0;i<sides;i++){
    const v=j*stride+i, w=v+stride
    index.push(v,v+1,w,w,v+1,w+1)
  }
  cap(0,-1)
  const g=new T.BufferGeometry()
  for(const [name,data,size] of [['position',pos,3],['normal',normal,3],['uv',uv,2],['color',color,4]])
    g.setAttribute(name,new T.Float32BufferAttribute(data,size))
  g.setIndex(index)
  return g
}

let shape
export function glass(p,x,y,z){
  const clear=mat('glass',{color:0xe3edeb,roughness:.084,metalness:.06,opacity:.6,vertexColors:true})
  const cup=mesh(p,clear,shape??=pressedGlass(),x,y,z)
  cup.name='Faceted glass tumbler'
  cup.rotation.y=.21+x*step
  return cup
}
