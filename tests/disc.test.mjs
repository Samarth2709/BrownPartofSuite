import test from 'node:test'
import assert from 'node:assert/strict'

// Half-vector projection of a finite lamp. At a grazing angle the projected
// size changes. The integral in the local tangent plane does not.
function ggxDisc(alpha,h,r) {
  const a2=alpha**2,rr=r*r,d=h*h+a2,q=d-rr
  const D=Math.sqrt(q*q+4*a2*rr)
  const factor=d*d*(q>=0?2/(D*(D+q)):(.5-.5*q/D)/(a2*rr))
  return a2/(Math.PI*d*d)*factor
}
test('finite source GGX matches area integration on axis and off',()=>{
  const n=384
  for(const alpha of [.027,.156,.471])for(const r of [.005,.12,.34]){
    const peak=ggxDisc(alpha,0,r)
    assert.ok(Math.abs(peak*Math.PI*(alpha*alpha+r*r)-1)<1e-10)
    for(const h of [.0,.022,.115,.49]){
      let avg=0
      for(let i=0;i<n;i++){
        const rho=(i+.5)/n*r
        const k=2*rho/r
        for(let j=0;j<n;j++){
          const d2=h*h+rho*rho-2*h*rho*Math.cos(2*Math.PI*(j+.5)/n)
          avg+=k*alpha**2/(Math.PI*(alpha*alpha+d2)**2)
        }
      }
      avg/=n*n
      const analytic=ggxDisc(alpha,h,r)
      assert.ok(Math.abs(analytic/avg-1)<.00017,[alpha,r,h,analytic,avg].join(' '))
    }
  }
})
test('GGX disc retains power from polished through satin',()=>{
  for(const alpha of [.0021,.019,.166,.376])for(const r of [0,.005,.16,.49]){
    const n=32768
    let sum=0
    for(let i=0;i<n;i++){
      const x=(i+.5)/n, s=alpha+r, h=s*x/(1-x)
      sum+=ggxDisc(alpha,h,r)*2*Math.PI*h*s/(1-x)**2
    }
    assert.ok(Math.abs(sum/n-1)<1e-6)
  }
})
