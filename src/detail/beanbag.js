import * as T from 'three'
import { block, group, mat, mesh } from '../kit.js'

// Sections of the loose upper panel, in mm, from the high shoulder to the
// dropped end. Each row gives X, then Z at the near edge, the two tucks and
// the sofa edge. The remaining values are heights across that section.
// Keep the tucks independent. One doubles back across the seat, while the
// other runs out against the sectional before reaching the end of the bag.
const sections = [
  [ 375, -63,106,174,205, 181,188,195,201,202,203,204,204,204,205,205,204,204,203,201,196,186],
  [ 329,-134,150,212,254, 187,211,228,233,236,234,228,231,236,237,234,235,236,236,232,217,201],
  [ 278,-184,195,260,290, 192,212,235,244,252,253,246,244,251,257,258,252,246,243,241,231,211],
  [ 216,-223,218,291,315, 187,216,236,247,257,260,242,237,264,282,284,265,250,244,242,228,212],
  [ 155,-270,212,314,336, 184,216,239,253,257,249,221,215,262,283,277,266,243,234,234,221,212],
  [  92,-289,186,305,349, 183,217,244,252,243,238,198,178,242,273,273,259,228,218,228,231,211],
  [  30,-271,136,271,347, 178,214,240,249,238,230,171,141,216,255,264,251,211,196,236,242,208],
  [ -29,-233, 87,237,331, 170,211,239,238,237,211,154,133,204,239,255,249,188,163,244,255,206],
  [ -86,-198, 39,201,303, 172,220,236,235,240,201,155,147,193,234,250,234,178,157,229,246,193],
  [-135,-179,-16,140,279, 168,208,224,236,224,193,156,142,205,225,225,219,155,146,222,263,202],
  [-166,-162,-33,111,263, 165,202,212,219,204,168,136,126,202,220,222,220,159,151,248,278,215],
  [-195,-146,-11,126,251, 168,192,202,199,185,155,128,122,195,221,227,212,166,158,267,297,231],
  [-228,-135, 40,154,238, 170,195,202,196,188,153,132,127,198,227,226,209,165,182,275,297,246],
  [-263,-119, 80,167,222, 171,203,211,202,199,179,147,152,205,231,231,209,175,204,266,291,246],
  [-307, -95, 80,142,206, 180,214,223,211,215,191,178,191,227,237,224,211,189,201,264,288,244],
  [-352, -66, 51, 94,179, 193,224,229,228,221,207,177,180,224,233,219,182,171,184,250,282,237],
  [-403, -22, 30, 70,159, 199,226,233,233,241,240,238,238,238,232,227,212,203,217,248,273,231],
  [-458,  42, 72,105,149, 196,207,218,223,227,229,231,233,233,236,241,242,242,241,239,239,226]
]

// Clamped cubic B-spline. A common parameter along each crease lets the
// tessellation follow the fabric as it turns through the deep, narrow folds.
function spline(points,t) {
  const i=Math.floor(t), a=t-i, b=1-a
  const p=points[Math.max(0,i-1)],q=points[i]
  const r=points[Math.min(i+1,points.length-1)],s=points[Math.min(i+2,points.length-1)]
  return q.map((v,j)=>(b*b*b*p[j]+(4-6*a*a+3*a*a*a)*v+
    (4-6*b*b+3*b*b*b)*r[j]+a*a*a*s[j])/6)
}

const {sin,cos,exp,hypot}=Math
const bell=x=>exp(-x*x)
function section([x,front,a,b,back,...heights]) {
  const z=[0,.17,.39,.63,.81,.92,.975].map(t=>front+(a-front)*t)
  for(const t of [.05,.17,.36,.62,.84,.975]) z.push(a+(b-a)*t)
  for(const t of [.05,.32,.69,1]) z.push(b+(back-b)*t)
  return heights.map((y,i)=>{
    const v=(z[i]-front)/(back-front)
    const round=(1-v)**3+v**3
    const dx=(28*bell((x+450)/82)-28*bell((x-375)/105))*round
    return [x+dx,y,z[i]]
  })
}

