// Escort drone. Coordinates use the same ground plane as the player.
const guard={x:0,y:0,cooldown:0,angle:0,active:false,engaged:false};
let walls=[];
function buildSightWalls(){
  walls=buildings.map(b=>new THREE.Box3(
  new THREE.Vector3(b.x,0,b.y),new THREE.Vector3(b.x+b.w,160,b.y+b.h)));
}
const sight=new THREE.Ray(), contact=new THREE.Vector3();
function clearPath(a,b){
  sight.origin.set(a.x,46,a.y);
  sight.direction.set(b.x-a.x,0,b.y-a.y);
  const distance=sight.direction.lengthSq();
  sight.direction.normalize();
  return !walls.some(w=>sight.intersectBox(w,contact) && contact.distanceToSquared(sight.origin)<distance);
}
function updateGuard(dt){
  // Fly beside the player, shifting away from the sights while aiming.
  const side=61+player.zoom*46;
  const anchor={x:player.x+player.dirX*85+player.dirY*side,
                y:player.y+player.dirY*85-player.dirX*side};
  obstaclePush(anchor,anchor.x,anchor.y,14);
  if(!clearPath(player,anchor)){
    anchor.x=player.x;anchor.y=player.y;
  }
  if(!guard.active || Math.hypot(guard.x-player.x,guard.y-player.y)>180 || !clearPath(player,guard)){
    guard.x=anchor.x;guard.y=anchor.y;
    guard.active=true;
  }
  const follow=1-Math.exp(-9*dt);
  obstaclePush(guard,guard.x+(anchor.x-guard.x)*follow,guard.y+(anchor.y-guard.y)*follow,14);
  guard.cooldown-=dt;
  if(guard.cooldown>0) return;
  let target=null, closest=490;
  function consider(enemy){
    const d=Math.hypot(enemy.x-player.x,enemy.y-player.y);
    if(d<closest && clearPath(guard,enemy)){
      closest=d;
      target=enemy;
    }
  }
  for(const z of zombies) if(z.alive) consider(z);
  if(yetiActive && !yetiEating) consider(yetiPos);
  guard.engaged=!!target;
  if(!target){
    guard.cooldown=.09;
    guard.angle=yaw;
    return;
  }
  guard.angle=Math.atan2(target.y-guard.y,target.x-guard.x);
  guard.cooldown=.23;
  // Use normal bullet collisions so walls, damage, points and drops stay consistent.
  bullets.push({x:guard.x,y:guard.y,height:46,rise:0,
    vx:1120*Math.cos(guard.angle),vy:1120*Math.sin(guard.angle),
    fast:true,life:.59,r:4,damage:1,type:'guard',color:0x55ffff});
}
const drone=new THREE.Group();
scene.add(drone);
function hull(x,y,z,w,h,d,color,glow=false){
  const material=glow?new THREE.MeshBasicMaterial({color}):new THREE.MeshPhongMaterial({color,map:brushed});
  const obj=new THREE.Mesh(cube,material);
  obj.scale.set(w,h,d);obj.position.set(x,y,z);
  drone.add(obj);
  return obj;
}
const rotors=[];
hull(0,0,0,16,8,12,0x24435c);
hull(0,4,0,13,3,11,0xe4efff);
hull(2,-5,0,18,3,4,0x142533);
const nozzle=hull(11,-5,0,2,2,3,0x59fff0,true);
for(const s of [-1,1]){
  hull(s*8,1,0,1,2,9,0x52ffe8,true);
  hull(0,0,s*7,10,3,4,0x67e8ed,true);
  hull(0,2,s*11,6,5,5,0x253b52);
  rotors.push(hull(0,5,s*11,14,.6,2,0xb2dfff));
}
function drawGuard(){
  drone.position.set(guard.x,52+Math.sin(timeNow*.005)*2,guard.y);
  drone.rotation.y=-guard.angle;
  const dx=guard.x-player.x,dy=guard.y-player.y;
  drone.visible=guard.active && Math.hypot(dx,dy)>42 &&
    Math.abs(dx*player.dirY-dy*player.dirX)>21;
  for(const rotor of rotors) rotor.rotation.y=timeNow*.041;
  nozzle.scale.y=guard.engaged && guard.cooldown>.17?5:2;
}
function guardStatus(){
  ctx.save();
  ctx.fillStyle='#091825dc';ctx.fillRect(15,14,220,34);
  ctx.fillStyle='#65fce6';ctx.font='bold 16px Segoe UI';
  ctx.fillText(guard.engaged?'◆  Schutzbot  /  Feuert':'◆  Schutzbot  /  Bereit',26,37);
  ctx.restore();
}
