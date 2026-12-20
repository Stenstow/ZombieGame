const menu=document.getElementById('menu');
const startButton=document.getElementById('start');
const skinButton=document.getElementById('skin');
const pauseTouch=document.getElementById('pauseTouch');
const roles=['Allrounder','Nahkampf','Feuerstrahl','Zielfernrohr','Schnellfeuer','Hoher Schaden','Dauerfeuer','Bis zu 3 Treffer','Dreifachschuss'];
let activeSlot=0, touchMode=false;

// Keep display models separate from live recoil and reload poses.
const studio=new THREE.Scene();
studio.background=new THREE.Color(0x283643);
studio.add(new THREE.HemisphereLight(0xffffff,0xbac4ea,2.4),sun.clone());
const portrait=new THREE.OrthographicCamera(-.8,.8,.3,-.3,.01,8);
portrait.position.z=3;
const cards=player.weapons.map((w,i)=>{
  const button=document.createElement('button');
  button.innerHTML='<span class="slotline"><span>'+w.name+'</span><b>0'+(i+1)+'</b></span>'+
    '<canvas width="512" height="192"></canvas><small>'+roles[i]+' · '+(w.unlimited?'∞ Munition':w.magSize+' pro Magazin')+'</small>';
  button.onclick=()=>equip(i);
  document.getElementById('slots').append(button);
  const source=weapons3D[i];
  const model=source.root.clone();
  model.remove(model.children[source.root.children.indexOf(source.flash)]);
  model.children.filter(child=>child.isLight).forEach(child=>model.remove(child));
  const grip=model.children[source.root.children.indexOf(source.grip)];
  grip.remove(...grip.children.slice(7));
  model.rotation.set(.08,1.32,-.09);
  const bounds=new THREE.Box3().setFromObject(model);
  model.position.sub(bounds.getCenter(new THREE.Vector3()));
  return {button,model,ctx:button.querySelector('canvas').getContext('2d')};
});
function previews(){
  skinButton.textContent='Skin · '+finishes[finishIndex].name+' ↻';
  renderer.setSize(512,192);
  for(const card of cards){
    studio.add(card.model);
    renderer.render(studio,portrait);
    card.ctx.drawImage(renderer.domElement,0,0);
    studio.remove(card.model);
  }
  renderer.setSize(1100,620);
}
const slotButtons=loadout.map((_,i)=>{
  const button=document.createElement('button');
  button.onclick=()=>selectSlot(i);
  document.getElementById('kit').append(button);
  return button;
});
function selectSlot(slot){
  activeSlot=slot;
  switchWeapon(loadout[slot]);
  slotButtons.forEach((button,i)=>{
    button.textContent=(i+1)+' · '+player.weapons[loadout[i]].name;
    button.setAttribute('aria-pressed',String(i===slot));
  });
  document.getElementById('kitHelp').textContent=inLobby
    ? 'Platz '+(slot+1)+' ausgewählt. Klicke unten auf eine Waffe zum Einsetzen oder Tauschen.'
    : 'Wähle eine deiner fünf Waffen. In der Lobby kannst du die Auswahl ändern.';
  cards.forEach(({button},id)=>{
    const position=loadout.indexOf(id);
    button.hidden=!inLobby && position<0;
    button.style.order=inLobby ? 0 : position;
    button.setAttribute('aria-pressed',String(position>=0));
    button.querySelector('b').textContent=position<0?'+':'✓ '+(position+1);
  });
}
function equip(id){
  const from=loadout.indexOf(id);
  if(!inLobby){
    if(from>=0) selectSlot(from);
    return;
  }
  if(from>=0) loadout[from]=loadout[activeSlot];
  loadout[activeSlot]=id;
  selectSlot(activeSlot);
}
function openMenu(){
  if(document.pointerLockElement) document.exitPointerLock();
  menu.hidden=false;
  worldButton.textContent=inLobby?'Maps':'Runde verlassen';
  pauseTouch.hidden=true;
  document.getElementById('phase').textContent=inLobby?'WAFFENKAMMER':'PAUSE';
  startButton.textContent=inLobby?'Zur Lobby →':'Weiterspielen →';
  selectSlot(loadout.indexOf(player.currentWeapon));
  previews();
}
function begin(){
  if(menu.hidden) return;
  menu.hidden=true;
  playing=true;
  pauseTouch.hidden=!touchMode;
  if(!touchMode) canvas.requestPointerLock?.()?.catch(()=>{});
}
menu.onpointerdown=e=>touchMode=e.pointerType==='touch';
skinButton.onclick=()=>{cycleFinish();previews();};
startButton.onclick=begin;
pauseTouch.onclick=pause;
window.addEventListener('keydown',e=>{
  if(menu.hidden) return;
  e.stopImmediatePropagation();
  if(e.repeat) return;
  if(/^[1-5]$/.test(e.key)) selectSlot(Number(e.key)-1);
  if(e.code==='KeyV') skinButton.click();
  if(e.key==='Enter'){e.preventDefault();begin();}
},true);
