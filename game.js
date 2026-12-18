const $=s=>document.querySelector(s)
const canvas=$('canvas'), c=canvas.getContext('2d'), sheet=new Image()

sheet.src='fruits.png'
const random=(a,b)=>a+Math.random()*(b-a)
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const pointers=new Map()
let W,H,S,fruit=[],effects=[],trails=[],state='ready',previous,clock=0,elapsed=0
let score=0,best=0,nextWave=0,wave=0
const levelBests=Array.from({length:stages},(_,index)=>{
  try{return Number(localStorage.getItem('groveBest:'+(index+1)))||0}
  catch{return 0}
})
function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio,2)
  for(const f of fruit){f.x*=w/W;f.y*=h/H;f.vx*=w/W;f.vy*=h/H;f.g*=h/H;f.r*=Math.min(w,h)/S}
  W=w; H=h; S=Math.min(w,h)
  canvas.width=W*d;canvas.height=H*d;c.setTransform(d,0,0,d,0,0)
  effects=[];trails=[];pointers.clear()
}
resize()
window.addEventListener('resize',resize)
function make(id,x,y,r,vx=0,vy=0,g=0,hp=1){
  const f={id,x,y,r,vx,vy,g,hp,maxHp:hp,angle:random(-.25,.25),spin:random(-.73,.73),cool:0}
  fruit.push(f)
  return f
}
const comboBanner=$('#combo')
function showCombo(count){
  comboBanner.style.setProperty("--banner-top", $("#mission").getBoundingClientRect().bottom + S*.028 + "px")
  comboBanner.hidden=false
  comboBanner.querySelector('b').textContent='×'+count
  for(const animation of comboBanner.getAnimations())animation.cancel()
  comboBanner.animate([
    {transform:'rotate(-9deg) scale(.65)',opacity:.6},
    {transform:'rotate(-3deg) scale(1.16)',opacity:1,offset:.11},
    {transform:'rotate(-5deg) scale(1)',offset:.22},
    {transform:'rotate(-5deg) scale(1)',opacity:1,offset:.81},
    {transform:'translateY(-24%) rotate(-5deg) scale(.92)',opacity:0}
  ],{duration:1320,fill:'forwards'}).onfinish=()=>comboBanner.hidden=true
}
function reset(){
  comboBanner.hidden=true
  setup()
  volcanoDeck=[]
  lastBounceWave=-1
  fruit=[];effects=[];trails=[];pointers.clear()
  state='ready';elapsed=score=wave=clock=0;nextWave=0
  $('#overlay').hidden=true
  $('#start').hidden=false
  best=levelBests[level-1]
  $('#best').textContent=best
  $('#score').textContent=0
  hud()
}
$('#start').onclick=()=>{
  sound.unlock()
  $('#start').hidden=true
  state='play';clock=0
  if(mission.space)spaceStart()
  if(!mission.boss)launch()
  hud()
}
function hud(){
  $('#time').textContent=Math.ceil(mission.seconds-elapsed)
  $('#bar').style.width=100*(1-elapsed/mission.seconds)+'%'
  $('#bar').style.filter=elapsed>mission.seconds-8?'hue-rotate(-65deg)':''
  sound.music(state==='play'||state==='ready',mission.boss?earned/mission.goal:elapsed/mission.seconds)
}
function overlay(done){
  if(!done||!lives)comboBanner.hidden=true
  previous=state
  state=done?'done':'paused'
  pointers.clear()
  if(done)outroTime=0
  $('#result span').textContent=score
  $('#high span').textContent=best
  $('#overlay').hidden=false
  results(done)
  $('#retry').hidden=previous==='ready'
  hud()
}
$('#back').onclick=()=>map(page-1)
$('#forward').onclick=()=>map(page+1)
$('#exampleMap').onclick=$('#home').onclick=()=>map(mission.episode)
$('#audio').onclick=e=>e.currentTarget.classList.toggle('muted',!sound.toggle())
$('#pause').onclick=()=>{if(state!=='victory')overlay(false)}
$('#retry').onclick=reset
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&['play','ready'].includes(state))overlay(false)
  if(state==='reveal')sound.music(!document.hidden)
})

