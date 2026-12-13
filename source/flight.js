// Values in metres, seconds and local coordinates relative to the chase camera.
export const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
export const mix=(a,b,t)=>a+(b-a)*t
export const damp=(a,b,k,h)=>mix(a,b,1-Math.exp(-k*h))
export const smooth=p=>{p=clamp(p,0,1);return p*p*(3-2*p)}
export const PHASES=['落日海峡','雷暴长廊','日蚀之门']
export const NORTHERN=['星河浅滩','寒锋走廊','极夜天门']
export const FINISH=6630
export const TARGET=24
export const TURBO=3.15
const chart=[
  [0,7],[7,7],[13,10],[4,14],[-7,14],[-14,9],[-6,6],[6,7],[13,11],[8,17],
  [-4,16],[-14,12],[-9,7],[2,7],[0,12],
  [-12,17],[-15,9],[-4,6],[9,8],[14,16],[1,18],[-12,15],[-5,8],[9,6],[15,13],
  [4,18],[-11,14],[-14,6],[-3,8],[8,14],
  [14,8],[0,6],[-13,10],[-5,18],[9,16],[13,7],[-3,9],[-14,16],[0,18],[14,11],
  [4,6],[-12,9],[-8,16],[8,13],[0,8]
]
const northern=[
   [0,7],[-9,10],[-14,17],[-1,14],[13,7],[10,16],[-4,18],[-15,11],[-6,6],[8,11],
   [16,17],[1,14],[-15,8],[-4,14],[10,18],
   [15,9],[0,6],[-15,8],[-9,17],[7,15],[15,6],[-1,10],[-13,17],[3,18],[14,9],
   [0,6],[-15,11],[-4,18],[12,12],[6,6],
   [-10,9],[-14,18],[3,14],[15,7],[-1,7],[-16,16],[-2,12],[13,18],[3,8],[-13,6],
   [-6,15],[10,18],[14,7],[-3,12],[0,8]
]
export function course(expert=false){
 const gates=(expert?northern:chart).map(([x,y],i)=>({x,y,i,d:160+i*144,r:(expert?[6.25,5.64,5.13]:[7.1,6.45,5.95])[Math.floor(i/15)]}))
 const hazards=[]
 const place=(d,x,y,r)=>{
    if(Math.abs(x)>22||y<2.6||y>21.8)return
    hazards.push({x,y,r,d,dead:false,drift:expert?1.48:0})
 }
 for(let i=2;i<gates.length;i++){
    const b=gates[i],a=gates[i-1],turn=Math.sign(b.x-a.x)||1
    const side=i<5?-turn:Math.sin(i*2.74)>0?-turn:turn
    const u=.47+.1*Math.sin(i*1.37),l=smooth(u)
    const x=mix(a.x,b.x,l),y=mix(a.y,b.y,l),d=mix(a.d,b.d,u)
    const offset=i<6?9.1:i<16?7.6:6.6
    const radius=i<6?2.45:i<16?2.75:3.05
    if(i===4||i===14||i===29||i===44)continue
    place(d,x+side*offset,y+Math.sin(i*1.18)*2.3,radius)
    if(i>=(expert?3:8)&&(expert||i%3!==1))place(d+7,x-side*(offset+1.35),y+Math.sin(i*1.62)*1.95,radius*.94)
    if(i>=(expert?9:15)&&i%3===1)place(d+21,x+1.4*turn,y+(y>11?-7:7),radius*.92)
    if(i>=(expert?17:29)&&i%2===0){
       place(b.d-12,b.x-10*turn,b.y+.76,2.85)
       place(b.d-9,b.x+10*turn,b.y-.76,2.66)
    }
 }
 return {gates,hazards,expert,target:expert?34:TARGET,stages:expert?NORTHERN:PHASES}
}
export const fresh=()=>({
  x:0,y:7,vx:0,vy:0,travel:0,t:0,age:0,roll:0,yaw:0,pitch:0,camX:0,camY:7,
  run:false,done:false,d:0,speed:0,points:0,gates:0,perfect:0,index:0,chain:0,bestChain:0,phase:0,
  energy:100,hp:5,boost:0,flash:0,impact:0,invul:0,shock:0,stageTime:0,noticeTime:0,notice:'',smashes:0
})
export function activate(s,emit){
 if(!s.run||s.done||s.boost>0||s.energy<100)return
 s.energy=0;s.boost=TURBO
 emit('boost')
}
export function step(s,c,h,input,emit){
 if(!s.run||s.done)return
 s.age+=h;s.t+=h
 const prev=s.d
 s.boost=Math.max(0,s.boost-h)
 if(s.boost===0&&s.energy<100){
   s.energy=Math.min(100,s.energy+h*12.5)
   if(s.energy===100)emit('ready')
 }
 s.invul=Math.max(0,s.invul-h)
 s.flash=damp(s.flash,s.boost>0?1:0,s.boost>0?7:4,h)
 s.impact=Math.max(0,s.impact-h*1.65);s.shock=Math.max(0,s.shock-h*2.2)
 s.stageTime=Math.max(0,s.stageTime-h);s.noticeTime=Math.max(0,s.noticeTime-h)
 const speed=(c.expert?73+24*s.d/FINISH:62+22*s.d/FINISH)*(1+.6*s.flash)
 s.speed=speed*smooth(s.age/(s.boost>0?.68:1.72))*(1-.38*s.impact)
 s.d=Math.min(FINISH,s.d+h*s.speed)
 const turnSpeed=(c.expert?22.5:18.9)+s.phase*1.3+s.flash*6.8
 const liftSpeed=(c.expert?14.6:12.2)+s.phase*.8+s.flash*4.45
 let dx=input.x,dy=input.y
 if(input.target){
    dx=clamp((input.target.x-s.x)*7.6/turnSpeed,-1,1)
    dy=clamp((input.target.y-s.y)*7.6/liftSpeed,-1,1)
 }
 const aim=c.gates[s.index]
 if(aim){
   // Stabilise the last fraction of the approach without taking over the controls.
   const f=smooth((54-aim.d+s.d)/42)
   if(Math.hypot(aim.x-s.x,aim.y-s.y)<aim.r*.9){
     if(Math.abs(dx)<.08&&!input.target)dx+=(aim.x-s.x)*f*.112
     if(Math.abs(dy)<.08&&!input.target)dy+=(aim.y-s.y)*f*.15
   }
 }
 s.vx=damp(s.vx,dx*turnSpeed,dx===0?11.8:9.3,h)
 s.vy=damp(s.vy,dy*liftSpeed,dy===0?12.3:9.7,h)
 s.x=clamp(s.x+s.vx*h,-20.5,20.5);s.y=clamp(s.y+s.vy*h,2.15,21)
 if(s.x*s.vx>0&&Math.abs(s.x)>=20.5)s.vx=0
 if((s.vy>0&&s.y>=21)||(s.vy<0&&s.y<=2.15))s.vy=0
 s.roll=damp(s.roll,-s.vx/turnSpeed*.615,8.8,h)
 s.yaw=damp(s.yaw,-s.vx/turnSpeed*.21,10,h)
 s.pitch=damp(s.pitch,s.vy/liftSpeed*.171,9,h)
 s.camX=damp(s.camX,s.x*.92,9.1,h)
 s.camY=damp(s.camY,s.y*.92+.56,10.2,h)
 for(let d of [1192,2850,4905])if(prev<d&&s.d>=d)emit('song')
 for(let d of [2250,2688,3020,3585,3905])if(prev<d&&s.d>=d)emit('thunder')
 const phase=Math.min(2,Math.floor((s.d+40)/2160))
 if(phase!==s.phase){s.phase=phase;s.stageTime=1.85;emit('phase')}
 for(const a of c.hazards){
    if(a.dead||prev>a.d+4||s.d<a.d-4)continue
    const y=a.y+Math.sin(1.7*s.t+a.d)*.48
    const hx=a.x+a.drift*Math.sin(s.t*2.06+a.d)
    const l=Math.hypot((s.x-hx)/1.06,s.y-y,(a.d-s.d)*1.02)
    if(l>a.r+(s.boost>0?2.95:.83))continue
    if(s.boost>0){
       a.dead=true;s.points+=300;s.smashes++
       emit('smash',a)
    }else if(!s.invul){
       a.dead=true;s.chain=0;s.impact=1;s.hp--;s.invul=1.2
       emit('hit',a)
       if(s.hp<=0){s.done=true;emit('end',false);return}
    }
 }
 if(aim&&s.d>=aim.d){
    const err=Math.hypot(aim.x-s.x,aim.y-s.y)
    s.index++
    if(err<=aim.r){
       const perfect=err<aim.r*.39,wasFull=s.energy===100
       s.chain++;s.gates++;if(perfect)s.perfect++
       s.bestChain=Math.max(s.chain,s.bestChain)
       const reward=((perfect?350:200)+Math.min(10,s.chain-1)*30)*(s.boost>0?2:1)
       s.points+=reward
       s.energy=Math.min(100,s.energy+(perfect?26:18))
       s.shock=perfect?1:.62
       emit(perfect?'perfect':'gate',{aim,reward,charged:s.energy>=100&&!wasFull})
       if(s.chain%5===0&&s.hp<5){s.hp++;emit('repair')}
    }else{
       s.chain=0;emit('miss',aim)
    }
 }
 if(s.d>=FINISH){
   s.done=true
   const win=s.gates>=c.target
   if(win)s.points+=s.hp*500
   emit('end',win)
 }
}
