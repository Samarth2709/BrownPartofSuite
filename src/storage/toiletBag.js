import { CatmullRomCurve3, DoubleSide, Float32BufferAttribute, Vector3 } from 'three'
import { box, group, mat, pipe } from '../kit.js'
import { sheet, signed, tau, turn } from '../common/forms.js'

const {sin,cos,exp,abs,max,min,hypot} = Math
const bell = x => exp(-x*x)
const mix = (a,b,t) => a+(b-a)*t
const mm = (x,y,z) => [x*.001,y*.001,z*.001]

// Sections are in mm. Unroll each perimeter for the fabric UVs and keep
// the two end caps as fans, with no collapsed quads at their centres.
function skin(p,name,m,rows,caps=[]) {
  const n = rows[0].length, k = rows.length-1, colors = []
  const run = [0], dist = ([x,y,z],[a,b,c]) => hypot(x-a,y-b,z-c)
  const arc = rows.map((row,j)=>{
    const length = [0]
    if(j) run.push(run[j-1]+row.reduce((s,q,i)=>s+dist(q,rows[j-1][i]),0)/n)
    row.forEach((q,i)=>length.push(length[i]+dist(q,row[(i+1)%n])))
    return length
  })
  const obj = sheet(p,m,n,k,(u,v,i,j)=>{
    const [x,y,z,t=1] = rows[j][i%n]
    colors.push(t,t,t)
    return [...mm(x,y,z),arc[j][i]*.001,run[j]*.001]
  },1,1,true)
  obj.name = name
  const g = obj.geometry
  if(caps.length) {
    const index = Array.from(g.index.array)
    const positions = Array.from(g.attributes.position.array), uv = Array.from(g.attributes.uv.array)
    for(const [j,[x,y,z,t=1]] of caps) {
      const mid = positions.length/3, start = j*(n+1)
      positions.push(...mm(x,y,z))
      colors.push(t,t,t)
      uv.push(arc[j][n]*.0005,(run[j]+(j?1:-1)*dist(rows[j][0],[x,y,z]))*.001)
      for(let i=start;i<start+n;i++) index.push(mid,j?i:i+1,j?i+1:i)
    }
    g.setIndex(index)
    g.setAttribute('position',new Float32BufferAttribute(positions,3))
    g.setAttribute('uv',new Float32BufferAttribute(uv,2))
    g.computeVertexNormals()
    const norm = g.attributes.normal
    for(let i=0;i<=(n+1)*k;i+=n+1) {
      const a = new Vector3().fromBufferAttribute(norm,i)
      a.add(new Vector3().fromBufferAttribute(norm,i+n)).normalize()
      norm.setXYZ(i,a.x,a.y,a.z)
      norm.setXYZ(i+n,a.x,a.y,a.z)
    }
  }
  if(m.vertexColors) g.setAttribute('color',new Float32BufferAttribute(colors,3))
  return obj
}

