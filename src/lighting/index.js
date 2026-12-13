import {doorLight} from './doors.js'
import {leafContacts,leafFunctions} from './contacts.js'
import {reflectionArray} from './environment.js'
import {glossFields,glossFunctions} from './gloss.js'
import {residentShadows,residentFunctions} from './residents.js'
import * as T from 'three'
import { barriers, fullyBlocked, sweptDoors, crossesDoor } from './occluders.js'
import { bakeFormat, collect, sky, daylight, sunDir, eastSky } from './scene.js'
import { splitBytes } from './probes.js'
import { batch, batchDoors } from './batch.js'
import { shadowCache, shadowFunctions } from './shadow.js'

function texture3(bytes, x, y, z) {
  const t = new T.Data3DTexture(bytes, x, y, z)
  t.minFilter = t.magFilter = T.LinearFilter
  t.needsUpdate = true
  return t
}

async function readBake(path, data, renderer, hingeNodes) {
  const read = async file => {
    const response = await fetch(path + file, {cache: 'no-store'})
    if (!response.ok) throw new Error('Missing H206 lighting. Run node scripts/bake/index.mjs --fast')
    return response
  }
  const manifest = await (await read('lighting.json')).json()
  const { signature, staticCorners, width, height, dimensions: [x,y,z], origin, step,
    captures, envSize, format } = manifest
  if (format !== bakeFormat || signature !== data.signature || staticCorners !== data.staticCorners) {
    throw new Error('Stale H206 lighting (' + signature + ' vs ' + data.signature +
      '). Rebuild with node scripts/bake/index.mjs --fast')
  }
  const stream = (await read('radiance.bin.gz?v=' + signature)).body
  const buffer = await new Response(stream.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  let offset = 0
  const bytes = count => { const b = new Uint8Array(buffer, offset, count); offset += count; return b }
  const charts = new Uint16Array(buffer, 0, staticCorners * 2)
  offset += charts.byteLength
  const texels = manifest.half
    ? new Uint16Array(buffer, offset, width*height*4)
    : bytes(4*width*height)
  if (manifest.half) offset += texels.byteLength
  const atlas = new T.DataTexture(texels, width, height, T.RGBAFormat,
    manifest.half ? T.HalfFloatType : T.UnsignedByteType)
  atlas.minFilter = atlas.magFilter = T.LinearFilter
  atlas.needsUpdate = true
  const volume = texture3(bytes(x*y*z*24), x, y, z*6)
  const room = texture3(bytes(x*y*z*4), x, y, z)
  const split=bytes(x*y*z*splitBytes)
  // A flag in the otherwise unused fourth byte marks cells for which all
  // eight corners refer to one panorama. Opening doors changes irradiance
  // but never the assignment of reflection captures.
  const ids=room.image.data,prior=[4,4*x,4*x+4,4*x*y,4*x*y+4,4*x*(y+1),4*x*(y+1)+4]
  for(let k=0;k<z-1;k++)for(let j=0;j<y-1;j++)for(let i=0;i<x-1;i++){
    const at=4*(i+x*(j+y*k))
    ids[at+3]=prior.every(o=>ids[at+o]===ids[at])?255:0
  }
  // Capture IDs stay fixed through changes to the diffuse probe field.
  const offCaptures=manifest.offCaptures??[]
  const layers=captures.length+offCaptures.length
  const env = reflectionArray(bytes(2*envSize*envSize*layers),envSize,layers)
  const ao = manifest.occlusion
    ? new T.DataTexture(bytes(width*height*4), width, height, T.RGBAFormat)
    : new T.DataTexture(new Uint8Array([255]), 1, 1, T.RedFormat)
  ao.minFilter = ao.magFilter = T.LinearFilter
  ao.needsUpdate = true
  const shadowLayers = manifest.shadowLayers || 0
  const pages=manifest.shadowPages
  const [mw,mh,ml]=pages ? [pages[0],pages[0],pages[1]] : [width,height,shadowLayers]
  // Share one RGBA8 texture array for shadow pages and curved vertices.
  // The vertex shader addresses only the appended layers. This keeps even
  // textured, normal-mapped surfaces inside WebGL2's 16-sampler budget.
  const layer=mw*mh*4,detail=manifest.curvedShadows
  let mask=null,palettes
  if(ml){
    let data=bytes(ml*layer),layers=ml
    if(detail){
      palettes=bytes(detail.palettes*8)
      const values=bytes(detail.rows*8192)
      layers+=Math.ceil(values.length/layer)
      const combined=new Uint8Array(layers*layer)
      combined.set(data)
      combined.set(values,data.length)
      data=combined
    }
    mask=new T.DataArrayTexture(data,mw,mh,layers)
    mask.minFilter=mask.magFilter=T.LinearFilter
    mask.needsUpdate=true
  }
  const openings=doorLight(renderer,manifest,bytes,hingeNodes,volume,split)
  const contacts=leafContacts(manifest.contacts,bytes,hingeNodes)
  const fields=glossFields(manifest.glossFields??[],bytes)
  if(fields.length!==data.fields.length)throw Error('Stale H206 gloss fields')
  if (offset !== buffer.byteLength) throw new Error('H206 lighting size mismatch')
  const anchorsData=new Float32Array(captures.flat())
  // The w values of center, lower and upper respectively select the
  // optional vanity, D and B lamp-off panoramas.
  offCaptures.forEach(([id,circuit],i)=>{anchorsData[12*id+4*circuit+3]=captures.length+i})
  return {
    charts, manifest, openings, contacts, palettes, fields, anchorsData,
    uniforms: {
      ...openings?.uniforms,
      ...(palettes?{hCurved:{value:ml},hFirstSmooth:{value:detail.first}}:{}),
      ...(mask ? {hMask: {value:mask}} : {}),
      ...(pages ? {hTiles: {value:new T.Vector2(pages[2],pages[3])}} : {}),
      hMap: {value: atlas}, hOcclusion: {value: ao}, hVolume: {value: volume}, hRoom: {value: room},
      hEnv: {value: env},
      hGrid: {value: new T.Vector4(...origin, step)},
      hDims: {value: new T.Vector4(x, y, z, Math.log2(envSize))}
    }
  }
}

// World-space forward light lists. One cell covers a small volume, independent
// of eye position and projection. The same lists also work for planar mirrors.
function lightLists(sources, draws, planes, sweeps, palettes, area, anchors) {
  const positions = sources.map(l => l.p.toArray())
  const center = []
  const size = .5
  const bounds = new T.Box3()
  for (const mesh of draws) bounds.union(mesh.geometry.boundingBox)
  if (bounds.isEmpty()) bounds.expandByPoint(new T.Vector3())
  bounds.expandByScalar(1.5)
  const [x,y,z] = bounds.getSize(new T.Vector3()).divideScalar(size).ceil().toArray()
  const row = 4 + (palettes?.length||0)/8
  // Both room captures and emitters have three vec4 parameters. Put the
  // capture records below the emitters to leave a sampler for the gloss
  // field even with all three material textures, masks and actor shadows.
  const captures=(anchors?.length??0)/12
  const color = new Float32Array(Math.max(1, sources.length+captures) * row*4)
  for(let i=0;i<captures;i++)color.set(anchors.subarray(i*12,i*12+12),(sources.length+i)*row*4)
  // Cell entries reserve the high bit for swept door shadows, and zero for
  // end-of-list. Both the baked and the live path use the same table.
  if (sources.length > 127) throw new Error('More than 127 light sources')
  sources.forEach(({p,r,rgb,range,axis,circuit,profile}, i) => {
    color.set([...p,r,...rgb,range,...axis,8*profile+2*circuit+(axis.lengthSq()>.5?1:0)], i * row*4)
    // Palette entries beyond the three lamp parameters identify a channel
    // in the interpolated mask. Zero is fully occluded, -1 stays live.
    // The final texel points to the first cube for finite-source integration.
    color[4*(i*row+row-1)]=area[i]
    for(let col=3;col<row-1;col++){
      const entries=palettes.subarray(8*(col-3),8*(col-2))
      color[4*(i*row+col)]=range<=.55?-1:entries.indexOf(i+1)+1
    }
  })
  const table = new T.DataTexture(color, row, color.length/(row*4), T.RGBAFormat, T.FloatType)
  table.needsUpdate = true
  const stride = x*y*z
  const bytes = new Uint8Array(stride * 4 * Math.max(1, Math.ceil(sources.length/4)))
  const point = new T.Vector3()
  let layers = 1
  for (let c = 0; c < stride; c++) {
    point.set(c % x, Math.floor(c/x) % y, Math.floor(c/(x*y)))
      .addScalar(.5).multiplyScalar(size).add(bounds.min)
    point.toArray(center)
    // Conservative sphere-cell overlap. A fixed top-N cutoff would cause
    // visible discontinuities where a bright but occluded lamp displaces one
    // that is actually visible through a doorway.
    let n = 0
    for (let i = 0; i < sources.length; i++) {
      const l = sources[i]
      if (point.distanceToSquared(l.p) > (l.range + .87*size)**2) continue
      if (fullyBlocked(planes, positions[i], center, size, l.r)) continue
      const live = sweeps && crossesDoor(sweeps, positions[i], center, Math.max(size*.5, l.r))
      bytes[4 * (c + stride * (n >> 2)) + (n & 3)] = i + 1 + (live ? 128 : 0)
      n++
    }
    layers = Math.max(layers, Math.ceil(n/4))
  }
  const grid = texture3(bytes.subarray(0,4*stride*layers), x, y, z*layers)
  grid.minFilter = grid.magFilter = T.NearestFilter
  return {
    hSources: {value: table}, hAnchorBase:{value:sources.length}, hCells: {value: grid}, hLayers: {value: layers},
    hCellBox: {value: new T.Vector4(...bounds.min, size)}
  }
}

const functions = /* glsl */`
varying vec3 hWorld;
uniform float hBounce;
uniform vec3 hEastSky;
uniform vec3 hCircuits;

uniform vec3 hSky, hDaylight, hDir;
uniform vec4 hCellBox;
uniform sampler2D hSources;
uniform int hLayers;
uniform highp sampler3D hCells;
#ifdef H_BAKED
  uniform vec4 hGrid, hDims;
  uniform highp sampler3D hVolume, hRoom;
  uniform highp sampler2DArray hEnv;
  uniform sampler2D hMap, hOcclusion;
  uniform int hAnchorBase;
  #ifdef H_SURFACE
    varying vec2 hUV;
    #ifdef H_TRANSFER
      uniform sampler2D hTransfer;
      varying vec4 hSoftChange;
    #endif
    varying vec4 hSoftLight;
    varying vec4 hSoftCover;
    #ifdef H_CURVED
      varying vec4 hFixed0,hFixed1;
    #endif
    #ifdef H_MASK
      uniform highp sampler2DArray hMask;
      #ifdef H_PAGES
        uniform vec2 hTiles;
        float hShadowPage(int id) {
          vec2 pixel = hUV * vec2(textureSize(hMap,0)) - .5;
          ivec2 tile = ivec2(pixel) >> 4;
          int key = (id*int(hTiles.y) + tile.y)*int(hTiles.x) + tile.x;
          ivec3 at = ivec3(key & 1023,(key >> 10) & 1023,key >> 20);
          ivec4 page = ivec4(texelFetch(hMask,at,0)*255. + .5);
          if (page.w == 0) return 0.;
          if (page.w == 255) return 1.;
          vec2 c = vec2(page.xy*17 - tile*16) + pixel + .5;
          return textureLod(hMask,vec3(c*(1./1024.),float(page.z)),0.)[page.w-1];
        }
      #else
        float hShadowPage(int id) {
          return textureLod(hMask,vec3(hUV,float(id>>2)),0.)[id&3];
        }
      #endif
    #endif
  #endif
  vec4 hDecode(vec4 c) { return c*c*vec4(16.,16.,16.,1.); }
  vec4 hProbe(vec3 p, float side) {
    p.z = (p.z + side) / 6.;
    return hDecode(texture(hVolume,p));
  }
  vec3 hReflection(int id, vec3 pos, vec3 direction, float roughness) {
    vec4 center = texelFetch(hSources, ivec2(0,hAnchorBase+id), 0);
    vec4 lower = texelFetch(hSources, ivec2(1,hAnchorBase+id), 0);
    vec3 anchor = center.xyz;
    vec3 lo = lower.xyz;
    vec4 upper = texelFetch(hSources, ivec2(2,hAnchorBase+id), 0);
    // Box projection corrects parallax near walls on smooth metal and tile.
    vec3 limits = (mix(lo, upper.xyz, step(vec3(0.),direction)) - pos) / (direction + vec3(.000001));
    float t = min(min(limits.x,limits.y),limits.z);
    vec3 corrected = normalize(pos - anchor + direction * max(.0,t));
    vec3 d = normalize(mix(direction, corrected, smoothstep(.0,.35,t) * (1.-roughness)));
    vec2 uv = vec2(atan(d.z,d.x) * .15915494 + .5, asin(clamp(d.y,-1.,1.)) * .31830989 + .5);
    float lod = clamp(log2(max(1.,roughness*roughness*exp2(hDims.w)*.42)),.0,hDims.w-1.);
    vec3 lit = textureLod(hEnv,vec3(uv,float(id)),lod).rgb;
    vec3 result = lit;
    if(center.w>0. && hCircuits.x<1.)
      result += (textureLod(hEnv,vec3(uv,center.w),lod).rgb-lit)*(1.-hCircuits.x);
    if(lower.w>0. && hCircuits.y<1.)
      result += (textureLod(hEnv,vec3(uv,lower.w),lod).rgb-lit)*(1.-hCircuits.y);
    if(upper.w>0. && hCircuits.z<1.)
      result += (textureLod(hEnv,vec3(uv,upper.w),lod).rgb-lit)*(1.-hCircuits.z);
    return max(result,vec3(0.));
  }
  vec3 hRadiance(vec3 grid, vec3 pos, vec3 direction, float roughness) {
    // Trilinearly blend radiance, never the integer layer indices. Collapse
    // the common case of a single capture or two adjacent captures first.
    vec3 v = grid * hDims.xyz - .5;
    ivec3 base = clamp(ivec3(floor(v)), ivec3(0), ivec3(hDims.xyz)-2);
    vec4 first=texelFetch(hRoom,base,0);
    if(first.a>.5)return hReflection(int(first.r*255.+.5),pos,direction,roughness);
    vec3 f = smoothstep(vec3(0.),vec3(1.),v-vec3(base));
    int id0 = -1, id1 = -1;
    float w0 = .0, w1 = .0;
    vec3 extra = vec3(.0);
    for (int k=0; k<8; k++) {
      ivec3 offset = ivec3(k & 1, (k>>1)&1, k>>2);
      int id = int(texelFetch(hRoom,base+offset,0).r * 255. + .5);
      vec3 w = mix(1. - f, f, vec3(offset));
      float weight = w.x * w.y * w.z;
      if (id == id0 || id0 < 0) { id0 = id; w0 += weight; }
      else if (id == id1 || id1 < 0) { id1 = id; w1 += weight; }
      else extra += weight * hReflection(id,pos,direction,roughness);
    }
    vec3 result = w0 * hReflection(id0,pos,direction,roughness);
    if (id1 >= 0) result += w1 * hReflection(id1,pos,direction,roughness);
    return result + extra;
  }
#endif
`

const illuminate = /* glsl */`
vec3 hNormal = normalize(geometryNormal * mat3(viewMatrix));
vec3 hSurface = normalize(nonPerturbedNormal * mat3(viewMatrix));
vec3 hEye = normalize(cameraPosition - hWorld);
vec3 hReflect = reflect(-hEye, hNormal);
#ifdef H_BAKED
  vec3 coord = (hWorld + hSurface * (.56 * hGrid.w) - hGrid.xyz) / hGrid.w;
  vec3 grid = (clamp(coord, vec3(0.), hDims.xyz - 1.) + .5) / hDims.xyz;
  float aperture=1.;
  #ifdef H_SURFACE
    vec4 incident;
    vec3 coverage;
    if(hBRDF.z>.9) {
      incident=hSoftLight;
      coverage=hSoftCover.rgb;
    } else {
      incident=hDecode(texture2D(hMap,hUV));
      vec4 ao=texture2D(hOcclusion,hUV);
      coverage=ao.rgb;
      aperture=ao.a;
    }
    #ifdef H_TRANSFER
      vec4 change=hBRDF.z>.9?hSoftChange:texture2D(hTransfer,hUV);
      coverage.r=clamp(coverage.r+change.a,0.,1.);
    #endif
    float openness=coverage.r;
    // Smooth samples use alpha as the light palette index.
    if(hBRDF.z>.9)aperture=openness;
    float bounceScale=clamp(1.-dot(coverage.gb,1.-hCircuits.xy),.0,1.);
    incident.rgb*=bounceScale;
  #else
    float openness = 1.;
    // Circuit colours have already been resolved for each lobe.
    vec3 s = step(vec3(0.),-hNormal);
    vec3 w = hNormal * hNormal;
    vec4 incident = hProbe(grid, s.x) * w.x + hProbe(grid, 2.+s.y) * w.y + hProbe(grid, 4.+s.z) * w.z;
  #endif
  #ifdef H_TRANSFER
    incident.rgb=max(vec3(0.),incident.rgb+change.rgb);
  #endif
  vec3 skyTerm = incident.a * (hWorld.x>9.72?hEastSky:hSky);
  #ifdef H_LEAF_CONTACT
    vec2 visible=hLeafVisibility();
    openness=visible.x*visible.y;
    aperture=openness;
    // The probe already contains broad room shading. Keep some inter-
    // reflection from the enclosing wall and the backs of the fittings.
    float contact=mix(.40,1.,visible.x)*mix(.23,1.,visible.y);
    incident.rgb*=contact;
    skyTerm*=contact;
  #endif
  vec3 diffuseGI = incident.rgb * (hBounce * mix(.75, 1., openness)) + skyTerm;
  #ifdef H_ACTORS
    float nearContact=hGroundAO(hWorld,hSurface);
    diffuseGI*=nearContact;
    openness*=nearContact;
  #endif
  irradiance += diffuseGI;
  // The diffuse integral already includes visibility. Recover only some of
  // the near-contact detail softened by denoising. Suppress room reflections
  // in crevices and transition to local irradiance for very rough surfaces.
  vec3 roughRoom = (incident.rgb + skyTerm) * RECIPROCAL_PI;
  vec3 localReflection;
  #ifdef H_GLOSS
    // The field already integrates visibility over the coating's rough
    // lobe. Non-horizontal edges revert to the ordinary room capture.
    float fieldWeight=smoothstep(.94,.999,hSurface.y)*
      (1.-smoothstep(.002,.008,abs(hPlane-hWorld.y)));
    if(fieldWeight>.999) localReflection=hGloss(hWorld,hReflect);
    else {
      localReflection=hRadiance(grid,hWorld,hReflect,material.roughness);
      if(fieldWeight>0.)localReflection=mix(localReflection,hGloss(hWorld,hReflect),fieldWeight);
    }
  #else
    localReflection = material.roughness >= .82 ? roughRoom : hRadiance(grid, hWorld, hReflect, material.roughness);
  #endif
  // Direct GGX highlights are independently shadowed. The probe covers
  // only the reflected room. Occlude it where the reflected lobe sees a
  // nearby obstruction, fading back to ambient visibility at grazing angles.
  float align=smoothstep(.24,.93,dot(hSurface,hReflect));
  #ifdef H_OCCLUSION_POWER
    // Tighten the near-normal visibility for rough coatings. Apply it
    // solely to distant reflected radiance. The direct term and the
    // cosine integral already account for the local blockers.
    aperture=pow(max(aperture,0.),H_OCCLUSION_POWER);
  #endif
  float reflectionAccess=mix(openness,aperture,align);
  float radianceWeight=mix(.085, 1., reflectionAccess)*mix(.74,1.,openness);
  #ifdef H_GLOSS
    // The varnish is a second dielectric interface over the wood or stone.
    // The field was sampled at the surface, so it already includes the
    // chair backs, upholstery and walls that would block the window.
    float finish=hClearFinish*fieldWeight;
    radianceWeight=mix(radianceWeight,1.,finish);
    float glossEdge=1.-clamp(dot(hNormal,hEye),0.,1.);
    float coatFresnel=finish*(.04+.96*pow(glossEdge,5.));
  #endif
  radiance += mix(localReflection, roughRoom, smoothstep(.31,.82,material.roughness))
    * radianceWeight;
#else
  // Geometry preview only. No preview ambient term survives a real bake.
  irradiance += hBounce * vec3(.75,.70,.65) * (1.+.28*hNormal.y);
  radiance += vec3(.18,.17,.155) * (1.+.45*hReflect.y);
#endif
material.multiScatteringCompensation = 1. + material.specularColorBlended *
  (1. / max(.001, material.dfg.x + material.dfg.y) - 1.);
mat2 spin = hRotation();
if (dot(hSurface, hDir) > .0) {
  float vis = sunVisibility(hWorld, hSurface, spin);
  if (vis > .0) {
    directLight.color = hDaylight * vis;
    directLight.direction = mat3(viewMatrix) * hDir;
    RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir,
      geometryClearcoatNormal, material, reflectedLight);
  }
}
ivec3 dims = textureSize(hCells,0);
dims.z /= hLayers;
ivec3 cell = clamp(ivec3((hWorld - hCellBox.xyz) / hCellBox.w), ivec3(0), dims-1);
ivec4 ids;
for (int k=0; k<H_LIST_SIZE; k++) {
  if ((k & 3) == 0) ids = ivec4(texelFetch(hCells,cell+ivec3(0,0,(k>>2)*dims.z),0)*255. + .5);
  int id = ids[k & 3]-1;
  if (id < 0) break;
  #ifdef H_MASK
    bool live = id >= 128;
    id &= 127;
  #endif
  vec4 fixture = texelFetch(hSources,ivec2(0,id),0);
  vec4 power = texelFetch(hSources,ivec2(1,id),0);
  vec3 toward = fixture.xyz - hWorld;
  float d2 = dot(toward,toward);
  if (d2 >= power.w*power.w || dot(toward,hSurface) <= 0. || dot(toward,hNormal) <= 0.) continue;
  vec4 axis = texelFetch(hSources,ivec2(2,id),0);
  bool opal=axis.w>=24.;
  bool recessed=!opal && axis.w>=16.;
  bool drum=axis.w>=8. && axis.w<16.;
  axis.w=mod(axis.w,8.);
  if(axis.w>1.5) {
    power.rgb*=axis.w<3.5?hCircuits.x:(axis.w<5.5?hCircuits.y:hCircuits.z);
    axis.w=mod(axis.w,2.);
  }
  float c = -dot(axis.xyz, toward) * inversesqrt(max(.000001,d2));
  float profile = axis.w < .5 ? 1. : .022 + .978 * smoothstep(-.32,.25,c) * (.47+.53*saturate(c));
  if (opal) profile*=.32+.68*saturate(c);
  // Recessed opal downlights have a broad central beam. The milky
  // return around the lens transmits a little light at grazing angles.
  if (recessed) profile=.034+.966*pow(saturate(c),2.18);
  // A 136 mm drum with 77 mm above and 113 mm below the bulb. The
  // finite bulb softens the transition through the two open rims.
  if (drum) profile=.105+.895*smoothstep(-.112,.112,abs(c)-(c>0.?.493:.639));
  float falloff = pow2(1. - pow2(d2 / (power.w*power.w))) / (d2 + fixture.w*fixture.w);
  if (max3(power.rgb) * falloff * profile < .0005) continue;
  #if defined(H_MASK) && defined(H_SURFACE)
    float visibility;
    bool detail = hBRDF.z > .5 || !gl_FrontFacing;
    visibility = detail ? 1. : hShadowPage(id);
    #ifdef H_CURVED
      if(hBRDF.z>.9 && gl_FrontFacing && hSoftCover.a>.001){
        int channel=int(texelFetch(hSources,ivec2(2+int(255.*hSoftCover.a+.5),id),0).r);
        if(channel>=0){
          detail=false;
          visibility=channel==0?0.:channel<=4?hFixed0[clamp(channel-1,0,3)]:hFixed1[clamp(channel-5,0,3)];
        }
      }
    #endif
    if (visibility > .0 && (live || detail)) {
      visibility *= pointVisibility(id,-toward,hSurface,fixture.w,spin,!detail);
    }
  #else
    float visibility = pointVisibility(id,-toward,hSurface,fixture.w,spin,false);
  #endif
  if (visibility <= 0.) continue;
  #ifdef H_ACTORS
    visibility *= hActorVisibility(id,hWorld,fixture);
    visibility *= .6+.4*nearContact;
  #endif
  directLight.direction = mat3(viewMatrix) * toward * inversesqrt(max(.000001,d2));
  directLight.color = power.rgb * (visibility * falloff * profile);
  // The image of a nearby lamp has a soft rim and a finite centre. Average
  // the GGX normal distribution over its apparent disc in the half-vector
  // tangent plane. Fresnel and masking vary slowly enough to evaluate at
  // the centre. Only the specular term changes, conserving incident power.
  vec3 beforeLamp = reflectedLight.directSpecular;
  RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir,
    geometryClearcoatNormal, material, reflectedLight);
  float radius2 = fixture.w*fixture.w / (d2+fixture.w*fixture.w);
  if (material.roughness < .72 && radius2 > .00001) {
    vec3 halfRay = directLight.direction + geometryViewDir;
    float magnitude2 = max(dot(halfRay,halfRay),.00001);
    float cosine2 = min(1.,pow2(dot(geometryNormal,halfRay))/magnitude2);
    float a2 = pow2(pow2(max(.045,material.roughness)));
    // Foreshortening turns the disk into an ellipse. Match its area and
    // the half-vector Jacobian at grazing incidence.
    float projected = drum || axis.w<.5 ? 1. : recessed ? max(.06,c) : .27+.73*max(c,0.);
    float r2 = .25*radius2*projected*(1.-a2)*inversesqrt(max(.08,.25*magnitude2));
    float h2 = (1.-cosine2)*(1.-a2);
    float q = a2+h2-r2;
    float D = sqrt(q*q + 4.*a2*r2);
    // Rationalise the numerator outside the source to avoid cancellation.
    float factor = pow2(a2+h2)*(q >= 0. ? 2./(D*(D+q)) : (.5-.5*q/D)/(a2*r2));
    reflectedLight.directSpecular = beforeLamp+(reflectedLight.directSpecular-beforeLamp)*factor;
  }
}
`

function patch(m, uniforms, baked, merged, surface = false) {
  const old = m.onBeforeCompile
  const key = m.customProgramCacheKey() + '/' + (m.userData.occlusionPower ?? 1) + '/' + !!uniforms.hContactField + '/' + !!uniforms.hCoating
  m.customProgramCacheKey = () => key + 'h206/' + +baked + '/' + +merged + '/' + +surface + '/' + uniforms.hLayers.value + '/' + !!uniforms.hMask + '/' + !!uniforms.hTiles + '/' + !!uniforms.hActors + '/' + !!uniforms.hTransfer + '/' + !!uniforms.hCurved
  m.onBeforeCompile = function(shader, renderer) {
    old.call(this, shader, renderer)
    Object.assign(shader.uniforms, uniforms)
    // A constant loop bound lets ANGLE specialize the inner shadow loop.
    // Keep the full cell capacity so no nearby lamp vanishes on a boundary.
    shader.defines.H_LIST_SIZE = uniforms.hLayers.value * 4
    if (baked) shader.defines.H_BAKED = 1
    if (uniforms.hCoating) {
      shader.defines.H_GLOSS = 1
      shader.uniforms.hClearFinish = { value: m.userData.clearFinish ?? 0 }
    }
    if (uniforms.hContactField) shader.defines.H_LEAF_CONTACT = 1
    if (surface && m.userData.occlusionPower)
      shader.defines.H_OCCLUSION_POWER = m.userData.occlusionPower.toFixed(3)
    if (surface) shader.defines.H_SURFACE = 1
    if (surface && uniforms.hActors && baked) shader.defines.H_ACTORS = 1
    if (uniforms.hMask) shader.defines.H_MASK = 1
    if (uniforms.hMask && uniforms.hTiles) shader.defines.H_PAGES = 1
    if (surface && uniforms.hTransfer) shader.defines.H_TRANSFER=1
    if (surface && uniforms.hCurved) shader.defines.H_CURVED=1
    shader.vertexShader = 'varying vec3 hWorld;\n' +
      (uniforms.hContactField ? 'varying vec3 hHinge;\n' : '') +
      (merged ? 'attribute vec3 brdf; varying vec3 hBRDF;\n' : '') +
      (surface && baked ? `attribute vec2 giUV;
        varying vec2 hUV;
        varying vec4 hSoftLight;
        varying vec4 hSoftCover;
        uniform sampler2D hMap,hOcclusion;
        #ifdef H_CURVED
          varying vec4 hFixed0,hFixed1;
          uniform highp sampler2DArray hMask;
          uniform int hCurved,hFirstSmooth;
        #endif
        #ifdef H_TRANSFER
          varying vec4 hSoftChange;
          uniform sampler2D hTransfer;
        #endif
      ` : '') +
      shader.vertexShader.replace('#include <project_vertex>', `
        #include <project_vertex>
        hWorld = (modelMatrix * vec4(transformed,1.)).xyz;
        #ifdef H_LEAF_CONTACT
          hHinge = transformed;
        #endif
        ${merged ? 'hBRDF = brdf;' : ''}
        ${surface && baked ? `
          hUV = giUV;
          hSoftLight=vec4(0.);
          #ifdef H_TRANSFER
            hSoftChange=vec4(0.);
          #endif
          hSoftCover=vec4(0.);
          #ifdef H_CURVED
            hFixed0=vec4(0.);
            hFixed1=vec4(0.);
          #endif
          if(brdf.z>.9){
            ivec2 loc=ivec2(giUV*vec2(textureSize(hMap,0)));
            vec4 Li=texelFetch(hMap,loc,0);
            hSoftLight=Li*Li*vec4(16.,16.,16.,1.);
            hSoftCover=texelFetch(hOcclusion,loc,0);
            #ifdef H_CURVED
              int j=loc.y*textureSize(hMap,0).x + loc.x - hFirstSmooth;
              int t=2*j;
              #ifdef H_PAGES
                ivec3 c=ivec3(t&1023,(t>>10)&1023,hCurved+(t>>20));
              #else
                ivec2 dim=textureSize(hMask,0).xy;
                ivec3 c=ivec3(t%dim.x,(t/dim.x)%dim.y,hCurved+t/(dim.x*dim.y));
              #endif
              hFixed0=texelFetch(hMask,c,0);
              hFixed1=texelFetch(hMask,c+ivec3(1,0,0),0);
            #endif
            #ifdef H_TRANSFER
              hSoftChange=texelFetch(hTransfer,loc,0);
            #endif
          }
        ` : ''}`)
    shader.fragmentShader = functions + shadowFunctions + residentFunctions + leafFunctions + glossFunctions +
      (merged ? 'varying vec3 hBRDF;\n' : '') +
      shader.fragmentShader
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' +
          (merged ? 'roughnessFactor *= hBRDF.x; metalnessFactor *= hBRDF.y;' : ''))
        .replace('#include <lights_fragment_maps>', illuminate)
        .replace('#include <opaque_fragment>', `
          #ifdef H_GLOSS
            // Reflection and transmitted substrate share the same energy.
            outgoingLight=mix(outgoingLight,localReflection,coatFresnel);
          #endif
          #include <opaque_fragment>
          #ifdef OPAQUE
            gl_FragColor.a=material.roughness*(metalnessFactor>.56?-1.:1.);
          #endif
        `)
  }
  m.needsUpdate = true
}

