const colors=['#ff3036','#ff4262','#ffad10','#cb43ff','#ff2246','#ffe427','#fff22a','#ff807c','#ffdb00','#ff462c']
// Paint each cut surface once, then tilt it into view as the halves roll.
const pulp=['#fff1ad','#ff3546','#ff9811','#ffb424','#ff3750','#ffd523','#ffe43e','#ffbd66']
const surfaces=pulp.map((color,id)=>{
  const face=document.createElement('canvas')
  face.width=face.height=256
  const g=face.getContext('2d')
  g.translate(128,128)
  const oval=(x,y,w,h,fill,angle=0)=>{
    g.fillStyle=fill;g.beginPath();g.ellipse(x,y,w,h,angle,0,2*Math.PI);g.fill()
  }
  const citrus=id===2||id===6
  oval(0,0,127,127,id===1?'#46ae2e':colors[id])
  oval(0,0,120,120,'#fffadb')
  const glow=g.createRadialGradient(-23,-34,4,0,0,115)
  glow.addColorStop(0,'#fff3b7');glow.addColorStop(.44,color);glow.addColorStop(1,id===1?'#ff6472':color)
  oval(0,0,113,113,glow)
  for(let i=0;i<270;i++){
    const a=i*2.4,r=109*Math.sqrt(i/270)
    oval(Math.cos(a)*r,Math.sin(a)*r,citrus?5:2.2,1.6,'#ffffff42',a)
  }
  const n=[5,13,10,0,22,18,9,0][id]
  for(let i=0;i<n;i++){
    g.rotate(Math.PI*2/n)
    if(citrus){
      g.fillStyle='#fffbd7';g.fillRect(-2,0,4,115)
    }else if(id===1||id===0){
      const y=id===0?31:72+9*Math.sin(i*4)
      oval(0,y,5,11,'#51232a',.23)
      oval(-1,y-3,1.8,4,'#f3bc85',.23)
    }else oval(0,85,3,id===4?15:23,'#ffef8b98')
  }
  if(citrus)oval(0,0,15,15,'#fffbd7')
  if(id===5)oval(0,0,38,38,'#fff697')
  if(id===4)oval(0,0,34,46,'#ffb59b')
  if(id===3||id===7){
    oval(0,0,48,61,'#e96334')
    oval(0,0,34,51,'#97401e')
    oval(-6,-6,24,42,'#cc6d30')
  }
  g.strokeStyle='#ffffffa6';g.lineWidth=5;g.beginPath();g.arc(0,0,104,3.5,4.55);g.stroke()
  return face
})

function splitFruit(f,angle){
  const dx=Math.cos(angle),dy=Math.sin(angle)
  const impulse=.32*S+f.r*1.45
  const driftX=clamp(f.vx*.24,-S*.2,S*.2)+dx*S*.07
  const driftY=clamp(f.vy*.2,-S*.14,S*.14)-S*.41+dy*S*.07
  for(const side of [-1,1]){
    effects.push({...f,side,angleCut:angle,spin:side*random(1.15,2.45),
      vx:driftX-side*dy*impulse,vy:driftY+side*dx*impulse,life:.88})
  }
  for(let i=0;i<42;i++){
    const a=angle+(i%2?Math.PI:0)+random(-1,1)*(i%3?.62:1.65)
    const speed=random(.23,.99)*S
    effects.push({x:f.x,y:f.y,vx:Math.cos(a)*speed+driftX,vy:Math.sin(a)*speed+driftY,
      drop:true,spark:i%8===0,r:random(.03,.14)*f.r,life:random(.28,.72),
      color:i%3?colors[f.id]:pulp[f.id]||'#fff26d'})
  }
}
function half(p,age){
  const turn=Math.sin(Math.min(1,age*4.6)*Math.PI/2)
  c.rotate(p.angleCut+p.spin*age)
  c.save()
  c.beginPath();c.rect(-2*p.r,0,4*p.r,p.side*2*p.r);c.clip()
  sprite(p,p.angle-p.angleCut)
  c.restore()
  if(surfaces[p.id]){
    const w=p.r*.86,h=w*turn*(.55+.13*Math.sin(age*7))
    c.drawImage(surfaces[p.id],-w,-h,2*w,2*h)
  }
}
function droplet(p){
  const r=p.r*clamp(p.life*5)
  c.rotate(Math.atan2(p.vy,p.vx))
  c.scale(r*(1+Math.min(1.6,Math.hypot(p.vx,p.vy)/S)),r)
  c.fillStyle=p.color
  c.beginPath();c.moveTo(-1.9,0)
  c.quadraticCurveTo(.12,-1.42,.79,-.57)
  c.bezierCurveTo(1.56,.42,.49,1.15,-.4,.56)
  c.closePath();c.fill()
  c.fillStyle='#ffffff99';c.beginPath();c.ellipse(.39,-.35,.26,.17,0,0,7);c.fill()
}

