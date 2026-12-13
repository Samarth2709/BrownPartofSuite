import * as T from 'three'
import {group, mat, mesh, uv} from '../kit.js'
import {sheet, turn, slab, extrude, tau, signed} from '../common/forms.js'

// Metres from the centre of the basin at worktop height. The quartz lip is
// 298 mm forward. The right rear corner gathers beside the storage box.
const cx=.385, cz=.231, pile=.0084, lip=.298
const {sin,cos,hypot,exp,max,min}=Math
const ramp=T.MathUtils.smoothstep
const bump=(d,w)=>exp(-(d*d)/(w*w))

function towel(parent){
  const g=group(parent,'Graphite terry · bound edges')
  // [depth, left selvage, right selvage]. Follow the rounded sink opening,
  // then fan out on the narrow strip of stone in front of the bowl.
  const plan=[
    [-.044,.265,.363],[-.038,.263,.368],[-.027,.261,.369],
    [-.012,.259,.371],[.016,.257,.376],[.058,.257,.385],
    [.094,.254,.394],[.117,.251,.408],[.132,.246,.434],
    [.15,.238,.466],[.175,.222,.477],[.2,.203,.477],
    [.213,.19,.475],[.229,.172,.472],[.25,.151,.47],
    [.27,.135,.466],[.286,.125,.462],[lip-.002,.12,.46]
  ]
  const fall=[.05,.13,.24,.37,.53,.68,.8,.88,.92,.947,.965,.983,1]
  const n=36, bend=plan.length-1, k=bend+3+fall.length

  function drape(u,j){
    const [depth,left,right]=plan[min(j,bend)]
    const z=depth+(.011*u+.003*sin(8*u))*(1-ramp(depth,-.03,.13))
    const x=left+(right-left)*u
    const free=ramp(hypot(x-cx,z-cz),.088,.122)
    const over=.026-hypot(max(0,x-.246),max(0,z-.183))
    const sag=.013*ramp(over,.001,.026)
    const tuck=bump(x-.211+.85*(z-.23),.022)*bump(z-.241,.066)
    const ripple=.0021*sin(24*u+z*23)+.0014*sin(39*u-z*19)
    const loft=pile+free*(.004+ripple+.014*tuck+.004*bump(u-.29,.09))
    const t=j>bend+3?fall[j-bend-4]:0
    const a=Math.PI/6*max(0,min(3,j-bend))
    const drop=.164+.058*u+.017*bump(u-.88,.12)-.006*sin(8*u+.25)
    // The folds open below the lip. Two diagonal creases converge towards
    // the low corner, where the thicker binding draws the edge back in.
    const folds=.011*sin(19*u+1.5*t)+.004*cos(34*u-2*t)
      +.022*bump(u-.62-.16*t,.069)-.012*bump(u-.78-.09*t,.056)
      +.009*bump(u-.19+.06*t,.082)
    const band=.0013*(bump(t-.947,.011)+bump(t-.983,.011))
    const swing=.004*ramp(t,0,.2)+(.006+folds)*ramp(t,.08,.57)-.009*t*t+band
    const radius=.002+loft
    const X=x-t*(.009+.010*u-.004*sin(14*u))
    const Y=loft-sag+radius*(cos(a)-1)-t*(drop-.002)
    const Z=z+radius*sin(a)+swing+(pile-loft)*t
    const thick=min(loft-.00012,pile+.0014*free)
    const front=new T.Vector3(X,Y,Z)
    const back=new T.Vector3(X,Y-thick*cos(a),Z-thick*sin(a))
    return {front,back,s:depth+.013*a+t*(drop-.002)}
  }
  const rows=Array.from({length:k+1},(_,j)=>
    Array.from({length:n+1},(_,i)=>drape(i/n,j)))
  const fabric=mat('terry',{color:0x545661})
  for(const side of ['front','back']){
    sheet(g,fabric,n,k,(u,v,i,j)=>{
      const p=rows[j][side==='front'?n-i:i]
      return [...p[side],p.front.x,-p.s]
    })
  }

  // Roll a denser cotton binding around both faces. Share the exact cut
  // positions, including the curved corners, to keep the silhouette closed.
  const edge=[]
  for(let i=n;i>0;i--)edge.push(rows[0][i])
  for(let j=0;j<k;j++)edge.push(rows[j][0])
  for(let i=0;i<n;i++)edge.push(rows[k][i])
  for(let j=k;j>0;j--)edge.push(rows[j][n])
  const count=edge.length
  let length=0
  for(let i=0;i<count;i++){
    const p=edge[i],prev=edge[(i+count-1)%count],next=edge[(i+1)%count]
    const tangent=next.front.clone().sub(prev.front)
    p.out=tangent.cross(p.front.clone().sub(p.back)).setLength(.0027)
    p.along=length
    length+=p.front.distanceTo(next.front)
  }
  sheet(g,mat('cotton',{color:0x4a4c55}),count,3,(u,v,i)=>{
    const p=edge[i%count]
    const q=p.back.clone().lerp(p.front,v).addScaledVector(p.out,sin(v*Math.PI))
    return [...q,i===count?length:p.along,v*.012]
  },1,1,true)

  // Short, unprinted woven loop caught in the low corner seam.
  const tab=rows[k][n-3].front
  sheet(g,mat('cotton',{color:0xbdb7a5,side:T.DoubleSide}),3,7,(u,v)=>{
    const a=v*Math.PI
    return [tab.x+.014*(u-.5)+.004*sin(a),tab.y+.003-.024*sin(a)+.002*u,
      tab.z-.003+.004*cos(a)+.0014*sin(4*u+a)]
  },.014,.056)
}

