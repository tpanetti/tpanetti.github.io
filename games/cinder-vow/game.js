import {hero,cam,gates,enemies,walls,draw} from './world.js'
const $=id=>document.getElementById(id),p=SV.player.v_float,keys=new Set
let yaw=0,tilt=0,joy=[0,0],mode='walk',stage=0,hp=80,max=80,power=15,focus=1,flasks=2,turn,life,full,busy=false,hit=0,impact=0,t=0,ac,room=-1
const names=['Ash Herald','Tide Reaver','Violet King'],halls=['The Ember Nave','The Drowned Choir','Throne of Dusk'],patterns=[[10,23,10],[16,28,12],[19,36,15,30]]
function sound(freq,end,dur){
 if(!ac)return
 let o=ac.createOscillator(),g=ac.createGain(),a=ac.currentTime
 o.type='triangle';o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(end,a+dur)
 g.gain.value=.18;g.gain.exponentialRampToValueAtTime(.001,a+dur)
 o.connect(g).connect(ac.destination);o.start();o.stop(a+dur)
}
function unlock(){if(!ac&&window.AudioContext)ac=new AudioContext();if(ac?.state==='suspended')ac.resume()}
function build(){
 const boxes=walls.concat(gates.flatMap((g,i)=>{g.visible=i>=stage;return g.visible?[[0,360+720*i,155,18]]:[]}))
 SV.world=compileHull(boxes,17);SV.camera=compileHull(boxes,5)
 enemies.forEach(({e,shadow},i)=>e.visible=shadow.visible=i>=stage)
}
function release(){keys.clear();joy=[0,0];$('stick').firstElementChild.style.transform=''}
function display(){
 $('hp').textContent=hp+' / '+max;$('health').style.width=100*hp/max+'%'
 $('lv').textContent='LV '+(stage+1);$('seals').textContent='◆ '+stage+' / 3'
 $('focus').innerHTML=Array.from({length:3},(_,i)=>'<i class="'+(i<focus?'lit':'')+'"></i>').join('')
 const fight=mode==='fight'
 document.body.classList.toggle('duel',fight);$('fight').hidden=!fight;$('guide').hidden=fight;$('place').hidden=fight
 if(fight){
 $('enemy').textContent=names[stage];$('ehp').textContent=life+' / '+full;$('bar').style.width=100*life/full+'%'
 $('intent').textContent=life?'Turn '+(turn+1)+' · '+(attack()>20?'Crush':'Slash')+' for '+attack():'Seal broken'
 $('actions').innerHTML=''
 ;[['Strike',power+' dmg · +1 focus'],['Sunder',power*3+' dmg · −2 focus'],['Guard','Block 80% · +1'],['Flask','+40 HP · '+flasks+' left']].forEach(([n,d],i)=>{
 let b=document.createElement('button');b.innerHTML=n+'<span>'+d+'</span>';b.disabled=busy||i===1&&focus<2||i===3&&(!flasks||hp===max);b.onclick=()=>act(i);$('actions').append(b)
 })
 }
}
function modal(title,copy,options){
 release();const d=$('panel')
 d.innerHTML='<small>Cinder Vow</small><h1>'+title+'</h1><p>'+copy+'</p>'
 for(let [label,run] of options){let b=document.createElement('button');b.textContent=label;b.onclick=()=>{d.close();run()};d.append(b)}
 d.showModal()
}
function pause(){
 if(busy||$('panel').open)return
 modal('Journey paused','Break the three seals. Touch a guardian to fight. Guard against heavy blows and use two focus to unleash Sunder.<br><br>Move with WASD or the stick. Drag to look or use the arrow keys. Choose an action by tapping it or pressing 1–4.<br><br><a href="credits.txt" target="_blank">Engine & credits</a>',[['Resume',()=>{}],['Restart journey',()=>modal('Start over?','Your current run will end.',[['Keep playing',()=>{}],['Restart',()=>location.reload()]])]])
}
$('pause').onclick=pause;$('panel').oncancel=e=>{e.preventDefault();if($('panel').querySelector('button').textContent==='Resume')$('panel').close()}
function attack(){let a=patterns[stage];return a[turn%a.length]}
function encounter(){
 mode='fight';release();turn=0;full=life=[65,107,175][stage];busy=false;hit=impact=0
 $('log').textContent='Your turn · Choose an action';sound(155,45,.5);display()
}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function act(i){
 if(mode!=='fight'||busy||$('panel').open||$('actions').children[i]?.disabled)return
 busy=true;$('pause').disabled=true
 let dmg=[power,power*3,0,0][i]
 if(i===3){flasks--;hp=Math.min(max,hp+40)}
 focus=Math.min(3,focus+[1,-2,1,0][i]);life=Math.max(0,life-dmg)
 hit=dmg?.34:0;sound(dmg?450:260,dmg?45:650,.3)
 $('log').textContent=dmg?(i?'Sunder':'Strike')+' deals '+dmg:i===2?'Guard raised':'You drink a flask'
 display();await wait(580)
 if(life===0){
 stage++;mode='walk';build();room=-1
 sound(330,880,.55)
 if(stage===3)modal('The vow is kept','All three seals lie broken. The last guardian bows, and dawn returns to the nave.',[['Play again',()=>location.reload()]])
 else{
 const next=()=>{hp=max;focus=1;flasks=2;p[0]=0;p[1]=(stage-1)*720+105;yaw=tilt=0;release();display()}
 modal('Seal '+stage+' broken','Choose a blessing for the rest of your journey. Health and flasks are restored.',[['Tempered steel · +5 damage',()=>{power+=5;next()}],['Iron heart · +25 max HP',()=>{max+=25;next()}]])
 }
 }else{
 let taken=i===2?Math.ceil(attack()*.2):attack()
 hp=Math.max(0,hp-taken);impact=.32;sound(140,28,.32)
 $('log').textContent=names[stage]+' deals '+taken+(i===2?' through guard':'')
 display();await wait(500);turn++
 if(!hp)modal('Vesper falls','The seal holds. Your blessings are safe.',[['Retry battle',()=>{hp=max;focus=1;flasks=2;encounter()}]])
 }
 busy=false;$('pause').disabled=false;display()
}
addEventListener('keydown',e=>{
 unlock();if($('panel').open||e.repeat)return
 if(e.key==='Escape'||e.code==='KeyP')pause()
 else if(mode==='fight'&&/^[1-4]$/.test(e.key))act(+e.key-1)
 else keys.add(e.code)
})
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',release)
addEventListener('pointerdown',unlock,true)
function drag(el,move,end){
 let id
 el.onpointerdown=e=>{if(id!=null||mode!=='walk')return;id=e.pointerId;el.setPointerCapture(id);move(e,true)}
 el.onpointermove=e=>{if(e.pointerId===id)move(e,false)}
 el.onlostpointercapture=e=>{if(e.pointerId===id){id=null;end()}}
}
drag($('stick'),e=>{
 let rect=$('stick').getBoundingClientRect(),x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2,k=Math.max(32,Math.hypot(x,y))
 joy=[x/k,-y/k];$('stick').firstElementChild.style.transform='translate('+x*32/k+'px,'+y*32/k+'px)'
},release)
let prev
drag($('view'),(e,start)=>{
 if(!start){yaw+=(e.clientX-prev[0])*.007;tilt=Math.max(-.28,Math.min(.48,tilt+(e.clientY-prev[1])*.004))}
 prev=[e.clientX,e.clientY]
},()=>{})
const key=k=>Number(keys.has(k))
function explore(dt){
 yaw+=(key('ArrowRight')-key('ArrowLeft'))*dt*2.3
 let x=key('KeyD')-key('KeyA')+joy[0],y=key('KeyW')-key('KeyS')+key('ArrowUp')-key('ArrowDown')+joy[1]
 walk(x,y,yaw,dt)
 let r=Math.min(2,Math.max(0,Math.floor((p[1]+360)/720)))
 if(r!==room){
 room=r;$('room').textContent=halls[r];$('chapter').textContent='Cinder Vow  /  '+['I','II','III'][r]
 $('guide').textContent=r<stage?'Seal broken · Walk through the gate':'Touch the '+names[r]+' to fight'
 }
 hero.position.set(p[0],0,-p[1]);hero.rotation.y=-yaw-(x||y?Math.atan2(x,y):0)
 let f=[],right=[];Vec.AngleVectors([0,90-yaw*180/Math.PI,0],f,right)
 let back=cam.aspect<1?165:156
 let org=[p[0],p[1],52],dest=[p[0]-f[0]*back,p[1]-f[1]*back,110+tilt*100]
 let a=traceHull(SV.camera,org,dest).endpos
 cam.position.set(a[0],a[2],-a[1]);cam.lookAt(p[0]+f[0]*105,63-tilt*80,-p[1]-f[1]*105)
 hero.visible=Math.hypot(a[0]-p[0],a[1]-p[1])>26
 if(stage<3&&Math.hypot(p[0],p[1]-enemies[stage].y)<41)encounter()
 return !!(x||y)
}
function battle(){
 const {e,y}=enemies[stage],narrow=cam.aspect<1
 hero.visible=true;hero.position.set((narrow?-42:-65)+hit*62,0,-y+31);hero.rotation.y=-1.08
 e.position.x=(narrow?38:65)-impact*64;enemies[stage].shadow.position.x=e.position.x;e.rotation.y=-1.02
 cam.position.set(0,67+impact*7,-y+(narrow?Math.max(250,144/cam.aspect):innerHeight<530?312:274))
 cam.lookAt(0,narrow?47:51,-y)
}
p[1]=-155;build();display()
let last=performance.now()
function loop(now){
 let dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;hit=Math.max(0,hit-dt);impact=Math.max(0,impact-dt)
 let moving=false
 if(mode==='fight')battle()
 else if(!$('panel').open)moving=explore(dt)
 draw(t,moving);requestAnimationFrame(loop)
}
loop(last)


