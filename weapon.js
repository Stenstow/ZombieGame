// Separate depth buffer keeps the weapon clear of nearby walls.
const hands = new THREE.Scene();
const lens = new THREE.PerspectiveCamera(58, 1100/620, .01, 4);
hands.add(new THREE.HemisphereLight(0xf1f7ff,0x927360,1.6),sun.clone());
const steel=0x394552, charcoal=0x171c24, brass=0xe79435;
const finishes=[
  {name:'Original'},
  {name:'Polarlicht',body:0x153254,trim:0x39ffdc,rail:0x829ccf},
  {name:'Glut',body:0x492237,trim:0xff5026,rail:0xfba734},
  {name:'Orchidee',body:0x633c95,trim:0xff86ee,rail:0xa6dcff}
];
let finishIndex=0;
function cycleFinish(){
  finishIndex=(finishIndex+1)%finishes.length;
  const finish=finishes[finishIndex];
  for(const {root} of weapons3D) root.traverse(mesh=>{
    const {region,original}=mesh.userData;
    if(!region) return;
    mesh.material.color.set(finish[region] ?? original);
    mesh.material.emissive.set(region==='trim' && finishIndex ? finish.trim : 0);
    mesh.material.emissiveIntensity=.33;
  });
}
function scoped(){return player.currentWeapon===3 && player.zoom>.82;}
function makeWeapon(id){
  const root=new THREE.Group();
  hands.add(root);
  const accent=[0x298879,0x984724,0xe57b21,0x628656,0x159ab6,0xb78c46,0xe5aa38,0x83c865,0x3aeaff,0xd476ff][id];
  function part(parent,x,y,z,w,h,d,color,round=false){
    const geometry=round ? new THREE.CylinderGeometry(.5,.5,1,16).rotateX(Math.PI/2) : cube;
    const mesh=new THREE.Mesh(geometry,new THREE.MeshPhongMaterial({color,map:brushed,shininess:38,specular:0x555963}));
    const region=color===accent?'trim':color===steel?'body':color===charcoal?'rail':null;
    mesh.userData={region,original:color};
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
  let needle;
  if(id===2){
    for(const side of [-1,1]){
      part(ammo,side*.105,-.03,-.04,.113,.113,.39,accent,true);
      for(const z of [-.18,.1]) part(ammo,side*.105,-.03,z,.12,.12,.032,charcoal,true);
    }
    // Driver-facing dial, reinforced tank caps and vented heat shield.
    for(const side of [-1,1]){
      part(ammo,side*.105,-.03,.16,.095,.095,.025,steel,true);
      part(ammo,side*.105,-.03,.177,.055,.055,.015,brass,true);
      for(let j=0;j<5;j++) part(root,side*.052,.018,-.51-j*.047,.025,.038,.016,brass);
    }
    for(let j=0;j<7;j++) part(root,0,0,-.48-j*.038,.116,.116,.014,steel,true);
    part(root,0,0,-.79,.136,.136,.05,brass,true);
    part(root,-.094,.067,.046,.099,.099,.04,brass,true);
    part(root,-.094,.067,.068,.086,.086,.009,charcoal,true);
    for(let j=0;j<11;j++){
      const a=(j/10-.5)*4.4;
      part(root,-.094+.034*Math.sin(a),.067+.034*Math.cos(a),.074,.004,.007,.003,j<3?0xef4825:0xf7f4cb).rotation.z=-a;
    }
    needle=new THREE.Group();
    root.add(needle);
    needle.position.set(-.094,.067,.076);
    part(needle,0,.014,0,.004,.031,.004,0xff612e);
    part(root,-.094,.067,.078,.012,.012,.005,brass,true);
  }else if(id===1){
    part(ammo,-.068,-.045,-.055,.042,.042,.14,0xb53623,true);
    part(ammo,-.068,-.045,.015,.044,.044,.025,brass,true);
  }else{
    part(ammo,0,-.149,-.095,.085,.21,.12,charcoal);
    part(ammo,0,-.225,-.095,.09,.032,.124,accent);
  }
  if(id===3){
    part(root,0,.153,-.09,.127,.127,.39,charcoal,true);
    for(const z of [-.26,.09]) part(root,0,.153,z,.15,.15,.05,accent,true);
    part(root,0,.153,.119,.118,.118,.01,0x154c66,true);
    part(root,0,.22,-.11,.069,.065,.068,steel);
    part(root,0,0,-.87,.061,.061,.32,charcoal,true);
    part(root,0,0,-1.03,.096,.096,.15,accent,true);

  }else if(id===4){
    root.scale.set(.84,.86,.73);
    part(root,0,0,-.64,.112,.112,.31,charcoal,true);
    for(let j=0;j<4;j++) part(root,0,0,-.56-j*.055,.117,.117,.018,accent,true);
    for(const side of [-1,1]) part(root,side*.054,.062,-.06,.015,.017,.32,accent);
  }else if(id===5){
    root.scale.set(.86,.87,.68);
    grip.visible=false;
    ammo.clear();
    part(ammo,0,0,.015,.198,.198,.204,steel,true);
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3;
      part(ammo,.082*Math.cos(a),.082*Math.sin(a),.015,.046,.046,.176,accent,true);
    }
    part(root,0,.038,-.45,.08,.057,.43,steel);
    part(root,0,-.167,.127,.106,.29,.14,accent).rotation.x=-.32;
    part(root,0,-.18,.17,.128,.162,.14,0x293135);
  }
  const rotary=new THREE.Group();
  root.add(rotary);
  if(id===6){
    ammo.clear();
    part(ammo,0,-.105,-.04,.23,.23,.23,steel,true);
    part(ammo,0,-.105,.08,.19,.19,.024,accent,true);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      part(rotary,Math.cos(a)*.065,Math.sin(a)*.065,-.58,.044,.044,.54,steel,true);
    }
    for(const z of [-.52,-.77]) part(rotary,0,0,z,.18,.18,.045,accent,true);
  }else if(id===7){
    for(const side of [-1,1]){
      part(root,.19*side,.02,-.53,.42,.038,.058,accent).rotation.y=-side*.38;
      part(root,.18*side,.04,-.29,.49,.008,.009,charcoal).rotation.y=side*.73;
      part(root,.38*side,.02,-.45,.062,.062,.026,steel,true);
    }
    part(root,0,.087,-.36,.012,.012,.64,accent,true);
  }else if(id===8){
    for(const side of [-1,1]){
      part(root,.081*side,0,-.23,.052,.096,.72,steel);
      part(root,.081*side,.05,-.23,.03,.012,.62,accent).material.emissive.setHex(0x116c88);
    }
    for(let i=0;i<5;i++)part(root,0,0,-.52-.05*i,.121,.121,.021,accent,true);
  }
  if(id===9){
    for(const side of [-1,1]){
      part(root,.078*side,.016,-.32,.036,.076,.84,charcoal);
      part(root,.078*side,.057,-.32,.024,.009,.78,accent).material.emissive.setHex(0x8122cc);
    }
    part(root,0,0,-.61,.072,.072,.23,0xeacaff,true).material.emissive.setHex(0xb144ff);
    for(let i=0;i<4;i++) part(root,0,0,-.52-i*.06,.115,.115,.018,steel,true);
  }
  const bolt=part(root,-.075,.036,-.12,.042,.03,.083,charcoal);
  const flash=new THREE.Mesh(new THREE.OctahedronGeometry(1),new THREE.MeshBasicMaterial({color:0xffc14a}));
  root.add(flash);
  flash.position.z=id===3 ? -1.15 : -.84;
  const light=new THREE.PointLight(0xff8725,0,1.5);
  light.position.set(0,.13,-.64);
  root.add(light);
  return {root,grip,ammo,bolt,flash,light,needle,rotary};
}
const weapons3D=player.weapons.map((_,id)=>makeWeapon(id));
function renderWeapon(){
  const id=player.currentWeapon;
  weapons3D.forEach((model,i)=>model.root.visible=i===id && !scoped());
  const {root,grip,ammo,bolt,flash,light}=weapons3D[id];
  const age=player.shotAge;
  const kick=[1,2.1,.32,2.45,.62,1.8,.47,.9,1.1,.64][id]*Math.exp(-age*(id===1?10:21));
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
  ammo.rotation.z=id===5 ? (6-player.weapons[id].ammo)*Math.PI/3 : -.35*extract;
  if(id===5) ammo.position.set(-.17*extract,0,0);
  grip.position.set(-.04*extract,-.13*extract,.145*pump+.27*extract);
  bolt.position.z=-.12+.13*(id===1?pump:kick)+.15*Math.sin(Math.PI*clamp((progress-.76)/.19,0,1));
  if(id===2){
    const tank=player.weapons[id];
    weapons3D[id].needle.rotation.z=tank.unlimited ? -2.2 : 2.2-4.4*tank.ammo/tank.magSize;
    flash.material.color.setHex(0x82dcff);
  }
  if(id===6 && age<.12) weapons3D[id].rotary.rotation.z=timeNow*.023;
  if(id===8){flash.material.color.setHex(0x72ecff);light.color.setHex(0x38ddff);}
  if(id===9){flash.material.color.setHex(0xffcf52);light.color.setHex(0xff6014);}
  flash.visible=id!==7 && muzzleFlash>0;
  if(id===2) flash.scale.set(.03,.03,.09);
  else if(id===9) flash.scale.set(.08,.08,.12+2*muzzleFlash);
  else flash.scale.set(.065,.065,.13);
  flash.rotation.z=age*80;
  light.intensity=flash.visible ? .72 : 0;
  renderer.autoClear=false;
  renderer.clearDepth();
  renderer.render(hands,lens);
  renderer.autoClear=true;
}
