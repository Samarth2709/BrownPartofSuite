import * as T from 'three'
import {group,mat,mesh} from '../kit.js'
import {landings} from '../layout.js'

// Looking east, +Z is right. Each point gives Z, Y and lift off the
// plaster in mm. The dark notch narrows to a split under the upper lip.
const left=[-23,.6,.45], right=[27,-1,.41]
const upper=[
  right,[27.7,5,.53],[26.8,11,.51],[22,15,.44],[21.4,17,.48],
  [14.5,21.6,.45],[5,25,.46],[1,24.7,.4],[-4,26.4,.44],
  [-11.2,26,.47],[-16.5,24.3,.38],[-16.3,21.8,.49],[-19,18,.55],
  [-21.1,12.6,.56],[-20.8,9.4,.43],[-22.7,6.4,.44],left
]
const lower=[
  left,[-24,-6,.48],[-23.4,-9,.53],[-25.3,-15.1,.54],[-24.2,-21,.54],
  [-22.7,-22.6,.49],[-15.4,-23.5,.58],[-13.2,-25.2,.48],[-9,-24.7,.45],
  [-7,-27.3,.45],[-5,-25,.53],[3,-24.2,.49],[8,-25.7,.57],
  [10,-27,.56],[13,-26.3,.46],[14,-23.8,.45],[17,-21.1,.39],
  [17.6,-17.5,.5],[23,-10,.45],[24,-5.7,.51],right
]
const brow=[
  [-19,4,.38],[-18,9.5,.42],[-15,12.6,.3],[-11,13.7,.27],[-6,13.1,.29],
  [-2,11.4,.31],[2.7,8,.38],[5.1,4.7,.35],[12,2.2,.3],[19,1.8,.32]
]
const tear=[
  [-18,-1,.39],[-13,-2.8,.34],[-11,-5.9,.3],[-6,-5.1,.31],[-2,-3.4,.32],
  [1.4,-.3,.26],[5,.6,.33],[9,-.6,.28],[17,-1.5,.3],[21,-2.6,.34]
]

export function paintLoss(p){
  const wall=landings.common
  const g=group(p,'Paint loss above chair rail',wall.x1,wall.y+.942+.051,2.4)
  const pos=[],uv=[],color=[],index=[]
  function vertex([z,y,d],tint,shade=1){
    pos.push(-d*.001,y*.001,z*.001)
    uv.push(z*.001,y*.001)
    new T.Color(tint).multiplyScalar(shade).toArray(color,color.length)
    return pos.length/3-1
  }
  function face(path,tint,back=false){
    const plan=path.map(([z,y])=>new T.Vector2(z,y))
    const ids=path.map(q=>vertex(q,tint,back?1:.62+.8*q[2]))
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(plan,[])){
      if(back)index.push(ids[c],ids[b],ids[a])
      else index.push(ids[a],ids[b],ids[c])
    }
  }
  // Separate vertices along the tear keep a sharp change of colour while
  // the grey undercoat, split and brown backing share the same cut edges.
  face([...upper,...brow],0x817a70)
  face([left,...tear,right,...brow.slice().reverse()],0x493b33)
  face([...lower,...tear.slice().reverse()],0x997760)

  // Lift ragged edges of the remaining paint, then taper the outside
  // back into the wall. Close each piece behind the finish face.
  function rim(path,chip){
    const inner=[],lip=[],outer=[],back=[]
    const [z0,y0]=chip??[0,0]
    for(const [z,y,d] of path){
      const spread=chip ? .16 : z<-14 && y>0 ? .12 : .04
      const point=(s,h)=>[z+(z-z0)*s,y+(y-y0)*s,h]
      inner.push(vertex([z,y,d],0x897665))
      if(!chip)lip.push(vertex(point(spread,.32+d),0xd1c4af,d+.46))
      const edge=point(2*spread,-.12)
      outer.push(vertex(edge,0xece8df))
      back.push(edge)
    }
    for(const [a,b] of chip?[[inner,outer]]:[[inner,lip],[lip,outer]]){
      for(let i=0;i<a.length;i++){
        const j=(i+1)%a.length
        index.push(a[i],b[i],b[j],a[i],b[j],a[j])
      }
    }
    face(back,0x897665,true)
  }
  rim([...upper.slice(0,-1),...lower.slice(0,-1)])
  for(const [center,path] of [
    [[-27.5,20],[[-28.6,19,.33],[-26.6,18,.42],[-26.3,20,.36],[-28,22.2,.28]]],
    [[-12,-29.5],[[-14.2,-29.5,.19],[-11,-30.7,.2],[-10,-29.2,.27],[-12.6,-28.5,.23]]]
  ]){
    face(path,0xb2a18c)
    rim(path,center)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  mesh(g,mat(0xffffff,{roughness:.93,vertexColors:true}),geo).name='Torn paint and exposed backing'
  return g
}
