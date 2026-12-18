// A marimba melody, offbeat plucks and a soft bass pulse.
const sound=(()=>{
  let ctx, master, next, step=0, enabled=true, playing=false, intensity=0
  const pitch=n=>220*2**(n/12)
  function note(freq,duration,volume,type='sine',at=ctx.currentTime,end=freq){
    const o=ctx.createOscillator(), g=ctx.createGain()
    o.type=type
    o.frequency.setValueAtTime(freq,at)
    o.frequency.exponentialRampToValueAtTime(end,at+duration)
    g.gain.setValueAtTime(0,at)
    g.gain.linearRampToValueAtTime(volume,at+.009)
    g.gain.exponentialRampToValueAtTime(.0001,at+duration)
    o.connect(g).connect(master)
    o.start(at)
    o.stop(at+duration+.01)
  }
  function crack(at,duration,volume){
    const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate)
    const data=buffer.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*volume*(1-i/data.length)**4
    const source=ctx.createBufferSource()
    source.buffer=buffer
    const filter=ctx.createBiquadFilter()
    filter.type='highpass';filter.frequency.value=1650
    source.connect(filter).connect(master)
    source.start(at)
  }
  function unlock(){
    if(!ctx){
      ctx=new AudioContext()
      master=ctx.createGain()
      master.connect(ctx.destination)
      master.gain.value=enabled?.7:0
      next=ctx.currentTime
    }
    if(ctx.state!=='running')ctx.resume()
  }
  // Tempo, lead voice, bass progression, melody and rhythmic accents.
  const songs=[
    [.26,'sine',[3,-2,0,-4],[15,19,22,24,22,19,15,12,22,24,27,26,22,19,17,15],'10110100'],
    [.22,'triangle',[0,5,7,3],[12,15,19,24,27,24,19,15,17,20,24,29,27,24,20,17],'11011010'],
    [.21,'triangle',[2,3,2,-2],[14,15,18,19,21,22,21,19,18,15,14,12,14,15,18,14],'10101101'],
    [.32,'sine',[5,0,-4,3],[29,24,20,17,24,29,32,36,31,27,24,19,22,27,31,34],'10010110'],
    [.31,'sine',[-2,3,5,0],[10,17,22,24,26,29,26,22,15,19,22,27,26,22,19,17],'10100101'],
    [.24,'triangle',[3,8,10,3],[15,17,19,22,24,22,19,17,24,27,29,31,34,31,27,24],'11010011'],
    [.18,'triangle',[0,0,3,-2],[12,12,19,15,12,19,24,19,15,22,27,22,19,15,14,10],'11101011'],
    [.19,'sine',[0,7,5,10],[12,19,26,31,36,31,26,19,17,24,31,36,41,36,31,24],'11110111'],
    [.23,'triangle',[3,8,10,3],[15,19,22,27,22,27,31,34,32,29,27,24,26,29,31,27],'11101101'],
    [.155,'triangle',[0,-2,-4,3],[12,19,24,27,24,19,15,19,10,17,22,26,29,26,22,17],'11101011']
  ]
  let world=0
  setInterval(()=>{
    if(!ctx||!playing||!enabled)return
    const [tempo,voice,bass,melody,rhythm]=songs[world]
    next=Math.max(next,ctx.currentTime)
    while(next<ctx.currentTime+.12){
      const beat=step%8,bar=Math.floor(step/8)%8,root=bass[bar%4]
      if(beat===0||beat===4)note(pitch(root-12),tempo*2,.13,'sine',next)
      if(beat===2||beat===6){
        note(pitch(root+7),tempo,.042,'triangle',next)
        note(210,.1,world===6?.1:.033,'sine',next,60)
      }
      if(rhythm[beat]==='1'){
        const n=melody[(step+(bar>=4?4:0))%16]
        note(pitch(n),tempo*1.6,.063,voice,next)
        note(pitch(n)*2,world===3?.6:.12,.018,'sine',next)
      }
      step++
      next+=tempo*(1-.12*intensity)
    }
  },50)
  return {
    unlock,
    theme(i){if(i!==world){world=i;step=0}},
    toggle(){enabled=!enabled;unlock();master.gain.setTargetAtTime(enabled?.7:0,ctx.currentTime,.015);return enabled},
    music(on,level=0){playing=on;intensity=level},
    hit(combo){
      if(!ctx)return
      const t=ctx.currentTime
      note(670,.12,.13,'triangle',t,90)
      note(180,.095,.19,'sine',t,460)
      const f=pitch([15,19,22,24,27,31][Math.min(combo-1,5)])
      note(f,.28,.17,'sine',t+.034)
      if(combo===2)[22,27,31,34].forEach((n,i)=>{
        note(pitch(n),.37,.14,'triangle',t+.055+i*.068)
        note(pitch(n+12),.23,.055,'sine',t+.055+i*.068)
      })
    },
    fracture(damage){
      if(!ctx)return
      const t=ctx.currentTime
      crack(t,.085,.29)
      crack(t+.04,.065,.17)
      note(290+damage*65,.14,.22,'triangle',t,75)
      note(104+damage*28,.19,.14,'sine',t,58)
    },
    shatter(){
      if(!ctx)return
      const t=ctx.currentTime
      crack(t,.12,.31)
      note(860,.065,.13,'triangle',t,202)
      ;[1930,2980,1330,2510,1740,3290].forEach((freq,i)=>{
        const at=t+.022+i*i*.010
        crack(at,.048,.12)
        note(freq,.24,.052,'sine',at,freq*.94)
      })
    },
    splat(){
      if(!ctx)return
      const t=ctx.currentTime
      note(250,.22,.25,'triangle',t,42)
      for(let i=0;i<4;i++)note(420-i*55,.08,.09,'sine',t+i*.035,90)
    },
    spring(){
      if(!ctx)return
      const t=ctx.currentTime
      note(165,.27,.19,'sine',t,815)
      note(330,.19,.062,'triangle',t,1280)
    },
    bounce(){
      if(!ctx)return
      const t=ctx.currentTime
      note(285,.095,.115,'sine',t,145)
      note(145,.14,.072,'sine',t+.065,214)
    },
    boom(){if(ctx){note(170,.46,.25,"triangle",ctx.currentTime,28);note(87,.36,.15,"sawtooth",ctx.currentTime,23)}},
    fanfare(){
      if(!ctx)return
      const start=ctx.currentTime
      const tune=[15,19,22,27,27,26,24,22,20,24,27,32,31,29,26,22,27,31,34,39]
      tune.forEach((n,i)=>{
        const t=start+i*.16
        note(pitch(n),i===19?1.65:.38,.125,'triangle',t)
        note(pitch(n-12),.45,.1,'sine',t)
        if(i%4===0)note(pitch([3,-2,8,-2,3][i/4]-12),.82,.16,'triangle',t)
      })
      for(const n of [3,10,15,19,22,27])note(pitch(n),1.8,.064,'sine',start+3.04)
    },
    finish(){
      if(ctx)[15,19,22,27,22,31].forEach((n,i)=>note(pitch(n),.65,.17,'triangle',ctx.currentTime+i*.13))
    }
  }
})()
