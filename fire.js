const fireMap=surface(128,(c,n)=>{
  const g=c.createRadialGradient(64,64,0,64,64,63);
  g.addColorStop(0,'#fffbd6');g.addColorStop(.21,'#ffdc5fea');
  g.addColorStop(.49,'#ff7017a8');g.addColorStop(.78,'#ed320039');g.addColorStop(1,'#ff260000');
  c.fillStyle=g;c.fillRect(0,0,n,n);
});
const plume=Array.from({length:96},()=>{
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:fireMap,transparent:true,depthWrite:false,fog:false}));
  scene.add(sprite);
  return sprite;
});
const fireLight=new THREE.PointLight(0xff781d,0,235);
scene.add(fireLight);
function renderFire(){
  let count=0;
  for(const b of bullets){
    if(b.type!=='flame') continue;
    // Trail follows each shot, including after turning away.
    for(let i=0;i<5 && count<plume.length;i++){
      const delay=i*.012, age=flameLife-b.life-delay;
      if(age<.034) continue;
      const t=age/flameLife, swirl=age*41+b.vx;
      const size=(5+43*t)*(1+.18*Math.sin(swirl));
      const offset=6*(1-t)**4*(1-player.zoom);
      const puff=plume[count++];
      puff.visible=true;
      puff.position.set(b.x-delay*b.vx-offset*b.vy/760,
        b.height-delay*b.rise-7*(1-t)**5+t*5*Math.cos(swirl),
        b.y-delay*b.vy+offset*b.vx/760);
      puff.scale.set(size,size*1.24,1);
      puff.material.opacity=Math.min(.87,b.life*6)*(1-.91*t);
      puff.material.color.setRGB(1,1-.76*t,1-.93*t);
    }
  }
  for(let i=count;i<plume.length;i++) plume[i].visible=false;
  fireLight.position.set(player.x+player.dirX*45,player.height,player.y+player.dirY*45);
  fireLight.intensity=player.currentWeapon===2 && player.shotAge<.09 ? 11500+2000*Math.sin(timeNow*.04) : 0;
}
