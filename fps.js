const scene = new THREE.Scene();
const view = new THREE.PerspectiveCamera(68, 1100/620, .5, 2600);
const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setSize(1100,620);
scene.background = new THREE.Color(0xffc6a0);
scene.fog = new THREE.FogExp2(0xe6b69d, .00115);
scene.add(new THREE.HemisphereLight(0xfff5ec,0x888aa0,1.7));
const sun = new THREE.DirectionalLight(0xffdfaf,2);
sun.position.set(-3,5,2);
scene.add(sun);

const cube = new THREE.BoxGeometry();
const paint = new THREE.MeshLambertMaterial();
const transform = new THREE.Object3D();
const tint = new THREE.Color();
function batch(size){
  const mesh = new THREE.InstancedMesh(cube,paint,size);
  mesh.count = 0;
  mesh.frustumCulled = false;
  scene.add(mesh);
  return mesh;
}
const city = batch(20000), actors = batch(8000);
function box(mesh,x,h,y,w,t,d,color,angle=0){
  if(mesh.count >= mesh.instanceMatrix.count) return;
  transform.position.set(x,h,y);
  transform.rotation.y = -angle;
  transform.scale.set(w,t,d);
  transform.updateMatrix();
  mesh.setMatrixAt(mesh.count,transform.matrix);
  mesh.setColorAt(mesh.count++,tint.set(color));
}
box(city,2600,-4,1600,5300,8,3300,0x454957);
for(const b of buildings){
  const {x,y,w,h,tone} = b, top = 160+tone*80;
  box(city,x+w/2,top/2,y+h/2,w,top,h,[0x756563,0x485566,0x826c5b][tone]);
  box(city,x+w/2,top,y+h/2,w+6,8,h+6,0x303542);
  box(city,x+w/2,22,y+h/2,w+2,44,h+2,0x343948);
  for(let level=76;level<top;level+=50){
    for(const face of [-1,1]){
      for(let i=32;i<w-16;i+=60)
        box(city,x+i,level,y+h*(1+face)/2,31,26,3,Math.random()<.13?0xffb966:0x192334);
      for(let i=32;i<h-16;i+=60)
        box(city,x+w*(1+face)/2,level,y+i,3,26,31,Math.random()<.13?0xffb966:0x192334);
    }
  }
}
for(let i=0;i<5;i++){
  const y=[105,2010,1050,3050,3200][i];
  for(let x=10;x<5200;x+=115) box(city,x,.1,y,62,.2,5,0xdca654);
}
for(let x=105;x<5200;x+=940)
  for(let y=10;y<3200;y+=115) box(city,x,.1,y,5,.2,62,0xf0dab2);
for(const edge of [0,1]){
  box(city,2600,38,edge*3200,5200,76,5,0x666474);
  box(city,edge*5200,38,1600,5,76,3200,0x666474);
}

function monster(z,kind,r){
  const scale=r/18, a=Math.atan2(player.y-z.y,player.x-z.x);
  const step=Math.sin(timeNow*.009+z.x*.013);
  const skin=kind==='yeti'?0xc2eaff:kind==='boss'?0xae70cb:0x91ac73;
  const coat=kind==='heavy'?0xb36736:kind==='yeti'?0xe9eef5:0x483343;
  function part(f,h,s,w,t,d,c){
    box(actors,z.x+scale*(f*Math.cos(a)-s*Math.sin(a)),h*scale,
      z.y+scale*(f*Math.sin(a)+s*Math.cos(a)),w*scale,t*scale,d*scale,c,a);
  }
  part(0,.45,0,34,.6,29,0x292833);
  part(0,39,0,18,30,24,coat);
  part(5,62,0,19,20,21,skin);
  part(15,57,0,2,4,10,0x572530);
  for(const side of [-1,1]){
    part(side*step*7,13,side*7,11,26,10,0x222637);
    part(10,46+side*step*3,side*15,29,8,7,skin);
    part(15,65,side*5,2,4,5,0xff3311);
  }
}

function renderFPS(){
  view.position.set(player.x,player.height,player.y);
  view.fov = 68 - 22 * player.zoom;
  view.updateProjectionMatrix();
  view.rotation.set(pitch,-yaw-Math.PI/2,0,'YXZ');
  actors.count=0;
  for(const z of zombies)
    if(z.alive && Math.hypot(z.x-player.x,z.y-player.y)<1800) monster(z,z.type,z.r);
  if(yetiActive) monster(yetiPos,'yeti',23);
  if(heliActive){
    const {x,y}=heliPos;
    box(actors,x,180,y,60,44,105,0x263736);
    box(actors,x,186,y-45,51,24,22,0x75adc9);
    box(actors,x,190,y+82,13,14,86,0x283438);
    box(actors,x,209,y,190,5,12,0x15191d,heliRot);
  }
  for(const m of medipacks) if(!m.taken){
    box(actors,m.x,13,m.y,25,22,25,0xe62232);
    box(actors,m.x,13,m.y,26,5,26,0xffffff);
    box(actors,m.x,13,m.y,5,16,26,0xffffff);
    box(actors,m.x,13,m.y,26,16,5,0xffffff);
  }
  for(const b of bullets){
    const size=b.type==='flame'?b.r:2;
    box(actors,b.x,b.height,b.y,size,size,size,b.color);
  }
  for(const p of particles) if(p.type==='blood') box(actors,p.x,32+p.life*30,p.y,3,4,3,0xb01927);
  actors.instanceMatrix.needsUpdate=true;
  if(actors.instanceColor) actors.instanceColor.needsUpdate=true;
  renderer.render(scene,view);
  ctx.drawImage(renderer.domElement,0,0);
  drawGun();
}

