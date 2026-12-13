import * as T from 'three'
import { areaFunctions, bands, movingGrid, nearSweeps, virtualSources } from './area.js'
import { hiddenBox } from './occluders.js'
import { sunDir } from './scene.js'

const faces = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]
const halfWidth = 1.16
function target(w, h, format = T.RedFormat) {
  const t = new T.WebGLRenderTarget(w, h, {
    format, type: T.HalfFloatType, minFilter: T.NearestFilter,
    magFilter: T.NearestFilter, generateMipmaps: false, depthBuffer: false
  })
  t.texture.name = 'Linear light-space depths'
  return t
}

// Separate proxy scene. Never include mirror callbacks, glass or light covers.
// Each point light has six slightly overlapping views for seam-safe PCSS.
export function shadowCache(renderer, draws, moving, sources, options, planes=[]) {
  const root = new T.Scene()
  root.matrixWorldAutoUpdate = false
  const depth = new T.ShaderMaterial({
    side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.MinEquation,
    transparent:true, forceSinglePass:true, depthWrite:false, depthTest:false,
    vertexShader: `
      varying float dist;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.);
        dist = -p.z; gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying float dist;
      void main() { gl_FragColor = vec4(dist, dist, 0., 1.); }`
  })
  const leaves = new T.Scene()
  leaves.matrixWorldAutoUpdate = false
  // Both stages use MIN on positive linear distances. The dynamic layer
  // restores the static minimum into R, leaving G for moving doors alone.
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    uniforms: { saved: {value: null} },
    depthWrite: false, depthTest: false, blending: T.NoBlending,
    vertexShader: 'void main(){ gl_Position = vec4(position.xy,0.,1.); }',
    fragmentShader: `
      uniform sampler2D saved;
      void main(){
        float d = texelFetch(saved,ivec2(gl_FragCoord.xy),0).r;
        gl_FragColor = vec4(d,1000.,0.,1.);
      }`
  }))
  quad.frustumCulled = false
  const bounds = new T.Box3(), doors = []
  function proxy(node, mobile) {
    const mesh = new T.Mesh(node.geometry, depth)
    mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false
    mesh.matrixWorld.copy(node.matrixWorld)
    if (mobile) leaves.add(mesh)
    else root.add(mesh)
    if (mobile) doors.push({ node, mesh, revision: node.geometry.attributes.position.version })
    else bounds.expandByObject(mesh)
  }
  for (const mesh of draws) proxy(mesh, false)
  for (const node of new Set(moving.map(s => s.node))) proxy(node, true)
  if (bounds.isEmpty()) bounds.setFromCenterAndSize(new T.Vector3(), new T.Vector3(10, 10, 10))
  const tile = options.shadowSize ?? (options.preview ? 192 : 320)
  // Short-range lights are sorted last in scene.js. Group the corresponding
  // six faces of 16 small cubes into the footprint of one full-sized cube.
  // At a half-metre throw they still have twice the spatial resolution of a
  // room light at four metres. Preserve true moving occlusion on every bulb.
  const large = sources.filter(l => l.range > .55).length
  const small = Math.floor(tile/4)
  const selected=options.preview ? new Set() : nearSweeps(moving,sources)
  const { cubes, views, first }=virtualSources(sources,selected,tile,large)
  const grid=movingGrid(doors,sources,selected,depth)
  const perRow = Math.max(1, Math.round(Math.sqrt(Math.max(1, cubes) / 6)))
  const cols = perRow * 6, rows = Math.max(1, Math.ceil(cubes / perRow))
  const savedAtlas = target(cols * tile, rows * tile)
  const atlas = target(cols * tile, rows * tile, T.RGFormat)
  const sunSize = options.sunSize ?? (options.preview ? 1024 : 2048)
  const savedSun = target(sunSize, sunSize)
  const sun = target(sunSize, sunSize)
  const point = new T.PerspectiveCamera(Math.atan(halfWidth) * 360 / Math.PI, 1, .018)
  const center = bounds.getCenter(new T.Vector3())
  const radius = bounds.getSize(new T.Vector3()).length() * .52
  const ortho = new T.OrthographicCamera(-radius, radius, radius, -radius, .01, 2 * radius + 2)
  ortho.position.copy(center).addScaledVector(sunDir, radius + 1)
  ortho.lookAt(center)
  ortho.updateMatrixWorld()
  const dirty = new Set(), frusta = [], vp = new T.Matrix4()
  const facesToDraw = new Uint8Array(views.length)
  const look = new T.Vector3()
  function aim(origin, f) {
    const [dx, dy, dz] = faces[f]
    point.up.set(0, Math.abs(dy) ? 0 : 1, -dy)
    point.lookAt(look.set(dx, dy, dz).add(origin))
  }
  function prepare(l) {
    point.near=l.size<tile ? .004 : .018
    point.far=l.range
    point.updateProjectionMatrix()
  }
  // Store a six-bit mask per mesh and shadow camera. This permits
  // invalidating the previous projection after the leaf has moved,
  // including the last frame before it disappears behind a wall.
  const eyes = views.map(l=>l.p.toArray())
  const box = new T.Box3(), lo = [], hi = []
  function coverage(door) {
    const { mesh, masks } = door
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
    box.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld).expandByScalar(.0001)
    box.min.toArray(lo)
    box.max.toArray(hi)
    for(let i=0;i<views.length;i++){
      const l=views[i]
      let bits=0
      if(box.distanceToPoint(l.p)<=l.range && !hiddenBox(planes,eyes[i],lo,hi)){
        for(let f=0;f<6;f++){
          if(frusta[i*6+f].intersectsBox(box))bits|=1<<f
        }
      }
      masks[i] = bits
      // Grouped cameras share one draw, covering the union of their faces.
      if (l.master!=null) masks[l.master]|=bits
    }
  }
  function invalidate(masks) {
    for (let i=0;i<views.length;i++) {
      if(!masks[i])continue
      const key=views[i].master??i
      facesToDraw[key]|=masks[i]
      dirty.add(key)
    }
  }
  for(const [i,l] of views.entries()) {
    point.position.copy(l.p)
    prepare(l)
    for(let f=0;f<6;f++) {
      aim(l.p,f)
      point.updateMatrixWorld(true)
      vp.multiplyMatrices(point.projectionMatrix, point.matrixWorldInverse)
      frusta[i*6+f] = new T.Frustum().setFromProjectionMatrix(vp)
    }
  }
  for(const door of doors) {
    door.masks=new Uint8Array(views.length)
    coverage(door)
  }
  function draw(target, saved, camera, full, dynamic=leaves) {
    if (full) {
      saved.viewport.copy(target.viewport)
      saved.scissor.copy(target.scissor)
      saved.scissorTest = target.scissorTest
      renderer.setRenderTarget(saved)
      renderer.render(root, camera)
      if(!dynamic)return
    }
    renderer.setRenderTarget(target)
    quad.material.uniforms.saved.value = saved.texture
    renderer.render(quad, camera)
    renderer.render(dynamic, camera)
  }
  const lightMatrix = new T.Matrix4().multiplyMatrices(ortho.projectionMatrix, ortho.matrixWorldInverse)
  const stats = { redraws: 0, tile, lights: sources.length, sunSize, large, small, cubes, area:[...selected], virtualViews:views.length }
  function renderLights(full) {
    const old = renderer.getRenderTarget()
    const oldAuto = renderer.autoClear
    renderer.autoClear = false
    try {
      if(full){
        // WebGL2 float clears keep the sentinel in metres. Avoid two
        // persistent depth renderbuffers used only during initial setup.
        const gl=renderer.getContext(),far=new Float32Array([1000,1000,0,1])
        for(const t of [savedSun,savedAtlas]){
          renderer.setRenderTarget(t)
          gl.clearBufferfv(gl.COLOR,0,far)
        }
      }
      if (full || dirty.delete(-1)) {
        for (const door of doors) door.mesh.visible=true
        draw(sun, savedSun, ortho, full)
        stats.redraws++
      }
      const list = full ? views.keys() : dirty
      atlas.scissorTest = true
      for (const i of list) {
        const l = views[i], {cube,u,v}=l
        const group=full?null:l.group
        const origin=group?group.p:l.p
        const size=group?bands*l.size:l.size
        if(group)grid.set(group)
        prepare(l)
        point.position.copy(origin)
        for (let f = 0; f < 6; f++) {
          if (!full && !(facesToDraw[i] & (1 << f))) continue
          const x = (6 * cube + f) % cols * tile + u
          const y = Math.floor(cube / perRow) * tile + v
          atlas.viewport.set(x, y, size, size)
          atlas.scissor.copy(atlas.viewport)
          aim(origin,f)
          const dynamic=group?grid.scene:l.master!=null?null:leaves
          if(dynamic)for(let j=0;j<doors.length;j++){
            dynamic.children[j].visible=!!(doors[j].masks[i] & (1<<f))
          }
          // During startup, fill all nine static tiles before resolving
          // their moving minimum in one grid pass.
          draw(atlas, savedAtlas, point, full, dynamic)
        }
        stats.redraws++
      }
      dirty.clear()
      facesToDraw.fill(0)
    } finally {
      renderer.setRenderTarget(old)
      renderer.autoClear = oldAuto
    }
  }
  renderLights(true)
  // Use the same moving shader on the first frame. This also compiles the
  // grid before a player first operates a door.
  if(grid){
    views.forEach((v,i)=>{if(v.group){facesToDraw[i]=63;dirty.add(i)}})
    renderLights(false)
  }
  return {
    stats, first,
    uniforms: {
      hDepth: {value: atlas.texture}, hSun: {value: sun.texture},
      hCompact: {value: new T.Vector2(large,small)},
      hTile: {value: new T.Vector4(cols, rows, tile, halfWidth)},
      hSunMatrix: {value: lightMatrix},
      hSunExtent: {value: new T.Vector2(2 * radius + 1.99, sunSize)}
    },
    update() {
      for (const door of doors) {
        const { node, mesh, masks }=door
        node.updateWorldMatrix(true, false, true)
        const revision=node.geometry.attributes.position.version
        if (door.revision===revision && node.matrixWorld.equals(mesh.matrixWorld)) continue
        door.revision=revision
        invalidate(masks)
        mesh.matrixWorld.copy(node.matrixWorld)
        coverage(door)
        invalidate(masks)
        dirty.add(-1)
      }
      if (dirty.size) renderLights(false)
    },
    dispose() {
      grid?.dispose()
      depth.dispose(); quad.geometry.dispose(); quad.material.dispose()
      sun.dispose(); atlas.dispose(); savedSun.dispose(); savedAtlas.dispose()
    }
  }
}

