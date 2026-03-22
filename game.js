// ===== SETUP =====
let scene=new THREE.Scene();
let camera=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,0.1,1000);
let renderer=new THREE.WebGLRenderer();
renderer.setSize(innerWidth,innerHeight);
document.body.appendChild(renderer.domElement);
camera.position.set(0,1.6,5);

let light=new THREE.PointLight(0xffffff,1);
light.position.set(5,5,5);
scene.add(light);

// ===== GAME MODE =====
let gameMode="survival"; // castle / survival

// ===== PLAYER =====
let keys={};
document.addEventListener("keydown",e=>keys[e.key]=true);
document.addEventListener("keyup",e=>keys[e.key]=false);

function move(){
 if(keys["w"]) camera.position.z-=0.1;
 if(keys["s"]) camera.position.z+=0.1;
 if(keys["a"]) camera.position.x-=0.1;
 if(keys["d"]) camera.position.x+=0.1;
}

// ===== TOUCH =====
let lastX=null;
document.addEventListener("touchmove",e=>{
 let x=e.touches[0].clientX;
 if(lastX!=null){
  camera.rotation.y -= (x-lastX)*0.003;
 }
 lastX=x;
});

// ===== MAP =====
function wall(x,z){
 let w=new THREE.Mesh(
  new THREE.BoxGeometry(2,2,2),
  new THREE.MeshStandardMaterial({color:0x333333})
 );
 w.position.set(x,1,z);
 scene.add(w);
}

for(let i=0;i<10;i++){
 wall(i*2,0);
 wall(i*2,20);
 wall(0,i*2);
 wall(20,i*2);
}

// ===== DINO =====
let dinos=[];
function spawnDino(){
 let d=new THREE.Mesh(
  new THREE.BoxGeometry(1,2,1),
  new THREE.MeshStandardMaterial({color:"red"})
 );
 d.position.set(Math.random()*10,1,Math.random()*10);
 scene.add(d);
 dinos.push(d);
}
setInterval(spawnDino,5000);

// ===== DAY NIGHT =====
let time=0,isNight=false;
function dayNight(){
 time+=0.01;
 if(time>10){isNight=!isNight;time=0;}
 document.getElementById("time").innerText=isNight?"Đêm 🌙":"Ngày ☀️";
 light.intensity=isNight?0.3:1;
}

// ===== INVENTORY =====
let bag={sleep:0,fire:0};
function updateBag(){
 document.getElementById("bag").innerText=
 "Sleep:"+bag.sleep+" | Fire:"+bag.fire;
}

// ===== FIRE =====
let fires=[];
function useFire(){
 if(bag.fire>0){
  bag.fire--;
  let f=new THREE.Mesh(
   new THREE.SphereGeometry(0.5),
   new THREE.MeshBasicMaterial({color:"orange"})
  );
  f.position.set(camera.position.x,0.5,camera.position.z);
  scene.add(f);
  fires.push(f);
  updateBag();
 }
}

// ===== SAFE ZONE =====
function nearFire(px,pz){
 return fires.some(f=>{
  let dx=px-f.position.x;
  let dz=pz-f.position.z;
  return Math.sqrt(dx*dx+dz*dz)<3;
 });
}

// ===== SLEEP =====
function useSleep(){
 if(bag.sleep>0){
  bag.sleep--;
  dinos.forEach(d=>d.sleep=true);
  setTimeout(()=>dinos.forEach(d=>d.sleep=false),5000);
  updateBag();
 }
}

// ===== DINO AI =====
function dinoAI(){
 dinos.forEach(d=>{
  if(d.sleep) return;

  let dx=camera.position.x-d.position.x;
  let dz=camera.position.z-d.position.z;

  let speed=isNight?0.04:0.02;
  d.position.x+=dx*speed;
  d.position.z+=dz*speed;
 });
}
setInterval(dinoAI,100);

// ===== HUNGER =====
let hunger=100;
function hungerSystem(){
 hunger-=0.02;
 document.getElementById("hunger").innerText=Math.floor(hunger);

 if(hunger<=0){
  lives--;
  hunger=50;
 }
}

// ===== BUILD =====
function buildHouse(){
 let h=new THREE.Mesh(
  new THREE.BoxGeometry(3,2,3),
  new THREE.MeshStandardMaterial({color:"brown"})
 );
 h.position.set(camera.position.x,1,camera.position.z);
 scene.add(h);
}

// ===== BED =====
let spawnPoint={x:0,z:5};
function buildBed(){
 let b=new THREE.Mesh(
  new THREE.BoxGeometry(2,0.5,1),
  new THREE.MeshStandardMaterial({color:"blue"})
 );
 b.position.set(camera.position.x,0.25,camera.position.z);
 scene.add(b);
 spawnPoint.x=b.position.x;
 spawnPoint.z=b.position.z;
}

// ===== DROP =====
let drops=[];
function dropItems(){
 let items=[{...bag},{...bag},{...bag}];
 bag.sleep=0;bag.fire=0;updateBag();

 for(let i=0;i<3;i++){
  let box=new THREE.Mesh(
   new THREE.BoxGeometry(1,1,1),
   new THREE.MeshStandardMaterial({color:"yellow"})
  );
  box.position.set(
   camera.position.x+Math.random()*2-1,
   0.5,
   camera.position.z+Math.random()*2-1
  );
  box.data=items[i];
  scene.add(box);
  drops.push(box);
 }
}

// ===== LOOT =====
function loot(){
 drops.forEach((d,i)=>{
  let dx=camera.position.x-d.position.x;
  let dz=camera.position.z-d.position.z;

  if(Math.sqrt(dx*dx+dz*dz)<2){
   bag.sleep+=d.data.sleep;
   bag.fire+=d.data.fire;
   scene.remove(d);
   drops.splice(i,1);
   updateBag();
  }
 });
}

// ===== LIVES =====
let lives=5;
function death(){
 dinos.forEach(d=>{
  let dx=camera.position.x-d.position.x;
  let dz=camera.position.z-d.position.z;
  let dist=Math.sqrt(dx*dx+dz*dz);

  if(dist<1.5 && !nearFire(camera.position.x,camera.position.z)){
   lives--;
   document.getElementById("lives").innerText=lives;

   if(lives<=0){

    if(gameMode=="castle"){
     alert("💀 Thua → chơi lại");
     location.reload();
    }

    if(gameMode=="survival"){
     dropItems();
     lives=5;
     camera.position.set(spawnPoint.x,1.6,spawnPoint.z);
     alert("💀 Respawn tại giường!");
    }
   }
  }
 });
}

// ===== RANDOM ITEM =====
setInterval(()=>{
 bag.sleep++;
 bag.fire++;
 updateBag();
},8000);

// ===== LOOP =====
function animate(){
 requestAnimationFrame(animate);
 move();
 dayNight();
 hungerSystem();
 death();
 loot();
 renderer.render(scene,camera);
}
animate();

// ===== SOUND =====
document.body.onclick=()=>{
 document.getElementById("bgm").play();
  }
