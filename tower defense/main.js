// Simple Tower Defense - main.js
// Local paths: img/shooter1.png, img/shooter2.png, img/enemy1.png, img/enemyStrong.png, img/bossfight.png

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const moneyEl = document.getElementById('money');
const livesEl = document.getElementById('lives');
const waveEl = document.getElementById('wave');
const startWaveBtn = document.getElementById('startWave');

const SHOP = document.querySelectorAll('.shop-item');
let selectedShop = null;
SHOP.forEach(s => s.addEventListener('click', () => {
  SHOP.forEach(x => x.classList.remove('selected'));
  s.classList.add('selected');
  selectedShop = s.dataset.type;
}));

// Game state
let money = 100;
let lives = 10;
let currentWave = 0;
let isWaveActive = false;

moneyEl.textContent = money;
waveEl.textContent = currentWave;

// Income: 1 every 3 seconds
setInterval(() => {
  money += 1;
  updateUI();
}, 3000);

function updateUI(){
  moneyEl.textContent = Math.floor(money);
  livesEl.textContent = BASE.hp;
  waveEl.textContent = currentWave;
}

// Load images and scale while preserving proportions
const ASSETS = {};
const IMG_SOURCES = {
  shooter1: 'img/shooter1.png',
  shooter2: 'img/shooter2.png',
  enemy1: 'img/enemy1.png',
  enemyStrong: 'img/enemyStrong.png',
  boss: 'img/bossfight.png',
  tower: 'img/tower.png'
};

// Audio assets
const AUDIO_SOURCES = {
  enemy1: 'audio/enemy1audio.mp3',
  enemy2: 'audio/enemy2audio.mp3',
  bossMusic: 'audio/bossfight.mp3'
};
const SOUNDS = {};
Object.keys(AUDIO_SOURCES).forEach(k => {
  const a = new Audio(AUDIO_SOURCES[k]);
  SOUNDS[k] = a;
});

let assetsLoaded = 0;
const assetKeys = Object.keys(IMG_SOURCES);
assetKeys.forEach(key => {
  const img = new Image();
  img.src = IMG_SOURCES[key];
  img.onload = () => {
    ASSETS[key] = img;
    assetsLoaded++;
  };
  img.onerror = () => {
    console.warn('Failed to load', IMG_SOURCES[key]);
    assetsLoaded++;
  }
});

// More complete path: list of waypoints (creates turns and choke points)
// More complex waypoint layout with multiple turns and choke points
const WAYPOINTS = [
  {x: -20, y: 340},
  {x: 100, y: 340},
  {x: 180, y: 240},
  {x: 260, y: 240},
  {x: 320, y: 120},
  {x: 420, y: 120},
  {x: 480, y: 260},
  {x: 560, y: 260},
  {x: 620, y: 360},
  {x: 700, y: 300},
  {x: 780, y: 300},
  {x: 820, y: 260}
];

// Expand WAYPOINTS into PATH points for smooth drawing and movement
const PATH = [];
function buildPathFromWaypoints(){
  PATH.length = 0;
  for(let i=0;i<WAYPOINTS.length-1;i++){
    const a = WAYPOINTS[i];
    const b = WAYPOINTS[i+1];
    const segLen = Math.hypot(b.x-a.x, b.y-a.y);
    const steps = Math.max(4, Math.floor(segLen/12));
    for(let s=0;s<steps;s++){
      const t = s/steps;
      PATH.push({ x: a.x + (b.x-a.x)*t, y: a.y + (b.y-a.y)*t });
    }
  }
  // push final waypoint
  PATH.push({ x: WAYPOINTS[WAYPOINTS.length-1].x, y: WAYPOINTS[WAYPOINTS.length-1].y });
}
buildPathFromWaypoints();

function distance(a,b){
  const dx = a.x-b.x; const dy = a.y-b.y; return Math.hypot(dx,dy);
}

// distance from point p to line segment ab
function distPointToSegment(p, a, b){
  const vx = b.x - a.x, vy = b.y - a.y;
  const wx = p.x - a.x, wy = p.y - a.y;
  const c1 = vx*wx + vy*wy;
  if(c1 <= 0) return Math.hypot(p.x-a.x, p.y-a.y);
  const c2 = vx*vx + vy*vy;
  if(c2 <= c1) return Math.hypot(p.x-b.x, p.y-b.y);
  const t = c1 / c2;
  const projx = a.x + t*vx, projy = a.y + t*vy;
  return Math.hypot(p.x-projx, p.y-projy);
}