// The short end faces the aisle. The sides cave in below the zip and
// billow over the piping of the base. Keep the lid under slight tension.
function softBag(p) {
  const body = mat('denim',{color:0x454648,roughness:.71,vertexColors:true})
  const binding = mat('cotton',{color:0x17181a,roughness:.82})
  const tape = mat('navy',{color:0x212225,roughness:.69})
  const rim = []
  for(let k=0;k<4;k++) {
    const sx = k<2?1:-1, sz = (k===0||k===3)?1:-1
    for(let i=0;i<=3;i++) {
      const a = tau*(k+i/3)/4
      rim.push([sx*55+22*sin(a),sz*109+22*cos(a),sin(a),cos(a)])
    }
    const count = k%2?8:12
    for(let i=1;i<count;i++) {
      const f = 1-2*i/count
      rim.push(k%2?[sx*55*f,sz*131,0,sz]:[sx*77,sz*109*f,sx,0])
    }
  }
  // Height, horizontal scale, fullness, tone. The two tiny rolls in
  // the dark band form the seam allowance on either side of the teeth.
  const profile = [
    [0,.80,0,.25],[2,.91,.25,.32],[7,.97,.45,.41],[16,1,.68,.48],
    [27,1,.88,.49],[31,1.01,.94,.26],[34,1.012,.95,.65],[37,.998,.96,.36],
    [49,1,1,.73],[66,1,1,.88],[80,1,1,1],[91,1,1,1],[102,1,1,.91],
    [118,1,.92,.97],[132,1,.72,1],[143,1,.48,.93],[148,1.005,.31,.51],
    [151,1.023,.2,.22],[155,1.027,.18,.16],[157,1.014,.16,.1],
    [160,1.031,.12,.34],[164,1.02,.09,.24],[167,.99,.05,.44],
    [169,.94,0,1],[171,.83,0,1.06],[172,.61,0,1],[171,.34,0,.97]
  ]
  const rows = profile.map(([h,r,f,t])=>rim.map(([x,z,nx,nz])=>{
    const front = max(0,nz), side = abs(nx)
    const a = h-88-.36*x
    const pinch = bell((x+.37*(h-102)-18)/19)
    const pleat = 4*bell((a+16)/14)-11*bell(a/12)+3*bell((a-16)/16)
    const gusset = 6*bell((h-54)/48)-17*bell((h-111-.22*z)/35)
    const wrinkle = 2.8*sin(.048*z+.072*h)+1.6*cos(.088*z-.053*h)
    const dent = front*(pleat-8*pinch+4*cos(.06*x+.032*h))
      +side*(gusset+wrinkle-6*bell((z+.31*h-99)/16))
    const dx = f*(nx*dent+5*sin(h*.042)+4*front)
    const dz = f*(nz*dent+1.9*cos(.04*h-.031*x))
    const sag = (h/172)**2*(3*sin(.029*z+.019*x)+.023*x-.022*z)
    const y = h+sag+f*(3.5*sin(.048*x+.022*z+.04*h)-6*front*pinch)
    const tone = t*(1+.015*f*dent)*(1-.56*side*f)
    return [x*r+dx,max(h*.28,y),z*r+dz,tone]
  }))
  skin(p,'Crushed nylon panels and rolled zipper tape',body,rows,
    [[0,[0,0,0,.32]],[rows.length-1,[0,171,0]]])

  // A drooping binding runs across the folded front pocket, then around
  // the side. Both ends sink into the seam under the lid.
  const seam = ([j,i])=>{
    const [x,y,z] = rows[j][i]
    const [,,nx,nz] = rim[i]
    return mm(x+nx,y,z+nz)
  }
  const welt = [[17,42],[15,42],[14,42],[13,42],[12,42],[11,42],[10,42],
    [9,43],[9,44],[9,45],[9,46],[9,47],[10,48],[10,49],[11,50],[11,51],
    [12,0],[13,1],[14,2],[15,3],[17,3]]
  pipe(p,binding,welt.map(seam),.0038,27,5).name = 'Pocket binding'
  const edge = [[17,4],[15,4],[14,4],[13,5],[12,5],[11,5],[10,5],
    [9,5],[8,4],[7,4],[6,4],[5,4]]
  pipe(p,tape,edge.map(seam),.0043,16,5).name = 'Gusset seam'
  // Soft handle with folded-under anchors and a wider padded grip.
  const handle = [[131,164,11],[124,170,11],[106,172,11],[80,174,11],
    [55,180,11],[47,182,16],[38,184,17],[10,189,17],[-17,189,17],
    [-42,185,17],[-50,183,16],[-53,180,11],[-77,177,11],
    [-105,174,11],[-124,172,11],[-131,164,11]]
  const web = mat('cotton',{color:0x27292b,roughness:.74,vertexColors:true})
  const strap = handle.map(([z,y,w])=>{
    const h = w>11?4:1.4, t = w>11?1.9:.63
    return [[-w,0],[-w+2,h],[w-2,h],[w,0],[w-2,-h],[2-w,-h]].map(([x,b])=>
      [x-9+1.8*cos(.033*z),y+b+.05*x,z,t*(b===0?.65:1)])
  })
  skin(p,'Padded carry handle',web,strap)
  const alloy = mat('blackMetal',{color:0x444648,metalness:.67,roughness:.38})
  box(p,alloy,-.063,.157,.131,.012,.009,.009,.002,1).rotation.y = -.36
  const pull = [[-63,156,133],[-64,150,136],[-68,136,137],[-71,134,135],
    [-74,136,133],[-70,151,133],[-66,156,132]]
  pipe(p,alloy,pull.map(q=>mm(...q)),.0015,12,4).name = 'Zip pull'
}

