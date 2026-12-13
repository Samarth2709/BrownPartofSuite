#pragma once

namespace bake {
// Local specular light fields on horizontal, stationary dielectric surfaces.
// A ceiling probe cannot tell which chair or counter blocks the window
// when seen from a low floor. Trace the actual upper hemisphere at each
// receiver, then integrate it over the coating's visible GGX lobe for a
// grid of view directions. Runtime supplies the DFG term and direct lights.
struct Gloss {
  struct Tap { int i; float w; };
  struct Field {float x,y,z,x1,z1,pitch,roughness;};

  // The azimuth grid is periodic. Rotating a kernel by an integer number
  // of samples is exact, so only one kernel per view elevation is needed.
  // The cosine at the receiver cancels the BRDF denominator's N.L.
  static std::vector<Tap> kernel(float mu, float roughness,int w,int h,int samples) {
    const float alpha2=sqr(sqr(roughness));
    const V view={-std::sqrt(1.f-mu*mu),mu,0.f};
    auto smith=[&](float m){return std::sqrt(alpha2+(1.f-alpha2)*m*m);};
    std::vector<double> integral;
    double sum=0;
    for(int j=0;j<h;j++){
      float e=(j+.5f)*(.5f*pi/h), y=std::sin(e),r=std::cos(e);
      float scale=r/(mu*smith(y)+y*smith(mu));
      for(int k=0;k<w;k++){
        float a=(k+.5f)*(2.f*pi/w);
        V l={r*std::cos(a),y,r*std::sin(a)};
        V n=unit(l+view);
        float d=alpha2/sqr(1.f+(alpha2-1.f)*sqr(n.y));
        float f=1.f-sat(dot(view,n));
        sum+=scale*d*(.04f+.96f*f*sqr(sqr(f)));
        integral.push_back(sum);
      }
    }
    // Quantile quadrature keeps the long tail while bounding the cost
    // of horizon and zenith directions with very different support.
    std::vector<Tap> taps;
    int idx=0;
    for(int k=0;k<samples;k++){
      double target=(k+.5)*sum/samples;
      while(integral[idx]<target)++idx;
      int read=2*w*(idx/w)+(idx%w);
      if(taps.empty() || taps.back().i!=read)taps.push_back({read,0});
      taps.back().w+=1.f/samples;
    }
    return taps;
  }

  static void write(const std::string& path,const Probes& probes,const Settings& cfg,
                    std::ostream& out,std::ostream& json) {
    std::ifstream input(path+"fields.bin",std::ios::binary);
    Field f;
    int sheet=0;
    const bool high=cfg.envSize>=256, fast=cfg.spp<=16;
    auto start=Clock::now();
    json<<",\"glossFields\":[";
    while(input.read(reinterpret_cast<char*>(&f),sizeof(f))){
      if(f.x>=f.x1 || f.z>=f.z1 || f.pitch<=0 || f.roughness<.12f || f.roughness>.6f)
        throw std::runtime_error("Invalid horizontal gloss field");
      float pitch=f.pitch*(high?.80f:fast?1.45f:1.f);
      int nx=std::max(2,int(std::ceil((f.x1-f.x)/pitch)));
      int nz=std::max(2,int(std::ceil((f.z1-f.z)/pitch)));
      // A smoother varnish has a narrower lobe. Keep azimuth resolution at
      // the horizon and sample the polar cap as one rotationally averaged row.
      int na=(f.roughness<.24f?56:f.roughness<.32f?40:32)+(high?12:fast?-8:0);
      int ne=na/4+1;
      if(nx*ne>4096||nz>4096||nx*nz>30000)throw std::runtime_error("Oversize gloss field");
      int scale=high?4:fast?2:3;
      int w=na*scale,h=w/4;
      std::vector<std::vector<Tap>> kernels;
      for(int j=0;j<ne;j++){
        float mu=std::max(.033f,std::sin(.5f*pi*j/(ne-1)));
        kernels.push_back(kernel(mu,f.roughness,w,h,high?1024:fast?192:512));
      }
      std::vector<Pixel> field(nx*nz*ne*na);
      float dx=(f.x1-f.x)/nx,dz=(f.z1-f.z)/nz;
      parallel(nx*nz,cfg.threads,[&](int cell){
        int ix=cell%nx,iz=cell/nx;
        V p={f.x+(ix+.5f)*dx,f.y+2.f*eps,f.z+(iz+.5f)*dz};
        RNG rng(0x1f0de293u+uint32_t(cell)*0x45d9f3bu+uint32_t(sheet)*0x9e3779b9u);
        std::vector<V> dome(2*w*h);
        for(int j=0;j<h;j++){
          for(int k=0;k<w;k++){
            float a=(k+.12f+.76f*rng.next())*(2.f*pi/w);
            float e=(j+.12f+.76f*rng.next())*(.5f*pi/h), r=std::cos(e);
            V d={r*std::cos(a),std::sin(e),r*std::sin(a)};
            // One importance-sampled emitter per dome ray. The angular
            // integral shares these samples across neighboring view directions.
            V c=probes.radiance<false>(p,d,rng,nullptr);
            dome[j*w*2+k]=dome[j*w*2+k+w]=c;
          }
        }
        for(int j=0;j<ne;j++){
          V mean(0.f);
          for(int k=0;k<na;k++){
            V c(0.f);
            const V* row=dome.data()+k*scale;
            for(auto tap:kernels[j])c+=row[tap.i]*tap.w;
            mean+=c;
            field[((k*nz+iz)*ne+j)*nx+ix]=encode(Energy{c,1,0});
          }
          if(j==ne-1){
            auto top=encode(Energy{mean/float(na),1,0});
            for(int k=0;k<na;k++)field[((k*nz+iz)*ne+j)*nx+ix]=top;
          }
        }
      },4);
      out.write(reinterpret_cast<const char*>(field.data()),field.size()*sizeof(Pixel));
      if(sheet++)json<<',';
      json<<'['<<f.x<<','<<f.y<<','<<f.z<<','<<dx<<','<<dz<<','<<nx<<','<<nz<<','<<na<<']';
    }
    json<<']';
    if(sheet)std::cout<<sheet<<" local gloss fields in "<<elapsed(start)<<" s"<<std::endl;
  }
};
}