function china(g){
  // Low foot, thin edge and a flat well for the flatware.
  turn(g,'porcelain',0,0,0,[
    [0,.0023],[.046,.0023],[.05,.0003],[.051,0],[.054,0],[.056,.0007],
    [.06,.002],[.072,.003],[.086,.006],[.112,.015],[.115,.0168],
    [.116,.0185],[.115,.0198],[.113,.020],[.084,.01014],[.068,.0065],
    [.062,.006],[0,.006]
  ],40)

  // Small grey-green sprigs in the glaze. Follow the faceted slope of the
  // rim so the pigment sits flush even at a grazing angle.
  const pos=[],index=[]
  function mark(a,d,r){
    const q=a+d/.1, step=tau/40
    const rho=r*cos(q-(Math.floor(q/step)+.5)*step)/cos(step/2)
    pos.push(r*sin(q),.01035+.34*(rho-.084),r*cos(q))
    return pos.length/3-1
  }
  for(let i=0;i<20;i++){
    const a=(i+.5)*tau/20
    let last
    for(let j=0;j<=6;j++){
      const d=(j-3)*.0045,r=.099+.0022*sin(j*.91)
      const p=mark(a,d,r-.00045)
      mark(a,d,r+.00045)
      if(j)index.push(last,last+1,p,p,last+1,p+1)
      last=p
      if(j<1||j>4)continue
      const s=j%2?1:-1,root=s>0?p+1:p
      const mid=mark(a,d+.0013,r+s*.005)
      const tip=mark(a,d+.0065,r+s*.007)
      const end=mark(a,d+.005,r+s*.003)
      if(s>0)index.push(root,mid,end,mid,tip,end)
      else index.push(root,end,mid,mid,end,tip)
    }
  }
  const sprigs=new T.BufferGeometry()
  sprigs.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  sprigs.setIndex(index)
  sprigs.computeVertexNormals()
  mesh(g,mat('porcelain',{color:0xa8b6b0}),uv(sprigs))
}

function tray(parent){
  const g=group(parent,'Stamped steel dish',.046,.008755,0)
  g.rotation.z=.067
  // Continuous wall, rolled return, and a shallow drawn recess in the floor.
  // Each section specifies half width, half depth, corner radius and height.
  const shape=[
    [.0003,.0002,.00012,.001],[.035,.018,.009,.001],[.038,.021,.011,0],
    [.041,.024,.012,0],[.045,.028,.014,.0018],[.05,.033,.016,.007],
    [.057,.04,.019,.031],[.059,.042,.021,.033],[.062,.045,.023,.0335],
    [.063,.046,.024,.0345],[.0626,.0456,.024,.0357],[.061,.044,.022,.036],
    [.058,.041,.02,.035],[.0555,.0385,.018,.032],[.0485,.0315,.015,.008],
    [.044,.027,.013,.0034],[.04,.023,.011,.002],[.035,.018,.009,.0026],
    [.0003,.0002,.00012,.0026]
  ]
  // Unroll the brushed finish over the rim. Each quadrant has five short
  // arc segments and one long, straight side.
  const along=[0,.074,.182,.256,.364],across=[0]
  for(let j=1;j<shape.length;j++){
    const [w,d,,y]=shape[j], [pw,pd,,py]=shape[j-1]
    across.push(across[j-1]+hypot((w+d-pw-pd)/2,y-py))
  }
  sheet(g,mat('steel',{roughness:.285,color:0xd3d3d1}),24,shape.length-1,(u,v,i,j)=>{
    const [w,d,r,h]=shape[j]
    const quadrant=Math.floor((i%24)/6),a=(quadrant+i%6/5)*Math.PI/2
    const x=(quadrant<2?1:-1)*(w-r)+r*sin(a)
    const z=(quadrant===0||quadrant===3?1:-1)*(d-r)+r*cos(a)
    return [x,h,z,along[Math.floor(i/6)]+i%6*.0068,across[j]]
  },1,1,true)
  slab(g,mat('black',{roughness:.51}),.061,.031,0,.013,.007,.056,.006,.0016,3)
}

