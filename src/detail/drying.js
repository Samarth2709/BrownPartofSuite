import * as T from 'three'
import {group, mat, mesh} from '../kit.js'
import {signed, tau} from '../common/forms.js'

const {sin, cos, min, max, hypot} = Math
const mix = (a,b,t) => a+(b-a)*t

// Interpolate all the measurements of a section together. Limit the
// tangents at extrema, particularly where a fold flattens on the lid.
function section(rows,t) {
  const i = min(Math.floor(t),rows.length-2), f=t-i
  const a=rows[max(0,i-1)], b=rows[i], c=rows[i+1], d=rows[min(i+2,rows.length-1)]
  const slope=(u,v)=>u*v>0 ? 2*u*v/(u+v) : 0
  return b.map((x,j)=>{
    const y=c[j], m=slope(x-a[j],y-x), n=slope(y-x,d[j]-y)
    return mix(x,y,f*f*(3-2*f)) + f*(1-f)*mix(m,-n,f)
  })
}

// One indexed mesh per textile. The longitude follows the yarn over the
// return inside a cuff. The UV cut runs along the concealed underside.
function jersey(g,name,key,color,x=0) {
  const xyz=[], rgb=[], uv=[], ids=[], cuts=[]
  function strip(n,rows,mark) {
    const start=xyz.length/3, firstIndex=ids.length, length=new Float32Array(n+1)
    for(let j=0;j<rows.length;j++) {
      let arc=0
      for(let i=0;i<=n;i++) {
        const [a,b,c,tint]=rows[j][i%n], k=xyz.length/3
        const dist=l=>hypot(a-xyz[3*l],b-xyz[3*l+1],c-xyz[3*l+2])
        if(i) arc+=dist(k-1)
        if(j) length[i]+=dist(k-n-1)
        xyz.push(a,b,c)
        uv.push(.001*arc,.001*length[i])
        rgb.push(tint,tint,tint)
        if(i && j) {
          const l=k-n-2
          ids.push(l,l+1,k-1, k-1,l+1,k)
        }
      }
      cuts.push([start+j*(n+1),start+j*(n+1)+n])
    }
    // Close the pinched ends in their own UV plane. A fan would cut
    // across the valleys in the folded edge.
    for(const last of [false,true]) {
      const s=xyz.length/3
      const end=last ? rows.at(-1) : rows[0]
      const outline=end.map(([a,b,c,tint,u=b,v=c])=>{
        xyz.push(a,b,c)
        uv.push(u*.001,v*.001)
        rgb.push(tint,tint,tint)
        return new T.Vector2(u,v)
      })
      for(const [a,b,c] of T.ShapeUtils.triangulateShape(outline,[])) {
        if(last) ids.push(s+a,s+b,s+c)
        else ids.push(s+a,s+c,s+b)
      }
    }
    // Replace two cells with the same surface in faded, unlettered ink.
    // Keep the print flush even when seen almost edge-on.
    if(mark) {
      const [row,col]=mark, dye=new T.Color(color), ink=new T.Color(0xd4bf9e)
      for(let j=0;j<2;j++) {
        const s=xyz.length/3, k=start+row*(n+1)+col+j
        for(const l of [k,k+1,k+n+1,k+n+2]) {
          xyz.push(xyz[l*3],xyz[l*3+1],xyz[l*3+2])
          uv.push(uv[l*2],uv[l*2+1])
          rgb.push(ink.r/dye.r,ink.g/dye.g,ink.b/dye.b)
        }
        ids.splice(firstIndex+(row*n+col+j)*6,6,s,s+1,s+2,s+2,s+1,s+3)
        ink.multiplyScalar(.75)
      }
    }
  }
  function finish() {
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz.map(v=>v*.001),3))
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(ids)
    geo.computeVertexNormals()
    const normal=geo.attributes.normal, v=new T.Vector3(), w=new T.Vector3()
    for(const [a,b] of cuts) {
      v.fromBufferAttribute(normal,a).add(w.fromBufferAttribute(normal,b)).normalize()
      normal.setXYZ(a,v.x,v.y,v.z)
      normal.setXYZ(b,v.x,v.y,v.z)
    }
    mesh(g,mat(key,{color,vertexColors:true}),geo,x).name=name
  }
  return {strip,finish}
}

