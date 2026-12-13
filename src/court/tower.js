import { group, paint, pi, seeded, sheet } from './kit.js'

// The two runs of glazing share floor levels. The farther wing steps out
// towards the court and has one more row above the main parapet.
const pitch=2.32, topFloor=19.34
const gold=0xe29e48, edge=0xffcb72, bronze=0x59402f

// Glass and shades sit behind the solid piers, with local +Z facing out.
function pane(g,color,x,y,z,w,h){
  sheet(g,color,1,1,(u,v)=>[x+(u-.5)*w,y+(v-.5)*h,z],w,h)
}

function bays(g,random,count,extraLevel){
  const bay=.84, length=bay*count
  const level=topFloor+(extraLevel?pitch:0), roof=level+1.63
  const glass=[0x6b4a34,0x785135,0x815938,0x875c38,0x92633c]
  paint(g,bronze,-length/2,roof/2,-.245,length-.04,roof-.08,.13)
  paint(g,gold,-length/2,level+.83,-.104,length-.02,1.55,.18)
  paint(g,0xe7b574,-length/2,roof-.05,-.07,length+.035,.1,.16)
  for(let i=0;i<=count;i++){
    const x=-i*bay
    paint(g,0xc28a54,x,roof/2,-.094,.145,roof-.03,.221)
    pane(g,edge,x,roof/2,.028,.145,roof-.06)
  }
  for(let floor=extraLevel?-1:0;floor<8;floor++){
    const y=topFloor-floor*pitch
    paint(g,gold,-length/2,y,-.103,length,.55,.18)
    paint(g,0xf6bd65,-length/2,y+.26,-.066,length-.065,.069,.166)
    for(let i=0;i<count;i++){
      const x=-(i+.5)*bay, tint=glass[Math.floor(random()*glass.length)]
      pane(g,tint,x,y-pitch/2,-.116,bay-.15,pitch-.59)
      if(random()<.38){
        const h=.2+random()*.75
        pane(g,0x9a704a,x,y-.31-h/2,-.097,bay-.19,h)
      }
      if(random()<.21) pane(g,0x513e36,x,y-1.81,-.094,bay-.17,.28)
    }
  }
}

function endWall(t){
  // This return is in shade. Four narrow openings sit between the large
  // inset panels, and the floor slabs wrap around both corner blades.
  const a=group(t,'Shaded end wall',0,0,0,pi/2)
  for(const [u,cap] of [[.32,.32],[9.08,9.21]]){
    paint(a,0x806453,u,10.4,0,.55,20.745,.235)
    paint(a,0x71594c,cap,20.61,.04,.76,.58,.186)
  }
  for(const u of [1.84,7.43]){
    paint(a,0x685345,u,10,-.046,2.55,19.88,.152)
    for(let i=0;i<8;i++)
      paint(a,0x816956,u,topFloor-(i+.5)*pitch,.036,2.31,1.73,.074)
  }
  for(let j=0;j<3;j++)paint(a,0x806555,3.81+j*.86,9.75,-.015,.38,19.5,.213)
  for(let i=0;i<8;i++){
    const y=topFloor-i*pitch
    paint(a,0x6b5548,4.65,y,.034,9.36,.41,.245)
    paint(a,0x59463d,4.65,y-.19,.041,9.32,.102,.19)
    for(let j=0;j<4;j++){
      const u=3.38+j*.86
      pane(a,(i+j)%3?0x433b39:0x52433c,u,y-pitch/2,-.071,.5,1.94)
      if(i===0 && j===2) pane(a,0xffbd57,u+.082,y-1.59,.018,.266,.47)
    }
  }
  paint(a,0x705b4d,4.65,19.88,-.045,9.15,.99,.202)
  paint(a,0x927453,3.87,19.94,.075,1.96,.97,.092)
  paint(a,0x857162,4.65,20.39,.001,9.1,.102,.205)
  for(let i=0;i<=11;i++)paint(a,0x655851,.34+i*.78,20.56,-.085,.036,.3,.041)
  paint(a,0x72625a,4.63,20.71,-.085,8.64,.042,.052)
}

function stack(t,x,z,roof,width){
  const a=group(t,'Projecting stair core',x,0,z)
  const depth=z+.27
  paint(a,0x9d764f,-width/2,roof/2,-depth/2,width,roof-.12,depth)
  paint(a,edge,-width/2,roof/2,.025,width-.025,roof-.21,.11)
  paint(a,0xaa7541,-width*.68,roof/2,.087,.098,roof-.23,.035)
  paint(a,0xc08c57,-.052,roof/2,-.029,.156,roof-.19,.166)
  const side=group(a,'Stair landings',0,0,0,pi/2)
  for(let i=0;i<8;i++){
    const y=topFloor-(i+.5)*pitch
    pane(side,0x564438,z-.83,y,.018,.42,1.83)
    paint(side,0x765740,z-.83,y-.93,.021,.51,.091,.089)
  }
  paint(a,0x876c54,-width/2,roof-.213,-depth/2,width+.065,.206,depth+.07)
  paint(a,0xbba07d,-width/2,roof-.073,-depth/2,width+.108,.146,depth+.125)
}

function crown(t){
  // A shallow screen of golden panels conceals the plant on the long
  // elevation. The darker cross wall has slots and a thin coping above it.
  const a=group(t,'Recessed mechanical crown',-1.05,20.27,-.16)
  paint(a,0x453936,-5.26,1.99,-3.76,10.36,3.98,7.31)
  for(let i=0;i<12;i++){
    const x=-.42-i*.86
    paint(a,i%3===0?0xc8803d:0xd69245,x,2,-.079,.676,3.97,.092)
  }
  const end=group(a,'Slotted crown return',0,0,0,pi/2)
  for(let i=0;i<9;i++){
    const u=.41+i*.82
    paint(end,0x796252,u,2.015,-.069,.651,3.99,.081)
    if(i<8)pane(end,0xc5a67c,u+.41,1.95,-.055,.158,.167)
  }
  paint(a,0x887364,-5.19,4.028,-3.72,10.45,.178,7.5)
  for(let i=0;i<=7;i++)paint(a,0x72635b,-.092,4.22,-.12-i*.93,.038,.25,.038)
  paint(a,0x72635b,-.092,4.34,-3.38,.042,.041,6.59)
}

export function tower(g){
  const t=group(g,'Low sun on the high-rise',-32.1,0,-20.85)
  t.scale.set(1.39,1.095,1.175)
  const random=seeded(8728)
  paint(t,0x644f43,-12.32,10.1,-4.73,24.4,20.36,8.95)
  paint(t,0x826449,-14.64,11.39,.71,11.92,22.78,2.27)
  bays(group(t,'Sunlit window piers',-.48,0,0),random,8,false)
  bays(group(t,'Far window piers',-8.78,0,2.13),random,14,true)
  paint(t,gold,-.186,10.48,-.121,.66,20.99,.278)
  endWall(t)
  stack(t,-7.2,4.015,22.85,1.66)
  stack(t,-20.5,3.24,25.03,1.49)
  crown(t)

  // Beyond the right edge of the tower only the raised roof catches sun
  // above the courtyard wall. This block uses the unscaled courtyard grid.
  paint(g,gold,-30.328,4.462,-41.37,5.418,8.924,4.8)
  paint(g,0xad8560,-31.07,10.25,-39.66,3.28,2.66,1.26)
  paint(g,gold,-31.07,10.25,-39.015,3.29,2.69,.102)
  paint(g,0xeab979,-31.07,11.62,-39.65,3.37,.115,1.36)
}
