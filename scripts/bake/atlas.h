#pragma once
#include "integrator.h"
#include "shadow-pages.h"
#include "curved-shadows.h"

namespace bake {
struct Uv {float u,v;};
struct Pixel {uint8_t r,g,b,a;};
inline uint8_t encode(float x) {return uint8_t(255.f*std::sqrt(sat(x))+.5f);}
inline Pixel encode(const Energy& e) {
  return {encode(e.bounce.x/16),encode(e.bounce.y/16),encode(e.bounce.z/16),encode(e.sky)};
}

// Each axis-connected island has its own field of irradiance and a one-texel
// clamped gutter. Shapes are measured after world transforms, including scale.
struct Chart {
  std::vector<int> ids;
  int a,b, x=0,y=0,w=0,h=0;
  float xmin=farRay, ymin=farRay, xmax=-farRay, ymax=-farRay;
  Uv project(V p) const {
    return {(p[a]-xmin)*w/std::max(1e-10f,xmax-xmin),
            (p[b]-ymin)*h/std::max(1e-10f,ymax-ymin)};
  }
};
struct Corner {
  int x,y,z,side;
  bool operator==(const Corner&) const = default;
};
struct CornerHash {
  size_t operator()(const Corner& k) const {
    return RNG::hash(k.x*786433u+k.y*12289u+k.z*4256233u+k.side);
  }
};
class Atlas {
  friend struct Transfer;
  const Scene& scene;
  const Integrator& integrator;
  struct Surface {
    V p, n;
    int id=-1;
    float error=1e6f;
  };
  std::vector<Chart> charts;
  std::vector<Surface> samples;
  std::vector<Energy> image,raw;
  std::vector<Uv> coords;

  // Keep densely tessellated, smooth meshes in their own rows at the
  // foot of the atlas. For each coincident vertex with a compatible normal
  // the GPU will fetch the same sample, including across material UV cuts.
  struct Smooth {
    V p, n;
    std::vector<int> adjacent;
  };
  int smoothBegin=0;
  std::vector<Smooth> smooth;
  std::vector<int> groups;
  CurvedShadows curved;
  void placeSmooth() {
    smoothBegin=width*height;
    std::unordered_map<Corner,std::vector<int>,CornerHash> known;
    for (int i=0;i<scene.statics;++i) {
      const auto& t=scene.tri[i];
      if(t.part>=0) continue;
      if(i==0 || t.part!=scene.tri[i-1].part){known.clear();groups.push_back(int(smooth.size()));}
      int ids[3];
      for(int j=0;j<3;++j) {
        V p=t.p[j], n=unit(t.n[j]);
        if(dot(n,n)<.5f) n=t.normal;
        V q=p*100000.f;
        Corner key{int(std::round(q.x)),int(std::round(q.y)),int(std::round(q.z)),0};
        auto& choices=known[key];
        int id=-1;
        for(int h:choices) if(dot(n,smooth[h].n)>.976f) {id=h;break;}
        if(id<0) {
          id=int(smooth.size());
          choices.push_back(id);smooth.push_back({p,n,{}});
        }
        ids[j]=id;
        const int pixel=smoothBegin+id;
        coords[3*i+j]={.5f+float(pixel%width),.5f+float(pixel/width)};
      }
      for(int a:ids)for(int b:ids)if(a!=b) {
        auto& next=smooth[a].adjacent;
        if(std::find(next.begin(),next.end(),b)==next.end())next.push_back(b);
      }
    }
    height+=(int(smooth.size())+width-1)/width;
  }
  void smoothLighting() {
    const int count=int(smooth.size());
    if(!count)return;
    auto* data=image.data()+smoothBegin;
    std::vector<Energy> scratch(count);

    // Cross bilateral filter along actual triangle edges. Never join the
    // opposite layers of a blanket, even when the two layers nearly touch.
    for(int pass=0;pass<2;pass++) {
      const Energy* prev=pass?scratch.data():data;
      Energy* next=pass?data:scratch.data();
      parallel(count,integrator.cfg.threads,[&](int i) {
        const auto& a=smooth[i];const Energy& e=prev[i];
        float total=pass?4.f:2.5f;
        Energy accum=e*total;
        for(int q:a.adjacent) {
          const auto& b=smooth[q];const Energy& v=prev[q];
          V d=a.p-b.p;
          float w=sat((dot(a.n,b.n)-.26f)/.74f);
          w=w*w/(1+520.f*dot(d,d)+sqr((v.open-e.open)*4.f));
          total+=w;accum+=v*w;
        }
        next[i]=accum*(1.f/total);
      },96);
    }
  }

