// Space defense. The bottom planet is the destination of every comet.
const pirate=new Image()
pirate.src='pirate.png'
let battle
function spaceStart(){
  battle={phase:0,shots:0,open:false,until:0,missed:false}
  if(mission.boss)beginVolley()
}
function beginVolley(){
  const phase=Math.min(2,Math.floor(earned/4))
  const ids=[0,1,2,3,4,5,6,7]
  const group=Array.from({length:3+phase},()=>({id:ids.splice(Math.floor(random(0,ids.length)),1)[0]}))
  battle={phase,group,shots:group.length,open:false,missed:false}
  nextWave=elapsed+.82
}
function shipPosition(){
  return {x:W*.5,y:H*.465,r:S*.108}
}
function launchComets(){
  const {slot,boss}=mission
  // Scale the entire level together to preserve spacing around hazards.
  const speed=level===47?.65:1
  const difficulty=boss?2+battle.phase:slot
  const paired=!boss&&slot>=2&&wave%(slot===4?2:3)===1
  const mirror=Math.random()<.5?1:-1
  const pattern=boss?battle.phase+2:slot
  const port=shipPosition()
  for(let i=0;i<(paired?2:1);i++){
    const side=i?-mirror:mirror
    const item=boss?battle.group[battle.group.length-battle.shots]:null
    const id=item?item.id:Math.floor(random(0,8))
    const r=S*(.087-.004*difficulty)
    const f=make(id,0,0,r)
    f.item=item
    f.age=0
    f.spin*=1.6
    const flank=paired||pattern===1||wave%3===1
    const x=boss?port.x/W:flank?.5+side*.53:random(.18,.82)
    const y=boss?port.y/H+.085:flank?random(.26,.46):-.06
    // The pirate starts with a fan, then fires zigzags and a curling barrage.
    const bend=boss?side*[.19,.16,.26][battle.phase]:pattern===0?0:flank?-side*.12:side*.17
    f.comet={x,y,bend,zig:boss?[0,.105,-.09][battle.phase]*side:pattern>=3&&wave%2===0?side*.084:0,
      duration:((boss?1.98:2.16)-difficulty*.18+random(-.08,.08))/speed,
      accelerate:pattern>=2}
    moveComet(f,0)
  }
  if(difficulty>0&&wave%2===0){
    // Bombs patrol an outer flank and turn away before the planet.
    const f=make(9,0,0,S*.065)
    f.age=0
    f.comet={side:-mirror,duration:1.65/speed}
    moveComet(f,0)
  }
  wave++
  if(boss)battle.shots--
  nextWave=boss&&battle.shots===0?Infinity:elapsed+(boss?.81-.1*battle.phase:1.08-slot*.12)/speed
}
function moveComet(f,dt){
  const m=f.comet,u=clamp(f.age/m.duration)
  const t=m.accelerate?u*(.58+.42*u):u
  let x,y
  if(f.id===9){
    x=.5+m.side*(.55-.206*Math.sin(u*Math.PI))
    y=.42+.36*u
  }else{
    x=m.x+(.5-m.x)*t+m.bend*Math.sin(t*Math.PI)+m.zig*Math.sin(t*3*Math.PI)
    y=m.y+(.88-m.y)*t
  }
  if(dt){f.vx=(x*W-f.x)/dt;f.vy=(y*H-f.y)/dt}
  f.x=x*W;f.y=y*H
  return u>=1
}
function updateBoss(){
  if(battle.open){
    if(battle.hits>=battle.limit||elapsed>=battle.until){
      fruit=[]
      battle.finishedAt??=elapsed
      if(elapsed-battle.finishedAt>.38)beginVolley()
    }
    return
  }
  if(battle.shots||fruit.some(f=>f.id!==9&&!f.dead))return
  fruit=[]
  battle.clearedAt??=elapsed
  if(battle.missed){
    if(elapsed-battle.clearedAt>.85)beginVolley()
    return
  }
  if(elapsed-battle.clearedAt<.38)return
  battle.open=true
  battle.guide=earned===0
  battle.opened=elapsed
  battle.until=elapsed+3.35-.2*battle.phase
  battle.hits=0
  battle.limit=Math.min(2,mission.goal-earned)
  const {x,y,r}=shipPosition()
  const ship=make(5,x,y,r)
  ship.ship=true
  ship.age=0
  pointers.clear()
  sound.shatter()
  effects.push({ice:true,x,y,r,life:.74})
}
function strikeShip(f){
  earned++
  battle.hits++
  f.cool=.21
  battle.struck=clock
  burst(f,24)
  sound.fracture(battle.hits)
  progressHUD()
  if(battle.hits===battle.limit)f.dead=true
  if(earned===mission.goal){
    effects.push({wreck:true,x:f.x,y:f.y,vx:S*.12,vy:-S*.42,r:f.r,life:1.2})
    burst(f,65)
    sound.boom()
  }
  addPoints(f,50)
}

