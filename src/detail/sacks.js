import * as T from 'three'
import { group, mat, mesh } from '../kit.js'
import { sheet, tau } from '../common/forms.js'

const { sin, cos, abs, hypot, min, exp } = Math
const red=0xf13922, white=0xfff9f5, black=0x373631
const grass=0x54bc69, lemon=0xffee17, lime=0xa1ec6a, green=0x35ac76
const n=64
const pileHeight=9.45

// A broad panel can otherwise pull the normal of a narrow folded edge
// through the plastic. Split just those corners, keeping the mesh indexed.
function sharpenFolds(geo) {
  const {position,normal}=geo.attributes, indices=geo.index.array
  const tri=new T.Triangle(), face=new T.Vector3(), v=new T.Vector3()
  const copies=[], directions=[]
  for(let k=0;k<indices.length;k+=3){
    tri.setFromAttributeAndIndices(position,indices[k],indices[k+1],indices[k+2])
    tri.getNormal(face)
    for(let j=k;j<k+3;j++){
      const i=indices[j]
      if(v.fromBufferAttribute(normal,i).dot(face)>.46)continue
      indices[j]=position.count+copies.length
      copies.push(i)
      directions.push(...face)
    }
  }
  for(const [key,a] of Object.entries(geo.attributes)){
    const attr=new T.BufferAttribute(new Float32Array((a.count+copies.length)*a.itemSize),a.itemSize)
    attr.array.set(a.array)
    if(key==='normal')attr.array.set(directions,a.array.length)
    else copies.forEach((i,j)=>attr.copyAt(a.count+j,a,i))
    geo.setAttribute(key,attr)
  }
}

// Console coordinates in mm. The striped sack follows the curve of the
// pedestal. The lower one has two bulges separated by a deep diagonal tuck.
const striped = {
  name:'Scarlet sack · white band and folded charcoal mouth',
  center:[510,271], phase:1.1,
  outline:[
    [372,388],[395,425],[454,425],[506,411],[553,388],[580,330],
    [594,255],[632,190],[668,132],[651,82],[583,77],[526,93],
    [501,147],[473,222],[427,282],[389,331]
  ],
  // Height, scale across the footprint, drift of the fold in X/Z, dye.
  // Paired closely spaced rings keep the edges of the print sharp.
  rows:[
    [10,.67,0,0,red],[13,.82,0,0,red],[23,.93,-2,1,red],
    [39,.98,-2,2,red],[58,1,0,0,red],[74,.98,3,0,red],
    [92,.94,1,3,red],[111,.97,0,5,red],[129,.96,-3,7,red],
    [149,.94,-6,9,red],[173,.91,-4,12,red],[200,.88,0,14,red],
    [201,.88,0,14,white],[212,.84,4,13,white],[225,.78,9,10,white],
    [237,.71,13,7,white],[238,.71,13,7,black],[249,.63,15,7,black],
    [258,.52,16,8,black],[261,.42,14,10,black],[255,.33,13,12,black],
    [236,.24,13,13,black],[218,.16,13,14,0x1a1918],[210,.07,13,15,0x121312]
  ]
}

const citrus = {
  name:'Lemon sack · green gussets and collapsed opening',
  center:[529,506], phase:4.7,
  outline:[
    [368,501],[410,548],[464,575],[512,565],[555,614],[622,627],
    [672,605],[691,541],[686,473],[698,398],[668,348],[617,351],
    [564,390],[508,419],[433,434],[375,427]
  ],
  rows:[
    [10,.72,0,0,grass],[12,.86,0,0,grass],[22,.96,-1,-1,grass],
    [36,.97,-3,1,grass],[51,.94,-5,0,grass],[71,.98,-5,2,grass],
    [72,.98,-5,2,lemon],[81,1,-1,3,lemon],[93,.96,2,0,lemon],
    [105,.95,0,0,lemon],[119,.98,-5,1,lemon],[130,.96,-4,1,lemon],
    [138,.91,-3,-6,lemon],[145,.87,-2,-8,lemon],[146,.87,-2,-8,lime],
    [161,.79,2,-11,lime],[169,.69,5,-12,lime],[170,.69,5,-12,green],
    [174,.57,7,-14,green],[168,.47,8,-18,green],[165,.36,10,-22,green],
    [155,.26,12,-23,green],[140,.19,14,-25,0x218350],[132,.08,17,-25,0x186539]
  ]
}

