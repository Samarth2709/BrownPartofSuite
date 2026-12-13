// Volume texels contain six directional RGBA samples per probe. RGB uses a
// square-root irradiance encoding. Alpha is sky visibility and never switches.
const lobeBytes=9
export const splitBytes=6*lobeBytes
export const hingeBytes=4+24+splitBytes+2

// Compile the sparse set of circuit-dependent channels once at load time.
function endpoint(full,split) {
  if(full.length*lobeBytes!==split.length*4)throw Error('Invalid directional split size')
  const lit=new Uint8Array(full)
  let count=0
  for(let i=0;i<split.length;i+=lobeBytes)
    for(let c=0;c<3;c++)if(split[i+c])count++
  const indices=new Uint32Array(count), energy=new Float32Array(count*4)
  for(let i=0,j=0,k=0;i<split.length;i+=lobeBytes,j+=4){
    for(let c=0;c<3;c++){
      const fall=split[i+c]
      if(!fall)continue
      const index=j+c, top=full[index], off=top-fall
      const total=top*top-off*off, wash=split[i+3+c], bedroom=split[i+6+c]
      if(off<0 || wash+bedroom>255)throw Error('Invalid directional switch weights')
      indices[k]=index
      energy[4*k]=off*off
      energy[4*k+1]=total*(wash/255)
      energy[4*k+2]=total*((255-wash-bedroom)/255)
      energy[4*k+3]=total*(bedroom/255)
      k++
    }
  }
  // A closed leaf can miss many switch updates. Resolve its open endpoint
  // only when it contributes, reusing it over the rest of the swing.
  let x=1,y=1,z=1
  return {
    lit,
    set(wash,desk,bedB){
      if(x===wash && y===desk && z===bedB)return
      x=wash;y=desk;z=bedB
      for(let i=0,j=0;i<count;i++,j+=4){
        lit[indices[i]]=Math.round(Math.sqrt(energy[j]+wash*energy[j+1]+desk*energy[j+2]+bedB*energy[j+3]))
      }
    }
  }
}

// Each packed hinge record is a cell ID followed by six lit RGBA samples
// and six splits (RGB fall to all-off, vanity share, B share), then two
// padding bytes. D receives the remainder of the switched energy.
// The baseline is in texture order, the changes in sparse cell order.
export function ambientProbes(cells,split,fields) {
  const stride=cells.length/6
  const base=endpoint(cells,split)
  const layers=fields.map(field=>{
    const {samples,packed}=field
    const ids=new Uint32Array(samples)
    const full=new Uint8Array(24*samples)
    const switches=new Uint8Array(splitBytes*samples)
    if(packed.byteLength!==samples*hingeBytes)throw Error('Invalid hinge probe size')
    const records=new DataView(packed.buffer,packed.byteOffset,packed.byteLength)
    for(let i=0,k=0;i<samples;i++,k+=hingeBytes){
      const cell=records.getUint32(k,true)
      if(4*cell>=stride)throw Error('Invalid hinge probe')
      ids[i]=4*cell
      full.set(packed.subarray(k+4,k+28),i*24)
      switches.set(packed.subarray(k+28,k+28+splitBytes),i*splitBytes)
    }
    return {field,ids,open:endpoint(full,switches)}
  })
  return (wash,desk,bedB=1)=>{
    base.set(wash,desk,bedB)
    cells.set(base.lit)
    for(const {field,ids,open} of layers) {
      const t=field.amount
      if(t<=0)continue
      open.set(wash,desk,bedB)
      for(let j=0;j<ids.length;j++){
        for(let k=ids[j],a=0;a<6;a++,k+=stride){
          for(let c=0;c<4;c++){
            const m=k+c, b=base.lit[m], v=open.lit[24*j+4*a+c]
            if(v===b)continue
            const q=cells[m]
            cells[m]=Math.min(255,Math.round(Math.sqrt(Math.max(0,q*q+t*(v*v-b*b)))))
          }
        }
      }
    }
  }
}
