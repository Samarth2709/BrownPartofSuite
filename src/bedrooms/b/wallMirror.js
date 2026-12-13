import * as T from 'three'
import { box, group, mat, mesh, mirror } from '../../kit.js'
import { seeded } from '../../common/forms.js'

const width=.893, height=.744, glassDepth=.017

// Inset from the perimeter and projection from the back in mm, then
// linear tint. The two high beads have worn through to a brighter silver.
const profile = [
  [1,2], [0,3], [0,24], [.5,25], [1.7,25.7], [1.7,27.2],
  [.6,28.3], [.5,29.7], [1.4,31.4], [3.5,32.7], [6,33], [8,32.6],
  [9.6,31.8,1.5], [10.5,30.8,2.1], [11,29.1], [11,27,.64],
  [12,26.5], [14,26.4], [23,24.5], [32,23.6], [43,23.5],
  [50.5,24.1], [53,24.6,.72], [53,27.3,.65], [53.7,28.6],
  [55,29.2], [57,29.7,1.25], [64,31.5,1.46], [67,32,1.65],
  [68.5,31.4,2.1], [69.2,30], [69.2,26.7,.65], [70,26],
  [72,26], [82,22.7], [85,22.4], [86,23.1,1.8], [87.6,23.4,2.5],
  [89,22.7,2.2], [90,21.4,1.45], [90,14,.65], [84,14], [84,2], [1,2]
]

// Rubbed patches along each rail, in grain coordinates. The lower rail
// has a long broken area of exposed wood just left of centre at 0:16.
const patches = [
  [[-258,29,80,8],[-119,32,109,13],[64,32,51,10],[252,27,87,9]],
  [[-151,30,76,8],[16,30,98,12],[245,35,53,8]],
  [[-137,37,95,11],[35,29,75,8],[236,38,49,8]],
  [[-241,35,54,11],[-54,25,84,10],[170,34,78,13]]
]

// One strip per length of stock. Reuse the kit maple pores and vary the
// silver wash and gloss together where dark stain and bare wood show.
let finish
function agedWood() {
  if (finish) return finish
  const w=1024, h=512, random=seeded(20616)
  const field=Float32Array.from({length:65536},()=>random()*2-1)
  function noise(x,y) {
    const i=Math.floor(x), j=Math.floor(y)
    const l=i&255, r=(i+1)&255, a=(j&255)*256, b=((j+1)&255)*256
    let u=x-i, v=y-j
    u*=u*(3-2*u)
    v*=v*(3-2*v)
    return (1-v)*((1-u)*field[a+l]+u*field[a+r])+v*((1-u)*field[b+l]+u*field[b+r])
  }
  const rgb=new Uint8ClampedArray(w*h*4).fill(255)
  const metalRough=new Uint8ClampedArray(w*h*4).fill(255)
  for (let y=0;y<h;y++) {
    const side=y>>7, inset=(y%128+.5)*1.25-40
    for (let x=0;x<w;x++) {
      const i=4*(y*w+x), u=x+.5-w/2, v=inset+side*170
      const bow=4*noise(u/144,v/36)+.8*noise(u/52,v/15)
      const grain=v+bow, streak=noise(u/43,grain/2.6), pore=noise(u/12,grain)
      const speck=random()-.5, patch=noise(u/68,v/18)
      let rub=0
      for (const area of patches[side]) {
        rub=Math.max(rub,1-((u-area[0])/area[2])**2-((inset+bow-area[1])/area[3])**2)
      }
      const wear=T.MathUtils.clamp(.09+.6*patch+.74*rub+.29*streak+.21*pore+.2*speck,0,1)
      const silver=T.MathUtils.clamp(.46+.47*noise(u/81,grain/8)+.36*streak-.35*wear,0,1)
      const tint=15*patch+10*pore+14*speck+8*streak
      rgb[i]   = 81+80*wear+59*silver+tint
      rgb[i+1] = 74+63*wear+61*silver+tint
      rgb[i+2] = 75+43*wear+62*silver+tint
      metalRough[i+1]=132+40*wear-57*silver+13*pore
      metalRough[i+2]=93+150*silver-85*wear
    }
  }
  function strip(data,name) {
    const t=new T.DataTexture(new Uint8Array(data.buffer),w,h)
    t.name='Antiqued silver · '+name
    t.magFilter=T.LinearFilter
    t.minFilter=T.LinearMipmapLinearFilter
    t.generateMipmaps=true
    t.anisotropy=4
    t.needsUpdate=true
    return t
  }
  const map=strip(rgb,'exposed grain'), glaze=strip(metalRough,'glaze')
  map.colorSpace=T.SRGBColorSpace
  finish=mat('maple',{name:'Silver wash on dark wood',color:0xffffff,map,
    roughness:1,roughnessMap:glaze,metalness:.47,metalnessMap:glaze,
    vertexColors:true,userData:{bakeColor:0x7b716e}})
  return finish
}

