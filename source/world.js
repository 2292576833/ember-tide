import * as T from 'three'
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import {FullScreenQuad} from 'three/examples/jsm/postprocessing/Pass.js'
export const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
export const sat=x=>Math.min(1,Math.max(0,x))
const V=T.Vector3, U=value=>({value})
const shared=`
uniform float clock,dist,storm,dawn,midnight;
uniform sampler2D nt;
uniform vec3 sun;
float hash(vec2 p) {vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float lin(vec2 p){return texture2D(nt,(p+.5)/512.).x;}
float noise2(vec2 p) {
    vec2 f=fract(p);return lin(floor(p)+f*f*(3.-2.*f));
}
float fbm(vec2 p) {
    float sum=0.,a=.50;
    for(int i=0;i<7;i++){
        sum+=a*noise2(p);
        p=mat2(1.7,1.22,-1.22,1.7)*p+13.53;
        a*=.515;
    }
    return sum;
}
float sq(float a){return a*a;}
float sat(float a){return clamp(a,0.,1.);}
vec3 air(vec3 d){
    float k=pow(sat(dot(d,sun)),6.);
    vec3 horizon=mix(vec3(.19,.35,.405),vec3(1.28,.50,.193),k);
    horizon=mix(horizon,vec3(.065,.23,.32)+k*vec3(.106,.115,.154),storm);
    horizon+=dawn*k*vec3(.49,.026,.012);
    return mix(horizon,mix(vec3(.022,.071,.117),vec3(.075,.225,.253),k)+vec3(.024,.04,.056)*storm,midnight);
}
`
const skyFS=shared+`
varying vec3 dir;
void main(){
 vec3 d=normalize(dir);
 vec3 s=normalize(sun);
 vec2 a=vec2(atan(d.x,-d.z),asin(d.y));
 vec2 local=vec2(dot(d,normalize(cross(s,vec3(0,1,0)))),0.);
 local.y=dot(d,cross(normalize(cross(s,vec3(0,1,0))),s));
 float r=length(local)+max(-dot(d,s),0.);
 float sunR=.122+.035*dawn;
 float rr=r/sunR;
 float side=max(dot(d,s),0.);
 float hot=pow(side,6.);
 float ang=atan(local.y,local.x);
 float h=max(0.,d.y);
 float t=clock*.014;
 vec3 gold=mix(vec3(1.,.275,.052),vec3(.36,.72,1.),storm);
 gold=mix(gold,vec3(1.,.134,.018),dawn);
 vec3 col=mix(vec3(.019,.088,.14),vec3(.003,.011,.037),sat(h*1.65));
 col=mix(col,air(d),exp(-h*6.0));
 col+=hot*gold*.45*(1.-.9*storm);
 col+=gold*.75*exp(-abs(rr-1.)*1.58)*side;
 vec2 st=a*530.;
 float stars=hash(floor(st));
 col+=smoothstep(.993,1.,stars)*exp(-11.*dot(fract(st)-.5,fract(st)-.5))*smoothstep(.16,.53,h)*1.4;
 // Embers and fine polar filaments in the solar corona
 vec2 axis=normalize(local+.00001);
 float fire=fbm(axis*14.+t*2.+rr*4.);
 float edge=rr-1.;
 float q=abs(edge);
 float plumes=noise2(axis*65.+t*8.)*.3+.7*fire;
 col+=gold*min(4.,.033/(.012+q))*(1.+3.*plumes)*side;
 col+=gold*pow(plumes,3.)*exp(-q*2.)*2.6*side;
 float rim=abs(edge-.007*fire);
 col+=vec3(1.,.77,.42)*(.035/(.004+rim))*exp(-rim*16.)*side;
 float ring=1.-smoothstep(.995,1.003,rr);
 vec3 disk=mix(vec3(.002,.005,.010),vec3(.065,.021,.012),pow(sat(rr),4.));
 disk+=gold*pow(sat(rr),65.)*(fire*2.+.35);
 col=mix(col,disk,ring*step(0.,side));
 col+=vec3(1.,.62,.235)*(.3+4.*pow(max(0.,dot(axis,vec2(.636,-.772))),160.))*exp(-sq((edge-.003)/.018))*2.;
 // Broken orbital arcs
 vec2 orbit=mat2(.947,-.321,.321,.947)*local;
 float band=length(orbit*vec2(.75,3.36));
 float tr=abs(band-.435);
 float arc=exp(-tr*390.)*.36+exp(-abs(band-.455)*680.)*.8+exp(-abs(band-.55)*440.)*.16;
 col+=gold*arc*(.52+noise2(vec2(ang*17.,8.)))*smoothstep(-.04,.18,rr-1.);
 // Windswept scalloped clouds with backlit edges
 vec2 p=vec2(a.x*2.1,(a.y-.12)*5.5);
 p.x+=sin(p.y*.8)*.27+t*.22;
 p.y+=.28*sin(2.4*a.x+.42);
 float vap=fbm(p*.8+10.);
 vec2 warp=vec2(vap,fbm(p*1.24-6.2))-.5;
 float n=fbm(p*1.88+warp*1.84+vec2(7.8,-1.1));
 float whisp=fbm(p*vec2(1.7,5.8)+warp*1.3+.5);
 float cl=n*.65+vap*.35+.16*(whisp-.5);
 cl-=.36*(1.-smoothstep(.105,.4,r))*side;
 cl+=.04*storm;
 float cover=smoothstep(.435,.615,cl);
 float shade=smoothstep(.44,.67,cl);
 vec3 dark=vec3(.006,.022,.042)*(.6+whisp)+vec3(.022,.03,.045)*(.6+hot);
 vec3 light=mix(vec3(.22,.29,.37),gold*(1.5+vap),hot);
 vec3 cloud=mix(light,dark,sqrt(shade));
 cloud+=gold*pow(1.-shade,4.)*hot;
 cloud+=gold*hot*(.23+.52*pow(1.-smoothstep(.0,.18,h),2.))*(1.-.9*storm);
 col=mix(col,cloud,cover);col*=1.-.38*storm;
 // Thin clouds cross the face of the eclipse
 vec2 low=vec2(a.x*2.5+t*.76, a.y*29.+sin(a.x*6.7)*.3);
 float fil=fbm(low+7.5);
 col=mix(col,air(d)*.64,smoothstep(.54,.74,fil)*(.45-smoothstep(.07,.37,h)*.41));
 col=mix(col,air(d),.91*exp(-h*23.));
 if(midnight>.001){
   vec3 teal=vec3(.04,.86,.62),ice=vec3(.36,.78,1.18);
   vec3 deep=mix(vec3(.0017,.004,.022),air(d),exp(-h*7.5));
   vec2 pos=a*vec2(3.25,4.16);
   float mist=fbm(pos+warp*.73);
   deep+=vec3(.034,.061,.132)*pow(mist*1.44,3.)*.64;
   deep+=pow(hot,2.)*vec3(.025,.084,.107);
   vec2 st2=a*269.;
   float dot2=hash(floor(st2));
   vec2 fs=fract(st2)-.5;
   deep+=vec3(.75,.95,1.2)*smoothstep(.984,1.,dot2)*exp(-18.*dot(fs,fs));
   deep+=smoothstep(.976,1.,stars)*exp(-13.*dot(fract(st)-.5,fract(st)-.5))*.8;
   // Curved polar light curtains with sheared filament noise
   for(int j=0;j<3;j++){
      float J=float(j);
      float ax=a.x*2.4+J*2.3+.4*sin(1.4*a.x+J+t*.45);
      float v=.05*sin(4.*ax+t*.37)+.072*sin(2.42*ax-t)+.037*sin(7.*ax+t*.54)+.016*noise2(vec2(ax*19.,t*.75));
      float dy=a.y-(.148+J*.083+v);
      float veil=smoothstep(-.069,.022,dy)*exp(-abs(dy)*(7.1+J));
      float f=ax+dy*1.61+sin(dy*5.+J)*.13;
      float ray=.26+.34*noise2(vec2(f*44.+t*7.,J+.25*t))+.41*noise2(vec2(f*111.,J+t*.19));
      vec3 tint=mix(teal,vec3(.16,.31,1.),smoothstep(.044,.225,dy));
      if(j==1)tint=mix(vec3(.023,.49,.91),vec3(.31,.16,.71),smoothstep(.02,.24,dy));
      deep+=tint*ray*ray*veil*(.24+.77*pow(noise2(vec2(5.*ax+t*.35,1.1)),1.2))*(1.25-.51*storm);
   }
   deep+=ice*arc*.42;
   deep=mix(deep,vec3(.016,.044,.074)+ice*hot*.091,cover*.48);
   float lit=sat(dot(axis,normalize(vec2(-.47,.78)))*.63+.33);
   vec3 moon=vec3(.004,.018,.047)+ice*pow(sat(rr),7.)*.143;
   float textureL=fbm(local*52.+warp*.91);
   moon+=vec3(.12,.23,.22)*pow(textureL,3.2)*lit;
   moon+=ice*(.19+lit*2.)*exp(-sq((edge+.01)/.024));
   deep+=ice*.052/(.034+q)*(.34+lit)*side;
   deep=mix(deep,moon,ring*step(0.,side));
   deep+=vec3(.17,1.,.97)*.52*exp(-sq(edge/.015));
   deep=mix(deep,air(d),.77*exp(-h*20.));
   col=mix(col,deep,midnight);
 }
 // Farthest coastal mountain profiles
 for(int i=0;i<3;i++){
    float v=float(i);
    float ridge=fbm(vec2(a.x*(7.+v*3.)+v*45.,v*4.7));
    float mn=(ridge-.29)*(.38-.067*v)*(.3+.85*smoothstep(.05,.85,abs(a.x)));
    col=mix(col,air(d)*(.7-.20*v)+vec3(.015,.045,.068),1.-smoothstep(mn-.001,mn+.001,d.y));
 }
 if(d.y<-.082)col=vec3(.017,.075,.09);
 gl_FragColor=vec4(col,1.);
}`
const skyVS=`varying vec3 dir;
void main(){dir=position;vec4 pos=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=pos.xyww;}`
const waterVS=shared+`
varying vec3 wp;
varying float sea;
float wave(vec2 p) {
    p.y-=dist;
    return .16*sin(p.x*.86+p.y*.55+clock*1.75)+.105*cos(p.x*.74-p.y*.88+clock)+.36*noise2(p*.42+clock*.29)+1.36*(noise2(p*.13-clock*.16)-.5)-.26;
}
void main(){
  wp=mat3(modelMatrix)*position;
  wp.xz+=cameraPosition.xz;
  sea=wave(wp.xz);
  wp.y+=sea;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`