function drawGun(){
  const id=player.currentWeapon;
  ctx.save();
  ctx.translate(620-70*player.zoom,410-53*player.zoom+(player.reloadTime>0?135:0)+player.barrelSpin*95);
  ctx.rotate(-.62*(1-player.zoom));
  if(muzzleFlash>0){
    ctx.fillStyle='#ffb029';
    ctx.beginPath();
    for(let i=0;i<16;i++){
      const radius=i%2?18:65;
      ctx.lineTo(radius*Math.cos(i*Math.PI/8),radius*Math.sin(i*Math.PI/8));
    }
    ctx.fill();
  }
  const metal=ctx.createLinearGradient(-44,0,44,0);
  ['#11161b','#606971','#343944','#141820'].forEach((c,i)=>metal.addColorStop(i/3,c));
  ctx.fillStyle=metal;
  ctx.fillRect(-17,0,34,110);
  ctx.fillRect(-44,86,88,310);
  ctx.fillStyle=['#23282f','#905234','#dc6b23'][id];
  ctx.fillRect(-33,45,66,76);
  ctx.fillStyle='#141921';
  for(let i=0;i<6;i++) ctx.fillRect(-28,49+i*12,56,5);
  ctx.fillRect(-20,124,40,102);
  ctx.fillStyle='#73ffda';
  ctx.fillRect(-4,133,8,6);
  ctx.restore();
  ctx.save();
  ctx.translate(550,310);
  ctx.shadowColor='black';
  ctx.shadowBlur=4;
  ctx.fillStyle='white';
  for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);ctx.fillRect(5,-1,10,2);}
  ctx.restore();
}

function drawStart(){
  ctx.save();
  ctx.fillStyle='#0a101ac9';
  ctx.fillRect(0,218,1100,184);
  ctx.textAlign='center';
  ctx.fillStyle='#ffb45e';
  ctx.font='900 52px Segoe UI';
  ctx.fillText('ZOMBIE SIEGE',550,286);
  ctx.fillStyle='white';
  ctx.font='600 23px Segoe UI';
  ctx.fillText('Klicken oder tippen zum Spielen',550,335);
  ctx.font='18px Segoe UI';
  ctx.fillText('Mit Maus oder Wischen umsehen',550,370);
  ctx.restore();
}
function pause(){
  playing=false;
  for(const k in keys) keys[k]=false;
}
function look(dx,dy){
  const sensitivity=.0025*(1-.45*player.zoom);
  yaw+=dx*sensitivity;
  pitch=clamp(pitch-dy*sensitivity,-1.22,1.22);
  player.dirX=Math.cos(yaw);
  player.dirY=Math.sin(yaw);
}
let touch=null, lastX,lastY;
canvas.onpointerdown=e=>{
  if(gameOver || e.button!==0) return;
  if(e.pointerType==='touch'){
    touch=e.pointerId;
    lastX=e.clientX;
    lastY=e.clientY;
    canvas.setPointerCapture(touch);
  }else if(!playing){
    canvas.requestPointerLock?.()?.catch(()=>{});
  }else keys.Fire=true;
  playing=true;
};
canvas.onpointermove=e=>{
  if(e.pointerId===touch && playing){
    look((e.clientX-lastX)*3,(e.clientY-lastY)*3);
    lastX=e.clientX;
    lastY=e.clientY;
  }
};
canvas.onlostpointercapture=()=>touch=null;
document.onmousemove=e=>{
  if(playing && !gameOver && (document.pointerLockElement===canvas || e.target===canvas))
    look(e.movementX,e.movementY);
};
// Mouse buttons can be held together. Pointerdown only reports the first.
document.onmousedown=e=>{
  if(!playing || gameOver || (e.target!==canvas && !document.pointerLockElement)) return;
  if(e.button===2) keys.Aim=true;
  if(e.button===0 && document.pointerLockElement===canvas) keys.Fire=true;
};
document.onmouseup=e=>{
  if(e.button===0) keys.Fire=false;
  if(e.button===2) keys.Aim=false;
};
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onwheel=e=>{
  if(!playing || gameOver || !e.deltaY) return;
  e.preventDefault();
  const count=player.weapons.length;
  switchWeapon((player.currentWeapon+Math.sign(e.deltaY)+count)%count);
};
document.onpointerlockchange=()=>{if(!document.pointerLockElement) pause();};
window.onblur=pause;
window.onkeydown=window.onkeyup=e=>{
  if(/^Key[WASDCE]$/.test(e.code)) keys[e.code[3]]=e.type==='keydown';
  if(e.code==='Escape') pause();
};
requestAnimationFrame(loop);
