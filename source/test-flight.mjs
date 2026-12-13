import test from 'node:test'
import assert from 'node:assert/strict'
import {course, fresh, step, activate, FINISH, mix, smooth} from './flight.js'

for(const elite of [false,true]){
  for(const fast of [false,true]){
    test((elite?'Aurora':'Eclipse')+' • all 45 gates reachable '+(fast?'with boost':'at cruise speed'),()=>{
      const c=course(elite), s=fresh()
      s.run=true
      let win=false
      function event(type,data){if(type==='end')win=data}
      while(!s.done&&s.age<120){
        const a=c.gates[s.index-1]||{x:0,y:7,d:0},b=c.gates[s.index]
        let target=null
        if(b){
          const k=smooth((s.d-a.d+9)/(b.d-a.d))
          target={x:mix(a.x,b.x,k),y:mix(a.y,b.y,k)}
        }
        if(fast)activate(s,event)
        step(s,c,1/120,{x:0,y:0,target},event)
      }
      assert.equal(s.gates,45)
      assert.equal(s.d,FINISH)
      assert.ok(win)
      assert.ok(s.hp>0)
      assert.ok(s.points>20000)
    })
  }
}
test('Full boost at launch, no double spend, automatic recharge',()=>{
  const c=course(),s=fresh()
  c.gates=[];c.hazards=[];s.run=true
  let boosts=0
  const emit=kind=>{if(kind==='boost')boosts++}
  activate(s,emit);activate(s,emit)
  assert.equal(s.energy,0);assert.equal(boosts,1)
  for(let i=0;i<1440;i++)step(s,c,1/120,{x:0,y:0},emit)
  assert.equal(s.energy,100)
  activate(s,emit)
  assert.equal(boosts,2)
})
test('Insufficient gates, shield failure and recovery rules',()=>{
  for(const shield of [0,1]){
    const c=course(),s=fresh()
    Object.assign(s,{age:9,d:FINISH-.42,index:45,gates:c.target-1,hp:1,run:true})
    if(!shield)c.hazards.push({x:0,y:7,r:2.5,d:FINISH,drift:0})
    let status
    step(s,c,1/60,{x:0,y:0},(kind,v)=>{if(kind==='end')status=v})
    assert.equal(status,false);assert.equal(s.hp,shield)
  }
  const s=fresh(),c=course()
  Object.assign(s,{age:4,d:159.95,run:true,hp:4,chain:4})
  step(s,c,1/60,{x:0,y:0},()=>{})
  assert.equal(s.hp,5)
})
