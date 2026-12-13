import * as T from 'three'
import {mat, mesh} from '../kit.js'
import {tau} from '../common/forms.js'

// Radius and height in millimetres, then relative glass density. The foot
// and rolled lip hold more blue than the walls in the 1:12 shelf view.
const profile = [
  [0,2.8,.22],[63,2.8,.22],[65,2.4,.36],[66.5,.55,.62],
  [67.6,0,.78],[71.5,0,.78],[72.8,.45,.68],[74.5,2.55,.41],
  [77,3.1,.22],[83.5,4.1,.14],[90,6.8,.08],[96.4,11.1,0],
  [102.4,17.3,0],[107.5,24.8,0],[112,33.8,.04],[114.2,38.8,.19],
  [115.7,40.2,.48],[119.6,40.8,.82],[121.5,41.95,.96],[122,43.7,1],
  [121.4,45.45,.92],[119.6,46.25,.8],[115.2,45.55,.59],[112.2,44.1,.36],
  [110.1,41.2,.19],[107.5,35.5,.04],[103.7,27.3,0],[98.8,20.1,0],
  [93.2,14.9,0],[87,11.2,.08],[80,9.1,.16],[72,8.3,.22],
  [60,8.2,.22],[0,8.2,.22]
]

export function blueBowl(g) {
  const glass=mat('glass',{color:0x325ca8,roughness:.105,metalness:0,opacity:.92,vertexColors:true})
  const sides=48, last=profile.length-1
  const pos=[], normal=[], uv=[], color=[], index=[]
  // Bisect the adjacent tangents so the wide base doesn't flatten the
  // highlight around the foot. Both ends close with a single pole.
  const slopes=profile.slice(1).map(([r,y],j)=>Math.atan2(y-profile[j][1],r-profile[j][0]))
  let v=0
  for(let j=0;j<=last;j++){
    const [r,y,d]=profile[j]
    if(j) v+=Math.hypot(r-profile[j-1][0],y-profile[j-1][1])*.001
    const a=slopes[j-1]??slopes[0], b=slopes[j]??slopes[last-1]
    const n=new T.Vector2(Math.sin(a)+Math.sin(b),-Math.cos(a)-Math.cos(b)).normalize()
    for(let i=0;i<=(r?sides:0);i++){
      const angle=tau*(i%sides)/sides, x=Math.sin(angle), z=Math.cos(angle)
      pos.push(r*x*.001,y*.001,r*z*.001)
      normal.push(n.x*x,n.y,n.x*z)
      uv.push(.122*tau*(r?i/sides:.5),v)
      color.push(1-.63*d,1-.65*d,1-.53*d,.7+.3*d)
    }
  }

  // Blend the distant inner wall before the near outside face in one draw.
  const pole=pos.length/3-1
  for(let i=0;i<sides;i++) index.push(pole,pole-sides-1+i,pole-sides+i)
  for(let j=last-2;j>=1;j--)for(let i=0;i<sides;i++){
    const k=1+(j-1)*(sides+1)+i, next=k+sides+1
    index.push(k,k+1,next,next,k+1,next+1)
  }
  for(let i=0;i<sides;i++) index.push(0,i+2,i+1)

  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(color,4))
  geo.setIndex(index)
  const bowl=mesh(g,glass,geo,.125,0,.01)
  bowl.name='Rolled-rim blue glass bowl'
  return bowl
}
