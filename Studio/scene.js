function venue(){
const T=THREE,canvas=document.querySelector('canvas'),r=new T.WebGLRenderer({canvas,alpha:true,antialias:true}),s=new T.Scene(),c=new T.PerspectiveCamera(36,1,.1,100)
r.setPixelRatio(Math.min(devicePixelRatio,1.5))
s.add(new T.HemisphereLight(0xfff8ef,0xc58378,1.72))
const sun=new T.DirectionalLight(0xffeddc,2.05);sun.position.set(-6,10,5);s.add(sun)
const gold=0xc38b3d,ivory=0xffead2,pink=0xc45366,rose=0x8c203c,pi=Math.PI
let seed=733
function rnd(){return (seed=seed*16807%2147483647)/2147483647}
const batch={},obj=new T.Object3D()
function add(k,x,y,z,w,h,d,col,angle=0){
 obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.z=angle;obj.updateMatrix()
 ;(batch[k]??=[]).push([obj.matrix.clone(),new T.Color(col)])
}
function post(x,y,z,a,b,col){add('rod',x,y,z,a,b,a,col)}
function ball(x,y,z,a,col){add('orb',x,y,z,a,a,a,col)}
function ring(x,y,z,a,col){add('ring',x,y,z,a,a,a,col)}
function bloom(x,y,z,a){
 const color=[0xe76375,0xffabb0,0xffede2,0xcb2b53,0x8d1238,0xe3a879,0x637448][Math.floor(7*rnd())]
 ball(x,y,z,a,color)
 for(let j=0;j<5;j++)ball(x+a*.69*Math.sin(j*1.257),y+a*.69*Math.cos(j*1.257),z+.03,a*.68,color)
}
for(let i=0;i<4;i++){
 post(0,.1+i*.2,0,5.35-i*.32,.2,ivory)
 post(0,.17+i*.2,0,5.37-i*.32,.032,gold)
}
for(let side of [-1,1]){
 for(let z of [-1.6,1.6]){
 const x=side*3.45
 post(x,3.38,z,.15,5.3,gold)
 for(let j=0;j<12;j++)post(x+.15*Math.cos(j*pi/6),3.45,z+.15*Math.sin(j*pi/6),.042,4.4,ivory)
 for(let j=0;j<7;j++)for(let y of [1+j*.12,5.89-j*.12])post(x,y,z,.37-.033*j,.12,j%2?gold:ivory)
 for(let j=0;j<60;j++)bloom(x+.23*Math.sin(j*.28),1+j*.083,z+.23*Math.cos(j*.28),.078+rnd()*.06)
 }
 // Gathered silk drapes
 for(let j=0;j<26;j++){
 const pts=[]
 for(let i=0;i<=18;i++){
 let u=i/18
 pts.push(new T.Vector3(side*(3.05+.07*j+(1.07-.05*j)*Math.sin(pi*u)),.82+5.18*u,-.35+.09*Math.sin(j*1.6)))
 }
 const cloth=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),20,.074,6),new T.MeshStandardMaterial({color:j%4?0xe79796:0xfcb7a9}))
 s.add(cloth)
 }
 for(let j=0;j<100;j++)bloom(side*(3.2+rnd()*1.1),.9+rnd()*.78,1+rnd()*1.25,.09+rnd()*.12)
 for(let z of [2.65,3.5]){
 let x=side*(z===2.65?2.98:2.36)
 post(x,1.49,z,.065,1.72,gold)
 for(let y of [.86,1,2,2.22])post(x,y,z,y===1?.18:.31,.1,gold)
 for(let j=0;j<6;j++)add('orb',x+.24*Math.sin(j),2.38,z+.24*Math.cos(j),.045,.14,.045,0xffda70)
 }
}
for(let z of [-1.6,1.6]){
 add('box',0,6,z,8.2,.22,.35,gold)
 for(let i=0;i<330;i++)bloom(rnd()*8.4-4.2,5.9+rnd()*.54,z+rnd()*.47,.065+rnd()*.124)
}
for(let i=-20;i<=20;i++){
 let end=.38+.54*(1+Math.cos(i*pi/5))
 for(let j=0;j<end;j+=.11)ball(i*.194,5.92-j,1.68,.054,j% .44<.12?gold:ivory)
 ball(i*.194,5.92-end,1.68,.084,gold)
}
for(let a of [1.91,2.03,2.45])ring(0,2.92,-1.53,a,gold)
for(let i=0;i<310;i++){
 const a=rnd()*pi*2,rad=2.04+rnd()*.47
 bloom(rad*Math.cos(a),2.92+rad*Math.sin(a),-1.45+rnd()*.38,.07+rnd()*.12)
}
for(let i=0;i<24;i++)add('orb',.98*Math.sin(i*pi/12),2.95+.98*Math.cos(i*pi/12),-1.65,.12,.59,.08,gold,-i*pi/12)
ring(0,2.95,-1.61,.44,gold)
for(let i=-10;i<=10;i++){
 add('orb',i*.131,1.64,-.38,.23,.74-.002*i*i,.26,ivory)
 ball(i*.131,2.31-.002*i*i,-.38,.056,gold)
}
add('box',0,1.07,0,3.3,.32,1.28,gold)
add('orb',0,1.34,0,1.79,.24,.83,ivory)
for(let k of [-1,1]){
 add('orb',k*1.5,1.54,0,.24,.28,.67,gold)
 add('box',k*.99,1.81,.09,.6,.59,.27,rose,k*.18)
}
for(let i=0;i<520;i++){
 let a=rnd()*pi*2,d=3.85+rnd()*.53
 add('orb',Math.cos(a)*d,.811,Math.sin(a)*d,.049,.018,.037,rnd()>.5?pink:rose)
}
const room=new T.Group()
s.add(room)
const tableGeo=new T.CylinderGeometry(1,1.12,1,24),chairGeo=new T.BoxGeometry(.36,.8,.38)
const fabric=new T.MeshStandardMaterial({color:ivory}),seat=new T.MeshStandardMaterial({color:rose})
for(let i=0;i<44;i++){
 const x=(i%11-5)*3.5,z=8+Math.floor(i/11)*3.8
 const table=new T.Mesh(tableGeo,fabric);table.position.set(x,.55,z);room.add(table)
 for(let j=0;j<10;j++){
 const a=j*pi/5,chair=new T.Mesh(chairGeo,seat)
 chair.position.set(x+1.38*Math.cos(a),.4,z+1.38*Math.sin(a));chair.rotation.y=-a;room.add(chair)
 }
}
for(let [k,geo] of Object.entries({box:new T.BoxGeometry(),orb:new T.SphereGeometry(1,9,6),ring:new T.TorusGeometry(1,.014,8,96),rod:new T.CylinderGeometry(1,1,1,64)})){
 let mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.63}),batch[k].length)
 batch[k].forEach(([m,color],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,color)})
 s.add(mesh)
}
let frame,turn=0
function draw(){
 frame=null
 const mobile=innerWidth<800,t=Math.min(1,Math.max(0,scrollY/innerHeight)),a=.28-t*.63+turn
 const dist=Math.max(19-t*1.2,20/c.aspect)
 const u=Math.max(0,(t-.36)/.64)
 room.visible=u>.03
 room.scale.setScalar(Math.min(1,u*4))
 room.position.z=8*(1-room.scale.x)
 const radius=dist*(1-u)+Math.max(57,88/c.aspect)*u
 c.position.set(radius*Math.sin(a)*(.98-.52*u),radius*(.23+.52*u)+3,radius*Math.cos(a)*(.98-.31*u)+u*9)
 c.lookAt(0,3.05-2*u,u*9);c.setViewOffset(innerWidth,innerHeight,mobile?0:-innerWidth*.21*(1-t),mobile?-innerHeight*.202*(1-t):0,innerWidth,innerHeight)
 
 c.updateProjectionMatrix();r.render(s,c)
}
function update(){if(!frame&&scrollY<innerHeight*2.2)frame=requestAnimationFrame(draw)}
function resize(){r.setSize(innerWidth,innerHeight,false);c.aspect=innerWidth/innerHeight;update()}
onresize=resize;addEventListener('scroll',update);resize()
document.querySelectorAll('[data-turn]').forEach(b=>b.onclick=()=>{turn+=Number(b.dataset.turn);update()})
}
try{venue()}catch(e){console.error(e);document.body.classList.add('fallback')}
