// High-precision Su-27P Flanker & J-11B airframes with 3D K-36DM cockpit interiors,
// OLS-27 IRST optics, AL-31F afterburner flameholders, and dielectric sensors.
export function flankers({group,loaf,foil,box,tri,quad,rod,bubble,jet,navLight,wheels,cockpit}){
 const {sin,cos,PI}=Math,steel=0x626b76,vent=0x19202b,stainless=0xa4a9ab
 for(let id of [5,6]){
  const j=id===6,base=j?0x7b8996:0x89aabe,pale=j?0x9da8af:0xb2c8d0,shade=j?0x5d6e80:0x567e9c
  const cap=j?0x303842:0xdde3df,red=j?0xbb2c22:0xb8312d
  function badge(point,size){
   function star(r,c,offset){
    const v=k=>point(sin(k*PI/5)*r*(k%2?.44:1),cos(k*PI/5)*r*(k%2?.44:1),offset)
    for(let k=0;k<10;k++)tri(point(0,0,offset),v(k),v(k+1),c,.29)
   }
   if(j)for(const s of [-1,1]){
    const band=(a,b,c,d,h,color)=>quad(point(s*a,b,h),point(s*c,b,h),point(s*c,d,h),point(s*a,d,h),color,.29)
    band(.16*size,-.195*size,1.72*size,.195*size,.011,0xe2af53)
    band(.16*size,-.13*size,1.65*size,.13*size,.015,red)
   }
   star(size,j?0xe4b854:0xe2e7e5,.019);star(size*.81,red,.023)
  }
  group(id+'body',()=>{
   const nose=j?-9.74:-9.89
   // Pitot boom with AOA vanes
   rod([0,-.29,-10.98],[0,-.26,-9.71],.024,stainless,1.15,8)
   if(j)rod([0,-.285,-10.55],[0,-.26,-9.71],.036,steel,.95,8)
   // Ogive dielectric radome + static discharge rings
   loaf([[nose,.016,.016,-.275],[-9.42,.158,.151,-.225],[-8.82,.352,.328,-.14],[-8.04,.542,.465,-.041],[-7.18,.646,.594,.032]],cap,.46,26)
   loaf([[-7.21,.652,.605,.032],[-7.122,.665,.613,.036]],stainless,1.02,26)
   // Blended cobra-hood forward fuselage & wide lifting-body centre section
   loaf([[-7.13,.658,.61,.036],[-6.47,.696,.662,.086],[-5.2,.762,.712,.147],[-3.26,.825,.798,.165],[-2.1,1.01,.76,.2],[-.56,1.702,.65,.19],[1.55,2.022,.522,.16],[3.49,1.942,.392,.16],[5.6,1.312,.262,.126],[7.21,.388,.206,.094]],base,.66,28)
   // Dorsal avionics spine & airbrake seam + chaff/flare dispenser grille
   loaf([[-3.88,.392,.296,.919],[-2.68,.542,.344,.919],[-1.45,.612,.314,.84],[1.02,.566,.226,.68],[3.72,.396,.165,.474],[6.17,.238,.152,.307]],pale,.62,24)
   // Offset OLS-27 / IRST optical dome ahead of windscreen
   loaf([[-6.66,.02,.02,.702],[-6.56,.115,.12,.702],[-6.42,.145,.152,.703],[-6.24,.142,.126,.702]],base,.65,16,.135)
   loaf([[-6.64,.018,.018,.706],[-6.51,.128,.134,.708],[-6.39,.112,.118,.706]],0x174859,2.42,16,.135)
   // Tail boom ("stinger") with RWR dielectric blisters & parachute cap
   loaf([[4.62,.462,.286,.138],[6.56,.385,.252,.129],[8.36,.309,.2,.118],[9.65,.225,.188,.1],[9.97,.184,.158,.084]],base,.57,22)
   loaf([[9.96,.186,.156,.084],[10.11,.132,.12,.084],[10.17,.012,.012,.084]],cap,.46,18)
   for(let k=0;k<10;k++)box(0,.288,6.75+k*.18,.19,.018,.09,vent,.32)
   for(const s of [-1,1]){
    const X=s*1.24,pt=(x,y,z)=>[x*s,y,z]
    // Swept LERX chine & cannon blast panel on starboard LERX
    foil([[s*.565,-5.48,6.07,.18,.288],[s*.962,-3.72,6.1,.183,.242],[s*1.42,-1.87,5.76,.161,.204],[s*2.25,-.61,5.5,.11,.146]],base,.63)
    if(s>0)foil([[.92,-2.95,-1.55,.22,.16],[1.32,-2.52,-1.45,.20,.14]],stainless,1.18)
    // Supersonic wedge intake ramps, splitter louvers & deep compressor duct
    const inlet=(x,y)=>pt(x,y,-2.29-y*.49)
    const rim=[inlet(.63,.075),inlet(1.835,.075),inlet(1.855,-.948),inlet(.638,-.948)]
    const c=inlet(1.24,-.43)
    const inner=rim.map(v=>v.map((x,k)=>x*.87+c[k]*.13))
    const throat=inner.map(v=>[v[0]*.96+X*.04,v[1]+.05,v[2]+1.65])
    for(let k=0;k<4;k++){
     const m=(k+1)%4
     quad(rim[k],rim[m],inner[m],inner[k],stainless,.98)
     quad(inner[k],inner[m],throat[m],throat[k],0x1c2530,.22)
     quad(rim[k],rim[m],[rim[m][0],rim[m][1],.35],[rim[k][0],rim[k][1],.35],k===1?shade:pale,.58)
    }
    quad(...throat,0x0b1018,.08)
    for(let k=0;k<5;k++)box(s*1.85,-.22-k*.12,-1.55+k*.16,.035,.05,.42,vent,.25)
    // Twin AL-31F / WS-10A engine nacelles & heat-blued titanium shrouds
    loaf([[-.75,.642,.498,-.326],[1.67,.754,.788,-.255],[3.47,.824,.864,-.21],[5.45,.818,.826,-.236],[6.01,.792,.802,-.289]],base,.73,24,X)
    for(let n=0;n<9;n++){
     const z=5.54+n*.238,r=.828-.003*n
     const heat=[0x7d7a74,0x636a78,0x526178,0x8d8272,0x595e66][(n+(j?1:0))%5]
     loaf([[z,r,r,-.273],[z+.245,r-.002,r-.002,-.274]],heat,1.18,22,X)
     loaf([[z,r+.007,r+.007,-.273],[z+.021,r+.007,r+.007,-.273]],0x353841,.84,22,X)
    }
    jet(X,-.29,8.39,.617)
    // Ventral fins under nacelles
    quad([s*1.32,-.96,5.82],[s*1.56,-1.68,6.74],[s*1.58,-1.69,7.78],[s*1.30,-.92,7.55],shade,.58)
    quad([s*1.30,-.92,7.55],[s*1.58,-1.69,7.78],[s*1.56,-1.68,6.74],[s*1.32,-.96,5.82],shade,.58)
    for(let k=0;k<7;k++)box(s*1.244,.475+k*.015,2.55+k*.136,.42,.028,.059,vent,.29)
    // Sculpted swept wing with camber, leading-edge slat line & wingtip R-73/PL-8 launch rails
    const panel=(t,u,h=0)=>{
     const z0=-1.58+t*5.48,z1=4.34+t*.53
     return pt(1.46+5.72*t,.154-.091*t+(.19-.147*t)*sin(PI*u)**.66+h,z0+(z1-z0)*u)
    }
    for(let i=0;i<22;i++)for(let k=0;k<12;k++){
     const a=i/22,b=(i+1)/22,u=k/12,v=(k+1)/12
     const A=panel(a,u),B=panel(b,u),C=panel(b,v),D=panel(a,v)
     const col=k===0?pale:j&&k===11?shade:base
     quad(A,B,C,D,col,.63)
     const lo=p=>[p[0],1.61*(.154-.091*(Math.abs(p[0])-1.46)/5.72)-p[1]*.61-.012,p[2]]
     quad(lo(A),lo(D),lo(C),lo(B),pale,.46)
    }
    const mark=(u,v,d)=>{const a=.681+s*u/5.72,b=(3.254-v-(-1.58+a*5.48))/(5.92-a*4.95);return panel(a,Math.max(.01,Math.min(.99,b)),d+.01)}
    badge(mark,.485)
    // Detailed wingtip missile launch rail (APU-73 / PF-8)
    rod(pt(7.19,.078,3.45),pt(7.19,.078,5.38),j?.082:.064,pale,.8,10)
    box(s*7.19,.11,4.45,.065,.095,1.62,shade,.62)
    navLight(s*7.18,.089,4.86,s)
    for(let k=0;k<3;k++)rod(pt(2.28+k*1.29,.135,3.88+k*.18),pt(2.28+k*1.29,.092,4.57+k*.15),.052,shade)
    // Twin vertical stabilizers, mass balances & national insignia
    const side=(y,z,d=0)=>pt(1.57+.106*y+d,y,z)
    const rows=[[.24,1.03,7.51],[1.04,2.85,7.56],[3.62,5.54,7.76],[3.96,5.91,7.8]]
    for(let k=0;k<3;k++){
     const [y1,f1,b1]=rows[k],[y2,f2,b2]=rows[k+1]
     for(let sign of [-1,1]){
      const p=(y,z)=>side(y,z,sign*.076)
      quad(p(y1,f1),p(y2,f2),p(y2,b2-.59),p(y1,b1-.73),k===2?cap:k===1?base:shade,.59)
      if(k!==1)quad(p(y1,b1-.719),p(y2,b2-.578),p(y2,b2),p(y1,b1),k===2?cap:j?pale:shade,.52)
     }
     quad(side(y1,f1,-.076),side(y1,f1,.076),side(y2,f2,.076),side(y2,f2,-.076),shade,.62)
     quad(side(y1,k===1?b1-.73:b1,-.076),side(y1,k===1?b1-.73:b1,.076),side(y2,k===1?b2-.59:b2,.076),side(y2,k===1?b2-.59:b2,-.076),k===1?0x48525c:shade,k===1?.42:.62)
    }
    quad(side(3.96,5.91,-.076),side(3.96,5.91,.076),side(3.96,7.8,.076),side(3.96,7.8,-.076),cap,.54)
    for(let sign of [-1,1])badge((u,v,d)=>side(2.44+v,5.84+u,sign*(.077+d)),.655)
    foil([[-.5,4.92,7.27,s*1.83,.081],[-1.62,6.63,7.52,s*2.01,.035]],shade,.53,true)
    if(j)box(1.97*s,3.53,7.6,.156,.19,.76,cap,.41)
   }
   // 3D K-36DM cockpit interior + pilot + HUD drawn BEFORE transparent canopy glass
   cockpit(-4.95,.74,1.06,j?0x26343f:0x2b6e7d)
   loaf([[-5.705,.528,.65,.81],[-5.635,.529,.656,.815]],shade,.68,28)
   bubble([[-6.441,.04,.028,.72],[-6.16,.356,.376,.78],[-5.67,.51,.624,.803],[-4.98,.529,.689,.866],[-4.22,.48,.598,.913],[-3.48,.394,.38,.939],[-3.04,.17,.142,.982]],j?0x243342:0x1f3950)
  })
  // Movable twin vertical tail rudders (hinge axes [±1.680,1.04,6.841] -> [±1.954,3.62,7.182])
  for(let s of [-1,1])group(id+'rud'+s,()=>{
   const side=(y,z,d=0)=>[s*(1.57+.106*y+d),y,z]
   const y1=1.04,zH1=7.56-.719,zT1=7.56,y2=3.62,zH2=7.76-.578,zT2=7.76
   for(let sign of [-1,1]){
    const p=(y,z)=>side(y,z,sign*.076)
    quad(p(y1,zH1),p(y2,zH2),p(y2,zT2),p(y1,zT1),j?pale:shade,.52)
   }
   quad(side(y1,zH1,-.076),side(y1,zH1,.076),side(y2,zH2,.076),side(y2,zH2,-.076),0x48525c,.42)
   quad(side(y1,zT1,-.076),side(y1,zT1,.076),side(y2,zT2,.076),side(y2,zT2,-.076),shade,.62)
   quad(side(y1,zH1,-.076),side(y1,zT1,-.076),side(y1,zT1,.076),side(y1,zH1,.076),0x48525c,.42)
   quad(side(y2,zH2,-.076),side(y2,zH2,.076),side(y2,zT2,.076),side(y2,zT2,-.076),0x48525c,.42)
  })
  for(let s of [-1,1])group(id+'tail'+s,()=>foil([[s*1.92,4.1,7.95,-.228,.124],[s*2.56,4.4,8.3,-.28,.135],[s*4.98,7.31,8.04,-.539,.032]],j?base:pale,.63))
  wheels(id,-4.27,1.47)
 }
}
