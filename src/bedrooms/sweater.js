import { Float32BufferAttribute, Vector2 } from 'three'
import { group, mat } from '../kit.js'
import { sheet, tau } from '../common/forms.js'

const { sin, cos, exp, hypot, min, max } = Math
const bell = x => exp(-x*x)

// Give the end faces independent normals and planar UVs. The knit on the
// side of each tube already has a welded normal across its texture seam.
function finish(obj,n,colors,cap) {
  const geo=obj.geometry, {position,normal,uv}=geo.attributes
  const points=[...position.array], tex=[...uv.array], faces=[...geo.index.array]
  for (const start of [0,position.count-n-1]) {
    const base=points.length/3
    for (let i=start;i<start+n;i++) {
      const x=position.getX(i), z=position.getZ(i)
      points.push(x,position.getY(i),z)
      tex.push(x,z)
      const tint=.8*colors[3*i]
      colors.push(tint,tint,tint)
    }
    cap((a,b,c)=>faces.push(base+a,base+(start ? c : b),base+(start ? b : c)))
  }
  geo.setIndex(faces)
  geo.setAttribute('position',new Float32BufferAttribute(points,3))
  geo.setAttribute('uv',new Float32BufferAttribute(tex,2))
  geo.setAttribute('color',new Float32BufferAttribute(colors,3))
  geo.deleteAttribute('normal')
  geo.computeVertexNormals()
  geo.attributes.normal.array.set(normal.array)
}

// Chair-local millimetres. Trace the inside of the pullover from the hanging
// waistband over the curved rim to the neck on the seat side. Each course has
// height, depth, half-width, lateral shift, bow, outer loft Y/Z, slack and tint.
const courses = [
  [356,266,150, 8,46, -3, 6, .83,.91],
  [359,264,152, 8,46, -2,10, .83,1.09],
  [365,263,153, 8,46,  0,11, .84,.84],
  [394,262,154, 9,46,  0,11, .90,.87],
  [398,263,155, 9,46,  0, 9, .91,.64],
  [402,262,156, 9,46,  0,13, .93,1.03],
  [416,260,159,10,46,  0,18, .96],
  [449,258,162,11,47,  0,20,1],
  [490,257,163,12,48,  0,19,1],
  [537,255,165,12,48,  0,18,1],
  [587,254,167,11,48,  0,19,1],
  [637,253,168,10,47,  0,20,1],
  [686,253,168, 8,46,  0,19, .98],
  [737,254,166, 6,45,  0,18, .92],
  [783,256,165, 5,45,  0,17, .82],
  [825,260,165, 4,45,  0,16, .66],
  [861,266,166, 3,46,  0,15, .42],
  [890,274,167, 2,47,  0,13, .25],
  [917,280,169, 1,48,  1,12, .12],
  [938,285,171, 0,49,  2,11, .05],
  [950,287,174, 0,51,  3,10, .02],
  [954,287,175, 0,54,  6, 9,  0],
  [957,284,175, 0,54, 10, 6,  0],
  [958,281,175, 0,54, 12, 0,  0],
  [957,277,175, 0,54, 10,-6,  0],
  [953,273,174, 0,54,  6,-10, 0],
  [939,269,173,-1,55,  3,-13,.09],
  [912,258,171,-2,55,  1,-16,.25],
  [878,243,169,-3,54,  0,-18,.51],
  [849,227,165,-5,53,  0,-19,.70],
  [845,226,164,-5,53,  0,-17,.70,.73],
  [840,224,163,-5,53,  0,-19,.70,.94],
  [827,218,160,-5,52, -2,-17,.70,.89],
  [824,217,159,-5,52, -4,-12,.70,1.07]
]

function body(g,knit) {
  const n=32, count=2*n+4, last=courses.length-1, colors=[]
  let length=0
  const cloth=sheet(g,knit,count,last,(u,v,i,j)=>{
    const [h,d,w,c,bow,dy,dz,slack,band=1]=courses[j]
    if (!i && j) length+=hypot(h-courses[j-1][0],d-courses[j-1][1])
    // Across the outer face, around the side seam, back along the lining.
    i%=count
    const edge=i===n+1 || i===count-1
    const s=max(-1,min(1,2*min(i,count-2-i)/n-1))
    const layer=edge ? .5 : i<=n ? 1 : 0
    const seat=j>23, fall=(958-h)/600
    const a=13*s+1.25*sin(5*fall+2*s)+1.3*fall
    const wave=sin(a)+.52*cos(1.75*a+3*fall)+.29*sin(29*s-5*fall)
    const tuck=bell((s-.45+.25*fall)/.11)*bell((fall-.35)/.28)
    const crease=slack*(6.8*wave-7*tuck+2.4*sin(8*s+22*fall))
    // The weight of the sleeve draws this side towards the lumbar shell.
    const pull=seat ? 0 : max(0,-s)*slack
    const seam=edge ? .5+.16*hypot(dy,dz) : 0
    const x=c+s*(w+seam)+slack*2.4*sin(5*s+5*fall)+29*pull
    const bend=(x/190)**2
    const collar=seat ? 40*bell((s+.08)/.41)*max(0,(900-h)/76) : 0
    const sag=seat ? 0 : fall**2*(17*s+8*sin(5*s-.6)+7*s*s)
    const rise=(8*bend+.26*min(1,Math.abs(x)/10))*max(0,(h-820)/138)
    const loft=.5+(layer-.5)*(1-.44*s**16)
    const puff=1+.09*sin(12*s+4*fall)+.07*cos(23*s-3*fall)
    const y=h+rise+sag+collar+slack*3*sin(a-4*fall)+dy*loft*puff
    const z=d-bow*bend+crease+dz*loft*puff*(1-.3*s**4)-33*pull**2
    const tint=band*(edge ? .62 : 1)*(.87+.13*layer+.012*crease-.11*tuck)
    colors.push(tint,tint,tint)
    return [x/1000,y/1000,z/1000,u*.79,length/1000]
  },1,1,true)
  cloth.name='Dropped hem and turned crew neck'
  // Stitch each end across its width so that the folds in the band also
  // carry through the narrow bottom edge.
  finish(cloth,count,colors,tri=>{
    tri(0,count-1,count-2)
    for (let i=0;i<n;i++) {
      const k=count-2-i
      tri(i,k,i+1)
      tri(i+1,k,k-1)
    }
    tri(n,n+2,n+1)
  })
}