function drawPlanet(){
  c.save()
  const r=S*.24
  c.translate(W*.5,H*.88+r)
  c.scale(r,r)
  const surface=c.createRadialGradient(-.27,-.95,.03,0,-.62,.72)
  surface.addColorStop(0,shield>1?'#ff9881':'#d5ffff')
  surface.addColorStop(.38,'#37e7ff');surface.addColorStop(1,'#2335bf')
  c.fillStyle=surface;c.shadowColor='#30faff';c.shadowBlur=24
  c.beginPath();c.arc(0,0,1,0,Math.PI*2);c.fill();c.clip()
  c.shadowBlur=0
  c.fillStyle='#48eda6'
  for(const x of [-.53,.26]){c.beginPath();c.ellipse(x,-.71,.28,.16,x,0,7);c.fill()}
  c.strokeStyle='#c3ffff';c.lineWidth=.038
  c.beginPath();c.arc(0,0,.98,0,Math.PI*2);c.stroke()
  c.restore()
}
function cometTrail(f){
  c.save()
  c.translate(f.x,f.y);c.rotate(Math.atan2(f.vy,f.vx));c.scale(f.r,f.r)
  const fire=c.createLinearGradient(-3.2,0,0,0)
  fire.addColorStop(0,'#fe126600');fire.addColorStop(.7,'#ff791b');fire.addColorStop(1,'#fff78a')
  c.fillStyle=fire
  c.beginPath();c.moveTo(-3.2,0);c.lineTo(0,-.9);c.lineTo(0,.9);c.fill()
  c.fillStyle='#fff491';c.beginPath();c.moveTo(-2.35,0);c.lineTo(0,-.58);c.lineTo(0,.58);c.fill()
  c.restore()
}
function drawShip(f,open,damage){
  c.save()
  c.translate(f.x,f.y)
  const r=f.r
  const hit=clock-f.struck<.16
  c.save()
  c.rotate(Math.sin(clock*5)*.085)
  if(hit)c.filter='brightness(2.1)'
  if(pirate.naturalWidth)c.drawImage(pirate,-1.67*r,-r,3.34*r,2.15*r)
  c.restore()
  if(!open){
    c.fillStyle='#32bdff3d';c.strokeStyle='#8fffff';c.lineWidth=r*.045
    c.beginPath();c.ellipse(0,0,r*1.86,r*1.18,0,0,7);c.fill();c.stroke()
  }else{
    for(const side of [-1,1]){
      c.save();c.scale(side,1);c.translate(r*(1.68+.09*Math.sin(clock*12)),0)
      c.fillStyle='#b8ff37';c.strokeStyle='#164530';c.lineWidth=3
      c.beginPath();c.moveTo(-r*.26,0);c.lineTo(r*.13,-r*.25);c.lineTo(r*.13,r*.25);c.closePath();c.fill();c.stroke();c.restore()
    }
  }
  const width=3*r
  c.translate(-width/2,1.19*r)
  c.fillStyle='#210d48';c.fillRect(-3,-3,width+6,.145*r+6)
  for(let i=0;i<12;i++){
    c.fillStyle=i<12-damage?(open?'#beff37':'#ff477a'):'#643a71'
    c.fillRect(i*width/12+1,0,width/12-2,.145*r)
  }
  c.restore()
}
// Keep the ship and its checklist anchored across defense and attack.
function drawChecklist(ship,group,open,hits,limit,remaining){
  const d=S*.065
  const n=open?limit:group.length
  const w=d*(n+.36)
  c.save()
  c.translate(ship.x,ship.y-ship.r*1.26-d*.76)
  c.fillStyle='#170f42ed'
  c.strokeStyle=open?'#aeff51':'#7bf5ff'
  c.lineWidth=d*.052
  c.beginPath();c.roundRect(-w/2,-d*.6,w,d*1.2,d*.38);c.fill();c.stroke()
  for(let i=0;i<n;i++){
    c.save();c.translate((i-(n-1)/2)*d,0)
    const item=group[i]
    const mark=open?i<hits?'hit':null:item.mark
    if(mark){
      c.lineCap='round';c.lineJoin='round';c.lineWidth=.15*d
      c.strokeStyle=mark==='hit'?'#83ff74':'#ff4d66'
      c.beginPath()
      if(mark==='hit'){
        c.moveTo(-.31*d,0);c.lineTo(-.09*d,.22*d);c.lineTo(.31*d,-.24*d)
      }else{
        c.moveTo(-.25*d,-.25*d);c.lineTo(.25*d,.25*d)
        c.moveTo(-.25*d,.25*d);c.lineTo(.25*d,-.25*d)
      }
      c.stroke()
    }else if(open){
      c.rotate(-.66);c.fillStyle='#bcff4e'
      c.beginPath();c.moveTo(-.5*d,.07*d);c.quadraticCurveTo(0,.17*d,.5*d,-.18*d)
      c.quadraticCurveTo(.14*d,.3*d,-.5*d,.07*d);c.fill()
      sparkle(.32*d,-.07*d,.19*d)
    }else{
      sprite({id:item.id,r:d*.47},0)
    }
    c.restore()
  }
  if(open){
    c.fillStyle='#b9ff56'
    c.fillRect(-w*.4,d*.67,w*.8*clamp(remaining),d*.075)
  }
  c.restore()
}
function swipeHint(ship,progress,reverse,hand){
  const dir=reverse?-1:1
  const x=ship.x,y=ship.y,r=ship.r
  const end=x+(progress*2-1)*dir*r*1.49
  const line=v=>y+r*.14-(v-x)*.2
  c.save();c.globalAlpha*=Math.min(1,progress*8,(1-progress)*6)
  trail(x-dir*r*1.49,line(x-dir*r*1.49),end,line(end),r*.13)
  if(hand)demoHand(end,line(end),r/87)
  else sparkle(end,line(end),r*.21)
  c.restore()
}
function drawBattle(){
  const ship=shipPosition()
  ship.struck=battle.struck
  drawShip(ship,battle.open,earned)
  if(battle.open&&battle.hits<battle.limit){
    const u=(elapsed-battle.opened)/(battle.guide?1.14:.83)
    swipeHint(ship,u%1,Math.floor(u)%2,battle.guide)
  }
}
function bossDemo(){
  const t=clock%7.2
  const ship=shipPosition()
  const group=[1,4,2].map((id,i)=>({id,mark:t>=i*1.18+.93?'hit':null}))
  const open=t>=3.85
  const hits=Number(t>=4.55)+Number(t>=5.85)
  drawShip(ship,open,hits)
  drawChecklist(ship,group,open,hits,2,(7.2-t)/3.35)
  if(open){
    const u=clamp((t-3.9)/1.3,0,2)
    if(u<2)swipeHint(ship,u%1,Math.floor(u)%2,true)
    return
  }
  for(let i=0;i<3;i++){
    const age=t-i*1.18
    if(age<.1||age>1.32)continue
    const f={id:group[i].id,r:S*.074,x:ship.x+(i-1)*S*.2*age,y:ship.y+ship.r*1.34+age*H*.125,angle:0,vx:(i-1)*S*.2,vy:H*.125,hp:1}
    if(age<.93)drawFruit(f)
    else for(const side of [-1,1]){
      const split=age-.93
      c.save();c.globalAlpha=clamp(1-split*3)
      c.translate(f.x+side*f.r*split,f.y+side*f.r*split*2)
      half({...f,side,angleCut:0,spin:side*2},split);c.restore()
    }
    if(age>.58&&age<1.28){
      const tip=f.x+4*f.r*((age-.58)/.7-.5)
      trail(f.x-2*f.r,f.y,tip,f.y,S*.018);demoHand(tip,f.y,S/850)
    }
  }
}
function spaceDemo(){
  if(mission.boss)return bossDemo()
  const t=clock%3.2
  const shoot=t<1.92
  const r=S*.087
  const x=W*.5
  if(shoot){
    const u=clamp(t/1.38)
    const y=H*(.305+u*.38)
    const f={id:Math.floor(clock/3.2)%8,r,x,y,vx:0,vy:1,hp:1,angle:0}
    if(t<1.1){cometTrail(f);drawFruit(f)}
    else for(const side of [-1,1]){
      const age=t-1.1
      c.save();c.globalAlpha=clamp(1-age*1.8)
      c.translate(x+side*r*age,y+side*age*r*2)
      half({...f,side,angleCut:0,spin:side*2},age);c.restore()
    }
    const tip=x+r*4*(clamp((t-.72)/.76)-.5)
    if(t>.72&&t<1.55){trail(x-2*r,y,tip,y,S*.021);demoHand(tip,y,S/760)}
  }else{
    const side=t-1.92
    const f={id:4,r,x,y:H*(.36+.5*side),angle:.1,hp:1,vx:0,vy:1}
    if(side<.94){cometTrail(f);drawFruit(f)}
    else label('−1 ♥',x,H*.67,S*.085)
  }
}

