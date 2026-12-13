import { BufferGeometry, Float32BufferAttribute, SphereGeometry, Vector3 } from 'three'
import { ball, group, mat, mesh, pipe } from '../kit.js'
import { pi, seeded, tau } from '../common/forms.js'

const { abs, cos, exp, sin, sqrt } = Math
const bell = t => exp(-t*t)
const clamp = t => Math.max(0,Math.min(1,t))

// Back of the bear bridges the lip of the rug at local z = .037.
function settle(y,z) {
  const t=clamp((z+.011)/.036), support=.015*t*t*(3-2*t)
  const h=y-support
  return support+.00016+(h>.009 ? h : Math.max(0,h+.009)**2/.036)
}

// Rejoin normals along the UV cut and around the two gathered ends.
function smoothEnds(geometry,n,k) {
  geometry.computeVertexNormals()
  const normal=geometry.attributes.normal, sum=new Vector3(), v=new Vector3()
  for(let j=0;j<=k;j++) {
    const start=j*(n+1), step=(j===0 || j===k) ? 1 : n
    sum.set(0,0,0)
    for(let i=start;i<=start+n;i+=step) sum.add(v.fromBufferAttribute(normal,i))
    sum.normalize()
    for(let i=start;i<=start+n;i+=step) normal.setXYZ(i,sum.x,sum.y,sum.z)
  }
}