// Short compression folds, each with a turned-up bank on the slack side.
// Centre X/Z, direction, length scale, width, depth, curvature.
const gathers=[
  [183,  90, 2.08,125,24,12, 25],
  [119, 146, 1.08, 84,19,13,-27],
  [ 34,  75,  .03, 76,22,10, 19],
  [  7, -62, 2.68,101,23, 9, 11],
  [-54, -23,  .07, 91,23,21,-24],
  [-92, -96,  .44, 85,15,13,  4],
  [-168,-87, 2.06, 82,17,18, 14],
  [-228,-10, 1.84, 65,18,10,-14],
  [-333,  1, 1.09, 70,19,22, 14],
  [-104,259,  .58, 77,19,30, 14],
  [-361,157, 1.14, 58,18,29,-13],
  [  57,273, 1.24, 73,16,15, -6]
]
function drape(x,z,u,v) {
  let relief=0
  for(const [cx,cz,angle,length,width,depth,bend] of gathers) {
    const a=x-cx,b=z-cz,c=cos(angle),s=sin(angle)
    const along=(a*c+b*s)/length
    const across=(b*c-a*s+bend*along*along)/width
    relief+=depth*bell(along)*(.48*bell((across-1.6)/1.6)-bell(across))
  }
  // The loose flap is itself doubled over, with a crease down the fold.
  const line=v-.59-.023*sin(19*u)
  relief+=bell((u-.48)/.23)*(8*bell((line-.058)/.053)-17*bell(line/.03))
  // Short bridges of filling interrupt both channels. The high fold
  // turns across the seat, then flattens out into the front roll.
  relief+=bell((v-.783)/.114)*(25*bell((u-.403)/.114)+14*bell((u-.912)/.085))
  relief+=bell((v-.45)/.076)*(24*bell((u-.46)/.093)+15*bell((u-.745)/.101))
  relief+=17*bell((v-.48)/.204)*bell((u-.659)/.12)
  relief-=13*bell((v-.31)/.13)*bell((u-.701)/.078)+14*bell((v-.555)/.10)*bell((u-.355)/.046)
  return relief+4.5*sin(.024*x+.018*z)*cos(.031*z)+
    2.8*cos(.057*x-.038*z)*sin(.032*z+.021*x)+1.4*sin(.089*x-.044*z)*cos(z*.087)
}

// Radial offsets, fractions of the panel-edge height and the spread of
// the filling towards the floor. The small turned-in seam sits just above
// the undercut of the heavier, overhanging roll.
const skirt = [
  [ 15,.93,0],[ 25,.83,0],[ 28,.765,0],[ 26,.741,0],
  [ 28,.72,0],[ 25,.65,0],[ 17,.58,0],[ 7,.551,.04],
  [  0,.52,.16],[ 2,.465,.34],[ 10,.34,.69],[ 15,.21,.96],
  [  7,.096,1],[-11,.027,1],[-37,0,.96]
]

