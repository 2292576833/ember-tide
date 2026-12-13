/* 终焉潮汐 — 128 BPM / G minor. Self-contained score, patches and Foley. */
;(function () {
  "use strict";
  const step=60/128/4, notes=Array.from({length:768},()=>[]);
  // Compact event stream: delta in sixteenths + instrument, pitch, length, velocity.
  const data=atob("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BCoBNAknAlQDOgJLBCQBcgQmAW8EKgExC0MBQgknAXADPgJWBC4BVgknAVcEKgE0BCYBLAhNBXIBLgJdAjIQVwI1EFoCOhBVAjwQTgMyAl4EJAF7BCoBOhEuAnIDPAJIBC4BSwwqATQJLgJQAzoCVQQkAXMEJgFvBCoBMQhPBXgJLgFqAzUCUAQuAVAJOgFUAz4BOwQqATQJLgJbAzwCVwQkAXgEKgE6EE0CZAEuAnADOgJTBC4BSgwqATQISgRZAS4CVAMyAksEJAFyBCYBbwQqATELQQFCCS4BcAM1AlYELgFWCToBVwQqATQISAlrASkCXQI1EFcCORBaAjwQVQJDEE4DNQJeBCQBewQqAToRKQJyAzwCSAQuAUsMKgE0CSkCUAM5AlUEJAFzBCYBbwQqATERKQFqA0MCUAQuAVAJNQFUBCoBNAkpAlsDOQJXBCQBeAQqAToIRQNbCSkCcAM1AlMELgFKDCoBNAhIBGYBKQJUAzwCSwQkAXIEJgFvBCoBMREpAXADQwJWBC4BVgkpAVcEKgE0CEMDaAErAl0CMhBXAjkQWgI6EFUCQRBOAzICXgQkAXsEKgE6ESsCcgM5AkgELgFLCEoFdgQqATQJKwJQAzoCVQQkAXMEJgFvBCoBMRErAWoDOQJQBC4BUAk3AVQDPgE7BCoBNAhIAmQBKwJbAzICVwQkAXgEKgE6EE0EcQErAnADQQJTBC4BSgwqATQJKwJUAzoCSwQkAXIEJgFvBCoBMQtFAUIISgJhASsBcAM5AlYELgFWCTcBVwQqATQISwZqAScCXQIzEFcCNxBaAjoQVQI+EE4DMwJeBCQBewQqAToRJwJyAzoCSAQuAUsMKgE0CScCUAM3AlUEJAFzBCYBbwQqATEQTwd3AScBagM+AlAELgFQCTMBVAM/ATsEKgE0CScCWwM3AlcEJAF4BCoBOhEnAnADMwJTBC4BSgwqATQJJwJUAzoCSwQkAXIEJgFvBCoBMQtDAUIJJwFwAz4CVgQuAVYJJwFXBCoBNAQmASwITQZwAS4CXQIyEFcCNRBaAjoQVQI8EE4DMgJeBCQBewQqAToRLgJyAzwCSAQuAUsMKgE0CS4CUAM6AlUEJAFzBCYBbwQqATEQSgJaAS4BagM1AlAELgFQCToBVAM+ATsEKgE0CFEGdgEuAlsDPAJXBCQBeAQqAToRLgJwAzoCUwQuAUoMKgE0CS4CVAMyAksEJAFyBCYBbwQqATELQQFCCE8CWwEuAXADNQJWBC4BVgk6AVcEKgE0CE4FagEmAl0CMhBXAjYQWgI5EFUCPBBOAzICXgQkAXsEKgE6ESYCcgM5AkgELgFLDCoBNAkmAlADNgJVBCQBcwQmAW8EKgExCEoDYQkmAWoDPAJQBC4BUAkyAVQEKgE0CEgCVgEmAlsDNgJXBCQBeAQqAToMLwFLCEoEZgEmAnADMgJTBC4BSgwqATQELQFbCSYCVAM5AksEJAFyBCYBbwQqATEMKwFjCSYBcAM8AlYELgFWBCsBRAkmAVcEKgE0CE8GdwEkAl0CMxBXAjcQWgI6EFUCPhBOAzMCXgQxBGcEJAF7BCoBOhEkAnIDNwJIBC4BSwwqATQJJAJQAzoCVQQkAXMEJgFvBCoBMRBSBnsBJAFqAzcCUAQuAVAJMAFUAz8BOwQqATQJJAJbAzMCVwQkAXgEKgE6ESQCcAM+AlMELgFKDCoBNAhPBGcBJAJUAzoCSwQkAXIEJgFvBCoBMQtDAUIJJAFwAzcCVgQuAVYJMAFXBCoBNAhLBWgBJwJdAjMQVwI3EFoCOhBVAj4QTgMzAl4EJAF7BCoBOhEnAnIDOgJIBC4BSwwqATQJJwJQAzcCVQQkAXMEJgFvBCoBMQhKA1sJJwFqAz4CUAQuAVAJMwFUAz8BOwQqATQIRgZSAScCWwM3AlcEJAF4BCoBOhEnAnADMwJTBC4BSgwqATQJJwJUAzoCSwQkAXIEJgFvBCoBMQtDAUIJJwFwAz4CVgQuAVYJJwFXBCoBNAQmASwIRgNgAS4CXQIyEFcCNRBaAjoQVQI8EE4DMgJeBCQBewQqAToRLgJyAzwCSAQuAUsITQVpBCoBNAkuAlADOgJVBCQBcwQmAW8EKgExES4BagM1AlAELgFQCToBVAM+ATsEKgE0CEoEXgEuAlsDPAJXBCQBeAQqAToRLgJwAzoCUwQuAUoMKgE0CEgEWwEuAlQDMgJLBCQBcgQmAW8EKgExC0EBQgkuAXADNQJWBC4BVgk6AVcEKgE0CEUDWAEpAl0CNRBXAjkQWgI8EFUCQxBOAzUCXgQkAXsEKgE6ESkCcgM8AkgELgFLCEgDXwQqATQJKQJQAzkCVQQkAXMEJgFvBCoBMRBNCWwBKQFqA0MCUAQuAVAJNQFUBCoBNAkpAlsDOQJXBCQBeAQqAToMLwFLCSkCcAM1AlMELgFKDCoBNAQtAVsJKQJUAzwCSwQkAXIEJgFvBCoBMQwrAWMJKQFwA0MCVgQuAVYEKwFECSkBVwQqATQISwVwASQCXQIzEFcCNxBaAjoQVQI+EE4DMwJeBCQBewQqAToRJAJyAzcCSAQuAUsMKgE0CSQCUAM6AlUEJAFzBCYBbwQqATEITwV3CSQBagM3AlAELgFQCTABVAM/ATsEKgE0CSQCWwMzAlcEJAF4BCoBOhBNA2ABJAJwAz4CUwQuAUoMKgE0CSQCVAM6AksEJAFyBCYBbwQqATEISgNWA0MBQgkkAXADNwJWBC4BVgkwAVcEKgE0CEsIYgEnAl0CMxBXAjcQWgI6EFUCPhBOAzMCXgQkAXsEKgE6EScCcgM6AkgELgFLDCoBNAknAlADNwJVBCQBcwQmAW8EKgExEScBagM+AlAELgFQCTMBVAM/ATsEKgE0CEYFVgEnAlsDNwJXBCQBeAQqAToRJwJwAzMCUwQuAUoMKgE0CScCVAM6AksEJAFyBCYBbwQqATELQwFCCScBcAM+AlYELgFWCScBVwQqATQEJgEsCEUEWwEmAlcCMgxOAjYMUQI5DEwCPAxFAzICWAQkAXcEKgE6ESYCbAM8AkIEKgFLEEgEVwEmAkoDOQJPBCQBbwQmAWMEKgExESYBZAM2AkoELgFQCTIBTgQqAScISgZpASYCVQM8AlEEJAF0BCoBOgwvAUsJJgJqAzkCTQQqAUoMLQFbGEUCRhBDEF8BKxBcAjIQSwI5EE4COhBJAkEQQgQxBE4EJAJ0");
  for(let i=0,s=0; i<data.length; i+=4){
    const x=data.charCodeAt(i);
    notes[s+=x>>3].push([x&7,data.charCodeAt(i+1),step*data.charCodeAt(i+2),data.charCodeAt(i+3)/110]);
  }
  const circle=Math.PI*2, hz=p=>440*2**((p-69)/12), norm=x=>Math.max(0,Math.min(1,+x||0));
  let ctx,master,room,echo,air,engine,whine,gear,song,drums,bell,lead,pad,bass,noise,
      effects, muted=false,paused=false, pauseTimer, timer, beat=0, next=0, seed=450002, lastChange=-1, streak=0;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2147483648-1);
  function connect(node,out){ if(out) node.connect(out);return node }
  function gain(out,v=1){const g=connect(ctx.createGain(),out);g.gain.value=v;return g}
  function filter(out,type,hz,q=.72){
    const f=connect(ctx.createBiquadFilter(),out);f.type=type;f.frequency.value=hz;f.Q.value=q;return f;
  }
  function pan(out,p){
    if(!p || !ctx.createStereoPanner)return out;
    const n=connect(ctx.createStereoPanner(),out);n.pan.value=p;return n;
  }
  function wave(a){return ctx.createPeriodicWave(new Float32Array(a.length+1),new Float32Array([0,...a]))}
  function oscillator(out,type,freq,t,d,end){
    const n=connect(ctx.createOscillator(),out);
    if(typeof type==='string')n.type=type; else n.setPeriodicWave(type);
    n.frequency.setValueAtTime(freq,t);
    if(end)n.frequency.exponentialRampToValueAtTime(end,t+d);
    n.start(t); if(d)n.stop(t+d+.006); return n;
  }
  function sample(seconds,fn,channels=1){
    const n=ctx.sampleRate, b=ctx.createBuffer(channels,Math.ceil(seconds*n),n);
    for(let c=0;c<channels;c++){
      const a=b.getChannelData(c);
      for(let j=0;j<a.length;j++)a[j]=fn(j/n,j)*Math.min(1,(a.length-j)/64);
    }
    return b;
  }
  function play(out,b,t,rate=1,d=0){
    const src=connect(ctx.createBufferSource(),out);
    src.buffer=b;src.playbackRate.value=rate;
    if(d){src.loop=true;src.start(t,Math.abs(random())*b.duration);if(d>0)src.stop(t+d+.004)}
    else src.start(t);
    return src;
  }
  function env(out,t,v,a,d,hold=0,sustain=.8){
    const n=gain(out,0),p=n.gain;
    p.setValueAtTime(0,t);p.linearRampToValueAtTime(v,t+a);
    if(hold)p.linearRampToValueAtTime(v*sustain,t+a+hold);
    p.exponentialRampToValueAtTime(.00004,t+a+hold+d);
    return n;
  }
  function glide(out,t,w,f,f2,d,v,a=.005){
    oscillator(env(out,t,v,a,d),w,f,t,d+a,f2);
  }
  function sweep(out,t,f,f2,d,v,a=.01,q=.9,p=0){
    const n=filter(env(pan(out,p),t,v,a,d),'bandpass',f,q);
    n.frequency.setValueAtTime(f,t);
    n.frequency.exponentialRampToValueAtTime(f2,t+(a>.1?a:d*.55));
    play(n,noise,t,1,a+d);
  }
  function target(p,value,tc=.06){
    const t=ctx.currentTime;
    p.cancelScheduledValues(t);
    p.setTargetAtTime(value,t,tc);
  }
  function build(){
    const lim=connect(ctx.createDynamicsCompressor(),gain(ctx.destination,.87));
    lim.threshold.value=-11;lim.knee.value=9;lim.ratio.value=5;lim.attack.value=.003;lim.release.value=.19;
    master=gain(filter(lim,'highpass',24),0);
    room=connect(ctx.createConvolver(),filter(gain(master,.32),'highpass',315));
    room.buffer=sample(1.36,t=>t<.017?0:random()*Math.exp(-4.6*t),2);
    // Dotted eighth echoes, attenuated near the low end to keep space for the jet.
    echo=ctx.createDelay();echo.delayTime.value=3*step;
    const tail=filter(filter(gain(pan(master,.26),.26),'lowpass',3700),'highpass',410);
    echo.connect(tail);tail.connect(gain(echo,.31));tail.connect(gain(room,.31));
    bell=wave([1,.23,.11,.03,.03,.026]);
    lead=wave([1,.45,.28,.17,.18,.11,.08,.03,.03,.02,.018,.012]);
    pad=wave([1,.49,.36,.21,.12,.10,.08,.06,.045,.038,.031,.025]);
    bass=wave([1,.68,.39,.23,.12,.12,.07,.04,.05,.03,.021,.01]);
    noise=sample(2.3,random);
    let last=0;
    function hat(d){return sample(d,t=>{
      const e=random(),v=e-last;last=e;
      return (v*.32+.06*Math.sin(circle*t*7081)+.04*Math.sin(circle*t*9554))*Math.exp(-6*t/d);
    })}
    drums={
      36:sample(.46,t=>Math.tanh(1.6*Math.sin(circle*(48*t+2.35*(1-Math.exp(-57*t))+.32*(1-Math.exp(-530*t))))*Math.exp(-11*t)+random()*.14*Math.exp(-450*t))),
      38:sample(.46,t=>{
        const w=random(),v=w-last;last=w;
        const clap=t<.036 ? Math.exp(-235*(t%.012)) : Math.exp(-19*(t-.036));
        return .43*Math.sin(circle*(185*t+.65*(1-Math.exp(-74*t))))*Math.exp(-26*t)+(.47*w+.13*v)*clap;
      }),
      42:hat(.092),46:hat(.40),49:hat(1.85),
      43:sample(.5,t=>.8*Math.sin(circle*(97*t+.8*(1-Math.exp(-55*t))))*Math.exp(-13*t)+random()*.11*Math.exp(-60*t))
    };
    effects=gain(master);engine=gain(master,0);
    air=filter(engine,'bandpass',510,.55);play(air,noise,ctx.currentTime,1,-1);
    gear=oscillator(gain(engine,.29),bass,51,ctx.currentTime,0);
    whine=oscillator(gain(engine,.065),bell,330,ctx.currentTime,0);
  }
  function render(t,i,p,d,v){
    const f=hz(p),a=v*v;
    if(i===0){
      const note=env(song.melody,t,.088*a,.026,.26,d-.036,.71);
      oscillator(pan(note,-.32),lead,f*.998,t,d+.28);
      oscillator(pan(note,.32),lead,f*1.003,t,d+.28);
      oscillator(gain(note,.4),'sine',f/2,t,d+.28);
    } else if(i===1){
      const sub=p%12===7||p%12===5||p%12===10?f*.5:f;
      const g=env(song.bus,t,.255*a,.007,.095,d-.017,.64);
      const n=filter(g,'lowpass',720,.82);
      n.frequency.setValueAtTime(620+v*780,t);
      n.frequency.exponentialRampToValueAtTime(246,t+.19);
      oscillator(n,bass,sub,t,d+.12);
    } else if(i===2){
      const g=env(song.haze,t,.081*v,.24,.58,d-.33,.86);
      oscillator(pan(g,-.71),pad,f*.996,t,d+.55);
      oscillator(pan(g,.71),pad,f*1.004,t,d+.55);
    } else if(i===3){
      const g=env(pan(song.glass,random()*.68),t,.124*a,.004,.52);
      oscillator(g,bell,f*2,t,.53);
      oscillator(gain(g,.21),'sine',f*4.012,t,.53);
    } else {
      const amp={36:.38,38:.34,42:.165,46:.139,49:.19}[p]||.29;
      const out=p===36?song.bus:pan(song.perc,p>=42?(p===46?-.43:.3):0);
      play(gain(out,amp*a),drums[p]||drums[43],t,drums[p]?1:2**((p-43)/12));
      if(p===36){
        const g=song.padLevel.gain;
        g.setValueAtTime(1,t);g.linearRampToValueAtTime(.38,t+.011);g.exponentialRampToValueAtTime(1,t+.293);
      }
    }
  }
  function pump(){
    if(!song || paused)return;
    const now=ctx.currentTime;
    if(next<now-.18){beat+=Math.floor((now-next)/step);next=now+.01}
    while(next<now+.23){
      if(beat>=768)beat=512+(beat-768)%256;
      if(beat%16===0){
        const bar=beat/16;
        if([7,15,23,30,39,46].includes(bar)){
          sweep(song.perc,next,300,7300,.58,.093,step*(bar===30?31:15),1.15);
        }
      }
      for(const e of notes[beat])render(next,...e);
      beat++;next+=step;
    }
  }
  function finish(){
    clearInterval(timer);
    if(song){
      for(const node of [song.bus,song.verb,song.dub])target(node.gain,0,.036);
      song=null;
    }
    target(engine.gain,0,.1);
    lastChange=-1;
  }
  function begin(){
    finish();
    const bus=gain(master,.9),verb=gain(room,.65),dub=gain(echo,.7);
    const melody=gain(bus),padLevel=gain(bus),haze=filter(padLevel,'lowpass',1500),
          glass=gain(bus,.9),perc=gain(bus);
    melody.connect(verb);melody.connect(dub);padLevel.connect(verb);
    glass.connect(dub);glass.connect(verb);perc.connect(gain(verb,.32));
    song={bus,verb,dub,melody,padLevel,haze,glass,perc};
    beat=0;streak=0;next=ctx.currentTime+.035;
    pump();timer=setInterval(pump,54);
  }
  function mix(){
    if(ctx)target(master.gain,paused||muted?0:.76,.014);
  }
  function start(){
    try{
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)return;
      if(!ctx){ctx=new Audio({latencyHint:'interactive'});build()}
      if(!paused && ctx.state!=='running')ctx.resume().catch(()=>{});
      mix();
    } catch(_){ctx=null}
  }
  function pause(value){
    paused=!!value;
    clearTimeout(pauseTimer);
    if(!ctx)return;
    mix();
    if(paused){
      pauseTimer=setTimeout(()=>{if(paused)ctx.suspend().catch(()=>{})},80);
    }else{
      ctx.resume().catch(()=>{});pump();
    }
  }
  function update(dt,speed,boost,progress){
    if(!ctx||!song||paused||ctx.currentTime-lastChange<.029)return;
    lastChange=ctx.currentTime;
    const v=norm(speed),b=norm(boost),p=norm(progress);
    target(gear.frequency,41+49*v+51*b,.095);
    target(whine.frequency,285+459*v+300*b,.12);
    target(air.frequency,318+690*v+1170*b);
    target(engine.gain,.027+.049*v+.073*b);
    target(song.haze.frequency,1170+1240*p+1630*b,.12);
    target(song.glass.gain,.81+.24*p+.2*b,.14);
  }
  function fx(name){
    if(!ctx||paused)return;
    const t=ctx.currentTime+.006;
    const ping=(p,off,a,d)=>{
      const g=env(effects,t+off,a,.005,d);
      g.connect(room);
      oscillator(g,bell,hz(p),t+off,d+.01);
      oscillator(gain(g,.27),'sine',hz(p)*2.008,t+off,d+.01);
    };
    switch(name){
      case 'song':{
        const out=pan(effects,.25);const body=env(out,t,.14,.64,1.65,1.28,.74);
        body.connect(gain(room,.81));
        for(let q of [1,2.003,3.002]){
          const tone=oscillator(gain(body,1/q),'sine',q*128,t,3.65);
          const f=tone.frequency;
          f.exponentialRampToValueAtTime(q*148,t+.75);
          f.exponentialRampToValueAtTime(q*146.9,t+1.21);
          f.exponentialRampToValueAtTime(q*98,t+2.38);
          f.exponentialRampToValueAtTime(q*96,t+3.32);
        }
        break;
      }
      case 'thunder':
        sweep(effects,t+.13,330,54,2.65,.72,.064,.44,.37*random());
        glide(effects,t+.16,'sine',69,27,1.42,.148,.036);
        sweep(effects,t+.2,95,64,2.8,.49,.58,.64);break;
      case 'count':ping(74,0,.126,.43);break;
      case 'click':ping(86,0,.069,.19);break;
      case 'launch':
        begin();
        glide(effects,t,bass,44,291,1.37,.26,.19);
        sweep(effects,t,192,2940,1.53,.29,.24);
        ping(79,0,.15,.7);break;
      case 'gate':case 'perfect':{
        const perfect=name==='perfect';
        const p=[74,77,79,82,86][streak++%5];
        sweep(effects,t,2200,350,.55,.24,.018,.75,streak%2?.44:-.44);
        ping(p,0,.139,.64);ping(p+7,.063,.082,.55);
        if(perfect)ping(p+12,.118,.091,.79);
        break;
      }
      case 'miss':
        streak=0;glide(effects,t,bell,286,75,.44,.138);break;
      case 'hit':
        streak=0;
        sweep(effects,t,1700,135,.87,.61,.005,.42);
        glide(effects,t,bass,174,32,.81,.49);
        if(song){const a=song.bus.gain;
          a.cancelScheduledValues(t);a.setValueAtTime(.9,t);
          a.linearRampToValueAtTime(.39,t+.024);a.linearRampToValueAtTime(.9,t+.52)}
        break;
      case 'boost':
        sweep(effects,t,406,5900,1.13,.25,.14,.69);
        glide(effects,t,bass,119,31,1.02,.33,.029);
        glide(effects,t,bell,216,920,.74,.11,.14);break;
      case 'repair':[67,74,79,82].forEach((p,j)=>ping(p,.071*j,.12,.88));break;
      case 'phase':
        sweep(effects,t,200,3300,1.71,.24,.23);
        [55,62,70,74].forEach((p,j)=>ping(p,.095*j,.135,1.93));break;
      case 'lose':case 'win':{
        finish();
        const win=name==='win';
        sweep(effects,t,2600,193,2.36,.274,.07);
        glide(effects,t,bass,win?98:69,win?49:24,2.5,.27,.042);
        const seq=win?[55,62,70,74,79,86]:[62,57,55,50];
        seq.forEach((p,j)=>ping(p,j*(win?.114:.24),.18,2.9));
        const chord=win?[43,50,58,62,69]:[38,45,55,57];
        chord.forEach((p,j)=>oscillator(env(pan(effects,(j-1.5)*.4),t,.073,.32,2.2,.65),pad,hz(p),t,3.2));
        break;
      }
    }
  }
  function reset(){streak=0;if(ctx){finish();target(effects.gain,0,.025);effects=gain(master)}pause(false)}
  function mute(value){muted=!!value;mix()}
  window.Score={start,mute,pause,update,fx,reset};
})();
