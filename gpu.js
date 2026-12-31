// WebGL 2 Photorealistic HDR PBR Pipeline:
// - 16x Anisotropic Filtering & proper seamless/clamp wrap modes
// - 2048x2048 GPU PCF soft self-shadow map (12-tap Vogel disk)
// - Cook-Torrance GGX Aircraft PBR + Cotangent Normal Mapping + Heat-Blued Titanium Nozzles
// - Transparent Iridescent Fresnel Canopy Glass revealing 3D cockpit interiors & pilots
// - Normal-mapped PBR Terrain with wet cliff speculars, snow SSS, & moving cloud shadows
// - Photorealistic Fjord/Lake/River/Ocean Water with terrain+cloud reflections & jade SSS
// - 20-step Raymarched Volumetric 3D Clouds with Beer-Lambert/Powder + HG silver-lining
// - Rayleigh/Mie Atmospheric Scattering & Milford Sound valley height mist
// - MSAA RGBA16F HDR Framebuffer + Dual-Filter Bloom + Crepuscular God Rays + CAS + ACES
const common=`#version 300 es
precision highp float;
precision highp int;
uniform vec3 eye,origin;
uniform mat3 axes,model,sunFrame;
uniform vec3 centre;
uniform float strength;
uniform highp sampler2D shadowMap;
uniform highp sampler2DShadow gpuShadowMap;
uniform int useGpuShadow;
uniform vec2 proj;
uniform vec4 weather;
uniform sampler2D heights,alps,stone,sky,paint;
uniform sampler2D relief,wave,cliffs,leaves,earth,plants;
uniform int kind,variant,linearOut,region;
uniform sampler2D cityGrid;
uniform int cityDetail;
uniform vec3 precip;
uniform sampler2D finishMap,understory;
uniform vec4 dynPos[4];
uniform vec4 dynCol[4];
uniform vec4 craters[8];
float heightMetres(ivec2 ij){
 return max(3.,dot(floor(texelFetch(heights,ij,0).rg*255.+.5),vec2(32.,.125))-10.);
}
vec3 toLin(vec3 c){return pow(max(c,vec3(0.)),vec3(2.2));}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
`

const shadowVS=`#version 300 es
precision highp float;
layout(location=0) in vec3 p;
uniform vec3 origin,shadowOrigin;
uniform mat3 model,sunFrame;
void main(){
 vec3 rel=(model*p+origin)-shadowOrigin;
 vec3 ls=rel*sunFrame;
 gl_Position=vec4(ls.x/12.5,ls.y/12.5,-ls.z/18.,1.);
}`
// A second light-space pass uses the actual city mesh, independent of the aircraft.
const districtVS=`#version 300 es
precision highp float;
layout(location=0) in vec3 p;
uniform mat3 districtFrame;
uniform vec3 anchor;
void main(){
 vec3 ls=(p-anchor)*districtFrame;
 gl_Position=vec4(ls.x/1050.,ls.y/780.,-ls.z/4096.,1.);
}`
const shadowFS=`#version 300 es
precision mediump float;
void main(){}`

const vertex=common+`
layout(location=0) in vec3 p;
layout(location=1) in vec2 uv;
layout(location=2) in vec3 normal;
layout(location=3) in vec4 mat;
layout(location=4) in vec4 root;
layout(location=5) in vec4 info;
out vec3 delta;
out vec2 st;
out vec3 norm;
flat out vec4 surface;
void main(){
  norm=normal;surface=mat;st=uv;
  if(kind==0){
   vec2 top=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;
   delta=axes*vec3(top/proj,1.);gl_Position=vec4(top,1.,1.);return;
  }
  if(kind==3){
   vec3 base=root.xyz-eye;
   if(cityDetail==1){
    vec2 at=(root.xz-(region==4?vec2(19456.,17920.):region==2?vec2(12288.,22272.):vec2(25344.,28416.)))/(region==4?vec2(15360.):vec2(8192.,4096.));
    if(info.w>1.){
     if(info.w>2.5){
      vec3 block=textureLod(cityGrid,at,0.).rgb;
      if(block.r>.14||block.b>.01||block.g>.65){gl_Position=vec4(2.,2.,2.,1.);return;}
     }
     if(dot(base,base)>6250000.){gl_Position=vec4(2.,2.,2.,1.);return;}
    }else if(all(greaterThanEqual(at,vec2(0.)))&&all(lessThan(at,vec2(1.)))){
     vec3 block=textureLod(cityGrid,at,0.).rgb;
     if(block.r>.18||block.b>.01||block.g>.05){gl_Position=vec4(2.,2.,2.,1.);return;}
    }
   }
   float v=float(gl_VertexID>>1),u=float(gl_VertexID&1);
   float dx=(u-.5+v*(info.w>1.?0.:info.w))*root.w;
   float inv=inversesqrt(dot(base.xz,base.xz)+.002);
   float lean=clamp(-base.y*inv*.72,0.,1.)*info.x*v*.74;
   vec2 side=vec2(-base.z,base.x);
   delta=base;delta.xz+=(side*dx+base.xz*lean)*inv;delta.y+=v*info.x;
   float mirror=mod(floor(root.x*1.72+root.z),2.);
   st=(vec2(mod(info.y,4.),floor(info.y*.25))*512.+vec2(mirror>.5?1.-u:u,1.-v)*508.+2.)/2048.;
   norm.x=info.z*(.60+.48*v+.32*(u-.5)*dot(side*inv,sunFrame[2].xz)*strength);
   norm.y=v;
   norm.z=u-.5;
  }else if(kind==1){
   ivec2 coord=ivec2(gl_VertexID&2047,gl_VertexID>>11);
   vec2 h=texelFetch(heights,coord,0).rg;
   float elev=max(3.,dot(floor(h*255.+.5),vec2(32.,.125))-10.);
   vec2 xz=vec2(coord)*27.2;
   delta=vec3(xz.x,elev,xz.y)-eye;
   st=(vec2(coord)*2.+1.)/4096.;
   norm=vec3(1.);
   float m=72.;
   for(int i=0;i<7;i++){
    ivec2 pt=ivec2(vec2(coord)+sunFrame[2].xz*m/27.2+.5);
    if(min(pt.x,pt.y)<0||max(pt.x,pt.y)>2047)break;
    float occ=heightMetres(pt)-elev-sunFrame[2].y*m;
    norm.x=min(norm.x,clamp(.86-(occ-10.)/(30.+m*.092),0.,1.));
    m*=1.92;
   }
  }else{
   delta=model*p+(origin-eye);norm=model*normal;st=(uv+.5)/2048.;
  }
  vec3 q=delta*axes;
  gl_Position=vec4(q.xy*proj,q.z-.7,q.z);
}`

