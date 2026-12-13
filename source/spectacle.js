import * as T from 'three'
import {rng,sat} from './world'
import {smooth} from './flight'
const V=T.Vector3,C=T.Color
// The normal basis follows the tail and fins, so that the moving scales catch the sunset.
const skin=`
uniform float tideTime;
vec3 pose(vec3 p){
  float z=p.z, b=max(z+1.35,0.);
  float w=max(abs(p.x)-1.6,0.)*(1.-smoothstep(4.,7.,z));
  float t=tideTime;
  float fin=.061*w*w*sin(t-w*.18-z*.09);
  float tail=.024*b*b*sin(t-z*.34);
  p.y+=tail+fin;
  p.x-=sign(p.x)*abs(fin)*w*.055;
  p.z-=.041*abs(tail)*b;
  p.z+=.045*fin*z;
  return p;
}
`
function sculpt(node,t){
 node.traverse(mesh=>{
    if(!mesh.isMesh)return
    const m=mesh.material=mesh.material.clone()
    m.onBeforeCompile=shader=>{
       shader.uniforms.tideTime=t
       shader.vertexShader=skin+shader.vertexShader.replace('#include <beginnormal_vertex>',`
        vec3 axis=abs(normal.x)<.81?vec3(1.,0.,0.):vec3(0.,1.,0.);
        vec3 u=normalize(cross(normal,axis)),v=cross(normal,u);
        vec3 basePose=pose(position);
        vec3 objectNormal=normalize(cross(pose(position+.012*u)-basePose,pose(position+.012*v)-basePose));`)
        .replace('#include <begin_vertex>', 'vec3 transformed=basePose;')
       shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`
        float df=max(0.,vFogDepth-43.);
        vec3 atm=mix(fogColor,vec3(1.04,.433,.144)*min(1.,fogColor.r*6.),pow(max(0.,dot(normalize(vSight),vec3(.24,.2,-.95))),6.));
        gl_FragColor.rgb=mix(gl_FragColor.rgb,atm,1.-exp(-df*fogDensity*(.42+smoothstep(210.,604.,df)*.96)));
       `)
    }
 })
}
function leviathans({scene},model){
 const pod=[0,1,2].map((k)=>{
   let node=model.clone(),t={value:0}
   sculpt(node,t)
   scene.add(node)
   return {node,t}
 })
 return s=>{
   for(const m of pod)m.node.visible=false
   if(!s.run)return
   function cross(k,origin,side,scale,h,z,slope,vel,lean,bank){
     const p=s.d-origin
     if(p< -610||p>420)return
     const {node,t}=pod[k]
     const phase=s.t*1.22+k*1.73
     const x=-side*p*vel,y=h+p*slope+Math.sin(phase)*2.35
     const rel=-z+p*(1-vel/Math.tan(lean))
     if(rel>scale*11||y<12)return
     node.visible=true
     t.value=phase+1.4
     node.scale.setScalar(scale)
     node.position.set(x,y,rel)
     node.rotation.set(slope+.08*Math.cos(phase),side*lean,bank+.12*Math.sin(.011*p+k),'YXZ')
   }
   cross(0,1400,1,8.65,53,160,.027,.59,1.09,.18)
   cross(0,3060,-1,8.9,61,167,.024,.62,1.26,-.23)
   cross(1,3190,-1,4.1,45,166,-.003,.54,1.19,-.42)
   cross(2,3290,-1,3.85,53,165,.035,.51,1.13,-.18)
   cross(0,5115,1,9.2,59,155,.021,.52,1.16,.2)
   cross(1,5260,1,5.45,51,183,-.005,.49,1.25,.24)
 }
}
function storms({scene,un}){
 const rand=rng(6246)
 const bolts=[],tint=new C(0x76c9ff)
 for(let k=0;k<4;k++){
   const group=new T.Group()
   let x=(k%2?1:-1)*(65+rand()*95),z=-(137+rand()*247)
   function segment(origin,tip,width,depth){
      let prev=origin,dir=tip.clone().sub(origin)
      const count=depth?24:12
      const path=[prev]
      for(let i=1;i<count;i++){
         let p=origin.clone().addScaledVector(dir,i/count)
         p.x+=(rand()-.5)*dir.length()*.093
         p.z+=(rand()-.5)*dir.length()*.122
         path.push(p)
         if(depth&&rand()<.17)segment(p,p.clone().add(new V((rand()-.5)*85,-26-rand()*25,(rand()-.5)*46)),width*.4,0)
         prev=p
      }
      path.push(tip)
      let g=new T.TubeGeometry(new T.CatmullRomCurve3(path),count, width,4,false)
      let mat=new T.MeshBasicMaterial({color:new C(4,7,12),transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false})
      group.add(new T.Mesh(g,mat))
   }
   segment(new V(x+76,145,z-12),new V(x,0,z),.42,1)
   scene.add(group)
   bolts.push(group)
 }
 const light=new T.DirectionalLight(tint,0);light.position.set(37,60,-41);scene.add(light)
 const drops=new T.BufferGeometry(),N=760,position=new T.BufferAttribute(new Float32Array(N*6),3)
 let rain=new T.LineSegments(drops,new T.LineBasicMaterial({color:new C(.47,.81,1),opacity:0,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 drops.setAttribute('position',position);scene.add(rain);rain.frustumCulled=false
 const rp=Array.from({length:N},()=>[rand()*102-51,rand()*48,rand()*92])
 return (s,reduce)=>{
    const wet=un.storm.value
    light.intensity=0
    for(let o of bolts)o.visible=false
    rain.visible=wet>.04&&!reduce
    if(!s.run||reduce||wet<.05)return
    const times=[2250,2688,3020,3585,3905]
    for(let i=0;i<times.length;i++){
       const u=(s.d-times[i])/40
       if(u<0||u>=1)continue
       const b=bolts[i%4],alpha=(.67+.33*Math.sin(u*16))*(1-u)**2
       b.visible=true;b.position.z=u*40
       light.intensity=2.4*alpha
       b.children.forEach(m=>m.material.opacity=alpha)
    }
    rain.material.opacity=wet*.14
    for(let i=0;i<N;i++){
      let [x,y,z]=rp[i]
      const py=(y+4800-s.t*29)%48,pz=(z+s.d)%92-77
      position.setXYZ(i*2,x,py,pz);position.setXYZ(i*2+1,x+.046,py+.71,pz-1.57)
    }
    position.needsUpdate=true
 }
}
function destination({scene,un},model){
 const iris=[model.clone(),model.clone(),model.clone()]
 const gate=new T.Group()
 gate.add(...iris);scene.add(gate)
 iris[0].scale.setScalar(25.1);iris[0].position.z=9
 iris[1].scale.setScalar(37.8);iris[1].position.z=-1
 iris[2].scale.setScalar(53.4);iris[2].position.z=-11
 const uniforms={clock:un.clock,midnight:un.midnight,open:{value:0}}
 const disc=new T.Mesh(new T.CircleGeometry(28,100),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
    uniform float clock,midnight,open;varying vec2 u;
    void main(){
       float a=atan(u.y,u.x),r=length(u);
       float w=sin(8.*a+22.*r-clock*2.1)*.5+.5;
       float fil=.55+.45*sin(a*61.+sin(a*11.)*1.9-6.*r+clock*5.);
       vec3 tint=mix(vec3(1.,.48,.11),vec3(.16,.95,1.),midnight);
       float fall=exp(-abs(r-.91)*6.)*(1.-smoothstep(.87,.997,r));
       vec3 rays=tint*(1.75*w+.74*fil+.33)*fall;
       rays+=tint*(.09+.24*smoothstep(.41,.88,r));
       gl_FragColor=vec4(rays,open);
    }`}))
 disc.position.z=8;gate.add(disc)
 return (s,reduce)=>{
   gate.visible=s.run&&s.d>5780
   if(!gate.visible)return
   const d=6630-s.d,spin=reduce?.022:.135
   gate.position.set(0,12,-d)
   iris[0].rotation.z=s.t*spin;iris[1].rotation.z=-s.t*spin*.74;iris[2].rotation.z=s.t*spin*.49
   gate.scale.setScalar(1+smooth((57-d)/57)*.44)
   uniforms.open.value=smooth((735-d)/318)
 }
}
export function pageant(o,m){
 const pod=leviathans(o,m.Whale),storm=storms(o),finale=destination(o,m.Dial)
 return (s,reduce)=>{pod(s);storm(s,reduce);finale(s,reduce)}
}
