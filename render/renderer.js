const netBatch=[];
const gl=canvas.getContext('webgl2',{antialias:true}), batches=[[],[],[]], rad=Math.PI/180;
function box(x,y,z,w,h,d,c,a=0,t=0,s=0){
 let n=parseInt(c,16);y+=fixedLevel??elevation(x,z);
 (t===60||t===63?netBatch:batches[s]).push((x-470)*scale,y,(z-310)*scale,w,h,d,(n>>16)/255,(n>>8&255)/255,(n&255)/255,a*rad,t)
}
const vs=`#version 300 es
layout(location=0) in vec3 p;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 pos;
layout(location=3) in vec3 size;
layout(location=4) in vec3 color;
layout(location=5) in vec2 data;
uniform vec3 eye,right,up,forward;
uniform float aspect,aimZoom;
uniform bool shadow,bicycle,playerMesh;
uniform vec3 shadowDir;
out vec3 P,N,C,L;
out vec3 local;
flat out vec3 origin;
flat out float T;
void main(){
 float a=data.x;mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));
 P=p*size;local=p;origin=pos;
 if(data.y==16.)P.x*=.5-p.y; // Tent panels taper to the ridge.
 if(data.y==13.)P.y+=.05*P.z*(p.y+.5);
 if(data.y==14.)P.y+=.05*P.z;
 if(data.y==67.||data.y==71.)P.y-=.28*P.z;
 if(data.y==68.)P.y+=.28*P.z;
 if(data.y==69.||data.y==70.)P.y+=(data.y==69.?-.28:.28)*P.z*(p.y+.5);
 if(data.y==74.||data.y==75.)P.y+=P.x*(data.y==74.?-.15:.15);
 if(data.y==76.&&length(p.xz)>.001)P.xz=.5*normalize(p.xz)*size.xz;
 if(data.y==97.){
   P.xz*=.85-1.42*p.y;
   P.x+=p.y*p.y*size.y*.18;
 }
 if(data.y==98.)P*=1.+.14*sin(dot(p,vec3(13.,29.,7.))+pos.y*3.);
 if(data.y==89.)P.xz*=1.-.085*(p.y+.5);
 if(data.y==81.)P.z+=.58*P.y;
 if(data.y==82.||data.y==84.)P.y+=.23*P.z;
 if(data.y==46.)P.z+=.49*p.y;
 if(data.y==52.)P.y-=.32*P.z;
 if(data.y==47.)P.z-=.16*p.y;
 if(data.y==7.){P.x*=.8-p.y*.6;P.x+=P.y*.69;}
 if(data.y==5. && length(normal.xz)>0.01)P*=1.+.085*sin(dot(p,vec3(57.,23.,31.))+pos.x);P.xz=r*P.xz;P+=pos;
 N=normal/size;
 if(data.y==16.)N.y+=abs(normal.x)*.5/size.y;
 N.xz=r*N.xz;N=normalize(N);C=color;T=data.y;
 if(playerMesh){
   P=p;N=normal;T=12.;local=vec3(data,0.);
 }else if(bicycle){
   vec3 axis=normalize(size-pos);
   vec3 u=normalize(cross(axis,abs(axis.y)>.94?vec3(1,0,0):vec3(0,1,0)));
   vec3 w=cross(axis,u);
   P=mix(pos,size,p.y)+(u*p.x+w*p.z)*mix(data.x,data.y,p.y);
   N=u*normal.x+w*normal.z+axis*normal.y;T=0.;
 }
 vec3 sun=normalize(shadowDir),sx=normalize(cross(sun,vec3(0,1,0)));
 L=vec3(dot(P,sx),dot(P,cross(sx,sun)),-dot(P,sun))/215.;
 vec3 v=P-eye;float z=dot(v,forward);
 gl_Position=shadow?vec4(L,1.):vec4(1.48*aimZoom*dot(v,right)/aspect,1.48*aimZoom*dot(v,up),1.00016*z-.36,z);
}`;
const fs=`#version 300 es
precision highp float;
in vec3 P,N,C,L;
in vec3 local;
flat in vec3 origin;
flat in float T;
uniform vec3 eye,forward,right,up;
uniform float aspect;
uniform highp sampler2DShadow depth;
uniform highp sampler2D streets,lettering,graffiti,rescueSheet,policeSheet,civicSheet,nemoSheet,orlikAtlas,entranceAtlas,marketAtlas,chapelSheet,fishingSheet;
uniform float waterTime;
uniform vec3 sunDir;
uniform vec4 solar,lamps[12],headlamps[4],beacons[3],fireSource;
layout(location=0) out vec4 frag;
layout(location=1) out vec4 surface;
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// Irregular pale and dark chips with a sunlit rim and a short contact shadow.
float gravelChips(vec2 p,float density){
 vec2 id=floor(p);
 float seed=hash(id);
 vec2 center=.5+.36*(vec2(hash(id+4.1),hash(id-3.7))-.5);
 vec2 q=fract(p)-center;
 q.x+=q.y*(seed-.5);
 q.y*=.82+.6*hash(id+8.);
 float radius=.09+.19*hash(id-11.);
 float edge=max(length(q)*.87,max(abs(q.x),abs(q.y)))-radius;
 float face=1.-smoothstep(-.04,.04,edge);
 float shade=1.-smoothstep(.01,.1,edge);
 return step(1.-density,seed)*(face*(.18+.53*(hash(id+2.)-.5)-.58*q.y)-.17*shade);
}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
void main(){
 vec3 n=normalize(N),v=normalize(eye-P),s=sunDir;
 vec2 uv=abs(n.y)>.65?P.xz:vec2(P.x+P.z,P.y);
 float opacity=1.;
 float dist=length(eye-P),detail=1.-smoothstep(20.,85.,dist);
 float wash=noise(uv*.82),grain=noise(uv*8.);
 vec3 base=mix(C,vec3(.91,.855,.69),.105);
 float sunDot=dot(n,s);
 if(T>=85. && T<=88. && abs(local.z)>.499)base=texture(rescueSheet,vec2(.5-local.x*((T==86.||T==87.)?.25:1.),(T-85.+.5-local.y)/4.)).rgb;
 else if(T==84. && local.y>.499)base=texture(rescueSheet,vec2(.5-local.x,(.5-local.z)/4.)).rgb;
 else if(T>=48. && T<52. && abs(local.z)>.499){base=texture(civicSheet,vec2(.5-local.x,(T-48.+.5-local.y)/4.)).rgb;}
 else if(T>=40. && T<44. && abs(local.z)>.499){
   base=texture(policeSheet,vec2(.5-local.x,(T-40.+.5-local.y)/4.)).rgb;
 }else if(T==44. && local.y>.499){
   base=texture(policeSheet,vec2(.5-local.x,(.5-local.z)/4.)).rgb;
 }else if(T>=20. && T<36.){
   vec2 st=vec2(.5-local.x,(T-20.+.5-local.y)/16.);
   if(abs(local.z)>.499)base=texture(lettering,st).rgb;
 }
 if(T==1.){
   vec2 delta=P.xz-vec2(-39.45,427.28);
   vec2 basin=mat2(.882948,.469472,-.469472,.882948)*delta;
   if(abs(basin.x)<28.1 && abs(basin.y)<12.6)discard;
   float meadow=noise(uv*.26)*.65+wash*.23+grain*.12;
   base=mix(vec3(.57,.63,.34),vec3(.79,.79,.43),smoothstep(.38,.66,meadow));
   base*=.97+.06*noise(uv*vec2(8.,4.));
   vec4 groundPixel=texture(streets,(P.xz/.44+vec2(1670.,1010.))/3072.);
   vec3 mask=groundPixel.rgb*groundPixel.a;
   vec2 tile=vec2(.9563*uv.x-.2924*uv.y,.2924*uv.x+.9563*uv.y)*vec2(2.65,4.7);
   tile.x+=.5*mod(floor(tile.y),2.);
   float seam=min(fract(tile.x),fract(tile.y));
   vec3 stone=vec3(.765,.711,.623)*(.92+.14*hash(floor(tile)));
   stone*=1.-.24*(1.-smoothstep(.01,.065,seam))*(1.-smoothstep(8.,24.,dist));
   float crack=abs(noise(uv*.55+grain*.085)-.47);
   vec3 road=vec3(.48,.47,.46)+.085*(wash-.5)+.07*(grain-.5);
   road*=1.-.35*detail*(1.-smoothstep(.003,.012,crack))*smoothstep(.46,.64,wash);
   // Reserve black and white only around the access road, leaving the other
   // channels for the asphalt at its ends and the grass at its edges.
   float concrete=0.,gravel=0.;
   if(P.x< -460. && P.x> -496. && P.z>176. && P.z<378.){
     concrete=min(mask.r,min(mask.g,mask.b));
     gravel=groundPixel.a-max(mask.r,max(mask.g,mask.b));
     mask-=concrete;
   }
   // Equal parts red and green encode grey parking blocks.
   float bay=min(1.,2.*min(mask.r,mask.g));
   mask.rg=max(vec2(0.),mask.rg-vec2(bay*.502));
   vec3 paving=stone*vec3(.79,.85,.96);
   base=base*max(0.,1.-dot(mask,vec3(1.))-bay)+road*mask.r+stone*mask.g+paving*bay+vec3(.91,.90,.84)*mask.b;
   if(mask.g+mask.b>1.3)base=mask.g>.75?vec3(.33,.57,.29):vec3(.16,.67,.82);
   if(mask.r+mask.b>1.3)base=vec3(.72,.36,.25);
   if(gravel+concrete>.001){
     float grit=noise(uv*26.)-.5;
     float patches=noise(uv*1.7);
     vec3 earth=vec3(.765,.665,.56)+.11*(wash-.5)+.095*(grain-.5);
     earth+=.12*(patches-.5)+.18*detail*grit;
     if(gravel>.001 && dist<24.){
       float scatter=.27+.65*patches;
       earth+=gravelChips(uv*8.5,scatter)*(1.-smoothstep(8.,24.,dist));
       earth+=gravelChips(uv*19.7,.83)*(1.-smoothstep(4.,13.,dist));
     }
     // Nearest centre of two offset rectangular grids gives a hexagonal cell.
     vec2 q=mat2(.9822,.1879,-.1879,.9822)*uv/.42;
     vec2 period=vec2(1.,1.73205);
     vec2 a=mod(q+.5*period,period)-.5*period,b=mod(q,period)-.5*period;
     vec2 cell=dot(a,a)<dot(b,b)?a:b;
     vec2 d=abs(cell);
     float edge=.5-max(d.x,dot(d,vec2(.5,.866025)));
     float worn=edge+.036*grit+.012*(grain-.5);
     float joint=1.-smoothstep(.012,.054,worn);
     float bevel=1.-smoothstep(.0,.026,abs(worn-.052));
     vec3 slab=vec3(.66,.645,.635)+.11*(hash(floor((q-cell)*4.+.5))-.5)+.08*(wash-.5);
     slab+=.17*detail*grit+(.05*bevel-.24*joint)*(1.-smoothstep(10.,27.,dist));
     base+=(earth-base)*gravel+(slab-base)*concrete;
   }
   // B393: project the zebra directly onto the sloping road, beyond the curb.
   vec2 junction=P.xz-vec2(-496.2,380.28);
   if(dot(junction,junction)<64.){
     vec2 across=normalize(vec2(167.,-34.));
     float east=dot(junction,across);
     float north=dot(junction,vec2(across.y,-across.x));
     float stripe=abs(fract(east)-.5);
     float paint=(1.-smoothstep(.225,.265,stripe))*
                 (1.-smoothstep(1.38,1.43,abs(north-5.2)))*
                 (1.-smoothstep(2.84,2.9,abs(east)));
     base=mix(base,vec3(.94,.935,.895),paint*(.78+.21*grain));
   }
   base+=.052*(noise(uv*3.)-.5);
 }else if(T==2.){
   base=vec3(.58,.56,.52)+.07*(wash-.5);
   float fissure=abs(noise(uv*.55+grain*.085)-.47);
   base*=1.-.32*detail*(1.-smoothstep(.003,.012,fissure))*smoothstep(.46,.64,wash);
 }else if(T==3.){
   vec2 q=uv*vec2(1.6,2.4);q.x+=.5*mod(floor(q.y),2.);
   base=mix(base,vec3(.89,.79,.64),.42);
   base*=.96+.07*hash(floor(q));
   if(min(fract(q.x),fract(q.y))<.035)base*=1.-.15*detail;
 }else if(T==4.||T==91.){
   float streak=fract((uv.x-.43*uv.y)*.86);
   base=mix(vec3(.21,.29,.36),vec3(.59,.71,.79),clamp(.43+reflect(-v,n).y*.55+C.r*.36,0.,1.));
   float wx=abs(local.x)>.4999?local.z:local.x;
   float room=hash(floor(origin.xz*3.)+floor(origin.y));
   float curtain=smoothstep(.29,.32,abs(wx)+.053*sin(5.*local.y+room*6.));
   if(room<.51)base=mix(base,vec3(.76,.735,.64)+.095*sin(wx*93.),curtain*.69);
   if(room>.74&&local.y>.28-(room-.74)*1.8)base=mix(base,vec3(.77,.74,.66),.65+.14*sin(local.y*103.)*detail);
   base*=1.-.28*smoothstep(.38,.5,max(abs(wx),abs(local.y)));
   if(streak<.135||abs(streak-.19)<.012)base+=.085*detail;
 }else if(T==89.){
   // Exposed aggregate, with a circular metal insert on the upper face.
   vec2 stoneUV=abs(n.y)>.6?P.xz:vec2(P.x+.73*P.z,P.y);
   vec2 tile=stoneUV*96.;
   float chip=hash(floor(tile));
   float speck=1.-smoothstep(.19,.48,length(fract(tile)-.5));
   base=vec3(.62,.605,.58)+.09*(grain-.5);
   base+=detail*speck*(chip-.52)*.8;
   if(chip>.83)base+=detail*speck*vec3(.075,.035,.01);
   if(local.y>.499&&n.y>.65){
     float r=length(local.xz);
     if(r<.447)base=vec3(.64,.71,.78)+.13*local.x;
     if(r<.417)base=mix(vec3(.045,.065,.078),vec3(.33,.4,.46),smoothstep(.26,.417,r));
   }
 }else if(T==90.){
   vec2 hedgeUV=abs(n.y)>.6?P.xz:vec2(dot(P.xz,vec2(n.z,-n.x)),P.y);
   float mass=noise(hedgeUV*5.)+.45*noise(hedgeUV*12.);
   float leaf=noise(hedgeUV*35.);
   base=C*(.65+.43*mass+.16*local.y)+vec3(.14,.17,.036)*detail*smoothstep(.51,.8,leaf);
   base+=vec3(.065,.083,.012)*max(0.,n.y);
   sunDot+=.32*(mass-.72);
 }else if(T==5.){
   uv=vec2(P.x+.61*P.z,P.y-.32*P.z);
   float leaves=noise(uv*5.)*.67+noise(uv*12.)*.33;
   sunDot+=.84*(leaves-.5)+.32*(wash-.5);
   base=mix(C,vec3(.69,.76,.32),.43);
   base+=vec3(.15,.115,.015)*smoothstep(.38,.68,sunDot);
   if(leaves<.34)base*=1.-.32*detail;
   vec2 sprig=uv*vec2(8.,11.);
   float tilt=hash(floor(sprig));
   vec2 leaf=fract(sprig)-.5;
   leaf.y+=leaf.x*(tilt-.5)*2.;
   float shape=length(leaf*vec2(1.,1.95));
   if(shape<.41&&tilt>.39)base+=detail*(shape>.31?-.145:(leaves>.51?.105:-.07));
 }else if(T==6.||T==99.){
   if(T==99.)base*=.84-.35*smoothstep(.04,.5,local.y)-.16*smoothstep(.28,.5,-local.y);
   float stain=noise(uv*vec2(3.6,.33));
   base*=.94+.08*stain-.14*exp(-abs(P.y)*.62);
   float wear=noise(uv*vec2(6.,1.7))*.32+.42*stain+.26*wash;
   base*=1.-.15*smoothstep(.61,.71,wear)-.09*smoothstep(.73,.79,wear);
   base+=.038*detail*(noise(uv*33.)-.5);
 }else if(T==7.||T==9.){
   float bark=noise(vec2(uv.x*13.+sin(P.y*2.),P.y*1.6));
   base*=.79+.31*bark-.22*step(.74,bark);
 }else if(T==8.){
   base*=.63+.52*local.y;
 }
 vec3 q=L*.5+.5;float shade=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)shade+=texture(depth,vec3(q.xy+vec2(i,j)/4096.,q.z-.00029))/9.;
 float lit=any(greaterThan(abs(L),vec3(.99)))?1.:smoothstep(.33,.66,shade);
 float tone=.19*smoothstep(-.23,-.16,sunDot)+lit*(.46*smoothstep(.01,.08,sunDot)+.35*smoothstep(.52,.59,sunDot));
 vec3 col=base*mix(vec3(.53,.63,.72),vec3(1.05,1.015,.95),tone)+vec3(.035,.044,.05)*(1.-tone);
 col+=.034*(wash-.5)+.024*(grain-.5)*detail;
 if((T==13.||T==15.)&&abs(n.y)<.1){
   // Vertical pressed ribs and a blurred sky/ground reflection in the zinc.
   float across=dot(P.xz-origin.xz,vec2(n.z,-n.x));
   float phase=across*8.4;
   float fade=1.-smoothstep(.12,.6,fwidth(phase));
   float rib=fract(phase)-.5;
   float bevel=(1.-smoothstep(.035,.105,abs(rib)))*fade;
   vec3 reflected=reflect(-v,normalize(n+vec3(n.z,0.,-n.x)*rib*bevel*5.));
   float sky=smoothstep(-.32,.42,reflected.y+local.y*.62);
   vec3 sheen=mix(vec3(.39,.43,.37),vec3(.85,.91,.98),sky);
   float streak=noise(vec2(across*19.,P.y*.8))-.5;
   col=mix(col,sheen,.53)+.09*streak*detail+bevel*(rib>0.?.17:-.19);
   col+=vec3(.25,.21,.17)*pow(max(0.,dot(reflected,s)),24.);
 }
 if(T==78.&&local.z>.499)col=texture(fishingSheet,vec2(.5+local.x,.25-.498*local.y)).rgb;
 bool fishingSign=T==79.&&local.z>.499;
 if(fishingSign||(T==80.&&local.z>.499))
   col=texture(fishingSheet,vec2(.5+local.x,(T==79.?.625:.875)-.248*local.y)).rgb;
 if(T==83.&&local.z<-.499){
   vec2 hole=fract((local.xy+.5)*vec2(96.,20.))-.5;
   col=vec3(.94-.57*(1.-smoothstep(.07,.12,length(hole)))*detail);
 }
 if(T==77.&&abs(local.z)>.499)col=texture(chapelSheet,vec2(.5+local.x,.5-local.y)).rgb;
 if(T==67.||T==68.){
   vec2 tile=vec2(dot(P.xz,vec2(.97014,-.24254))/.226,dot(P.xz,vec2(.24254,.97014))/.32);
   vec2 f=fract(tile);
   col*=mix(1.,(.94+.13*sin(f.x*6.283)+.12*hash(floor(tile)))*(.61+.39*smoothstep(0.,.13,f.y)),1.-smoothstep(20.,50.,dist));
 }
 if((T==72.||T==73.)&&abs(local.z)>.499)col=texture(marketAtlas,vec2(.5+local.x,(T-72.+.5-local.y)*.5)).rgb*.87;
 if(T==52.||T==53.||T==71.){
   vec2 panel=abs(local.xz);
   vec2 line=abs(fract(local.xz*vec2(10.,6.)+.5)-.5);
   col=mix(vec3(.085,.19,.33),vec3(.21,.41,.58),.55+.4*local.z);
   if(max(line.x,line.y)>.47&&dist<24.)col+=.12;
   col=mix(col,vec3(.69,.75,.78),smoothstep(.455,.49,max(panel.x,panel.y))*(1.-smoothstep(30.,95.,dist)));
 }
 if(T==60.||T==63.){
   vec2 wire=vec2(dot(P.xz,vec2(n.z,-n.x)),P.y);
   if(T==63.)wire=mat2(.9,.9,-.9,.9)*wire;
   vec2 d=abs(fract(wire/.125)-.5);
   vec2 footprint=max(fwidth(wire/.125),vec2(.001));
   float gauge=T==63.?.084:.048;
   vec2 lines=clamp((gauge*.5-d)/footprint+.5,vec2(0.),min(vec2(1.),gauge/footprint));
   lines=mix(lines,vec2(gauge),smoothstep(vec2(.45),vec2(1.),footprint));
   opacity=(1.-(1.-lines.x)*(1.-lines.y))*(1.-smoothstep(42.,98.,dist));
   if(dot(N,eye-P)<=0. || opacity<.002)discard;
   col=C*.84;
 }
 if(T>=64.&&T<=66.&&abs(local.z)>.499){
   vec2 st=vec2(.5-local.x,(T-64.+.5-local.y)*.333333);
   col=texture(entranceAtlas,st).rgb*.95;
 }
 if(T==61.||T==62.){
   vec2 st=vec2((local.x+.5)*.5+(T==62.?.5:0.),local.z+.5);
   col=texture(orlikAtlas,st).rgb*(.95+.07*grain+.05*wash);
 }
 if(T==54.){
   float sky=smoothstep(.04,.65,reflect(-v,n).y+.06*noise(P.xz*.35));
   col=mix(vec3(.045,.215,.247),vec3(.39,.73,.81),sky);
   col+=.062*sin(uv.x*1.27)+.05*noise(uv*.7);
 }
 if((T==55.||T==56.)&&abs(local.z)>.499){
   float ty=T==55.?(.5-local.y)*.68:.7+(.5-local.y)*.3;
   col=texture(nemoSheet,vec2(.5-local.x,ty)).rgb*.91;
 }
 if(T==57.){
   vec2 cell=abs(fract(uv*4.)-.5);
   col=vec3(.19,.62,.75)+.085*noise(uv*1.2+waterTime*.27);
   if(max(cell.x,cell.y)>.465&&dist<18.)col+=.09;
 }
 if(T==58.){
   vec2 w=P.xz;float t=waterTime;
   float a=noise(w*vec2(.7,2.4)+vec2(.29*t,.53*t));
   float b=noise(w*vec2(1.7,4.7)-vec2(.34*t,.32*t));
   float shine=pow(1.-clamp(v.y,0.,1.),3.);
   float glint=smoothstep(.6,.91,a*.58+b*.42);
   col=mix(vec3(.01,.56,.77),vec3(.44,.85,.98),.22*a+.54*shine)+vec3(.39)*glint;
   col+=.13*pow(1.-abs(a-b),20.);
 }

 if(T==4.||T==91.)col=mix(col,base,.62);
 vec3 signColor=col;
 ${districtIllumination}
 if(fishingSign)col=mix(col,signColor*vec3(1.05,.99,.84),night);
 // B394 frontage in render coordinates, with the same axes as fishingLocal.
 vec2 fishDelta=P.xz-vec2(-478.25,298.58);
 vec2 fish=vec2(dot(fishDelta,vec2(.19812,.98018)),dot(fishDelta,vec2(.98018,-.19812)));
 if(abs(fish.x)<4.59&&fish.y>.21&&fish.y<6.39&&P.y>3.26&&P.y<5.57){
   if(T!=80.&&T!=83.)col=base*(.87+.09*n.y)+.04;
   if(T==10.&&local.y>.499){
     vec2 grid=abs(fract(local.xz*vec2(16.,11.))-.5);
     col*=1.-.22*smoothstep(.475,.495,max(grid.x,grid.y))*detail;
   }
   if(T==11.)col=vec3(.96,.99,1.);
 }
 vec2 rel=P.xz+vec2(100.76,18.92);
 vec2 shop=vec2(dot(rel,vec2(.292372,.956305))+11.8,dot(rel,vec2(.956305,-.292372))+7.48);
 if(shop.x> -4.48&&shop.x<4.8&&shop.y>.01&&shop.y<10.&&P.y<6.45){
   if(T==10.){
     vec2 grid=fract(shop/.58);
     base*=1.-.24*(1.-smoothstep(.0,.022,min(grid.x,grid.y)))*(1.-smoothstep(6.,15.,dist));
   }
   col=base*(.84+.12*n.y+.09*cos(shop.x*2.1)*cos(shop.y*1.9))+.045;
   if(T==11.)col=vec3(1.,1.,.945);
 }
 if(T==12.){
   float paint=texture(graffiti,local.xy).a;
   vec3 cloth=C;
   if(C.b>C.r+.1)cloth+=.028*(hash(gl_FragCoord.xy)-.5);
   col=mix(col,mix(cloth,vec3(1.,.98,.91),paint)*(.69+.32*tone+.07*n.y),.33+.67*day);
 }
 frag=vec4(mix(col,haze,1.-exp(-mix(.000012,.000000035,smoothstep(70.,350.,eye.y))*dist*dist)),T==58.?mix(.48,.92,1.-clamp(v.y,0.,1.)):opacity);
 surface=vec4(n*.5+.5,T>=96.&&T<=98.?0.:T==58.?.5:(T==60.||T==63.)?0.:1.);
}`;
const quad=`#version 300 es
out vec2 uv;
void main(){
 uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
 gl_Position=vec4(uv*2.-1.,0.,1.);
}`;
const ink=`#version 300 es
precision highp float;
in vec2 uv;
uniform highp sampler2D paint,normals,zmap;
uniform vec4 spores[4];
uniform vec4 sporesB[4];
uniform float visionAge;
${districtSky}
out vec4 frag;
float distanceAt(vec2 t){return .18/(1.00008-texture(zmap,t).r);}
void main(){
 vec2 pixel=1./vec2(textureSize(paint,0));
 float t=visionAge;
 float strength=smoothstep(0.,2.8,t)*(1.-smoothstep(26.,30.,t));
 float aspect=pixel.y/pixel.x;
 vec2 centered=(uv-.5)*vec2(aspect,1.);
 float radius=length(centered);
 vec2 sampleUV=uv;
 if(strength>0.){
   float angle=strength*(.115*sin(t*.71)+.065*sin(t*.37+radius*5.)+.035*sin(8.*radius-1.6*t));
   vec2 spin=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*centered;
   spin/=1.+strength*(.07+.035*sin(t*2.-radius*9.))+abs(sin(angle))*max(aspect,1./aspect);
   sampleUV=.5+spin/vec2(aspect,1.);
 }
 vec4 c=texture(paint,sampleUV);
 vec3 n=texture(normals,sampleUV).rgb;
 float z=distanceAt(sampleUV),edge=0.;
 vec2 screen=(sampleUV-.5)*vec2(aspect,1.)/lens;
 vec3 sky=vec3(0.);
 if(c.a<1.)sky=skyColor(normalize(viewForward+viewRight*screen.x+viewUp*screen.y));
 vec3 color=mix(sky,c.rgb,c.a);
 for(int i=0;i<4;i++){
   vec2 off=i<2?vec2(i==0?1.:-1.,0.):vec2(0.,i==2?1.:-1.);
   vec2 t=sampleUV+off*pixel;
   float other=distanceAt(t);
   float seam=length(c.rgb-texture(paint,t).rgb);
   float crease=length(n-texture(normals,t).rgb);
   float border=smoothstep(.012,.06,(other-z)/z);
   float line=max(.82*smoothstep(.26,.66,crease),.72*smoothstep(.17,.55,seam));
   edge=max(edge,max(border,line*(other>=z?.92:.28)));
 }
 edge*=smoothstep(.76,.97,texture(normals,sampleUV).a)*c.a*(1.-.76*smoothstep(26.,135.,z));
 color=mix(color,vec3(.078,.12,.128),edge*.91);
 for(int i=0;i<4;i++){
   vec4 m=spores[i];
   if(m.w<=0.||z<m.z-.32)continue;
   float d=length((sampleUV-m.xy)*vec2(aspect,1.))/m.w;
   color+=vec3(1.,.51,.13)*(1.+solar.z*.65)*(.52*exp(-2.2*d*d)+.13*exp(-.51*d*d))*(1.-smoothstep(17.,28.,m.z));
 }
 for(int i=0;i<4;i++){
   vec4 m=sporesB[i];
   if(m.w<=0.||z<m.z-.32)continue;
   float d=length((sampleUV-m.xy)*vec2(aspect,1.))/m.w;
   color+=vec3(.78,.87,1.)*(.26*exp(-2.2*d*d)+.07*exp(-.51*d*d))*(1.-smoothstep(17.,28.,m.z));
 }
 if(strength>0.){
   vec3 axis=normalize(vec3(1.));
   float hue=1.42*sin(.62*t+radius*3.)+.7*sin(1.1*t-3.*sampleUV.y);
   vec3 shifted=color*cos(hue)+cross(axis,color)*sin(hue)+axis*dot(axis,color)*(1.-cos(hue));
   vec3 aura=.5+.5*cos(vec3(0.,2.1,4.2)+radius*12.-1.8*t+sampleUV.x*3.);
   vec2 split=.009*centered*strength;
   shifted.r+=.36*(texture(paint,sampleUV+split).r-c.r);
   shifted.b+=.36*(texture(paint,sampleUV-split).b-c.b);
   color=mix(color,shifted*1.14+.15*aura,.78*strength);
 }
 float paper=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 frag=vec4(color+.016*(paper-.5),1.);
}`;
function program(f,vertexSource=vs){
 let p=gl.createProgram();
 for(let [type,src] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,f]]){
 let sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(p,sh)}
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p
}
function init(){
 const renderActors=createActorMesh();
 const renderHero=makeHero();
 const renderDrone=createDroneMesh();
 const main=program(fs),light=program('#version 300 es\nprecision highp float;flat in float T;void main(){if(T==60.||T==63.)discard;}');
 batches.push([0,0,0,1,1,1,.4,.5,.3,0,1],[0,0,0,1,1,1,.34,.36,.39,0,0]);
 batches.push([-39.45,1.80,427.28,56,.012,25,0,.7,.92,-28*rad,58]);
 batches.push(netBatch);
 // Static triangle groups share the normal lighting and depth passes.
 const custom=[...churchSurfaces.entries()];
 batches.splice(7,0,...custom.map(([hex])=>[0,0,0,1,1,1,...hex.match(/../g).map(v=>parseInt(v,16)/255),0,0]));
 let refreshing=false;
 const buildingBuffers=[];
 let meshes=batches.map((instances,index)=>{
 const k=index>=7?0:index%3,dynamic=index===3||index===4;
 let instanceBuffer;
 let vertices=[],vao=gl.createVertexArray();gl.bindVertexArray(vao);
 function vertex(n,p=n){vertices.push(...p.map(x=>x*.5),...n)}
 if(custom[index-7])vertices=custom[index-7][1];else if(index===5||index===6)vertices=index===5?landVertices:roofVertices;else if(k===2){
   for(let i=0;i<9;i++){
     let a=i*2.4,c=Math.cos(a),s=Math.sin(a),l=.35+.055*i;
     for(let [r,t,y] of [[.18,-.088,0],[.18,.088,0],[l,0,1.05+.85*Math.sin(i+1)**2]])
       vertex([c*.6,.8,s*.6],[r*c-t*s,y,r*s+t*c])
   }
 }else for(let i=0;i<6;i++)for(let j=0;j<(k?10:1);j++)for(let [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
 if(k){let a=(i+u)*Math.PI/6,b=(j+v)*Math.PI/5;vertex([Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)])}
 else{let n=[0,0,0],l=i%3;n[l]=i<3?1:-1;let p=n.slice();p[(l+1)%3]=2*u-1;p[(l+2)%3]=2*v-1;vertex(n,p)}}
 function buffer(data){instanceBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,instanceBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW)}
 buffer(vertices);for(let i=0;i<6;i++){if(i==2)buffer(instances);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i==5?2:3,gl.FLOAT,false,i<2?24:44,(i<2?i:i-2)*12);gl.vertexAttribDivisor(i,i<2?0:1)}
 if(index<2)buildingBuffers[index]=instanceBuffer;
 return ()=>{
   if(!instances.length)return;
   gl.bindVertexArray(vao);
   if(dynamic||refreshing&&index<2){
     gl.bindBuffer(gl.ARRAY_BUFFER,instanceBuffer);
     gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(instances),gl.STREAM_DRAW)
   }
   gl.drawArraysInstanced(gl.TRIANGLES,0,vertices.length/6,instances.length/11)}
 });
 // One instance contains 11 floats. Update only the spans occupied by a moving gate.
 function syncGarageDoors(){
   for(const g of garages){
     if(g.open===(g.renderedOpen??0))continue;
     const swing=garageSwing(g),a=g.dir-Math.PI;
     const spans=[];
     for(const {batch,offset,u,v} of g.parts){
       const side=u<0?-1:1,hinge=side*(g.width/2-.08),angle=a-side*swing;
       const c=Math.cos(angle),s=Math.sin(angle),data=batches[batch];
       data[offset]=(g.x-470)*scale+hinge*Math.cos(a)+(u-hinge)*c-v*s;
       data[offset+2]=(g.z-310)*scale+hinge*Math.sin(a)+(u-hinge)*s+v*c;
       data[offset+9]=angle;
       spans[batch]??={start:offset};
       spans[batch].end=offset+11
     }
     spans.forEach(({start,end},batch)=>{
       gl.bindBuffer(gl.ARRAY_BUFFER,buildingBuffers[batch]);
       gl.bufferSubData(gl.ARRAY_BUFFER,start*4,new Float32Array(batches[batch].slice(start,end)))
     });
     g.renderedOpen=g.open
   }
 }
 const netDraw=meshes.pop();
 const waterDraw=meshes.pop();
 gl.enable(gl.DEPTH_TEST);
 let tex=gl.createTexture(),D=gl.TEXTURE_2D;gl.bindTexture(D,tex);gl.texStorage2D(D,1,gl.DEPTH_COMPONENT24,4096,4096);
 for(let [key,val] of [['MIN_FILTER',gl.LINEAR],['MAG_FILTER',gl.LINEAR],['COMPARE_MODE',gl.COMPARE_REF_TO_TEXTURE],['WRAP_S',gl.CLAMP_TO_EDGE],['WRAP_T',gl.CLAMP_TO_EDGE]])gl.texParameteri(D,gl['TEXTURE_'+key],val);
 const shadowBuffer=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,shadowBuffer);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,D,tex,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 const outline=program(ink,quad),target=gl.createFramebuffer();
 const layers=['paint','normals','zmap'].map((name,i)=>{
   gl.useProgram(outline);gl.uniform1i(gl.getUniformLocation(outline,name),i+1);
   gl.activeTexture(gl.TEXTURE1+i);
   let layer=gl.createTexture();gl.bindTexture(D,layer);
   gl.texParameteri(D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
   gl.texParameteri(D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
   gl.texParameteri(D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   return layer
 });
 gl.useProgram(main);
 for(let [unit,name,source] of [[4,'streets',ground],[5,'lettering',signs],[6,'graffiti',backPrint()],[7,'policeSheet',patrolDecals()],[8,'civicSheet',civicSigns()],[9,'nemoSheet',nemoLabels()],[10,'orlikAtlas',courtAtlas()],[11,'entranceAtlas',entranceSigns()],[12,'marketAtlas',marketArtwork()],[13,'chapelSheet',chapelPoster()],[14,'rescueSheet',rescueAtlas()],[15,'fishingSheet',fishingMural()]]){
   gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(D,gl.createTexture());
   gl.texImage2D(D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
   gl.texParameteri(D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.texParameteri(D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   gl.generateMipmap(D);gl.uniform1i(gl.getUniformLocation(main,name),unit)
 }
 let lastSun=[-.5,1,.4];
 daylight.shadows=dir=>{
   lastSun=dir;
   gl.bindFramebuffer(gl.FRAMEBUFFER,shadowBuffer);gl.viewport(0,0,4096,4096);
   gl.useProgram(light);gl.enable(gl.DEPTH_TEST);
   gl.uniform1i(gl.getUniformLocation(light,'shadow'),1);
   gl.uniform3fv(gl.getUniformLocation(light,'shadowDir'),dir);
   gl.clear(gl.DEPTH_BUFFER_BIT);
   meshes.forEach((draw,i)=>{if(i!==3&&i!==4)draw()});
   gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 };
 daylight.collect();
 mapEditor.refresh=groundChanged=>{
   minimap.invalidate();
   if(groundChanged){
     gl.activeTexture(gl.TEXTURE4);
     gl.texImage2D(D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,ground);
     gl.generateMipmap(D)
   }
   daylight.collect();refreshing=true;daylight.shadows(lastSun);refreshing=false
 };
 let width=0,height=0;
 gl.clearColor(0,0,0,0);
 let lastView;
 daylight.preview=()=>{if(lastView)draw([...lastView.eye],lastView.y,lastView.p)};
 return (eye,y,p)=>{
 lastView={eye:[...eye],y,p};
 projectHit(eye,y,p);
 eye[1]+=elevation(eye[0]/scale+470,eye[2]/scale+310);
 if(!mapEditor.active&&!fly)eye[1]+=churchGround(x,z)-elevation(x,z);
 syncGarageDoors();
 daylight.frame(eye);
 gl.bindFramebuffer(gl.FRAMEBUFFER,target);
 if(canvas.width!==width||canvas.height!==height){
   width=canvas.width;height=canvas.height;
   layers.forEach((layer,i)=>{
     gl.activeTexture(gl.TEXTURE1+i);gl.bindTexture(D,layer);
     gl.texImage2D(D,0,i===2?gl.DEPTH_COMPONENT24:gl.RGBA8,width,height,0,i===2?gl.DEPTH_COMPONENT:gl.RGBA,i===2?gl.UNSIGNED_INT:gl.UNSIGNED_BYTE,null);
     gl.framebufferTexture2D(gl.FRAMEBUFFER,i===2?gl.DEPTH_ATTACHMENT:gl.COLOR_ATTACHMENT0+i,D,layer,0)
   });
   gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Nie udało się utworzyć bufora konturów')
 }
 gl.useProgram(main);gl.enable(gl.DEPTH_TEST);daylight.bind(main,false);
 let c=Math.cos(y),s=Math.sin(y),a=Math.cos(p),b=Math.sin(p);
 for(let [key,val] of Object.entries({eye,right:[c,0,s],forward:[s*a,b,-c*a],up:[-s*b,a,c*b]}))gl.uniform3fv(gl.getUniformLocation(main,key),val);
 gl.uniform1f(gl.getUniformLocation(main,'aimZoom'),throwing.zoom);
 gl.viewport(0,0,canvas.width,canvas.height);gl.uniform1f(gl.getUniformLocation(main,'aspect'),canvas.width/canvas.height);
 buildTraffic(eye);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);meshes.forEach(draw=>draw());
 gl.uniform1i(gl.getUniformLocation(main,'bicycle'),1);
 if(!mapEditor.active){renderActors(eye);renderDrone(eye)}
 gl.uniform1i(gl.getUniformLocation(main,'bicycle'),0);
 gl.uniform1i(gl.getUniformLocation(main,'playerMesh'),1);
 if(!mapEditor.active)renderHero();
 gl.uniform1i(gl.getUniformLocation(main,'playerMesh'),0);
 gl.uniform1f(gl.getUniformLocation(main,'waterTime'),townTime);
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 waterDraw();gl.depthMask(false);netDraw();gl.depthMask(true);gl.disable(gl.BLEND);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);
 gl.useProgram(outline);daylight.bind(outline,true);
 gl.uniform3fv(gl.getUniformLocation(outline,'viewRight'),[c,0,s]);
 gl.uniform3fv(gl.getUniformLocation(outline,'viewUp'),[-s*b,a,c*b]);
 gl.uniform3fv(gl.getUniformLocation(outline,'viewForward'),[s*a,b,-c*a]);
 gl.uniform1f(gl.getUniformLocation(outline,'lens'),.74*throwing.zoom);
 gl.uniform1f(gl.getUniformLocation(outline,'skyTime'),townTime);
 if(mapEditor.active)sporeLight.fill(0);else projectMushrooms(eye,y,p);
 gl.uniform4fv(gl.getUniformLocation(outline,'spores[0]'),sporeLight);
 if(mapEditor.active)batonLight.fill(0);else projectBatons(eye,y,p);
 gl.uniform4fv(gl.getUniformLocation(outline,'sporesB[0]'),batonLight);
 gl.uniform1f(gl.getUniformLocation(outline,'visionAge'),mapEditor.active?31:townTime-visionStart);
 gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);
 minimap.render(y)
 }
}