export const shadowFunctions = /* glsl */`
uniform sampler2D hDepth, hSun;
uniform mat4 hSunMatrix;
uniform vec2 hSunExtent;
uniform vec4 hTile;
uniform vec2 hCompact;

const vec2 disk[41] = vec2[41](
  vec2(0.0000000,0.0000000),
  vec2(0.2701849,0.1714646),
  vec2(-0.1714646,0.2701849),
  vec2(-0.2701849,-0.1714646),
  vec2(0.1714646,-0.2701849),
  vec2(0.6159785,0.5784423),
  vec2(0.0265421,0.8445830),
  vec2(-0.5784423,0.6159785),
  vec2(-0.8445830,0.0265421),
  vec2(-0.6159785,-0.5784423),
  vec2(-0.0265421,-0.8445830),
  vec2(0.5784423,-0.6159785),
  vec2(0.8445830,-0.0265421),
  vec2(0.5088152,0.1653241),
  vec2(0.1112328,0.5233090),
  vec2(-0.3975825,0.3579849),
  vec2(-0.5088152,-0.1653241),
  vec2(-0.1112328,-0.5233090),
  vec2(0.3975825,-0.3579849),
  vec2(0.6711947,0.2464197),
  vec2(0.3557695,0.6202041),
  vec2(-0.1261243,0.7037881),
  vec2(-0.5490031,0.4580618),
  vec2(-0.7149972,-0.0019967),
  vec2(-0.5464362,-0.4611209),
  vec2(-0.1221916,-0.7044815),
  vec2(0.3592278,-0.6182074),
  vec2(0.6725605,-0.2426672),
  vec2(0.7769356,0.5570521),
  vec2(0.4290673,0.8543051),
  vec2(-0.0170952,0.9558471),
  vec2(-0.4593413,0.8384161),
  vec2(-0.7963579,0.5289140),
  vec2(-0.9509385,0.0982441),
  vec2(-0.8876706,-0.3549323),
  vec2(-0.6210480,-0.7267980),
  vec2(-0.2121508,-0.9321631),
  vec2(0.2453476,-0.9239808),
  vec2(0.6466398,-0.7041257),
  vec2(0.8997946,-0.3229638),
  vec2(0.9468173,0.1321852)
);
mat2 hRotation() {
  float a = 1.36 * fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))));
  return mat2(cos(a), sin(a), -sin(a), cos(a));
}
float sunVisibility(vec3 p, vec3 n, mat2 spin) {
  vec3 q = (hSunMatrix * vec4(p + n * .008, 1.)).xyz * .5 + .5;
  float receiver = .01 + q.z * hSunExtent.x;
  float visible = 0.;
  for (int i = 0; i < 13; i++) {
    float z = textureLod(hSun, q.xy + spin * disk[i] * (3./hSunExtent.y), 0.).r;
    visible += (z <= .0 || z > receiver - .025) ? (1./13.) : .0;
  }
  return visible;
}
void cubeBasis(vec3 d, vec3 n, out int f, out vec3 q, out vec3 m) {
  // d points from the source to the receiver. Transform the receiver and its
  // geometric normal to the dominant face of the light's cube.
  vec3 a = abs(d);
  if (a.x >= max(a.z, a.y)) {
    float s = sign(d.x);
    f = s > 0. ? 0 : 1;
    q = vec3(d.z*s,d.y,a.x); m = vec3(n.z*s,n.y,n.x*s);
  } else if (a.y >= a.z) {
    float s = sign(d.y);
    f = s > 0. ? 2 : 3;
    q = vec3(-d.x,-d.z*s,a.y); m = vec3(-n.x,-n.z*s,n.y*s);
  } else {
    float s = sign(d.z);
    f = s > 0. ? 4 : 5;
    q = vec3(-d.x*s,d.y,a.z); m = vec3(-n.x*s,n.y,n.z*s);
  }
}
${areaFunctions}
float pointVisibility(int id, vec3 d, vec3 n, float emitter, mat2 spin, bool doorsOnly) {
  int base=int(texelFetch(hSources,ivec2(textureSize(hSources,0).x-1,id),0).r);
  if(base>0)return areaVisibility(base,d,n,emitter,doorsOnly);
  int f;
  vec3 q,m;
  cubeBasis(d,n,f,q,m);
  int first = int(hCompact.x), sub = id-first;
  int cube = sub < 0 ? id : first + (sub >> 4);
  float face = float(cube * 6 + f);
  vec2 tile = vec2(mod(face,hTile.x), floor(face/hTile.x));
  float size = hTile.z;
  if(sub >= 0){
    size = hCompact.y;
    tile += vec2(sub & 3,(sub >> 2) & 3)*(size/hTile.z);
  }
  float px = 2. * hTile.w / size;
  vec2 at = q.xy / q.z;
  vec2 center = (at / px + .5*size);
  float bias = .00095 * q.z + .0012;
  vec3 axis = texelFetch(hSources,ivec2(2,id),0).xyz;
  float sense=1.-2.*float(f&1);
  vec3 basis=f<2?vec3(axis.z*sense,axis.y,axis.x*sense):f<4?vec3(-axis.x,-axis.z*sense,axis.y*sense):vec3(-axis.x*sense,axis.y,axis.z*sense);
  // Conic projection of the physical emitting disk into the cube face.
  // The shadow coordinate at depth z changes as (delta.xy-at*delta.z)/z.
  vec2 axy=basis.xy-at*basis.z;
  vec2 diag=vec2(1.)+at*at-axy*axy;
  float cxy=at.x*at.y-axy.x*axy.y;
  float sx=sqrt(max(.0035,diag.x));
  float sy=sqrt(max(.0035,diag.y-cxy*cxy/(sx*sx)));
  mat2 ellipse = mat2(sx,cxy/sx,0.,sy);
  float limit = .148*inversesqrt(max(.34,max(diag.x,diag.y)));
  float reach = 0., count = 0., total=0., weight=0.;
  float plane = dot(m,q);
  // Search both sides of the receiver ray across the largest footprint
  // supported by the face overlap. A door reveal is close to the lamp and
  // can cast a penumbra much wider than the apparent source at the wall.
  spin=ellipse*spin;
  float search=clamp(1.85*emitter/max(q.z,.12),1.6*px,limit);
  for (int i=0; i<13; i++) {
    vec2 samplePx = floor(center + spin * disk[i] * (search / px)) + .5;
    vec2 depths = textureLod(hDepth, (tile + samplePx/hTile.z) / hTile.xy, 0.).rg;
    float z = doorsOnly ? depths.g : depths.r;
    vec2 ray = (samplePx - .5*size) * px;
    float slope = dot(m, vec3(ray,1.));
    float ref = plane / min(-.0001,slope);
    if (z > .0 && z < ref - bias && slope < -.0001) {
      // Evaluate the separation on the sampled receiver plane. On an
      // oblique leaf the centre depth can lie in front of the blocker.
      float projected = emitter * (1. / z - 1. / ref);
      reach = max(reach, projected);
      float t=min(search,projected);
      float w=1.-.888*dot(disk[i],disk[i]);
      total+=w*t*t;
      weight+=w;
      count++;
    }
  }
  if (count == .0) return 1.;
  if (count > 12.5 && reach < .68*search) return .0;
  reach=sqrt(total/weight);
  float radiusPx = clamp(1.08 * reach / px, 1.36, search / px);
  // A broad, rotated low-discrepancy filter is used only for partial
  // coverage. Rotate over a small interval to suppress rings without a
  // noise field that sparkles when the eye moves.
  float visible = 0.;
  for (int i=0; i<41; i++) {
    vec2 samplePx = floor(center + spin * disk[i] * radiusPx) + .5;
    vec2 depths = textureLod(hDepth, (tile + samplePx/hTile.z) / hTile.xy, 0.).rg;
    float z = doorsOnly ? depths.g : depths.r;
    vec2 ray = (samplePx - .5*size) * px;
    float slope = dot(m, vec3(ray,1.));
    float ref = plane / min(-.0001,slope);
    visible += z <= .0 || z >= ref - bias || slope >= -.0001 ? 1. : .0;
    if (i==12 && visible == .0 && count > 12.5) return .0;
  }
  return visible / 41.;
}
`
