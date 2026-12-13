import { Float32BufferAttribute } from 'three'
import { group, mat } from '../kit.js'
import { pi, sheet, tau } from '../common/forms.js'

const { sin, cos, exp, hypot, min, max } = Math
const bell = t => exp(-t*t)

// Compress the low folds into the nap, easing down to bare floor by the bed.
function support(y,z) {
  const t=min(1,max(0,(z-1.068)/.057))
  const base=.0002+.0134*t*t*(3-2*t)
  const lift=y-base
  return base+(lift>.01 ? lift : max(0,lift+.01)**2/.04)
}

// Section centres in room coordinates, followed by half-width, half-height
// and roll. Interpolate all six together so the bias of a fold can reverse.
function sections(knots) {
  const rows=[]
  for(let j=0;j<knots.length-1;j++) {
    const a=knots[j-1]||knots[j], b=knots[j], c=knots[j+1], d=knots[j+2]||c
    for(const t of [0,1/3,2/3]) {
      rows.push(b.map((v,i)=>v+(c[i]-v)*t*t*(3-2*t)
        +.5*t*(1-t)*((1-t)*(c[i]-a[i])-t*(d[i]-v))))
    }
  }
  rows.push(knots.at(-1))
  return rows
}

// Pinched stitching, rounded double thickness, then the dark return inside
// the mouth. Offsets follow the length of the sleeve or trouser leg.
const cuff=[
  [0,1,1],[.004,.91,.72],[.007,.96,1.03],[.020,.955,.97],
  [.023,.97,1.05],[.025,.92,.99],[.024,.82,.76],[.020,.78,.54],
  [.008,.70,.38],[.003,.39,.31]
]
const fold=[[0,1,1],[.012,.95,1],[.019,.80,.96],[.022,.5,.89],[.020,.16,.72]]

function garment(parent,name,cloth,yaw,knots,n,phase,finish=fold) {
  const rows=sections(knots), end=rows.length-1, colors=[]
  const across=cos(yaw), along=sin(yaw)
  const [,,,w,r]=rows[Math.floor(end/2)]
  const seam=Math.round(n*(sin(phase)>0 ? .145 : .855))
  const count=n+2, last=end+finish.length
  let length=0
  const skin=sheet(parent,cloth,count,last+1,(u,v,i,k)=>{
    const j=k-1, row=max(0,min(j,end)), t=row/end
    const [x,y,z,width,height,roll]=rows[row]
    const [offset,scale,shade]=finish[max(0,min(j-end,finish.length-1))]
    if(!i && j>0 && j<=end) {
      const p=rows[j-1]
      length+=hypot(x-p[0],y-p[1],z-p[2])
    }

    // Extra columns either side of a lengthwise, slightly puckered seam.
    const edge=i-seam, stitched=edge===1
    const column=i-min(2,max(0,edge))
    const a=tau*column/n+(edge===0 ? -.038 : edge===2 ? .038 : 0)
    const tex=a*(w+r)*.5
    if(j<0 || j===last) {
      const h=j<0 ? -.009 : offset-.003
      colors.push(shade,shade,shade)
      return [x+along*h,support(y,z+across*h),z+across*h,tex,length+h]
    }
    const s=-sin(a), c=cos(a)
    const gather=sin(5*a+phase+5*t)+.57*sin(8*a-8*t+phase)+.35*cos(3*a+19*t)
    const ridge=s-.53*sin(phase+3.6*t)-.23*cos(7*t)
    const tuck=bell(ridge/.185)-.42*bell((ridge-.25)/.16)
    const pull=sin(3*a+phase-7*t)+.54*cos(5*a+9*t)+.36*sin(9*a-11*t)
    const pinch=stitched ? .017*min(1,4*t,max(0,5*(1-t))) : 0
    const bulk=scale*(1-pinch)
    const ease=1-.45*max(0,4*t-3)
    const side=width*s*bulk*(1+ease*(.075*gather+.038*pull))
    const up=height*bulk*(c+ease*(c*(.114*pull+.058*gather)
      -.45*tuck*max(0,c)+.075*sin(3*a+phase+4*t)))
    const cross=side*cos(roll)-up*sin(roll)
    const rise=side*sin(roll)+up*cos(roll)
    const cant=.006*s*sin(phase+4*t)+.0023*cos(3*a+phase+2*t)
    const depth=offset+min(1,3*t,scale*1.45)*cant
    const px=x+across*cross+along*depth, pz=z-along*cross+across*depth
    const py=support(y+rise,pz)
    const tone=shade*(stitched ? .65 : 1)*(1+.052*pull+.031*gather
      -.14*tuck*max(0,c))*(.72+.28*min(1,py/.038))
    colors.push(tone,tone,tone)
    return [px,py,pz,tex,length+offset]
  },1,1,true)
  skin.name=name
  // The end rows converge to points. Keep one triangle per fan segment.
  const g=skin.geometry, index=g.index.array, stride=count*6
  g.setIndex(Array.from(index).filter((_,i)=>
    i<stride ? i%6>=3 : i>=last*stride ? i%6<3 : true))
  g.setAttribute('color',new Float32BufferAttribute(colors,3))
}