// A small section of a coral-coloured item and a flat, dark packet are
// visible beside the bag. Keep their obscured back faces simple.
function besideBag(p) {
  const coral = group(p,'Coral case',.147,0,.065,-.08)
  const fabric = mat('denim',{color:0xc5402f,roughness:.73,vertexColors:true})
  const rows = [[0,.7,.68],[6,.92,.87],[19,1,1],[64,1.04,1],[116,.93,.99],
    [148,.78,1],[163,.55,.94],[169,.29,.9]].map(([h,r,t])=>
    Array.from({length:20},(_,i)=>{
      const a = i*tau/20
      return [r*(44*signed(sin(a),.69)+2*cos(a*4-h*.07)),h,
        97*r*signed(cos(a),.61)-h*.12,t]
    }))
  skin(coral,'Rounded coral shell',fabric,rows,[[0,[0,0,0]],[7,[0,170,-20]]])
  const trim = rows.slice(1).map(row=>mm(...row[19]))
  pipe(coral,mat('cotton',{color:0x982c21}),trim,.002,12,4)
  const packet = group(p,'Folded packet',.052,0,.054,.22)
  box(packet,mat('vinyl',{color:0x342e3c,roughness:.54}),0,.011,0,.062,.022,.111,.009,2)
  box(packet,'paper',0,.021,.027,.051,.0012,.023,.0005,1)
  box(packet,0x514451,0,.008,.056,.055,.003,.009,.001,1)
}

// The resealable mouth is open towards the aisle. The upper lip is lifted
// and the near one is flattened on the shelf under the travel bottles.
function clearPouch(p) {
  const mouth = [[-73,79,163],[-53,126,136],[-19,134,119],[37,126,96],
    [91,103,100],[120,78,116],[81,40,135],[31,6,155],[-7,4,166],[-49,41,174]]
  const full = [[-64,53,0],[-44,100,0],[3,114,0],[63,110,0],[114,94,0],
    [134,48,0],[111,4,0],[55,0,0],[-18,0,0],[-61,7,0]]
  const n = 40
  const curve = pts => new CatmullRomCurve3(pts.map(q=>new Vector3(...q)),true)
  const opening = curve(mouth), packed = curve(full)
  const section = t => Array.from({length:n},(_,i)=>{
    const u = i/n, a = u*tau
    const A = opening.getPoint(u), B = packed.getPoint(u)
    const f = min(1,t*4), g = max(0,(t-.85)/.15)
    const crinkle = sin(9*a+7*t)+.54*cos(14*a-4*t)+.37*sin(6*a-16*t)
    const slack = 2.8*crinkle+2.3*sin(4*a+11*t)-5*bell((u-.39+.08*t)/.03)
    const x = mix(A.x,B.x,f)+10*t-(1-g)*slack*cos(a)
    const y = mix(A.y,max(0,B.y-3),f)+slack*sin(a)*min(1,max(0,B.y-3)/18)
    const z = mix(A.z,-99,t)+(1-g)*(3.1*sin(a*4-3*t)+1.7*crinkle)
    return [x,max(0,mix(y,41,g*.88)),z]
  })
  const rows = [0,.025,.048,.069,.091,.12,.18,.26,.35,.49,.62,.75,.85,.92,1].map(section)
  const film = mat('vinyl',{color:0xc1dbe5,transparent:true,opacity:.205,
    side:DoubleSide,roughness:.19,metalness:0,depthWrite:false})
  const bag = skin(p,'Wrinkled clear film',film,rows,[[rows.length-1,[45,41,-103]]])
  bag.userData.noBake = true
  // Welded zipper channels. Their translucency lets the two colours
  // deepen where the lower track folds back against itself.
  for(const [name,start,color,opacity] of [
    ['Blue lip',0,0x5889c4,.61],['Rose seal',2,0xd9698c,.57],['Blue seal',3,0x4076b2,.75]
  ]) {
    const m = mat('glass',{color,opacity,roughness:.33,side:DoubleSide})
    const band = rows.slice(start,start+2).map(row=>row.map(([x,y,z],i)=>
      [x-.67*cos(tau*i/n),max(.08,y+.7*sin(tau*i/n)),z+.6]))
    const strip = skin(p,name,m,band)
    strip.renderOrder = 1
  }
  const pale = mat('plastic',{color:0xf2f0e9,roughness:.35})
  const dark = mat('plastic',{color:0x171e2a,roughness:.31})
  // Axes run along depth. Profiles include a heel, shoulder, neck,
  // rolled closure and shallow dish on the exposed face of each cap.
  function bottle(x,y,z,r,h,base,cap) {
    const b = group(p,'Travel bottle',...mm(x,y,z))
    b.rotation.x = Math.PI/2
    const profile = (m,points) => turn(b,m,0,0,0,points.map(([a,b])=>[a*.001,b*.001]),12)
    profile(base,[[0,0],[r-4,0],[r-1,1],[r,4],[r,h-27],[r-1,h-23],
      [r-5,h-19],[r*.56,h-18],[r*.56,h-15],[0,h-15]])
    profile(cap,[[0,h-16],[r*.69,h-16],[r*.75,h-15],[r*.75,h-2],
      [r*.68,h],[r*.56,h],[r*.53,h-1],[0,h-1]])
  }
  bottle(-17,30.3,-49,30,156,pale,pale)
  bottle(40,20.3,-42,20,161,mat('plastic',{color:0x789cb9}),pale)
  bottle(85,24.3,-44,24,135,mat('vinyl',{color:0xc57854,roughness:.42}),dark)
  // The upper bottle rests between two adjacent facets of the lower pair.
  bottle(53.88,65.6,-46,29,148,pale,dark)
}