export async function setupLighting(renderer, scene, camera, lights, options = {}) {
  const data = collect(scene, lights)
  const hingeNodes=[]
  scene.traverse(n=>{if(n.userData.door)hingeNodes.push(n)})
  hingeNodes.push(...data.folds)
  const bake = options.preview ? null : await readBake(options.path ?? '/gi/', data, renderer, hingeNodes)
  renderer.outputColorSpace = T.SRGBColorSpace
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = options.exposure ?? (options.preview ? 1.95 : 1.45)
  const { draws, materials } = batch(scene, data.surfaces, bake?.charts, options.zone)
  const doors = batchDoors(data.moving)
  const moving = [...doors.draws.map(node => ({node})), ...doors.loose]
  const planes = barriers(data.surfaces)
  const cache = shadowCache(renderer, draws, moving, data.sources, options, planes)
  const residents=bake && options.occupantLight!==false ? residentShadows(renderer,scene.getObjectByName('Life in H206'),data.sources,camera) : null
  const sweeps = bake?.uniforms.hMask ? sweptDoors(doors) : null
  if (bake && (!sweeps || options.masks === false)) delete bake.uniforms.hMask
  if(bake && (options.liveCurves || !bake.uniforms.hMask))delete bake.uniforms.hCurved
  const uniforms = {
    hBounce: {value: 1}, hCircuits:{value:new T.Vector3(1,1,1)}, hSky: {value: new T.Vector3(...sky)}, hEastSky: {value: new T.Vector3(...eastSky)},
    hDaylight: {value: new T.Vector3(...daylight)}, hDir: {value: sunDir},
    ...lightLists(data.sources, draws, planes, bake?.uniforms.hMask && sweeps,bake?.uniforms.hCurved && bake.palettes,cache.first,bake?.anchorsData), ...cache.uniforms, ...bake?.uniforms, ...residents?.uniforms
  }
  for (const m of materials) {
    const field=bake?.fields[m.userData.field-1]
    patch(m,field?{...uniforms,...field}:uniforms,!!bake,true,true)
  }
  for (const {parent,material} of doors.draws) {
    const contact=bake?.contacts?.lookup.get(parent)
    patch(material,contact?{...uniforms,...contact}:uniforms,!!bake,true)
  }
  const mobile = new Map()
  for (const node of new Set([...doors.loose.map(s => s.node), ...data.extras])) {
    if (node.userData.mirror || !node.material.isMeshStandardMaterial) continue
    const src = node.material
    if (!mobile.has(src)) {
      const material = src.clone()
      patch(material, uniforms, !!bake, false)
      mobile.set(src, material)
    }
    node.material = mobile.get(src)
  }
  // Outdoor facade materials are lit by open sky and daylight only. Interior
  // shaders do not sample this term, so closed ceiling slabs stay opaque.
  const outside = new Map()
  for (const node of data.exterior) {
    const src = node.material
    if (!src.isMeshStandardMaterial) continue
    if (!outside.has(src)) {
      const m = src.clone()
      m.onBeforeCompile = shader => {
        shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_maps>', `
          vec3 normalWS = geometryNormal * mat3(viewMatrix);
          irradiance += vec3(1.5,2.25,3.75) * (1. + .43 * normalWS.y)
                     + vec3(.9,.86,.8) * max(.0,dot(normalWS,vec3(-.72,.67,.14)));
          radiance += vec3(.43,.55,.73);`)
      }
      outside.set(src,m)
    }
    node.material = outside.get(src)
  }
  const lamps = [...mobile.values()].filter(m=>m.userData.circuit).map(m=>[m,m.emissiveIntensity])
  const stats = {
    baked: !!bake, smoothShadows: !!bake?.uniforms.hCurved, maskedShadows: !!bake?.uniforms.hMask, signature: data.signature,
    staticParts: data.surfaces.length,
    batches: draws.length, materials: materials.length, triangles: data.staticCorners / 3,
    dynamic: data.moving.length, doorBatches: moving.length, shadows: cache.stats, openings:bake?.openings?.stats, residents: residents?.stats, bake: bake?.manifest, indirect: true
  }
  return {
    stats, batches: draws,
    update() {
      for(const part of data.folds)part.userData.fold.follow(camera.position)
      bake?.openings?.update(uniforms.hCircuits.value)
      bake?.contacts?.update()
      cache.update()
      residents?.update()
    },
    setCircuits(wash,desk,bedB=1) {
      const levels=uniforms.hCircuits.value.set(wash,desk,bedB)
      for(const [m,base] of lamps){
        const v=levels.getComponent(m.userData.circuit-1)
        m.emissiveIntensity=base*T.MathUtils.smoothstep(v,.21,1)
      }
    },
    setIndirect(enabled) { stats.indirect = !!enabled; uniforms.hBounce.value = +!!enabled },
    dispose() {
      bake?.openings?.dispose()
      bake?.contacts?.dispose()
      for(const field of bake?.fields??[])field.hCoating.value.dispose()
      cache.dispose()
      residents?.dispose()
      for (const {value} of Object.values(uniforms)) if (value?.isTexture && !value.isRenderTargetTexture) value.dispose()
      for (const m of [...materials, ...doors.materials, ...mobile.values(), ...outside.values()]) m.dispose()
      for (const m of [...draws, ...doors.draws]) m.geometry.dispose()
    }
  }
}