const waterFS=shared+`
varying vec3 wp;
varying float sea;
uniform mat4 mirrorVP;
uniform sampler2D mirror;
uniform vec3 craft;
uniform float velocity;
float field(vec2 p){
 vec2 q=vec2(p.x*.71,p.y);
 float w=noise2(q*.94+clock*.6)+.47*noise2(p*2.55-clock*.48);
 w+=.26*noise2(q*5.9+vec2(0.,clock));
 w+=.17*noise2(q*10.1-clock*.85);
 return w;
}
void main(){
 vec3 D=wp-cameraPosition;
 float len=length(D);
 D/=len;
 vec2 u=wp.xz-vec2(0.,dist);
 float sp=mix(.061,.3,smoothstep(18.,110.,len));
 vec2 v=u*.65;
 float w=field(v);
 vec2 slope=(vec2(field(v+vec2(sp,0.)),field(v+vec2(0.,sp)))-w)/sp;
 vec3 norm=normalize(cross(dFdx(wp),dFdy(wp)));
 norm=normalize(mix(norm,vec3(0,1,0),.66)+vec3(slope.x,0.,slope.y)*(.105+.05*storm));
 float a=sat(dot(-D,norm));
 vec3 R=reflect(D,norm);
 vec4 uv=mirrorVP*vec4(wp.x,0.,wp.z,1.);
 vec2 suv=uv.xy/uv.w*.5+.5;
 suv+=vec2(norm.x*.085,-norm.z*.15)+vec2(0.,sea*.023);
 vec3 refl=texture2D(mirror,clamp(suv,.001,.999)).rgb;
 float edge=smoothstep(.46,.51,max(abs(suv.x-.5),abs(suv.y-.5)));
 refl=mix(refl,air(D)*.32,edge);
 float skyshine=sat(dot(R,sun));
 float sunPath=sat(dot(normalize(vec3(R.x,.22,R.z)),sun));
 float f=.065+.88*pow(1.-a,3.8);
 vec3 deep=vec3(.002,.026,.043);
 vec3 water=mix(deep,vec3(.015,.172,.173),sat(.14+sea*.54+.1*w));
 water+=vec3(.011,.10,.122)*sat(1.35-w);
 water*=(1.-storm*.4)*(1.-.61*midnight);
 vec3 col=mix(water,refl*vec3(.8,.86,.9),f);
 col+=mix(vec3(1.,.4,.135),vec3(.11,.61,1.),midnight)*(pow(skyshine,220.)*.28+pow(skyshine,1400.)*2.9)*(.27+.73*sunPath);
 col+=vec3(.65,1.,1.)*smoothstep(.84,1.1,sea+.46*(w-.81))*.61;
 vec2 offset=wp.xz-craft.xz;
 col*=1.-exp(-.25*dot(offset,offset*vec2(.42,.19)))*.65*exp(-craft.y*.042);
 float trail=smoothstep(1.,5.,offset.y)*(1.-smoothstep(4.,16.,offset.y))*exp(-abs(abs(offset.x)-1.3-offset.y*.16)*1.8);
 col+=vec3(.023,.72,1.)*trail*(.8+velocity)*(.56+w*.4)*exp(-craft.y*.065);
 col=mix(col,air(D)*.64,smoothstep(90.,535.,len));
 gl_FragColor=vec4(col,1.);
}`
const finalFS=`
varying vec2 vUv;
uniform sampler2D sceneImage;
uniform float boost,impact,clock,arrival;
vec3 curve(vec3 x){return (x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);}
void main(){
 vec2 uv=vUv;
 vec2 d=uv-.5;
 float l=length(d);
 vec2 zoom=d*l*l*boost*.09;
 vec3 c=texture2D(sceneImage,uv).rgb;
 if(boost>.025){
    for(int i=1;i<6;i++) c+=texture2D(sceneImage,uv-zoom*float(i)*.2).rgb;
    c/=6.;
    c.b=mix(c.b,texture2D(sceneImage,uv-zoom).b,boost*.46);
 }
 c*=1.-.77*dot(d,d);
 c+=vec3(.035,.38,.52)*pow(l*1.3,4.)*boost;
 c+=vec3(.85,.033,.008)*l*l*impact;
 c=curve(c*1.03);
 c=mix(c,vec3(1.,.945,.83),arrival);
 c=pow(max(c,0.),vec3(.464));
 c+=.016*(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.54)-.5);
 gl_FragColor=vec4(c,1.);
}`
export function world(canvas){
 const renderer=new T.WebGLRenderer({canvas,alpha:false,powerPreference:'high-performance',antialias:false})
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.26,1300),mircam=cam.clone()
 const rnd=rng(1445),data=new Uint8Array(512*512)
 for(let j=0;j<data.length;j++)data[j]=rnd()*256
 const nt=new T.DataTexture(data,512,512,T.RedFormat)
 nt.minFilter=nt.magFilter=T.LinearFilter;nt.wrapS=nt.wrapT=T.RepeatWrapping;nt.needsUpdate=true
 const un={nt:U(nt),clock:U(0),dist:U(0),storm:U(0),dawn:U(0),midnight:U(0),sun:U(new V(.267,.198,-1).normalize()),velocity:U(0),craft:U(new V()),mirrorVP:U(new T.Matrix4()),impact:U(0),boost:U(0),arrival:U(0)}
 const skymat=new T.ShaderMaterial({vertexShader:skyVS,fragmentShader:skyFS,side:T.BackSide,uniforms:un,depthWrite:false})
 const sky=new T.Mesh(new T.BoxGeometry(2,2,2),skymat)
 sky.frustumCulled=false;sky.renderOrder=90
 scene.add(sky)
 const hdr=renderer.extensions.has('EXT_color_buffer_float')
 const fmt={type:hdr?T.HalfFloatType:T.UnsignedByteType}
 const envScene=new T.Scene()
 envScene.add(sky.clone())
 const envRT=new T.WebGLCubeRenderTarget(160,fmt), cube=new T.CubeCamera(.1,500,envRT)
 cube.update(renderer,envScene)
 scene.environment=envRT.texture; scene.environmentIntensity=.82
 const hemi=new T.HemisphereLight(0xd7f2ff,0x789fc1,1.06),sunLt=new T.DirectionalLight(0xffbf78,4.0), fill=new T.DirectionalLight(0xd6f7ff,1.66)
 sunLt.position.set(6,7,-16);fill.position.set(-9,14,7)
 scene.add(hemi,sunLt,fill)
 scene.fog=new T.FogExp2(0x90b3bd,.004)
 T.ShaderChunk.fog_pars_vertex+='\nvarying vec3 vSight;\n'
 T.ShaderChunk.fog_vertex+='\nvSight = (vec4(mvPosition.xyz,0.)*viewMatrix).xyz;\n'
 T.ShaderChunk.fog_pars_fragment+='\nvarying vec3 vSight;\n'
 T.ShaderChunk.fog_fragment=`
 #ifdef USE_FOG
 float fd=max(0.,vFogDepth-14.);
 float heat=smoothstep(.055,.145,fogColor.r);
 vec3 backlight=mix(vec3(.194,.316,.417),vec3(1.13,.426,.164),heat);
 backlight=mix(backlight,vec3(.056,.181,.225),1.-smoothstep(.012,.036,fogColor.r));
 vec3 atmo=mix(fogColor,backlight,pow(max(0.,dot(normalize(vSight),vec3(.21,.154,-.965))),7.));
 float mist=1.-exp(-fd*fogDensity*(.69+1.51*exp(-max(vSight.y+cameraPosition.y,0.)*.069)));
 gl_FragColor.rgb=mix(gl_FragColor.rgb,atmo,mist);
 #endif`
 const geometry=new T.BufferGeometry(),pos=[],indices=[]
 const cols=224,rows=208
 for(let i=0;i<=rows;i++){
    let z=22-i*.25-630*(i/rows)**5.4
    for(let j=0;j<=cols;j++){
       let p=2*j/cols-1
       pos.push(p*(46+Math.abs(z)*1.6)*(0.4+0.6*p*p),0,z)
       let n=i*(cols+1)+j
       if(i&&j)indices.push(n-cols-2,n-cols-1,n,n-cols-2,n,n-1)
    }
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));geometry.setIndex(indices)
 const mirror=new T.WebGLRenderTarget(8,8,fmt)
 const sea=new T.Mesh(geometry,new T.ShaderMaterial({uniforms:{...un,mirror:U(mirror.texture)},vertexShader:waterVS,fragmentShader:waterFS}))
 sea.frustumCulled=false;sea.renderOrder=70;scene.add(sea)
 const rt=new T.WebGLRenderTarget(8,8,fmt)
 const bloom=new UnrealBloomPass(new T.Vector2(8,8),.204,.46,1.1)
 const quad=new FullScreenQuad(new T.ShaderMaterial({vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:finalFS,uniforms:{...un,sceneImage:U(rt.texture)},depthWrite:false,depthTest:false}))
 const quality=scale=>{
    const res=Math.min(1.8,window.devicePixelRatio,Math.sqrt(2380000/(innerWidth*innerHeight)))*scale
    const w=Math.floor(innerWidth*res),h=Math.floor(innerHeight*res)
    renderer.setSize(w,h,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
    rt.samples=scale>=.9&&hdr?2:0;rt.setSize(w,h);mirror.setSize(Math.floor(w*.46),Math.floor(h*.46));bloom.setSize(w*.60,h*.60)
 }
 quality(1)
 const nightFog=new T.Color(.012,.054,.093),nightSun=new T.Color(.169,.81,1)
 const render=()=>{
    cam.updateMatrixWorld()
    sea.rotation.y=cam.rotation.y
    scene.fog.density=.00395+.002*un.storm.value
    scene.fog.color.setRGB(.15-.11*un.storm.value,.30-.172*un.storm.value,.346-.145*un.storm.value)
    sunLt.intensity=2.68-1.2*un.storm.value+un.dawn.value
    sunLt.color.setRGB(1.-un.storm.value*.68,.518+.15*un.storm.value,.184+.816*un.storm.value)
    hemi.intensity=1.06-.38*un.storm.value;fill.intensity=1.66-.48*un.storm.value
    if(un.midnight.value>.001){
       const n=un.midnight.value
       scene.fog.color.lerp(nightFog,n)
       sunLt.color.lerp(nightSun,n)
       fill.intensity*=1-.34*n;hemi.intensity*=1-.26*n
    }
    scene.environmentIntensity=.82-.48*un.midnight.value
    mircam.copy(cam);mircam.position.y*=-1;mircam.rotation.x*=-1;mircam.rotation.z*=-1
    mircam.updateMatrixWorld()
    un.mirrorVP.value.multiplyMatrices(mircam.projectionMatrix,mircam.matrixWorldInverse)
    renderer.setRenderTarget(mirror);sea.visible=false;renderer.render(scene,mircam);sea.visible=true
    renderer.setRenderTarget(rt);renderer.render(scene,cam)
    if(hdr)bloom.render(renderer,null,rt)
    renderer.setRenderTarget(null);quad.render(renderer)
 }
 return {scene,cam,un,render,quality,renderer}
}
