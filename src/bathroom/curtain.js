import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { block, group, mat, mesh, rod } from '../kit.js'
import { pi, tau, sheet, turn } from '../common/forms.js'
import { baths } from '../layout.js'

const { sin, cos } = Math
const { lerp, smoothstep } = T.MathUtils
const chrome = mat('chrome', { roughness:.21, metalness:.89 })
const satin = mat('steel', { roughness:.34 })
const fabric = mat('cotton', {
  color:0xf2f6f8, roughness:.59, normalScale:new T.Vector2(.14,.14),
  vertexColors:true, side:T.DoubleSide
})

// Local origin at the south socket. In the vanity mirror the panel is
// gathered at this end of the rail, leaving the niche in view to the north.
const eyes = [-.164, -.132, -.112, -.093, -.072, -.048, -.027]
// Travel of each ring away from the gathered end in the resting pose.
// The leading edge is measured against the curb in the view at 2:15.
const travel = [.363,.304,.239,.174,.110,.050,0]
const lip = .008, top = -.032, drop = 1.83

function rail(g, length) {
  rod(g,satin,0,0,-length,0,0,0,.0125,.0125,24)
  for (const end of [0,-length]) {
    const socket = turn(g,chrome,0,0,end,[
      [.028,0],[.028,.003],[.026,.005],[.017,.007],
      [.0155,.009],[.0155,.019],[.014,.0205],[.0124,.0205]
    ],24)
    socket.rotation.x = end ? pi/2 : -pi/2
  }

}

function hardware(g) {
  const pieces=new T.Group()
  // The wire bears on the crown of the rod. Its lower loop passes
  // through the top of the eyelet, offset towards the dry side.
  const path = new T.CatmullRomCurve3([
    [0,.014], [.014,.008], [.019,-.005], [.017,-.025],
    [.015,-.041], [lip,-.0462], [-.002,-.042], [-.016,-.020],
    [-.019,-.005], [-.014,.008]
  ].map(([x,y])=>new T.Vector3(x,y,0)),true)
  const wire = new T.TubeGeometry(path,24,.0015,6,true)
  // The polygonal rod and bent wire meet at the inside of the crown.
  // Seat the straight facets without disturbing the lower eyelets.
  const crown=wire.attributes.position
  for(let i=0;i<crown.count;i++){
    const y=crown.getY(i)
    crown.setY(i,y+.000037*smoothstep(y,-.018,0))
  }
  const uv = wire.attributes.uv, perimeter = path.getLength()
  for (let i=0; i<uv.count; i++)
    uv.setXY(i,uv.getX(i)*perimeter,uv.getY(i)*tau*.0015)
  for (const z of eyes) {
    mesh(pieces,chrome,wire,0,0,z).name = 'Oval shower ring'
    const eye = turn(pieces,chrome,lip,-.048,z,[
      [.0045,-.0012],[.0068,-.0012],[.0075,-.0005],[.0075,.0005],
      [.0068,.0012],[.0045,.0012],[.0045,-.0012]
    ],12)
    eye.rotation.z = -pi/2
    eye.name = 'Rolled eyelet'
  }
  // All the rings share a single draw call. Their eyelets follow them
  // rigidly, even while the fabric between adjacent eyelets is bending.
  const geo=mergeGeometries(pieces.children.map(obj=>{
    obj.updateMatrix()
    return obj.geometry.clone().applyMatrix4(obj.matrix)
  }))
  const position=geo.attributes.position.setUsage(T.DynamicDrawUsage)
  const stride=position.count/eyes.length, original=position.array.slice()
  mesh(g,chrome,geo).name='Seven sliding rings and rolled eyelets'
  geo.computeBoundingBox()
  geo.boundingBox.min.z-=travel[0]
  geo.boundingSphere=geo.boundingBox.getBoundingSphere(new T.Sphere())
  return amount=>{
    for(let i=0;i<eyes.length;i++){
      const shift=travel[i]*(amount-1)
      for(let j=i*stride;j<(i+1)*stride;j++)position.setZ(j,original[3*j+2]+shift)
    }
    position.needsUpdate=true
  }
}

// One half pleat, from the punched heading back into the shower.
// The stiff tape opens out below the rings. Heights include the doubled
// hems and two shallow horizontal packing creases visible on the return.
const half = [
  // depth fraction, header distance, free width as a fraction of pitch
  [0,.00475,.115], [0,.0075,.21], [.019,.00875,.292],
  [.11,.00925,.346], [.56,.0087,.362], [.90,.008,.379], [.98,.007,.42]
]
const heights = [
  0,.01125,.02075,.034,.036,.042,.096,.19,.29,
  .394,.406,.422,.51,.624,.739,.751,.766,.842,
  .978,1.11,1.26,1.41,1.56,1.68,1.77,1.81,1.813,1.826,drop
]