// Entities
class Enemy{
  constructor(type){
    this.type = type;
    this.pathIndex = 0;
    this.speed = 0.6; // base
    this.maxHp = 10;
    this.hp = this.maxHp;
    this.reward = 5;
    this.size = 28; // render size
    if(type==='enemy1'){
      this.maxHp = 16; this.hp = 16; this.speed = 0.72; this.reward = 6; this.size=28;
    } else if(type==='enemyStrong'){
      this.maxHp = 70; this.hp = 70; this.speed = 0.48; this.reward = 20; this.size=44;
    } else if(type==='boss'){
      this.maxHp = 700; this.hp = 700; this.speed = 0.34; this.reward = 180; this.size=110;
    }
    this.pos = { ...PATH[0] };
  }
  update(dt){
    if(this.pathIndex >= PATH.length-1) return;
    const target = PATH[this.pathIndex+1];
    const dir = { x: target.x - this.pos.x, y: target.y - this.pos.y };
    const len = Math.hypot(dir.x, dir.y);
    if(len < 0.5){ this.pathIndex++; }
    else {
      this.pos.x += (dir.x/len)*this.speed*dt;
      this.pos.y += (dir.y/len)*this.speed*dt;
    }
  }
  draw(){
    const img = ASSETS[this.type==='boss'?'boss':this.type];
    if(img){
      const scale = this.size / Math.max(img.width, img.height);
      const w = img.width*scale, h = img.height*scale;
      ctx.drawImage(img, this.pos.x - w/2, this.pos.y - h/2, w, h);
    } else {
      ctx.fillStyle = 'red'; ctx.beginPath(); ctx.arc(this.pos.x,this.pos.y,this.size/2,0,Math.PI*2); ctx.fill();
    }
    // hp bar
    ctx.fillStyle = 'black'; ctx.fillRect(this.pos.x - this.size/2, this.pos.y - this.size/2 - 8, this.size, 6);
    ctx.fillStyle = 'lime'; ctx.fillRect(this.pos.x - this.size/2, this.pos.y - this.size/2 - 8, this.size*(this.hp/this.maxHp), 6);
  }
}

class Tower{
  constructor(type,x,y){
    this.type = type; this.x = x; this.y = y;
    this.range = 80; this.fireRate = 1; this.cooldown = 0; this.size = 40; this.damage = 6;
    if(type==='shooter1'){ this.range=90; this.fireRate=1.2; this.damage=8; this.cost=40; this.size=36; }
    if(type==='shooter2'){ this.range=120; this.fireRate=0.9; this.damage=18; this.cost=100; this.size=56; }
  }
  update(dt, enemies){
    this.cooldown -= dt;
    if(this.cooldown <= 0){
      // find nearest enemy in range
      let target = null; let bestD = Infinity;
      enemies.forEach(e => {
        const d = distance({x:this.x,y:this.y}, e.pos);
        if(d <= this.range && d < bestD){ bestD = d; target = e; }
      });
      if(target){
        target.hp -= this.damage;
        // small splash visual could be added
        this.cooldown = this.fireRate; // seconds
      }
    }
  }
  draw(){
    const img = ASSETS[this.type];
    if(img){
      const scale = this.size / Math.max(img.width, img.height);
      const w = img.width*scale, h = img.height*scale;
      ctx.drawImage(img, this.x - w/2, this.y - h/2, w, h);
    } else {
      ctx.fillStyle='navy'; ctx.fillRect(this.x-12,this.y-12,24,24);
    }
    // range circle (subtle)
    ctx.strokeStyle = 'rgba(0,0,0,0.08)'; ctx.beginPath(); ctx.arc(this.x,this.y,this.range,0,Math.PI*2); ctx.stroke();
  }
}

const enemies = [];
const towers = [];

// Player base (goal)
const BASE = {
  // place base slightly inset so full image is visible
  pos: { x: Math.min(canvas.width - 80, WAYPOINTS[WAYPOINTS.length-1].x - 10), y: Math.max(80, WAYPOINTS[WAYPOINTS.length-1].y) },
  maxHp: 30,
  hp: 30,
  size: 110,
  flash: 0
};
// now that BASE exists, refresh UI to show base HP
updateUI();

// Waves definition
const WAVES = [
  { count: 10, types: ['enemy1'], spawnInterval: 0.9 },
  { count: 16, types: ['enemy1','enemyStrong'], spawnInterval: 0.75 },
  { count: 20, types: ['enemy1','enemyStrong'], spawnInterval: 0.6 },
  // Boss wave: many enemies plus the boss mixed in
  { count: 45, types: ['enemy1','enemyStrong','boss'], spawnInterval: 0.28 },
];

let waveSpawner = null;

startWaveBtn.addEventListener('click', () => { startNextWave(); });