function sack(parent,bag) {
  const {center:[cx,cz],outline,rows,phase}=bag
  const path=new T.CatmullRomCurve3(outline.map(([x,z])=>new T.Vector3(x,0,z)),true)
  const width=path.getLength(), rim=path.getSpacedPoints(n)
  const pos=[], uv=[], colors=[], index=[]
  const add=(x,y,z,u,v,color,tint)=>{
    pos.push(x*.001,(y-10+pileHeight)*.001,z*.001)
    uv.push(u*.001,v*.001)
    color.multiplyScalar(tint).toArray(colors,colors.length)
    return pos.length/3-1
  }
  const scarlet=new T.Color(red)
  let length=0
  for(const [j,[h,r,dx,dz,dye]] of rows.entries()){
    if(j)length+=hypot(h-rows[j-1][0],152*(r-rows[j-1][1]))
    for(let i=0;i<=n;i++){
      const u=(i%n)/n, a=tau*u, t=length*.01
      const p=rim[i]
      // Long flutes pull into the gathered mouth. Shorter buckles change
      // direction across them where the plastic has been pressed flat.
      const flute=abs(sin(5*a+phase+.65*t+.63*sin(3*a-2*t)))-.62
      const crease=abs(sin(8*a-1.7*t+sin(5*a+t)))-.65
      const slack=sin(3*a+phase+2.5*t)+.54*cos(9*a-3.6*t)
      const pull=min(1,(h-10)/18)
      const radius=r*(1+pull*(.119*flute+.066*crease+.042*slack))
      const x=cx+dx+(p.x-cx)*radius
      // The sheets flatten against one another along the diagonal.
      const seam=min(434,590-.345*x), side=bag===striped?-1:1
      const gap=side*(cz+dz+(p.z-cz)*radius-seam)
      const z=seam+side*.5*(gap+hypot(gap,5))
      const tint=new T.Color(dye)
      let y=h+pull*r*(8*slack+6*flute+4*sin(12*a+t))
      if(bag===striped){
        // The far end spills down towards the power strip.
        const fall=T.MathUtils.smoothstep(254-p.z,0,197)
        y-=(h-10)*r*(.46*fall+.045*cos(3*a-1))
        tint.lerp(scarlet,T.MathUtils.smoothstep(191-z,0,46))
      }else{
        const tuck=(x-512+.36*(z-544))/32
        y-=(h-10)*(.15*exp(-tuck*tuck)+.048*r*sin(3*a))
      }
      const k=add(x,y,z,i*width/n,length,tint,.96+.1*flute+.08*crease)
      if(i&&j){
        const b=k-n-1
        index.push(b-1,b,k-1,k-1,b,k)
      }
    }
  }
  // Close the flat foot and the shadowed pocket below the lip.
  for(const top of [false,true]){
    const j=top?rows.length-1:0, start=j*(n+1)
    const [h,,dx,dz,dye]=rows[j]
    const k=add(cx+dx,h,cz+dz,width/2,top?length+15:-80,new T.Color(dye),.76)
    for(let i=start;i<start+n;i++)index.push(k,top?i:i+1,top?i+1:i)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const normal=geo.attributes.normal, v=new T.Vector3(), other=new T.Vector3()
  for(let i=0;i<rows.length*(n+1);i+=n+1){
    v.fromBufferAttribute(normal,i).add(other.fromBufferAttribute(normal,i+n)).normalize()
    normal.setXYZ(i,v.x,v.y,v.z)
    normal.copyAt(i+n,normal,i)
  }
  sharpenFolds(geo)
  const plastic=mat('vinyl',{color:0xffffff,metalness:0,roughness:.36,vertexColors:true})
  mesh(parent,plastic,geo).name=bag.name
  // Pick the actual weld line on the sack, including its local crinkles.
  return (row,from,to)=>Array.from({length:9},(_,i)=>{
    const at=row*(n+1)+from+(to-from)*i/8
    const pt=k=>new T.Vector3().fromBufferAttribute(geo.attributes.position,k)
    return pt(Math.floor(at)).lerp(pt(Math.ceil(at)),at%1)
  })
}

// Guide points along a folded handle, each with a half-width vector.
// The film untwists and spreads out again as it falls over the other sack.
function handle(p,name,color,start,end,rows,opacity=1){
  const root=points=>[...points[4].clone().multiplyScalar(1000),
    ...points[8].clone().sub(points[0]).multiplyScalar(500)]
  rows=[root(start),...rows,root(end)]
  const curve=k=>new T.CatmullRomCurve3(rows.map(r=>new T.Vector3(...r.slice(k,k+3))),false,'catmullrom')
  const spine=curve(0), spread=curve(3), length=spine.getLength()
  const film=mat('vinyl',{color,roughness:.32,metalness:0,side:T.DoubleSide,
    opacity,transparent:opacity<1,depthWrite:opacity===1})
  const count=(rows.length-1)*4
  const span=Array.from({length:count+1},(_,i)=>{
    const t=i/count, w=spread.getPoint(t)
    const n=spine.getTangent(t).cross(w).normalize()
    return [spine.getPoint(t),w,n]
  })
  const strip=sheet(p,film,8,count,(u,v,i,j)=>{
    const [c,w,n]=span[j], f=u*2-1
    const uv=[.001*f*w.length(),.001*v*length]
    if(j===0||j===count)return [...(j===0?start:end)[i],...uv]
    const fold=2.8*abs(sin(f*4+v*7))+.9*sin(11*f-13*v)
    const turn=f*f*(4.5*cos(13*v+f)+1.7*sin(25*v))
    const pt=c.clone().addScaledVector(w,f).addScaledVector(n,fold+turn)
    return [pt.x*.001,pt.y*.001,pt.z*.001,...uv]
  })
  strip.name=name
  sharpenFolds(strip.geometry)
}

export function sacks(g) {
  const p=group(g,'Crumpled shopping bags')
  const scarlet=sack(p,striped), citrusBag=sack(p,citrus)
  handle(p,'Loose red loop draped over the green sack',red,scarlet(11,17,15),scarlet(8,19,21),[
    [596,186,373, -4,6,8],[613,186,399, -8,5,10],
    [624,194,436, -13,1,5],[636,195,470, -14,8,7],
    [647,216,495, -16,3,3],[644,210,532, -18,2,-4],
    [635,185,564, -10,-4,-5],[644,174,585, -5,-8,-6],
    [671,151,573, -2,-8,4],[682,140,541, 8,-6,3],
    [678,157,507, 7,-4,6],[670,167,463, 10,-4,-4],
    [667,196,418, 16,3,-8],[640,183,369, 9,12,-10],
    [605,150,320, 8,7,-11]
  ])
  handle(p,'Mint handle · curled under at the front',0xa4f38c,citrusBag(22,52,60),citrusBag(22,10,2),[
    [512,179,468, -12,-3,14],
    [470,196,455, -5,-8,24],[434,187,471, 15,-11,18],
    [425,176,502, 24,-7,4],[433,163,540, 16,-9,-4],
    [455,162,552, 6,-10,-11],[488,165,534, -3,-6,-10],
    [509,166,502, -13,-3,-7]
  ],.81)
  handle(p,'Raised loop · folded green film',0x6ade9d,citrusBag(20,51,43),citrusBag(21,40,32),[
    [545,184,440, 10,-5,2],
    [518,224,433, 15,5,18],[547,239,474, 25,3,-3],
    [567,213,507, 21,-7,-9],[586,182,498, 12,-6,-13],
    [578,174,471, 4,-4,11]
  ],.86)
  return p
}