const fragment=common+`
uniform highp mat3 districtFrame;
uniform highp vec3 anchor;
uniform int districtReady,buildingPass;
// Unit 5 is available when the aircraft has its own hardware depth map.
float districtShade(vec3 point,vec3 n){
 if(districtReady==0)return 1.;
 vec3 ls=(point-anchor)*districtFrame;
 vec2 a=ls.xy/vec2(1050.,780.);
 float bound=max(max(abs(a.x),abs(a.y)),abs(ls.z)/4096.);
 if(bound>=.995)return 1.;
 vec2 tc=(.5+.5*a)*2048.-.5;
 ivec2 p=ivec2(floor(tc));
 vec2 f=fract(tc);
 float cosine=abs(dot(n,districtFrame[2]));
 float depth=.5-(ls.z+.30+min(2.1,.32/max(.06,cosine)))/8192.;
 vec4 z=vec4(texelFetch(shadowMap,p,0).r,texelFetch(shadowMap,p+ivec2(1,0),0).r,
             texelFetch(shadowMap,p+ivec2(0,1),0).r,texelFetch(shadowMap,p+ivec2(1),0).r);
 vec4 vis=smoothstep(vec4(depth-.00006),vec4(depth+.00006),z);
 float shade=mix(mix(vis.x,vis.y,f.x),mix(vis.z,vis.w,f.x),f.y);
 return mix(.09+.91*shade,1.,smoothstep(.76,.995,bound));
}

in vec3 delta,norm;
in vec2 st;
flat in vec4 surface;
out vec4 frag;
#define sun sunFrame[2]

const float PI=3.14159265;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}

float depthAt(ivec2 uv){
 vec2 packedZ=texelFetch(shadowMap,clamp(uv,ivec2(0),ivec2(511)),0).rg;
 return dot(packedZ,vec2(255.,65280.));
}
float visibilityLegacy(vec3 pos,float cosine){
 vec3 q=(pos*sunFrame)*vec3(32.,32.,2048.)+vec3(255.5,255.5,32768.);
 if(min(q.x,q.y)<.5||max(q.x,q.y)>509.5)return 1.;
 float z=q.z+75.+min(1260.,125.*(1.-cosine)/(cosine+.016));
 ivec2 c=ivec2(q.xy);
 vec2 a=fract(q.xy);
 vec4 tap=step(vec4(z),vec4(depthAt(c),depthAt(c+ivec2(1,0)),depthAt(c+ivec2(0,1)),depthAt(c+ivec2(1,1))));
 return 1.-.92*min(1.,cosine*12.)*mix(mix(tap.x,tap.y,a.x),mix(tap.z,tap.w,a.x),a.y);
}
// 12-tap Vogel-disk PCF on 2048x2048 hardware depth shadow map
float visibilityGPU(vec3 rel,float cosine){
 if(dot(rel,rel)>210.)return 1.;
 vec3 ls=rel*sunFrame;
 vec3 sc=vec3(ls.x/12.5*.5+.5,ls.y/12.5*.5+.5,.5-ls.z/36.);
 if(min(sc.x,sc.y)<.004||max(sc.x,sc.y)>.996||sc.z<.002||sc.z>.998)return 1.;
 float bias=.0014+.0046*clamp(1.-cosine,0.,1.);
 float refZ=sc.z-bias;
 float rot=ign(gl_FragCoord.xy)*6.2831853;
 float sr=sin(rot),cr=cos(rot);
 float rad=1.65/2048.;
 float acc=0.;
 for(int i=0;i<12;i++){
  float fi=float(i)+.5;
  float r=sqrt(fi/12.)*rad;
  float th=fi*2.3999632;
  vec2 d=vec2(cos(th),sin(th));
  vec2 off=vec2(d.x*cr-d.y*sr,d.x*sr+d.y*cr)*r;
  acc+=texture(gpuShadowMap,vec3(sc.xy+off,refZ));
 }
 return mix(1.,acc/12.,min(1.,cosine*14.));
}

vec2 skyuv(vec3 v){
 return vec2(atan(v.x,-v.z)*.15915494+.26123+weather.x*.000146,clamp(1.-asin(clamp(v.y,-1.,1.))*.63662,.002,.998));
}
vec3 fetchSky(vec3 ray){
 vec3 s=toLin(textureLod(sky,skyuv(ray),0.).rgb);
 // Subtle Rayleigh zenith richness
 float zen=smoothstep(0.,.72,ray.y);
 s*=mix(vec3(1.03,1.01,.99),vec3(.88,.96,1.16),zen*(1.-weather.y*.5-weather.z*.45));
 return s;
}

// Animated multi-octave cloud field shared by 3D raymarcher, reflections, and ground shadows
float cloudMap(vec2 p,float cov){
 vec2 w=vec2(weather.x*11.5,weather.x*4.2);
 vec2 uv1=(p+w)*.000046;
 vec2 uv2=(p+w*1.65)*.000138+vec2(.37,.19);
 vec2 uv3=(p+w*2.4)*.00041+vec2(-.13,.61);
 float n=textureLod(wave,uv1,2.).b*.56+textureLod(wave,uv2,1.).b*.30+textureLod(wave,uv3,0.).b*.14;
 float thresh=mix(.64,.24,clamp(cov,0.,1.));
 return smoothstep(thresh,thresh+.34,n);
}
float cloudShadow(vec3 worldPos){
 if(sun.y<.045||strength<.04)return 1.;
 float cov=clamp(max(weather.y+weather.w*.85,.34+precip.x*.4+precip.y*.45),0.,1.);
 float tHit=max(0.,(2150.-worldPos.y)/max(.08,sun.y));
 vec2 hitXZ=worldPos.xz+sun.xz*min(tHit,16000.);
 float dens=cloudMap(hitXZ,cov);
 return mix(1.,.48,dens*strength*(.72+.28*min(1.,cov*1.2)));
}

// Henyey-Greenstein phase (dual lobe for crisp silver lining + soft back-scatter)
float hgPhase(float mu,float g){
 float g2=g*g;
 return (1.-g2)/(4.*PI*pow(max(1.+g2-2.*g*mu,.001),1.5));
}

// 20-step raymarched volumetric 3D cloudscape with Beer-Lambert/Powder + IGN jitter
vec4 volumetricClouds(vec3 ray,float maxDist){
 float storm=weather.y,dusk=weather.z,mist=weather.w;
 float rain=precip.x,snow=precip.y,flash=precip.z;
 float cov=clamp(max(storm+mist*.82,.32+rain*.45+snow*.48),0.,1.);
 float bottom=1820.-rain*740.-snow*860.;
 float top=3220.+rain*520.+storm*340.;
 float invY=1./(abs(ray.y)<.002?sign(ray.y+.00001)*.002:ray.y);
 float A=(bottom-eye.y)*invY,B=(top-eye.y)*invY;
 float tMin=max(0.,min(A,B)),tMax=min(min(22000.,maxDist),max(A,B));
 if(tMax<=tMin||tMin>20500.)return vec4(0.);
 const int STEPS=20;
 float dt=(tMax-tMin)/float(STEPS);
 float jitter=ign(gl_FragCoord.xy);
 float mu=dot(ray,sun);
 float phase=mix(hgPhase(mu,.62),hgPhase(mu,-.25),.32)*3.1+.22;
 vec3 sunCol=mix(vec3(1.55,1.42,1.22),vec3(2.1,.92,.42),dusk)*strength*(1.-storm*.62);
 vec3 ambTop=mix(vec3(.62,.76,.98),vec3(.88,.54,.44),dusk*.65)*(1.-storm*.48)+snow*.24+flash*.42;
 vec3 ambBot=mix(vec3(.24,.31,.42),vec3(.30,.24,.28),dusk*.6)*(1.-storm*.5)+snow*.18+flash*.28;
 float trans=1.;
 vec3 accum=vec3(0.);
 for(int i=0;i<STEPS;i++){
  float t=tMin+(float(i)+jitter)*dt;
  vec3 pos=eye+ray*t;
  float h=clamp((pos.y-bottom)/(top-bottom),0.,1.);
  // Cumulus rounded anvil profile: flat condensation base, billowy tops
  float prof=smoothstep(0.,.18,h)*(1.-smoothstep(.48,1.,h))*(1.-.28*smoothstep(.2,.85,h));
  float d=cloudMap(pos.xz+vec2(pos.y*.22,-pos.y*.14),cov)*prof;
  if(d>.008){
   float dens=d*(.0020+.0014*storm+.0008*rain);
   // Directional sunward optical depth (2 steps)
   vec3 sp1=pos+sun*240.,sp2=pos+sun*620.;
   float sh1=clamp((sp1.y-bottom)/(top-bottom),0.,1.);
   float sh2=clamp((sp2.y-bottom)/(top-bottom),0.,1.);
   float od=(cloudMap(sp1.xz,cov)*smoothstep(0.,.18,sh1)*(1.-smoothstep(.52,1.,sh1))*.55
            +cloudMap(sp2.xz,cov)*smoothstep(0.,.18,sh2)*(1.-smoothstep(.52,1.,sh2))*.85)*1.85;
   float beer=exp(-od*1.65);
   float powder=1.-exp(-dens*dt*3.8);
   float lit=mix(beer,beer*powder*2.2,.42);
   vec3 cCol=sunCol*lit*phase+mix(ambBot,ambTop,h)*(.85+.35*(1.-od*.35));
   float stepA=1.-exp(-dens*dt);
   accum+=trans*cCol*stepA;
   trans*=1.-stepA;
   if(trans<.03)break;
  }
 }
 // Softly fade distant horizon clouds into atmospheric haze
 float horizonFade=1.-smoothstep(9500.,21000.,tMin);
 if(region==3){
  float blend=horizonFade*mix(.22,1.,storm);
  return vec4(accum*blend,(1.-trans)*blend);
 }
 return vec4(accum,(1.-trans)*horizonFade);
}

// Physically-based Rayleigh/Mie aerial perspective + Milford Sound valley height mist
vec3 fogColorAt(vec3 ray){
 float storm=weather.y,dusk=weather.z;
 float rain=precip.x,snow=precip.y,flash=precip.z;
 vec3 rayleigh=mix(vec3(.38,.56,.82),vec3(.52,.36,.32),dusk);
 rayleigh=mix(rayleigh,vec3(.22,.27,.33),storm*.78);
 rayleigh=mix(rayleigh,vec3(.60,.66,.72),snow*.72);
 rayleigh=mix(rayleigh,vec3(.40,.46,.52),rain*.38);
 float mieAmt=pow(max(dot(ray,sun),0.),5.5)*strength*(1.-storm*.72);
 vec3 mieCol=mix(vec3(1.15,.92,.64),vec3(1.65,.68,.28),dusk);
 return rayleigh+mieCol*mieAmt*.42+flash*vec3(.22,.27,.34);
}
vec3 applyAtmo(vec3 c,vec3 ray,float dist,float worldY){
 float storm=weather.y,mist=weather.w;
 float rain=precip.x,snow=precip.y;
 vec3 fCol=fogColorAt(ray);
 float visScale=(1.+storm*1.75+mist*5.6+snow*snow*snow*8.0+rain*1.12)/15500.;
 float f=dist*visScale;
 float aerial=1.-1./(1.+f*(.92+f*1.28));
 // Valley height mist hugs low fjord waters while keeping alpine summits crisp
 float valleyMask=exp(-max(0.,worldY-12.)/380.);
 float valleyFog=clamp((1.-exp(-dist*.00014))*valleyMask*(.28+.48*mist+.30*rain+.18*storm),0.,.72);
 float totalFog=clamp(max(aerial,valleyFog),0.,1.);
 if(region==4){
  totalFog*=mix(.56,1.,smoothstep(1200.,9000.,dist));
  fCol=mix(fCol,vec3(.44,.525,.60),.22*(1.-weather.z));
 }
 return mix(c,fCol,totalFog);
}

// Raindrop impact ripples
vec2 impacts(vec2 q,float t,float range){
 if(precip.x<.05||range>165.)return vec2(0.);
 vec2 uv=q*1.73;
 vec3 seed=textureLod(wave,(floor(uv)+.5)/512.,0.).rgb;
 float age=fract(t*1.85+seed.b*8.17);
 vec2 diff=fract(uv)-.5-clamp((seed.rg-.5)*1.74,-.19,.19);
 float radius=length(diff);
 float ring=radius-.275*age;
 float pulse=max(0.,1.-abs(ring)*24.)-.67*max(0.,1.-abs(ring+.057)*25.);
 return diff/max(radius,.001)*pulse*(1.-age)*precip.x*.28*clamp(1.-range/165.,0.,1.);
}

// Cook-Torrance GGX helpers
float D_GGX(float ndh,float a2){
 float d=(ndh*ndh*(a2-1.)+1.);
 return a2/max(PI*d*d,1e-5);
}
float G_SchlickGGX(float ndx,float k){return ndx/max(ndx*(1.-k)+k,1e-5);}
float G_Smith(float ndv,float ndl,float r){
 float k=(r+1.);k=(k*k)/8.;
 return G_SchlickGGX(ndv,k)*G_SchlickGGX(ndl,k);
}
vec3 F_Schlick(float cosT,vec3 F0){return F0+(1.-F0)*pow(clamp(1.-cosT,0.,1.),5.);}

// Real-time 3D dynamic HDR point lights (explosions, muzzle flashes, afterburners, flares)
vec3 evalDynDiffuse(vec3 worldPos,vec3 N){
 vec3 acc=vec3(0.);
 for(int i=0;i<4;i++){
  if(dynPos[i].w<=.01||dynCol[i].a<=.001)continue;
  vec3 L=dynPos[i].xyz-worldPos;
  float dist=length(L);
  if(dist>=dynPos[i].w)continue;
  float att=clamp(1.-dist/dynPos[i].w,0.,1.);
  att=(att*att)/(1.+dist*dist*.00018);
  float ndl=.28+.72*max(dot(N,L/max(dist,.001)),0.);
  acc+=dynCol[i].rgb*(dynCol[i].a*att*ndl);
 }
 return acc;
}
vec3 evalDynWaterSpec(vec3 worldPos,vec3 N,vec3 ray){
 vec3 acc=vec3(0.);
 for(int i=0;i<4;i++){
  if(dynPos[i].w<=.01||dynCol[i].a<=.001)continue;
  vec3 L=dynPos[i].xyz-worldPos;
  float dist=length(L);
  if(dist>=dynPos[i].w*1.35)continue;
  float att=clamp(1.-dist/(dynPos[i].w*1.35),0.,1.);
  att=(att*att)/(1.+dist*dist*.00010);
  vec3 Ldir=L/max(dist,.001);
  vec3 H=normalize(Ldir-ray);
  float nh=max(dot(N,H),0.);
  float spec=pow(nh,48.)*1.85+pow(nh,8.)*.28;
  acc+=dynCol[i].rgb*(dynCol[i].a*att*spec);
 }
 return acc;
}
vec3 evalDynPBR(vec3 worldPos,vec3 N,vec3 ray,vec3 baseCol,float metal,float rough){
 vec3 acc=vec3(0.);
 float nv=clamp(-dot(N,ray),.001,1.);
 float a=max(rough*rough,.025),a2=a*a;
 vec3 F0=mix(vec3(.04),baseCol,metal);
 for(int i=0;i<4;i++){
  if(dynPos[i].w<=.01||dynCol[i].a<=.001)continue;
  vec3 L=dynPos[i].xyz-worldPos;
  float dist=length(L);
  if(dist>=dynPos[i].w)continue;
  float att=clamp(1.-dist/dynPos[i].w,0.,1.);
  att=(att*att)/(1.+dist*dist*.00016);
  vec3 Ldir=L/max(dist,.001);
  float nl=max(dot(N,Ldir),0.);
  if(nl<=0.)continue;
  vec3 H=normalize(Ldir-ray);
  float ndh=max(dot(N,H),0.);
  float hdv=max(dot(H,-ray),0.);
  vec3 F=F_Schlick(hdv,F0);
  float D=D_GGX(ndh,a2);
  float G=G_Smith(nv,nl,rough);
  vec3 spec=(D*G*F)/max(4.*nv*nl,1e-4);
  vec3 kD=(vec3(1.)-F)*(1.-metal);
  acc+=(kD*baseCol/PI+spec)*nl*dynCol[i].rgb*(dynCol[i].a*att*1.25);
 }
 return acc;
}

// Screen-space cotangent normal perturbation (continuous across wrapped panel tiles!)
vec3 perturbNormal(vec3 N,vec3 d,vec2 contUV,vec2 sampleUV,float bumpStrength){
 vec2 dx=vec2(1./2048.,0.),dy=dx.yx;
 float hL=texture(paint,sampleUV-dx).a;
 float hR=texture(paint,sampleUV+dx).a;
 float hD=texture(paint,sampleUV-dy).a;
 float hU=texture(paint,sampleUV+dy).a;
 vec3 dp1=dFdx(d),dp2=dFdy(d);
 vec2 duv1=dFdx(contUV),duv2=dFdy(contUV);
 vec3 dp2perp=cross(dp2,N);
 vec3 dp1perp=cross(N,dp1);
 vec3 T=dp2perp*duv1.x+dp1perp*duv2.x;
 vec3 B=dp2perp*duv1.y+dp1perp*duv2.y;
 float invMax=inversesqrt(max(dot(T,T),dot(B,B))+1e-10);
 if(invMax>1e4)return N;
 mat3 TBN=mat3(T*invMax,B*invMax,N);
 vec3 mapN=vec3((hL-hR)*bumpStrength,(hD-hU)*bumpStrength,1.);
 return normalize(TBN*mapN);
}

void main(){
 float tm=weather.x,storm=weather.y,dusk=weather.z,mist=weather.w;
 float rain=precip.x,snow=precip.y,flash=precip.z;
 vec3 ray=normalize(delta);
 vec3 c;
 float z=dot(delta,axes[2]);
 float d=length(delta);
 float outAlpha=1.;

 if(kind==3){
  // Photogrammetry-upgraded vegetation billboards with backlit subsurface scattering
  vec4 leaf=texture(plants,st);
  if(leaf.a<.34)discard;
  vec3 lCol=toLin(leaf.rgb);
  if(region==4||region==3){
   float lum=dot(lCol,vec3(.25,.66,.09));
   lCol=mix(lCol,lum*vec3(.42,.74,.48),.60)*vec3(.68,.70,.85);
  }
  float cap=snow*clamp((leaf.g*255.-64.)*.019+.40*(1.-fract(st.y*4.))-.34,0.,1.);
  vec3 snowCol=vec3(.78,.86,.96);
  lCol=mix(lCol,snowCol,cap);
  float cs=cloudShadow(delta+eye)*districtShade(delta+eye,vec3(0.,1.,0.));
  vec3 sunTint=mix(vec3(1.18,1.08,.92),vec3(1.45,.72,.38),dusk)*strength*cs;
  // Backlit foliage translucency when looking toward the sun through leaves!
  float sss=pow(max(dot(ray,sun),0.),3.5)*(.25+.75*norm.y)*(1.-cap);
  vec3 lit=lCol*(norm.x*(.56+.44*sunTint)+sss*vec3(.55,.68,.24)*strength*cs)*(1.-.14*rain);
  lit+=flash*.06+lCol*evalDynDiffuse(delta+eye,vec3(0.,1.,0.))*.9;
  c=applyAtmo(lit,ray,d,(delta+eye).y);
 }else if(kind==0){
  c=fetchSky(ray);
  float luma=dot(c,vec3(.299,.587,.114));
  float density=clamp((luma-.22)*2.1,0.,1.);
  float back=pow(max(dot(ray,sun),0.),5.);
  float corona=pow(max(dot(ray,sun),0.),36.);
  vec3 sunGlow=mix(vec3(1.1,.88,.56),vec3(1.85,.62,.24),dusk);
  c+=sunGlow*(back*.12+corona*.42)*strength*(1.-storm*.65);
  float warmth=dusk*(.24+.76*clamp(1.-ray.y*1.9,0.,1.));
  c=mix(c,c*vec3(1.42,.82,.48)+vec3(.12,.04,.01)*warmth,warmth*.72);
  if(region==4||region==3){
   float twilight=dusk*(1.-smoothstep(.15,.68,back));
   c=mix(c,c*vec3(.25,.47,.85)+vec3(.024,.045,.082),twilight*.84);
  }
  vec3 greySky=vec3(dot(c,vec3(.28,.59,.13)))*vec3(.85,.93,1.04);
  c=mix(c,greySky,clamp(rain*.66+snow*.90,0.,1.))*(1.-storm*.56);
  c+=snow*vec3(.14,.17,.20)+vec3(.36,.42,.52)*flash*(.28+.72*density);
  vec3 horizon=fogColorAt(ray);
  c=mix(horizon,c,clamp((ray.y+.035)*5.2,0.,1.)*(1.-mist*.84));
  d=45000.;
 }else{
  if(kind==1){
   vec3 world=delta+eye;
   vec3 albedo=toLin(texture(alps,st).rgb);
   vec2 q=world.xz;
   vec2 mUV=q/55705.6;
   vec3 terrain=texture(relief,mUV+.5/2048.).rgb;
   float cover=terrain.b;
   float cs=cloudShadow(world);
   float light=strength*norm.x*cs;
   float bank=world.y-5.2,tidal=0.;
   if(world.y<14.&&world.y>3.01){
    float coarse=(texture(earth,vec2(q.x*7.+q.y*3.,q.y*6.)/1024.).g*255.-98.)/85.;
    float fine=(texture(wave,(q*vec2(25.,33.)+tm*vec2(.7,-1.73))/512.).b*255.-127.)/112.;
    tidal=clamp(.92*coarse+.46*fine,-.85,.85);
    bank-=tidal*clamp((world.y-3.)*1.3,0.,1.);
   }
   if(bank<0.){
    // Photorealistic Fjord / Lake / River / Ocean water
    bool localRiver=region==3&&((abs(q.x-21000.)<590.&&abs(q.y-21200.)<950.)||
      (abs(q.x-30100.)<1520.&&abs(q.y-26600.)<530.));
    bool river=localRiver||(region==0&&q.x>16075.&&q.y>34000.),lake=region==0&&q.x>24752.&&q.y<21760.;
    bool sea=(region>0&&!localRiver)||(!river&&!lake&&(q.x<8980.||q.y<22032.));
    float edge=textureLod(relief,mUV+.5/2048.,0.).a*433.5;
    float basin=clamp((edge-9.)/(river?134.:sea?288.:209.),0.,1.);
    float t=tm*(river?9.6:sea?2.15:lake?.42:.86),scale=river?7.35:sea?2.35:lake?4.22:3.82;
    float warp=(texture(wave,(vec2(.21*q.x+.144*q.y,.33*q.y-.116*q.x)+vec2(.2,.4)*t)/512.).b-.502)*224.;
    vec3 p1=texture(wave,(q*scale+vec2(.75,1.)*t+warp*vec2(1.,.45))/512.).rgb;
    vec3 p2=texture(wave,(vec2(q.y+.5*q.x,.8*q.x-q.y)*scale*vec2(3.714,4.617)+vec2(3.6,-2.3)*t+vec2(2.38,-1.)*warp)/512.).rgb;
    vec3 p3=texture(wave,(vec2(-q.x*.7+q.y*.7,q.x*.7+q.y*.7)*scale*8.3+vec2(-2.4,3.1)*t)/512.).rgb;
    float rough=(river?.054:sea?.125:lake?.019:.045)*(1.+storm*.95)*(.46+.54*clamp(1.-d/5600.,0.,1.));
    vec2 dn=((p1.rg-.498)+(p2.gr-.498)*.62+(p3.rg-.498)*.26)*6.4*rough;
    dn+=impacts(q,tm,d);
    vec3 n=normalize(vec3(dn.x,1.,dn.y));
    float ndv=max(dot(-ray,n),.001);
    vec3 ref=reflect(ray,n);
    // Physically-based Schlick Fresnel for water (IOR 1.333 -> F0=0.02)
    float fres=.02+.94*pow(1.-ndv,4.6);
    vec3 sc=fetchSky(ref);
    if(localRiver)sc=mix(sc,vec3(.083,.26,.31),.43);
    // Blend volumetric cloud reflections into water
    if(ref.y>.03){
     float cCov=clamp(max(storm+mist*.8,.30+rain*.4+snow*.45),0.,1.);
     float rCloud=cloudMap(q+ref.xz*(2100./max(.09,ref.y)),cCov);
     vec3 rCloudCol=mix(vec3(.24,.30,.40),vec3(1.15,1.08,.96),strength)*mix(vec3(1.),vec3(1.3,.78,.52),dusk);
     sc=mix(sc,rCloudCol,rCloud*.68*(1.-smoothstep(.0,.5,1.-ref.y)*.25));
    }
    if(ref.y<.86&&(!sea||edge<285.)){
     float r=27.;
     for(int j=0;j<11;j++){
      vec2 uv=(q+ref.xz*r)/55705.6;
      if(min(uv.x,uv.y)<0.||max(uv.x,uv.y)>=1.)break;
      if(heightMetres(ivec2(uv*2048.))>max(7.,world.y+ref.y*r+3.)){
       sc=toLin(textureLod(alps,uv,2.).rgb)*vec3(.66,.72,.80)+vec3(.012,.018,.032);
       fres=max(fres,lake?.58:river?.42:.38);break;
      }
      r*=1.76;
     }
    }
    sc=mix(sc,fogColorAt(ref),(.56*rain+.72*snow)*clamp(.42+ref.y,.18,1.))*(1.-.22*rain);
    sc+=flash*.18;
    // HDR GGX Sun Glitter path (triggers natural Bloom shimmer!)
    vec3 H=normalize(sun-ray);
    float wRough=clamp(rough*2.4+.045,.045,.28);
    float wSpec=D_GGX(max(dot(n,H),0.),wRough*wRough*wRough*wRough)*max(dot(n,sun),0.)*light*.22;
    float crest=clamp((p2.b-.588)*3.4,0.,1.)*(.36+.64*clamp(.45+warp*.012,0.,1.));
    float wv=(p1.b*255.-128.)*.036;
    float beach=max(0.,edge-14.5+warp*.086+wv*1.2);
    float phase=beach*(sea?.064:.115)+tm*(sea?.26:river?.42:.19);
    float front=clamp(1.-abs(fract(phase)-.5)*8.,0.,1.);
    float breakers=clamp(1.-beach/(sea?53.:river?26.:15.),0.,1.)*clamp(1.-d/2860.,0.,1.);
    float foam=breakers*(front*front+crest)*(.45+.55*clamp(.46+wv,0.,1.))*(sea?.58:river?.29:lake?.08:.18)+crest*crest*(sea?.16:river?.04:.01);
    float deep=clamp(basin*.9+.1+warp*.0014,0.,1.);
    float shallow=clamp(1.-beach/(sea?46.:river?29.:37.),0.,1.);
    vec3 deepCol=sea?vec3(.004,.042,.088):river?vec3(.008,.092,.092):lake?vec3(.005,.052,.095):vec3(.006,.056,.075);
    vec3 shalCol=vec3(.026,.195,.175);
    vec3 bed=mix(shalCol,deepCol,deep)+shallow*vec3(.048,.012,-.008);
    // Glacier turquoise subsurface scatter inside waves facing away from sun
    float jadeSSS=pow(max(dot(ray,sun),0.),3.5)*(1.-ndv)*(shallow*.7+crest*.8)*light;
    bed+=jadeSSS*vec3(.06,.24,.22);
    float strand=clamp(1.+bank*.73,0.,1.),froth=clamp(1.+bank*3.5,0.,1.);
    foam+=froth*clamp(.22+wv*.68,0.,1.)*.29;
    vec3 sunCol=mix(vec3(1.6,1.35,1.02),vec3(2.2,.82,.36),dusk);
    vec3 waterCol=mix(bed*(.34+.82*light),sc,fres)+sunCol*wSpec+vec3(foam)*(.45+.75*light);
    if(localRiver)waterCol*=.56+.44*districtShade(world,vec3(0.,1.,0.));
    waterCol+=evalDynWaterSpec(world,n,ray);
    waterCol=mix(waterCol,vec3(.095,.102,.068)*(.45+.65*light)*(.9+.14*wv),strand*.78);
    c=applyAtmo(waterCol,ray,d,world.y);
   }else{
    // Triplanar normal-mapped PBR terrain with wet rock specular & alpine snow SSS
    vec2 n0=(terrain.rg*255.-127.)/126.;
    float ny=sqrt(max(0.,1.-dot(n0,n0)));
    vec3 N=normalize(vec3(n0.x,ny,n0.y));
    float cliff=clamp((.82-ny)*5.,0.,1.);
    float h=world.y;
    vec2 xy=vec2(mix(q.x,.93*q.y+.127*h,min(1.,abs(n0.x))),q.y*ny+h*(1.5-ny));
    vec2 uv=vec2(2.8*xy.x+.16*xy.y,3.3*xy.y-.41*xy.x)/1024.;
    vec2 grainUV=vec2(xy.x,xy.y+xy.x*.153)/1024.;
    vec2 micro=grainUV*16.;
    float coast=region==0?clamp((12.-h+tidal*2.)*.185,0.,1.):clamp((6.8-h+tidal*1.2)*.35,0.,1.);
    bool wall=ny<.83||h>1400.,turf=(albedo.g>albedo.r*1.06||cover>.44)&&coast<=0.;
    bool urban=region>0&&cover<.22&&ny>.93&&coast<=0.;
    if(urban)turf=false;
    float moss=clamp((bank-.62)*.52,0.,1.)*clamp(1.28*cover+tidal-.092,0.,1.);
    if(coast>0.)albedo=mix(albedo,toLin(vec3(.45,.41,.33)-moss*vec3(.12,.04,.14)),coast)*(1.-vec3(.32,.26,.18)*clamp((2.45-bank)*.46,0.,1.));
    float rock=max(cliff,clamp((h-1130.)*.0026,0.,1.))*(1.-clamp((albedo.r-.38)*2.5,0.,1.));
    vec2 strike=vec2(.87*q.x+.51*q.y-.27*h,h+.23*q.y-.16*q.x);
    vec3 seam=texture(stone,strike*vec2(1.21,1.55)/1024.).rgb;
    // Perturb terrain normal with real stone strata normal map
    vec2 rn=(seam.rg*2.-1.)*.52*rock*clamp(1.-d*.00008,0.,1.);
    N=normalize(N+vec3(rn.x*.87,rn.y*.72,rn.x*.51));
    float direct=max(0.,dot(N,sun));
    float vein=(seam.b-.47)*.45*rock;
    if(rock>0.)albedo=max(albedo*(vec3(.97,1.,1.01)+vein*vec3(1.,.94,.90)),vec3(.004));
    vec3 aTex=toLin(wall?texture(cliffs,uv).rgb:turf?texture(leaves,uv).rgb:texture(earth,uv).rgb);
    vec3 bTex=toLin(wall?texture(cliffs,micro).rgb:turf?texture(leaves,micro).rgb:texture(earth,micro).rgb);
    if(d<180.){
     vec2 fine=grainUV*91.;
     vec3 small=toLin(wall?texture(cliffs,fine).rgb:turf?texture(leaves,fine).rgb:texture(earth,fine).rgb);
     bTex=mix(bTex,small,clamp((180.-d)/135.,0.,1.));
    }
    float avg=wall?.125:turf?.185:.125;
    float texL=dot(aTex,vec3(.3,.59,.11))+dot(bTex,vec3(.3,.59,.11))-avg*2.;
    // Blend photographic RGB texture variation into macro terrain albedo up close
    float closeBlend=clamp(1.-d/3800.,0.,1.)*(urban?.14:wall?.46:turf?.34:.40);
    albedo=mix(albedo,mix(aTex,bTex,.45)*(albedo/max(vec3(avg),vec3(.08))),closeBlend*.48);
    float firn=region==0?clamp((h-1350.)/360.,0.,1.)*clamp((ny-.44)*3.2+texL*2.2,0.,1.)*clamp((.62-albedo.r)/.38,0.,1.):0.;
    vec3 snowBase=vec3(.78,.85,.94);
    albedo=mix(albedo,snowBase,firn*.72);
    float detail=urban?clamp(1.+texL*.75*clamp(1.-d*.00009,0.,1.),.82,1.18):clamp(1.+texL*1.8*(.85+cliff*.28)*clamp(1.-d*.00009,0.,1.),.48,1.55);
    float ao=(.72-((1.-ny)*.36+cover*.08)*.42)*(1.-storm*.18);
    vec3 skyAmb=mix(vec3(.28,.40,.62),vec3(.36,.28,.29),dusk*.65)*ao;
    vec3 sunCol=mix(vec3(1.52,1.38,1.12),vec3(2.05,.82,.36),dusk)*light;
    if(region==4){
     // Stone paving and the inner-city axis follow the local street rotation.
     vec2 u=q-vec2(25757.,28141.);
     vec2 p=vec2(u.x-.041*u.y,u.y+.041*u.x);
     bool square=p.y>146.&&p.y<829.&&abs(p.x)<162.;
     bool walk=p.y<97.&&p.y> -520.&&abs(p.x)<50.;
     bool courts=p.y< -590.&&p.y> -1475.&&abs(p.x)<93.;
     if(square||walk||courts){
      vec2 grid=abs(fract(p/6.)-.5);
      float line=smoothstep(.46,.5,max(grid.x,grid.y))*(1.-smoothstep(320.,1300.,d));
      vec3 paving=courts?vec3(.56,.51,.44):vec3(.72,.68,.61);
      albedo=mix(albedo,toLin(paving)*(.97-line*.23),.84);
     }
     if(abs(p.x)<220.&&abs(p.y-60.)<9.)albedo=toLin(vec3(.11,.31,.32));
    }
    // Local GIS mask: pavement class, street canopy and building height.
    vec2 atlas=(q-(region==4?vec2(19456.,17920.):region==2?vec2(12288.,22272.):vec2(25344.,28416.)))/(region==4?vec2(15360.):vec2(8192.,4096.));
    if(cityDetail==1&&all(greaterThanEqual(atlas,vec2(0.)))&&all(lessThan(atlas,vec2(1.)))){
     vec3 layers=texture(cityGrid,atlas).rgb;
     float fade=smoothstep(0.,.009,min(min(atlas.x,atlas.y),min(1.-atlas.x,1.-atlas.y)));
     vec3 pavement=mix(vec3(.52,.51,.49),vec3(.245,.26,.283),smoothstep(.48,.76,layers.r));
     albedo=mix(albedo,toLin(pavement),fade*.84*smoothstep(.08,.31,layers.r));
     albedo=mix(albedo,toLin(vec3(.19,.31,.195)),fade*.88*layers.g);
     if(region==4&&layers.g>.56){
      float ripple=texture(wave,q/120.+tm*vec2(.018,-.009)).r;
      vec3 pond=mix(vec3(.09,.27,.28),vec3(.36,.51,.54),.55*ripple+.38*(1.-abs(ray.y)));
      albedo=mix(albedo,toLin(pond),fade*smoothstep(.56,.89,layers.g));
     }
     vec2 stepUV=sun.xz/(region==4?vec2(15360.):vec2(8192.,4096.));
     float occ=0.;
     for(int j=0;j<7;j++){
      float m=3.5*exp2(float(j)*.84);
      float roof=textureLod(cityGrid,atlas+stepUV*m,float(j)*.38).b*127.5;
      occ=max(occ,smoothstep(.1,2.+m*.14,roof-m*max(.12,sun.y)));
     }
     float occlusion=1.-districtShade(world,vec3(0.,1.,0.));
     if(districtReady==1){
      vec3 ls=(world-anchor)*districtFrame;
      occ*=mix(.10,1.,smoothstep(.76,1.,max(abs(ls.x)/1050.,abs(ls.y)/780.)));
     }
     sunCol*=1.-max(occlusion,.68*fade*occ);
     skyAmb*=1.-.18*fade*occ;
    }
    if(region==4){
     vec2 v=q-vec2(25715.,27100.);
     vec2 palace=vec2(v.x-.041*v.y,v.y+.041*v.x);
     vec2 border=abs(palace)-vec2(354.,475.);
     float moat=max(border.x,border.y);
     bool crossing=abs(palace.x)<18.||abs(palace.y)<15.;
     if(moat>18.&&moat<72.&&!crossing){
      float ripple=texture(wave,q/105.+tm*vec2(.008,-.006)).r;
      float shade=smoothstep(18.,27.,moat)*(1.-smoothstep(62.,72.,moat));
      albedo=toLin(mix(vec3(.15,.22,.20),vec3(.36,.45,.41),shade*(.54+.21*ripple+.22*(1.-abs(ray.y)))));
     }
     bool plaza=abs(palace.x)<94.&&palace.y> -109.&&palace.y<465.;
     bool causeway=abs(palace.x)<7.&&palace.y> -110.&&palace.y<466.;
     if(plaza){
      vec2 seams=abs(fract(palace/vec2(1.14,.63))-.5);
      float joint=smoothstep(.458,.495,max(seams.x,seams.y))*(1.-smoothstep(70.,380.,d));
      float patina=texture(earth,q*.024).r-.45;
      albedo=toLin(causeway?vec3(.76,.71,.64):vec3(.64,.543,.48))*(1.+.29*patina-.27*joint);
     }
    }
    if(region==3){
     // West gate junction and the planted floodplain below the two principal bridges.
     vec2 ximen=mat2(.969,-.247,.247,.969)*(q-vec2(26160.,30395.));
     if(abs(ximen.y)<65.&&abs(ximen.x)<90.){
      bool stripeX=abs(abs(ximen.x)-30.)<3.8&&abs(ximen.y)<14.;
      bool stripeZ=abs(abs(ximen.y)-17.)<3.8&&abs(ximen.x)<26.;
      float paint=1.-smoothstep(.24,.31,abs(fract((stripeX?ximen.y:ximen.x)*.75)-.5));
      if(stripeX||stripeZ)albedo=mix(albedo,vec3(.66),paint*(1.-smoothstep(230.,680.,d)));
     }
     if((abs(q.x-21000.)<570.&&abs(q.y-21200.)<850.||abs(q.x-30100.)<1150.&&abs(q.y-26600.)<219.)&&world.y<23.){
      float fleck=texture(earth,q*.042).g;
      vec3 green=mix(vec3(.25,.334,.193),vec3(.32,.454,.238),fleck);
      albedo=mix(albedo,toLin(green),.88*(1.-smoothstep(16.,23.,world.y)));
     }
     if(q.x>30950.&&q.x<32550.&&q.y>30100.&&q.y<31680.){
      vec3 masks=texture(cityGrid,atlas).rgb;
      vec2 course=abs(fract(q/3.6)-.5);
      float seam=smoothstep(.445,.5,max(course.x,course.y))*(1.-smoothstep(220.,680.,d));
      vec3 paving=toLin(vec3(.45,.454,.44))*(1.-.21*seam+.24*texL);
      albedo=mix(albedo,paving,.81*(1.-smoothstep(.02,.14,max(masks.r,masks.g))));
     }
     if(any(lessThan(atlas,vec2(0.)))||any(greaterThanEqual(atlas,vec2(1.))))
      sunCol*=districtShade(world,vec3(0.,1.,0.));
     // Align the garden parterres with the ceremonial axis rather than the street grid.
     vec2 rel=q-vec2(27125.,31026.);
     vec2 sq=mat2(.88091,-.47325,.47325,.88091)*rel;
     float ax=abs(sq.y);
     if(sq.x> -12.&&sq.x<546.&&ax<134.){
      bool grass=(ax>64.||sq.x>208.&&ax>19.)&&abs(sq.x-121.)>12.&&abs(sq.x-466.)>10.;
      if((sq.x>62.&&sq.x<189.&&ax<127.)||(sq.x>396.&&sq.x<525.&&ax<63.))grass=false;
      vec2 seam=abs(fract(sq/vec2(3.3,3.3))-.5);
      float mortar=smoothstep(.45,.49,max(seam.x,seam.y))*(1.-smoothstep(150.,525.,d));
      vec3 path=mix(vec3(.56,.54,.49),vec3(.74,.72,.68),float(ax<9.||abs(ax-58.)<3.));
      float knot=length(vec2((sq.x-302.)/82.,(ax-49.)/19.));
      vec3 lawn=mix(vec3(.285,.416,.19),vec3(.117,.242,.11),1.-smoothstep(.03,.13,abs(knot-.80)));
      albedo=toLin(grass?lawn:path*(1.-.16*mortar))*(.91+.2*texture(earth,q*.022).r);
      detail=mix(detail,1.,.72);
     }
     vec2 dome=q-vec2(31341.,30394.);
     vec2 apron=mat2(.989,-.149,.149,.989)*dome;
     if(length(apron/vec2(149.,116.))<1.)albedo=toLin(vec3(.48,.49,.48))*(.91+.22*texL);
     vec2 hills=q-vec2(27979.,26380.);
     vec2 hotel=mat2(.976,-.218,.218,.976)*hills;
     vec2 museum=q-vec2(30250.,23778.);
     vec2 shrine=q-vec2(28688.,26382.);
     if(abs(hotel.x)<68.&&abs(hotel.y-24.)<66.||abs(museum.x)<95.&&abs(museum.y-37.)<77.||abs(shrine.x-6.)<63.&&abs(shrine.y-70.)<92.){
      float line=min(abs(hotel.x),min(abs(museum.x+5.),abs(shrine.x-6.)));
      vec3 land=line<14.||abs(hotel.y-47.)<8.?vec3(.62,.59,.53):vec3(.245,.36,.19);
      albedo=toLin(land)*(.86+.26*texture(earth,q*.032).g);
     }
    }
    // Alpine snow subsurface cool blue shadow bounce
    float snowMask=region==0?clamp(max(firn,smoothstep(.42,.74,albedo.r)*smoothstep(.35,.7,ny)),0.,1.):0.;
    skyAmb+=snowMask*vec3(.06,.11,.20)*(1.-direct);
    vec3 lit=albedo*detail*(skyAmb+sunCol*(direct*.96+.08));
    // Wet cliff / shoreline rock PBR specular glint
    float wetRock=clamp(rain*.95+clamp((5.5-bank)/4.5,0.,1.),0.,1.)*(wall||coast>0.?1.:.28);
    if(wetRock>.02||snowMask>.25){
     vec3 H=normalize(sun-ray);
     float ndv=max(dot(N,-ray),.01);
     float rRough=mix(.82,.18,wetRock);
     if(snowMask>.25)rRough=mix(rRough,.34,snowMask*.6);
     float a2=rRough*rRough*rRough*rRough;
     float spec=D_GGX(max(dot(N,H),0.),a2)*direct*.14*(wetRock*.85+snowMask*.35);
     float rFres=pow(1.-ndv,4.5)*wetRock*.28;
     lit+=mix(vec3(1.2),sunCol,clamp(light,0.,1.))*spec+fetchSky(reflect(ray,N))*rFres;
    }
    if(snow>0.){
     float mass=clamp((ny-.58)*2.9+texL*1.6+clamp(h/1600.,0.,1.)*.46-cover*.44-(1.-snow)*1.02,0.,1.);
     vec3 drift=vec3(.76,.85,.96)*(.32+.22*ny+light*direct*.85+texL*.3);
     lit=mix(lit,drift,mass*min(1.,snow*1.04));
    }
    vec2 rootUV=(q*.5-floor(eye.xz*.5)+256.5)/512.;
    if(min(rootUV.x,rootUV.y)>.001&&max(rootUV.x,rootUV.y)<.999)
     lit*=1.-vec3(1.,.94,.80)*textureLod(understory,rootUV,0.).r;
    lit*=1.-rain*.16;
    lit+=flash*.12*ny+albedo*evalDynDiffuse(world,N)*1.15;
    for(int i=0;i<8;i++){
     float cr=craters[i].z;
     if(cr<=.5)continue;
     vec2 cd=q-craters[i].xy;
     float r2=dot(cd,cd);
     if(r2>cr*cr*2.56)continue;
     float distC=sqrt(r2)/cr;
     float cAge=max(0.,craters[i].w);
     float jitter=(textureLod(earth,q*.035,0.).g-.5)*.28;
     float nd=distC+jitter;
     float fadeIn=clamp(cAge*3.5,0.,1.);
     float fadeOut=clamp((36.-cAge)/6.,0.,1.);
     float scorch=(1.-smoothstep(.25,1.22,nd))*fadeIn*fadeOut;
     float innerCore=1.-smoothstep(0.,.52,nd);
     lit=mix(lit,vec3(.018,.014,.011)*(.45+.55*light),scorch*.88);
     float heat=exp(-cAge*.38)*fadeIn;
     float ring=exp(-pow((nd-.62)/.16,2.));
     float coalMask=smoothstep(.45,.75,textureLod(earth,q*.09,0.).r);
     lit+=vec3(2.4,.52,.06)*(ring*.65+innerCore*coalMask*.85)*heat;
    }
    c=applyAtmo(lit,ray,d,world.y);
   }
  }else{
   // kind == 2: Cook-Torrance GGX Aircraft PBR + Cotangent Normal Map + Transparent Iridescent Canopy Glass
   bool isGlass=surface.w>2.;
   // Discard back-facing curved bubble canopy shell so 3D cockpit interior & pilot show cleanly through!
   if(isGlass&&variant!=1&&variant!=3&&surface.w>2.2&&dot(norm,ray)>0.)discard;

   vec2 uv=clamp(st,vec2(.001),vec2(.999));
   bool panel=st.x< -1.274 && surface.r>=0.;
   vec2 contUV=panel?vec2(-st.x,st.y):st;
   if(panel)uv=(vec2(1472.5)+mod(vec2(-st.x*2048.-4095.5,st.y*2048.-.5),512.))/2048.;
   vec4 coat=textureLod(paint,uv,.32);
   vec3 coatLin=toLin(coat.rgb);
   float gloss=(panel||surface.r<0.)?textureLod(finishMap,uv,.42).r:.5;
   float oxide=0.,camo=0.;
   if(panel){
    vec2 bodyUV=vec2(-st.x*2048.-4095.5,st.y*2048.-.5);
    vec2 wide=(clamp(vec2(1728.)+bodyUV*vec2(.202,.156),1473.,1982.)+.5)/2048.;
    vec2 pattern=textureLod(paint,wide,0.).gb*255.;
    oxide=(pattern.y-128.)/128.;
    gloss=clamp(gloss+.25*oxide,0.,1.);
    if(variant==5&&distance(surface.rgb*255.,vec3(137.,170.,190.))<.8)
     camo=clamp((pattern.x-155.)*.14,0.,1.)-clamp((107.-pattern.x)*.19,0.,1.);
   }
   vec3 N=normalize(norm);
   if((panel||surface.r<0.)&&!isGlass){
    float bump=panel?.48:.68;
    N=perturbNormal(N,delta,contUV,uv,bump);
   }
   if(dot(N,ray)>0.)N=-N;
   float nv=clamp(-dot(N,ray),0.001,1.);
   float nl=max(0.,dot(N,sun));
   vec3 rel=delta-centre;
   float shadowVis=1.;
   if(nl>0.){
    shadowVis=useGpuShadow!=0?visibilityGPU(rel,nl):visibilityLegacy(rel,nl);
   }
   bool taipei=buildingPass==1&&region==3;
   bool cityFinish=buildingPass==1&&(region==4||region==3);
   float exposure=districtShade(eye+delta,N);
   float lit=nl>0.?strength*shadowVis*exposure:0.;

   // Base albedo in linear space
   vec3 baseCol=surface.r<0.?coatLin:toLin(surface.rgb);
   if(panel){
    float panelShade=1.+.38*(coat.r-.663)+oxide*.07;
    baseCol*=max(.38,panelShade);
    baseCol=max(baseCol-camo*vec3(.07,.06,.04),vec3(.004));
    // Anisotropic heat-blued titanium iridescence on exhaust nozzle petals!
    if(surface.w>1.05&&surface.w<1.42){
     float heatT=clamp(.5+.5*oxide+(1.-nv)*.38,0.,1.);
     vec3 straw=vec3(.88,.68,.42),cobalt=vec3(.28,.44,.86),violet=vec3(.52,.32,.68);
     vec3 bluing=mix(straw,mix(cobalt,violet,heatT),smoothstep(.22,.82,heatT));
     baseCol=mix(baseCol,baseCol*bluing*1.45,.58);
    }
   }

   // Environment sky + ground reflection lookup
   vec3 refl=reflect(ray,N);
   vec3 groundEnv=vec3(.028,.038,.044);
   if(refl.y<.08){
    vec3 aircraft=eye+centre;
    vec2 uvR=clamp((aircraft.xz+refl.xz*max(120.,aircraft.y)/max(.16,-refl.y))/55705.,.001,.999);
    groundEnv=toLin(textureLod(alps,uvR,1.).rgb)*vec3(.65,.72,.78)+vec3(.008,.012,.020);
   }
   vec3 envCol=mix(groundEnv,fetchSky(refl),clamp(refl.y*5.+.56,0.,1.));
   envCol=mix(envCol,fogColorAt(refl),(.45*rain+.68*snow)*clamp(.65+refl.y,.18,1.));
   envCol+=flash*.28;

   vec3 sunCol=mix(vec3(1.85,1.66,1.34),vec3(2.35,.92,.40),dusk);
   vec3 skyAmb=mix(vec3(.28,.37,.54),vec3(.34,.25,.26),dusk*.6)*(1.-storm*.35)+snow*.12+flash*.22;

   if(isGlass){
    // Transparent iridescent canopy glass over 3D cockpit interior & pilot!
    float fres=pow(1.-nv,4.2);
    vec3 H=normalize(sun-ray);
    float g1=pow(max(dot(N,H),0.),260.);
    float g2=pow(max(dot(N,H),0.),32.);
    // Gold-iridium stealth coating on F-16V / F-35A, cool sapphire-blue on Flankers/IDF/AH-64/C-130
    vec3 coatTint=variant==2?vec3(1.26,.88,.34):variant==0?vec3(1.16,.95,.58):vec3(.64,.90,1.16);
    vec3 interiorTint=variant==2?vec3(.032,.024,.012):variant==0?vec3(.026,.022,.014):vec3(.010,.022,.032);
    vec3 glassSpec=sunCol*(g1*3.4+g2*.28)*lit*(variant==1||variant==3?.52:1.);
    vec3 glassRefl=envCol*coatTint*(.22+.92*fres)*(1.-storm*.36);
    c=interiorTint+glassRefl+glassSpec+vec3(.03,.06,.09)*fres+evalDynWaterSpec(eye+delta,N,ray)*.35;
    float baseOp=(variant==1||variant==3)?.24:variant==2?.26:.20;
    outAlpha=clamp(baseOp+.70*fres+min(.58,g1*1.4+g2*.22),baseOp,.94);
   }else if(surface.w>=0.){
    // Cook-Torrance GGX PBR material parameters
    float metal=clamp((surface.w-.30)*1.38,0.,1.);
    if(surface.w>.95)metal=clamp(.78+(surface.w-.95)*.8,0.,1.);
    float finish=variant==1?.28:variant==2?.48:variant==3?.76:variant==4?.90:variant==5?.78:variant==6?.70:.75;
    float wear=(panel||surface.r<0.)?clamp(abs(coat.a-.5)*1.4,0.,.48):0.;
    float polish=(surface.w>=.88?1.08:finish*(1.-wear*.52))*(.58+.72*gloss);
    float rainFilm=rain*clamp(.42+.45*N.y+.24*gloss,0.,1.);
    float rough=clamp(.58-.36*polish-.20*rainFilm,.11,.80);
    // Procedural PBR architectural curtain-wall / masonry window facade shader (Shanghai 3D skyline)
    bool glassWall=abs(surface.w-.737)<.002;
    bool stoneBund=region==2&&abs(surface.w-.447)<.002;
    bool masonryWall=abs(surface.w-.437)<.002||stoneBund;
    vec3 archEmit=vec3(0.);
    if((glassWall||masonryWall)&&abs(N.y)<.45){
     vec3 wp=eye+delta;
     float wx=dot(wp.xz,normalize(vec2(N.z,-N.x)));
     vec2 cellSz=glassWall?vec2(3.6,3.9):vec2(3.8,3.4);
     if(stoneBund)cellSz=vec2(3.25,4.25);
     // On detailed footprint meshes each wall carries its own integer bay and
     // storey coordinates. Short edges and hand-built sites keep world-space UVs.
     bool bays=cityFinish&&st.x>=2.&&st.x<2.5;
     vec2 gUV=bays?st*2048.-vec2(4096.5,.5):vec2(wx,wp.y)/cellSz;
     vec2 cell=floor(gUV),fUV=fract(gUV);
     vec2 pad=glassWall?vec2(.08,.11):vec2(.22,.24);
     vec2 wM=smoothstep(pad,pad+.05,fUV)*(1.-smoothstep(1.-pad-.05,1.-pad,fUV));
     float pane=wM.x*wM.y;
     if(stoneBund){
      vec2 aa=max(fwidth(gUV),vec2(.002));
      float nearV=1.-smoothstep(.24,.72,max(aa.x,aa.y));
      float course=1.-smoothstep(.024,.024+aa.y,min(fUV.y,1.-fUV.y));
      float pier=1.-smoothstep(.08,.08+aa.x,min(fUV.x,1.-fUV.x));
      baseCol*=1.+nearV*(.14*pier-.25*course);
      pane*=1.-nearV*smoothstep(.245,.245+aa.x,length(vec2(fUV.x-.5,max(0.,fUV.y-.57))));
     }
     if(bays){
      vec2 aa=max(fwidth(gUV),vec2(.003));
      float detail=1.-smoothstep(.19,.66,max(aa.x,aa.y));
      float band=1.-smoothstep(.045,.045+aa.y,min(fUV.y,1.-fUV.y));
      float frame=1.-smoothstep(.026,.026+aa.x,abs(fUV.x-.5));
      float sill=1.-smoothstep(.04,.04+aa.y,abs(fUV.y-pad.y));
      if(glassWall){
       baseCol*=1.+detail*(.21*frame-.33*band);
       pane*=1.-.59*detail*frame;
      }else{
       float bay=mod(cell.x,4.);
       float stair=1.-step(.5,bay);
       float ledge=1.-smoothstep(.018,.018+aa.y,abs(fUV.y-.82));
       float shadow=smoothstep(.62,.82,fUV.y)*(1.-step(.82,fUV.y));
       baseCol*=1.+detail*(.22*sill+.16*ledge-.23*shadow-.18*stair-.14*band);
       pane*=1.-detail*max(frame*.76,stair*step(.14,abs(fUV.x-.5)));
       if(cell.y<0.)pane=0.;
      }
     }
     float winFade=clamp(1.-d/6800.,0.,1.)*(1.-smoothstep(.35,1.55,max(fwidth(gUV.x),fwidth(gUV.y))));
     pane=mix(glassWall?.68:.35,pane,winFade);
     float room=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);
     if(cityFinish){
      // Keep adjacent rooms on shared circuits and filter subpixel flicker.
      vec2 group=floor(cell/vec2(glassWall?4.:2.,1.));
      float wing=fract(sin(dot(group,vec2(19.73,71.87)))*4152.31);
      room=mix(room,wing,.64);
      if(taipei&&!glassWall){
       float mask=1.-smoothstep(.22,.8,fwidth(gUV.y));
       float rail=1.-smoothstep(.022,.058+fwidth(gUV.y),abs(fUV.y-.24));
       float lip=1.-smoothstep(.035,.082+fwidth(gUV.y),abs(fUV.y-.91));
       baseCol*=1.+mask*(.26*rail+.18*lip-.29*smoothstep(.63,.85,fUV.y));
       if(bays&&gUV.y<.91)baseCol*=.59;
      }
      room=mix(.44,room,1.-smoothstep(.44,1.4,max(fwidth(gUV.x),fwidth(gUV.y))));
     }
     float band=fract(cell.y*.13);
     float mech=glassWall?smoothstep(.90,.96,band):0.;
     pane*=1.-mech;
     if(glassWall){
      baseCol=mix(baseCol*.52,baseCol*(.78+.22*room),pane);
      metal=mix(.42,.82,pane);
      rough=mix(.54,.14,pane);
      if(region==4){
       vec2 pos=wp.xz-vec2(31620.,27674.);
       float banding=1.-smoothstep(.023,.023+fwidth(gUV.y),abs(fUV.y-.04));
       float spandrel=1.-smoothstep(.025,.025+fwidth(gUV.x),abs(fUV.x-.5));
       float fin=clamp(banding*.45+spandrel*.55,0.,1.)*winFade;
       bool zun=max(abs(pos.x),abs(pos.y))<42.;
       baseCol*=zun?vec3(1.48,1.38,1.27):vec3(1.17,1.12,1.08);
       baseCol=mix(baseCol,vec3(.58,.63,.67),fin*(zun?.9:.52));
       metal*=.82;
       archEmit=vec3(.013,.023,.032)*(.5+pane)*strength;
      }
      float litWin=smoothstep(.60,.94,room)*pane;
      vec3 winCol=mix(vec3(1.12,.82,.46),vec3(.78,.88,1.08),step(.64,fract(room*7.13)));
      archEmit+=winCol*litWin*(.05+dusk*.78+storm*.30)*winFade;
     }else{
      baseCol=mix(baseCol,baseCol*vec3(.30,.36,.44),pane*.78);
      metal=mix(.06,.68,pane);
      rough=mix(.78,.22,pane);
      float litWin=smoothstep(.66,.95,room)*pane;
      archEmit=vec3(1.15,.78,.38)*litWin*(.03+dusk*.72+storm*.26)*winFade;
     }
    }
    if(cityFinish){
     vec3 p=eye+delta;
     // Light falloff near the street and on the shaded sides of courtyards.
     vec2 mapUV=taipei?(p.xz-vec2(25344.,28416.))/vec2(8192.,4096.):(p.xz-vec2(19456.,17920.))/15360.;
     float h=p.y-heightMetres(clamp(ivec2(p.xz/27.2+.5),ivec2(0),ivec2(2047)));
     float cavity=0.;
     if(all(greaterThan(mapUV,vec2(0.)))&&all(lessThan(mapUV,vec2(1.)))){
      float skyline=textureLod(cityGrid,mapUV+N.xz*.0008,2.6).b*127.5;
      cavity=smoothstep(0.,32.,skyline-h);
     }
     skyAmb*=vec3(.94,.97,1.04)*(.74+.26*smoothstep(0.,14.,h))*(1.-.32*cavity)*(.80+.20*exposure);
     float grain=texture(earth,p.xz*.048+p.y*.017).r-.46;
     if(taipei&&abs(surface.w-.38)<.00045&&N.y<.22){
      // Fine masonry courses on plinths, smooth paint on trim.
      vec2 blockUV=vec2(dot(p.xz,vec2(N.z,-N.x))*.55,p.y*1.41);
      blockUV.x+=floor(blockUV.y)*.5;
      vec2 unit=abs(fract(blockUV)-.5);
      float mortar=smoothstep(.45,.493,max(unit.x,unit.y))*(1.-smoothstep(.31,.8,fwidth(blockUV.y)));
      baseCol*=1.-.14*mortar;
     }
     if(taipei&&abs(surface.w-.358)<.00045){
      // Brushed silver standing seams on the outer envelope of the dome.
      vec2 v=p.xz-vec2(31341.,30394.);
      vec2 uv=mat2(.989,-.149,.149,.989)*v;
      uv.x+=h*.092;
      vec2 ell=uv/vec2(134.,98.);
      float a=atan(ell.y,ell.x)*89.12677;
      float u=length(ell)*78.-h*.19;
      float rib=(1.-smoothstep(.025,.08+fwidth(a),abs(fract(a)-.5)))*(1.-smoothstep(.27,.98,fwidth(a)));
      float seam=(1.-smoothstep(.016,.05+fwidth(u),abs(fract(u)-.5)))*(1.-smoothstep(.2,.72,fwidth(u)));
      baseCol*=vec3(.82,.87,.93)*(.98-.30*rib-.12*seam+.06*grain);
      metal=.46;rough=.466+.08*rib;
      envCol=mix(envCol,vec3(.36,.49,.61),.6);
     }else if(abs(surface.w-.353)<.00045&&st.x>=2.){
      vec2 uv=st*2048.-vec2(4096.5,.5);
      float a=fract(uv.x),b=uv.y;
      float fade=1.-smoothstep(.2,.75,fwidth(uv.x));
      float pillar=1.-smoothstep(.036,.085,abs(a-.5));
      float screen=smoothstep(.05,.102,a)*(1.-smoothstep(.89,.954,a))*smoothstep(.13,.18,b)*(1.-smoothstep(.73,.78,b));
      float lattice=step(.83,fract(a*7.))*(1.-smoothstep(.06,.18,fwidth(uv.x)));
      baseCol=mix(baseCol,vec3(.067,.032,.021)+.038*lattice,screen*fade*.92);
      baseCol=mix(baseCol,vec3(.43,.044,.023),fade*pillar);
      if(b>.79)baseCol=mix(vec3(.018,.064,.055),vec3(.29,.135,.037),.41*step(.68,fract(uv.x*3.)));
      if(b<.115)baseCol=vec3(.33,.272,.214);
      rough=.62;metal=.025;
     }else if(abs(surface.w-.354)<.00045){
      vec2 brickUV=vec2(dot(p.xz,vec2(N.z,-N.x))/.55,p.y/.24);
      brickUV.x+=floor(brickUV.y)*.5;
      vec2 joint=abs(fract(brickUV)-.5);
      baseCol*=.94+.26*grain+.28*step(.46,max(joint.x,joint.y))*(1.-smoothstep(.23,.8,fwidth(brickUV.y)));
      rough=.8;metal=.01;
     }else if(abs(surface.w-.356)<.00045){
      baseCol*=.72+texture(wave,p.xz*.013+tm*.009).r*.56;
      envCol=mix(envCol,vec3(.105,.205,.21),.66);
      rough=.26;metal=.22;
     }else if(glassWall){
      // Cold zenith, warm horizon, darker reflected street canyon.
      float horizon=smoothstep(-.28,.52,refl.y+.13*smoothstep(12.,180.,h));
      vec3 skyline=mix(vec3(.048,.073,.099),vec3(.52,.66,.81),horizon);
      skyline=mix(skyline,vec3(.72,.33,.18),dusk*.52*pow(max(0.,dot(refl,sun)),4.));
      envCol=mix(envCol,skyline,.55)*(.56+.44*exposure)*(1.-.37*cavity);
      vec2 face=normalize(vec2(N.z,-N.x)+vec2(.0001));
      float ribbon=dot(p.xz,face);
      float facet=dot(N,normalize(vec3(.48,.13,-.73)));
      float stripe=sin(ribbon*.097+N.z*6.)*.5+.5;
      float clouds=textureLod(sky,vec2(.5+atan(refl.x,refl.z)*.15915,.36-refl.y*.26),3.).g;
      float skyLine=smoothstep(24.,135.,h+refl.y*108.);
      float silver=pow(max(0.,dot(refl,sun)),14.);
      envCol*=mix(vec3(.34,.42,.49),vec3(.87,1.,1.15),skyLine)*(.55+.41*clouds+.23*stripe);
      envCol+=vec3(1.,.82,.58)*silver*(.52+.56*stripe)*exposure;
      baseCol*=vec3(.72,.87,.94)*(.78+.22*facet+.13*stripe);
      // Vertical bays reflect different levels of the surrounding skyline.
      float bayReflection=.5+.5*sin(floor(ribbon*.39)*2.711+N.z*3.);
      envCol*=.76+.19*skyLine+.19*mix(.5,bayReflection,1.-smoothstep(1.,4.,fwidth(ribbon)));
      if(abs(N.y)<.05&&h>28.)baseCol*=.92+.08*cos(h*1.43);

      float fw=max(fwidth(ribbon),.005);
      float mullion=(1.-smoothstep(.025,.055+fw,abs(fract(ribbon*.62)-.5)))*(1.-smoothstep(.34,2.,fw));
      baseCol=mix(baseCol,vec3(.47,.53,.56),.42*mullion);
      rough=clamp(rough+.12*mullion,.16,.68);
      if(taipei&&max(abs(p.x-31870.),abs(p.z-31357.))<36.){
       float row=fract((h-114.)/5.1875);
       float band=(1.-smoothstep(.034,.077+fwidth(h)*.1,abs(row-.1)))*(1.-smoothstep(.8,5.,fwidth(h)));
       baseCol=mix(baseCol,vec3(.041,.263,.231),.53);
       baseCol*=1.-.32*band;
       envCol*=vec3(.67,1.12,1.08);
       rough=.22;metal=.48;
       archEmit+=vec3(.063,.38,.33)*dusk*(.19+.75*band);
      }
      if(!taipei&&length(p.xz-vec2(31620.,27674.))<47.){
       float crown=smoothstep(455.,520.,h);
       float edge=pow(abs(N.x*N.z)*2.,3.);
       float seam=abs(fract(h/104.)-.5);
       archEmit+=dusk*vec3(1.,.79,.57)*(.008+.165*crown+.071*edge+.044*(1.-smoothstep(.01,.055,seam)));
       baseCol=mix(baseCol,vec3(.47,.57,.64),.32+edge*.16);
      }
     }else if(masonryWall){
      baseCol*=vec3(1.04,.993,.95)*(1.+grain*.13);
      rough=max(rough,.39);
     }else if(abs(surface.w-.351)<.0006 || (abs(surface.w-.35)<.001&&abs(N.y)>.18&&abs(N.y)<.9999)){
      // Glazed tiles run down the slope. Filter their flutes at long range.
      vec2 along=vec2(N.z,-N.x)/max(length(N.xz),.001);
      float rib=dot(p.xz,along)*4.25;
      float flutes=cos(rib*6.283185)*(1.-smoothstep(.18,.72,fwidth(rib)));
      baseCol*=1.+.14*flutes+.16*grain;
      metal=.035;rough=.52+.045*flutes;
     }else if(abs(surface.w-.38)<.001||abs(surface.w-.35)<.001){
      if(abs(N.y)>.91){
       vec2 uv=p.xz/vec2(1.58,.92);
       vec2 edge=abs(fract(uv)-.5);
       float cuts=smoothstep(.47,.499,max(edge.x,edge.y))*(1.-smoothstep(.15,.78,max(fwidth(uv.x),fwidth(uv.y))));
       baseCol*=1.+grain*.15-cuts*.19;
      }
      baseCol*=1.+.22*grain;
      rough=.69;metal=.018;
      if(abs(N.y)<.25&&surface.r>surface.g*1.5){
       float topShade=smoothstep(.48,.94,textureLod(earth,p.xy*.02,1.).g);
       baseCol*=vec3(.93,.83,.76)*(1.-.10*topShade);
      }
     }
    }
    float a=rough*rough,a2=a*a;
    vec3 F0=mix(vec3(.04),baseCol,metal);
    vec3 H=normalize(sun-ray);
    float ndh=max(dot(N,H),0.);
    float hdv=max(dot(H,-ray),0.);
    vec3 F=F_Schlick(hdv,F0);
    float D=D_GGX(ndh,a2);
    float G=G_Smith(nv,max(nl,.001),rough);
    vec3 specBRDF=(D*G*F)/max(4.*nv*max(nl,.001),1e-4);
    vec3 kD=(vec3(1.)-F)*(1.-metal);
    // Hemisphere ambient + diffuse/specular direct sun
    float hemi=.58+.42*N.y;
    vec3 diff=kD*baseCol/PI;
    c=(diff*nl+specBRDF*nl)*sunCol*lit*1.38+baseCol*kD*skyAmb*hemi+archEmit;
    // IBL specular reflection weighted by Fresnel & roughness
    vec3 envF=F_Schlick(nv,F0)+(1.-F0)*rainFilm*.18*pow(1.-nv,3.);
    float envMip=(1.-rough*.82)*(.42+.58*metal+rainFilm*.45);
    c+=envCol*envF*envMip*(1.+.25*gloss);
    if(cityFinish){
     c+=baseCol*vec3(.09,.066,.045)*(1.-max(0.,N.y))*(.3+.7*exposure);
     c*=mix(vec3(1.05,1.015,.98),vec3(.43,.54,.75),dusk*.85);
     if(glassWall||masonryWall)c+=archEmit*dusk*.36;
     if(glassWall&&N.y<.2){
      float reflectedSun=pow(max(dot(refl,sun),0.),8.);
      float bright=pow(max(0.,dot(N,sun)),2.);
      c+=vec3(.45,.38,.28)*lit*(bright*.096+reflectedSun*.60);
     }
    }
    if(cityFinish&&abs(surface.w-.351)<.00045){
     float sheen=pow(max(0.,dot(N,H)),29.);
     c=mix(c,baseCol*(skyAmb*.60+sunCol*nl*lit*.46),.69)+sunCol*sheen*.021*lit;
    }
    if(taipei&&abs(N.y)<.15){
     vec3 block=eye+delta;
     if(abs(block.x-26088.)<105.&&abs(block.z-30391.)<93.){
      float w=dot(block.xz,vec2(N.z,-N.x));
      vec2 panelUV=vec2(fract(w/14.),(block.y-17.)/13.);
      bool large=abs(surface.w-.362)<.00045;
      bool onScreen=large||(panelUV.x>.08&&panelUV.x<.94&&panelUV.y>.04&&panelUV.y<.95&&fract(sin(floor(w/14.)*7.1)*433.95)>.43);
      if(onScreen){
       float choice=fract(sin(floor(w/14.)*9.13)*317.56);
       float mark=choice<.35?1.-smoothstep(.05,.11,abs(length(panelUV-.5)-.24)):
          smoothstep(.42,.58,sin((w+(.17+choice)*block.y)*.6));
       vec3 ad=choice<.35?vec3(.016,.28,.49):choice<.7?vec3(.47,.065,.105):vec3(.47,.23,.051);
       vec3 ink=mix(ad,vec3(.68,.69,.71),mark*.52);
       c=mix(c,ink*(.21+1.48*dusk),.93);
      }else if(block.y<37.&&block.y>14.){
       float strip=1.-smoothstep(.014,.075+fwidth(w)*.36,abs(fract(w*.45)-.5));
       c+=vec3(.75,.82,.86)*dusk*strip*(1.-smoothstep(.55,1.6,fwidth(w)));
      }
     }
    }
    c*=1.-rainFilm*.18;
    // Dual-lobe clearcoat sheen on glossy tactical enamel/wet skin
    float ccSpec=D_GGX(ndh,.04*.04)*nl*lit*(.16*rainFilm+.06*gloss);
    if(!cityFinish)c+=sunCol*ccSpec;
    // Dynamic 3D combat light illumination (muzzle flashes, missile ignition, blasts, afterburners)
    c+=evalDynPBR(eye+delta,N,ray,baseCol,metal,rough);
   }else{
    // HDR emissive surfaces (strobes, HUD glass, PAPI/runway lights, afterburner flameholders)
    c=baseCol*(-surface.w)*2.6;
   }
   // Upgraded airfield runway asphalt with tire marks & rain puddles
   if(abs(surface.w-.217)<.0001){
    vec2 groundXZ=eye.xz+delta.xz;
    float grit=textureLod(earth,groundXZ*.085,0.).g-.42;
    float pool=clamp(.46+(textureLod(wave,groundXZ*.045,0.).b-.5)*4.2+grit*.65,.04,1.);
    vec2 splash=impacts(groundXZ,tm,d);
    vec3 reflR=reflect(ray,normalize(vec3(splash.x,1.,splash.y)));
    float gleam=rain*pool*(.16+.58*pow(1.-nv,3.2));
    c=mix(c*(1.+grit*.65-rain*.34),mix(fetchSky(reflR),fogColorAt(reflR),.62),gleam);
    c+=length(splash)*.42;
    c=mix(c,vec3(.68,.76,.86),snow*pool*.52);
   }
   c=applyAtmo(c,ray,d,(eye+delta).y);
  }
 }

 // Raymarched volumetric 3D clouds blended smoothly in front of sky & behind nearer terrain/aircraft
 if(kind!=2){
  vec4 cld=volumetricClouds(ray,d);
  c=c*(1.-cld.a)+cld.rgb;
 }

 // If HDR post-processing framebuffer is unavailable, tone map inline so output is always sRGB
 if(linearOut==0){
  c=pow(aces(c*.98),vec3(1./2.2));
 }
 frag=vec4(max(c,vec3(0.)),outAlpha);
}`