// Stations in mm along the cover, read from back to front. The three
// ridges converge and change height independently. The underside stays
// flat where it bears weight, with turned edges over the vent slots.
function folds(cloth,stations,steps,divisions=2,mark) {
  const rows=[]
  for(let j=0;j<=steps;j++) {
    const [x,back,front,base,a,b,c,d,e]=section(stations,j*(stations.length-1)/steps)
    const depth=front-back, pinch=sin(.047*x), pull=cos(.032*x+.9)
    const ease=min(1,j/4,(steps-j)/4,(x-stations[0][0])/32)
    const profile=[
      [.50,base,.63],[.06,base,.65],[.01,base+.6,.77],[0,mix(base,a,.43),.89],
      [.05,mix(base,a,.84),.96],[.14+.038*pull,a,1],[.26+.031*pinch,b,.55],
      [.36+.043*pull,c*.95,.98],[.47+.034*pinch,c,1],[.57+.04*pull,d,.51],
      [.68+.043*pinch,mix(d,e,.86),.96],[.80+.046*pull,e,1],
      [.93,mix(base,e,.72),.98],[1,mix(base,e,.43),.91],
      [.99,base+.6,.75],[.94,base,.64],[.50,base,.63]
    ]
    const ring=[]
    for(let i=0;i<16*divisions;i++) {
      const [s,h,tint]=section(profile,i/divisions)
      const z=back+s*depth, lift=ease*min(1,(h-base)/18)
      const drift=sin(.059*z+.013*x)
      // The rust top settles on the exposed enamel behind the grey layer.
      const seat=base*min(1,max(0,(88-z)/54))
      const tuck=cos(.13*x-.027*z+.7*drift)
      const y=h-seat+lift*(4.5*sin(.09*x+.046*z)+2.3*cos(.14*z-.054*x)+3.6*tuck)
      ring.push([x+ease*min(1,depth/92)*(6*drift+8*(s-.5)*pull),y,
        z+lift*3.2*sin(.063*x-.032*h),tint+.028*drift+lift*.07*tuck])
    }
    rows.push(ring)
  }
  cloth.strip(16*divisions,rows,mark)
}

// A folded layer with a flattened opening. Each station gives its centre,
// a vector to the edge and the loft normal to the fabric. Roll the cut
// edge back in, then let the inside darken as the two faces meet.
function cuff(cloth,path,steps,n=20) {
  const rows=[]
  const at=k=>section(path,max(0,min(steps,k))*(path.length-1)/steps)
  function ring(j,inset=0,scale=1,tint=1) {
    const [x,y,z,u,v,w,r]=at(j)
    const along=new T.Vector3().fromArray(at(j+1)).sub(new T.Vector3().fromArray(at(j-1))).normalize()
    const side=new T.Vector3(u,v,w)
    const normal=side.clone().cross(along).normalize()
    const outward=normal.clone().cross(side).normalize()
    const centre=new T.Vector3(x,y,z).addScaledVector(outward,-inset)
    const row=[]
    for(let i=0;i<n;i++) {
      const a=tau*i/n, s=-signed(sin(a),.81), q=-signed(cos(a),.74)
      const fold=sin(6*s+.4*j)+.56*cos(11*s-.37*j)+.52*sin(1.41*j+4*s)
      const ease=min(1,j/2,(steps-j)/2)
      const pleat=ease*fold+(1-ease)*.36*sin(5*s)
      const p=centre.clone().addScaledVector(side,s*(.90+.1*scale))
        .addScaledVector(normal,r*(scale*q+.50*pleat))
        .addScaledVector(along,ease*2.3*sin(4*s+.31*j))
      row.push([p.x,max(0,p.y),p.z,tint*(.91+.09*q+.12*pleat),
        r*(scale*q+.50*pleat),s*side.length()*(.90+.1*scale)])
    }
    rows.push(row)
  }
  for(let j=0;j<steps-1;j++)ring(j)
  ring(steps,5,.96,.92)
  ring(steps,4,.85,.59)
  ring(steps,3,1.04,.96)
  ring(steps)
  ring(steps,-1.1,.83,.91)
  ring(steps,.4,.63,.74)
  ring(steps,3,.47,.44)
  ring(steps,5,.27,.26)
  cloth.strip(n,rows)
}