// Give each formation its own horizontal lanes. The entire formation
// drifts together so a bomb never crosses through a giant.
const formations=[
  {motion:'twins', lanes:'AA'},
  {motion:'fountain', lanes:'FAFB'},
  {motion:'bounce', lanes:'ABA'},
  {motion:'sway', lanes:'BAAB'},
  {motion:'cascade', lanes:'AFAF'},
  {motion:'eruption', lanes:'AAAB'}
]
let volcanoDeck=[],lastFormation,lastBounceWave
function volcanoWave(){
  const {slot}=mission
  if(!volcanoDeck.length){
    const pool=formations.slice(0,Math.min(6,3+slot))
    while(pool.length)volcanoDeck.push(pool.splice(Math.floor(random(0,pool.length)),1)[0])
    if(wave===0){
      const opener=slot
      volcanoDeck.unshift(volcanoDeck.splice(volcanoDeck.indexOf(formations[opener]),1)[0])
    }else if(volcanoDeck[0]===lastFormation)volcanoDeck.reverse()
  }
  const formation=volcanoDeck.shift()
  lastFormation=formation
  const {motion,lanes}=formation
  const duration=4.65-slot*.19+random(-.18,.18)+(motion==='eruption'?1.35:0)
  const direction=Math.random()<.5?-1:1
  const drift=random(.028,.059)*direction
  const order=direction>0?lanes:[...lanes].reverse().join('')
  const high=random(.4,.47)
  const offset=Math.floor(random(0,lanes.length))
  for(let i=0;i<lanes.length;i++){
    const type=order[(i+offset)%lanes.length]
    const id=type==='A'?0:type==='B'?9:Math.floor(random(1,8))
    const r=Math.min(S*(id===0?.143:.078),W*(id===0?.37:.255)/lanes.length)
    const hp=id===0?3+Number(slot>=3):1
    const f=make(id,0,H+2*r,r,0,0,0,hp)
    f.spin*=.48
    f.age=0
    f.wave=wave
    const stagger=motion==='cascade'?.13:motion==='fountain'?.09:0
    const delay=stagger*(direction>0?i:lanes.length-1-i)
    const peak=high+(motion==='twins'?0:(i%2)*.15)
    if(motion==='bounce'&&id===0)f.reboundReady=true
    f.volcano={motion,duration,drift,delay,peak,lane:.06+.88*(i+.5)/lanes.length}
    placeVolcano(f,0)
  }
  wave++
  nextWave=elapsed+duration
}
function placeVolcano(f,dt){
  const {motion,duration,drift,delay,peak,lane}=f.volcano
  const phase=f.age/duration
  const t=clamp((phase-delay)/(1-delay))
  let lift=4*t*(1-t)
  if(motion==='bounce'){
    const arc=t<.55?t/.55:(t-.55)/.45
    lift=.28*4*t*(1-t)+.72*4*arc*(1-arc)
  }
  if(motion==='eruption')lift=1-Math.pow(2*t-1,4)
  const sway=motion==='sway'?Math.sin(phase*9):Math.cos(phase*Math.PI)
  const x=W*(lane+drift*sway)
  let y=H+f.r-(H*(1-peak)+f.r)*lift
  if(f.reboundReady!==undefined){
    // Anchor both arcs to the visible floor, even after a screen rotation.
    const floor=H*.96-f.r*.91
    const u=t<.55?t/.55:(t-.55)/.45
    const start=t<.55?H+f.r:floor
    const height=(floor-H*peak)*(t<.55?1:.85)
    y=start+(floor-start)*u-4*u*(1-u)*height
    if(f.reboundReady&&t>=.55){
      f.reboundReady=false
      f.bouncedAt=clock
      if(state==='play'&&lastBounceWave!==f.wave){
        sound.spring()
        lastBounceWave=f.wave
      }
    }
  }
  if(dt){f.vx=(x-f.x)/dt;f.vy=(y-f.y)/dt}
  f.x=x;f.y=y
  return phase>=1||(t>.65&&onGround(f))
}