function whiteCase(p) {
  // The ivory end panel bows forwards. A recessed charcoal strip separates
  // the panel from the deeper, slightly warmer rear half.
  const resin = mat('plastic',{color:0xedece7,roughness:.39,vertexColors:true})
  const rows = [[-98,.72,.84],[-95,.91,.9],[-87,.98,.97],[-72,1,1],
    [-13,1,1],[14,1,1],[23,.98,.93],[26,.96,.72],[27,.925,.042],
    [37,.925,.034],[38,.971,.17],[41,.997,.97],[47,1,1],[52,.955,1.02],
    [56,.82,1],[59,.61,1],[61,.35,1]].map(([d,r,t])=>
    Array.from({length:28},(_,i)=>{
      const a = tau*i/28, v = r*signed(cos(a),.4)
      const x = -72*r*signed(sin(a),.41)*(1-.034*v)
      const y = 74*(1+v)
      const z = d+min(1,max(0,(d+72)/85))*(13*v-8*v*v)
      return [x,y,z,t]
    }))
  skin(p,'Curved ivory case with inset gasket',resin,rows,
    [[0,[0,74,-98]],[rows.length-1,[0,74,62]]])
  box(p,'rubber',0,.014,.037,.038,.012,.009,.002,2).name = 'Latch recess'
  box(p,mat('plastic',{color:0xdad9d2}),0,.015,.042,.031,.01,.01,.002,2)
}

function book(p) {
  const cover = mat('paper',{color:0x6e3630,roughness:.53})
  const pages = mat('paper',{color:0xf1e9db,roughness:.91})
  box(p,cover,0,.0007,0,.155,.0014,.219,.00065,1)
  box(p,pages,0,.016,0,.152,.0292,.215,.0012,2).name = 'Page block'
  box(p,cover,-.076,.016,0,.004,.031,.219,.0019,2).name = 'Spine'
  const edge = mat('paper',{color:0xd2c3af})
  for(const h of [.0062,.012,.0134,.0215,.027]) {
    sheet(p,edge,7,1,(u,v)=>[-.074+.148*u,h+.0004*sin(u*5+h*67)+.00032*v,
      .10761+.00005*sin(3*u)],.148,.00032)
  }
  // A lifted cover corner, a fold of warm white paper and a bright
  // orange slip stand out against the dark cover in the high view.
  function leaf(name,color,x,z,w,d,y,rise,yaw) {
    const m = mat('paper',{color,side:DoubleSide,roughness:.69})
    const page = sheet(p,m,10,5,(u,v)=>{
      const curl = rise*(u**5*(1-.69*v)+.12*v**3)
      return [(u-.5)*w,curl+.00011*sin(4*u+v*1.7),(.5-v)*d]
    },w,d)
    page.position.set(x,y,z)
    page.rotation.y = yaw
    page.name = name
  }
  leaf('Chestnut cover',0x733932,0,0,.155,.219,.03065,.0028,0)
  leaf('Loose ivory paper',0xeee7d9,.018,-.013,.107,.104,.03095,.023,-.08)
  leaf('Orange slip',0xef7020,.02,.07,.107,.043,.03082,.011,.05)
}

export function toiletBag(parent) {
  // Local X runs right across the opening, Z points out of the cabinet.
  const p = group(parent,'Storage · wash bags and book',5.138,0,1.8765,Math.PI/2)
  const bottom = group(p,'Bottom shelf',0,3.662)
  const bag = group(bottom,'Charcoal soft bag',-.125,0,.082,.005)
  bag.scale.y = 1.058
  softBag(bag)
  besideBag(bottom)
  clearPouch(group(p,'Open toiletry pouch',0,4.006))
  const third = group(p,'Third shelf',0,4.266)
  whiteCase(group(third,'Ivory case',-.12,0,.004,.123))
  book(group(third,'Paperback',.068,0,.089,.335))
  return p
}