function section(h,amount) {
  const t = h/drop, release = smoothstep(h,.036,.35)
  const crease = Math.max(0,1-Math.abs(h-.406)/.012,1-Math.abs(h-.751)/.012)
  const hem = h>=1.813 || h<=.034
  const row = []
  // Unequal spacing at the rail and different amounts of slack at each
  // crest break up the long highlights without twisting the weave.
  // The lower hem hangs back towards the wall. The heading remains
  // pinned to the sliding rings while the folds slowly fan back in.
  const extension=(1-amount)*(1-.54*smoothstep(h,.182,1.918))
  const centers = eyes.map((z,i)=>z-travel[i]*extension+release*(.0026*sin(i*2.36+4*t)-.010*(1-i/(eyes.length-1))))
  const roll = (h===1.813 || h===.034) ? -.0009 : h===drop ? -.002 : 0
  for (let i=0; i<eyes.length; i++) {
    for (const side of [-1,1]) {
      const next = centers[i+side]
      const pitch = next===undefined ? .029 : Math.abs(next-centers[i])
      // Both sides converge on the same valley, even as its position drifts.
      function point(d,width) {
        const fold = i+side*d*.5, phase = fold*2.36, edge = i+side*width/pitch
        const crest = release*(.006*sin(phase+3*t)+.003*cos(fold-7*t))
        // Preserve the developed span from crest to valley: the wider
        // the pitch between rings, the shallower the corresponding fold.
        const depth = Math.sqrt(.066**2+.012**2-.25*pitch*pitch)
          +.002*sin(phase)+release*(.001*cos(fold+5*t)+extension*.003*sin(fold+7*t))
        const ripple = release*(.0015*sin(phase+h*12+d*3)+.0008*cos(edge*9+h*17))
        const pinch = crease*(.0018+.0014*cos(edge*2.8+h*6))
        const x = lip + crest*(1-.65*d) - depth*d + ripple + (roll+pinch)*(1-2*d)
        const sag = .005*d + t*t*(.006*cos(phase)+.002*sin(edge*3))
        const wrinkle = release*.006*sin(3*edge+2*h)
        row.push([x,top-h-sag+wrinkle,centers[i]+side*width,d,hem])
      }
      for (let j=0; j<half.length; j++) {
        const [d,fixed,free] = half[side<0 ? half.length-1-j : j]
        point(d,lerp(fixed,free*pitch,release))
      }
      if (side>0 && next!==undefined) point(1,pitch*.5)
    }
  }
  return row
}

function drape(g) {
  const rows = heights.map(h=>section(h,0)), n = rows[0].length-1
  // UVs follow the developed width of the sheet, including hidden returns.
  const width = [0], relaxed = section(.6,1)
  for (let i=1; i<=n; i++) {
    const a=relaxed[i-1], b=relaxed[i]
    width.push(width[i-1]+Math.hypot(b[0]-a[0],b[2]-a[2]))
  }
  const tint = []
  const cloth = sheet(g,fabric,n,rows.length-1,(u,v,i,j)=>{
    const [x,y,z,d,hem] = rows[j][i]
    const cool = d*.095 + (hem ? .042 : 0)
    tint.push(1-cool,1-cool*.47,1-cool*.12)
    return [x,y,z,width[i],drop-heights[j]]
  })
  cloth.name = 'Gathered shower curtain'
  const geo = cloth.geometry
  geo.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  // Each rolled rim conceals the four corners of a 9.5 mm cutout.
  const stride = 2*half.length+1
  const index = Array.from(geo.index.array)
  for (let i=eyes.length-1; i>=0; i--)
    index.splice(6*(n+stride*i+half.length-1),6)
  geo.setIndex(index)
  // Five rest shapes keep the fabric length nearly constant throughout
  // gathering. Use the same swept bounds for shadow and reflection passes.
  const position=geo.attributes.position.setUsage(T.DynamicDrawUsage)
  geo.attributes.normal.setUsage(T.DynamicDrawUsage)
  const frames=[position.array.slice()]
  geo.computeBoundingBox()
  for(let a=1;a<=4;a++){
    const frame=new Float32Array(position.array.length)
    let k=0
    for(const h of heights)for(const [x,y,z] of section(h,a/4)){
      frame[k++]=x; frame[k++]=y; frame[k++]=z
    }
    frames.push(frame)
    geo.boundingBox.union(new T.Box3().setFromArray(frame))
  }
  geo.boundingSphere=geo.boundingBox.getBoundingSphere(new T.Sphere())
  return amount=>{
    const index=Math.min(3,Math.floor(4*amount)), f=4*amount-index
    const a=frames[index],b=frames[index+1]
    for(let k=0;k<a.length;k++)position.array[k]=a[k]+(b[k]-a[k])*f
    position.needsUpdate=true
    geo.computeVertexNormals()
  }
}

export function buildCurtain(parent) {
  const {x,z0,z1,h} = baths.showerOpening
  const g = group(parent,'Shower curtain and rail',x+.018,h-.069,z1)
  rail(g,z1-z0)
  const panel=group(g,'Moving shower screen')
  const hang=hardware(panel),fold=drape(panel)
  panel.userData.dynamic=true
  // Only the tightly packed return persists in the walking lane.
  block(g,-.024,-.96,-.099,.075,1.8,.181)
  const motion=panel.userData.fold={
    id:'shower',amount:-1,
    set(t){
      if(t===motion.amount)return
      motion.amount=t
      fold(t)
      hang(t)
    },
    follow(eye){
      const distance=Math.abs(eye.x-g.position.x)
      const reach=smoothstep(eye.y,.24,1.08)*(1-smoothstep(eye.y,1.9,2.29))*
        smoothstep(eye.z,z0-.36,z0+.08)*(1-smoothstep(eye.z,z1-.035,z1+.16))
      motion.set(reach*(1-smoothstep(distance,.247,.766)))
    }
  }
  motion.set(0)
  return g
}