// Each wave travels for a chosen duration and peaks above the lagoon.
function launch(){
  const {episode:e,slot,target,pair,seconds}=mission
  const pace=slot/5+elapsed/seconds*.35
  if(e===7)return launchComets()
  if(e===6)return volcanoWave()
  const frozen=e===3, reef=e===4, rain=e===5
  const count=rain?1+Number(Math.random()<.22*pace):
    pair?2+Math.floor(Math.random()*2):2+Math.floor(Math.random()*(pace>.6?3:2))
  const danger=level>1&&(level===2&&wave===1||Math.random()<.23+.22*pace+.032*e)
  const lanes=count+Number(danger)
  // Preserve a clear pair in combo waves, including when a bomb is present.
  const trap=!danger?-1:pair?(Math.random()<.5?0:lanes-1):Math.floor(Math.random()*lanes)
  const base=Math.min(S*(.105-.017*pace),W*.39/lanes)
  const span=Math.min(W*.76,base*random(2.2,3.2)*(lanes-1))
  const pad=base*1.16
  const center=random(span/2+pad,W-span/2-pad)
  const flight=(frozen?4.6:4.1)-pace*.85
  const apex=random(.31,.51),slope=random(-.18,.18)
  const targetIndex=Math.floor(Math.random()*count)
  const wind=random(-.17,.17)
  const left=Math.random()<.5
  let index=0
  for(let i=0;i<lanes;i++){
    const bombLane=i===trap
    const main=!bombLane&&target>=0&&index===targetIndex
    let id=bombLane?9:main?target:Math.floor(Math.random()*8)
    if(!main&&!bombLane&&id===target)id=(id+1)%8
    if(!bombLane)index++
    const r=bombLane?Math.min(S*.085,base*.88):base
    const u=lanes===1?0:i/(lanes-1)-.5
    const x=center+span*u
    const height=H*(1-apex+slope*u+(pair?0:random(-.09,.09)))+r
    const vx=clamp(wind*W,pad-x,W-pad-x)/flight
    const f=make(id,x,H+r,r,vx,-4*height/flight,8*height/flight**2,main?(frozen?2:1):1)
    f.spin*=.6+pace*.35
    f.wave=wave
    f.age=0
    if(e===1)f.bounces=1
    if(e===2){
      f.x=left?-r-i*base*2.4:W+r+i*base*2.4
      f.y=H*(apex+.08+u*slope)
      f.vx=(left?1:-1)*(W+2*r)/flight
      f.vy=H*.035;f.g=0;f.sideways=true
    }
    if(reef||rain){
      f.y=reef?H+r:-r
      f.vy=(reef?-1:1)*(H+2*r)/(flight*(rain?.76:1))
      f.g=0;f.vx*=.5
      f.sway=base*(reef?.5:.8)
      f.x=clamp(f.x,r+f.sway,W-r-f.sway)
      f.vx=0
    }
  }
  wave++
  const interval=[2.3,2.3,2.75,2.75,2.12,2.05,3.7,2.55][e]
  nextWave=elapsed+interval*(1-.24*pace)*random(.93,1.07)
}
function onGround(f){
  return mission.falls&&f.id!==9&&f.y+.91*f.r>=H*.96
}
function advance(f,dt){
  f.age+=dt;f.angle+=f.spin*dt;f.cool-=dt
  if(f.volcano)return placeVolcano(f,dt)
  if(f.comet)return moveComet(f,dt)
  if(f.ship){Object.assign(f,shipPosition());return false}
  if(f.sway)f.x+=f.sway*(Math.sin(f.age*3)-Math.sin((f.age-dt)*3))
  f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=f.g*dt
  if(f.g&&f.y<H&&((f.x<f.r&&f.vx<0)||(f.x>W-f.r&&f.vx>0)))f.vx*=-1
  if(f.bounces&&f.vy>0&&f.y>=H-f.r){
    f.bounces--;f.vy*=-.72
  }
  if(f.sideways)return f.vx>0?f.x>W+f.r:f.x<-f.r
  if(f.g===0&&f.vy<0)return f.y<-f.r
  return f.vy>0&&(onGround(f)||f.y>H+f.r)
}
function burst(f,n){
  for(let i=0;i<n;i++){
    const a=random(0,6.29),v=random(.14,.76)*S
    effects.push({x:f.x,y:f.y,vx:v*Math.cos(a),vy:v*Math.sin(a)-S*.2,
      r:S*random(.005,.021),color:colors[f.id],spark:i%3===0,life:random(.28,.65)})
  }
}
function cut(f,angle,stroke){
  if(f.cool>0||f.dead||state!=='play')return
  if(f.id===9){
    f.dead=true
    stroke.count=0
    loseHeart(f)
    return
  }
  if(f.ship)return strikeShip(f)
  f.bump=undefined
  f.hp--
  const sliced=f.hp===0
  if(sliced){
    f.dead=true
    if(f.item)f.item.mark="hit"
    stroke.count++
    if(mission.pair?stroke.count===2:mission.target<0||f.id===mission.target)earned++
    if(mission.episode!==6||earned<mission.goal)progressHUD()
    if(mission.pair&&stroke.count===2){
      $('#mission span').animate([{color:'#99ff6a',transform:'scale(1.28)'},{color:'white',transform:'scale(1)'}],360)
    }
    splitFruit(f,angle)
  }else if(mission.episode===3){
    f.cool=.12
    f.thawed=clock
    effects.push({ice:true,x:f.x,y:f.y,r:f.r,life:.74})
    sound.shatter()
  }else{
    f.cool=.12;f.struck=clock
    sound.fracture(f.maxHp-f.hp)
    burst(f,12)
  }
  const count=sliced?stroke.count:1
  if(count>1&&!mission.boss)showCombo(count)
  if(sliced)sound.hit(count)
  addPoints(f,sliced?10*count:5)
}
function addPoints(f,value){
  score+=value
  $('#score').textContent=score
  if(score>best){
    best=score;$('#best').textContent=best
    levelBests[level-1]=best
    try{localStorage.setItem('groveBest:'+level,best)}catch{}
  }
  effects.push({x:f.x,y:f.y,vx:0,vy:-S*.29,label:'+'+value,life:.72})
  if(earned>=mission.goal){
    if(mission.boss||mission.episode===6){
      saveStars()
      state='victory'
      pointers.clear()
      if(mission.boss)fruit=[]
      outroTime=0
      sound.music(false)
    }else overlay(true)
  }
}