function startNextWave(){
  if(isWaveActive) return;
  if(currentWave >= WAVES.length){ alert('Todas las waves completadas!'); return; }
  const waveDef = WAVES[currentWave];
  currentWave++;
  waveEl.textContent = currentWave;
  isWaveActive = true;
  // if this wave contains boss, play boss music (loop)
  if(waveDef.types.includes('boss')){
    try{ if(SOUNDS.bossMusic){ SOUNDS.bossMusic.loop = true; SOUNDS.bossMusic.currentTime = 0; SOUNDS.bossMusic.play(); } }catch(e){}
  }
  let spawned = 0;
  let bossSpawned = false;
  waveSpawner = setInterval(() => {
    if(spawned >= waveDef.count){ clearInterval(waveSpawner); waveSpawner=null; return; }
    // decide type: ensure only one boss per wave
    let type = waveDef.types[Math.floor(Math.random()*waveDef.types.length)];
    if(type === 'boss'){
      if(bossSpawned){
        // choose a non-boss type instead
        type = (Math.random() < 0.6) ? 'enemy1' : 'enemyStrong';
      } else {
        bossSpawned = true;
      }
    }
    enemies.push(new Enemy(type));
    spawned++;
  }, waveDef.spawnInterval*1000);
}

// Mouse tracking for ghost preview
let mousePos = {x:0,y:0};
canvas.addEventListener('mousemove', (e)=>{
  const rect = canvas.getBoundingClientRect();
  mousePos.x = e.clientX - rect.left; mousePos.y = e.clientY - rect.top;
});

// Clicking on canvas to place tower (improved checks)
canvas.addEventListener('click', (e)=>{
  if(!selectedShop) return;
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left; const y = e.clientY - rect.top;
  // placement rules: don't place on path segments (distance to segment < 34)
  let onPath = false;
  for(let i=0;i<WAYPOINTS.length-1;i++){
    if(distPointToSegment({x,y}, WAYPOINTS[i], WAYPOINTS[i+1]) < 34){ onPath = true; break; }
  }
  if(onPath){ alert('No puedes colocar torres sobre el camino'); return; }
  // don't place too close to other towers
  const tooClose = towers.some(t => Math.hypot(t.x-x,t.y-y) < 40);
  // don't place too close to base
  const nearBase = Math.hypot(x-BASE.pos.x, y-BASE.pos.y) < (BASE.size/2 + 24);
  if(nearBase){ alert('No puedes colocar torres tan cerca de la base'); return; }
  if(tooClose){ alert('Muy cerca de otra torre'); return; }
  const cost = (selectedShop === 'shooter1') ? 40 : 100;
  if(money < cost){ alert('No tienes suficiente dinero'); return; }
  money -= cost;
  towers.push(new Tower(selectedShop,x,y));
  updateUI();
});

// Game loop
let lastTime = performance.now();
function loop(now){
  const dt = (now - lastTime)/1000; lastTime = now;
  // update enemies
  enemies.forEach(e => e.update(dt*60)); // scale a bit
  // update towers
  towers.forEach(t => t.update(dt*1.0, enemies));

  // remove dead enemies
  for(let i = enemies.length-1; i>=0; i--){
    const e = enemies[i];
    if(e.hp <= 0){
      money += e.reward;
      // play death sound depending on type
      try{
        if(e.type === 'enemy1' && SOUNDS.enemy1){ SOUNDS.enemy1.currentTime = 0; SOUNDS.enemy1.play(); }
        else if(e.type === 'enemyStrong' && SOUNDS.enemy2){ SOUNDS.enemy2.currentTime = 0; SOUNDS.enemy2.play(); }
        else if(e.type === 'boss' && SOUNDS.enemy2){ SOUNDS.enemy2.currentTime = 0; SOUNDS.enemy2.play(); }
      }catch(err){ /* ignore play errors */ }
      enemies.splice(i,1);
    } else if(e.pathIndex >= PATH.length-1){
      // reached base
      BASE.hp -= 1; BASE.flash = 0.25;
      enemies.splice(i,1);
      if(BASE.hp <= 0){ gameOver(); return; }
    }
  }

  // check wave end
  if(isWaveActive && enemies.length===0 && waveSpawner==null){
    isWaveActive = false;
    // stop boss music if playing
    try{ if(SOUNDS.bossMusic){ SOUNDS.bossMusic.pause(); SOUNDS.bossMusic.currentTime = 0; } }catch(e){}
    if(currentWave >= WAVES.length){
      // game finished; win
      setTimeout(()=>{ alert('Felicidades! Ganaste el juego.'); }, 50);
    }
  }

  render();
  updateUI();
  requestAnimationFrame(loop);
}

function gameOver(){
  alert('Perdiste! Intenta otra vez.');
  // reset minimal
  enemies.length=0; towers.length=0; money=100; currentWave=0; isWaveActive=false; if(waveSpawner){ clearInterval(waveSpawner); waveSpawner=null; }
  BASE.hp = BASE.maxHp; BASE.flash = 0;
}