// Height, centre X/Z, flattened radii and the Z slope across each arm.
// The near sleeve falls back across the side of the lower panel. The other
// is tucked down the seat side, with a gathered elbow above the cushion.
const near = [
  [915,-113,267,19, 2, .30],[899,-114,271,34, 5, .32],
  [877,-118,268,42, 8, .34],[849,-123,262,47,11, .37],
  [811,-130,255,48,14, .42],[776,-138,248,47,16, .46],
  [743,-144,245,46,18, .52],[706,-150,240,46,20, .55],
  [673,-154,233,47,22, .59],[651,-157,226,46,23, .62],
  [633,-160,221,44,24, .61],[607,-162,218,45,25, .62],
  [573,-162,216,46,25, .57],[537,-159,218,45,26, .53],
  [500,-155,223,44,25, .48],[465,-151,228,43,24, .45],
  [437,-148,233,43,25, .42],[418,-145,238,42,24, .39],
  [405,-144,240,38,22, .38],[400,-144,241,33,18, .38],
  [396,-144,241,34,19, .38],[351,-140,245,33,18, .37],
  [348,-140,245,32,17, .37],[347,-140,245,29,14, .37],
  [352,-140,245,27,12, .37],[373,-142,243,24,10, .37]
]
const tucked = [
  [930,111,237,22, 3,-.33],[917,115,222,45,10,-.34],
  [897,117,203,56,13,-.37],[868,118,179,61,15,-.40],
  [838,118,161,62,17,-.38],[805,119,151,60,19,-.36],
  [769,121,144,56,21,-.33],[727,125,138,53,20,-.32],
  [695,127,134,54,22,-.32],[672,125,128,55,23,-.27],
  [655,118,126,52,25,-.23],[629,106,123,49,24,-.21],
  [602, 94,119,51,24,-.21],[583, 84,115,51,26,-.18],
  [566, 75,113,48,25,-.12],[552, 68,111,45,24,-.08],
  [546, 65,110,37,18,-.06],[541, 63,110,38,19,-.06],
  [498, 53,109,35,17,-.04],[495, 52,109,34,16,-.04],
  [494, 52,109,31,13,-.04],[500, 54,109,28,11,-.04],
  [519, 58,109,25, 9,-.04]
]

function sleeve(g,knit,rows,n) {
  const rear=rows===near, colors=[], last=rows.length-1
  let length=0
  const arm=sheet(g,knit,n,last,(u,v,i,j)=>{
    const [y,x,z,w,r,slope]=rows[j]
    if (!i && j) length+=hypot(y-rows[j-1][0],x-rows[j-1][1],z-rows[j-1][2])
    const cuff=j>=last-6, inside=j>last-2
    const a=tau*u, t=min(j,last-6), twist=.39*t+(rear ? .7 : 2.5)
    const ease=min(1,j/3,last-j)
    const gather=ease*(sin(3*a+twist)+.56*sin(5*a-1.4*twist)+.36*cos(8*a+.3*t))
    const fold=1+(cuff ? .035 : .085)*gather
    const dx=-w*sin(a)*fold
    const lift=ease*((cuff ? 5 : min(6,j))*sin(a+.3*twist)+2.2*sin(3*a-twist))
    const tint=(inside ? .48 : j===last-6 ? .63 : cuff ? .86 : 1)+.052*gather
    colors.push(tint,tint,tint)
    return [(x+dx)/1000,(y+lift)/1000,(z+slope*dx+r*cos(a)*fold)/1000,u*.25,length/1000]
  },1,1,true)
  arm.name=rear ? 'Hanging sleeve and turned cuff' : 'Sleeve tucked inside backrest'
  finish(arm,n,colors,tri=>{
    for (let i=1;i<n-1;i++) tri(0,i+1,i)
  })
}

export function sweater(parent,id) {
  if (id!=='C') return
  const chair=parent.getObjectByName('Desk chair C')
  const g=chair ? group(chair,'Charcoal pullover') : group(parent,'Charcoal pullover',3.149,.009,.89)
  const knit=mat('wool',{color:0x303137,roughness:.97,vertexColors:true,normalScale:new Vector2(.6,.6)})
  body(g,knit)
  sleeve(g,knit,near,24)
  sleeve(g,knit,tucked,20)
  return g
}