// Shared fullscreen triangle vertex shader for post-processing passes
const quadVS=`#version 300 es
precision highp float;
out vec2 vUV;
void main(){
 vec2 pos=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;
 vUV=pos*.5+.5;
 gl_Position=vec4(pos,0.,1.);
}`

const bloomDownFS=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 frag;
uniform sampler2D srcTex;
uniform vec2 texel;
uniform int firstPass;
void main(){
 vec3 a=texture(srcTex,vUV+texel*vec2(-1.,-1.)).rgb;
 vec3 b=texture(srcTex,vUV+texel*vec2( 1.,-1.)).rgb;
 vec3 c=texture(srcTex,vUV+texel*vec2(-1., 1.)).rgb;
 vec3 d=texture(srcTex,vUV+texel*vec2( 1., 1.)).rgb;
 vec3 e=texture(srcTex,vUV).rgb;
 vec3 col=e*.25+(a+b+c+d)*.1875;
 if(firstPass!=0){
  float lum=max(col.r,max(col.g,col.b));
  float thresh=1.02,knee=.48;
  float soft=clamp(lum-thresh+knee,0.,2.*knee);
  soft=soft*soft/(4.*knee+1e-5);
  float contrib=max(soft,lum-thresh)/max(lum,1e-5);
  col*=contrib;
 }
 frag=vec4(min(col,vec3(12.)),1.);
}`

const bloomUpFS=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 frag;
uniform sampler2D srcTex;
uniform vec2 texel;
void main(){
 vec3 s=texture(srcTex,vUV+texel*vec2(-1.,-1.)).rgb
       +texture(srcTex,vUV+texel*vec2( 0.,-1.)).rgb*2.
       +texture(srcTex,vUV+texel*vec2( 1.,-1.)).rgb
       +texture(srcTex,vUV+texel*vec2(-1., 0.)).rgb*2.
       +texture(srcTex,vUV).rgb*4.
       +texture(srcTex,vUV+texel*vec2( 1., 0.)).rgb*2.
       +texture(srcTex,vUV+texel*vec2(-1., 1.)).rgb
       +texture(srcTex,vUV+texel*vec2( 0., 1.)).rgb*2.
       +texture(srcTex,vUV+texel*vec2( 1., 1.)).rgb;
 frag=vec4(s/16.,1.);
}`

