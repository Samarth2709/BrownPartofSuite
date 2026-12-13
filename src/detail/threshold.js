import * as T from 'three'
import {group,mat,mesh,uv} from '../kit.js'
import {stairs} from '../layout.js'

// Millimetres from the west jamb and the last riser in treads.js. Each
// station gives X, the two torn edges in Z (Y on the return) and a tint.
// At 3:24.75–3:25 the fine pale streak widens at the west end, breaks
// just west of centre, and runs along the top tangent of the rolled nose.
const nose=[
  [[34,1,3,.72],[39,-3,5.6],[48,-7,6.2],[55,-9.8,4.7,.89],[65,-9,2],
   [71,-9.6,.6],[81,-6,-.9,.76],[107,-5.8,-1.4,.63],[119,-6.1,.4],
   [146,-5,1.2,.61],[169,-5.8,.3,.72],[178,-5.1,-3.2,.52]],
  [[183,-3.6,-1.8],[198,-5.6,.6,.75],[227,-5,1.4],[234,-6.9,.9],
   [251,-4.8,2.1,.77],[268,-4.6,-.2,.68],[292,-5.4,-2.1,.54],[305,-3,-1.4]],
  [[314,-3,-1],[322,-4.2,.9,.67],[338,-.4,1,.55]],
  [[397,-5,-3,.53],[411,-5.6,-1],[419,-8.5,-1.8],[428,-8.1,.4],
   [450,-4.9,1.6,.82],[467,-5,3.8],[479,-6.4,3.6],[495,-6.2,2],
   [502,-8.6,2.3],[517,-8.1,1.4],[524,-5.3,.9,.82],[544,-5.4,3.7],
   [561,-4.7,2.8],[578,-6.1,1,.69],[600,-5.2,-1.2,.52],[614,-3.5,-2,.46]],
  [[622,-1.2,.3,.6],[643,-2,2.6],[657,-4,3.3],[664,-4.5,5.6],
   [682,-4.1,3.5,.86],[708,-4.9,4.8],[731,-3.5,3.2],[743,-2.4,.1,.56]],
  [[749,-2,.1,.6],[763,-4.2,1.22],[785,-4.7,1.2,.89],[813,-6,.2,.72],
   [824,-5.6,-2.4,.61],[847,-3.9,-2.4,.55]],
  [[861,-3.6,-2],[894,-4,1.5,.75],[919,-3.1,3.7],[927,-4.6,4.1],
   [943,-3.2,6.5],[957,-1.6,5.2,.9],[963,1,2.5,.64]]
]

// The higher overlap has broader, duller abrasions. The largest nick
// reaches back towards the wood, leaving the joint between strips intact.
const overlap=[
  [[64,30,33],[81,28,36,.84],[98,32,34]],
  [[145,28,31],[158,24,32],[186,22,35,1.18],[211,26,34],[223,30,32]],
  [[281,26,29],[287,24,35,1.44],[292,28,38,1.7],[296,34,36]],
  [[308,26,30],[324,24,36],[337,21,35,1.23],[375,23,37],[392,23,32,.87],
   [417,27,29]],
  [[428,23,25],[451,19,29,.83],[462,20,27],[482,24,34],[488,22,46.4,1.24],
   [495,26,47.9,1.41],[503,24,39,1.26],[512,21,34,1.19],[517,23,28]],
  [[541,26,29],[560,25,36],[578,22,37,1.16],[586,19,39,1.36],
   [600,23,36],[608,30,35,.77],[619,31,33]],
  [[645,29,32],[665,23,38],[681,25,35,.98],[701,28,39,.87],[711,30,32]],
  [[736,25,28],[758,26,33,.89],[780,28,38],[806,30,35],[816,33,35]],
  [[874,30,32],[881,27,39,1.3],[892,25,38,1.22],[900,28,36],[922,31,33]]
]

// Only small flecks survive in the shadow below the projecting edge.
const returnFace=[
  [[57,-34,-32],[65,-37,-30],[78,-36,-31,.7],[88,-34,-32]],
  [[463,-33,-31],[479,-35,-29],[486,-32,-28],[494,-33,-31]],
  [[689,-38,-36],[695,-39,-34],[708,-37,-35,.73]]
]

export function wornLip(p){
  const {x0,yEnd,z1}=stairs.find(s=>s.to==='cd')
  const g=group(p,'C/D · worn landing lip',x0,yEnd,z1)
  const pos=[],colors=[],index=[]
  function chip(stations,plane,tint,upright=false){
    // Bed both shoulders in the rubber. A thin grey cut rises just above
    // the exposed backing, which stays clear of the original tread face.
    const rows=stations.map(([x,a,b,tone=1])=>[
      [a-.38,-.16,0x565857],[a,.5,0x666562],[a+.47,.29,tint,.91*tone],
      [b-.41,.29,tint,tone],[b,.44,0x89847b],[b+.34,-.16,0x525557]
    ].map(([u,h,c,k=1])=>({
      xyz:upright?[x,u,plane-h]:[x,plane+h,u],
      color:new T.Color(c).multiplyScalar(k)
    })))
    function vertex({xyz,color}){
      for(const v of xyz)pos.push(v*.001)
      color.toArray(colors,colors.length)
      return pos.length/3-1
    }
    // Split normals across the cut, share them along each torn edge.
    for(let i=0;i<6;i++){
      let prev
      for(const row of rows){
        const a=vertex(row[i]),b=vertex(row[(i+1)%6])
        if(prev!==undefined)index.push(prev,prev+1,a,a,prev+1,b)
        prev=a
      }
    }
    for(const end of [rows[0],rows.at(-1)]){
      const v=end.map(vertex)
      for(const [a,b,c] of [[0,1,2],[0,2,3],[0,3,5],[3,4,5]]){
        if(end===rows[0])index.push(v[c],v[b],v[a])
        else index.push(v[a],v[b],v[c])
      }
    }
  }
  for(const path of nose)chip(path,1.2,0xb19d89)
  for(const path of overlap)chip(path,2.5,0x94806f)
  for(const path of returnFace)chip(path,-8,0x9e8e80,true)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(index)
  mesh(g,mat(0xffffff,{vertexColors:true,roughness:.79}),uv(geo)).name='Chipped grey finish and exposed undercoat'
  return g
}
