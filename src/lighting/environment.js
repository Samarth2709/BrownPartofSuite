import * as T from 'three'

// The file stores sqrt(radiance / 16) to keep dark corners smooth in eight
// bits. Decode before generating mipmaps. Averaging encoded values first
// would lose half the energy of an edge between a bright window and a wall.
const linear = Uint16Array.from({length:256},(_,i)=>T.DataUtils.toHalfFloat(16*(i/255)**2))

export function reflectionArray(bytes,width,layers) {
  if(bytes.length!==2*width*width*layers)throw Error('Unexpected reflection map dimensions')
  const values=new Uint16Array(bytes.length)
  for(let i=0;i<bytes.length;i+=4){
    values[i]=linear[bytes[i]]
    values[i+1]=linear[bytes[i+1]]
    values[i+2]=linear[bytes[i+2]]
    values[i+3]=0x3c00 // 1.0
  }
  const env=new T.DataArrayTexture(values,width,width/2,layers)
  env.type=T.HalfFloatType
  env.wrapS=T.RepeatWrapping
  env.generateMipmaps=true
  env.minFilter=T.LinearMipmapLinearFilter
  env.magFilter=T.LinearFilter
  env.needsUpdate=true
  return env
}
