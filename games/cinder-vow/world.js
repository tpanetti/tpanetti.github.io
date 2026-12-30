import * as T from './three.module.min.js'
const $=s=>document.getElementById(s),pi=Math.PI
export const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.5,1800)
const renderer=new T.WebGLRenderer({canvas:$('view'),antialias:false})
function resize(){
 cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?72:58;cam.updateProjectionMatrix()
 renderer.setSize(innerWidth,innerHeight,false);renderer.setPixelRatio(Math.min(1.5,devicePixelRatio,1550/innerWidth))
}
resize();addEventListener('resize',resize)
scene.background=new T.Color(0x141427);scene.fog=new T.FogExp2(0x202039,.00185)
scene.add(new T.HemisphereLight(0xd1e6ff,0x9683ba,1.45))
const sun=new T.DirectionalLight(0xffe6bd,1.5);sun.position.set(-2,4,1);scene.add(sun)
function texture(size,paint){
 let c=document.createElement('canvas');c.width=c.height=size;paint(c.getContext('2d'),size)
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.magFilter=T.NearestFilter;return t
}
const stone=texture(48,(c,n)=>{
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
 let v=155+Math.random()*80+15*Math.sin(i*.3+j*.5)
 if(!j||!i)v=245;if(i===47||j===47)v=78
 c.fillStyle='rgb('+v+','+v+','+v+')';c.fillRect(i,j,1,1)
 }
})
const halo=texture(128,c=>{
 let g=c.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'white');g.addColorStop(.2,'#ffffff75');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128)
})
function glow(parent,x,h,z,color,size){
 let m=new T.Sprite(new T.SpriteMaterial({map:halo,color,blending:T.AdditiveBlending,depthWrite:false,opacity:.65}))
 parent.add(m);m.position.set(x,h,z);m.scale.setScalar(size);return m
}
const cube=new T.BoxGeometry(),mats=new Map()
function shape(parent,x,h,z,w,b,d,color,geo=cube,lit=false){
 const key=color+'-'+lit
 if(!mats.has(key))mats.set(key,lit?new T.MeshBasicMaterial({color}):new T.MeshLambertMaterial({color,flatShading:true}))
 let m=new T.Mesh(geo,mats.get(key));parent.add(m);m.position.set(x,h,z);m.scale.set(w,b,d);return m
}
const oct=new T.OctahedronGeometry(1),cone=new T.ConeGeometry(1,1,7),tube=new T.CylinderGeometry(1,1,1,8)
const gold=0xe3a954,dark=0x211b2b,iron=0x465068,bone=0xffdeaa,red=0x9a2035
function group(parent,x=0,h=0,z=0){
 let g=new T.Group;parent.add(g);g.position.set(x,h,z);return g
}
function shadow(x,y,size){
 let m=new T.Mesh(new T.PlaneGeometry(size,size),new T.MeshBasicMaterial({map:halo,transparent:true,color:0x000000,opacity:1,depthWrite:false}))
 m.rotation.x=-pi/2;m.position.set(x,.95,-y);scene.add(m);return m
}
export const hero=group(scene),feet=[],body=group(hero),shade=shadow(0,0,82)
for(let s of [-1,1]){
 let f=group(hero,s*6,19);feet.push(f)
 shape(f,0,-8,0,8,17,9,dark);shape(f,0,-15,-2,10,8,14,iron);shape(f,0,-10,0,10,3,11,gold)
 shape(body,15*s,30,0,8,18,10,iron)
 shape(body,15*s,24,0,9,4,11,gold)
 shape(body,14*s,39,0,10,9,15,0x8493a2).rotation.z=-s*.2
 shape(body,14*s,35,0,12,3,16,gold).rotation.z=-s*.2
}
shape(body,0,30,0,22,24,14,iron);shape(body,0,43,0,24,6,18,red)
shape(body,0,51,0,10,15,10,0x68778e,tube)
shape(body,0,57,0,11,4,11,0x94a1ae,tube)
shape(body,0,52,0,10.5,2,10.5,gold,tube)
shape(body,0,61,3,4,9,16,red);shape(body,0,56,11,4,12,5,red)
const cape=group(body,0,43,9);cape.rotation.x=-.21
for(let i=-5;i<=5;i++){
 let n=34+Math.cos(i*1.3)*3
 shape(cape,i*2.45,-n/2,Math.cos(i*1.6),2.7,n,2,i%2?0xab1c32:0x82152b).rotation.z=i*.022
}
for(let s of [-1,1])for(let u of [-1,1])shape(cape,s*3,-14+u*4,3,1.5,11,1,gold).rotation.z=s*u*.6
shape(cape,0,-15,3,1.4,24,1,bone)
const blade=group(body,17,20,0);blade.rotation.z=.46;blade.rotation.x=-.55
shape(blade,0,10,0,3,24,3,dark);shape(blade,0,5,0,14,3,4,gold)
shape(blade,0,-9,0,4,26,2,0xaad9ed);shape(blade,0,-22,0,2,5,1,bone,oct)
export const enemies=[],gates=[],walls=[],lamps=[],flames=[]
const batch=[],matrix=new T.Object3D
function brick(x,y,h,w,d,b,color,rot=0){
 matrix.position.set(x,h,-y);matrix.scale.set(w,b,d);matrix.rotation.z=rot;matrix.updateMatrix()
 batch.push([matrix.matrix.clone(),new T.Color(color).multiplyScalar(.77+Math.random()*.35)])
}
function angel(i,y,tint){
 let e=group(scene,0,0,-y),a=group(e)
 enemies.push({e,a,y,shadow:shadow(0,y,135)})
 a.scale.setScalar(1+i*.16)
 shape(a,0,39,0,22,52,16,dark,cone)
 shape(a,0,55,0,23,26,17,iron,oct)
 shape(a,0,72,0,14,16,12,dark,oct)
 shape(a,0,70,10,9,7,3,0x080713)
 shape(a,0,50,16,5,10,4,tint,oct,true)
 glow(a,0,51,19,tint,44)
 for(let s of [-1,1]){
  shape(a,4*s,72,13,6,2,2,tint,cube,true).rotation.z=s*.25
  shape(a,s*12,81,1,4,24,4,gold,cone).rotation.z=-s*.65
  shape(a,s*18,90,1,3,18,3,bone,cone).rotation.z=s*.1
  shape(a,s*21,60,0,14,12,14,0x604052,oct)
  shape(a,s*23,63,0,15,7,14,gold,oct)
  shape(a,s*27,46,1,6,19,8,iron,tube).rotation.z=s*.2
  shape(a,s*29,34,3,8,10,8,tint,oct,true)
  for(let j=0;j<5;j++){
   shape(a,s*(14+j*6),49+j*4,-10,6,33+j*4,5,j%2?dark:0x581a38,oct).rotation.z=-s*.46
   shape(a,s*(4+j*3),25+j%2*6,4,5,20,6,j%2?0x831c37:0x371832,oct).rotation.z=s*.24
  }
 }
}
function torch(x,y){
 brick(x,y,22,23,23,44,iron);brick(x,y,43,32,32,8,gold)
 shape(scene,x,51,-y,18,11,18,dark,tube)
 for(let j=0;j<6;j++){
 let m=shape(scene,x+Math.cos(j*4)*7,63,-y+Math.sin(j*4)*7,6,18,6,j%2?0xff8a28:0xffec86,oct,true)
 flames.push(m)
 }
 glow(scene,x,72,-y,0xff7316,145);lamps.push([x,78,-y]);walls.push([x,y,29,29])
}
const tints=[0xff6231,0x39efd8,0xd05cff]
for(let i=0;i<3;i++){
 const y=720*i,t=tints[i],wall=[0x525473,0x306068,0x673e65][i]

 angel(i,y+66,t)
 for(let s of [-1,1]){
  if(i===1)for(let j=0;j<7;j++){
   let v=y-270+j*90,x=s*(141+j%2*40),h=136+Math.sin(j*2)*38
   brick(x,v,(360+h)/2,2,2,360-h,gold)
   shape(scene,x,h,-v,11,25,11,t,oct,true);glow(scene,x,h,-v,t,90)
   for(let u of [-1,1])shape(scene,x,h+u*18,-v,8,6,8,gold,tube)
  }
  if(i===2)for(let j=0;j<12;j++){
   let x=s*(110+j%3*27),v=y+225+j*7,h=85+j%5*31
   shape(scene,x,h/2,-v,17,h,17,0x352540,cone).rotation.z=-s*.19
   shape(scene,x+s*h*.09,h,-v,4,15,4,t,oct,true)
   walls.push([x,v,31,31])
  }
 }
 for(let s of [-1,1]){
 walls.push([s*332,y,24,720],[s*198,y+360,244,32])
 for(let j=0;j<10;j++){
 for(let k=0;k<9;k++)brick(332*s,y-320+k*80,18+36*j,24,80,36,wall)
 for(let k=0;k<4;k++)brick((110+64*k)*s,y+360,18+36*j,64,32,36,wall)
 }
 for(let k=-1;k<=1;k++){
 let x=235*s,v=y+225*k
 walls.push([x,v,53,53])
 for(let [h,w,b,c] of [[15,66,30,iron],[35,57,10,gold],[158,46,236,wall],[272,58,12,gold],[293,70,30,iron],[330,52,50,wall]])brick(x,v,h,w,w,b,c)
 for(let j=0;j<5;j++)brick(s*(228-j*30),v,271+j*19,48,47,35,iron,-s*.56)
 torch(s*172,v)
 }
 for(let x of [136,265]){
 brick(x*s,y+338,165,63,5,186,red)
 brick(x*s,y+334,259,80,8,7,gold)
 for(let u of [-1,1]){
 brick(x*s+u*27,y+334,165,2,2,180,gold)
 for(let q of [-1,1])brick(x*s+u*10,y+332,162+q*19,4,2,45,gold,u*q*.48)
 }
 brick(x*s,y+330,161,4,2,112,gold)
 }
 brick(s*81,y+360,96,14,48,192,iron)
 for(let j=0;j<9;j++)brick(s*(78-j*8),y+360,173+j*7,19,44,23,wall,-s*.72)
 }
 for(let k=0;k<10;k++)for(let j=0;j<10;j++)brick(-288+k*64,y-324+j*72,-6,64,72,12,0x45455b)
 for(let k=0;k<15;k++){
 let v=y-336+k*48
 brick(0,v,.2,115,48,.4,0x7a1931)
 for(let s of [-1,1]){
 brick(s*51,v,.55,3,48,.3,gold);brick(s*45,v,.55,1,48,.3,gold)
 }
 }
 brick(0,y,365,665,720,20,dark)
 for(let j=0;j<5;j++)brick(0,y+360,202+j*36,156,32,36,wall)
 const gate=group(scene,0,0,-y-360);gates.push(gate)
 for(let j=-5;j<=5;j++)shape(gate,j*14,94,0,13,188,14,dark)
 for(let h of [16,100,165])shape(gate,0,h,9,156,8,9,gold)
 for(let s of [-1,1])shape(gate,0,100,17,6,62,4,t,cube,true).rotation.z=s*.78
 const rose=group(scene,0,265,-y-329)
 for(let j=0;j<24;j++){
 let a=j*pi/12
 shape(rose,Math.sin(a)*57,Math.cos(a)*57,0,16,4,3,t,cube,true).rotation.z=-a
 shape(rose,Math.sin(a)*39,Math.cos(a)*39,0,3,j%2?24:48,3,bone,cube,true).rotation.z=-a
 }
 shape(rose,0,0,0,16,24,7,t,oct,true);glow(rose,0,0,3,t,216)
}
walls.push([0,-360,665,36],[0,1080+720,160,36])
brick(0,-360,180,665,36,360,iron)
const blocks=new T.InstancedMesh(cube,new T.MeshLambertMaterial({map:stone}),batch.length)
batch.forEach(([m,c],i)=>{blocks.setMatrixAt(i,m);blocks.setColorAt(i,c)});scene.add(blocks)
const lights=Array.from({length:4},()=>{let l=new T.PointLight(0xff823b,18000,305,1.8);scene.add(l);return l})
const sparks=new T.BufferGeometry();sparks.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:1400},()=>[Math.random()*560-280,Math.random()*300,360-Math.random()*2160]).flat(),3))
const fire=new T.Points(sparks,new T.PointsMaterial({size:2.5,sizeAttenuation:false,color:0xffbc65}));scene.add(fire)
export function draw(t,moving){
 lamps.sort((a,b)=>Math.abs(a[2]-hero.position.z)-Math.abs(b[2]-hero.position.z))
 lights.forEach((l,i)=>{l.position.set(...lamps[i]);l.intensity=21000+1500*Math.sin(t*12+i)})
 flames.forEach((f,i)=>{f.scale.y=16+7*Math.sin(t*8+i);f.position.y=60+f.scale.y*.36})
 enemies.forEach(({a},i)=>a.position.y=Math.sin(t*2+i)*4)
 fire.position.y=Math.sin(t*.7)*16;fire.position.x=Math.sin(t)*10
 feet.forEach((f,i)=>f.rotation.x=moving?Math.sin(t*14+i*pi)*.62:0)
 body.position.y=moving?Math.abs(Math.sin(t*14))*2:Math.sin(t*2)*.7
 cape.rotation.x=-.22+(moving?-.34:0)+.06*Math.sin(t*4)
 shade.position.set(hero.position.x,.95,hero.position.z)
 renderer.render(scene,cam)
}