const compositeFS=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 frag;
uniform sampler2D sceneTex,bloomTex;
uniform vec2 texel;
uniform vec3 sunUV; // xy = screen UV, z = strength * visibility
uniform vec3 sunTint;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
 // Subtle 5-tap Contrast-Adaptive Sharpening (CAS) for razor-sharp rivets & ridge detail
 vec3 c=texture(sceneTex,vUV).rgb;
 vec3 n=texture(sceneTex,vUV+vec2(0.,texel.y)).rgb;
 vec3 s=texture(sceneTex,vUV-vec2(0.,texel.y)).rgb;
 vec3 e=texture(sceneTex,vUV+vec2(texel.x,0.)).rgb;
 vec3 w=texture(sceneTex,vUV-vec2(texel.x,0.)).rgb;
 vec3 mn=min(c,min(min(n,s),min(e,w)));
 vec3 mx=max(c,max(max(n,s),max(e,w)));
 vec3 sharp=clamp(c+(c-(n+s+e+w)*.25)*.11,mn*.96,mx*1.04);
 c=mix(c,sharp,.55);

 // Add HDR Bloom
 vec3 bloom=texture(bloomTex,vUV).rgb;
 c+=bloom*.24;

 // Lightweight 10-tap screen-space crepuscular god rays radiating from sun
 if(sunUV.z>.02){
  vec2 delta=(vUV-sunUV.xy)*.062;
  vec2 rayUV=vUV;
  float decay=1.;
  float rays=0.;
  for(int i=0;i<10;i++){
   rayUV-=delta;
   vec3 sp=texture(sceneTex,clamp(rayUV,vec2(.001),vec2(.999))).rgb;
   float lum=max(sp.r,max(sp.g,sp.b));
   rays+=smoothstep(.92,2.2,lum)*decay;
   decay*=.84;
  }
  float falloff=exp(-length(vUV-sunUV.xy)*2.1);
  c+=sunTint*rays*falloff*sunUV.z*.042;
 }

 // ACES Filmic tone mapping + gentle cinematic vignette + sRGB gamma
 c=aces(c*.98);
 vec2 vig=vUV*2.-1.;
 c*=1.-dot(vig,vig)*.085;
 c=pow(max(c,vec3(0.)),vec3(1./2.2));
 frag=vec4(c,1.);
}`

function compileProgram(g,vsSrc,fsSrc,name){
 const prog=g.createProgram()
 for(const [ty,src] of [[g.VERTEX_SHADER,vsSrc],[g.FRAGMENT_SHADER,fsSrc]]){
  const sh=g.createShader(ty)
  g.shaderSource(sh,src)
  g.compileShader(sh)
  if(!g.getShaderParameter(sh,g.COMPILE_STATUS)){
   const log=g.getShaderInfoLog(sh)
   console.error('Shader error in '+name+':\n'+log)
   throw Error(name+': '+log)
  }
  g.attachShader(prog,sh)
 }
 g.linkProgram(prog)
 if(!g.getProgramParameter(prog,g.LINK_STATUS)){
  const log=g.getProgramInfoLog(prog)
  console.error('Link error in '+name+':\n'+log)
  throw Error(name+' link: '+log)
 }
 return prog
}

export function accelerate(main,engine,groups){
 const canvas=document.createElement('canvas')
 const g=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'})
 if(!g||g.getParameter(g.MAX_TEXTURE_SIZE)<4096)return

 const anisoExt=g.getExtension('EXT_texture_filter_anisotropic')||g.getExtension('WEBKIT_EXT_texture_filter_anisotropic')||g.getExtension('MOZ_EXT_texture_filter_anisotropic')
 const maxAniso=anisoExt?Math.min(16,g.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT)):1
 const hasFloat=!!(g.getExtension('EXT_color_buffer_float')||g.getExtension('EXT_color_buffer_half_float'))
 const colorIFmt=hasFloat?g.RGBA16F:g.RGBA8
 const colorType=hasFloat?g.HALF_FLOAT:g.UNSIGNED_BYTE
 const maxSamples=Math.min(4,g.getParameter(g.MAX_SAMPLES)||0)

 const program=compileProgram(g,vertex,fragment,'main')
 const shadowProg=compileProgram(g,shadowVS,shadowFS,'shadow')
 const downProg=compileProgram(g,quadVS,bloomDownFS,'bloomDown')
 const upProg=compileProgram(g,quadVS,bloomUpFS,'bloomUp')
 const compProg=compileProgram(g,quadVS,compositeFS,'composite')

 g.useProgram(program)
 const loc=k=>g.getUniformLocation(program,k)
 const L=Object.fromEntries(['precip','variant','kind','eye','origin','axes','model','proj','weather','strength','centre','sunFrame','useGpuShadow','linearOut','region'].map(k=>[k,loc(k)]))
 L.dynPos=loc('dynPos[0]')||loc('dynPos')
 L.dynCol=loc('dynCol[0]')||loc('dynCol')
 L.craters=loc('craters[0]')||loc('craters')
 const zeroDyn=new Float32Array(16)
 const zeroCraters=new Float32Array(32)
 const sL={origin:g.getUniformLocation(shadowProg,'origin'),shadowOrigin:g.getUniformLocation(shadowProg,'shadowOrigin'),model:g.getUniformLocation(shadowProg,'model'),sunFrame:g.getUniformLocation(shadowProg,'sunFrame')}
 const dL={srcTex:g.getUniformLocation(downProg,'srcTex'),texel:g.getUniformLocation(downProg,'texel'),firstPass:g.getUniformLocation(downProg,'firstPass')}
 const uL={srcTex:g.getUniformLocation(upProg,'srcTex'),texel:g.getUniformLocation(upProg,'texel')}
 const cL={sceneTex:g.getUniformLocation(compProg,'sceneTex'),bloomTex:g.getUniformLocation(compProg,'bloomTex'),texel:g.getUniformLocation(compProg,'texel'),sunUV:g.getUniformLocation(compProg,'sunUV'),sunTint:g.getUniformLocation(compProg,'sunTint')}

 const buffer=engine.memory.buffer
 const bytes=(i,n)=>new Uint8Array(buffer,engine.buf(i),n)
 const texture=(i,key,b,w,h,mip=true,red=false,wrapS=g.REPEAT,wrapT=g.REPEAT)=>{
  const tx=g.createTexture()
  g.activeTexture(g.TEXTURE0+i)
  g.bindTexture(g.TEXTURE_2D,tx)
  g.texImage2D(g.TEXTURE_2D,0,red?g.R8:g.RGBA,w,h,0,red?g.RED:g.RGBA,g.UNSIGNED_BYTE,b)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,mip?g.LINEAR_MIPMAP_LINEAR:g.LINEAR)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,wrapS)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,wrapT)
  if(mip){
   g.generateMipmap(g.TEXTURE_2D)
   if(anisoExt&&maxAniso>1)g.texParameterf(g.TEXTURE_2D,anisoExt.TEXTURE_MAX_ANISOTROPY_EXT,maxAniso)
  }
  g.uniform1i(loc(key),i)
  return tx
 }

 // Texture units 0..13 (exact same layout as V10) + unit 14 for 2048x2048 hardware shadow map (15/16 max!)
 const skyTex=texture(0,'sky',bytes(3,4096*1024*4),4096,1024,false,false,g.REPEAT,g.CLAMP_TO_EDGE)
 const alpsTex=texture(1,'alps',bytes(1,4096*4096*4),4096,4096,true,false,g.CLAMP_TO_EDGE,g.CLAMP_TO_EDGE)
 texture(2,'stone',bytes(8,1024*1024*4),1024,1024,true,false,g.REPEAT,g.REPEAT)
 texture(3,'paint',bytes(4,2048*2048*4),2048,2048,true,false,g.CLAMP_TO_EDGE,g.CLAMP_TO_EDGE)
 const dem=new Uint16Array(buffer,engine.buf(2),2048**2),heights=new Uint8Array(dem.length*4)
 for(let i=0;i<dem.length;i++){heights[i*4]=dem[i]>>8;heights[i*4+1]=dem[i]&255}
 const heightsTex=texture(4,'heights',heights,2048,2048,false,false,g.CLAMP_TO_EDGE,g.CLAMP_TO_EDGE)
 const shadow=bytes(9,512*512*4)
 const legacyShadowTex=texture(5,'shadowMap',shadow,512,512,false,false,g.CLAMP_TO_EDGE,g.CLAMP_TO_EDGE)
 const reliefTex=texture(6,'relief',bytes(10,2048**2*4),2048,2048,true,false,g.CLAMP_TO_EDGE,g.CLAMP_TO_EDGE)
 texture(7,'wave',bytes(11,512**2*4),512,512,true,false,g.REPEAT,g.REPEAT)
 for(const [k,v] of ['cliffs','leaves','earth'].entries())texture(8+k,v,bytes(12+k,1024**2*4),1024,1024,true,false,g.REPEAT,g.REPEAT)
 texture(11,'plants',bytes(15,2048**2*4),2048,2048,true,false,g.CLAMP_TO_EDGE,g.CLAMP_TO_EDGE)
 texture(12,'finishMap',bytes(17,2048**2),2048,2048,true,true,g.CLAMP_TO_EDGE,g.CLAMP_TO_EDGE)
 const canopy=bytes(18,512*512)
 const canopyTex=texture(13,'understory',canopy,512,512,false,true,g.CLAMP_TO_EDGE,g.CLAMP_TO_EDGE)

 // 2048x2048 GPU Depth Shadow Map (Unit 14)
 const gpuShadowSize=2048
 const gpuShadowTex=g.createTexture()
 g.activeTexture(g.TEXTURE14)
 g.bindTexture(g.TEXTURE_2D,gpuShadowTex)
 g.texImage2D(g.TEXTURE_2D,0,g.DEPTH_COMPONENT24,gpuShadowSize,gpuShadowSize,0,g.DEPTH_COMPONENT,g.UNSIGNED_INT,null)
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR)
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR)
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE)
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE)
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_FUNC,g.LEQUAL)
 g.uniform1i(loc('gpuShadowMap'),14)

 const shadowFBO=g.createFramebuffer()
 g.bindFramebuffer(g.FRAMEBUFFER,shadowFBO)
 g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,gpuShadowTex,0)
 g.drawBuffers([g.NONE])
 g.readBuffer(g.NONE)
 let gpuShadowReady=g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE
 g.bindFramebuffer(g.FRAMEBUFFER,null)

 // Upload vertex buffers (identical layout to V10)
 const n=groups.field[1],src=new Float32Array(buffer,engine.buf(5),n),v=new Float32Array(n/26*36)
 let j=0
 for(let i=0;i<n;i+=26){
  const c=src[i]
  for(let l=0;l<3;l++){
   for(let q=0;q<8;q++)v[j++]=src[i+2+l*8+q]
   v[j++]=c?(c&255)/255:-1;v[j++]=((c>>8)&255)/255;v[j++]=((c>>16)&255)/255;v[j++]=src[i+1]
  }
 }
 const vao=g.createVertexArray();g.bindVertexArray(vao)
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,v,g.STATIC_DRAW)
 ;[3,2,3,4].forEach((size,i)=>{g.enableVertexAttribArray(i);g.vertexAttribPointer(i,size,g.FLOAT,false,48,[0,12,20,32][i])})
 g.bindVertexArray(null)

 // Dedicated VAO/VBO for standalone 3D city & landmark geometry (does not touch WASM buf(5))
 const cityVA=g.createVertexArray(),cityVBO=g.createBuffer()
 g.bindVertexArray(cityVA)
 g.bindBuffer(g.ARRAY_BUFFER,cityVBO)
 g.bufferData(g.ARRAY_BUFFER,48,g.STATIC_DRAW)
 ;[3,2,3,4].forEach((size,i)=>{g.enableVertexAttribArray(i);g.vertexAttribPointer(i,size,g.FLOAT,false,48,[0,12,20,32][i])})
 g.bindVertexArray(null)
 let cityVerts=0,tiles=null,streetCount=0
 const detailLoc=loc('cityDetail')
 const cityGrid=texture(15,'cityGrid',new Uint8Array(4),1,1,true,false,g.CLAMP_TO_EDGE,g.CLAMP_TO_EDGE)
 const districtLoc=Object.fromEntries(['districtReady','districtFrame','anchor','buildingPass'].map(k=>[k,loc(k)]))
 let district=null,dirtyDistrict=false
 // Merge consecutive visible ranges without changing their order or damage offsets.
 function drawCityTiles(include){
  let start=0,count=0
  for(const t of tiles){
   const n=t.drawN??t.n
   if(!n||!include(t))continue
   if(count&&start+count!==t.first){
    g.drawArrays(g.TRIANGLES,start,count)
    count=0
   }
   if(!count)start=t.first
   count+=n
  }
  if(count)g.drawArrays(g.TRIANGLES,start,count)
 }
 function districtPass(eye,axes,light,time){
  if((curRegion!==4&&curRegion!==3)||!tiles||!cityVerts||!frameUsedShadow||eye[1]>3200)return false
  if(!district){
   const prog=compileProgram(g,districtVS,shadowFS,'City depth')
   g.activeTexture(g.TEXTURE5)
   const tex=g.createTexture(),fb=g.createFramebuffer()
   g.bindTexture(g.TEXTURE_2D,tex)
   g.texStorage2D(g.TEXTURE_2D,1,g.DEPTH_COMPONENT24,2048,2048)
   for(const p of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,p,g.NEAREST)
   g.bindFramebuffer(g.FRAMEBUFFER,fb)
   g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,tex,0)
   g.drawBuffers([g.NONE]);g.readBuffer(g.NONE)
   district={prog,tex,fb,valid:g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE,
    basis:g.getUniformLocation(prog,'districtFrame'),centre:g.getUniformLocation(prog,'anchor')}
  }
  const d=district
  if(!d.valid)return false
  const distance=Math.min(850,Math.max(320,eye[1]*1.4))
  const x=eye[0]+axes[2][0]*distance,z=eye[2]+axes[2][2]*distance
  if(!d.pos||Math.hypot(d.pos[0]-x,d.pos[2]-z)>230||light.some((v,i)=>Math.abs(d.light[i]-v)>.0015)||
     (dirtyDistrict&&Math.abs(time-d.time)>.2)){
   d.pos=[x,90,z];d.light=light.slice();d.time=time;dirtyDistrict=false
   g.bindFramebuffer(g.FRAMEBUFFER,d.fb);g.viewport(0,0,2048,2048)
   g.enable(g.DEPTH_TEST);g.depthMask(true);g.disable(g.BLEND)
   g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(1.12,2)
   g.clear(g.DEPTH_BUFFER_BIT);g.useProgram(d.prog);g.bindVertexArray(cityVA)
   g.uniformMatrix3fv(d.basis,false,d.light);g.uniform3fv(d.centre,d.pos)
   drawCityTiles(t=>{
    const r=t.tall?3200:1760
    return t.always||!(t.x0>x+r||t.x1<x-r||t.z0>z+r||t.z1<z-r)
   })
   g.disable(g.POLYGON_OFFSET_FILL)
  }
  return true
 }
 const streetVA=g.createVertexArray(),streetVBO=g.createBuffer()
 g.bindVertexArray(streetVA);g.bindBuffer(g.ARRAY_BUFFER,streetVBO)
 for(const k of [4,5]){g.enableVertexAttribArray(k);g.vertexAttribPointer(k,4,g.FLOAT,false,32,(k-4)*16);g.vertexAttribDivisor(k,1)}
 g.bindVertexArray(null)
 function visible(tile,eye,ca,w,h,focus){
  if(tile.always)return true
  const x=(tile.x0+tile.x1)*.5-eye[0],y=tile.y*.5-eye[1],z=(tile.z0+tile.z1)*.5-eye[2]
  const rad=.5*Math.hypot(tile.x1-tile.x0,tile.z1-tile.z0,tile.y)+30
  if(x*x+z*z>(rad+(tile.tall?15500:6800))**2)return false
  const dot=a=>x*a[0]+y*a[1]+z*a[2],depth=dot(ca[2])
  if(depth < -rad)return false
  const sx=w/(2*focus),sy=h/(2*focus)
  return Math.abs(dot(ca[0]))<depth*sx+rad*Math.hypot(1,sx)&&Math.abs(dot(ca[1]))<depth*sy+rad*Math.hypot(1,sy)
 }
 const identityMat3=new Float32Array([1,0,0,0,1,0,0,0,1])

 const foliageVA=g.createVertexArray(),instances=g.createBuffer()
 g.bindVertexArray(foliageVA);g.bindBuffer(g.ARRAY_BUFFER,instances)
 g.bufferData(g.ARRAY_BUFFER,16384*32,g.STREAM_DRAW)
 for(const k of [4,5]){g.enableVertexAttribArray(k);g.vertexAttribPointer(k,4,g.FLOAT,false,32,(k-4)*16);g.vertexAttribDivisor(k,1)}
 g.bindVertexArray(null)

 const ebo=g.createBuffer()
 let gx=-1,gz=-1,count=0
 function grid(v){
  const r=[];for(let i=0;i<2047;){r.push(i);const d=Math.abs(v-i),k=d<85?1:d<260?2:d<498?4:d<780?8:16;i=(Math.floor(i/k)+1)*k}r.push(2047);return r
 }
 function patch(x,z){
  x=Math.round(x/(27.2*32))*32;z=Math.round(z/(27.2*32))*32
  if(x===gx&&z===gz)return;gx=x;gz=z
  const u=grid(x),v=grid(z)
  const idx=new Uint32Array((u.length*2+1)*(v.length-1))
  let k=0
  for(let i=1;i<v.length;i++){
   for(let j=0;j<u.length;j++){idx[k++]=u[j]+v[i]*2048;idx[k++]=u[j]+v[i-1]*2048}
   idx[k++]=4294967295
  }
  count=k;g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ebo);g.bufferData(g.ELEMENT_ARRAY_BUFFER,idx,g.DYNAMIC_DRAW)
 }

 // HDR Framebuffers (MSAA + Resolve + 4-level Bloom pyramid)
 let postW=0,postH=0,usePost=true,useMsaa=false
 let msaaFBO=null,msaaColor=null,msaaDepth=null
 let resolveFBO=null,resolveDepth=null,sceneTex=null
 let blooms=[]
 function disposePost(){
  if(msaaFBO)g.deleteFramebuffer(msaaFBO)
  if(msaaColor)g.deleteRenderbuffer(msaaColor)
  if(msaaDepth)g.deleteRenderbuffer(msaaDepth)
  if(resolveFBO)g.deleteFramebuffer(resolveFBO)
  if(resolveDepth)g.deleteRenderbuffer(resolveDepth)
  if(sceneTex)g.deleteTexture(sceneTex)
  for(const b of blooms){g.deleteFramebuffer(b.fbo);g.deleteTexture(b.tex)}
  msaaFBO=msaaColor=msaaDepth=resolveFBO=resolveDepth=sceneTex=null
  blooms=[]
 }
 function makeColorTex(w,h){
  const tx=g.createTexture()
  g.activeTexture(g.TEXTURE0)
  g.bindTexture(g.TEXTURE_2D,tx)
  g.texImage2D(g.TEXTURE_2D,0,colorIFmt,w,h,0,g.RGBA,colorType,null)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)
  return tx
 }
 function resizeTargets(w,h){
  if(w===postW&&h===postH)return
  disposePost()
  postW=w;postH=h;usePost=true;useMsaa=false
  // Resolve (non-MSAA) FBO with HDR texture
  sceneTex=makeColorTex(w,h)
  resolveFBO=g.createFramebuffer()
  g.bindFramebuffer(g.FRAMEBUFFER,resolveFBO)
  g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,sceneTex,0)
  resolveDepth=g.createRenderbuffer()
  g.bindRenderbuffer(g.RENDERBUFFER,resolveDepth)
  g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT24,w,h)
  g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,resolveDepth)
  if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE){
   g.bindFramebuffer(g.FRAMEBUFFER,null)
   disposePost();usePost=false;return
  }
  // Optional MSAA render FBO
  if(maxSamples>=2){
   msaaFBO=g.createFramebuffer()
   g.bindFramebuffer(g.FRAMEBUFFER,msaaFBO)
   msaaColor=g.createRenderbuffer()
   g.bindRenderbuffer(g.RENDERBUFFER,msaaColor)
   g.renderbufferStorageMultisample(g.RENDERBUFFER,maxSamples,colorIFmt,w,h)
   g.framebufferRenderbuffer(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.RENDERBUFFER,msaaColor)
   msaaDepth=g.createRenderbuffer()
   g.bindRenderbuffer(g.RENDERBUFFER,msaaDepth)
   g.renderbufferStorageMultisample(g.RENDERBUFFER,maxSamples,g.DEPTH_COMPONENT24,w,h)
   g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,msaaDepth)
   if(g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE){
    useMsaa=true
   }else{
    g.deleteFramebuffer(msaaFBO);g.deleteRenderbuffer(msaaColor);g.deleteRenderbuffer(msaaDepth)
    msaaFBO=msaaColor=msaaDepth=null
   }
  }
  // 4-level bloom mip pyramid
  let bw=Math.max(2,w>>1),bh=Math.max(2,h>>1)
  for(let i=0;i<4;i++){
   const tex=makeColorTex(bw,bh)
   const fbo=g.createFramebuffer()
   g.bindFramebuffer(g.FRAMEBUFFER,fbo)
   g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,tex,0)
   if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE){
    g.deleteFramebuffer(fbo);g.deleteTexture(tex);break
   }
   blooms.push({w:bw,h:bh,fbo,tex})
   bw=Math.max(2,bw>>1);bh=Math.max(2,bh>>1)
  }
  g.bindFramebuffer(g.FRAMEBUFFER,null)
  // Restore unit 0 to skyTex
  g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,skyTex)
 }

 if(g.getError()!==g.NO_ERROR)return
 canvas.id='graphics';main.before(canvas)
 const emptyVA=g.createVertexArray()
 let curW=0,curH=0,frameUsedShadow=false,curDusk=0,curRegion=0

 return {
  setBlocks(city,img){
   if(district)district.pos=null
   tiles=city?.tiles||null
   streetCount=city?.trees?.length/8||0
   g.activeTexture(g.TEXTURE15);g.bindTexture(g.TEXTURE_2D,cityGrid)
   if(img)g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,img)
   else g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(4))
   g.generateMipmap(g.TEXTURE_2D)
   g.bindBuffer(g.ARRAY_BUFFER,streetVBO)
   g.bufferData(g.ARRAY_BUFFER,streetCount?city.trees:32,g.STATIC_DRAW)
  },
  setCity(vertsFloat32){
   const arr=vertsFloat32?.verts||vertsFloat32
   if(arr&&arr.length){
    g.bindBuffer(g.ARRAY_BUFFER,cityVBO)
    g.bufferData(g.ARRAY_BUFFER,arr,g.DYNAMIC_DRAW)
    cityVerts=arr.length/12
   }else{
    cityVerts=0
   }
  },
  updateCitySlice(floatOffset,subFloat32){
   if(!subFloat32||!subFloat32.length||cityVerts<=0||g.isContextLost())return
   g.bindBuffer(g.ARRAY_BUFFER,cityVBO)
   dirtyDistrict=true
   g.bufferSubData(g.ARRAY_BUFFER,floatOffset*4,subFloat32)
  },
  setTerrain(regionId,alpsBytes,demUint16,reliefBytes){
   curRegion=regionId;gx=-1;gz=-1
   g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,alpsTex)
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA,4096,4096,0,g.RGBA,g.UNSIGNED_BYTE,alpsBytes)
   g.generateMipmap(g.TEXTURE_2D)
   if(anisoExt&&maxAniso>1)g.texParameterf(g.TEXTURE_2D,anisoExt.TEXTURE_MAX_ANISOTROPY_EXT,maxAniso)
   for(let i=0;i<demUint16.length;i++){heights[i*4]=demUint16[i]>>8;heights[i*4+1]=demUint16[i]&255}
   g.activeTexture(g.TEXTURE4);g.bindTexture(g.TEXTURE_2D,heightsTex)
   g.texSubImage2D(g.TEXTURE_2D,0,0,0,2048,2048,g.RGBA,g.UNSIGNED_BYTE,heights)
   g.activeTexture(g.TEXTURE6);g.bindTexture(g.TEXTURE_2D,reliefTex)
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA,2048,2048,0,g.RGBA,g.UNSIGNED_BYTE,reliefBytes)
   g.generateMipmap(g.TEXTURE_2D)
   if(anisoExt&&maxAniso>1)g.texParameterf(g.TEXTURE_2D,anisoExt.TEXTURE_MAX_ANISOTROPY_EXT,maxAniso)
   g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,skyTex)
  },
  shadowBegin(sunlight,originPos){
   frameUsedShadow=false
   if(!gpuShadowReady||g.isContextLost())return false
   g.bindFramebuffer(g.FRAMEBUFFER,shadowFBO)
   g.viewport(0,0,gpuShadowSize,gpuShadowSize)
   g.enable(g.DEPTH_TEST);g.depthMask(true);g.disable(g.BLEND)
   g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(1.8,3.2)
   g.clear(g.DEPTH_BUFFER_BIT)
   g.useProgram(shadowProg);g.bindVertexArray(vao)
   g.uniformMatrix3fv(sL.sunFrame,false,sunlight)
   g.uniform3fv(sL.shadowOrigin,originPos)
   frameUsedShadow=true
   return true
  },
  castShadow(key,origin,mat){
   if(!frameUsedShadow)return
   const [a,b]=groups[key]
   g.uniform3fv(sL.origin,origin)
   g.uniformMatrix3fv(sL.model,false,mat)
   g.drawArrays(g.TRIANGLES,a/26*3,(b-a)/26*3)
  },
  begin(w,h,focus,eye,ca,tm,wet,sunset,mist,sunlight,strength,centre,trees,variant,rain,snow,flash,lights,cratersArr){
   if(g.isContextLost())return false
   g.disable(g.POLYGON_OFFSET_FILL)
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   curW=w;curH=h;curDusk=sunset
   resizeTargets(w,h)
   const districtActive=districtPass(eye,ca,sunlight,tm)
   const targetFBO=usePost?(useMsaa?msaaFBO:resolveFBO):null
   g.bindFramebuffer(g.FRAMEBUFFER,targetFBO)
   g.viewport(0,0,w,h)
   g.useProgram(program)
   // Ensure unit 0..14 bindings are intact after post-process
   g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,skyTex)
   g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,alpsTex)
   g.activeTexture(g.TEXTURE5);g.bindTexture(g.TEXTURE_2D,districtActive?district.tex:legacyShadowTex)
   g.uniform1i(districtLoc.districtReady,districtActive?1:0)
   g.uniform1i(districtLoc.buildingPass,0)
   if(districtActive){
    g.uniformMatrix3fv(districtLoc.districtFrame,false,district.light)
    g.uniform3fv(districtLoc.anchor,district.pos)
   }
   if(!frameUsedShadow)g.texSubImage2D(g.TEXTURE_2D,0,0,0,512,512,g.RGBA,g.UNSIGNED_BYTE,shadow)
   g.activeTexture(g.TEXTURE13);g.bindTexture(g.TEXTURE_2D,canopyTex)
   g.texSubImage2D(g.TEXTURE_2D,0,0,0,512,512,g.RED,g.UNSIGNED_BYTE,canopy)
   g.activeTexture(g.TEXTURE14);g.bindTexture(g.TEXTURE_2D,gpuShadowTex)
   g.uniform1i(L.useGpuShadow,frameUsedShadow?1:0)
   g.uniform1i(L.linearOut,usePost?1:0)
   g.uniform1i(L.region,curRegion);g.uniform1i(detailLoc,tiles?1:0)
   g.uniform1i(L.variant,variant);g.uniform3f(L.precip,rain,snow,flash)
   g.uniformMatrix3fv(L.sunFrame,false,sunlight);g.uniform1f(L.strength,strength);g.uniform3fv(L.centre,centre)
   g.uniform3fv(L.eye,eye);g.uniformMatrix3fv(L.axes,false,ca.flat())
   g.uniform2f(L.proj,2*focus/w,2*focus/h);g.uniform4f(L.weather,tm,wet,sunset,mist)
   g.uniform4fv(L.dynPos,lights?.pos||zeroDyn)
   g.uniform4fv(L.dynCol,lights?.col||zeroDyn)
   g.uniform4fv(L.craters,cratersArr||zeroCraters)
   g.depthMask(true);g.disable(g.BLEND);g.disable(g.DEPTH_TEST)
   g.clear(g.DEPTH_BUFFER_BIT)
   g.bindVertexArray(emptyVA)
   g.uniform1i(L.kind,0);g.drawArrays(g.TRIANGLES,0,3)
   g.enable(g.DEPTH_TEST);g.uniform1i(L.kind,1)
   g.bindVertexArray(vao)
   patch(eye[0],eye[2])
   g.drawElements(g.TRIANGLE_STRIP,count,g.UNSIGNED_INT,0)
   if(trees){
    g.uniform1i(L.kind,3);g.bindVertexArray(foliageVA)
    g.bindBuffer(g.ARRAY_BUFFER,instances)
    g.bufferSubData(g.ARRAY_BUFFER,0,new Float32Array(buffer,engine.buf(16),trees*8))
    g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,trees)
   }
   if(streetCount){
    g.uniform1i(L.kind,3);g.bindVertexArray(streetVA)
    g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,streetCount)
   }
   g.uniform1i(L.kind,2)
   if(cityVerts>0){
    g.uniform1i(districtLoc.buildingPass,1)
    g.bindVertexArray(cityVA)
    g.disable(g.BLEND)
    g.uniform3f(L.origin,0,0,0)
    g.uniformMatrix3fv(L.model,false,identityMat3)
    if(tiles){
     drawCityTiles(tile=>visible(tile,eye,ca,w,h,focus))
    }else g.drawArrays(g.TRIANGLES,0,cityVerts)
   }
   g.uniform1i(districtLoc.buildingPass,0)
   g.bindVertexArray(vao)
   g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA)
   return true
  },
  draw(key,origin,mat){
   const [a,b]=groups[key]
   g.uniform3fv(L.origin,origin);g.uniformMatrix3fv(L.model,false,mat)
   g.drawArrays(g.TRIANGLES,a/26*3,(b-a)/26*3)
  },
  end(sunScreen){
   g.disable(g.BLEND)
   if(!usePost)return
   // Resolve MSAA framebuffer into sceneTex
   if(useMsaa){
    g.bindFramebuffer(g.READ_FRAMEBUFFER,msaaFBO)
    g.bindFramebuffer(g.DRAW_FRAMEBUFFER,resolveFBO)
    g.blitFramebuffer(0,0,curW,curH,0,0,curW,curH,g.COLOR_BUFFER_BIT,g.NEAREST)
   }
   g.disable(g.DEPTH_TEST);g.depthMask(false)
   g.bindVertexArray(emptyVA)
   // Bloom downsample
   let prevTex=sceneTex,prevW=curW,prevH=curH
   if(blooms.length){
    g.useProgram(downProg)
    g.uniform1i(dL.srcTex,0)
    for(let i=0;i<blooms.length;i++){
     const m=blooms[i]
     g.bindFramebuffer(g.FRAMEBUFFER,m.fbo)
     g.viewport(0,0,m.w,m.h)
     g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,prevTex)
     g.uniform2f(dL.texel,1/prevW,1/prevH)
     g.uniform1i(dL.firstPass,i===0?1:0)
     g.drawArrays(g.TRIANGLES,0,3)
     prevTex=m.tex;prevW=m.w;prevH=m.h
    }
    // Additive tent-filter bloom upsample
    g.useProgram(upProg)
    g.uniform1i(uL.srcTex,0)
    g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE)
    for(let i=blooms.length-1;i>0;i--){
     const src=blooms[i],dst=blooms[i-1]
     g.bindFramebuffer(g.FRAMEBUFFER,dst.fbo)
     g.viewport(0,0,dst.w,dst.h)
     g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,src.tex)
     g.uniform2f(uL.texel,1/src.w,1/src.h)
     g.drawArrays(g.TRIANGLES,0,3)
    }
    g.disable(g.BLEND)
   }
   // Final composite: CAS sharpening + HDR bloom + crepuscular god rays + ACES + vignette + sRGB
   g.bindFramebuffer(g.FRAMEBUFFER,null)
   g.viewport(0,0,curW,curH)
   g.useProgram(compProg)
   g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,sceneTex)
   g.uniform1i(cL.sceneTex,0)
   g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,blooms.length?blooms[0].tex:sceneTex)
   g.uniform1i(cL.bloomTex,1)
   g.uniform2f(cL.texel,1/curW,1/curH)
   if(sunScreen)g.uniform3f(cL.sunUV,sunScreen[0],sunScreen[1],sunScreen[2])
   else g.uniform3f(cL.sunUV,.5,.5,0)
   g.uniform3f(cL.sunTint,1.15+.55*curDusk,.92-.25*curDusk,.66-.38*curDusk)
   g.drawArrays(g.TRIANGLES,0,3)
   g.depthMask(true);g.enable(g.DEPTH_TEST)
   frameUsedShadow=false
  },
  ok(){return !g.isContextLost()&&g.getError()===g.NO_ERROR},
  remove(){disposePost();canvas.remove()}
 }
}
