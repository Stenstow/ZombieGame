let inLobby=true;
const spawnPoint={x:player.x,y:player.y};
player.x=player.y=0;
const hint=document.querySelector('.hint');
const combatHint=hint.textContent;
hint.textContent='WASD bewegen · Klick für Mausblick · F benutzen · 1–5 Platz · V Skin · M Maps · Esc Waffenmenü';
const useButton=document.querySelector('[data-key="Fire"]');
useButton.textContent='Aktion';
const lobby=new THREE.Scene();
lobby.background=new THREE.Color(0x142131);
lobby.add(new THREE.HemisphereLight(0xd8f4ff,0x99a4c8,1.65),sun.clone());
const cyan=0x64ffe4, amber=0xffac4c;
function block(x,h,z,w,t,d,color,lit=false,map=null){
  const mat=lit?new THREE.MeshBasicMaterial({color}):new THREE.MeshPhongMaterial({color,map});
  const obj=new THREE.Mesh(cube,mat);
  obj.position.set(x,h,z);
  obj.scale.set(w,t,d);
  lobby.add(obj);
  return obj;
}
function sign(label,x,h,z,angle,width,height,color){
  const c=document.createElement('canvas');
  c.width=768;c.height=Math.round(768*height/width);
  const ink=c.getContext('2d');
  ink.fillStyle='#101c27';ink.fillRect(0,0,c.width,c.height);
  ink.fillStyle=color;ink.textAlign='center';ink.textBaseline='middle';
  ink.font='900 '+Math.floor(c.height*.68)+'px Segoe UI, sans-serif';
  ink.fillText(label,384,c.height*.47,720);
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  const plane=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map}));
  plane.position.set(x,h,z);plane.rotation.y=angle;lobby.add(plane);
}
const hall={back:-140,front:660,side:280,height:195};
const lengthX=hall.front-hall.back, midX=(hall.front+hall.back)/2;
const gateX=hall.front-8;
const deck=asphalt.clone();deck.repeat.set(6,5);
block(midX,-2,0,lengthX,4,2*hall.side,0x535f72,false,deck);
block(midX,hall.height+4,0,lengthX,8,2*hall.side,0x273444);
for(const x of [hall.back-2,hall.front+2])
  block(x,hall.height/2,0,5,hall.height,2*hall.side,0x3f5063,false,brushed);
for(let x=hall.back+10;x<hall.front;x+=130)
  block(x,hall.height-5,0,10,10,2*hall.side,0x1c2635);
for(const s of [-1,1]){
  block(midX,hall.height/2,s*(hall.side+2),lengthX,hall.height,5,0x344355,false,brushed);
  block(midX,6,s*(hall.side-2),lengthX,3,2,cyan,true);
  block(midX,.2,s*68,lengthX-2,.4,2,amber,true);
  for(const z of [90,220])block(midX,hall.height-12,s*z,lengthX-4,3,6,0xb9f9ff,true);
  for(let x=hall.back+10;x<hall.front;x+=130)
    block(x,hall.height/2,s*(hall.side-6),9,hall.height,12,0x1b2430);
  block(gateX,49,s*55,10,98,6,amber,true);
  for(let z=76;z<hall.side;z+=17)block(hall.front-2,45,s*z,3,89,7,0x203141);
}
block(gateX+4,48,0,6,96,104,0x121c27);
for(let i=0;i<10;i++)block(gateX,5+9*i,0,2,7,100,0x394c5a,false,brushed);
block(gateX,98,0,10,5,116,amber,true);
sign('ZOMBIE SIEGE',gateX-4,141,0,-Math.PI/2,300,48,'#ffb45e');
sign('MAP WÄHLEN',gateX-4,53,0,-Math.PI/2,102,22,'#ffbc64');
sign('WAFFENKAMMER',hall.back+3,145,0,Math.PI/2,280,34,'#61ffe3');
for(let x=48;x<gateX-20;x+=70)for(const s of [-1,1])
  block(x,.35,s*10,26,.4,4,amber,true).rotation.y=s*.5;