// Both the tutorial and live impacts use the same clock-driven animations.
function iceShards(r,t){
  if(t<0||t>=.74)return
  for(let i=0;i<26;i++){
    const a=i*2.4,v=r*(2.7+3.4*Math.sin(9*i)**2)
    const distance=r*.81+v*t
    const size=r*(.09+.17*Math.cos(13*i)**2)
    c.save()
    c.globalAlpha*=clamp((.74-t)*3)
    c.translate(Math.cos(a)*distance,Math.sin(a)*distance+r*t*(6*t-2))
    if(i%4===1)sparkle(0,0,size*1.4)
    else{
      c.rotate(a+t*(i%2?9:-7))
      c.scale(size,size*(.65+i%3*.19))
      c.lineWidth=.13;c.lineJoin='round';c.strokeStyle='#eaffff'
      c.beginPath();c.moveTo(-1,-.46);c.lineTo(.3,-.95);c.lineTo(1.2,.55);c.lineTo(-.47,.78);c.closePath()
      c.fillStyle='#42baf7';c.fill();c.stroke()
      c.beginPath();c.moveTo(-1,-.46);c.lineTo(.3,-.95);c.lineTo(-.47,.78)
      c.fillStyle='#bcfaff';c.fill()
      c.beginPath();c.moveTo(.3,-.95);c.lineTo(1.2,.55);c.lineTo(.31,-.19)
      c.fillStyle='white';c.fill()
    }
    c.restore()
  }
}

// Local origin is the point where the fruit touches the ground.
function groundSplat(f,t){
  if(t<0||t>=.7)return
  c.save()
  c.globalAlpha*=clamp((.7-t)*4)
  const r=f.r,spread=clamp(t/.09)
  c.fillStyle=colors[f.id]
  c.beginPath();c.ellipse(0,0,1.62*r*spread,.14*r*spread,0,0,2*Math.PI);c.fill()
  for(let i=0;i<16;i++){
    const k=i%8
    const y=t*(10*t-2.7-k%4)
    if(y>0)continue
    c.save()
    c.translate((i<8?-1:1)*r*(.68+t*(2+k*.7)),r*y)
    droplet({r:r*(.07+.026*(k%4)),life:.7-t,vx:i<8?-S:S,vy:S*y,color:k%3?colors[f.id]:pulp[f.id]})
    c.restore()
  }
  const compression=.72*spread+.11*Math.sin(t*39)*Math.exp(-6*t)
  c.translate(0,-r*.91*(1-compression))
  c.scale(1+compression*.66,1-compression)
  sprite(f,f.angle)
  c.restore()
}

// Branches follow the peel as the apple spins. Keep the face readable.
const fractures=[
  new Path2D('M-74 -18 L-57 -31 L-49 -18 L-25 -35 L-9 -24 L12 -39 M-49 -18 L-62 -5 L-54 8 M-25 -35 L-29 -51 L-17 -47'),
  new Path2D('M70 35 L55 26 L47 44 L28 37 L18 57 L-1 51 L-15 72 M47 44 L54 60 M18 57 L28 73'),
  new Path2D('M57 -35 L48 -30 L32 -39 L12 -39 M-72 48 L-48 36 L-37 51 L-18 42 L-1 51 M-37 51 L-42 65')
]
function drawCracks(f){
  const damage=f.maxHp-f.hp
  if(!damage)return
  c.save()
  c.scale(f.r/100,f.r/100)
  c.lineJoin='round';c.lineCap='round'
  for(let i=0;i<damage;i++){
    const path=fractures[i]
    const flash=i===damage-1&&clock-f.struck<.19
    c.lineWidth=8;c.strokeStyle='#580e21';c.stroke(path)
    c.lineWidth=flash?5:3.5;c.strokeStyle=flash?'#fffde3':'#ffe28a';c.stroke(path)
  }
  c.restore()
}
