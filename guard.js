// Left and right escorts plus rear cover.
const guards=[[85,61,0x55ffff],[85,-61,0xffbe55],[-84,0,0xad96ff]].map(
  ([forward,side,color],i)=>({forward,side,color,x:0,y:0,angle:0,active:false,
    cooldown:0,target:null,phase:i*2.1,...makeDrone(color)}));
const guardInterval=.19;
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
  for(const guard of guards) updateEscort(guard,dt);
}
function updateEscort(guard,dt){
  // Fly beside the player, shifting away from the sights while aiming.
  const side=guard.side*(1+player.zoom*.75);
  const anchor={x:player.x+player.dirX*guard.forward+player.dirY*side,
                y:player.y+player.dirY*guard.forward-player.dirX*side};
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
  let target=null, best=Infinity;
  function consider(enemy){
    const d=Math.hypot(enemy.x-player.x,enemy.y-player.y);
    if(d>490) return;
    // Spread fire, but concentrate on enemies already within striking distance.
    const covered=guards.some(other=>other!==guard && other.target===enemy);
    const score=d+(covered && d>60 ? 490 : 0);
    if(score<best && clearPath(guard,enemy)){
      best=score;
      target=enemy;
    }
  }
  for(const z of zombies) if(z.alive) consider(z);
  guard.target=target;
  if(!target){
    guard.cooldown=.09;
    guard.angle=yaw+(guard.forward<0?Math.PI:0);
    return;
  }
  guard.angle=Math.atan2(target.y-guard.y,target.x-guard.x);
  guard.cooldown=Math.max(0,guard.cooldown+guardInterval);
  // Use normal bullet collisions so walls, damage, points and drops stay consistent.
  bullets.push({x:guard.x,y:guard.y,height:46,rise:0,
    vx:1120*Math.cos(guard.angle),vy:1120*Math.sin(guard.angle),
    fast:true,life:.59,r:4,damage:1.25,type:'guard',color:guard.color});
}
function makeDrone(color){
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
  const nozzle=hull(11,-5,0,2,2,3,color,true);
  for(const s of [-1,1]){
    hull(s*8,1,0,1,2,9,color,true);
    hull(0,0,s*7,10,3,4,color,true);
    hull(0,2,s*11,6,5,5,0x253b52);
    rotors.push(hull(0,5,s*11,14,.6,2,0xb2dfff));
  }
  return {drone,rotors,nozzle};
}
function drawGuard(){
  for(const guard of guards) drawEscort(guard);
}
function drawEscort(guard){
  const {drone,rotors,nozzle}=guard;
  drone.position.set(guard.x,52+Math.sin(timeNow*.005+guard.phase)*2,guard.y);
  drone.rotation.y=-guard.angle;
  const dx=guard.x-player.x,dy=guard.y-player.y;
  drone.visible=guard.active && Math.hypot(dx,dy)>42 &&
    Math.abs(dx*player.dirY-dy*player.dirX)>21;
  for(const rotor of rotors) rotor.rotation.y=timeNow*.041;
  nozzle.scale.y=guard.target && guard.cooldown>guardInterval-.06?5:2;
}
function guardStatus(){
  ctx.save();
  ctx.fillStyle='#091825dc';ctx.fillRect(15,14,220,34);
  ctx.fillStyle='#65fce6';ctx.font='bold 16px Segoe UI';
  const firing=guards.filter(g=>g.target).length;
  ctx.fillText('3 Schutzbots  /  '+(firing ? firing+' feuern' : 'Bereit'),26,37);
  ctx.restore();
}
