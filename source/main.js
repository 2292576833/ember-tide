import {pageant} from './spectacle.js'
import {Vector3} from 'three'
import {world,sat} from './world.js'
import * as F from './fleet.js'
import {fresh,course,activate,step,clamp,mix,damp,smooth,FINISH,TURBO} from './flight.js'
const $=id=>document.getElementById(id)
const content=(id,text)=>{let e=$(id);if(e.textContent!==text)e.textContent=text}
const pad=(v,n=6)=>String(Math.round(v)).padStart(n,'0')
const opacity=(id,n)=>$(id).style.opacity=sat(n)
const play=name=>window.Score.fx(name)
const store={
  read(key,def){try{return localStorage.getItem('emberTide.v1.'+key)??def}catch{return def}},
  set(key,value){try{localStorage.setItem('emberTide.v1.'+key,String(value))}catch{}}
}
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const coarse=matchMedia('(pointer: coarse)').matches
async function start(){
 const view=$('view'),o=world(view),m=await F.models()
 const {cam,scene,un}=o
 const ship=m.Ship;scene.add(ship)
 const sc=F.scenery(o,m),fx=F.craftFX(ship,scene),pt=F.particles(scene),race=F.raceMeshes(scene,m)
 const effects=pageant(o,m)
 const vec=new Vector3(), keys=new Set(), joy={x:0,y:0,target:null}
 let expert=store.read('route','0')==='1'
 const skins=[]
 ship.traverse(obj=>{
    if(!obj.isMesh||!obj.material?.name?.startsWith('K07'))return
    let m=obj.material
    const base=m.color.clone(),secondary=base.clone()
    if(m.name.includes('Porcelain'))secondary.set(0x243952)
    if(m.name.includes('Cinnabar'))secondary.set(0xf8b241)
    if(m.name.includes('Ice satin'))secondary.set(0x52728d)
    if(m.name.includes('Storm canopy'))secondary.set(0x02b7bd)
    skins.push([m,base,secondary,m.metalness])
 })
 let s=fresh(),track=course(expert),last=0,mode='boot',returnTo='home',dirty=true
 let drag=null,best=Number(store.read('best',0)),muted=store.read('muted','0')==='1'
 let frameTimes=[],resScale=1,qualityTimer=0,finishAge=0
 const setMode=n=>{
    document.body.dataset.mode=mode=n
    keys.clear();drag=null;joy.target=null;dirty=true
    document.activeElement?.blur()
 }
 function sound(){
    Score.mute(muted);$('soundIcon').setAttribute('href',muted?'#silent':'#volume')
    $('mute').setAttribute('aria-pressed',String(muted));store.set('muted',Number(muted))
 }
 sound()
 function home(){
    s=fresh();track=course(expert);finishAge=0
    Score.reset();setMode('home')
    syncRoute()
 }
 function syncRoute(){
    document.body.dataset.night=expert?'yes':'no'
    best=Number(store.read(expert?'nightBest':'best',0))
    content('best',pad(best))
    content('routeName',expert?'极光夜航 · 挑战':'日蚀航线 · 标准')
    content('paint',expert?'红隼　/　夜航型':'红隼　/　竞速型')
    $('mission').innerHTML=expert?'极光夜航提速，红晶会左右移动。在 45 道光环中穿过至少 <b>34 道</b>，抵达终点。':'沿金色航迹飞行，在 45 道光环中穿过至少 <b>24 道</b>，保住护盾抵达终点。'
 }
 function launch(fast=false){
    Score.start();Score.reset();play('launch')
    s=fresh();track=course(expert);finishAge=0
    s.run=true
    setMode('play')
    if(fast===true)activate(s,event)
    last=performance.now()
 }
 function pause(){
    if(mode==='play'){
       setMode('pause');Score.pause(true)
    }else if(mode==='pause'){
       setMode('play');Score.pause(false);last=performance.now()
    }
 }
 function manual(){
    if(mode==='help'){setMode(returnTo);return}
    if(mode==='play')pause()
    if(mode!=='pause'&&mode!=='home')return
    returnTo=mode;setMode('help')
 }
 function notice(str,t=1.01,tint='var(--gold)'){
    s.notice=str;s.noticeTime=t
    $('notice').style.color=tint
 }
 function end(win){
   play(win?'win':'lose')
   const record=s.points>best
   if(record){best=s.points;store.set(expert?'nightBest':'best',best)}
   content('grade',win?(s.gates===45&&s.perfect>=32?'S  /  ECLIPSE':s.gates>=39?'A  /  ECLIPSE':s.gates>=32?'B  /  ECLIPSE':'C  /  ECLIPSE'):'FLIGHT LOG')
   if(expert)content('grade',$('grade').textContent.replace('ECLIPSE','AURORA'))
   content('ending',win?(expert?'极夜破晓':'穿越日蚀'):s.hp===0?'护盾耗尽':'穿环不足')
   content('reason',(record?'新纪录 · ':'')+(win?'精准穿环 '+s.perfect+' 次，剩余护盾奖励 '+s.hp*500+' 分。':s.hp===0?'已飞行 '+(s.d/1000).toFixed(2)+' 公里。满能量时用冲刺撞碎红晶。':'还差 '+(track.target-s.gates)+' 环。跟随金色航迹再试一次。'))
   content('endScore',pad(s.points));content('endGates',s.gates+' / '+track.gates.length);content('endCombo',s.bestChain+' ×')
   pt.burst(s.x,s.y,-2,win?[3,1.25,.17]:[3,.12,.03],200,win?4.5:.8)
   setMode('finish')
 }
 function event(name,data){
   if(name==='end'){end(data);return}
   if(name!=='smash'&&name!=='ready')play(name)
   switch(name){
     case 'gate':case 'perfect':
       const perfect=name==='perfect',g=data.aim
       pt.burst(g.x,g.y,0,[3,1.38,.16],perfect?92:58,g.r*.8)
       notice((perfect?'精准':'穿环')+'  +'+data.reward+(data.charged?'   ·   冲刺就绪':''),data.charged?1.42:1.02)
       break
     case 'miss':notice('偏离光环',.82,'#ffe4d5');break
     case 'boost':
       pt.burst(s.x,s.y,-4,[.135,1.6,3],132,3.4)
       notice('冲刺   +60%    ·    穿环 ×2',1.22,'var(--aqua)');break
     case 'ready':notice('冲刺就绪',.95,'var(--aqua)');break
     case 'hit':
       pt.burst(data.x+data.drift*Math.sin(s.t*2.06+data.d),data.y,-1,[3,.15,.02],112,1.8)
       notice('护盾  −1',1.03,'#ffae8b');break
     case 'smash':
       pt.burst(data.x+data.drift*Math.sin(s.t*2.06+data.d),data.y,-2,[2.85,.42,.1],90,2)
       notice('击碎红晶   +300',.82,'var(--aqua)');play('gate');break
     case 'repair':notice('连击修复   +1',1.17,'var(--aqua)');break
   }
 }
 function boost(){
   if(mode!=='play')return
   if(s.energy<100&&!s.boost){notice('冲刺恢复中   '+Math.floor(s.energy)+'%',.72,'#c8fbff');return}
   activate(s,event)
 }
 const on=(id,fn)=>$(id).addEventListener('click',e=>{e.currentTarget.blur();fn()})
 for(const id of ['start','retry','again'])on(id,launch)
 for(const id of ['guide','manual','dismiss'])on(id,manual)
 for(const id of ['resume','pauseKey'])on(id,pause)
 for(const el of document.querySelectorAll('.back'))el.onclick=home
 on('mute',()=>{muted=!muted;sound();if(!muted){Score.start();play('click')}})
 on('full',async()=>{try{
     if(!document.fullscreenElement)await document.documentElement.requestFullscreen({navigationUI:'hide'})
     else await document.exitFullscreen()
 }catch{}})
 if(!document.fullscreenEnabled)$('full').style.display='none'
 on('route',()=>{
   if(mode!=='home')return
   expert=!expert;store.set('route',Number(expert));track=course(expert);syncRoute()
   Score.start();play('click')
 })
 on('boost',boost)
 const lens={yaw:0,elev:.31,zoom:1,from:'home',ptr:null}
 function photo(){
    if(mode==='photo'){
       lens.ptr=null
       setMode(lens.from)
       if(mode==='play'){Score.pause(false);last=performance.now()}
       return
    }
    if(!['home','pause','play'].includes(mode))return
    lens.from=mode;lens.yaw=mode==='home'?-.3:-.19;lens.elev=.31;lens.zoom=1
    if(mode==='play')Score.pause(true)
    setMode('photo')
 }
 function zoom(r){lens.zoom=clamp(lens.zoom*r,.69,2.9);dirty=true}
 on('cameraKey',photo);on('useCamera',photo);on('exitPhoto',photo)
 on('closer',()=>zoom(.9));on('farther',()=>zoom(1.1))
 view.addEventListener('wheel',e=>{
    if(mode==='photo'){e.preventDefault();zoom(Math.exp(e.deltaY*.001))}
 },{passive:false})
 view.addEventListener('pointerdown',e=>{
    if(mode!=='photo'||lens.ptr)return
    view.setPointerCapture(e.pointerId)
    lens.ptr={id:e.pointerId,x:e.clientX,y:e.clientY}
 })
 view.addEventListener('pointermove',e=>{
    const pt=lens.ptr
    if(mode!=='photo'||!pt||pt.id!==e.pointerId)return
    lens.yaw-=(e.clientX-pt.x)*5/innerWidth
    lens.elev=clamp(lens.elev+(e.clientY-pt.y)*2.74/innerHeight,.013,1.31)
    pt.x=e.clientX;pt.y=e.clientY;dirty=true
 })
 for(const n of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(n,e=>{if(lens.ptr?.id===e.pointerId)lens.ptr=null})
 on('save',()=>{
    if(mode!=='photo')return
    draw(0)
    view.toBlob(blob=>{
      if(!blob)return
      const url=URL.createObjectURL(blob),a=document.createElement('a')
      a.download='EmberTide-'+Date.now()+'.png'
      a.href=url;a.click()
      setTimeout(()=>URL.revokeObjectURL(url),3000)
    },'image/png')
 })
 const dirs=['KeyA','KeyD','KeyW','KeyS','ArrowUp','ArrowDown','ArrowRight','ArrowLeft']
 window.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return
   const c=e.code
   if(e.target.tagName==='BUTTON'&&['Enter','Space'].includes(c))return
   if(!e.repeat&&c==='KeyC'){photo();return}
   if(mode==='photo'){
      if(c==='Escape'||c==='Enter'){if(!e.repeat)photo();return}
      if(c==='Equal'||c==='Minus'){zoom(c==='Equal'?.92:1.08);return}
      if(dirs.includes(c)){
         lens.yaw+=(c==='ArrowLeft'||c==='KeyA')?.06:(c==='ArrowRight'||c==='KeyD')?-.06:0
         lens.elev=clamp(lens.elev+((c==='ArrowUp'||c==='KeyW')?.04:(c==='ArrowDown'||c==='KeyS')?-.04:0),.013,1.31)
         dirty=true;return
      }
   }
   if(dirs.includes(c)){e.preventDefault();keys.add(c);drag=null;return}
   if(c==='ShiftLeft'||c==='ShiftRight'){
      if(!e.repeat&&mode==='play'){keys.add(c);boost()}
      else if(!e.repeat&&mode==='home'){launch(true);keys.add(c)}
      return
   }
   if(c==='KeyQ'&&mode==='home'&&!e.repeat){$('route').click();return}
   if(!['Escape','KeyP','Space','Enter','KeyF','KeyM','KeyH'].includes(c))return
   e.preventDefault()
   if(e.repeat)return
   if(c==='KeyF')$('full').click()
   if(c==='KeyM')$('mute').click()
   if(c==='KeyH')manual()
   if(c==='Escape'||c==='KeyP'){if(mode==='help')manual();else if(mode==='result')home();else pause()}
   if(c==='Space'||c==='Enter'){
      if(mode==='home'||mode==='result'){launch(c==='Space');if(c==='Space')keys.add(c)}
      else if(mode==='pause')pause()
      else if(mode==='help')manual()
      else if(c==='Space'){keys.add(c);boost()}
   }
 })
 window.addEventListener('keyup',e=>keys.delete(e.code))
 window.addEventListener('blur',()=>{keys.clear();drag=null;if(mode==='play')pause()})
 document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&mode==='play')pause()
    if(document.hidden)Score.pause(true)
    else if(mode!=='pause'&&mode!=='photo'&&!(mode==='help'&&returnTo==='pause'))Score.pause(false)
    last=performance.now()
 })
 view.addEventListener('pointerdown',e=>{
    if(mode!=='play'||drag||e.button!==0)return
    view.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,fromX:s.x,fromY:s.y,target:{x:s.x,y:s.y}}
 })
 view.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return
    const units=Math.max(.043,56/Math.min(innerWidth,innerHeight))
    drag.target.x=clamp(drag.fromX+(e.clientX-drag.x)*units,-20.5,20.5)
    drag.target.y=clamp(drag.fromY+(drag.y-e.clientY)*units*.8,2.15,21)
 })
 for(const key of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(key,e=>{if(drag?.id===e.pointerId)drag=null})
 window.addEventListener('resize',()=>{o.quality(resScale);dirty=true;qualityTimer=0;frameTimes=[]})
 function controls(){
    const k=(a,b)=>Number(keys.has(a)||keys.has(b))
    joy.x=k('KeyD','ArrowRight')-k('KeyA','ArrowLeft')
    joy.y=k('KeyW','ArrowUp')-k('KeyS','ArrowDown')
    joy.target=drag?.target
    if(keys.has('Space')||keys.has('ShiftLeft')||keys.has('ShiftRight'))activate(s,event)
 }
 function hud(){
    content('stageNo',pad(s.phase+1,2));content('stageName',track.stages[s.phase])
    content('left',((FINISH-s.d)/1000).toFixed(2)+' KM')
    content('gates',s.gates>=track.target?'达标  '+s.gates:'穿环  '+s.gates+' / '+track.target)
    $('progress').style.transform='scaleX('+s.d/FINISH+')'
    content('km',''+Math.round(s.speed*3.6))
    content('score',pad(s.points));content('combo',s.chain>1?s.chain+' × 连击':'')
    for(let i=0;i<5;i++)$('shield').children[i].classList.toggle('good',i<s.hp)
    $('fuel').style.transform='scaleX('+(s.boost?s.boost/TURBO:s.energy/100)+')'
    $('boost').classList.toggle('charged',s.energy>=100&&!s.boost)
    content('energy',s.boost?'冲刺 '+s.boost.toFixed(1)+' s':s.energy>=100?'冲刺就绪':'恢复 '+Math.floor(s.energy)+'%')
    content('notice',s.notice);opacity('notice',s.noticeTime*5)
    content('chapter',track.stages[s.phase]);opacity('chapter',s.stageTime*3)
    const help=s.age<5?(coarse?'拖动飞行   ·   点右下角冲刺':'WASD 或方向键飞行    ·    空格 / Shift 冲刺') :s.age<11?'避开红晶，穿过 '+track.target+' 环抵达终点':s.energy>=100&&s.age<19?(coarse?'点击右下角冲刺':'按空格冲刺，撞碎红晶'):''
    content('tip',help)
    const g=track.gates[s.index]
    if(!g){opacity('aim',0);return}
    vec.set(g.x,g.y,s.d-g.d).project(cam)
    const aim=$('aim'),lock=Math.hypot(g.x-s.x,g.y-s.y)<=g.r
    aim.classList.toggle('lock',lock)
    aim.style.left=clamp((vec.x+1)*50,4,96)+'%'
    aim.style.top=clamp((1-vec.y)*50,9,90)+'%'
    opacity('aim',smooth((g.d-s.d-4)/9)*smooth((s.age-.9)*2))
 }
 function draw(dt){
    const asp=cam.aspect,mobile=asp<=1.2,phone=mobile?1:0
    const run=s.run,cin=smooth(s.age/(reduce?.62:1.67))
    const t=s.t,bob=Math.sin(t*1.76),u=reduce?.25:1
    let z0=9.98+phone*(asp<.47?7.72:.51+2.99/asp),camY=8.72+phone*(.37+asp*.36),px=mix(Math.min(4.05,asp*2.48),.51,phone),py=5.74+u*bob*.15
    let cx=mix(0,s.camX,cin),cy=mix(camY,s.camY+4.42+phone*.96,cin),cz=mix(z0,11.8+sat((1.22-asp)/.76)*5.35,cin)
    let pitch=mix(-.089,-.128,cin),roll=0,fov=mix(55+phone*6,60+sat((1.2-asp)/.77)*10,cin)
    if(run){
       const shake=u*.16*s.impact
       cx+=shake*Math.sin(95*t)
       cy+=shake*Math.cos(114*t)
       roll=-.083*s.roll*u
       fov+=s.flash*12*u+1.6*s.shock*u
       fov+=smooth((s.speed-55)/36)*2
    }
    if(mode==='finish'||mode==='result'){
       const k=smooth(finishAge/1.34)
       cz+=k*4.5;cy+=k*2.4;cx-=k*7.6
       fov-=k*9
    }
    cam.position.set(cx,cy,cz)
    cam.rotation.set(pitch,mode==='finish'||mode==='result'?-smooth(finishAge/1.34)*.42:0,roll,'YXZ')
    cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()
    ship.position.set(mix(px,s.x,cin),mix(py,s.y+.06*bob,cin),0)
    ship.rotation.set(mix(.037+.016*u*bob,s.pitch,cin),mix(-.92-.105*u*Math.sin(t*.27),s.yaw,cin),mix(.07+.04*u*Math.cos(t*.58),s.roll,cin),'YXZ')
    if(mode==='photo'){
       const r=(10+Math.max(0,1-asp)*16)*lens.zoom,d=Math.cos(lens.elev)*r
       cam.position.copy(ship.position).add(vec.set(Math.sin(lens.yaw)*d,Math.sin(lens.elev)*r,Math.cos(lens.yaw)*d))
       cam.rotation.set(.081-lens.elev,lens.yaw,0,'YXZ')
       cam.fov=52+phone*12;cam.updateProjectionMatrix();cam.updateMatrixWorld()
    }
    un.midnight.value=(mode==='home'&&!reduce&&s.t>.17)?damp(un.midnight.value,expert?1:0,6,dt):(expert?1:0)
    for(const [mat,base,night,metal] of skins){
       mat.color.copy(base).lerp(night,un.midnight.value)
       mat.metalness=metal+(1-metal)*.27*un.midnight.value
    }
    un.clock.value=s.t;un.dist.value=s.d
    un.craft.value.copy(ship.position)
    un.storm.value=smooth((s.d-1800)/570)*(1-smooth((s.d-3930)/660))
    un.dawn.value=smooth((s.d-4180)/880)
    un.sun.value.set(mix(.318,.003,phone)*(1-.93*un.dawn.value),mix(.192,.301,phone)+.02*cin,-1).normalize()
    un.velocity.value=s.speed/96;un.impact.value=mode==='photo'?0:s.impact;un.boost.value=mode==='photo'?0:s.flash*u
    un.arrival.value=reduce||mode==='photo'||!s.done||s.gates<track.target||s.hp<1?0:.48*Math.exp(-((finishAge-.125)**2)/.083)
    sc(s.d,t,!run);race(s,track);effects(s,reduce)
    fx(t,run?sat(s.speed/98):.22,mode==='photo'?0:s.flash,mode==='photo'?0:s.impact,dt,run&&cin>.94&&mode!=='photo')
    pt.update(s,dt)
    if(mode==='play')hud()
    o.render()
 }
 function frame(now){
    const elapsed=Math.max(0,(now-last)*.001)
    const dt=Math.min(.09,elapsed)
    last=now
    if(document.hidden){requestAnimationFrame(frame);return}
    let live=mode==='play'||mode==='home'||mode==='finish'
    if(live||dirty){
      if(mode==='play'){
         controls()
         const n=Math.ceil(dt*120)
         for(let i=0;i<n;i++)step(s,track,dt/n,joy,event)
         Score.update(dt,sat(s.speed/112),s.flash,s.d/FINISH)
      }else if(mode==='home')s.t+=dt*(reduce?.35:1)
      else if(mode==='finish'){
         finishAge+=dt;s.t+=dt*.44;s.impact=damp(s.impact,0,7,dt);s.flash=damp(s.flash,0,6,dt)
         s.speed=damp(s.speed,0,3,dt);s.roll=damp(s.roll,0,3,dt)
         if(finishAge>1.42)setMode('result')
      }
      draw(dt);dirty=false
      if(live&&elapsed>0&&elapsed<.3){
         qualityTimer+=elapsed;frameTimes.push(elapsed)
         if(qualityTimer>2.4){
            const avg=qualityTimer/frameTimes.length
            if(avg>.026&&resScale>.55){resScale=Math.max(.54,resScale-.16);o.quality(resScale)}
            qualityTimer=0;frameTimes.length=0
         }
      }
    }
    requestAnimationFrame(frame)
 }
 view.addEventListener('webglcontextlost',()=>{if(mode==='play')pause()})
 view.addEventListener('webglcontextrestored',()=>location.reload())

 home();last=performance.now();requestAnimationFrame(frame)
}
start().catch(err=>{console.error(err);content('status','无法启动 3D 场景，请用开启硬件加速的 Edge 或 Chrome 打开。')})
