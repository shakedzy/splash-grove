const chapters=[1,4,2,3,8,7,0,5]

const stages=chapters.length*6
let medals={},level=1,page=0,mission,lives,earned,shield
try{medals=JSON.parse(localStorage.getItem('groveMedals'))||{}}catch{}
function unlocked(){
  let i=1
  while(i<stages&&medals[i])i++
  return i
}
function task(n){
  const episode=Math.floor((n-1)/6),slot=(n-1)%6
  if(episode===7){
    const boss=slot===5
    return {episode,slot,space:true,boss,goal:[16,21,27,34,41,12][slot],
      target:boss?10:-1,seconds:boss?58:30}
  }
  const target=[-1,4,-2,3,8,-1,0][episode]
  const goal=episode===6?[6,7,9,10,12,14][slot]:[8,6,4,5,7,10,4,6][episode]+slot*[2,1,1,1,1,2,1,1][episode]
  const seconds=[30,33,35,38,33,34,41,34][episode]
  return {episode,slot,target,goal,seconds,pair:target===-2,falls:episode>=5}
}
function icon(el,id){
  el.style.backgroundPosition=(id%3)*50+'% '+Math.floor(id/3)*50+'%'
}
function theme(i){
  const tile=(i-1)%4
  const bg=i===0?'url(grove.png) center/100% 100%':
    'url('+(i<=4?'worlds':'skies')+'.png) '+(tile%2?99:1)+'% '+(tile>1?99:1)+'% / 205% 205%'
  document.body.style.setProperty('--world',bg)
  sound.theme(i)
}
function arrive(i){
  state='reveal'
  comboBanner.hidden=true
  $('#overlay').hidden=$('#map').hidden=true
  c.clearRect(0,0,W,H)
  theme(i)
  document.body.classList.add('arrive')
  $('#reveal').hidden=false
  icon($('#reveal i'),chapters[i])
  $('#reveal b').textContent=(i+1)+' / 8'
  sound.music(true)
  sound.finish()
  $('#reveal button').onclick=()=>map(Math.min(i,7))
}
function laurels(el){
  el.insertAdjacentHTML('beforeend','<svg class="sprig left"><use href="#laurel"/></svg><svg class="sprig right"><use href="#laurel"/></svg>')
}
function map(i){
  state='map'
  comboBanner.hidden=true
  document.body.classList.remove('arrive')
  $('#start').hidden=$('#reveal').hidden=true
  sound.music(false)
  pointers.clear()
  c.clearRect(0,0,W,H)
  page=clamp(i,0,chapters.length-1)
  theme(page)

  $('#overlay').hidden=true
  $('#campaignScore').textContent=levelBests.reduce((sum,value)=>sum+value,0)
  $('#campaignStars').textContent=Object.values(medals).reduce((sum,value)=>sum+value,0)+' / '+stages*3
  $('#map').hidden=false
  const complete=Array.from({length:6},(_,j)=>medals[page*6+j+1]).every(Boolean)
  $('#chapter b').textContent=(page+1)+' / '+chapters.length
  if(complete)laurels($('#chapter b'))
  icon($('#chapter i'),chapters[page])
  $('#back').disabled=page===0
  $('#forward').disabled=page===chapters.length-1
  const road=$('#road')
  $('#nodes').replaceChildren()
  for(let j=0;j<6;j++){
    const n=page*6+j+1,b=document.createElement('button')
    const pt=road.getPointAtLength(road.getTotalLength()*j/5)
    b.style.left=pt.x+'%';b.style.top=pt.y+'%'
    b.disabled=n>unlocked()
    if(n===unlocked()&&!medals[n])b.className='current'
    b.textContent=n
    const lock='<path d="M15 30V22A17 17 0 0 1 49 22V30H42V22A10 10 0 0 0 22 22V30Z"/><rect x="9" y="28" width="46" height="33" rx="8"/>'
    if(j===5||b.disabled)b.innerHTML+='<svg viewBox="0 0 64 64">'+(b.disabled?lock:'<use href="#cup"/>')+'</svg>'
    if(n===stages){
      if(medals[n]){b.classList.add('champion');laurels(b)}
      else b.innerHTML+='<i class="pirate"></i>'
    }
    if(medals[n])b.innerHTML+='<small>'+'★'.repeat(medals[n])+'</small>'
    b.onclick=()=>{sound.unlock();level=n;reset()}
    $('#nodes').append(b)
  }
}
function setup(){
  mission=task(level)
  theme(mission.episode)
  if(mission.boss)sound.theme(9)
  lives=3;earned=shield=0
  $('#map').hidden=true
  icon($('#episode i'),chapters[mission.episode])
  $('#episode b').textContent=(mission.episode+1)+' / '+chapters.length
  $('#mission b').textContent=level
  const image=$('#mission i')
  image.className=''
  image.style.backgroundPosition=''
  if(mission.boss)image.className="pirate"
  else if(mission.pair)image.className='pair'
  else if(mission.target<0)image.className='all'
  else icon(image,mission.target)
  progressHUD()
}
function progressHUD(){
  $('#mission span').textContent=earned+'/'+mission.goal
  $('#mission strong').textContent='♥'.repeat(lives)+'♡'.repeat(3-lives)
}
function starRank(){return Math.min(lives,elapsed<mission.seconds*.75?3:2)}
function saveStars(){
  const rank=starRank()
  medals[level]=Math.max(rank,medals[level]||0)
  try{localStorage.setItem('groveMedals',JSON.stringify(medals))}catch{}
  return rank
}
function results(done){
  const won=done&&earned>=mission.goal&&lives>0
  const finale=won&&mission.boss
  const overlay=$('#overlay')
  overlay.className=done?(won?'win':'loss'):'paused'
  overlay.classList.toggle('finale',finale)
  $('#badge').hidden=!done
  $('#badge use').setAttribute('href',won?'#cup':lives?'#expired':'#broken')
  $('#badge em').textContent='×'
  $('#badge em').hidden=won
  $('#go use').setAttribute('href',finale?'#foldedMap':done?'#next':'#play')
  $('#summary i').replaceWith($('#mission i').cloneNode(true))
  $('#summary span').textContent=earned+' / '+mission.goal
  overlay.querySelectorAll('.confetti').forEach(el=>el.remove())
  if(won){
    for(let i=0;i<62;i++){
      const paper=document.createElement('i')
      paper.className='confetti'
      paper.style.cssText='left:'+random(0,99)+'%;background:'+colors[i%9]+';animation-delay:'+random(0,1.1)+'s;animation-duration:'+random(1.6,3.6)+'s'
      overlay.prepend(paper)
    }
    const rank=previous==='victory'?starRank():saveStars()
    $('#status').textContent='★'.repeat(rank)+'☆'.repeat(3-rank)
    if(finale){
      theme(8)
      $('#summary span').textContent=Object.keys(medals).length+' / '+stages
      laurels($('#summary span'))
      sound.fanfare()
    }else sound.finish()
  }else{
    $('#status').textContent=done?'':'Ⅱ   '+level
    if(done)sound.boom()
  }
  $('#status').hidden=done&&!won
  $('#go').hidden=done&&!won
  $('#go').ariaLabel=finale?'Map':done?'Continue':'Resume'
  $('#go').onclick=()=>{
    if(done){
      if(finale)map(7)
      else if(level%6===0)arrive(Math.floor(level/6))
      else{level++;reset()}
    }else{state=previous;$('#start').hidden=state!=='ready';$('#overlay').hidden=true;hud()}
  }
  $('#start').hidden=true
}
function bomb(x,y,r){
  c.save();c.translate(x,y);c.scale(r/50,r/50)
  c.beginPath();c.moveTo(0,-40);c.quadraticCurveTo(-1,-78,32,-64)
  c.lineWidth=7;c.strokeStyle='#542413';c.stroke()
  sparkle(32,-64,13+6*Math.sin(clock*20))
  const g=c.createRadialGradient(-20,-28,1,0,0,50)
  g.addColorStop(0,'#8895aa');g.addColorStop(.46,'#302e49');g.addColorStop(1,'#10091c')
  c.fillStyle=g;c.beginPath();c.arc(0,0,48,0,7);c.fill()
  c.lineWidth=4;c.strokeStyle='#ff3838';c.stroke()
  c.strokeStyle='#ff5445';c.lineCap='round';c.lineWidth=11
  c.beginPath();c.moveTo(-17,-17);c.lineTo(17,17);c.moveTo(-17,17);c.lineTo(17,-17);c.stroke()
  c.restore()
}
function loseHeart(f){
  if(shield>0||state!=='play')return
  shield=1.4;lives--
  progressHUD()
  if(f.id===9||f.comet)sound.boom()
  else sound.splat()
  const impact={...f,x:clamp(f.x,S*.1,W-S*.1),y:clamp(f.y,H*.25,H*.88)}
  if(f.id===9)burst(impact,28)
  effects.push({x:impact.x,y:impact.y,vx:0,vy:-S*.24,label:'−1 ♥',life:.9})
  if(!lives)overlay(true)
}