// Rounded cross-sections through the raised handles, in increasing depth.
function cutlery(g,m,sections){
  sheet(g,m,10,sections.length-1,(u,v,i,j)=>{
    const [z,w,y,h]=sections[j],a=u*tau
    return [-w*signed(sin(a),.58),y+h*signed(cos(a),.58),z,u*.029,z]
  },1,1,true)
}

function flatware(g){
  const finish=mat('steel',{roughness:.22})
  const spoon=group(g,'Soup spoon',-.059,.0071,-.032,-.117)
  spoon.rotation.order='YXZ'
  spoon.rotation.x=-.016
  // The oval bowl widens at the tip and narrows into the raised neck.
  const section=[[.01,0],[.42,.001],[.7,.0035],[.9,.007],[1,.0108],
    [.985,.0116],[.944,.0114],[.85,.0081],[.66,.0049],[.4,.0025],[.01,.0015]]
  sheet(spoon,finish,20,section.length-1,(u,v,i,j)=>{
    const [r,y]=section[j],s=r*sin(tau*u),c=r*cos(tau*u)
    const x=.019*s*(1-.16*c),z=.029*c
    return [x,y-.002*c,z,x,-z]
  },1,1,true)
  cutlery(spoon,finish,[
    [.026,.003,.007,.0008],[.029,.005,.0087,.0014],[.039,.0038,.0104,.0013],
    [.061,.004,.0093,.0012],[.087,.0051,.0084,.0012],[.109,.0071,.01066,.0014],
    [.117,.0077,.013,.0014],[.121,.006,.0141,.0012],[.124,.002,.0148,.0009],
    [.1246,.00015,.0148,.00015]
  ])
  const knife=group(g,'Table knife',-.03,0,0,-.065)
  cutlery(knife,finish,[
    [-.129,.0003,.024,.0001],[-.128,.004,.0239,.0005],[-.124,.007,.0233,.0007],
    [-.112,.008,.02131,.0007],[-.094,.008,.0175,.00075],[-.061,.007,.012,.0008],
    [-.035,.005,.009,.001],[-.029,.005,.0088,.0014],[-.026,.0059,.009,.0026],
    [-.018,.0061,.0089,.0029],[.014,.006,.0091,.003],[.045,.0065,.0099,.003],
    [.069,.007,.0122,.003],[.087,.0076,.0171,.003],[.096,.0076,.01995,.0029],
    [.099,.006,.0207,.002],[.1,.0002,.021,.0001]
  ])
}

export function dryingMat(g){
  const set=group(g,'Dishes drying on the sink return')
  towel(set)
  // A thin maple paddle peeks out below the plate. Its left edge props up
  // one side of the foot while the opposite side presses into the pile.
  const paddle=new T.Shape()
  paddle.moveTo(-.01,.06)
  paddle.quadraticCurveTo(0,.082,.01,.06)
  paddle.lineTo(.008,-.134)
  paddle.quadraticCurveTo(.008,-.142,0,-.142)
  paddle.quadraticCurveTo(-.008,-.142,-.008,-.134)
  paddle.closePath()
  const hole=new T.Path()
  hole.absarc(0,-.131,.0027,0,tau,true)
  paddle.holes.push(hole)
  extrude(set,mat('maple',{color:0xdcb779}),paddle,cx+.025,pile+.001725,cz,.00345,.0006,4)
  const plate=group(set,'Leaf border dinner plate',cx,pile+.0027,cz)
  plate.rotation.z=.05
  china(plate)
  flatware(plate)
  tray(plate)
  return set
}