export function floorCushion(p,f) {
  const g=group(p,'Ivory fleece floor nest',f.x,.009,f.z,f.yaw)
  const nx=72,nz=54,stride=nz+1
  const positions=[],uv=[],colors=[],indices=[],edge=[]
  const ca=cos(f.yaw),sa=sin(f.yaw)
  function vertex(x,y,z,u,v,tint=1) {
    x*=f.w/896
    y*=f.h/283
    z*=f.d/634
    // Pack the loose fabric against the upholstered front without cutting
    // a plane through it. The soft limit also preserves the tangent there.
    const gap=f.x+x*ca+z*sa-f.side
    if(gap<.042) {
      const shift=.042*exp(gap/.042-1)-gap
      x+=ca*shift
      z+=sa*shift
    }
    positions.push(x,y,z)
    uv.push(u,v)
    colors.push(tint,tint,tint)
    return positions.length/3-1
  }
  function quad(a,b,c,d) {
    indices.push(a,b,c,c,b,d)
  }
  for(let i=0;i<=nx;i++) {
    const u=i/nx, row=section(spline(sections,u*(sections.length-1)))
    for(let j=0;j<=nz;j++) {
      const v=j/nz
      const [x,h,z]=spline(row,(row.length-1)*v)
      const y=h+drape(x,z,u,v)
      const nap=.985+.014*sin(x*.033+cos(.058*z))*cos(.043*z-.011*x)-.068*bell((y-144)/37)
      const k=vertex(x,y,z,.55*x*.001-.45*u*f.w,-.55*z*.001-.45*v*f.d,nap)
      if(i&&j)quad(k-stride-1,k-1,k-stride,k)
      if(i===0||i===nx||j===0||j===nz)edge[k]=[x,y,z]
    }
  }

  // Follow the panel boundary counterclockwise as seen from above.
  const rim=[]
  for(let i=0;i<nx;i++)rim.push(stride*i)
  for(let j=0;j<nz;j++)rim.push(stride*nx+j)
  for(let i=nx;i>0;i--)rim.push(stride*i+nz)
  for(let j=nz;j>0;j--)rim.push(j)
  const base=vertex(0,0,0,0,0), last=skirt.length
  let length=0,foot,previous
  const weld=[]
  for(let i=0;i<=rim.length;i++) {
    const k=rim[i%rim.length]
    const [x,y,z]=edge[k]
    if(i) {
      const [a,b,c]=edge[rim[i-1]]
      length+=hypot(x-a,y-b,z-c)*.001
    }
    const top=vertex(x,y,z,length,0,colors[3*k])
    weld.push([k,top])
    // The broad skirt needs only half as many samples as the upper panel.
    // Join each pair of edges to a single span, without T-junctions.
    if(i%2)continue
    const r=hypot(x,z),dx=x/r,dz=z/r
    const spread=72*bell((x+214)/152)*bell((z+150)/147)
    const lip=bell((x-64)/84)*bell((z+262)/81)
    const shift=4*sin(.022*x+.012*z)+2*cos(.058*z-.025*x)+13*bell((x+367)/143)
    let distance=0, prev=0, h0=y
    for(let j=0;j<last;j++){
      const [out,t,w]=skirt[j], s=sin(Math.PI*t)
      const h=y*t+s*(shift+24*lip)
      const ripple=3.5*sin(.033*x+.026*z+5*t)+2*cos(.047*x-.044*z+7*t)
      const pinch=bell((t-.44)/.2)
      const seam=j===3 ? 1.4-3*lip : 0
      const d=out+spread*w+s*ripple+pinch*7*cos(.014*x-.013*z)+seam-
        6*bell((x-5)/14)*lip*bell((t-.825)/.175)
      distance+=hypot(d-prev,h-h0)*.001
      prev=d
      h0=h
      const id=vertex(x+d*dx,h,z+d*dz,length,-distance,j===3 ? .96-.36*lip : 1)
      if(i&&j===0){
        const mid=weld[i-1][1]
        indices.push(previous,previous+1,mid, mid,previous+1,id, mid,id,top)
      } else if(i)quad(previous+j,previous+j+1,id-1,id)
    }
    // The flat underside has a separate planar cut in the fabric.
    const ax=positions[3*(top+last)],az=positions[3*(top+last)+2]
    const id=positions.length/3
    positions.push(ax,0,az)
    colors.push(1,1,1)
    uv.push(ax,az)
    if(i)indices.push(id,foot,base)
    foot=id
    previous=top
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  // UV cuts around the crown and down the skirt share smooth shading.
  const n=geometry.attributes.normal
  function join(a,b) {
    const sum=new T.Vector3().fromBufferAttribute(n,a).add(new T.Vector3().fromBufferAttribute(n,b)).normalize()
    n.setXYZ(a,sum.x,sum.y,sum.z)
    n.setXYZ(b,sum.x,sum.y,sum.z)
  }
  for(let j=0;j<=last;j++)join(weld[0][1]+j,weld.at(-1)[1]+j)
  for(const [a,b] of weld.slice(0,-1))join(a,b)
  n.copyAt(weld.at(-1)[1],n,weld[0][1])
  mesh(g,mat('terry',{color:0xf8f5ed,vertexColors:true}),geometry)
  block(g,0,f.h/2,0,f.w*.77,f.h,f.d*.76)
}
