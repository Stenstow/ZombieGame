const mapsDialog=document.getElementById('maps');
const worldButton=document.getElementById('worldButton');
const themes=[
  {name:'Altstadt',kind:'city',sky:0xffc6a0,sun:0xffdfaf,floor:0x606575,colors:[0x986f5e,0x697889,0xab886c],desc:'Innenhöfe und lange Straßen'},
  {name:'Frostbasis',kind:'ice',sky:0xbcdffb,sun:0xe7f5ff,floor:0xe9f8ff,colors:[0x456a87,0x75a0b9,0x305270],desc:'Schnee und versetzte Hangars'},
  {name:'Rote Schlucht',kind:'rock',sky:0xffdb91,sun:0xffca89,floor:0xffce89,colors:[0xb35630,0xc47848,0x973e2c],desc:'Sandstein und enge Pässe'},
  {name:'Neonhafen',kind:'port',sky:0x302455,sun:0xd7caff,floor:0x34344d,colors:[0x284976,0x683263,0x225767],desc:'Container und leuchtende Gassen'},
  {name:'Sonnentempel',kind:'temple',sky:0xffdfae,sun:0xffeda9,floor:0xb99768,colors:[0x986640,0xc98a4e,0x846045],desc:'Stufenpyramiden und offener Innenhof'}
];
let activeMap;
function layout(kind){
  buildings.length=cityObstacles.length=props.length=0;
  if(kind==='city') return generateCity();
  const place=(x,y,w,h,t)=>{
    // Leave the spawn and the first patrol clear.
    if(x<3180 && x+w>2140 && y<2090 && y+h>1880) return;
    addBuilding(x,y,w,h,t%3);
  };
  if(kind==='ice'){
    for(let r=0;r<5;r++)for(let c=0;c<7;c++){
      const x=125+c*700+(r%2)*185,y=140+r*610;
      place(x,y,c%2?240:400,c%2?360:220,r+c);
    }
  }else if(kind==='rock'){
    for(let c=0;c<8;c++)for(let r=0;r<4;r++){
      const x=150+c*625,y=100+r*760+(c%2)*155;
      place(x,y,200+70*(r%3),460,c+r);
      place(x+315,y+320,170,157,r+1);
    }
  }else if(kind==='temple'){
    // Four paired sanctuaries around a central courtyard.
    for(const sx of [-1,1])for(const sy of [-1,1]){
      const shrine=(dx,dy,w,h,t)=>place(2600+sx*dx-w/2,1600+sy*dy-h/2,w,h,t);
      shrine(1020,820,540,540,2);
      shrine(2020,1090,420,420,1);
      shrine(420,1110,230,550,0);
      shrine(2050,350,600,220,0);
      shrine(1260,200,180,180,1);
      shrine(680,460,140,140,0);
      shrine(1600,820,140,140,0);
    }
  }else{
    for(let r=0;r<7;r++)for(let c=0;c<8;c++){
      const x=80+c*638,y=80+r*440;
      const across=(r+c)%3!==0;
      place(x+(across?0:215),y,across?460:128,across?125:318,c+2*r);
    }
  }
}
function drawLandmark(b,top,theme){
  const {x,y,w,h,tone}=b,X=x+w/2,Z=y+h/2;
  const color=theme.colors[tone];
  if(theme.kind==='temple'){
    const tiers=w>=400 && h>=400?6:3;
    for(let i=0;i<tiers;i++){
      const scale=1-.55*i/tiers, level=top*(i+1)/tiers;
      box(city,X,level-top/(2*tiers),Z,w*scale,top/tiers,h*scale,color);
      box(city,X,level-4,Z,w*scale+3,8,h*scale+3,0xf1ca79);
    }
    for(const side of [-1,1]){
      box(city,X,top/tiers/2,Z+side*h/2,64,top/tiers,4,0x332726);
      box(neon,X,top/tiers-8,Z+side*(h/2+3),72,6,3,0x62ffcd);
    }
    box(neon,X,top+3,Z,w*.38,6,h*.38,0xffbf38);
    return;
  }
  if(theme.kind==='rock'){
    for(let i=0;i<8;i++){
      const inset=[0,5,2,8,3,11,14,22][i];
      box(city,X,top*(i+.5)/8,Z,w-inset,top/8,h-inset,
        i===2||i===6?0xd88a54:color);
    }
    box(city,X,top,Z,w-16,8,h-16,0xf0b875);
    return;
  }
  box(city,X,top/2,Z,w,top,h,color);
  if(theme.kind==='ice'){
    box(city,X,top,Z,w+12,14,h+12,0xecfcff);
    box(city,X,16,Z,w+3,32,h+3,0x293e55);
    box(city,X,top-34,Z,w+4,8,h+4,0xff8834);
    for(const side of [-1,1]){
      box(city,X,44,Z+side*h/2,105,88,5,0x233448);
      box(city,X+side*w/2,44,Z,5,88,105,0x233448);
      for(let i=22;i<w;i+=42) box(city,x+i,top-75,Z+side*h/2,24,21,4,0xffdb98);
      for(let i=22;i<h;i+=42) box(city,X+side*w/2,top-75,y+i,4,21,24,0xffdb98);
    }
  }else{
    for(let i=15;i<w;i+=26)box(city,x+i,top/2,Z,6,top,h+5,0x1c2845);
    for(let i=15;i<h;i+=26)box(city,X,top/2,y+i,w+5,top,6,0x1c2845);
    for(let level=6;level<=top;level+=80)
      box(neon,X,level,Z,w+8,4,h+8,[0x46eeff,0xff4fa8,0x61ffae][tone]);
  }
}
const neon=batch(400,new THREE.MeshBasicMaterial({fog:false}));
function openMaps(){
  if(!inLobby || mapsDialog.open) return;
  if(!menu.hidden){menu.hidden=true;}
  resetTouch();
  playing=false;
  for(const k in keys) keys[k]=false;
  if(document.pointerLockElement)document.exitPointerLock();
  mapsDialog.showModal();
}
function dismissMaps(){
  mapsDialog.close();
  playing=true;
  pauseTouch.hidden=!touchMode;
  if(!touchMode) canvas.requestPointerLock?.()?.catch(()=>{});
}
function launchMap(index){
  if(!mapsDialog.open || !inLobby)return;
  activeMap=themes[index];
  layout(activeMap.kind);
  buildWorld(activeMap);
  buildSightWalls();
  dismissMaps();
  enterMatch();
}
themes.forEach((theme,i)=>{
  layout(theme.kind);
  const button=document.createElement('button');
  button.innerHTML='<span class="slotline">'+theme.name+'<b>0'+(i+1)+'</b></span><canvas width="600" height="200"></canvas><small>'+theme.desc+'</small>';
  const c=button.querySelector('canvas').getContext('2d');
  c.fillStyle='#'+theme.floor.toString(16);c.fillRect(0,0,600,200);
  c.fillStyle='#ffffff66';
  for(const b of buildings){
    c.fillStyle='#'+theme.colors[b.tone].toString(16);
    c.fillRect(b.x*600/world.width,b.y*200/world.height,b.w*600/world.width,b.h*200/world.height);
  }
  c.fillStyle='#ffab48';c.strokeStyle='#101923';c.lineWidth=3;
  c.beginPath();c.arc(2250*600/world.width,2010*200/world.height,8,0,Math.PI*2);c.fill();c.stroke();
  button.onclick=()=>launchMap(i);
  document.getElementById('worlds').append(button);
});
buildings.length=cityObstacles.length=props.length=0;
worldButton.onclick=()=>{
  if(inLobby)openMaps();
  else if(confirm('Runde beenden und zur Lobby zurückkehren?'))location.reload();
};
mapsDialog.oncancel=e=>{e.preventDefault();dismissMaps();};
document.getElementById('back').onclick=dismissMaps;
window.addEventListener('keydown',e=>{
  if(mapsDialog.open){
    e.stopImmediatePropagation();
    if(!e.repeat && /^[1-5]$/.test(e.key))launchMap(Number(e.key)-1);
  }else if(inLobby && e.code==='KeyM' && !e.repeat)openMaps();
},true);