function rebound(f,entry){
  if(entry.responded||entry.travel<4||f.dead||clock-f.bump<.18)return
  entry.responded=true
  f.bump=clock
  f.push=entry.direction
  sound.bounce()
}

// Measure a swipe against the fruit where the blade first touched it.
// Moving fruit shouldn't pull the finish line away from the pointer.
function crossing(f,stroke,p){
  const q=stroke.point,dx=p.x-q.x,dy=p.y-q.y
  const r=f.r, edge=.92*r
  let entry=stroke.entries.get(f)
  if(entry&&elapsed-entry.time>1.2){
    rebound(f,entry)
    stroke.entries.delete(f)
    entry=null
  }
  if(!entry){
    const x=q.x-f.x,y=q.y-f.y
    const a=dx*dx+dy*dy,b=x*dx+y*dy,d=x*x+y*y-edge*edge
    if(!a)return
    // A swipe can start a little inside the peel.
    let t=0
    if(d>0){
      if(b>=0||b*b<a*d)return
      t=(-b-Math.sqrt(b*b-a*d))/a
      if(t>1)return
    }
    entry={cx:f.x,cy:f.y,x:x+t*dx,y:y+t*dy,time:elapsed}
    stroke.entries.set(f,entry)
  }
  const x=p.x-entry.cx,y=p.y-entry.cy
  const vx=x-entry.x,vy=y-entry.y
  const length=Math.hypot(vx,vy)
  entry.direction=Math.atan2(vy,vx)
  entry.travel=length
  const left=Math.hypot(x,y)>=edge
  if(left)stroke.entries.delete(f)
  if(length<Math.max(12,.49*r)){
    if(left)rebound(f,entry)
    return
  }
  // Apply the same swipe geometry to every object, including bombs.
  const start=(entry.x*vx+entry.y*vy)/length
  const end=start+length
  const offset=Math.abs(entry.x*vy-entry.y*vx)/length
  if(offset<=.77*r&&start<=.28*r&&end>=-.32*r){
    stroke.entries.delete(f)
    if(f.cool>0)rebound(f,entry)
    return {t:Math.hypot(entry.cx-q.x,entry.cy-q.y),angle:entry.direction,f}
  }
  if(left)rebound(f,entry)
}
// A held pointer can make multiple passes. Measure turns over several
// pixels so small hand tremors don't interrupt a continuous slice.
function trackPass(stroke,p){
  const dx=p.x-stroke.anchor.x,dy=p.y-stroke.anchor.y
  const distance=Math.hypot(dx,dy)
  const paused=elapsed-stroke.last>.35
  const moved=distance>=7
  const turned=moved&&stroke.axis&&
    (dx*stroke.axis.x+dy*stroke.axis.y)<distance*.25
  if(paused||turned||elapsed-stroke.start>1.35){
    stroke.count=0
    stroke.start=elapsed
    stroke.entries.clear()
    stroke.hit.clear()
    stroke.axis=null
  }
  if(moved){
    if(!stroke.axis)stroke.axis={x:dx/distance,y:dy/distance}
    stroke.anchor=p
  }
  stroke.last=elapsed
}
function swipe(e){
  const stroke=pointers.get(e.pointerId)
  if(!stroke||state!=='play')return
  const p={x:e.clientX,y:e.clientY},q=stroke.point
  if(p.x===q.x&&p.y===q.y)return
  trackPass(stroke,p)
  trails.push({p,q,life:.23})
  const contacts=[]
  for(const f of fruit){
    if(f.dead||stroke.hit.has(f))continue
    const contact=crossing(f,stroke,p)
    if(contact)contacts.push(contact)
  }
  for(const {f,angle} of contacts.sort((a,b)=>a.t-b.t)){
    stroke.hit.add(f)
    cut(f,angle,stroke)
  }
  stroke.point=p
}
canvas.onpointerdown=e=>{
  if(state!=='play')return
  sound.unlock()
  canvas.setPointerCapture(e.pointerId)
  const point={x:e.clientX,y:e.clientY}
  for(const f of fruit)if(Math.hypot(point.x-f.x,point.y-f.y)<f.r)f.press=clock
  pointers.set(e.pointerId,{point,anchor:point,hit:new Set(),entries:new Map(),count:0,last:elapsed,start:elapsed})
}
canvas.onpointermove=swipe
canvas.onpointerup=e=>{
  swipe(e)
  const stroke=pointers.get(e.pointerId)
  if(stroke)for(const [f,entry] of stroke.entries)rebound(f,entry)
  pointers.delete(e.pointerId)
}
canvas.onlostpointercapture=canvas.onpointercancel=e=>pointers.delete(e.pointerId)
canvas.oncontextmenu=e=>e.preventDefault()

