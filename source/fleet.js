import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {rng,sat} from './world'
const V=T.Vector3,C=T.Color, TAU=Math.PI*2, tmp=new T.Object3D()
export async function models(){
 const bytes=Uint8Array.from(atob(window.assets),c=>c.charCodeAt(0))
 window.assets=null
 const {scene}=await new GLTFLoader().parseAsync(bytes.buffer,'')
 const res={}
 for(const obj of scene.children){
   res[obj.name]=obj
   obj.traverse(c=>{
    if(!c.isMesh)return
    c.material.side=T.FrontSide
    if(c.material.name.includes('canopy')){c.material.envMapIntensity=2;c.material.roughness=.12}
   })
 }
 return res
}
function inst(scene,parent,max){
 const parts=[]
 parent?.updateMatrixWorld()
 parent?.traverse(m=>{
   if(!m.isMesh)return
   const a=new T.InstancedMesh(m.geometry,m.material,max)
   a.frustumCulled=false;a.count=0;a.instanceMatrix.setUsage(T.DynamicDrawUsage)
   scene.add(a)
   parts.push([a,m.matrixWorld.clone(),new T.Matrix4()])
 })
 return {
   reset(){for(const [a] of parts)a.count=0},
   put(x,y,z,s=1,ry=0,rz=0,rx=0,sy=s,sz=s){
     tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz,'YXZ');tmp.scale.set(s,sy,sz);tmp.updateMatrix()
     for(const [a,mat,q] of parts){if(a.count>=max)continue;a.setMatrixAt(a.count++,q.multiplyMatrices(tmp.matrix,mat));a.instanceMatrix.needsUpdate=true}
   }
 }
}
function crag(){
 let geo=new T.IcosahedronGeometry(1,1),rand=rng(153)
 const p=geo.attributes.position,col=[],clr=new C()
 for(let i=0;i<p.count;i++){
    let x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    let d=1+.17*Math.sin(x*6.53+y*13+z*8.)
    p.setXYZ(i,d*x+.17*y,d*y,d*z)
    if(i%3===0)clr.setScalar(.48+rand()*.52)
    col.push(clr.r,clr.g,clr.b)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
 geo.computeVertexNormals()
 return new T.Mesh(geo,new T.MeshStandardMaterial({color:0x243443,vertexColors:true,flatShading:true,roughness:.89,metalness:.12}))
}
export function scenery({scene,un},models){
 const stone=inst(scene,crag(),2400), pillar=inst(scene,models.Spire,72), temple=inst(scene,models.Temple,5)
 const rand=rng(728),coast=[],stones=[],isles=[]
 function island(x,z,h,th,angle){
   if(x>0&&z>90&&z<480&&x/z<.46)h=Math.min(h,.0045*z+.4);coast.push([x,z,h,angle,th])
   for(let i=0;i<24;i++){
     const dir=rand()*TAU,l=rand()*1.8+.2,sz=(rand()*.59+.24)*th,alt=sz*(.5+rand()*.9)
     stones.push([x+Math.cos(dir)*l*th,z+Math.sin(dir)*l*th,sz,alt,dir,rand()*.5])
   }
 }
 for(let side of [-1,1]){
   for(let i=0;i<28;i++){
     let z=30+i*49+rand()*29,x=side*(42+rand()*32),h=1.34+rand()**2*6.6
     if(i===0){x=side===1?44:-46;z=side===1?39:54;h=side===1?2.95:4.2}
     if(i===1&&side===1)h=1.85
     island(x,z,h,h*1.28+2,(rand()-.5)*.9)
   }
   for(let i=0;i<30;i++){
      let x=side*(95+rand()*220),z=rand()*1390,h=1.4+rand()**2*12
      if(x>0&&z>90&&z<600&&x/z<.45)h=Math.min(h,.006*z+.5);coast.push([x,z,h,rand(),h*1.01])
      for(let j=0;j<13;j++){
        const sz=rand()*11+6
        stones.push([x+rand()*39-20,z+rand()*44-22,sz,(h*.5+2)*sz*rand(),rand()*TAU,(rand()-.5)*.44])
      }
   }
   for(let i=0;i<28;i++){
     let z=rand()*1360, x=side*(58+rand()*173),y=20+rand()**2*91,s=1.0+rand()**2*8
     for(let k=0;k<14;k++){
        let a=k>0?s*(.07+rand()**2*.27):s
        isles.push([x+(k>0?s*(rand()-.5)*4.5:0),y+(k>0?s*(rand()-.5)*4:0),z+(k>0?s*(rand()-.5)*5:0),a,rand()*TAU])
     }
   }
 }
 const reaches=[1560,3227,3356,3455,5270,5443]
 const openSea=(x,z)=>{if(Math.abs(x)>210)return 1;let free=1;for(let d of reaches)free=Math.min(free,sat((Math.abs(z-d)-138)/97));return free}
 const cycle=(x,r)=>(x+85+r*12)%r-85
 return (travel,time,home)=>{
    stone.reset();pillar.reset();temple.reset()
    for(let [x,s,h,r,w] of coast){
       const z=cycle(s-travel,1390)
       if(z< -20||z>670||Math.abs(x)>z*1.9+60)continue
       let tilt=.03*Math.sin(s*4.71)
       if(s>115&&Math.cos(s*14)>.8)tilt+=.23
       const shrink=x>0&&s>160&&x/s<.56&&s<720?Math.min(1,.005*s/h):1;const clear=openSea(x,z+travel)
       const height=Math.min(h*shrink,1.78+clear*13)
       pillar.put(x,-1.2,-z,height,r,tilt)
    }
    for(let [x,s,w,h,r,b] of stones){
       const z=cycle(s-travel,1390)
       if(z< -24||z>590||Math.abs(x)>z*1.86+70)continue
       if(Math.abs(x)<25+w*1.21)continue
       stone.put(x,-1.3,-z,w,r,b,b*.45,Math.min(h,12+openSea(x,travel+z)*150),w*1.2)
    }
    for(let [x,y,s,w,r] of isles){
       const z=cycle(s-travel*.83,1360)
       if(z< -10||z>554||Math.abs(x)>z*1.8+40)continue
       if(openSea(x,s+Math.round((travel*.83-s)/1360)*1360+travel*.17)<.7&&Math.abs(x)<170)continue
       if((x>0&&s>100&&s<640&&x/s<.56&&y/s>.058&&y/s<.37)||(s>180&&x/s>-.14&&x/s<.14))continue
       stone.put(x,y+Math.sin(time*.4+r)*.87,-z,w,r+time*.044,r,.3,w*1.28)
    }
    for(const [s,w] of [[347,4.5],[1070,4.8],[2320,6.5],[2690,5.2],[4570,6.15],[5820,5.6],[6630,8.8]]){
       if(s-travel< -40||s-travel>850)continue
       temple.put(0,-2,travel-s,w)
    }
 }
}
function sprite(){
 const c=document.createElement('canvas');c.width=c.height=128
 const p=c.getContext('2d'),g=p.createRadialGradient(64,64,0,64,64,64)
 for(const [x,a] of [[0,1],[.1,.78],[.25,.36],[.51,.13],[1,0]])g.addColorStop(x,'rgba(255,255,255,'+a+')')
 p.fillStyle=g;p.fillRect(0,0,128,128)
 return new T.CanvasTexture(c)
}
const star=sprite()
export function glow(parent,color,w,h,alpha=1){
 const s=new T.Sprite(new T.SpriteMaterial({map:star,color,transparent:true,opacity:alpha,depthWrite:false,blending:T.AdditiveBlending,fog:false}))
 s.scale.set(w,h,1);parent.add(s);return s
}
export function craftFX(ship,scene){
 const plume=new T.Group();ship.add(plume)
 const flames=[]
 for(let side of [-1,1]){
   let x=side*1.25
   for(let i=0;i<2;i++){
     const geo=new T.CylinderGeometry(.34-i*.16,.01,1,20,1,true)
     geo.translate(0,-.5,0);geo.rotateX(-Math.PI/2)
     const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
       vertexShader:`varying float t;void main(){t=position.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
       fragmentShader:`varying float t; void main(){gl_FragColor=vec4(mix(vec3(.03,1.3,2.),vec3(.005,.23,1.),t),pow(clamp(1.-t,0.,1.),1.36));}`})
     const f=new T.Mesh(geo,m);f.position.set(x,.03,2.89);plume.add(f);flames.push(f)
   }
   glow(plume,0x32dfff,2.35,2.35,1).position.set(x,.03,3.1)
   glow(plume,0x46deff,4.8,.14,.95).position.set(x,.03,3.26)
 }
 const bubble=new T.Mesh(new T.SphereGeometry(4.4,40,24),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`varying float light;void main(){vec4 p=modelViewMatrix*vec4(position,1.);light=pow(clamp(1.-dot(normalize(-p.xyz),normalize(normalMatrix*normal)),0.,1.),2.6);gl_Position=projectionMatrix*p;}`,
   fragmentShader:`varying float light; uniform float k;uniform vec3 tint;void main(){gl_FragColor=vec4(tint,k*light*.86);}`,uniforms:{k:{value:0},tint:{value:new C()}}}))
 bubble.scale.y=.52;ship.add(bubble)
 const wakes=[]
 for(const side of [-1,1]){
   const g=new T.BufferGeometry(),idx=[],c=[]
   for(let j=0;j<=40;j++){
      for(let a=0;a<2;a++)c.push(.15,.85,1.55,(1-j/40)**1.7*.86)
      if(j>0){let t=j*2;idx.push(t-2,t-1,t,t,t-1,t+1)}
   }
   g.setIndex(idx);g.setAttribute('color',new T.Float32BufferAttribute(c,4))
   g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(41*6),3))
   let m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,fog:false}))
   m.frustumCulled=false;scene.add(m);wakes.push({side,m,path:[]})
 }
 return (t,vel,boost,impact,dt,active)=>{
    for(let [i,f] of flames.entries())f.scale.z=(1.6+vel*3.85+boost*4.6)*(1+Math.cos(t*47+i)*.075)*(i%2?.7:1)
    bubble.visible=boost+impact>.025
    bubble.material.uniforms.k.value=Math.max(boost*.57,impact)
    bubble.material.uniforms.tint.value.set(impact>.1?0xff3a18:0x46eeff)
    for(const {side,m,path} of wakes){
      m.visible=active
      if(!active){path.length=0;continue}
      ship.updateMatrixWorld()
      let head=new V(side*3.264,.419,3.425).applyMatrix4(ship.matrixWorld)
      if(path.length&&head.distanceTo(path[0])>3.74)path.length=0
      path.unshift(head);path.length=Math.min(path.length,41)
      let a=m.geometry.attributes.position
      for(let j=0;j<41;j++){
         let v=path[Math.min(j,path.length-1)],h=(.03+boost*.11)*(1-j/42)
         if(j&&j<path.length)v.z+=vel*dt*48
         a.setXYZ(j*2,v.x,v.y-h,v.z);a.setXYZ(j*2+1,v.x,v.y+h,v.z)
      }
      a.needsUpdate=true
    }
 }
}
export function raceMeshes(scene,models){
 const gates=inst(scene,models.Gate,6),shards=inst(scene,models.Shard,16)
 const bead=new T.Mesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:new C(4,1.95,.4)}))
 const beads=inst(scene,bead,200)
 const ring=new T.Mesh(new T.TorusGeometry(1,.012,5,64),new T.MeshBasicMaterial({color:new C(2.7,.01,.002),transparent:true,opacity:.86,blending:T.AdditiveBlending,depthWrite:false}))
 const rings=inst(scene,ring,24)
 const red=Array.from({length:12},()=>glow(scene,0xff1e03,8,8,.58))
 return (s,course)=>{
    gates.reset();shards.reset();beads.reset();rings.reset()
    red.forEach(g=>g.visible=false)
    if(!s.run)return
    for(const g of course.gates){
      const z=g.d-s.d
      if(z< -17||z>521)continue
      const passed=sat(-z/18)
      gates.put(g.x,g.y,-z,g.r*(1+passed*.5),0,.14*Math.sin(s.t*.57+g.i*3))
      if(z>3){
        for(let k=0;k<12;k++){
           const q=k*TAU/12+.45*s.t,r=g.r*.945
           beads.put(g.x+Math.cos(q)*r,g.y+Math.sin(q)*r,-z+.1,.07,q,q,.6,.13,.125)
        }
        const prev=course.gates[g.i-1]||{d:0,x:0,y:6.5}
        for(let k=0;k<14;k++){
           let u=(k+1)/15,b=u*u*(3-2*u),d=prev.d+(g.d-prev.d)*u-s.d
           if(d<6||d>250)continue
           beads.put(prev.x+(g.x-prev.x)*b,prev.y+(g.y-prev.y)*b-1.2,-d,.093,0,0,0,.093,.77)
        }
      }
    }
    let i=0
    for(const a of course.hazards){
       let z=a.d-s.d
       if(z< -7||z>335||a.dead)continue
       const r=a.r,x=a.x+a.drift*Math.sin(s.t*2.06+a.d),y=a.y+Math.sin(1.7*s.t+a.d)*.48
       shards.put(x,y,-z,r,s.t*.69+a.d,.34*Math.sin(a.d+s.t))
       rings.put(x,y,-z,r*1.23,.3*Math.sin(s.t*2+a.d),.42,s.t*1.7)
       if(i<red.length){let obj=red[i++];obj.visible=true;obj.position.set(x,y,-z+r*.82);obj.scale.setScalar(r*4.4)}
    }
 }
}
export function particles(scene){
 const rand=rng(2702),n=920,geo=new T.BufferGeometry()
 const p=new T.Float32BufferAttribute(new Float32Array(n*6),3),colors=new T.Float32BufferAttribute(new Float32Array(n*8),4)
 geo.setAttribute('position',p);geo.setAttribute('color',colors)
 const line=new T.LineSegments(geo,new T.LineBasicMaterial({vertexColors:true,blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false}))
 line.frustumCulled=false;scene.add(line)
 let v=[],cursor=360
 for(let i=0;i<360;i++)v.push({x:rand()*76-38,y:rand()*36,z:rand()*82-70,fi:rand(),r:rand()*TAU})
 function burst(x,y,z,col,count,r=4){
   for(let i=0;i<count;i++){
     let a=i*2.39996,b=rand()*8+3
     let px=Math.cos(a),py=Math.sin(a)
     v[cursor++]={x:x+px*r,y:y+py*r,z,dx:px*b,dy:py*b,dz:rand()*14-7,col,life:.4+rand()*.6}
     if(cursor===n)cursor=360
   }
 }
 function update(s,dt){
   for(let i=0;i<v.length;i++){
     let a=v[i],j=i*2
     if(i<360){
       a.z+=dt*(s.run?s.speed*.95:2+a.fi*3)
       if(a.z>13){a.z-=82;a.x=rand()*76-38}
       let x=a.x+Math.cos(s.t*.59+a.r),y=a.y+Math.sin(s.t*.59+a.r)
       let l=s.run?.23+s.flash*2.9:.094
       p.setXYZ(j,x,y,a.z);p.setXYZ(j+1,x+.018,y+.013,a.z-l)
       colors.setXYZW(j,1.8,1.05,.37,(.24+.76*a.fi)*sat((a.z+66)/30));colors.setXYZW(j+1,.91,.87,.6,0)
     }else{
       a.life-=dt
       if(a.life<0){colors.setW(j,0);colors.setW(j+1,0);continue}
       a.x+=a.dx*dt;a.y+=a.dy*dt;a.z+=(a.dz+s.speed*.32)*dt
       p.setXYZ(j,a.x,a.y,a.z);p.setXYZ(j+1,a.x-a.dx*.053,a.y-a.dy*.053,a.z-1.15)
       colors.setXYZW(j,...a.col,a.life);colors.setXYZW(j+1,...a.col,0)
     }
   }
   p.needsUpdate=colors.needsUpdate=true
 }
 return {burst,update}
}