export function drying(g,w,h) {
  const p=group(g,'Clothes on the convector',0,h)
  const grey=jersey(p,'Heathered fold under the shirt','wool',0x3d3c42,.045)
  folds(grey,[
    [153,136,174,0,4,3,6,3,4], [176,64,188,0,11,7,15,10,8],
    [236,28,181,0,12,10,18,14,17], [284,43,209,0,16,15,20,12,15],
    [343,57,201,0,11,9,16,13,23], [414,88,199,0,9,8,15,8,12],
    [454,134,187,0,4,6,8,7,4], [473,166,183,0,3,2,4,2,3]
  ],23,1)
  grey.finish()

  const rust=jersey(p,'Rust jersey with a turned neckband','cotton',0x701b0a,.045)
  folds(rust,[
    [139,101,139,0,4,3,8,4,6], [155,66,156,2,41,37,39,31,35],
    [192,35,173,9,64,48,65,44,48], [229,22,159,8,83,79,80,51,60],
    [264,8,163,10,117,92,89,61,68], [298,4,175,13,125,97,84,64,54],
    [326,9,174,13,119,83,67,48,38], [356,4,163,9,99,95,71,34,41],
    [390,8,150,9,74,59,64,45,40], [437,18,131,4,46,40,50,29,39],
    [465,5,110,0,42,24,36,25,31], [498,11,89,0,23,20,38,14,25],
    [526,7,80,0,21,14,23,16,18], [571,3,55,0,14,11,12,7,10],
    [592,6,30,0,5,4,7,3,4]
  ],46,2,[14,22])
  cuff(rust,[
    [194,44,101,0,-13,31,7], [219,73,97,5,-14,38,8],
    [252,87,88,1,-21,34,11], [282,99,86,-6,-23,36,8],
    [310,101,89,-8,-22,35,7], [336,85,105,-14,-12,28,9],
    [342,63,131,-20,-6,22,9], [363,36,170,-26,-6,12,8]
  ],19)
  cuff(rust,[
    [329,95,35,-19,-11,30,9], [351,97,50,-21,-8,32,10],
    [375,83,69,-20,-9,34,6], [388,72,84,-21,-11,34,8],
    [415,56,94,-16,-10,32,7], [439,45,78,3,-5,32,8],
    [469,32,69,5,-6,32,8]
  ],15)
  rust.finish()

  const charcoal=jersey(p,'Slate knit with a loose cuff','cotton',0x1b1c20,w-.485)
  folds(charcoal,[
    [2,88,155,0,6,4,9,4,6], [19,37,159,0,31,26,29,14,12],
    [48,20,166,0,46,33,53,18,25], [84,18,159,0,68,39,64,38,42],
    [113,26,183,0,73,52,57,26,33], [140,17,182,0,61,32,39,32,41],
    [175,30,176,0,47,37,48,27,33], [219,44,182,0,44,29,30,20,25],
    [256,43,174,0,38,32,41,27,32], [284,69,155,0,26,21,22,13,21],
    [313,79,126,0,9,5,12,4,8], [326,99,115,0,4,3,6,2,3]
  ],38)
  cuff(charcoal,[
    [43,21,105,3,3,31,6], [77,52,101,-6,-7,38,7],
    [106,61,96,1,-6,35,8], [143,56,102,13,-14,38,9],
    [187,51,105,14,-8,34,7], [231,56,106,7,-12,38,8],
    [258,47,111,15,-5,41,9], [286,28,113,17,-7,38,12]
  ],18,24)
  cuff(charcoal,[
    [114,33,116,-23,4,16,7], [144,47,140,-42,5,19,6],
    [176,44,157,-43,6,26,9], [202,37,169,-36,-2,30,6],
    [234,29,183,-19,-10,38,5], [267,21,190,-10,-20,47,4]
  ],13)
  charcoal.finish()
  return p
}
