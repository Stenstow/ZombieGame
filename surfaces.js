// Generate tileable surface maps once, without external files.
function surface(size,draw){
  const tile=document.createElement('canvas');
  tile.width=tile.height=size;
  const c=tile.getContext('2d');
  draw(c,size);
  const map=new THREE.CanvasTexture(tile);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.anisotropy=4;
  return map;
}
function grain(c,n,amount){
  const pixels=c.getImageData(0,0,n,n);
  for(let i=0;i<pixels.data.length;i+=4){
    const delta=(Math.random()-.5)*amount;
    for(let k=0;k<3;k++) pixels.data[i+k]+=delta;
  }
  c.putImageData(pixels,0,0);
}
const brushed=surface(256,(c,n)=>{
  c.fillStyle='#dedede';c.fillRect(0,0,n,n);
  for(let j=0;j<1800;j++){
    c.fillStyle=j%2?'#ffffff35':'#11111112';
    c.fillRect(Math.random()*n,Math.random()*n,Math.random()*70,1);
  }
  grain(c,n,36);
});
const asphalt=surface(512,(c,n)=>{
  c.fillStyle='#bababa';c.fillRect(0,0,n,n);
  for(let j=0;j<2600;j++){
    c.fillStyle=j%2?'#fff2':'#0002';
    c.fillRect(Math.random()*n,Math.random()*n,1+Math.random()*3,2);
  }
  for(let j=0;j<7;j++){
    let x=100+Math.random()*310,y=100+Math.random()*300;
    c.beginPath();c.moveTo(x,y);
    for(let i=0;i<16;i++) c.lineTo(x+=Math.random()*16-6,y+=Math.random()*12-3);
    c.strokeStyle='#18181870';c.lineWidth=1.4;c.stroke();
  }
  grain(c,n,96);
});
asphalt.repeat.set(24,15);
const masonry=surface(512,(c,n)=>{
  c.fillStyle='#979797';c.fillRect(0,0,n,n);
  for(let j=0;j<16;j++)for(let i=-1;i<8;i++){
    const x=64*i+32*(j%2),y=j*32;
    const tone=177+Math.random()*58;
    c.fillStyle='rgb('+tone+','+tone+','+tone+')';
    c.fillRect(x,y,62,30);
    c.fillStyle='#fff5';c.fillRect(x,y,62,2);
    c.fillStyle='#0003';c.fillRect(x,y+28,62,2);
  }
  grain(c,n,48);
});
const glass=surface(128,(c,n)=>{
  const g=c.createLinearGradient(0,0,28,n);
  g.addColorStop(0,'#fafafa');g.addColorStop(1,'#646464');
  c.fillStyle=g;c.fillRect(0,0,n,n);
  c.strokeStyle='#252525';c.lineWidth=13;c.strokeRect(0,0,n,n);
  c.fillStyle='#282828';c.fillRect(61,0,6,n);c.fillRect(0,33,n,5);
  c.fillStyle='#bbb';c.fillRect(0,122,n,6);
});
function streetSurfaces(){
  const road=new THREE.Mesh(new THREE.PlaneGeometry(5300,3300),
    new THREE.MeshPhongMaterial({map:asphalt,color:0x606575,bumpMap:asphalt,bumpScale:.55}));
  road.rotation.x=-Math.PI/2;road.position.set(2600,0,1600);
  scene.add(road);
}
const wallMaterials=[0x986f5e,0x697889,0xab886c].map(color=>
  new THREE.MeshPhongMaterial({map:masonry,color,bumpMap:masonry,bumpScale:.65}));
function facade(x,y,w,d,h,tone){
  const geo=new THREE.BoxGeometry(w,h,d);
  const uv=geo.attributes.uv;
  for(let i=0;i<uv.count;i++){
    const face=Math.floor(i/8);
    uv.setXY(i,uv.getX(i)*(face===0?d:w)/136,uv.getY(i)*(face===1?d:h)/136);
  }
  const wall=new THREE.Mesh(geo,wallMaterials[tone]);
  wall.position.set(x+w/2,h/2,y+d/2);
  scene.add(wall);
}
const concrete=surface(256,(c,n)=>{
  c.fillStyle='#bcbcbc';c.fillRect(0,0,n,n);
  for(let i=0;i<250;i++){
    c.fillStyle='#18181809';c.fillRect(Math.random()*n,0,Math.random()*4,Math.random()*n);
  }
  c.fillStyle='#555';c.fillRect(0,0,3,n);c.fillRect(0,n-4,n,4);
  for(const x of [19,237]) for(const y of [21,232]){
    c.beginPath();c.arc(x,y,3,0,Math.PI*2);c.fill();
  }
  grain(c,n,57);
});
concrete.repeat.set(7,1);
