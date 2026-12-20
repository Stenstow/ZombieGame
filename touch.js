// Each thumb owns its pointer until release, cancellation or loss of focus.
const stickInput={forward:0,right:0,power:0};
const stick=document.getElementById('stick');
const panel=document.getElementById('touchPanel');
const aimButton=document.getElementById('zoom');
const helipad=document.getElementById('heli');
const held=new Map();
const belt=loadout.map((_,i)=>{
  const b=document.createElement('button');
  b.onclick=()=>{if(playing&&!gameOver) switchWeapon(loadout[i]);};
  document.getElementById('belt').append(b);
  return b;
});
function fitRenderer(){
  const factor=touchMode ? Math.min(1,Math.max(.72,innerWidth/1100)) : 1;
  renderer.setSize(Math.round(1100*factor),Math.round(620*factor),false);
}
function enableTouch(){
  if(touchMode && document.body.classList.contains('tablet')) return;
  document.body.classList.add('tablet');
  touchMode=true;
  pauseTouch.hidden=!playing;
  fitRenderer();
  syncTouch();
}
function syncTouch(){
  belt.forEach((b,i)=>{
    const id=loadout[i],name=player.weapons[id].name;
    if(b.textContent!==name)b.textContent=name;
    const active=id===player.currentWeapon;
    if(b.ariaPressed!==String(active)) b.setAttribute('aria-pressed',String(active));
  });
  const label=heliActive?'Aktiv':heliCooldown>0?Math.ceil(heliCooldown)+' s':'Heli';
  if(helipad.textContent!==label) helipad.textContent=label;
}
function moveStick(e){
  const r=stick.getBoundingClientRect();
  const dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;
  const distance=Math.hypot(dx,dy)||1;
  const power=clamp((distance/r.width-.055)/.32,0,1);
  stickInput.power=power;
  stickInput.forward=-dy/distance*power;
  stickInput.right=dx/distance*power;
  const scale=power*r.width*.32/distance;
  stick.firstElementChild.style.transform='translate('+dx*scale+'px,'+dy*scale+'px)';
  stick.classList.toggle('running',power>.87);
}
function track(e,key){
  if(!playing || gameOver || [...held.values()].some(p=>p.key===key)) return false;
  e.preventDefault();
  // Window listeners also handle devices that cannot capture this pointer.
  try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
  held.set(e.pointerId,{key,x:e.clientX,y:e.clientY,el:e.currentTarget});
  e.currentTarget.classList.add('held');
  return true;
}
function startLook(e){track(e,'look');}
stick.onpointerdown=e=>{if(track(e,'move'))moveStick(e);};
useButton.onpointerdown=e=>{
  if(inLobby){e.preventDefault();interact();return;}
  if(track(e,'fire')) keys.Fire=keys.fireTap=true;
};
document.getElementById('slide').onpointerdown=e=>{
  if(track(e,'crouch')) keys.C=keys.slideTap=true;
};
document.getElementById('jump').onpointerdown=e=>{
  if(track(e,'jump')) keys.Space=keys.jumpTap=true;
};
aimButton.onclick=()=>{
  keys.Aim=!keys.Aim;
  aimButton.setAttribute('aria-pressed',String(keys.Aim));
};
document.getElementById('load').onclick=reload;
helipad.onclick=callHelicopter;
document.getElementById('quickMaps').onclick=openMaps;
document.getElementById('btnRestart').onclick=()=>location.reload();
window.addEventListener('pointermove',e=>{
  const p=held.get(e.pointerId);
  if(!p || !playing || gameOver)return;
  if(p.key==='move')moveStick(e);
  if(p.key==='look'||p.key==='fire'){
    const factor=clamp(2300/innerWidth,1.6,3.1);
    look((e.clientX-p.x)*factor,(e.clientY-p.y)*factor);
    p.x=e.clientX;p.y=e.clientY;
  }
});
function releaseTouch(id){
  const p=held.get(id);
  if(!p)return;
  held.delete(id);
  p.el.classList.remove('held');
  if(p.key==='move'){
    stickInput.forward=stickInput.right=stickInput.power=0;
    stick.firstElementChild.style.transform='';
    stick.classList.remove('running');
  }
  if(p.key==='fire')keys.Fire=false;
  if(p.key==='jump')keys.Space=false;
  if(p.key==='crouch')keys.C=false;
}
function resetTouch(){
  for(const id of held.keys())releaseTouch(id);
  keys.Aim=keys.jumpTap=keys.slideTap=keys.fireTap=false;
  aimButton.setAttribute('aria-pressed','false');
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])
  window.addEventListener(type,e=>releaseTouch(e.pointerId),true);
// Chrome's desktop-site mode may report a fine primary pointer.
const modeURL=new URL(location.href);
function setMode(enabled){
  modeURL.searchParams.set('touch',enabled?'1':'0');
  try { history.replaceState(null,'',modeURL); } catch {}
  if(enabled){
    enableTouch();
  }else{
    resetTouch();
    touchMode=false;
    document.body.classList.remove('tablet');
    pauseTouch.hidden=true;
    fitRenderer();
  }
}
document.getElementById('tabletMode').onclick=()=>setMode(true);
document.getElementById('desktopMode').onclick=()=>setMode(false);
function detectFinger(e){
  if(modeURL.searchParams.get('touch')==='0' || touchMode)return;
  if(e.type==='touchstart'||e.pointerType==='touch')enableTouch();
}
window.addEventListener('pointerdown',detectFinger,true);
window.addEventListener('touchstart',detectFinger,{capture:true,passive:true});
window.addEventListener('resize',()=>{resetTouch();fitRenderer();});
document.addEventListener('visibilitychange',()=>{if(document.hidden) pause();});
panel.oncontextmenu=e=>e.preventDefault();
const requestedMode=modeURL.searchParams.get('touch');
const hasTouch=navigator.maxTouchPoints>0 || matchMedia('(any-pointer: coarse)').matches ||
  matchMedia('(pointer: coarse)').matches || /Android|iPad|iPhone/i.test(navigator.userAgent);
if(requestedMode==='1' || (requestedMode!=='0' && hasTouch))enableTouch();
function drawTouchOverlay(){
  const w=player.weapons[player.currentWeapon];
  const ammo=player.reloadTime>0?'Lädt '+player.reloadTime.toFixed(1)+' s':
    w.unlimited?'∞':w.ammo+' / '+(Number.isFinite(w.reserveAmmo)?w.reserveAmmo:'∞');
  ctx.save();
  ctx.fillStyle='#08111eeb';
  ctx.fillRect(342,548,416,62);
  ctx.fillStyle='#364552';
  ctx.fillRect(356,561,160,14);
  ctx.fillRect(356,583,160,10);
  ctx.fillStyle='#ff7374';
  ctx.fillRect(356,561,160*player.health/player.maxHealth,14);
  ctx.fillStyle='#73f8bc';
  ctx.fillRect(356,583,160*player.stamina/player.maxStamina,10);
  ctx.fillStyle='white';ctx.font='bold 18px Segoe UI';
  ctx.fillText(w.name,538,573);
  ctx.fillStyle='#ffbe74';ctx.fillText(ammo,538,597);
  ctx.restore();
}
requestAnimationFrame(loop);