const stations=cards.map((card,i)=>{
  if(i>=6){
    const z=(i-7.5)*hall.side/2;
    block(hall.back+4,58,z,5,110,126,0x111d2b);
    const strip=block(hall.back+9,33,z,10,2,124,cyan,true);
    sign(player.weapons[i].name.toUpperCase(),hall.back+9,99,z,Math.PI/2,120,20,'#c4fffa');
    const mount=card.model.clone();
    const stand=new THREE.Group();
    stand.add(mount);stand.rotation.y=Math.PI/2;
    stand.scale.setScalar(76);stand.position.set(hall.back+11,62,z);lobby.add(stand);
    return {x:hall.back+10,z,strip};
  }
  const s=i<3?-1:1,x=midX+210*((i%3)-1),angle=s<0?0:Math.PI;
  block(x,58,s*(hall.side-5),109,110,6,0x111d2b);
  block(x,16,s*(hall.side-13),104,32,22,0x344350,false,brushed);
  const strip=block(x,33,s*(hall.side-17),104,2,12,cyan,true);
  sign(player.weapons[i].name.toUpperCase(),x,99,s*(hall.side-10),angle,106,18,'#c4fffa');
  const mount=new THREE.Group();
  mount.add(card.model.clone());
  mount.scale.setScalar(74);mount.rotation.y=angle;
  mount.position.set(x,62,s*(hall.side-19));lobby.add(mount);
  return {x,z:s*(hall.side-20),strip};
});
function nearby(){
  if(player.x>gateX-87 && Math.abs(player.y)<62) return 'gate';
  let index=-1, best=78;
  stations.forEach((p,i)=>{
    const distance=Math.hypot(p.x-player.x,p.z-player.y);
    if(distance<best){best=distance;index=i;}
  });
  return index;
}
function interact(){
  if(!playing || !inLobby) return;
  const target=nearby();
  if(target==='gate'){
    openMaps();
  }else if(target>=0){
    const slot=loadout.indexOf(target);
    if(slot>=0) selectSlot(slot);
    else {activeSlot=loadout.indexOf(player.currentWeapon);equip(target);}
  }
}
window.addEventListener('keydown',e=>{
  if(e.code==='KeyF' && !e.repeat) interact();
});
function renderLobby(){
  view.position.set(player.x,player.height,player.y);
  view.rotation.set(pitch,-yaw-Math.PI/2,0,'YXZ');
  view.fov=74;view.updateProjectionMatrix();
  stations.forEach((p,i)=>p.strip.material.color.setHex(i===player.currentWeapon?amber:cyan));
  renderer.render(lobby,view);
  ctx.drawImage(renderer.domElement,0,0,1100,620);
  const target=nearby();
  const action=touchMode?'Aktion':'F';
  const text=target==='gate'?action+'  ·  Map wählen':target>=0?
    action+'  ·  '+player.weapons[target].name+(loadout.includes(target)?' wählen':' auf Platz '+(loadout.indexOf(player.currentWeapon)+1)):touchMode?'Maps antippen oder zum Tor laufen':'M  ·  Maps   /   oder zum Tor laufen';
  ctx.save();
  ctx.fillStyle='#08111ee6';ctx.fillRect(317,516,466,63);
  ctx.textAlign='center';ctx.font='bold 21px Segoe UI';ctx.fillStyle='#ffbc64';ctx.fillText(text,550,543);
  ctx.font='16px Segoe UI';ctx.fillStyle='white';
  ctx.fillText('Platz '+(loadout.indexOf(player.currentWeapon)+1)+'   /   '+player.weapons[player.currentWeapon].name+(touchMode?'   ·   Menü für Waffen':'   ·   Esc Waffenmenü'),550,566);
  ctx.fillRect(548,308,4,4);ctx.restore();
  stats.textContent=touchMode?'Links bewegen · Rechts umsehen':loadout.map((id,i)=>(i+1)+' '+player.weapons[id].name).join(' · ');
}
function enterMatch(){
    inLobby=false;
    Object.assign(player,spawnPoint,{height:52,stance:52,slide:0,slideCooldown:0,lean:0,lift:0,verticalSpeed:0,stamina:100,zoom:0,dirX:1,dirY:0});
    yaw=pitch=0;
    for(const k in keys)keys[k]=false;
    useButton.textContent='Feuer';
    document.body.classList.add('battle');
    hint.textContent=combatHint;
    spawnPatrol();
}
playing=true;