// Stagger the bursts and keep the center clear for the trophy.
function fireworks(t){
  c.clearRect(0,0,W,H)
  for(let i=0;i<6;i++){
    const age=(t+3.6-i*.6)%3.6
    if(age>1.65)continue
    const cycle=Math.floor((t-i*.6)/3.6)
    const x=W*((i%2?.82:.18)+.08*Math.sin(cycle*4+i*17))
    const y=H*(.32+.2*Math.sin(i*5+cycle))
    c.save()
    c.translate(x,y)
    c.globalAlpha=clamp((1.65-age)*1.3)
    c.strokeStyle=['#fff275','#7effff','#ff97f2'][i%3]
    c.lineWidth=S*.004
    c.lineCap='round'
    for(let j=0;j<36;j++){
      const a=j*Math.PI/18
      const r=S*(.14+.08*Math.sin(j*12+i))*(1-Math.exp(-age*3))
      const dx=r*Math.cos(a),dy=r*Math.sin(a)
      c.beginPath()
      c.moveTo(dx*.78,dy*.78+S*.065*age*age)
      c.lineTo(dx,dy+S*.09*age*age)
      c.stroke()
      sparkle(dx,dy+S*.09*age*age,S*.009)
    }
    c.restore()
  }
  for(let i=0;i<8;i++){
    const side=i%2?1:-1,row=Math.floor(i/2)
    c.save()
    c.translate(W*.5+side*Math.min(W*.419,S*(.404+.028*Math.sin(row+t*1.5))),H*(.32+.168*row)+S*.025*Math.sin(t*4+i))
    sprite({r:Math.min(S*.074,W*.059),id:i},Math.sin(t*3+i)*.23)
    c.restore()
  }
}