let outroTime=0
// Finish the motion under the results without spawning fruit or changing scores.
function finishMotion(dt){
  outroTime+=dt
  clock+=dt
  shield=Math.max(0,shield-dt)
  fruit=fruit.filter(f=>!f.dead&&!advance(f,dt))
  updateEffects(dt)
  c.save()
  c.globalAlpha=clamp(1-outroTime/.47)
  draw()
  c.restore()
}
function update(dt){
  clock+=dt
  if(state==='ready')return
  elapsed=Math.min(mission.seconds,elapsed+dt)
  shield=Math.max(0,shield-dt)
  if(elapsed>=mission.seconds){overlay(true);return}
  for(const stroke of pointers.values()){
    if(elapsed-stroke.last>.16)for(const [f,entry] of stroke.entries)rebound(f,entry)
  }
  if(elapsed>=nextWave)launch()
  for(const f of fruit){
    if(!f.dead&&advance(f,dt)){
      f.dead=true
      if(f.comet&&f.id!==9){
        if(f.item)f.item.mark="miss"
        battle.missed=true
        burst(f,22)
        loseHeart(f)
      }else if(mission.falls&&f.id!==9){
        effects.push({splat:true,id:f.id,angle:f.angle,x:f.x,y:H*.96,r:f.r,life:.7})
        loseHeart(f)
      }
      if(state==='done')return
    }
  }
  fruit=fruit.filter(f=>!f.dead)
  if(mission.boss)updateBoss()
  if(mission.episode===6&&!fruit.some(f=>f.id!==9)){
    nextWave=Math.min(nextWave,elapsed+.58)
    fruit=[]
  }
  hud()
  updateEffects(dt)
}
function updateEffects(dt){
  for(const p of effects){
    p.life-=dt
    if(p.splat||p.ice)continue
    p.x+=p.vx*dt;p.y+=p.vy*dt
    if(!p.label)p.vy+=dt*S*1.68
  }
  effects=effects.filter(p=>p.life>0)
  trails=trails.filter(t=>(t.life-=dt)>0)
}
function sprite(f,angle){
  c.rotate(angle)
  const r=f.r
  c.drawImage(sheet,418*(f.id%3),418*Math.floor(f.id/3),418,418,-r,-r,2*r,2*r)
}
function sparkle(x,y,r){
  c.save();c.translate(x,y);c.fillStyle='#fffde0'
  c.beginPath();c.moveTo(0,-r)
  for(let i=0;i<4;i++){c.quadraticCurveTo(0,0,r,0);c.rotate(Math.PI/2)}
  c.fill();c.restore()
}
function label(str,x,y,size){
  c.font='1000 '+size+'px "Arial Rounded MT Bold",system-ui'
  c.lineJoin='round';c.lineWidth=size*.14;c.textAlign='center';c.textBaseline='middle'
  c.strokeStyle='#ab4513';c.fillStyle='#fff889'
  c.strokeText(str,x,y);c.fillText(str,x,y)
}
function drawFruit(f){
  if(f.ship)return
  if(f.comet&&f.id!==9)cometTrail(f)
  const r=f.r
  c.save();c.translate(f.x,f.y)
  const dt=clock-f.press
  const age=clock-f.bump
  if(age<.43){
    const spring=Math.sin(age*32)*Math.pow(1-age/.43,2)
    c.rotate(f.push)
    c.translate(r*.24*spring,0)
    c.scale(1-.21*spring,1+.16*spring)
    c.rotate(-f.push+.22*spring)
  }else if(dt<.32){
    const squash=Math.sin(dt*19)*(.32-dt)
    c.scale(1+squash,1-squash)
  }
  if(f.id===9){bomb(0,0,r);c.restore();return}
  const thaw=clock-f.thawed
  if(thaw<.46){
    const scale=1+.18*Math.sin(thaw*18)*Math.exp(-4*thaw)
    c.scale(scale,scale)
  }else if(f.cool>0)c.scale(1.1,.87)
  c.save()
  if(clock-f.struck<.12)c.filter='brightness(1.45)'
  sprite(f,f.angle)
  if(mission.episode===6&&f.maxHp>1)drawCracks(f)
  c.restore()
  if(f.hp>1&&mission.episode===3){
    c.scale(r/50,r/50)
    c.beginPath()
    for(const [x,y] of [[-47,-27],[-17,-50],[31,-44],[50,-15],[43,32],[17,49],[-32,44],[-50,17]])c.lineTo(x,y)
    c.closePath();c.fillStyle='#38caff66';c.fill()
    c.strokeStyle='#dbffff';c.lineWidth=3;c.stroke()
    c.beginPath();c.moveTo(-47,-27);c.lineTo(-23,-20);c.lineTo(-17,-50);c.lineTo(-3,-29);c.lineTo(31,-44)
    c.moveTo(43,32);c.lineTo(24,19);c.lineTo(17,49)
    c.stroke()
  }
  c.restore()
  if(f.id===mission.target&&mission.episode===1){
    c.save();c.translate(f.x,f.y-r-S*(.026+.009*Math.sin(clock*6)))
    c.scale(S*.001,S*.001);c.beginPath();c.moveTo(-24,-16);c.lineTo(0,7);c.lineTo(24,-16);c.closePath()
    c.fillStyle='#ffe933';c.strokeStyle='#874001';c.lineJoin='round';c.lineWidth=5;c.stroke();c.fill();c.restore()
  }
  if(f.reboundReady!==undefined){
    const since=clock-f.bouncedAt
    bounceFlash(f.x,H*.96,r,since)
    if(f.reboundReady){
      bounceBadge(f.x-r*.77,f.y+r*.51,r*.57)
    }
  }
  const max=f.maxHp||f.hp
  if(max>1){
    const w=r*1.5,h=S*.024
    const ice=mission.episode===3
    c.save();c.translate(f.x-w/2,f.y-r-h*1.65)
    c.fillStyle=ice?'#102749':'#35122b';c.beginPath();c.roundRect(-3,-3,w+6,h+6,5);c.fill()
    for(let i=0;i<max;i++){
      const filled=i<f.hp
      c.fillStyle=ice?(filled?'#72fff1':'#335370'):(filled?'#ffae26':'#75394b')
      c.fillRect(i*w/max+1,0,w/max-2,h)
    }
    c.restore()
  }
}
function particle(p){
  c.save();c.translate(p.x,p.y)
  if(p.ice||p.splat){
    if(p.ice)iceShards(p.r,.74-p.life)
    else groundSplat(p,.7-p.life)
    c.restore()
    return
  }
  c.globalAlpha*=clamp(p.life*4)
  if(p.wreck){
    const age=1.2-p.life
    c.rotate(age*6);c.scale(p.life/1.2,p.life/1.2)
    if(pirate.naturalWidth)c.drawImage(pirate,-1.67*p.r,-p.r,3.34*p.r,2.15*p.r)
  }
  else if(p.label)label(p.label,0,-S*.075,S*.05)
  else if(p.side)half(p,.88-p.life)
  else if(p.spark)sparkle(0,0,p.r*1.4)
  else if(p.drop)droplet(p)
  else{
    c.fillStyle=p.color;c.beginPath()
    c.ellipse(0,0,p.r,p.r*.65,Math.atan2(p.vy,p.vx),0,7);c.fill()
  }
  c.restore()
}
const glove=new Path2D('M-22 48 L-45 14 C-51 3 -39 -3 -32 4 L-19 17 L-19 -30 C-19 -44 -1 -44 -1 -30 L-1 -5 C1 -15 16 -13 16 -3 C20 -11 33 -8 33 1 C40 -6 51 1 49 13 L44 41 Q40 57 33 62 L33 72 L-14 72 Z')
function demoHand(x,y,size){
  c.save();c.translate(x,y);c.scale(size,size);c.rotate(-.38);c.translate(10,40)
  c.lineWidth=6;c.strokeStyle='#493062';c.lineJoin='round'
  c.fillStyle='white';c.fill(glove);c.stroke(glove);c.restore()
}