  void makeCharts(int res) {
    std::vector<int> parent(scene.statics);
    std::iota(parent.begin(),parent.end(),0);
    auto root=[&](int i) {
      while(i!=parent[i]) {parent[i]=parent[parent[i]]; i=parent[i];}
      return i;
    };
    std::unordered_map<Corner,int,CornerHash> vertices;
    std::vector<int> axis(scene.statics);
    for(int i=0;i<scene.statics;i++) {
      const auto& t=scene.tri[i];
      if(t.part<0)continue;
      if(!i || t.part!=scene.tri[i-1].part) vertices.clear();
      V n=__builtin_elementwise_abs(t.normal);
      int a=n.x>=std::max(n.y,n.z) ? 0 : n.y>=n.z ? 1 : 2;
      axis[i]=a;
      if(n[a]<.01f) continue;
      int side=2*a+(t.normal[a]<0);
      for(V p:t.p) {
        V q=p*100000.f;
        Corner key{int(std::round(q.x)),int(std::round(q.y)),int(std::round(q.z)),side};
        auto [it,inserted]=vertices.emplace(key,i);
        if(!inserted) parent[root(i)]=root(it->second);
      }
    }
    std::vector<int> chartOf(scene.statics,-1);
    for(int i=0;i<scene.statics;i++) {
      if(scene.tri[i].part<0)continue;
      int index=root(i);
      if(chartOf[index]<0) {
        chartOf[index]=int(charts.size());
        charts.emplace_back();
        charts.back().a=(axis[i]+1)%3; charts.back().b=(axis[i]+2)%3;
      }
      auto& c=charts[chartOf[index]];
      c.ids.push_back(i);
      for(V p:scene.tri[i].p) {
        c.xmin=std::min(c.xmin,p[c.a]); c.xmax=std::max(c.xmax,p[c.a]);
        c.ymin=std::min(c.ymin,p[c.b]); c.ymax=std::max(c.ymax,p[c.b]);
      }
    }
    int area=0;
    for(auto& c:charts) {
      c.w=std::max(1,int(std::ceil((c.xmax-c.xmin)*res-.0001f)));
      c.h=std::max(1,int(std::ceil((c.ymax-c.ymin)*res-.0001f)));
      if(c.w<c.h) {
        std::swap(c.w,c.h);std::swap(c.a,c.b);std::swap(c.xmin,c.ymin);std::swap(c.xmax,c.ymax);
      }
      area+=(c.w+2)*(c.h+2);
    }
    std::stable_sort(charts.begin(),charts.end(),[](const Chart& a,const Chart& b){
      return (a.h!=b.h) ? a.h>b.h : a.w>b.w;
    });
    width=256;
    while(width<int(std::sqrt(float(area))) || std::any_of(charts.begin(),charts.end(),
      [&](const Chart& c){return c.w+2>width;})) width*=2;
    int x=0,y=0,row=0;
    for(auto& c:charts) {
      if(x+c.w+2>width) {x=0; y+=row; row=0;}
      c.x=x+1;c.y=y+1;
      x+=c.w+2; row=std::max(row,c.h+2);
    }
    height=y+row;
    coords.resize(scene.statics*3);
    placeSmooth();
    if(width>8192 || height>8192) throw std::runtime_error("Atlas too large. Lower --res.");
    samples.resize(width*height);
  }
  void raster(const Chart& c) {
    for(int id:c.ids) {
      const auto& t=scene.tri[id];
      Uv v[3];
      for(int m=0;m<3;m++) {
        v[m]=c.project(t.p[m]);
        coords[3*id+m]={c.x+v[m].u,c.y+v[m].v};
      }
      int loX=std::max(0,int(std::floor(std::min({v[0].u,v[1].u,v[2].u})-.3f)));
      int loY=std::max(0,int(std::floor(std::min({v[0].v,v[1].v,v[2].v})-.3f)));
      int hiX=std::min(c.w-1,int(std::ceil(std::max({v[0].u,v[1].u,v[2].u})+.3f)));
      int hiY=std::min(c.h-1,int(std::ceil(std::max({v[0].v,v[1].v,v[2].v})+.3f)));
      float ux=v[1].u-v[0].u, uy=v[1].v-v[0].v, vx=v[2].u-v[0].u, vy=v[2].v-v[0].v;
      float det=ux*vy-uy*vx;
      if(std::abs(det)<1e-15f) continue;
      for(int y=loY;y<=hiY;y++) for(int x=loX;x<=hiX;x++) {
        auto& s=samples[(c.y+y)*width+c.x+x];
        if(s.error<=0) continue;
        float dx=x+.5f-v[0].u,dy=y+.5f-v[0].v;
        float b=(dx*vy-dy*vx)/det, d=(dy*ux-dx*uy)/det, a=1-b-d;
        float error=0;
        if(std::min({a,b,d})<0) {
          // Closest edge projection conservatively covers subpixel bevels,
          // caps and the irregular boundary of a curved chart.
          error=s.error;
          for(int k=0;k<3;k++) {
            Uv l=v[k],r=v[(k+1)%3];
            float sx=r.u-l.u, sy=r.v-l.v, tx=x+.5f-l.u,ty=y+.5f-l.v;
            float f=sat((sx*tx+sy*ty)/std::max(1e-20f,sx*sx+sy*sy));
            float e=sqr(tx-sx*f)+sqr(ty-sy*f);
            if(e<error) {
              error=e;
              a=k==0?1-f:k==2?f:0; b=k==1?1-f:k==0?f:0; d=1-a-b;
            }
          }
        }
        if(error>=s.error || error>1.2f) continue;
        // Move samples landing on a shared edge a few microns into the face.
        a=.99997f*a+.00001f; b=.99997f*b+.00001f; d=1-a-b;
        s.id=id; s.error=error;
        s.p=t.p[0]*a+t.p[1]*b+t.p[2]*d;
        s.n=unit(t.n[0]*a+t.n[1]*b+t.n[2]*d);
        if(dot(s.n,t.normal)<.1f) s.n=t.normal;
      }
    }
  }
  // Wall texel centers sometimes fall inside a mounted switch plate, trim
  // or shelf. Their exit rays report the inside of the fitting, and filtering
  // spreads this zero-energy sample onto the visible wall. Reject only the
  // covered samples. The chart gutter pass will extend visible neighbors into
  // these holes without filtering across the void. Ignore dynamic occluders
  // because door motion can expose the underlying surface.
  void excludeBuried(const Chart& c) {
    if(c.w<3 || c.h<3) return;
    int count=0;
    std::vector<int> hidden;
    for(int y=0;y<c.h;y++)for(int x=0;x<c.w;x++) {
      int i=(c.y+y)*width+c.x+x;
      const auto& s=samples[i];
      if(s.id<0)continue;
      ++count;
      V n=scene.tri[s.id].normal;
      V p=s.p+eps*n;
      auto h=integrator.bvh.trace(p,n,.32f);
      if(h.id<0 || h.id>=scene.statics)continue;
      // A coplanar butt joint can also put a front face just ahead of
      // a ray. Ignore thin spaces only when no grazing light can enter.
      if(dot(scene.tri[h.id].normal,n)>.025f || h.distance<.001f)
        hidden.push_back(i);
    }
    if(count==int(hidden.size()))return;
    for(int i:hidden) samples[i].id=-1;
  }
  void filter(const Chart& c, int stride, std::vector<Energy>& output) const {
    const float noise=std::sqrt(32.f/integrator.cfg.spp);
    constexpr float kernel[5]={1,4,6,4,1};
    for(int y=0;y<c.h;y++) for(int x=0;x<c.w;x++) {
      int i=(c.y+y)*width+c.x+x;
      const auto& s=samples[i]; const Energy& e=image[i];
      if(s.id<0) continue;
      float sum=0;
      Energy total;
      float luminance=dot(e.bounce,V{.23f,.67f,.10f});
      for(int j=-2;j<=2;j++) for(int k=-2;k<=2;k++) {
        int px=x+k*stride, py=y+j*stride;
        if(px<0 || py<0 || px>=c.w || py>=c.h) continue;
        int q=i+stride*(j*width+k);
        if(samples[q].id<0) continue;
        const Energy& o=image[q];
        float nl=dot(s.n,samples[q].n);
        if(nl<=.55f) continue;
        float other=dot(o.bounce,V{.23f,.67f,.10f});
        float w=kernel[j+2]*kernel[k+2]*sqr(sqr(nl));
        float contrast=(other-luminance)/(.11f+(.4f+.4f*noise)*(other+luminance));
        float contact=(e.open-o.open)/(.105f+.13f*noise);
        float daylight=(e.sky-o.sky)/(.058f+.12f*noise);
        w/=1+sqr(contact)+sqr(contrast)+sqr(daylight);
        total+=o*w; sum+=w;
      }
      output[i]=total*(1.f/std::max(sum,1e-12f));
      // Sky is sampled explicitly over the opening. Preserve its sharper
      // visibility changes at the slats and the boundary of cast shadows.
      // Following it with the wide diffuse filter washed out this detail.
      if(stride>1) {
        output[i].sky=e.sky;
        output[i].cone=e.cone;
      }
      output[i].open=stride==1 ? .5f*(e.open+output[i].open) : e.open;
    }
  }
  // Different pieces of the same wall, or neighboring rolled upholstery
  // panels, often end at a UV boundary. Match edge texels in world space
  // after denoising. Reject offsets across the plane and opposing normals.
  void stitch(std::vector<Energy>& output) {
    struct Edge {int pixel, chart;};
    std::vector<Edge> edges;
    std::unordered_map<Corner,std::vector<int>,CornerHash> bins;
    const float res=integrator.cfg.res;
    auto cell=[&](V p){
      V a=__builtin_elementwise_floor(p*(res/2.5f));
      return Corner{int(a.x),int(a.y),int(a.z),0};
    };
    for(int h=0;h<int(charts.size());h++) {
      const auto& c=charts[h];
      if(c.w*c.h<9) continue;
      for(int y=0;y<c.h;y++) for(int x=0;x<c.w;x++) {
        int i=(c.y+y)*width+c.x+x;
        if(samples[i].id<0) continue;
        if(x>1 && y>1 && x<c.w-2 && y<c.h-2 && samples[i].error<=0) continue;
        bins[cell(samples[i].p)].push_back(int(edges.size()));
        edges.push_back({i,h});
      }
    }
    const auto& grid=bins;
    parallel(int(edges.size()),integrator.cfg.threads,[&](int index) {
      auto [i,chart]=edges[index];
      const auto& a=samples[i];
      Corner b=cell(a.p);
      Energy other;
      float sum=0, nearest=7;
      for(int z=b.z-1;z<=b.z+1;z++) for(int y=b.y-1;y<=b.y+1;y++)
        for(int x=b.x-1;x<=b.x+1;x++) {
          auto found=grid.find({x,y,z,0});
          if(found==grid.end()) continue;
          for(int k:found->second) {
            auto [j,sibling]=edges[k];
            if(sibling==chart) continue;
            V d=samples[j].p-a.p;
            float distance=dot(d,d)*res*res;
            if(distance>6.25f || dot(a.n,samples[j].n)<.96f) continue;
            if(std::abs(dot(a.n,d))>.001f || std::abs(dot(samples[j].n,d))>.001f) continue;
            if(std::abs(image[i].open-image[j].open)>.24f) continue;
            nearest=std::min(nearest,distance);
            float w=1/sqr(.65f+distance);
            other+=image[j]*w;sum+=w;
          }
        }
      output[i]=image[i];
      if(sum>0) {
        float alpha=.48f*sat((6.25f-nearest)/4.8f);
        output[i]=image[i]*(1-alpha);
        output[i]+=other*(alpha/sum);
      }
    });
    for(auto e:edges) image[e.pixel]=output[e.pixel];
  }
  // Visibility only. The browser evaluates the normal map, BRDF and distance
  // falloff live. Moving doors are deliberately absent from this second BVH.
  std::vector<uint8_t> visibility;
  // Estimate the patch actually integrated by a receiving texel. Quads on
  // either side of a smooth edge may share their tangent but two parallel
  // layers of thin material must remain separate. Suppress the offset on
  // tiny bevels, corners and samples outside the actual triangle.
  V footprint(int i,int stride,V n) const {
    const auto& s=samples[i];
    if(s.error>.0001f)return V(0.f);
    const auto& a=samples[i-stride];
    const auto& b=samples[i+stride];
    if(a.id<0||b.id<0||dot(n,a.n)<.988f||dot(n,b.n)<.988f)return V(0.f);
    V u=(b.p-a.p)*.5f;
    if(dot(u,u)>sqr(1.62f/integrator.cfg.res)||std::abs(dot(u,n))>.00045f)return V(0.f);
    return u-n*dot(u,n);
  }
  void traceVisibility(bool traceCurves) {
    int n=int(scene.lights.size()), stride=width*height;
    if(!n || n>127 || size_t(stride)*((n+3)&~3)>1024ull*1024*1024) return;
    BVH fixed(scene.tri,scene.statics);
    if(traceCurves)curved.trace(scene,fixed,smooth,groups,smoothBegin,integrator.cfg);
    visibility.resize(size_t(stride)*((n+3)&~3));
    int rays=std::clamp(integrator.cfg.spp/2,12,80);
    int ring=rays>=32 ? 8 : 4;
    parallel(stride,integrator.cfg.threads,[&](int i){
      const auto& sample=samples[i];
      if(sample.id<0) return;
      V normal=scene.tri[sample.id].normal;
      V du=footprint(i,1,normal), dv=footprint(i,width,normal);
      V p=sample.p+normal*eps;
      for(int id=0;id<n;id++) {
        const auto& l=scene.lights[id];
        V d=l.p-p;
        float d2=dot(d,d);
        if(d2>sqr(l.range+.15f) || dot(normal,d)<-l.radius) continue;
        Basis emitter(dot(l.axis,l.axis)>.5f ? l.axis : unit(d));
        // Vogel disk, prefixed with a center ray and wide coverage
        // samples. Fully clear or solid interiors need only this first pass.
        int clear=0, taken=0;
        for(int k=0;k<rays;k++) {
          float radius=k==0 ? 0.f : k<=ring ? .82f : std::sqrt((k-ring-.5f)/(rays-ring-1.f));
          float angle=k<=ring ? float(k)/ring : k*.38196601125f;
          // Independent low discrepancy receiver samples suppress diagonal
          // stair steps in the partial shadows cast by shelves and mullions.
          const float u=k*.754877666f, v=k*.569840291f;
          V delta=k ? (du*(u-std::floor(u)-.5f)+dv*(v-std::floor(v)-.5f))*.92f : V(0.f);
          V ray=d+emitter.disk(l.radius*radius,angle)-delta;
          float length=std::sqrt(dot(ray,ray));
          clear+=!fixed.blocked(p+delta,ray/length,length-eps);
          taken++;
          if(k==ring && (clear==0 || clear==taken)) break;
        }
        visibility[((id/4)*stride+i)*4+id%4]=uint8_t(clear*(255.f/taken)+.5f);
      }
    },32);
  }
  void dilate(const Chart& c) {
    for(int y=-1;y<=c.h;y++) for(int x=-1;x<=c.w;x++) {
      int i=(c.y+y)*width+c.x+x;
      if(samples[i].id>=0) continue;
      float best=99.f; int closest=-1;
      for(int dy=-2;dy<=2;dy++) for(int dx=-2;dx<=2;dx++) {
        if(x+dx<0 || x+dx>=c.w || y+dy<0 || y+dy>=c.h) continue;
        int j=i+dx+dy*width;
        float distance=dx*dx+dy*dy;
        if(distance<best && samples[j].id>=0) {image[i]=image[j];best=distance;closest=j;}
      }
      if(closest>=0)
        for(size_t b=0;b<visibility.size();b+=4*size_t(width)*height)
          std::copy_n(visibility.data()+b+4*closest,4,visibility.data()+b+4*i);
    }
  }
public:
  void writeVisibility(std::ostream& out,std::ostream& json,bool packed) {
    json<<",\"smoothVertices\":"<<smooth.size();
    if(visibility.empty()) return;
    json<<",\"shadowLayers\":"<<visibility.size()/(4*size_t(width)*height);
    if(packed)writePages(visibility,width,height,int(scene.lights.size()),out,json);
    else out.write(reinterpret_cast<const char*>(visibility.data()),visibility.size());
    std::vector<uint8_t>().swap(visibility);
    curved.write(out,json);
  }
  int width=0,height=0,valid=0;
  Atlas(const Scene& s,const Integrator& it):scene(s),integrator(it) {
    makeCharts(it.cfg.res);
    parallel(int(charts.size()),it.cfg.threads,[&](int i){raster(charts[i]);excludeBuried(charts[i]);},8);
    for(const auto& p:samples) valid+=p.id>=0;
    valid+=int(smooth.size());
    std::cout<<smooth.size()<<" smooth vertices, "<<charts.size()<<" islands, "<<width<<'x'<<height<<", "<<valid<<" surface samples"<<std::endl;
  }
  void light(bool traceCurves=false) {
    int threads=integrator.cfg.threads;
    image.resize(samples.size());
    parallel(int(samples.size()),threads,[&](int i){
      const auto& s=samples[i];
      if(s.id<0) return;
      image[i]=integrator.gather(s.p,scene.tri[s.id].normal,s.n,i,integrator.cfg.spp);
    },32);
    parallel(int(smooth.size()),threads,[&](int i){
      const auto& v=smooth[i];
      image[smoothBegin+i]=integrator.gather(v.p,v.n,v.n,smoothBegin+i,integrator.cfg.spp);
    },32);
    raw=image;
    denoise();
    traceVisibility(traceCurves);
    parallel(int(charts.size()),threads,[&](int i){dilate(charts[i]);},8);
    visibility.shrink_to_fit();
  }
  void denoise() {
    const int threads=integrator.cfg.threads;
    std::vector<Energy> temp=image;
    for(int stride:{1,2,4}) {
      if(stride==4 && integrator.cfg.spp>=128) continue;
      parallel(int(charts.size()),threads,[&](int i){filter(charts[i],stride,temp);},1);
      image.swap(temp);
    }
    stitch(temp);
    smoothLighting();
  }
  Energy lookup(const Hit& h) const {
    if(h.id>=scene.statics) return {};
    const Uv* a=coords.data()+h.id*3;
    if(scene.tri[h.id].part<0) {
      auto tap=[&](const Uv& uv) {return image[int(uv.v)*width+int(uv.u)];};
      Energy e=tap(a[0])*(1-h.u-h.v);
      e+=tap(a[1])*h.u;
      e+=tap(a[2])*h.v;
      return e;
    }
    int x=int(a[0].u*(1-h.u-h.v)+a[1].u*h.u+a[2].u*h.v);
    int y=int(a[0].v*(1-h.u-h.v)+a[1].v*h.u+a[2].v*h.v);
    return image[std::clamp(y*width+x,0,int(image.size()-1))];
  }
  void writeOcclusion(std::ostream& out) const {
    std::vector<Pixel> pixels(image.size());
    for(size_t i=0;i<image.size();i++) {
      const auto& s=image[i];
      V base=s.base();
      pixels[i]={uint8_t(sat(s.open)*255+.5f),Energy::share(s.wash,base),
                 Energy::share(s.desk,base),uint8_t(sat(s.cone)*255+.5f)};
    }
    for(size_t i=0;i<curved.index.size();i++)pixels[smoothBegin+i].a=curved.index[i];
    out.write(reinterpret_cast<const char*>(pixels.data()),pixels.size()*sizeof(Pixel));
  }
  void write(std::ostream& out) const {
    std::vector<uint16_t> uv(coords.size()*2);
    int cursor=0;
    for(const auto& q:coords) {
      uv[cursor++]=uint16_t(.5f+q.u/float(width)*65535.f);
      uv[cursor++]=uint16_t(.5f+q.v/float(height)*65535.f);
    }
    out.write(reinterpret_cast<const char*>(uv.data()),uv.size()*2);
    // Keep shadow gradients in half precision, including very dim rooms.
    std::vector<_Float16> pixels(image.size()*4);
    cursor=0;
    for(const auto& e:image) {
      V base=e.base();
      for(int k=0;k<3;k++) pixels[cursor++]=std::sqrt(base[k]/16);
      pixels[cursor++]=std::sqrt(std::max(.0f,e.sky));
    }
    out.write(reinterpret_cast<const char*>(pixels.data()),pixels.size()*2);
  }
};
}
