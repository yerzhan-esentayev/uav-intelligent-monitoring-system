const KEY = "uav_mission_v1";

function rnd(a, b){ return a + Math.random()*(b-a); }
function deg2rad(d){ return d*Math.PI/180; }

function generateMission(){
  const start = { lat: 43.2496, lng: 76.8746 };

  const N = 220;              
  const dt = 1.0;           
  const baseSpeed = rnd(10, 16);  
  const windScenario = ["weak", "medium", "gusty"][Math.floor(rnd(0,3))];

  let wx = 0, wy = 0;
  if (windScenario === "weak"){ wx = rnd(-0.3, 0.3); wy = rnd(-0.3, 0.3); }
  if (windScenario === "medium"){ wx = rnd(-0.8, 0.8); wy = rnd(-0.8, 0.8); }
  if (windScenario === "gusty"){ wx = rnd(-1.6, 1.6); wy = rnd(-1.6, 1.6); }

  const m2lat = 1e-5;
  const m2lng = 1e-5 / Math.cos(deg2rad(start.lat));

  let x = 0, y = 0;
  let psi = rnd(0, 360);
  let z = rnd(60, 110);       
  let v = baseSpeed;

  const path = [];
  const telemetry = [];

  for(let t=0; t<N; t++){
    psi += rnd(-6, 6);
    v = baseSpeed + rnd(-1.2, 1.2);


    const vx = v * Math.cos(deg2rad(psi)) + wx;
    const vy = v * Math.sin(deg2rad(psi)) + wy;
    x += vx*dt;
    y += vy*dt;

    z += rnd(-0.6, 0.6);
    z = Math.max(30, Math.min(160, z));

    const lat = start.lat + y*m2lat;
    const lng = start.lng + x*m2lng;

    path.push({ lat, lng, t: t*dt });
    telemetry.push({
      t: t*dt,
      speed: v,
      heading: (psi%360+360)%360,
      altitude: z,
      windX: wx,
      windY: wy
    });
  }


  const baseErr = telemetry.map(d => Math.abs(rnd(0.8, 1.4) + 0.9*Math.hypot(wx,wy)));
  const nnErr   = telemetry.map(d => Math.abs(rnd(0.45, 0.9) + 0.45*Math.hypot(wx,wy)));

  const mission = {
    createdAt: new Date().toISOString(),
    dt, N,
    start,
    windScenario,
    wind: { wx, wy },
    path,
    telemetry,
    errors: { baseErr, nnErr }
  };

  localStorage.setItem(KEY, JSON.stringify(mission));
  return mission;
}

function loadMission(){
  const raw = localStorage.getItem(KEY);
  return raw ? JSON.parse(raw) : null;
}

function resetMission(){
  localStorage.removeItem(KEY);
}

function renderStats(m){
  const elN = document.getElementById("statN");
  const elT = document.getElementById("statT");
  const elV = document.getElementById("statV");
  const elW = document.getElementById("statWind");

  if(!m){
    elN.textContent = "—";
    elT.textContent = "—";
    elV.textContent = "—";
    elW.textContent = "—";
    return;
  }
  const avgV = m.telemetry.reduce((s,d)=>s+d.speed,0)/m.telemetry.length;
  elN.textContent = String(m.N);
  elT.textContent = `${Math.round(m.N*m.dt)} c`;
  elV.textContent = `${avgV.toFixed(1)} м/с`;
  elW.textContent = `${m.windScenario} (wx=${m.wind.wx.toFixed(2)}, wy=${m.wind.wy.toFixed(2)})`;
}

document.getElementById("btnGenerate").addEventListener("click", () => {
  const m = generateMission();
  renderStats(m);
});

document.getElementById("btnReset").addEventListener("click", () => {
  resetMission();
  renderStats(null);
});

renderStats(loadMission());