// Cinder Vow • WebQuake host and runtime BSP clip hull builder
const PR={entvars:{origin:0,origin1:1,origin2:2,velocity:3,velocity1:4,velocity2:5,mins:6,maxs:9}},
ED={Vector:(e,n)=>e.v_float.slice(n,n+3),SetVector:(e,n,v)=>e.v_float.splice(n,3,...v)},
Host={},Sys={Error:s=>{throw Error(s)}},Con={DPrint:()=>{}},Mod={contents:{solid:-2,empty:-1}}
SV.player={v_float:Array(12).fill(0)}
SV.accelerate={value:18}
SV.Impact=()=>{}
function compileHull(boxes,r){
 const planes=[],clipnodes=[]
 for(let [x,y,w,d] of boxes){
  let next=planes.length+4
  for(let [type,dist,side] of [[0,x-w/2-r,0],[0,x+w/2+r,1],[1,y-d/2-r,0],[1,y+d/2+r,1]]){
   let i=planes.length, inside=i+1===next?-2:i+1
   planes.push({type,dist,normal:type?[0,1,0]:[1,0,0]})
   clipnodes.push({planenum:i,children:side?[next,inside]:[inside,next]})
  }
 }
 for(let n of clipnodes)n.children=n.children.map(i=>i===planes.length?-1:i)
 return {planes,clipnodes,firstclipnode:0,lastclipnode:planes.length-1}
}
function traceHull(h,a,b){
 const t={allsolid:true,plane:{},fraction:1,endpos:b.slice(),ent:{}}
 SV.RecursiveHullCheck(h,0,0,1,a,b,t)
 return t
}
SV.Move=(a,min,max,b)=>traceHull(SV.world,a,b)
function walk(x,y,yaw,dt){
 const f=[],r=[],p=SV.player.v_float
 Vec.AngleVectors([0,90-yaw*180/Math.PI,0],f,r)
 const speed=162/Math.max(1,Math.hypot(x,y))
 p[3]*=Math.exp(-16*dt); p[4]*=Math.exp(-16*dt)
 Host.frametime=dt
 SV.Accelerate(f.map((v,i)=>(v*y+r[i]*x)*speed),false)
 SV.FlyMove(SV.player,dt)
}
