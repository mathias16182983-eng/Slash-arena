const socket = io();
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const comboEl = document.getElementById("combo");
const statusText = document.getElementById("statusText");
const statusDot = document.getElementById("statusDot");
const joinOverlay = document.getElementById("joinOverlay");
const startOverlay = document.getElementById("startOverlay");
const endOverlay = document.getElementById("endOverlay");
let W=900,H=600, targets=[], slashes=[], particles=[], score=0, best=0, combo=0;
let playing=false, lastSpawn=0, lastCut=0, missed=0, frame=0;

function resize(){
  const rect=canvas.getBoundingClientRect(), dpr=Math.min(devicePixelRatio||1,2);
  W=rect.width; H=rect.height; canvas.width=Math.round(W*dpr); canvas.height=Math.round(H*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
}
new ResizeObserver(resize).observe(canvas); resize();

function setStatus(connected){
  statusDot.classList.toggle("on",connected);
  statusText.textContent=connected?"Celular conectado":"Esperando conexión del celular";
  const b=document.getElementById("startBtn");
  b.disabled=!connected; b.textContent=connected?"CELULAR CONECTADO — CONTINUAR":"ESPERANDO CELULAR…";
}
socket.emit("create-room", ({ok,code})=>{
  if(!ok)return;
  document.getElementById("roomCode").textContent=code;
  const url=`${location.origin}/controller.html?room=${code}`;
  const qr=document.getElementById("qr"); qr.innerHTML="";
  if(window.QRCode) QRCode.toCanvas(url,{width:150,margin:0},(err,c)=>{if(!err)qr.appendChild(c);else qr.textContent=url});
  else qr.textContent=url;
});
socket.on("controller-status",({connected})=>{
  setStatus(connected);
  if(connected){joinOverlay.classList.add("hidden");startOverlay.classList.remove("hidden")}
});
socket.on("room-closed",()=>setStatus(false));

document.getElementById("startBtn").onclick=()=>{joinOverlay.classList.add("hidden");startOverlay.classList.remove("hidden")};
document.getElementById("playBtn").onclick=startGame;
document.getElementById("againBtn").onclick=startGame;

function startGame(){
  score=0;combo=0;missed=0;targets=[];slashes=[];particles=[];playing=true;
  scoreEl.textContent="0000";comboEl.textContent="x0";
  startOverlay.classList.add("hidden");endOverlay.classList.add("hidden");
  lastSpawn=performance.now();lastCut=0;
}
socket.on("slash", data=>{
  if(!playing)return;
  const dx=data.dx||0,dy=data.dy||0,power=data.power||.5;
  const cx=W*.5,cy=H*.62;
  const len=Math.min(W,H)*(.24+.18*power);
  const x1=cx-dx*len*.5-dy*len*.35, y1=cy-dy*len*.5+dx*len*.35;
  const x2=cx+dx*len*.5+dy*len*.35, y2=cy+dy*len*.5-dx*len*.35;
  slashes.push({x1,y1,x2,y2,life:1});
  cutTargets(x1,y1,x2,y2,power);
});

function spawn(){
  const r=18+Math.random()*13;
  targets.push({x:W*(.18+Math.random()*.64),y:H+35,r,depth:0,v:.85+Math.random()*.55,phase:Math.random()*6.28,hue:Math.random()>.5?190:285});
}
function distToSegment(px,py,x1,y1,x2,y2){
  const dx=x2-x1,dy=y2-y1,t=Math.max(0,Math.min(1,((px-x1)*dx+(py-y1)*dy)/(dx*dx+dy*dy||1)));
  return Math.hypot(px-(x1+t*dx),py-(y1+t*dy));
}
function cutTargets(x1,y1,x2,y2,power){
  let hit=false;
  targets=targets.filter(t=>{
    if(distToSegment(t.x,t.y,x1,y1,x2,y2)<t.r+13){
      hit=true;score+=Math.round(10+power*15);combo++;burst(t.x,t.y,t.hue,18);
      return false;
    }return true;
  });
  if(hit){scoreEl.textContent=String(score).padStart(4,"0");comboEl.textContent="x"+combo;best=Math.max(best,score);bestEl.textContent=String(best).padStart(4,"0")}
  else if(performance.now()-lastCut>500){combo=0;comboEl.textContent="x0"}
  lastCut=performance.now();
}
function burst(x,y,hue,count){
  for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,s=1+Math.random()*5;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:1,hue})}
}
function drawBackground(t){
  ctx.fillStyle="#080a18";ctx.fillRect(0,0,W,H);
  const g=ctx.createRadialGradient(W/2,H*.38,10,W/2,H*.38,Math.max(W,H)*.8);
  g.addColorStop(0,"#1a1740");g.addColorStop(1,"#070916");ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  ctx.strokeStyle="#5c55a022";ctx.lineWidth=1;
  for(let i=0;i<14;i++){let y=H*.35+i*i*2.2+(t*.025%30);ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
  ctx.strokeStyle="#67f5ff25";ctx.beginPath();ctx.ellipse(W/2,H*.58,W*.32,H*.12,0,0,Math.PI*2);ctx.stroke();
}
function drawTarget(t){
  const glow=ctx.createRadialGradient(t.x,t.y,1,t.x,t.y,t.r*2.5);
  glow.addColorStop(0,`hsla(${t.hue},100%,75%,.45)`);glow.addColorStop(1,`hsla(${t.hue},100%,55%,0)`);
  ctx.fillStyle=glow;ctx.beginPath();ctx.arc(t.x,t.y,t.r*2.5,0,Math.PI*2);ctx.fill();
  ctx.save();ctx.translate(t.x,t.y);ctx.rotate(t.phase);
  ctx.shadowBlur=22;ctx.shadowColor=`hsl(${t.hue},100%,65%)`;
  ctx.fillStyle=`hsl(${t.hue},90%,62%)`;ctx.strokeStyle="#fff";ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(0,-t.r);ctx.lineTo(t.r*.82,0);ctx.lineTo(0,t.r);ctx.lineTo(-t.r*.82,0);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.restore();
}
function loop(now){
  frame++;drawBackground(now);
  if(playing && now-lastSpawn>Math.max(480,1050-score*1.2)){spawn();lastSpawn=now}
  if(playing){
    targets.forEach(t=>{t.y-=t.v;t.x+=Math.sin(now*.001+t.phase)*.35;t.phase+=.006});
    const before=targets.length;targets=targets.filter(t=>t.y>-30);
    if(targets.length<before){missed++;combo=0;comboEl.textContent="x0"}
    if(missed>=10){playing=false;document.getElementById("finalScore").textContent=score;endOverlay.classList.remove("hidden")}
  }
  targets.forEach(drawTarget);
  slashes=slashes.filter(s=>s.life>0);
  slashes.forEach(s=>{ctx.save();ctx.globalAlpha=s.life;ctx.lineCap="round";ctx.lineWidth=9;ctx.shadowBlur=25;ctx.shadowColor="#67f5ff";ctx.strokeStyle="#bffcff";ctx.beginPath();ctx.moveTo(s.x1,s.y1);ctx.lineTo(s.x2,s.y2);ctx.stroke();ctx.restore();s.life-=.055});
  particles=particles.filter(p=>p.life>0);
  particles.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.06;p.life-=.025;ctx.globalAlpha=p.life;ctx.fillStyle=`hsl(${p.hue},100%,70%)`;ctx.fillRect(p.x,p.y,3,3);ctx.globalAlpha=1});
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