export function laundry(parent,id) {
  if(id!=='D') return
  const pile=group(parent,'Clothes on the silver runner')
  const cotton=color=>mat('cotton',{color,roughness:.97,vertexColors:true})
  const black=cotton(0x25252e), green=cotton(0x263932)
  const pearl=cotton(0xdededa), smoke=cotton(0x555359)

  // The low dark leg fans out on the teddy side. The pale tee slips down
  // off the rug at the other end, showing through behind the charcoal grey.
  garment(pile,'Pooled black trousers',black,0,[
    [1.856,.044,1.094,.026,.016, .06],
    [1.855,.067,1.126,.086,.057,-.32],
    [1.835,.072,1.199,.103,.079, .09],
    [1.849,.067,1.259,.119,.073, .28],
    [1.842,.068,1.347,.102,.062, .04],
    [1.817,.050,1.406,.087,.043,-.24],
    [1.823,.042,1.435,.072,.029,-.16]
  ],32,2.6)
  garment(pile,'Pale tee by the bed',pearl,0,[
    [2.270,.046,1.049,.032,.022, .06],
    [2.256,.081,1.079,.096,.084,-.16],
    [2.260,.090,1.154,.101,.087, .12],
    [2.238,.057,1.225,.118,.061, .28],
    [2.228,.049,1.290,.111,.044,-.11],
    [2.247,.034,1.382,.085,.024, .04]
  ],28,.6)
  garment(pile,'Loose charcoal knit',smoke,0,[
    [2.284,.062,1.284,.043,.019,-.13],
    [2.262,.085,1.329,.091,.047, .21],
    [2.230,.069,1.373,.110,.065,-.16],
    [2.223,.058,1.417,.120,.058, .07],
    [2.253,.048,1.456,.101,.044, .21],
    [2.246,.043,1.477,.090,.032, .12]
  ],28,4.7)
  garment(pile,'Charcoal sleeve over the hem',smoke,-pi/2,[
    [2.316,.088,1.356,.024,.013, .32],
    [2.283,.122,1.398,.047,.030,-.42],
    [2.242,.107,1.435,.054,.029,-.32],
    [2.195,.093,1.456,.046,.026, .05],
    [2.153,.076,1.462,.042,.018, .27]
  ],22,2.3,cuff)

  // A forest sweatshirt is twisted under one tucked arm. The other sleeve
  // folds back across it with a flatter wrist opening toward the bags.
  garment(pile,'Gathered forest sweatshirt',green,0,[
    [2.034,.096,1.051,.056,.047,-.15],
    [2.019,.110,1.090,.137,.109,-.22],
    [1.993,.108,1.163,.164,.113,-.09],
    [2.006,.097,1.243,.144,.098, .26],
    [2.043,.091,1.326,.136,.095, .32],
    [2.019,.077,1.409,.102,.082,-.14],
    [2.013,.057,1.444,.086,.051,-.34]
  ],36,3.9)
  garment(pile,'Fold at the shoulder',green,-pi/2,[
    [2.148,.129,1.167,.051,.025, .19],
    [2.095,.177,1.139,.070,.046, .18],
    [2.034,.213,1.126,.075,.040,-.20],
    [1.984,.219,1.122,.068,.044,-.29],
    [1.928,.183,1.135,.064,.043, .07],
    [1.906,.152,1.148,.051,.032, .34]
  ],24,1.3)
  garment(pile,'Doubled sleeve',cotton(0x20282a),pi/2,[
    [1.842,.115,1.191,.036,.023,-.44],
    [1.869,.165,1.212,.065,.049,-.29],
    [1.921,.191,1.235,.066,.047, .08],
    [1.968,.179,1.285,.063,.038, .41],
    [2.026,.172,1.315,.059,.036, .34],
    [2.075,.162,1.342,.050,.028, .01],
    [2.095,.147,1.353,.044,.022,-.18]
  ],28,5.5,cuff)

  const bundle=group(pile,'Separate grey bundle')
  garment(bundle,'Soft folded jersey',cotton(0xe3e4e5),0,[
    [1.409,.072,1.302,.063,.025,-.04],
    [1.409,.091,1.333,.123,.080,-.17],
    [1.389,.083,1.374,.159,.073,-.10],
    [1.405,.067,1.416,.151,.068, .09],
    [1.395,.060,1.460,.148,.057, .19],
    [1.376,.049,1.503,.112,.039, .02]
  ],36,.37)
  garment(bundle,'Turned heather cuff',cotton(0x919699),-pi/2,[
    [1.477,.095,1.375,.022,.014,-.44],
    [1.456,.139,1.363,.047,.044,-.16],
    [1.408,.168,1.369,.068,.053,-.29],
    [1.360,.145,1.377,.075,.055, .19],
    [1.318,.128,1.388,.063,.046, .37],
    [1.292,.091,1.393,.054,.032, .12]
  ],28,3.1,cuff)
  return pile
}