function moulding() {
  const pos=[], uv=[], colors=[], normals=[], index=[]
  // Unroll the cross section for continuous grain over the coves. Fold
  // the UVs back inside the strip behind the glazing rebate.
  let arc=0
  const distance=profile.map(([s,d],j)=>{
    if (j) arc+=Math.hypot(s-profile[j-1][0],d-profile[j-1][1])
    return arc>148 ? 296-arc : arc
  })
  // Bisect the profile angles so different lengths of adjacent facets
  // don't skew the highlight at one end of a long rail.
  const slopes=profile.slice(1).map(([s,d],j)=>
    new T.Vector2(s-profile[j][0],d-profile[j][1]).normalize())
  for (let side=0;side<4;side++) {
    const [dx,dy]=[[1,0],[0,1],[-1,0],[0,-1]][side]
    const length=(dx ? width : height)*500, radius=(dx ? height : width)*500
    for (let j=0;j<profile.length;j++) {
      const [s,d,tint=1]=profile[j]
      const slope=slopes.at(j-1).clone().add(slopes[j] ?? slopes[0]).normalize()
      const half=length-s, edge=radius-s
      // Relieve both ends of each rail so the diagonal cuts meet in a
      // shallow V. Keep the shoulder behind the glass square.
      for (const u of [-half,-half+.85,half-.85,half]) {
        const joint=Math.abs(u)===half && d>16
        const a=pos.length/3, tone=tint*(joint ? .53 : 1)
        pos.push((dx*u+dy*edge)*.001,(dy*u-dx*edge)*.001,((joint ? .22 : 0)-d)*.001)
        const cut=joint ? slope.x*.22/.85 : 0
        const along=Math.sign(u)*cut, across=slope.y-cut
        const n=new T.Vector3(dx*along+dy*across,dy*along-dx*across,-slope.x)
        n.normalize().toArray(normals,normals.length)
        uv.push(.5+u/1024,side*.25+(6+distance[j])/640)
        colors.push(tone,tone,tone)
        if (j && u!==-half) index.push(a-5,a-1,a-4,a-4,a-1,a)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(index)
  return g
}

function backing(g) {
  box(g,mat('oak',{color:0x564c47}),0,0,.010,width-.170,height-.170,.014).name='Recessed mirror backing'
  // Each spacer runs from the tilted backing to the flat wall. Express
  // room z=2.660 in the tilted coordinates to fit all four rear corners.
  const n=new T.Vector3(0,0,1).applyQuaternion(g.quaternion.clone().invert())
  for (const y of [-.25,.25]) {
    const geo=new T.BoxGeometry(.62,.032,.01)
    const p=geo.attributes.position
    for (let i=0;i<p.count;i++) {
      const wall=(2.66-g.position.z-n.x*p.getX(i)-n.y*(y+p.getY(i)))/n.z
      // Leave one micron of tolerance for float32 storage at the wall.
      p.setZ(i,p.getZ(i)>0 ? wall-.000001 : glassDepth)
    }
    geo.computeVertexNormals()
    mesh(g,0x514840,geo,0,y).name=y>0 ? 'Wall cleat' : 'Lower spacer'
  }
}

export function wallMirror(p) {
  // The calibrated glass centre is the pivot. The room parent reverses Z.
  const g=group(p,'Distressed silver mirror above dresser',1.8877,1.4543,2.6283)
  const normal=new T.Vector3(-.00291,-.02884,-.99958).normalize()
  g.rotation.set(Math.asin(normal.y),Math.atan2(-normal.x,-normal.z),0,'YXZ')
  const frame=mesh(g,agedWood(),moulding(),0,0,glassDepth)
  frame.name='Mitred wood frame with stepped silver beads'
  frame.userData.planarBake=true
  backing(g)
  const glass=mesh(g,'chrome',new T.PlaneGeometry(width-.18,height-.18))
  glass.name='Silvered mirror glass'
  glass.rotation.y=Math.PI
  mirror(glass)
  return g
}
