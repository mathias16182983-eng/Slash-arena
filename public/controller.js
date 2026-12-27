const socket=io();
const params=new URLSearchParams(location.search);
const roomInput=document.getElementById("roomInput");
if(params.get("room"))roomInput.value=params.get("room").toUpperCase();
const connectView=document.getElementById("connectView");
const controlView=document.getElementById("controlView");
const connectMessage=document.getElementById("connectMessage");
const sensorStatus=document.getElementById("sensorStatus");
const sensorOrb=document.getElementById("sensorOrb");
let enabled=false,lastSend=0,lastOrientation=null,lastMotion=0;
let sensitivity=5, cooldown=280;

document.getElementById("sensitivity").addEventListener("input",e=>sensitivity=Number(e.target.value));
document.getElementById("connectBtn").onclick=()=>{
  const code=roomInput.value.trim().toUpperCase();
  if(!code){connectMessage.textContent="Escribe el código de la computadora.";return}
  socket.emit("join-room",{code},result=>{
    if(!result.ok){connectMessage.textContent=result.message;return}
    connectView.classList.add("hidden");controlView.classList.remove("hidden");
    sensorStatus.textContent="Conectado. Activa el movimiento para jugar.";
  });
};
socket.on("room-closed",()=>{enabled=false;sensorStatus.textContent="La partida se cerró. Vuelve a conectarte."});

async function enableSensors(){
  try{
    // iOS exige pedir permisos desde el toque del usuario.
    if(typeof DeviceMotionEvent!=="undefined" && typeof DeviceMotionEvent.requestPermission==="function"){
      const p=await DeviceMotionEvent.requestPermission();
      if(p!=="granted")throw new Error("Permiso de movimiento denegado.");
    }
    if(typeof DeviceOrientationEvent!=="undefined" && typeof DeviceOrientationEvent.requestPermission==="function"){
      const p=await DeviceOrientationEvent.requestPermission();
      if(p!=="granted")throw new Error("Permiso de orientación denegado.");
    }
    window.addEventListener("devicemotion",onMotion,{passive:true});
    window.addEventListener("deviceorientation",onOrientation,{passive:true});
    enabled=true;
    sensorStatus.textContent="¡Sensores activos! Haz movimientos controlados para cortar.";
    document.getElementById("enableBtn").textContent="MOVIMIENTO ACTIVADO";
  }catch(err){sensorStatus.textContent=err.message||"No se pudieron activar los sensores. Usa HTTPS y revisa los permisos."}
}
document.getElementById("enableBtn").onclick=enableSensors;

function sendSlash(dx,dy,power){
  const now=performance.now();
  if(!enabled||now-lastSend<cooldown)return;
  lastSend=now;
  socket.emit("slash",{dx,dy,power});
  sensorOrb.style.transform=`translate(${dx*18}px,${dy*18}px) rotate(${dx*12}deg)`;
  setTimeout(()=>sensorOrb.style.transform="",120);
}
function onMotion(e){
  if(!enabled)return;
  const a=e.acceleration||e.accelerationIncludingGravity;
  const rr=e.rotationRate;
  if(!a&&!rr)return;
  let ax=0,ay=0,power=0;
  if(rr){
    // Giro rápido del teléfono: los ejes beta/gamma definen la dirección del corte.
    const gx=Number(rr.gamma)||0, by=Number(rr.beta)||0;
    const magnitude=Math.hypot(gx,by);
    power=Math.min(1,magnitude/420);
    ax=gx;ay=by;
    if(magnitude>105){
      const norm=Math.hypot(ax,ay)||1;
      sendSlash(ax/norm,ay/norm,power);
    }
  }else if(a){
    const magnitude=Math.hypot(a.x||0,a.y||0,a.z||0);
    if(magnitude>19){
      ax=a.x||0;ay=a.y||0;const norm=Math.hypot(ax,ay)||1;
      sendSlash(ax/norm,ay/norm,Math.min(1,magnitude/35));
    }
  }
}
function onOrientation(e){
  if(!enabled)return;
  const current={beta:e.beta||0,gamma:e.gamma||0};
  if(lastOrientation){
    let db=current.beta-lastOrientation.beta,dg=current.gamma-lastOrientation.gamma;
    if(db>180)db-=360;if(db<-180)db+=360;
    if(dg>180)dg-=360;if(dg<-180)dg+=360;
    const magnitude=Math.hypot(db,dg);
    if(magnitude>22){
      const norm=magnitude||1;
      sendSlash(dg/norm,db/norm,Math.min(1,magnitude/90));
    }
  }
  lastOrientation=current;
}