function comboDemo(){
  // Both examples use the same fruit. Only the number of strokes changes.
  const pairs=[[1,4],[5,3],[0,6],[7,2],[4,4],[3,1]]
  const ids=pairs[Math.floor(clock/3.6)%pairs.length]
  const t=clock%3.6
  const r=Math.min(H*.076,W*.096),mx=W*.5-r*.9
  const gap=1.82*r,reach=1.34*r
  for(const good of [false,true]){
    const y=H*(good?.656:.365)
    const line=x=>y-(x-mx)*.105
    c.save()
    c.translate(mx,y)
    c.beginPath();c.roundRect(-3.87*r,-1.73*r,9.6*r,3.46*r,.78*r)
    c.fillStyle=good?'#053c42cb':'#351934bb';c.fill()
    c.lineWidth=.05*r;c.strokeStyle=good?'#a9ff91':'#ffaeae';c.stroke()
    c.restore()
    const passes=good?[[mx-gap-reach,mx+gap+reach,.42,1.52]]:
      [[mx-gap-reach,mx-gap+reach,.42,.62],[mx+gap-reach,mx+gap+reach,1.32,.62]]
    const fingers=[]
    for(let i=0;i<2;i++){
      const x=mx+(i?gap:-gap)
      const [a,b,start,duration]=passes[good?0:i]
      const split=clamp((t-start-duration*(x-a)/(b-a))/.24)
      const f={id:ids[i],x,y:line(x),r,hp:1,angle:0}
      if(!split)drawFruit(f)
      else for(const side of [-1,1]){
        c.save();c.translate(x+side*split*r*.12,line(x)+side*split*r*.53)
        half({...f,angleCut:-.105,side,spin:side*.68},split*.22)
        c.restore()
      }
    }
    for(const [a,b,start,duration] of passes){
      const u=clamp((t-start)/duration),x=a+(b-a)*u
      if(!u)continue
      trail(a,line(a),x,line(x),r*.2)
      if(u<1)fingers.push(x)
      else{
        trail(b-r*.28,line(b)-r*.18,b,line(b),r*.14)
        trail(b-r*.24,line(b)+r*.24,b,line(b),r*.14)
      }
    }
    const bx=mx+4.56*r
    c.save();c.translate(bx,y);c.scale(r,r)
    c.lineCap='round';c.lineJoin='round';c.beginPath()
    if(good){c.moveTo(-.55,-.22);c.lineTo(-.16,.15);c.lineTo(.56,-.62)}
    else{c.moveTo(-.42,-.65);c.lineTo(.42,.19);c.moveTo(.42,-.65);c.lineTo(-.42,.19)}
    c.lineWidth=.35;c.strokeStyle='#fff';c.stroke()
    c.lineWidth=.21;c.strokeStyle=good?'#38d558':'#ff3e50';c.stroke()
    c.restore()
    label(good?'+1':'0',bx,y+r*.81,r*.76)
    for(const x of fingers)demoHand(x,line(x),r/75)
  }
}
// The violet V arrow counts rebounds separately from the orange hit bar.
function bounceBadge(x,y,size){
  c.save()
  c.translate(x,y)
  c.scale(size,size)
  c.fillStyle='#6329ca'
  c.strokeStyle='#f1daff';c.lineWidth=.07
  c.beginPath();c.roundRect(-.88,-.47,1.76,.94,.27);c.fill();c.stroke()
  c.strokeStyle='#91ffff'
  c.lineWidth=.084;c.lineJoin='round';c.lineCap='round'
  c.beginPath()
  c.moveTo(-.72,-.17);c.lineTo(-.45,.16);c.lineTo(-.11,-.27)
  c.moveTo(-.33,-.26);c.lineTo(-.11,-.27);c.lineTo(-.09,-.06)
  c.moveTo(-.64,.28);c.lineTo(-.24,.28)
  c.stroke()
  c.fillStyle='white';c.font='1000 .7px system-ui'
  c.textAlign='center';c.textBaseline='middle'
  c.fillText('1',.4,-.02)
  c.restore()
}
function bounceFlash(x,y,r,age){
  if(!(age>=0&&age<=.46))return
  c.save();c.translate(x,y)
  const t=age/.46
  c.globalAlpha*=1-t
  c.strokeStyle='#baffff';c.lineWidth=r*.08
  c.beginPath();c.ellipse(0,0,r*(.75+t),r*.09,0,0,Math.PI*2);c.stroke()
  for(const dir of [-1,1]){
    c.scale(dir,1)
    sparkle(r*(1+t*.36),-r*(.1+t*.7),r*.26)
  }
  c.restore()
}
function bounceDemo(){
  const t=clock%3.9,x=W*.74,ground=H*.683
  const r=Math.min(S*.087,W*.101),rest=ground-.91*r
  const age=t-1.35,u=clamp(age/1.62)
  const lift=age<0?1-clamp((t-.35))**2:4*u*(1-u)
  const y=rest-lift*H*.22
  const apple={id:0,x,y,r,angle:.1*Math.sin(t*4),hp:1}
  c.save();c.translate(x,ground)
  c.fillStyle='#36145eaa'
  c.beginPath();c.ellipse(0,0,r*1.55,r*.12,0,0,Math.PI*2);c.fill()
  if(u===1)groundSplat(apple,age-1.62)
  c.restore()
  if(u<1){
    drawFruit(apple)
    if(age<0)bounceBadge(x,y-r*1.33,r*.74)
    bounceFlash(x,ground,r,age)
  }
  if(u===1)label('−1 ♥',x,ground-r*1.18,S*.072)
}

