#pragma once
#include <array>
#include <map>
#include "integrator.h"

namespace bake {
// Most vertices on a curved object see only a small subset of the area
// lights. Give each object up to eight interpolated shadow channels. These
// encode only the fraction of each fixed emitter visible to the surface.
// The light, BRDF, skinning, door and occupant shadows still run per pixel.
struct CurvedShadows {
  using Channels=std::array<uint8_t,8>;
  std::vector<Channels> samples,palettes;
  std::vector<uint8_t> index;
  int offset=0;
  template<class Vertex> void trace(const Scene& scene,const BVH& fixed,const std::vector<Vertex>& vertices,
      const std::vector<int>& groups,int first,const Settings& cfg){
    if(vertices.empty()||groups.empty())return;
    offset=first;
    const int n=int(scene.lights.size()),size=int(vertices.size());
    // String lamps stay live. Their range is on the order of a single
    // cushion and their sub-centimetre emitters can cast hard shadows.
    int sources=0;
    while(sources<n&&scene.lights[sources].range>.55f)++sources;
    if(!sources)return;
    const int rays=std::clamp(cfg.spp/2,17,96);
    std::vector<uint8_t> fraction(size_t(size)*sources);
    parallel(size,cfg.threads,[&](int i){
      const auto& vertex=vertices[i];
      const V normal=vertex.n, p=vertex.p+eps*normal;
      for(int id=0;id<sources;id++){
        const auto& l=scene.lights[id];
        V d=l.p-p;
        float dist2=dot(d,d);
        if(dist2>sqr(l.range+.20f)||dist2<1e-10f||dot(normal,d)<-l.radius)continue;
        Basis disk(dot(l.axis,l.axis)>.5f?l.axis:unit(d));
        int clear=0,taken=0;
        for(int k=0;k<rays;k++){
          const float radius=k==0?0.f:k<=8?.827f:std::sqrt((k-8.5f)/(rays-9.f));
          const float theta=k<=8?float(k)/8:k*.38196601125f;
          V ray=d+disk.disk(l.radius*radius,theta);
          float distance=std::sqrt(dot(ray,ray));
          clear+=!fixed.blocked(p,ray/distance,distance-eps);
          ++taken;
          if(k==8&&(clear==0||clear==taken))break;
        }
        fraction[size_t(i)*sources+id]=uint8_t(255.f*clear/taken+.5f);
      }
    },64);
    // Zero is reserved for full live evaluation. A whole mesh gets one
    // palette, so neighboring triangles never interpolate different lamps.
    std::map<Channels,int> lookup;
    index.resize(size);
    samples.resize(((size+1023)/1024)*1024);
    int assigned=0,wide=0,overflow=0;
    for(size_t piece=0;piece<groups.size();piece++){
      const int begin=groups[piece],end=piece+1<groups.size()?groups[piece+1]:size;
      std::array<uint8_t,128> seen{};
      float longest=0.f;
      for(int i=begin;i<end;i++){
        for(int j:vertices[i].adjacent){
          V dp=vertices[i].p-vertices[j].p;
          longest=std::max(longest,dot(dp,dp));
        }
        auto* src=fraction.data()+size_t(i)*sources;
        for(int id=0;id<sources;id++)seen[id]|=src[id];
      }
      // A long planar facet on an otherwise round object must not spread a
      // contact shadow from one end to the other. Keep its live depth test.
      if(longest>sqr(.194f)){wide+=end-begin;continue;}
      Channels palette{};
      int slots=0;
      for(int id=0;id<sources;id++)if(seen[id]){
        if(slots==8){slots=9;break;}
        palette[slots++]=id+1;
      }
      if(slots>8){overflow+=end-begin;continue;}
      auto [entry,newPalette]=lookup.try_emplace(palette,int(palettes.size())+1);
      if(entry->second>255){overflow+=end-begin;continue;}
      if(newPalette)palettes.push_back(palette);
      for(int i=begin;i<end;i++){
        index[i]=uint8_t(entry->second);
        for(int j=0;j<slots;j++)samples[i][j]=fraction[size_t(i)*sources+palette[j]-1];
      }
      assigned+=end-begin;
    }
    std::cout<<"Area visibility "<<assigned<<"/"<<size<<" vertices, "<<palettes.size()
      <<" palettes, live on "<<wide<<" long-edge and "<<overflow<<" extra vertices"<<std::endl;
  }
  void write(std::ostream& out,std::ostream& json)const{
    if(palettes.empty())return;
    json<<",\"curvedShadows\":{\"first\":"<<offset<<",\"rows\":"<<samples.size()/1024
      <<",\"palettes\":"<<palettes.size()<<"}";
    out.write(reinterpret_cast<const char*>(palettes.data()),palettes.size()*sizeof(Channels));
    out.write(reinterpret_cast<const char*>(samples.data()),samples.size()*sizeof(Channels));
  }
};
}
