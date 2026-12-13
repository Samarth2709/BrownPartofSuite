#pragma once
#include <algorithm>
#include <array>
#include <atomic>
#include <bit>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <fstream>
#include <iostream>
#include <numeric>
#include <stdexcept>
#include <string>
#include <thread>
#include <unordered_map>
#include <vector>

namespace bake {
using V = float __attribute__((ext_vector_type(3)));
using F = float __attribute__((ext_vector_type(4)));
constexpr float pi = 3.14159265359f;
constexpr float farRay = 1e5f;
constexpr float eps = .00024f;
inline V vec(const float* p) {return {p[0],p[1],p[2]};}
inline V minv(V a,V b) {return __builtin_elementwise_min(a,b);}
inline V maxv(V a,V b) {return __builtin_elementwise_max(a,b);}
inline float max3(V v) {return std::max({v.x,v.y,v.z});}
inline float dot(V a,V b) {return a.x*b.x+a.y*b.y+a.z*b.z;}
inline V cross(V a,V b) {return a.yzx*b.zxy-a.zxy*b.yzx;}
inline V unit(V a) {return a*(1.f/std::sqrt(std::max(1e-28f,dot(a,a))));}
inline float sqr(float x) {return x*x;}
inline float sat(float x) {return std::clamp(x,0.f,1.f);}

struct Box {
  V lo = V(farRay), hi = V(-farRay);
  void add(V p) {lo=minv(lo,p); hi=maxv(hi,p);}
  void add(const Box& b) {lo=minv(lo,b.lo); hi=maxv(hi,b.hi);}
  float area() const {V d=hi-lo; return dot(d,d.yzx);}
};
struct Triangle {
  V p[3], n[3], normal, rho;
  int part;
};
struct Hit {
  float distance;
  int id = -1;
  float u = 0, v = 0;
};

// Four triangles per SIMD leaf. A binned surface-area hierarchy is first
// built in binary form, then collapsed to four-way nodes for Neon traversal.
class BVH {
  struct Bin { Box box; int count=0; };
  struct Binary { Box box; int start, count, left=-1, right=-1; };
  struct alignas(64) Node {
    F lo[3], hi[3];
    int child[4];
  };
  struct alignas(64) Leaf {
    F p[3], e1[3], e2[3];
    int index[4];
  };
  std::vector<int> order;
  std::vector<Box> boxes;
  std::vector<V> centers;
  std::vector<Binary> tree;
  std::vector<Node> nodes;
  std::vector<Leaf> leaves;
  int root;
  int split(int start, int end, int depth) {
    int index=int(tree.size()), count=end-start;
    Box bounds, cb;
    for(int k=start;k<end;k++) {
      int id=order[k];
      bounds.add(boxes[id]); cb.add(centers[id]);
    }
    tree.push_back({bounds,start,count});
    if(count<=4) return index;
    constexpr int B=12;
    float cost=1e36f, plane=0;
    int axis=-1;
    for(int a=0; a<3 && depth<36; a++) {
      float width=cb.hi[a]-cb.lo[a];
      if(width<.000001f) continue;
      float scale=B/width;
      Bin bins[B];
      for(int k=start;k<end;k++) {
        int id=order[k];
        Bin& b=bins[std::clamp(int((centers[id][a]-cb.lo[a])*scale),0,B-1)];
        b.box.add(boxes[id]); b.count++;
      }
      Box left,right;
      float accum[B]; int n=0;
      for(int b=0;b<B;b++) {
        left.add(bins[b].box); n+=bins[b].count;
        accum[b]=n*left.area();
      }
      n=0;
      for(int b=B-1;b>0;b--) {
        right.add(bins[b].box); n+=bins[b].count;
        float c=accum[b-1]+n*right.area();
        if(c<cost && n && n<count) {
          axis=a; plane=cb.lo[a]+b/scale; cost=c;
        }
      }
    }
    int mid=start;
    if(axis>=0) mid=int(std::partition(order.begin()+start,order.begin()+end,
      [&](int id) {return centers[id][axis]<plane;})-order.begin());
    if(mid<=start || mid>=end) mid=start+count/2;
    int l=split(start,mid,depth+1), r=split(mid,end,depth+1);
    tree[index].left=l; tree[index].right=r;
    return index;
  }
  int pack(int b, const std::vector<Triangle>& triangles) {
    const Binary& node=tree[b];
    if(node.count<=4) {
      int i=int(leaves.size());
      Leaf leaf{};
      for(int k=0;k<node.count;k++) {
        int id=order[node.start+k];
        const V* p=triangles[id].p;
        leaf.index[k]=id;
        for(int a=0;a<3;a++) {
          leaf.p[a][k]=p[0][a]; leaf.e1[a][k]=p[1][a]-p[0][a]; leaf.e2[a][k]=p[2][a]-p[0][a];
        }
      }
      leaves.push_back(leaf);
      return ~i;
    }
    int ids[4]={node.left,node.right}, n=2;
    while(n<4) {
      int pick=-1, size=4;
      for(int j=0;j<n;j++) if(tree[ids[j]].count>size) {
        size=tree[ids[j]].count; pick=j;
      }
      if(pick<0) break;
      const auto& next=tree[ids[pick]];
      ids[pick]=next.left; ids[n++]=next.right;
    }
    int id=int(nodes.size()); nodes.emplace_back();
    for(int k=0;k<4;k++) {
      int child=k<n ? pack(ids[k],triangles) : 0x7fffffff;
      nodes[id].child[k]=child;
      for(int a=0;a<3;a++) {
        nodes[id].lo[a][k]=k<n ? tree[ids[k]].box.lo[a]-.000004f : 0;
        nodes[id].hi[a][k]=k<n ? tree[ids[k]].box.hi[a]+.000004f : 0;
      }
    }
    return id;
  }

public:
  Box extent;
  explicit BVH(const std::vector<Triangle>& triangles, int end = -1) {
    if(end < 0) end=int(triangles.size());
    for(int i=0;i<end;i++) {
      const auto& t=triangles[i];
      Box box;
      for(V p:t.p) box.add(p);
      if(dot(t.normal,t.normal)>.01f) order.push_back(i);
      boxes.push_back(box); centers.push_back(.5f*(box.lo+box.hi));
    }
    if(order.empty()) throw std::runtime_error("Empty triangle stream");
    tree.reserve(order.size()); nodes.reserve(order.size()/4); leaves.reserve(order.size()/2);
    split(0,int(order.size()),0);
    root=pack(0,triangles); extent=tree.front().box;
    tree={}; order={}; boxes={}; centers={};
    tree.shrink_to_fit(); order.shrink_to_fit(); boxes.shrink_to_fit(); centers.shrink_to_fit();
  }
  template<bool any=false>
  Hit trace(V o,V d,float end=farRay) const {
    V inv = V(1.f) / (__builtin_elementwise_abs(d)<1e-12f ? V(1e-12f) : d);
    struct Candidate { int id; float near; };
    Candidate stack[192];
    int top=1; stack[0]={root,0};
    Hit hit{end};
    while(top) {
      const Candidate c=stack[--top];
      if(c.near>=hit.distance) continue;
      int id=c.id;
      if(id<0) {
        const auto& l=leaves[~id];
        const F* a=l.e1; const F* b=l.e2;
        F x=d.y*b[2]-d.z*b[1], y=d.z*b[0]-d.x*b[2], z=d.x*b[1]-d.y*b[0];
        F det=a[0]*x+a[1]*y+a[2]*z;
        F tx=o.x-l.p[0], ty=o.y-l.p[1], tz=o.z-l.p[2];
        F qx=ty*a[2]-tz*a[1], qy=tz*a[0]-tx*a[2], qz=tx*a[1]-ty*a[0];
        // Robust near-zero rejection, also masks unused lanes of the leaf.
        auto valid=__builtin_elementwise_abs(det)>1e-14f;
        F invD=1.f/(valid ? det : F(1.f));
        F u=(tx*x+ty*y+tz*z)*invD;
        F v=(d.x*qx+d.y*qy+d.z*qz)*invD;
        F t=(b[0]*qx+b[1]*qy+b[2]*qz)*invD;
        auto ok=valid & (u>=-1e-6f) & (v>=-1e-6f) & ((u+v)<=1.000001f) &
          (t>.000021f) & (t<hit.distance);
        if(!__builtin_reduce_or(ok)) continue;
        if constexpr(any) return {0,1};
        for(int i=0;i<4;i++) if(ok[i] && t[i]<hit.distance)
          hit={t[i],l.index[i],u[i],v[i]};
      } else {
        const Node& node=nodes[id];
        F low=F(.0f), high=F(hit.distance);
        for(int k=0;k<3;k++) {
          F lb=(node.lo[k]-o[k])*inv[k], ub=(node.hi[k]-o[k])*inv[k];
          low=__builtin_elementwise_max(low,__builtin_elementwise_min(lb,ub));
          high=__builtin_elementwise_min(high,__builtin_elementwise_max(lb,ub));
        }
        auto valid=low<=high;
        int first=top;
        for(int k=0;k<4;k++) if(valid[k] && node.child[k]!=0x7fffffff) {
          stack[top++]={node.child[k],low[k]};
        }
        // Only the closest child has to be visited first.
        for(int k=first;k<top-1;k++) if(stack[k].near<stack[top-1].near)
          std::swap(stack[k],stack[top-1]);
      }
    }
    return hit;
  }
  bool blocked(V a,V direction, float distance) const {
    return trace<true>(a,direction,distance).id>=0;
  }
};
}