function demo(){
  if(mission.space)return spaceDemo()
  if(mission.pair)return comboDemo()
  const {target,goal,episode}=mission
  const warn=level===2||level===31
  if(episode===6)bounceDemo()
  const mx=episode===6?W*.265:warn?W*.34:W*.5,my=H*.49
  const r=Math.min(S*.112,W*(warn?.092:.123))
  const swings=episode===3?2:episode===6?3+Number(mission.slot>=3):1
  const t=clock%(swings*1.38+.8)
  const pass=Math.min(swings-1,Math.floor(t/1.38))
  const u=clamp((t-pass*1.38-.15)/1.04)
  const len=r*1.6
  const dir=pass%2?-1:1
  const hand=mx+dir*(2*u-1)*len
  const y=x=>my-.15*(x-mx)
  const id=target<0?[1,4,2,5,7,3,6,0][Math.floor(clock/2.18)%8]:target
  const split=pass===swings-1?clamp((hand-mx)*dir/r-.32):0
  const f={id,x:mx,y:my,r,hp:swings-pass,maxHp:swings,angle:.08*Math.sin(clock*3),cool:0}
  if(episode===3&&t>=.67)f.hp=1
  if(episode===6){
    const damage=clamp(Math.floor((t-.67)/1.38)+1,0,swings-1)
    f.hp=swings-damage
    if(damage)f.struck=clock-(t-.67-(damage-1)*1.38)
  }
  if(!split)drawFruit(f)
  else for(const side of [-1,1]){
    c.save();c.translate(mx+side*split*r*.26,my+side*split*r*.52)
    half({...f,angleCut:-.15,side,spin:side*.9},split*.23);c.restore()
  }
  if(episode===3){
    c.save();c.translate(mx,my);iceShards(r,t-.67);c.restore()
  }
  if(u>0&&u<1){
    trail(mx-dir*len,y(mx-dir*len),hand,y(hand),S*.021)
    demoHand(hand,y(hand),S/720)
  }
  label((u===1?'✓  ':'')+'× '+goal,mx,H*.705,S*.078)
  if(warn){
    if(level===2)bomb(W*.79,my,S*.095)
    else{
      const fall=clock%1.8,ground=H*.61
      const peach={id:7,x:W*.79,y:H*.31,r:r*.78,angle:.2,hp:1}
      if(fall<1.1){
        peach.y+=(ground-peach.y-peach.r*.91)*(fall/1.1)**2
        drawFruit(peach)
      }else{
        c.save();c.translate(peach.x,ground);groundSplat(peach,fall-1.1);c.restore()
      }
    }
    label('−1 ♥',W*.79,H*.705,S*.07)
  }
}
function trail(x,y,x2,y2,width){
  c.lineCap='round'
  c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2)
  c.strokeStyle='#00caffaa';c.lineWidth=width;c.stroke()
  c.strokeStyle='white';c.lineWidth=width*.53;c.stroke()
}
function draw(){
  c.clearRect(0,0,W,H)
  for(let i=0;i<28;i++){
    const phase=i*9.31+clock*1.7
    sparkle(W*(.08+.84*(i*37%71)/71),H*(.18+.74*(i*29%59)/59)+8*Math.cos(phase),S*.014*Math.max(0,Math.sin(phase)))
  }

  if(mission.space)drawPlanet()
  if(mission.boss&&state==='play')drawBattle()
  for(const f of fruit)if(!f.dead&&f.id!==9)drawFruit(f)
  for(const f of fruit)if(!f.dead&&f.id===9)drawFruit(f)
  for(const p of effects)particle(p)
  if(state==='ready')demo()
  if(mission.boss&&state==='play'){
    drawChecklist(shipPosition(),battle.group,battle.open,battle.hits,battle.limit,
      (battle.until-elapsed)/(battle.until-battle.opened))
  }
  if(shield>1){
    c.strokeStyle='rgba(255,46,46,'+(shield-1)*2+')';c.lineWidth=S*.09;c.strokeRect(0,0,W,H)
  }
  c.lineCap='round'
  for(const t of trails){
    trail(t.q.x,t.q.y,t.p.x,t.p.y,S*.033*t.life/.23)
  }
}
let last=0
function frame(now){
  const dt=Math.min(.05,(now-last)/1000)
  last=now
  if(state==='ready'||state==='play'){update(dt);draw()}
  else if(state==='victory'){
    clock+=dt;outroTime+=dt
    if(!mission.boss){
      // Let the winning apple separate before revealing the final count.
      fruit=fruit.filter(f=>!f.dead&&!advance(f,dt))
      shield=Math.max(0,shield-dt)
      if(outroTime>=.17&&outroTime-dt<.17)progressHUD()
    }
    updateEffects(dt);draw()
    if(outroTime>=(mission.boss?1.05:.5))overlay(true)
  }
  else if(state==='done'&&mission.boss&&earned===mission.goal){
    outroTime+=dt
    fireworks(outroTime)
  }
  else if(state==='done'&&outroTime<.47)finishMotion(dt)

  requestAnimationFrame(frame)
}
map(task(unlocked()).episode)
sheet.decode().then(()=>requestAnimationFrame(frame))
