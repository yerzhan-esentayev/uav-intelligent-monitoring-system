const KEY = "uav_mission_v1";

function loadMission(){
  const raw = localStorage.getItem(KEY);
  return raw ? JSON.parse(raw) : null;
}

const m = loadMission();

function mean(arr){ return arr.reduce((s,x)=>s+x,0)/Math.max(1,arr.length); }

function setKpis(m){
  if(!m){
    document.getElementById("hint").textContent = "Нет миссии. Перейди на Главную и нажми “Сгенерировать миссию”.";
    return;
  }
  const alt = m.telemetry.map(d=>d.altitude);
  const spd = m.telemetry.map(d=>d.speed);
  const hdg = m.telemetry.map(d=>d.heading);

  document.getElementById("kAlt").textContent = `${mean(alt).toFixed(1)} м`;
  document.getElementById("kSpd").textContent = `${mean(spd).toFixed(1)} м/с`;
  document.getElementById("kHdg").textContent = `${mean(hdg).toFixed(0)}°`;
  document.getElementById("kWind").textContent = `${m.windScenario} (wx=${m.wind.wx.toFixed(2)}, wy=${m.wind.wy.toFixed(2)})`;
  document.getElementById("hint").textContent = `Миссия создана: ${new Date(m.createdAt).toLocaleString()}`;
}

function buildChart(canvasId, labels, data, yLabel){
  const ctx = document.getElementById(canvasId);
  return new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [{
        label: yLabel,
        data,
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.25
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { ticks: { maxTicksLimit: 10 } }
      },
      plugins: {
        legend: { display: true }
      }
    }
  });
}

setKpis(m);

if(m){
  const labels = m.telemetry.map(d => d.t);
  buildChart("chAlt", labels, m.telemetry.map(d=>d.altitude), "Altitude (m)");
  buildChart("chSpd", labels, m.telemetry.map(d=>d.speed), "Speed (m/s)");
  buildChart("chHdg", labels, m.telemetry.map(d=>d.heading), "Heading (deg)");
}