// Short bent tufts break up the silhouette. Each one grows out of a real
// triangle of the stuffed surface and inherits its colour and smooth normal.
function pile(parent,cloth,panels) {
  const rng=seeded(6107), positions=[], normals=[], colors=[], uv=[]
  const a=new Vector3(), b=new Vector3(), c=new Vector3(), root=new Vector3()
  const n=new Vector3(), v=new Vector3(), along=new Vector3(), across=new Vector3()
  for(const panel of panels) {
    const {position,normal,color}=panel.attributes, ix=panel.index.array
    for(let i=0;i<ix.length;i+=3) {
      const j=ix[i], k=ix[i+1], l=ix[i+2]
      a.fromBufferAttribute(position,j)
      b.fromBufferAttribute(position,k).sub(a)
      c.fromBufferAttribute(position,l).sub(a)
      if(a.y<.022) continue
      const count=Math.floor(v.crossVectors(b,c).length()*8800+rng())
      for(let f=0;f<count;f++) {
        const r=sqrt(rng()), s=r*rng()
        root.copy(a).addScaledVector(b,r-s).addScaledVector(c,s)
        n.fromBufferAttribute(normal,j).multiplyScalar(1-r)
          .addScaledVector(v.fromBufferAttribute(normal,k),r-s)
          .addScaledVector(v.fromBufferAttribute(normal,l),s).normalize()
        if(n.y<-.52 || root.y<.021) continue
        const phi=tau*rng()
        along.set(.48+cos(phi),-.45+rng()*.7,sin(phi))
        across.crossVectors(along,n).normalize()
        along.crossVectors(n,across)
        const w=.00045+.00064*rng(), height=.001+.00145*rng()
        root.addScaledVector(n,-.00028)
        const tint=.91+rng()*.2
        for(const side of [-1,1,0]) {
          v.copy(root).addScaledVector(across,w*side)
          if(!side) v.addScaledVector(n,height).addScaledVector(along,height*1.2)
          positions.push(v.x,v.y,v.z)
          normals.push(n.x,n.y,n.z)
          const shade=tint*(side ? .95 : 1.12)
          colors.push(shade*color.getX(j),shade*color.getY(j),shade*color.getZ(j))
          uv.push(root.x+side*w,root.z+(side ? 0 : height))
        }
      }
    }
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(positions,3))
  g.setAttribute('normal',new Float32BufferAttribute(normals,3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setAttribute('color',new Float32BufferAttribute(colors,3))
  mesh(parent,cloth,g).name='Loose pile'
}

export function teddy(parent,id) {
  if(id!=='D') return
  const bear=group(parent,'Honey plush',1.5,0,1.08)
  const fur=mat('terry',{color:0xd9b180,vertexColors:true})
  const short=mat('terry',{color:0xe8cba1,vertexColors:true})
  const thread=mat('cotton',{color:0x996941})
  const panels=[]

  // Polar direction follows the length of each cutting pattern. Fold the
  // underside onto its support after shaping the stuffing and brushed nap.
  function stuffed(name,m,n,k,r,length,shape) {
    const g=new SphereGeometry(1,n,k), {position:p,uv}=g.attributes, tint=[]
    for(let i=0;i<p.count;i++) {
      const [x,y,z,shade=1]=shape(p.getX(i),p.getY(i),p.getZ(i))
      const clump=sin(267*x+153*z)*cos(329*z-197*y)+.5*sin(418*y+292*x)
      const nap=sin(82*x+60*y+97*z)*cos(56*y-114*z)
      const wear=shade*(1+.055*clump+.063*nap)
      tint.push(wear,wear*(1+.016*nap),wear*(1+.048*nap))
      const rough=m===fur ? .00085 : .00025
      p.setXYZ(i,x+rough*.52*nap,settle(y+rough*clump,z),z+rough*.52*clump)
      uv.setXY(i,uv.getX(i)*tau*r,uv.getY(i)*pi*length)
    }
    g.setAttribute('color',new Float32BufferAttribute(tint,3))
    smoothEnds(g,n,k)
    mesh(bear,m,g).name=name
    if(m===fur) panels.push(g)
    return g
  }

  // A soft waist, heavier rump and a slightly skewed line of running stitches.
  const belly=stuffed('Belly',fur,24,20,.068,.096,furBody)
  function furBody(u,v,w) {
    const seam=bell(u/.085)*Math.max(0,w)
    const girth=1-.14*v-.078*bell((v-.52)/.18)
    const roll=.15+.06*v
    return [-.007-.098*v,.056+.067*(w*cos(roll)+u*sin(roll))*girth-.0021*seam,
      .008+.068*(w*sin(roll)-u*cos(roll))*girth+.004*sin(4*v),1-.19*seam]
  }
  const point=(a,i)=>new Vector3().fromBufferAttribute(a,i)
  for(let j=4;j<16;j++) {
    const i=25*j+6, {position,normal}=belly.attributes
    const a=point(position,i), b=point(position,i+25)
    const n=point(normal,i).lerp(point(normal,i+25),.5).normalize()
    const stitch=(t,h)=>a.clone().lerp(b,t).addScaledVector(n,h)
    pipe(bear,thread,[stitch(.14,-.0007),stitch(.34,.00042),stitch(.57,-.0008)],.00049,4,4)
  }

  // The far arm crooks back by the bed. The near one flops onto the rug.
  for(const side of [-1,1]) {
    const near=side===1
    stuffed('Floppy arm',fur,16,14,.031,.067,(u,v,w)=>{
      const t=(v+1)/2, paw=bell((t-.8)/.19)
      const r=(near ? .032 : .029)*(1+.23*paw-.12*bell((t-.56)/.14))
      const bend=sin(pi*t)
      const x=near ? -.076+.112*t+.006*w : -.073+.119*t-.032*t*w
      const y=near ? .062-.025*t : .061+.061*t*t-.048*bend
      const z=near ? .03+.055*t+.015*bend : -.03-.028*t-.02*bend
      return [x,y+r*1.13*w,z+u*r,1-.09*bell((t-.56)/.11)]
    })
    // Splayed, unequal legs with a narrow ankle and turned-up forefoot.
    const lift=near ? .014 : .043, end=near ? .19 : .204
    function leg(u,v,w) {
      const t=(v+1)/2, toe=t**3, ankle=bell((t-.56)/.13)
      const fill=1-.15*ankle+.55*bell((t-.84)/.17)
      return [.035+(end-.035)*t-.008*toe*w,
        .052-.022*t+lift*toe+.004*sin(t*tau)+.04*w*fill-(near ? 0 : .011*sin(pi*t)),
        side*(.024+(near ? .049 : .026)*t)+.036*u*fill,1-.085*ankle]
    }
    stuffed('Stuffed leg',fur,20,16,.035,.083,leg)
    stuffed('Worn sole',short,16,9,.022,.027,(u,v,w)=>{
      const cap=sqrt(1-.44**2*(u*u+v*v))
      const [x,y,z]=leg(-.44*u,cap-.025+.052*w,.44*v)
      return [x,y,z,.94-.17*(1-w*w)]
    })
  }

  // The head has rolled toward the aisle. Use the same frame for the sunk
  // beads, cupped ears, muzzle gusset and its embroidery.
  const front=new Vector3(.34,.46,.82).normalize()
  const right=new Vector3(0,front.z,-front.y).normalize()
  const up=new Vector3().crossVectors(front,right)
  const face=(x,y,z)=>new Vector3(-.134,.063,.003)
    .addScaledVector(right,x).addScaledVector(up,y).addScaledVector(front,z).toArray()
  stuffed('Head',fur,28,20,.075,.073,(u,v,w)=>{
    const dart=bell(u/.085)*Math.max(v,0)
    const dimple=bell((abs(u)-.415)/.11)*bell((v-.055)/.13)*Math.max(0,w)
    return [...face(.077*u*(1-.072*v),.072*v-.0016*dart,
      .068*w-.0029*dimple-.0013*dart),1-.12*dart-.28*dimple]
  })
  for(const side of [-1,1]) {
    function ear(u,v,w) {
      const cup=w>0 ? (1-u*u-v*v)**2 : 0
      return face((side>0 ? .054 : -.045)+.026*u+.006*side*v,.051+.025*v-.005*side*u,
        -.014+.016*w-.005*cup+.005*u*side+(side>0 ? .004 : 0))
    }
    stuffed('Folded ear',fur,16,10,.021,.025,ear)
    stuffed('Ear lining',short,12,8,.014,.015,(u,v,w)=>[
      ...ear(.62*u,.63*v,.75+.35*w),.75-.13*(1-w*w)
    ])
    ball(bear,mat(0x35221b,{roughness:.29}),...face(side*.032,.004,.060),
      .005,.005,.005,10).name='Inset bead'
  }
  const muzzle=(u,v,w)=>face(.036*u,-.02+.027*v,.054+.027*w)
  stuffed('Short pile muzzle',short,20,12,.031,.027,muzzle)
  const floss=mat('cotton',{color:0x61402c,vertexColors:true})
  stuffed('Thread nose',floss,12,8,.009,.008,(u,v,w)=>
    face(.0105*u*(1+.36*v),-.012+.0074*v,.08+.0058*w))
  const trace=(u,v)=>muzzle(u,v,sqrt(1-u*u-v*v))
  const yarn=mat('cotton',{color:0x74503a})
  pipe(bear,yarn,[trace(0,.32),trace(0,.03),trace(0,-.21)],.00086,5,5)
  for(const s of [-1,1]) pipe(bear,yarn,[trace(0,-.21),trace(s*.17,-.34),
    trace(s*.32,-.34),trace(s*.44,-.24)],.00077,6,5)
  pile(bear,fur,panels)
  return bear
}
