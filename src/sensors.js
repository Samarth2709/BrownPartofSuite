// Occupancy and manual switches share the same circuits in both the fixtures
// and the baked transport. The three timers run independently of view angle.
const insideBath=({x,y,z})=>x>6.08&&x<9.66&&z<1.655&&z>-.31&&y>.15&&y<2.38
const insideD=({x,y,z})=>x>9.767&&x<14.77&&z>2.75&&z<5.47&&y>1.91&&y<3.97
const insideB=({x,y,z})=>x>9.774&&x<14.77&&z>2.75&&z<5.47&&y>-1.38&&y<1.08
export function sensors(lighting,doors=[]) {
  const portal=doors.find(d=>d.id==='PL')
  const stall=doors.find(d=>d.id==='WC')
  const groups=[
    {test:insideBath,delay:.035,residual:.008,hold:36},
    {test:insideD,delay:2.72,residual:.035,hold:51},
    {test:insideB,delay:4.38,residual:0,hold:51}
  ]
  const apply=()=>lighting.setCircuits(groups[0].value,groups[1].value,groups[2].value)
  // The camera takes longer to find a neutral white point than the
  // fluorescent circuit takes to brighten. Keep that clock when resuming
  // from a comparison pose, including a pose just before the switch.
  let bAge=Infinity
  function reset(q){
    for(const [i,g] of groups.entries()){
      const on=q?.lit?.[i]??(q?g.test({x:q.position[0],y:q.position[1],z:q.position[2]}):false)
      const entered=i===2&&q?.clip==='B'&&q.pts>8.40
      g.manual=null
      g.elapsed=on?g.delay:entered?Math.min(g.delay,q.pts-8.4):0
      g.remaining=on?g.hold:0
      g.value=on?1:g.residual
    }
    bAge=groups[2].value&&q?.clip==='B'?Math.max(0,q.pts-12.78):Infinity
    apply()
  }
  function toggle(i){
    const g=groups[i]
    g.manual=!(g.manual??(g.value>.5))
    return g.manual
  }
  function update(position,dt){
    const f=1-Math.exp(-dt*21)
    for(const g of groups) {
      g.elapsed=g.test(position)?g.elapsed+dt:0
      g.remaining=g.elapsed>=g.delay?g.hold:Math.max(0,g.remaining-dt)
      const target=(g.manual??(g.remaining>0))?1:g.residual
      if(g===groups[2])bAge=target===0?Infinity:g.value<.001?0:bAge+dt
      g.value+=f*(target-g.value)
      if(Math.abs(g.value-target)<.0002)g.value=target
    }
    apply()
  }
  reset()
  return {reset,update,toggle,aperture:()=>portal?.fraction??0,stall:()=>stall?.fraction??0,
    bAge:()=>bAge,levels:()=>groups.map(g=>g.value)}
}