function render(){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  // draw path from waypoints with thicker road and darker center
  // road
  ctx.lineWidth = 28; ctx.strokeStyle = '#cfae7b'; ctx.beginPath(); ctx.moveTo(WAYPOINTS[0].x, WAYPOINTS[0].y);
  for(let i=1;i<WAYPOINTS.length;i++) ctx.lineTo(WAYPOINTS[i].x, WAYPOINTS[i].y);
  ctx.stroke();
  // center line
  ctx.lineWidth = 2; ctx.strokeStyle='rgba(0,0,0,0.12)'; ctx.beginPath(); ctx.moveTo(WAYPOINTS[0].x, WAYPOINTS[0].y); for(let i=1;i<WAYPOINTS.length;i++) ctx.lineTo(WAYPOINTS[i].x, WAYPOINTS[i].y); ctx.stroke();

  // optionally draw waypoints for debugging (comment out later)
  // ctx.fillStyle='rgba(0,0,0,0.15)'; WAYPOINTS.forEach(p=>ctx.fillRect(p.x-3,p.y-3,6,6));

  // towers
  towers.forEach(t => t.draw());
  
  // draw base
  const baseImg = ASSETS['tower'];
  if(baseImg){
    const scale = BASE.size / Math.max(baseImg.width, baseImg.height);
    const w = baseImg.width*scale, h = baseImg.height*scale;
    if(BASE.flash > 0){ ctx.globalAlpha = 0.6 + Math.sin(BASE.flash*30)*0.4; }
    ctx.drawImage(baseImg, BASE.pos.x - w/2, BASE.pos.y - h/2, w, h);
    ctx.globalAlpha = 1.0;
  } else {
    ctx.fillStyle='darkslategray'; ctx.fillRect(BASE.pos.x-20, BASE.pos.y-20,40,40);
  }
  // base HP bar
  const barW = 120; const barH = 12; const barX = BASE.pos.x - barW/2; const barY = BASE.pos.y + (BASE.size/2) + 8;
  ctx.fillStyle='rgba(0,0,0,0.6)'; ctx.fillRect(barX-2, barY-2, barW+4, barH+4);
  ctx.fillStyle='darkred'; ctx.fillRect(barX, barY, barW, barH);
  ctx.fillStyle='limegreen'; ctx.fillRect(barX, barY, barW*(Math.max(0,BASE.hp)/BASE.maxHp), barH);
  // HP text
  ctx.fillStyle='white'; ctx.font = '12px sans-serif'; ctx.textAlign='center'; ctx.fillText(`${BASE.hp}/${BASE.maxHp}`, BASE.pos.x, barY + barH - 1);
  if(BASE.flash > 0) BASE.flash = Math.max(0, BASE.flash - 0.016);
  // ghost preview when a tower is selected
  if(selectedShop){
    const ghostX = mousePos.x, ghostY = mousePos.y;
    // valid placement?
    let onPathG = false;
    for(let i=0;i<WAYPOINTS.length-1;i++){
      if(distPointToSegment({x:ghostX,y:ghostY}, WAYPOINTS[i], WAYPOINTS[i+1]) < 34){ onPathG = true; break; }
    }
    const tooCloseG = towers.some(t => Math.hypot(t.x-ghostX,t.y-ghostY) < 40);
  const nearBaseG = Math.hypot(ghostX-BASE.pos.x, ghostY-BASE.pos.y) < (BASE.size/2 + 24);
    ctx.globalAlpha = 0.7;
    // draw ghost image
    const tmpImg = ASSETS[selectedShop];
    const ghostSize = selectedShop === 'shooter1' ? 36 : 56;
    if(tmpImg){
      const scale = ghostSize / Math.max(tmpImg.width, tmpImg.height);
      const w = tmpImg.width*scale, h = tmpImg.height*scale;
      ctx.drawImage(tmpImg, ghostX - w/2, ghostY - h/2, w, h);
    } else {
      ctx.fillStyle = 'rgba(0,0,128,0.6)'; ctx.beginPath(); ctx.arc(ghostX,ghostY,12,0,Math.PI*2); ctx.fill();
    }
  // draw red/green circle depending on validity
  ctx.globalAlpha = 1.0;
  ctx.beginPath(); ctx.arc(ghostX,ghostY,20,0,Math.PI*2);
  ctx.strokeStyle = (onPathG || tooCloseG || nearBaseG) ? 'rgba(200,20,20,0.9)' : 'rgba(20,200,20,0.9)'; ctx.lineWidth = 2; ctx.stroke();
  }
  // enemies
  enemies.forEach(e => e.draw());
}

// Wait for assets then start loop
const bootCheck = setInterval(() => {
  if(assetsLoaded >= assetKeys.length){ clearInterval(bootCheck); requestAnimationFrame(loop); }
}, 100);

// Friendly tip: allow starting first wave automatically after short delay
setTimeout(()=>{ startNextWave(); }, 1000);

// Expose some for debugging
window._TD = { enemies, towers, PATH };
