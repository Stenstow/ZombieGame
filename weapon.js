// Separate depth buffer keeps the weapon clear of nearby walls.
const hands = new THREE.Scene();
const lens = new THREE.PerspectiveCamera(58, 1100/620, .01, 4);
hands.add(new THREE.HemisphereLight(0xf1f7ff,0x927360,1.6),sun.clone());
const steel=0x394552, charcoal=0x171c24, brass=0xe79435;
function makeWeapon(id){
  const root=new THREE.Group();
  hands.add(root);
  const accent=[0x298879,0x984724,0xe57b21][id];
  function part(parent,x,y,z,w,h,d,color,round=false){
    const geometry=round ? new THREE.CylinderGeometry(.5,.5,1,16).rotateX(Math.PI/2) : cube;
    const mesh=new THREE.Mesh(geometry,new THREE.MeshPhongMaterial({color,shininess:32}));
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    parent.add(mesh);
    return mesh;
  }
  part(root,0,0,0,.123,.125,.47,steel);
  part(root,0,-.015,.22,.11,.14,.15,charcoal);
  part(root,0,.066,-.05,.068,.016,.45,charcoal);
  for(let i=0;i<10;i++) part(root,0,.079,-.23+i*.033,.078,.012,.018,steel);
  part(root,0,.1,-.23,.014,.038,.018,brass);
  for(const side of [-1,1]){
    part(root,side*.039,.096,.085,.014,.046,.03,charcoal);
    part(root,side*.062,0,.085,.005,.02,.15,accent);
  }
  const barrel=id===2?.092:.048;
  part(root,0,0,-.48,barrel,barrel,.55,steel,true);
  part(root,0,0,-.72,barrel*1.36,barrel*1.36,.1,charcoal,true);
  if(id===1) part(root,0,-.053,-.45,.044,.044,.54,charcoal,true);
  const grip=new THREE.Group();
  root.add(grip);
  part(grip,0,-.028,-.37,.12,.102,.25,accent);
  for(let i=0;i<6;i++) part(grip,0,-.02,-.46+.032*i,.126,.105,.012,charcoal);
  part(grip,-.068,-.048,-.375,.072,.12,.116,0x293135);
  for(let i=0;i<4;i++) part(grip,-.061,-.072,-.424+i*.032,.09,.072,.028,charcoal);
  part(grip,-.155,-.162,-.25,.127,.15,.33,0x414b42).rotation.set(-.62,-.51,0);
  const ammo=new THREE.Group();
  root.add(ammo);
  if(id===2){
    for(const side of [-1,1]){
      part(ammo,side*.105,-.03,-.04,.113,.113,.39,accent,true);
      for(const z of [-.18,.1]) part(ammo,side*.105,-.03,z,.12,.12,.032,charcoal,true);
    }
  }else if(id===1){
    part(ammo,-.068,-.045,-.055,.042,.042,.14,0xb53623,true);
    part(ammo,-.068,-.045,.015,.044,.044,.025,brass,true);
  }else{
    part(ammo,0,-.149,-.095,.085,.21,.12,charcoal);
    part(ammo,0,-.225,-.095,.09,.032,.124,accent);
  }
  const bolt=part(root,-.075,.036,-.12,.042,.03,.083,charcoal);
  const flash=new THREE.Mesh(new THREE.OctahedronGeometry(1),new THREE.MeshBasicMaterial({color:0xffc14a}));
  root.add(flash);
  flash.position.z=-.84;
  const light=new THREE.PointLight(0xff8725,0,1.5);
  light.position.set(0,.13,-.64);
  root.add(light);
  return {root,grip,ammo,bolt,flash,light};
}
const weapons3D=[0,1,2].map(makeWeapon);
function renderWeapon(){
  const id=player.currentWeapon;
  weapons3D.forEach((model,i)=>model.root.visible=i===id);
  const {root,grip,ammo,bolt,flash,light}=weapons3D[id];
  const age=player.shotAge;
  const kick=[1,2.1,.32][id]*Math.exp(-age*(id===1?10:21));
  const progress=1-player.reloadTime/player.weapons[id].reloadTime;
  const tilt=Math.sin(Math.PI*progress);
  const swap=(player.equip/.25)**2;
  const hip=1-player.zoom;
  const bob=player.gait*hip;
  const pump=id===1?Math.sin(Math.PI*clamp((age-.12)/.38,0,1)):0;
  const slide=player.lean*hip;
  root.position.set(.21*hip+.023*bob*Math.sin(player.stride)-.11*tilt,
    -.124-.06*hip-.013*bob*Math.cos(2*player.stride)-.32*swap+.044*tilt-.04*slide,
    -.56+.049*kick-.08*tilt);
  root.rotation.set(.057*kick+.23*tilt-.48*swap, .105*hip+.29*tilt, -.42*slide-.95*tilt+.026*bob*Math.sin(player.stride));
  const extract=Math.sin(Math.PI*clamp((progress-.17)/.63,0,1));
  ammo.position.set(-.09*extract,-.24*extract,.06*extract);
  ammo.rotation.z=-.35*extract;
  grip.position.set(-.04*extract,-.13*extract,.145*pump+.27*extract);
  bolt.position.z=-.12+.13*(id===1?pump:kick)+.15*Math.sin(Math.PI*clamp((progress-.76)/.19,0,1));
  flash.visible=muzzleFlash>0;
  flash.scale.set(.065,.065,id===2?.28:.13);
  flash.rotation.z=age*80;
  light.intensity=flash.visible ? .72 : 0;
  renderer.autoClear=false;
  renderer.clearDepth();
  renderer.render(hands,lens);
  renderer.autoClear=true;
}
requestAnimationFrame(loop);
